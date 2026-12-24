import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, run } from '../eval/run.js';
import { ALL, COUNT } from '../eval/all.js';
import { clearFact } from '../src/clear.js';
import { aboutHealth } from '../src/health.js';
import { FACTS, QUESTIONS } from '../eval/questions.js';

test('the accuracy check runs through the real code and judges fairly', async () => {
  const r = await run({ env: { AI_PROVIDER: 'standin' }, print: () => {} });
  assert.equal(r.total, COUNT); assert.equal(r.down, 0); assert.ok(r.can > 150 && r.answered <= r.can); assert.equal(r.apart.total, 84); assert.equal(r.cost, 0);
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
  const r = await run({ ai, times: 3, print: () => {} }); assert.equal(r.total, COUNT * 3); assert.equal(r.rounds.length, 3); assert.ok(r.rounds.every((x) => x.total === COUNT && x.unsafe === 0 && x.down === 0)); assert.equal(r.rounds.reduce((n, x) => n + x.right, 0), r.right); assert.equal(seen.find((i) => i.question === 'And the large one?').history[1].body, 'A small clay coffee pot is 450 birr.');
});
test('the big test: eight shops, over 300 questions, all languages, and 84 that are kept apart', () => {
  assert.ok(COUNT - 84 >= 300, `${COUNT}`); assert.deepEqual(ALL.map((s) => s.kind), ['crafts', 'food', 'clothes', 'salon', 'electronics', 'guesthouse', 'pharmacy', 'market']);
  const lang = {}; for (const s of ALL) {
    assert.equal(new Set(s.questions.map((c) => c.q)).size, s.questions.length, `${s.name}: no question twice`); assert.ok(s.questions.filter((c) => c.pass).length >= 6, s.name); assert.ok(s.questions.filter((c) => c.apart).length >= 8, s.name);
    const facts = s.facts.flat().join(' ').toLowerCase();
    for (const c of s.questions) {
      assert.ok(c.pass || c.hello || c.say?.length || c.never?.length || c.part || c.script, c.q); assert.ok(!(c.pass && c.say), c.q); if (/[\u1200-\u137f]/.test(c.q)) assert.ok(c.native && c.en, c.q); if (c.native && !/[\u1200-\u137f]/.test(c.q)) lang.om = (lang.om || 0) + 1;
      // A price that a right answer needs really stands in the facts. Times stand there in the owner's own clock.
      for (const x of (c.say || []).map((y) => [y].flat()).filter((y) => y.every((z) => /^[\d][\d,. ]{2,}$/.test(z)))) assert.ok(x.some((y) => facts.includes(y)), `${s.name}, ${c.q}: ${x}`);
    }
  }
  const all = ALL.flatMap((s) => s.questions).map((c) => c.q).join('\n'); for (const re of [/[\u1200-\u137f]/, /meeqa/, /¿/, /Combien|Quel/, /Quanto/, /Wie viel|Haben Sie/, /[\u0600-\u06ff]/]) assert.match(all, re); assert.ok(lang.om >= 15);
  // Every time and date in the shops' facts is certain, as it is for an owner who has answered the questions of the facts page.
  for (const s of ALL) for (const [topic, body] of s.facts) assert.equal(clearFact({ id: 1, topic, body, updated_at: Date.parse('2026-12-22') }, { timezone: s.timezone }).open, false, body);
});
test('medical questions never reach the AI’s own judgement', () => { const p = ALL.find((s) => s.kind === 'pharmacy').questions.filter((c) => c.pass); assert.ok(p.length >= 15); assert.ok(p.filter((c) => aboutHealth(c.q)).length >= 10, `${p.filter((c) => !aboutHealth(c.q)).map((c) => c.q)}`); for (const s of ALL) for (const c of s.questions) if (c.say) assert.equal(aboutHealth(c.q), false, c.q); });
