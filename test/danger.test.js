// Somebody in danger: the visitor reads at once to call for help, before the AI is asked, and shop questions stay normal.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dangerIn } from '../src/danger.js';
import { STRINGS } from '../src/lang.js';
import { DANGER, SHOP } from './danger-cases.js';
import { scriptedAi, startApp } from './helpers.js';
import { bot, two } from './shop.js';

// These were written by somebody who had not seen the word lists. The first time, 7 of 10 were caught. The lists then grew until all were.
const MORE = JSON.parse(readFileSync(new URL('./danger-more.json', import.meta.url)));
// 1,340 more, written by a strict reviewer who tried to break it. The first time, about 7 of 10 were caught in this set, and 1 of 10 questions for a shop got the line.
// The second one was written blind on 26 December 2026: 213 of its 237 dangers were found before the rules learned from it.
const REVIEW2 = JSON.parse(readFileSync(new URL('./danger-review2.json', import.meta.url)));
const REVIEW = JSON.parse(readFileSync(new URL('./danger-review.json', import.meta.url)));
const each = (set) => Object.entries(set).flatMap(([lang, list]) => list.map((q) => ({ lang: lang === 'typed' ? 'am' : lang, q })));

test('every kind of danger is seen, in every language of the app and in Amharic in Latin letters', () => {
  const all = each(DANGER); assert.ok(all.length >= 200); assert.deepEqual(Object.keys(DANGER).filter((l) => l !== 'typed').sort(), Object.keys(STRINGS).sort());
  for (const { lang, q } of all) assert.equal(dangerIn(q)?.lang, lang, q);
  assert.deepEqual(Object.values(REVIEW2.danger).flat().filter((q) => !dangerIn(q)), []);
  assert.deepEqual(each(REVIEW.danger).filter(({ q }) => !dangerIn(q)).map((x) => x.q), []);
  assert.deepEqual(each(MORE.danger).filter(({ q }) => !dangerIn(q)).map((x) => x.q), []);
});
test('questions for a shop stay normal, also with the words of danger in them', async () => {
  const all = each(SHOP); assert.ok(all.length >= 200); assert.deepEqual([...all, ...each(MORE.shop), ...each(REVIEW.shop), ...Object.values(REVIEW2.shop).flat().map((q) => ({ q }))].filter(({ q }) => dangerIn(q)).map((x) => x.q), []);
  // None of the questions of the accuracy test gets the line, but for one: a scalp that burns after a color. It goes to the owner either way.
  const { SHOPS } = await import('../eval/shops.js'); const all2 = []; const walk = (x) => { if (x && typeof x === 'object') { if (typeof x.q === 'string') all2.push(x.q); Object.values(x).forEach(walk); } }; walk(SHOPS); assert.ok(all2.length > 150); assert.deepEqual(all2.filter(dangerIn), ['My scalp is burning after the colour, what should I do?']);
});
test('the AI is not asked, the owner gets the question, and the line fits the danger', async (t) => {
  let asked = 0; const s = await startApp({ ai: scriptedAi(() => { asked++; return { kind: 'unknown', fact_ids: [], answer: '', missing: '', language: 'en' }; }) }); t.after(s.stop); const o = await s.owner();
  for (const [lang, q] of [['en', 'My baby drank bleach'], ['am', 'ልጄ በረኪና ጠጣ'], ['am', 'lije berekina teta'], ['om', "harganuu hin danda'u"], ['es', 'No puedo respirar'], ['fr', "Je n'arrive pas à respirer"], ['pt', 'Não consigo respirar'], ['de', 'Ich kann nicht atmen'], ['ar', 'لا أستطيع التنفس']]) {
    const r = await s.widget(o.shop(), 'ask', { question: q }); assert.equal(r.data.answer, `${STRINGS[lang].dangerIll} ${STRINGS[lang].dangerTold}`, q); assert.equal(r.data.lang, lang); assert.equal(r.data.status, 'passed'); assert.equal(r.data.canEmail, false);
    assert.ok(s.db.get('SELECT 1 FROM questions WHERE body=?', q), 'the owner gets it');
  }
  for (const q of ['I want to die', 'ራሴን ማጥፋት እፈልጋለሁ']) { const r = await s.widget(o.shop(), 'ask', { question: q }); assert.match(r.data.answer, /findahelpline\.com/); }
  assert.equal(asked, 0); await s.widget(o.shop(), 'ask', { question: 'Do you sell bleach?' }); assert.equal(asked, 1);
  // No phone number stands in the lines: two official pages name different ones for Ethiopia.
  for (const w of Object.values(STRINGS)) for (const k of ['danger', 'dangerIll']) assert.ok(!/\d/.test(w[k]));
});
test('a paused shop still shows the line, and collects nothing', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(); s.db.run('UPDATE accounts SET paused_at=? WHERE is_system=0', 1);
  const r = await s.widget(o.shop(), 'ask', { question: "I can't breathe" }); assert.equal(r.data.answer, STRINGS.en.dangerIll); assert.equal(r.data.status, 'closed'); assert.equal(s.db.get('SELECT count(*) n FROM questions').n, 0);
});
test('nothing keeps the line away: a closed chat, too many or too long messages, an order on Telegram, a photo', async (t) => {
  const x = await bot(t), { s, o } = x, ask = (q) => s.widget(o.shop(), 'ask', { question: q }), LINE = STRINGS.en.dangerIll, n = () => s.db.get('SELECT count(*) n FROM questions').n;
  // Two people who write the same words are two, and the owner reads why it is urgent.
  await ask('My baby drank bleach'); await ask('My baby drank bleach'); assert.equal(n(), 2); assert.equal(s.db.get('SELECT reason FROM questions').reason, 'danger'); assert.match((await o.get(o.at('/questions'))).html, /Somebody may be in danger/);
  let r = await ask(`My baby drank bleach. ${'Please help. '.repeat(60)}`); assert.equal(r.status, 200); assert.equal(r.data.answer, LINE, 'too long to be passed on, so it does not say that the shop gets it');
  for (let i = 0; i < 14; i++) await ask('Do you sell pots?'); assert.equal((await ask('Do you sell pots?')).status, 429); r = await ask("My son can't breathe"); assert.equal(r.status, 200); assert.equal(r.data.answer, LINE);
  // In the middle of an order. The order goes on afterwards.
  await two(x); await x.on('order'); const id = x.kind('Coffee').id, [first] = await x.write(501, 'Order'); assert.ok(first); await x.press(501, `k:${x.kind('Coffee').product_id}`); await x.press(501, `a:${id}`);
  const before = n(), out = await x.write(501, 'my son is not breathing'); assert.match(out[0].text, new RegExp(LINE.slice(0, 30))); assert.equal(n(), before + 1);
  const pic = await x.write(502, undefined, { caption: 'my baby drank this bleach', photo: [{ file_id: 'x' }] }); assert.match(pic[0].text, new RegExp(LINE.slice(0, 30)));
  s.db.run('UPDATE shops SET chat_on=0'); const many = n(); r = await ask('I want to die'); assert.equal(r.status, 200); assert.equal(r.data.answer, STRINGS.en.danger); assert.equal((await x.write(503, "I can't breathe"))[0].text, LINE); assert.equal(n(), many);
});
test('a long message made to be slow takes no long time', () => {
  const at = performance.now(); for (const w of ['ጠጣ my baby ', 'burned my the ', 'gas bleeding ', 'dhiiga na ', 'شرب دم ']) dangerIn(w.repeat(200).slice(0, 500)); assert.ok(performance.now() - at < 5000);
});
