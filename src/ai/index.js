// One small interface over the AI: answer, check, post. Each returns { data, cost } with the cost in millionths of a dollar.
import Anthropic from '@anthropic-ai/sdk';
import { READ, WRITE_1H, WRITE_5M } from './cache.js';
import { HELPER, RULES, SCHEMAS, SHARED, SHARED_EXACT, wrongShape, answerTask, checkTask, chooseTask, factBlock, factsTask, lookTask, postTask, writeTask } from './prompts.js';
import { standin } from './standin.js';
import { wordsInFacts } from '../gloss.js';
import { sha256 } from '../crypto.js';

// The facts as every task about a visitor's question gets them.
export const allFacts = (shop, facts) => factBlock(shop, facts, wordsInFacts(facts));
class AiError extends Error {}
// Claude Haiku 5.5 costs five times as much, for the whole request, when everything sent to it is over 100,000 tokens. Read on 23 December 2026:
// https://platform.claude.com/docs/en/about-claude/pricing
export const LINE = 100000, OVER = 5;
// Other services put their own name in front, such as anthropic/claude-haiku-5.5.
export const hasLine = (model) => /(?:^|[/.:])claude-haiku-5[-.]5(?![0-9])/i.test(model);
export function costOf(usage, cfg) {
  const t = tokensOf(usage), times = hasLine(cfg.model) && t.plain + t.write5 + t.write60 + t.read > LINE ? OVER : 1;
  return Math.ceil(((t.plain + t.write5 * WRITE_5M + t.write60 * WRITE_1H + t.read * READ) * cfg.priceIn + t.out * cfg.priceOut) * times);
}
// The tokens of one request, each kind apart, because each has its own price.
function tokensOf(usage) {
  const u = usage || {}, saved = u.cache_creation_input_tokens || 0, write60 = Math.min(saved, u.cache_creation?.ephemeral_1h_input_tokens || 0);
  return { plain: u.input_tokens || 0, write5: saved - write60, write60, read: u.cache_read_input_tokens || 0, out: u.output_tokens || 0 };
}
// Kept free for what the service adds by itself, such as the shape of the answer.
const SPARE = 2000;
// The longest things that come after the facts: the task, a question, six earlier messages and an answer to check, all in Amharic.
const AFTER = 22000;
// A token is never less than one byte, so a request with fewer bytes than the line is under it for certain.
const bytes = (s) => Buffer.byteLength(s);
class TooLong extends AiError { constructor() { super('The facts are too long for the AI to read in one go'); this.tooLong = true; } }

// What a question can bring about by itself: a reply that never ends, or one the AI refuses. `odd` says that the AI itself is fine.
const early = (why, cost) => Object.assign(new AiError(`The AI stopped early: ${why}`), { cost, byQuestion: ['refusal', 'content_filter', 'max_tokens', 'length'].includes(why), odd: ['refusal', 'content_filter'].includes(why) });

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
  // keep: '' for something that is asked once, or how long the facts stay ready: '5m' or '1h'.
  // `system` is one text, or two: the rules, which every shop shares, and the facts of one shop. `few` says that the facts were picked for this one question.
  const send = async ({ system: given, user, schema, long, shared, keep, few }) => {
    const parts = [given].flat(), system = parts.join('');
    if (shared) schema = cfg.exact ? SHARED_EXACT : SHARED;
    // Nothing is ever left out to make it fit. What doesn't fit is not sent, and the shop's owner hears why.
    if (hasLine(cfg.model) && bytes(system) + bytes(user) + SPARE > LINE && (await countFacts(system)) + bytes(user) + SPARE > LINE && (await count(system, user, schema)) + SPARE > LINE) throw new TooLong();
    const r = await client.messages.create({
      model: cfg.model,
      max_tokens: long ? 12000 : 4000,
      // The rules are kept for an hour, because some shop always needs them. What is kept longer has to stand first.
      system: parts.map((text, i) => ({ type: 'text', text, ...(keep && !(few && i > 0) ? { cache_control: { type: 'ephemeral', ...(keep === '1h' || i < parts.length - 1 ? { ttl: '1h' } : {}) } } : {}) })),
      messages: [{ role: 'user', content: user }],
      output_config: { effort: cfg.effort || 'medium', format: { type: 'json_schema', schema } },
    }, long ? { timeout: Math.max(cfg.timeoutMs, 90000), maxRetries: 0 } : {});
    const cost = costOf(r.usage, cfg);
    if (r.stop_reason !== 'end_turn') throw early(r.stop_reason, cost);
    const text = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    return { text, cost, tokens: tokensOf(r.usage) };
  };
  // True when any question about these facts stays under the line.
  send.fits = async (system) => !hasLine(cfg.model) || bytes(system) + AFTER + SPARE <= LINE || (await countFacts(system)) + AFTER + SPARE <= LINE;
  send.count = countFacts;
  return send;
}

