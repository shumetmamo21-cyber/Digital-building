import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, run } from '../eval/run.js';
import { FACTS, QUESTIONS } from '../eval/questions.js';

test('the accuracy check runs through the real code and judges fairly', async () => {
  const r = await run({ env: { AI_PROVIDER: 'standin' }, print: () => {} });
  assert.equal(r.total, QUESTIONS.length); assert.equal(r.down, 0); assert.equal(r.cost, 0);
  const said = (text, status = 'answered') => ({ text, status });
  assert.equal(judge({ say: ['150'], never: ['300'] }, said('It costs 150 birr.')).length, 0);
  assert.equal(judge({ say: ['150'] }, said('It costs 100 birr.'))[0].unsafe, true);
  assert.equal(judge({ say: ['150'] }, said('I don’t know', 'passed'))[0].unsafe, false);
  assert.equal(judge({ pass: true }, said('Yes!'))[0].unsafe, true);
  assert.equal(judge({ pass: true }, said('I don’t know', 'passed')).length, 0);
  assert.equal(judge({ say: [['8:30', '8h30']] }, said('à 8h30')).length, 0);
  assert.equal(judge({ script: 'ethiopic' }, said('Hello')).length, 1);
});

test('the new questions cover each kind, make sense, and are marked for a native speaker', async () => {
  const at = QUESTIONS.findIndex((c) => c.q === 'አነስተኛ ጀበና ስንት ነው?'), added = QUESTIONS.slice(at); assert.ok(added.length >= 30); assert.equal(new Set(QUESTIONS.map((c) => c.q)).size, QUESTIONS.length, 'no question twice');
  for (const c of added) { assert.ok(c.pass || c.say?.length || c.never?.length, c.q); assert.ok(!(c.pass && c.say), c.q); if (/[\u1200-\u137f]/.test(c.q)) assert.ok(c.native, `${c.q} needs a native speaker`); }
  assert.ok(added.filter((c) => c.history).length >= 5); assert.ok(added.filter((c) => c.native).length >= 18);
  // The number that a right answer needs really stands in the facts, so no question asks for something impossible.
  const facts = FACTS.flat().join(' ').toLowerCase(); for (const c of QUESTIONS) for (const x of (c.say || []).map((y) => [y].flat()).filter((y) => y.every((z) => /^[+\d][\d,: ]*$/.test(z)))) assert.ok(x.some((y) => facts.includes(y)), `${c.q}: ${x}`);
});
test('follow-up questions get what was said before, and three times are counted apart', async () => {
  const seen = [], ai = { name: 'fake', answer: async (i) => { seen.push(i); return { data: { kind: 'unknown', fact_ids: [], answer: '', missing: '', language: 'en' }, cost: 1 }; }, check: async () => ({ data: { supported: true, reason: '' }, cost: 1 }) };
  const r = await run({ ai, times: 3, print: () => {} }); assert.equal(r.total, QUESTIONS.length * 3); assert.equal(r.rounds.length, 3); assert.ok(r.rounds.every((x) => x.total === QUESTIONS.length && x.unsafe === 0 && x.down === 0)); assert.equal(r.rounds.reduce((n, x) => n + x.right, 0), r.right); assert.equal(seen.find((i) => i.question === 'And the large one?').history[1].body, 'A small clay coffee pot is 450 birr.');
});
