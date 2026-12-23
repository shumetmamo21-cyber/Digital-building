// Phase 2, Part A of PLAN.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeWorld } from './helpers.js';
import { costOf, createAi } from '../src/ai/index.js';
import { hourIsCheaper, rhythm } from '../src/ai/cache.js';

const MINUTE = 60000, HOUR = 60 * MINUTE;

// ---- A1. The same facts are paid for once
test('each kind of cache is counted at its own price', () => {
  const cfg = { model: 'claude-haiku-5-5', priceIn: 0.1, priceOut: 0.5 }, M = 1000;
  assert.equal(costOf({ input_tokens: 0, cache_creation_input_tokens: 80 * M, cache_creation: { ephemeral_5m_input_tokens: 80 * M, ephemeral_1h_input_tokens: 0 } }, cfg), 10000);
  assert.equal(costOf({ input_tokens: 0, cache_creation_input_tokens: 80 * M, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 80 * M } }, cfg), 16000);
  assert.equal(costOf({ input_tokens: 0, cache_creation_input_tokens: 80 * M, cache_creation: { ephemeral_5m_input_tokens: 40 * M, ephemeral_1h_input_tokens: 40 * M } }, cfg), 13000);
  assert.equal(costOf({ cache_read_input_tokens: 80 * M }, cfg), 800); assert.equal(costOf({ cache_creation_input_tokens: 80 * M }, cfg), 10000, 'without the details, it is the five-minute one');
});
test('the one-hour cache is used only when the shop’s own rhythm makes it cheaper', () => {
  const every = (m, n = 10) => Array(n).fill(m * MINUTE);
  assert.equal(hourIsCheaper(every(1)), false, 'very busy: five minutes never run out'); assert.equal(hourIsCheaper(every(6)), true); assert.equal(hourIsCheaper(every(50)), true); assert.equal(hourIsCheaper(every(61)), false, 'quiet: an hour runs out too, and costs more'); assert.equal(hourIsCheaper(every(20, 3)), false, 'too little to go by');
  // It costs 0.75 more for each pause over an hour, and saves 1.15 for each pause between five minutes and an hour.
  assert.equal(hourIsCheaper([...every(20, 2), ...every(200, 3)]), true); assert.equal(hourIsCheaper([...every(20, 2), ...every(200, 4)]), false);
  const r = rhythm(2), t0 = 1e12; let last; for (let i = 0; i < 6; i++) last = r.next(1, t0 + i * 20 * MINUTE); assert.equal(last, true); assert.equal(r.next(2, t0), false, 'each shop by itself'); r.next(3, t0); assert.equal(r.next(1, t0 + 7 * 20 * MINUTE), false, 'only so many shops are remembered');
  const q = rhythm(); for (let i = 0; i < 6; i++) q.next(1, t0 + i * 20 * MINUTE); assert.equal(q.next(1, t0 + 72 * HOUR), false, 'and nothing older than two days');
});
test('the chosen cache is what is asked for, in both calls, and one-off work asks for none', async (t) => {
  const w = await fakeWorld(); t.after(w.close); const ai = createAi({ provider: 'anthropic', model: 'claude-haiku-5-5', anthropicKey: 'k', timeoutMs: 1500, priceIn: 0.1, priceOut: 0.5 }, { anthropicOptions: { baseURL: `${w.url}/ai` } });
  let data; w.ai = () => ({ body: { id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(data) }], usage: { input_tokens: 10, output_tokens: 1, cache_creation_input_tokens: 500, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 500 } } } }); const last = () => w.of('ai').at(-1).body.system[0].cache_control, input = { shop: { name: 'S' }, facts: [{ id: 1, topic: 'a', body: 'b' }], question: 'q', history: [], now: 'x', answer: 'b' };
  for (const [hour, want] of [[true, { type: 'ephemeral', ttl: '1h' }], [false, { type: 'ephemeral' }]]) { data = { result: { kind: 'unknown', fact_ids: [], answer: '', missing: '', language: 'en' } }; const r = await ai.answer({ ...input, hour }); assert.deepEqual(last(), want); assert.equal(r.tokens.write60, 500); data = { result: { supported: false, reason: 'no' } }; await ai.check({ ...input, hour }); assert.deepEqual(last(), want); }
  data = { post: 'x' }; await ai.post({ shop: input.shop, fact: input.facts[0], language: 'English' }); assert.equal(last(), undefined); await ai.write({ ...input, idea: 'x', language: 'English' }); assert.equal(last(), undefined); data = { facts: [] }; await ai.facts({ text: 'x' }); assert.equal(last(), undefined);
});