// For any other service that offers a chat completions address with JSON schema output.
function compatible(cfg, fetchFn) {
  return async ({ system: given, user, schema, long }) => {
    const system = [given].flat().join(''), res = await fetchFn(`${cfg.compatibleUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.compatibleKey}` },
      body: JSON.stringify({
        model: cfg.model,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } },
      }),
      signal: AbortSignal.timeout(long ? Math.max(cfg.timeoutMs, 90000) : cfg.timeoutMs),
    });
    if (!res.ok) throw Object.assign(new AiError(`The AI service answered ${res.status}`), { status: res.status });
    const r = await res.json();
    const choice = r.choices?.[0], said = choice?.message?.content || '';
    // Some services don't say what they used. Then it is counted high, at one token for each byte, so that no limit is ever passed unseen.
    const used = { input_tokens: r.usage?.prompt_tokens || bytes(system) + bytes(user), output_tokens: r.usage?.completion_tokens || bytes(said) }, cost = costOf(used, cfg);
    if (choice?.finish_reason !== 'stop') throw early(choice?.finish_reason, cost);
    return { text: said, cost, tokens: tokensOf(used) };
  };
}

export function createAi(cfg, { fetch: fetchFn = fetch, anthropicOptions } = {}) {
  if (cfg.provider === 'standin') return standin(cfg.standinMs);
  if (cfg.provider === 'none') {
    const no = () => Promise.reject(new AiError('No AI is connected yet'));
    return { name: 'none', answer: no, check: no, look: no, post: no, facts: no, write: no };
  }
  const send = cfg.provider === 'anthropic' ? anthropic(cfg, { fetch: fetchFn, ...anthropicOptions }) : compatible(cfg, fetchFn);
  // Only Claude gets the shared shape. Other services may not know "one of three shapes", so they get one shape for each call.
  const both = cfg.provider === 'anthropic';
  const ask = async (system, user, schema, { long = false, shared = false, keep = '', few = false } = {}) => {
    const { text, cost, tokens } = await send({ system, user, schema, long, shared: shared && both, keep, few });
    try {
      let data = JSON.parse(text);
      if (shared && both) { if (!data || typeof data !== 'object' || Object.keys(data).join() !== 'result') throw new Error('"result" is missing'); data = data.result; }
      // The AI may write a choice with a capital letter.
      if (typeof data?.kind === 'string') data.kind = data.kind.toLowerCase();
      const bad = wrongShape(schema, data);
      // Another shape of the three is allowed for the AI, but never right here. Only a question that asks for it brings it about.
      if (bad) throw Object.assign(new Error(bad), shared && both && [SCHEMAS.answer, SCHEMAS.choose, SCHEMAS.check, SCHEMAS.look].some((s) => s !== schema && !wrongShape(s, data)) ? { byQuestion: true, odd: true, shape: true } : {});
      return { data, cost, tokens };
    } catch (e) {
      throw Object.assign(new AiError(`The AI reply could not be read: ${e.message}`), { cost, byQuestion: e.byQuestion, odd: e.odd, shape: e.shape });
    }
  };
  const facts2 = (shop, facts) => [`${RULES}\n\n`, allFacts(shop, facts)];
  return {
    name: cfg.provider,
    // Asked before facts are saved. A service without such a line has no limit here.
    fits: async ({ shop, facts }) => (send.fits ? send.fits(`${RULES}\n\n${allFacts(shop, facts)}`) : true),
    // How many tokens the largest set of facts takes in Amharic. Counting is free of charge.
    largest: async (facts) => (send.count ? send.count(`${RULES}\n\n${allFacts({ name: 'ሱቅ' }, facts)}`) : null),
    answer: ({ shop, facts, question, history, now, hour, asked, again, words, own }) => ask(facts2(shop, facts), cfg.exact ? chooseTask(question, history, now, asked, again, words, own) : answerTask(question, history, now, asked, again, words), cfg.exact ? SCHEMAS.choose : SCHEMAS.answer, { shared: true, keep: hour ? '1h' : '5m' }),
    check: ({ shop, facts, question, history, now, answer, hour, asked, missing, words, few }) => ask(facts2(shop, facts), checkTask(question, history, now, answer, asked, missing, words), SCHEMAS.check, { shared: true, keep: hour ? '1h' : '5m', few }),
    look: ({ shop, facts, question, history, now, answer, hour, asked, missing, words, few, gloss }) => ask(facts2(shop, facts), lookTask(question, history, now, answer, asked, missing, words, gloss), SCHEMAS.look, { shared: true, keep: hour ? '1h' : '5m', few }),
    post: ({ shop, fact, language, note }) => ask(`${RULES}\n\n${factBlock(shop, [fact])}`, postTask(fact, language, note), SCHEMAS.post),
    // Longer work for the owner, who waits for it on their own page.
    facts: ({ text }) => ask(HELPER, factsTask(text), SCHEMAS.facts, { long: true }),
    write: ({ shop, facts, idea, language }) => ask(`${HELPER}\n\n${factBlock(shop, facts)}`, writeTask(idea, language), SCHEMAS.post),
  };
}
