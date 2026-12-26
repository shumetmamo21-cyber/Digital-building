import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';
import { AT_ONCE } from '../src/answer.js';
import { LANGS, STRINGS } from '../src/lang.js';
import { ORDER } from '../src/order-words.js';
import { PAY } from '../src/pay-words.js';
import { BOOK } from '../src/book-words.js';
import { load } from '../scripts/load.js';
import { tables } from '../scripts/texts.js';
import { ALL } from '../eval/all.js';
const QUESTIONS = ALL.flatMap((s) => s.questions);

test('fifty people at the same time all get an answer, on a real copy of the app', async () => {
  const r = await load({ people: 50, each: 2, ms: 400, print: () => {} });
  assert.deepEqual(r.got, { answered: 100 }); assert.ok(r.longest < 10000, `${r.longest}`); assert.ok(r.peak < 400, `${r.peak} MB`);
});

test('too many questions at once wait in a line, one shop cannot take every place, and a long wait passes the question on', async (t) => {
  const was = { ...AT_ONCE }; t.after(() => Object.assign(AT_ONCE, was)); Object.assign(AT_ONCE, { all: 3, shop: 2, line: 2, wait: 60000 });
  const s = await startApp(); t.after(s.stop); const a = await s.owner(), b = await s.owner('b@example.com'), open = []; let now = 0, most = 0;
  s.app.ai.answer = () => new Promise((r) => { now++; most = Math.max(most, now); open.push(() => { now--; r({ data: { kind: 'greeting', fact_ids: [], answer: '', missing: '', language: 'en' }, cost: 0 }); }); });
  const ask = (o) => s.widget(o.shop(), 'ask', { question: 'Hello there' }), until = async (f) => { for (let i = 0; i < 300 && !f(); i++) await new Promise((r) => { setTimeout(r, 10); }); assert.ok(f()); };
  const first = [ask(a), ask(a)]; await until(() => open.length === 2);
  const third = ask(a); await new Promise((r) => { setTimeout(r, 100); }); assert.equal(open.length, 2, 'the third of the same shop waits');
  const other = ask(b); await until(() => open.length === 3); // another shop still gets the free place
  const fourth = ask(b); await new Promise((r) => { setTimeout(r, 100); }); const over = await ask(b);
  assert.equal(over.data.status, 'passed', 'the line is full'); assert.equal(s.db.get("SELECT reason FROM questions WHERE status='open'").reason, 'busy');
  open[2](); await until(() => open.length === 4); assert.equal((await other).data.status, 'greeting'); // b's place goes to b, because shop a is full
  open[0](); await until(() => open.length === 5); for (const f of open) f();
  for (const x of await Promise.all([...first, third, fourth])) assert.equal(x.data.status, 'greeting'); assert.equal(most, 3);
  AT_ONCE.wait = 50; const hold = [ask(a), ask(a)]; await until(() => open.length === 7); assert.equal((await ask(a)).data.status, 'passed', 'waited too long'); open[5](); open[6](); await Promise.all(hold);
  // Nothing is left behind: the places are free again.
  const last = [ask(a), ask(a)]; await until(() => open.length === 9); open[7](); open[8](); await Promise.all(last);
});

test('the table for a native speaker holds every chat text and every marked question, with the English beside it', () => {
  const x = tables(), keys = x.texts.slice(1).map((r) => r[0]); assert.deepEqual(keys, [...Object.keys(STRINGS.en), ...Object.keys(ORDER.en).map((k) => `order.${k}`), ...Object.keys(PAY.en).map((k) => `pay.${k}`), ...Object.keys(BOOK.en).map((k) => `book.${k}`)]); assert.ok(LANGS.includes('om'));
  for (const r of x.texts) { assert.equal(r.length, x.texts[0].length); assert.ok(r[1] && r[2] && r[3] && r[5], r[0]); }
  assert.equal(x.questions.length - 2, QUESTIONS.filter((c) => c.native).length); for (const r of x.questions.slice(1)) assert.ok(r[2] && r[3] && r[5], r[3]);
  for (const c of QUESTIONS) if (/[\u1200-\u137f]/.test(c.q)) assert.ok(c.native && c.en, c.q);
});
