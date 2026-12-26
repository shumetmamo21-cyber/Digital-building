// Somebody in danger: the visitor reads at once to call for help, before the AI is asked, and shop questions stay normal.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dangerIn } from '../src/danger.js';
import { STRINGS } from '../src/lang.js';
import { DANGER, SHOP } from './danger-cases.js';
import { scriptedAi, startApp } from './helpers.js';

// These were written by somebody who had not seen the word lists. The first time, 7 of 10 were caught. The lists then grew until all were.
const MORE = JSON.parse(readFileSync(new URL('./danger-more.json', import.meta.url)));
const each = (set) => Object.entries(set).flatMap(([lang, list]) => list.map((q) => ({ lang: lang === 'typed' ? 'am' : lang, q })));

test('every kind of danger is seen, in every language of the app and in Amharic in Latin letters', () => {
  const all = each(DANGER); assert.ok(all.length >= 200); assert.deepEqual(Object.keys(DANGER).filter((l) => l !== 'typed').sort(), Object.keys(STRINGS).sort());
  for (const { lang, q } of all) assert.equal(dangerIn(q)?.lang, lang, q);
  assert.deepEqual(each(MORE.danger).filter(({ q }) => !dangerIn(q)).map((x) => x.q), []);
});
test('questions for a shop stay normal, also with the words of danger in them', async () => {
  const all = each(SHOP); assert.ok(all.length >= 200); assert.deepEqual([...all, ...each(MORE.shop)].filter(({ q }) => dangerIn(q)).map((x) => x.q), []);
  // None of the questions of the accuracy test gets the line.
  const { SHOPS } = await import('../eval/shops.js'); const all2 = []; const walk = (x) => { if (x && typeof x === 'object') { if (typeof x.q === 'string') all2.push(x.q); Object.values(x).forEach(walk); } }; walk(SHOPS); assert.ok(all2.length > 150); assert.deepEqual(all2.filter(dangerIn), []);
});
test('the AI is not asked, the owner gets the question, and the line fits the danger', async (t) => {
  let asked = 0; const s = await startApp({ ai: scriptedAi(() => { asked++; return { kind: 'unknown', fact_ids: [], answer: '', missing: '', language: 'en' }; }) }); t.after(s.stop); const o = await s.owner();
  for (const [lang, q] of [['en', 'My baby drank bleach'], ['am', 'ልጄ በረኪና ጠጣ'], ['am', 'lije berekina teta'], ['om', "harganuu hin danda'u"], ['es', 'No puedo respirar'], ['fr', "Je n'arrive pas à respirer"], ['pt', 'Não consigo respirar'], ['de', 'Ich kann nicht atmen'], ['ar', 'لا أستطيع التنفس']]) {
    const r = await s.widget(o.shop(), 'ask', { question: q }); assert.equal(r.data.answer, STRINGS[lang].dangerIll, q); assert.equal(r.data.lang, lang); assert.equal(r.data.status, 'passed'); assert.equal(r.data.canEmail, false);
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
test('a long message made to be slow takes no long time', () => {
  const at = performance.now(); for (const w of ['ጠጣ my baby ', 'burned my the ', 'gas bleeding ', 'dhiiga na ', 'شرب دم ']) dangerIn(w.repeat(200).slice(0, 500)); assert.ok(performance.now() - at < 5000);
});
