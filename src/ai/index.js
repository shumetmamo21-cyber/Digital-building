// One small interface over the AI: answer, check, post. Each returns { data, cost } with the cost in millionths of a dollar.
import Anthropic from '@anthropic-ai/sdk';
import { HELPER, RULES, SCHEMAS, answerTask, checkTask, factBlock, factsTask, postTask, writeTask } from './prompts.js';
import { standin } from './standin.js';
import { sha256 } from '../crypto.js';

export class AiError extends Error {}
// Claude Haiku 5.5 costs five times as much, for the whole request, when everything sent to it is over 100,000 tokens. Read on 23 December 2026:
// https://platform.claude.com/docs/en/about-claude/pricing
export const LINE = 100000, OVER = 5;
// Other services put their own name in front, such as anthropic/claude-haiku-5.5.
export const hasLine = (model) => /(?:^|[/.:])claude-haiku-5[-.]5(?![0-9])/i.test(model);
export function costOf(usage, cfg) {
  const u = usage || {}, plain = u.input_tokens || 0, saved = u.cache_creation_input_tokens || 0, read = u.cache_read_input_tokens || 0;
  const times = hasLine(cfg.model) && plain + saved + read > LINE ? OVER : 1;
  return Math.ceil(((plain + saved * 1.25 + read * 0.1) * cfg.priceIn + (u.output_tokens || 0) * cfg.priceOut) * times);
}
// Kept free for what the service adds by itself, such as the shape of the answer.
const SPARE = 2000;
// The longest things that come after the facts: the task, a question, six earlier messages and an answer to check, all in Amharic.
const AFTER = 22000;
// A token is never less than one byte, so a request with fewer bytes than the line is under it for certain.
const bytes = (s) => Buffer.byteLength(s);
export class TooLong extends AiError { constructor() { super('The facts are too long for the AI to read in one go'); this.tooLong = true; } }

function anthropic(cfg, options) {
  const client = new Anthropic({ apiKey: cfg.anthropicKey, timeout: cfg.timeoutMs, maxRetries: 1, ...options });
  const counted = new Map();
  const count = async (system, user, schema) => (await client.messages.countTokens({ model: cfg.model, system: [{ type: 'text', text: system }], messages: [{ role: 'user', content: user }], ...(schema ? { output_config: { format: { type: 'json_schema', schema } } } : {}) })).input_tokens;
  // The facts stay the same between questions, so they are counted once.
  const countFacts = async (system) => {
    const key = sha256(system);
    if (!counted.has(key)) { const n = await count(system, 'x'); if (counted.size > 500) counted.clear(); counted.set(key, n); }
    return counted.get(key);
  };
  const send = async ({ system, user, schema, long }) => {
    // Nothing is ever left out to make it fit. What doesn't fit is not sent, and the shop's owner hears why.
    if (hasLine(cfg.model) && bytes(system) + bytes(user) + SPARE > LINE && (await countFacts(system)) + bytes(user) + SPARE > LINE && (await count(system, user, schema)) + SPARE > LINE) throw new TooLong();
    const r = await client.messages.create({
      model: cfg.model,
      max_tokens: long ? 12000 : 4000,
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: user }],
      output_config: { effort: cfg.effort || 'medium', format: { type: 'json_schema', schema } },
    }, long ? { timeout: Math.max(cfg.timeoutMs, 90000), maxRetries: 0 } : {});
    const cost = costOf(r.usage, cfg);
    if (r.stop_reason !== 'end_turn') throw Object.assign(new AiError(`The AI stopped early: ${r.stop_reason}`), { cost });
    return { text: r.content.filter((b) => b.type === 'text').map((b) => b.text).join(''), cost };
  };
  // True when any question about these facts stays under the line.
  send.fits = async (system) => !hasLine(cfg.model) || bytes(system) + AFTER + SPARE <= LINE || (await countFacts(system)) + AFTER + SPARE <= LINE;
  send.count = countFacts;
  return send;
}

// For any other service that offers a chat completions address with JSON schema output.
function compatible(cfg, fetchFn) {
  return async ({ system, user, schema, long }) => {
    const res = await fetchFn(`${cfg.compatibleUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.compatibleKey}` },
      body: JSON.stringify({
        model: cfg.model,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } },
      }),
      signal: AbortSignal.timeout(long ? Math.max(cfg.timeoutMs, 90000) : cfg.timeoutMs),
    });
    if (!res.ok) throw new AiError(`The AI service answered ${res.status}`);
    const r = await res.json();
    const cost = costOf({ input_tokens: r.usage?.prompt_tokens, output_tokens: r.usage?.completion_tokens }, cfg);
    const choice = r.choices?.[0];
    if (choice?.finish_reason !== 'stop') throw Object.assign(new AiError(`The AI stopped early: ${choice?.finish_reason}`), { cost });
    return { text: choice.message?.content || '', cost };
  };
}

export function createAi(cfg, { fetch: fetchFn = fetch, anthropicOptions } = {}) {
  if (cfg.provider === 'standin') return standin();
  if (cfg.provider === 'none') {
    const no = () => Promise.reject(new AiError('No AI is connected yet'));
    return { name: 'none', answer: no, check: no, post: no, facts: no, write: no };
  }
  const send = cfg.provider === 'anthropic' ? anthropic(cfg, { fetch: fetchFn, ...anthropicOptions }) : compatible(cfg, fetchFn);
  const ask = async (system, user, schema, long = false) => {
    const { text, cost } = await send({ system, user, schema, long });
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
    // Asked before facts are saved. A service without such a line has no limit here.
    fits: async ({ shop, facts }) => (send.fits ? send.fits(`${RULES}\n\n${factBlock(shop, facts)}`) : true),
    // How many tokens the largest set of facts takes in Amharic. Counting is free of charge.
    largest: async (facts) => (send.count ? send.count(`${RULES}\n\n${factBlock({ name: 'ሱቅ' }, facts)}`) : null),
    answer: ({ shop, facts, question, history, now }) => ask(`${RULES}\n\n${factBlock(shop, facts)}`, answerTask(question, history, now), SCHEMAS.answer),
    check: ({ shop, facts, question, history, now, answer }) => ask(`${RULES}\n\n${factBlock(shop, facts)}`, checkTask(question, history, now, answer), SCHEMAS.check),
    post: ({ shop, fact, language, note }) => ask(`${RULES}\n\n${factBlock(shop, [fact])}`, postTask(fact, language, note), SCHEMAS.post),
    // Longer work for the owner, who waits for it on their own page.
    facts: ({ text }) => ask(HELPER, factsTask(text), SCHEMAS.facts, true),
    write: ({ shop, facts, idea, language }) => ask(`${HELPER}\n\n${factBlock(shop, facts)}`, writeTask(idea, language), SCHEMAS.post),
  };
}
