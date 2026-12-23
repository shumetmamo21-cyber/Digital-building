// One small interface over the AI: answer, check, post. Each returns { data, cost } with the cost in millionths of a dollar.
import Anthropic from '@anthropic-ai/sdk';
import { RULES, SCHEMAS, answerTask, checkTask, factBlock, postTask } from './prompts.js';
import { standin } from './standin.js';

export class AiError extends Error {}

function anthropic(cfg, options) {
  const client = new Anthropic({ apiKey: cfg.anthropicKey, timeout: cfg.timeoutMs, maxRetries: 1, ...options });
  return async ({ system, user, schema }) => {
    const r = await client.messages.create({
      model: cfg.model,
      max_tokens: 4000,
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: user }],
      output_config: { effort: cfg.effort || 'medium', format: { type: 'json_schema', schema } },
    });
    const u = r.usage || {};
    const units = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 1.25 + (u.cache_read_input_tokens || 0) * 0.1;
    const cost = Math.ceil(units * cfg.priceIn + (u.output_tokens || 0) * cfg.priceOut);
    if (r.stop_reason !== 'end_turn') throw Object.assign(new AiError(`The AI stopped early: ${r.stop_reason}`), { cost });
    return { text: r.content.filter((b) => b.type === 'text').map((b) => b.text).join(''), cost };
  };
}

// For any other service that offers a chat completions address with JSON schema output.
function compatible(cfg, fetchFn) {
  return async ({ system, user, schema }) => {
    const res = await fetchFn(`${cfg.compatibleUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.compatibleKey}` },
      body: JSON.stringify({
        model: cfg.model,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } },
      }),
      signal: AbortSignal.timeout(cfg.timeoutMs),
    });
    if (!res.ok) throw new AiError(`The AI service answered ${res.status}`);
    const r = await res.json();
    const cost = Math.ceil((r.usage?.prompt_tokens || 0) * cfg.priceIn + (r.usage?.completion_tokens || 0) * cfg.priceOut);
    const choice = r.choices?.[0];
    if (choice?.finish_reason !== 'stop') throw Object.assign(new AiError(`The AI stopped early: ${choice?.finish_reason}`), { cost });
    return { text: choice.message?.content || '', cost };
  };
}

export function createAi(cfg, { fetch: fetchFn = fetch, anthropicOptions } = {}) {
  if (cfg.provider === 'standin') return standin();
  if (cfg.provider === 'none') {
    const no = () => Promise.reject(new AiError('No AI is connected yet'));
    return { name: 'none', answer: no, check: no, post: no };
  }
  const send = cfg.provider === 'anthropic' ? anthropic(cfg, { fetch: fetchFn, ...anthropicOptions }) : compatible(cfg, fetchFn);
  const ask = async (system, user, schema) => {
    const { text, cost } = await send({ system, user, schema });
    try {
      const data = JSON.parse(text);
      for (const k of schema.required) if (!(k in data)) throw new Error(`"${k}" is missing`);
      return { data, cost };
    } catch (e) {
      throw Object.assign(new AiError(`The AI reply could not be read: ${e.message}`), { cost });
    }
  };
  return {
    name: cfg.provider,
    answer: ({ shop, facts, question, history, now }) => ask(`${RULES}\n\n${factBlock(shop, facts)}`, answerTask(question, history, now), SCHEMAS.answer),
    check: ({ shop, facts, question, history, now, answer }) => ask(`${RULES}\n\n${factBlock(shop, facts)}`, checkTask(question, history, now, answer), SCHEMAS.check),
    post: ({ shop, fact, language, note }) => ask(`${RULES}\n\n${factBlock(shop, [fact])}`, postTask(fact, language, note), SCHEMAS.post),
  };
}
