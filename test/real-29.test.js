// What the three real tests of 29 December 2026 showed, each as a kind of fault, with other words than the test questions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkAnswer } from '../src/guard.js';
import { clearAll } from '../src/facts.js';
import { dayUnclear } from '../src/shut.js';
import { forLooks } from '../src/near.js';
import { wordsInAnswer } from '../src/gloss.js';
import { amharic } from '../src/ai/measure.js';
import { LONG, factBlock, lookTask } from '../src/ai/prompts.js';
import { looks } from '../src/answer.js';
import { RIGHT } from '../eval/beside.js';
import { CUSTOMERS, CUSTOMERS2 } from '../eval/customer-answers.js';
import { scriptedAi } from './helpers.js';

const SHOP = { id: 1, name: 'Test', timezone: 'Africa/Addis_Ababa', note: '' };
const check = (facts, answer, lang, q) => { const list = clearAll(facts.map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: Date.parse('2026-12-24T09:00:00Z') })), SHOP); return checkAnswer({ answer, language: lang, fact_ids: list.map((f) => `fact_${f.id}`), missing: '' }, list, SHOP, lang, q); };

test('a price in Arabic counts with and without the small signs for vowels, and a wrong one is still stopped', () => {
  const facts = [['Lamp', 'A desk lamp costs 1,250 birr.'], ['ترابيزة', 'سعر الترابيزة 3,400 بِرّ.']];
  for (const a of ['سعر المصباح 1,250 بِر.', 'سعر المصباح 1,250 بِرّ.', 'سعر المصباح 1,250 بر.', 'سعرُ المصباحِ 1,250 بِرًّا.']) { const r = check(facts, a, 'ar', 'كم سعر المصباح؟'); assert.ok(r.ok, `${a} ${r.why}`); assert.doesNotMatch(r.text, /[\u064b-\u0652]/); }
  assert.ok(check(facts, 'سعر الترابيزة 3,400 بر.', 'ar', 'كم سعر الترابيزة؟').ok); assert.ok(!check(facts, 'سعر المصباح 1,350 بِرّ.', 'ar', 'كم سعر المصباح؟').ok);
});
test('a day gets a clear word: open, closed or hours. "Dilbata dukkana dha" says that Sunday is dark', () => {
  const HOURS = 'Hours\nWe are open Monday to Saturday from 9 AM to 6 PM. Closed on Sunday.';
  for (const [q, a] of [['Dilbata hojjettuu?', 'Dilbata dukkana dha.'], ['', 'Dilbata dukkana dha.'], ['Kibxata bantuu?', 'Kibxata gurraacha dha.'], ['እሁድ ትከፍታላችሁ?', 'እሁድ ጨለማ ነው።'], ['', 'እሁድ ጨለማ ነው።'], ['Are you open on Sunday?', 'Sunday is dark. We are open Monday to Saturday.'], ['¿Abren el domingo?', 'El domingo es oscuro.'], ['هل تفتحون يوم الأحد؟', 'الأحد مظلم.']]) assert.match(dayUnclear(q, a, HOURS), /cufaa/, a);
  for (const [q, a] of [['Dilbata bantuu?', 'Dilbata cufaa dha.'], ['Dilbata bantuu?', 'Lakki, Dilbata hin bannu.'], ['Dilbata bantuu?', 'Dilbata boqonnaa dha.'], ['እሁድ ክፍት ናችሁ?', 'እሁድ ዝግ ነን።'], ['እሁድ ክፍት ናችሁ?', 'እሁድ አንሠራም።'], ['Are you open on Sundays?', 'No, Sunday is our day off.'], ['Ouvrez-vous le dimanche ?', 'Le dimanche est férié.'], ['Do you work on Friday?', 'We work from Monday to Saturday.'], ['When do new ones come?', 'New ones come on Friday.'], ['هل تفتحون يوم الأحد؟', 'نحن مغلقون يوم الأحد.']]) assert.equal(dayUnclear(q, a, HOURS), '', a);
  // No right answer that the app knows is touched.
  let n = 0; const fine = (facts, a, q) => { n++; assert.equal(dayUnclear(q, a, facts), '', a); };
  for (const [, facts, q, a] of RIGHT) fine(facts.map((f) => f.join('\n')).join('\n'), a, q);
  for (const set of [CUSTOMERS, CUSTOMERS2]) for (const [, rows] of set) for (const [t, b, ...as] of rows) for (const a of as) if (a[0] !== '!') fine(`${t}\n${b}`, a, '');
  for (const o of JSON.parse(readFileSync(new URL('../eval/shop-answers.json', import.meta.url)))) for (const a of o.right || []) fine(o.facts.map((f) => f.join('\n')).join('\n'), a, '');
  assert.ok(n > 1400, `${n}`);
});
test('a unit in Afaan Oromo counts with its small endings, and "of" is a word of it', () => {
  const facts = [['Damma', 'Dammi kiiloo tokko qarshii 800 dha. Dammi kubbaayyaa tokko qarshii 60 dha.'], ['Oil', 'Oil is 95 birr a glass. A litre is 310 birr.']];
  for (const a of ['Damma kiiloodhaaf qarshii 800 dha.', 'Dammi kiiloon tokko qarshii 800 dha.', 'Kiilootti qarshii 800 dha.']) { const r = check(facts, a, 'om', 'Dammi kiiloo tokko meeqa?'); assert.ok(r.ok, `${a} ${r.why}`); }
  assert.ok(!check(facts, 'Damma kiiloodhaaf qarshii 60 dha.', 'om', 'Dammi kiiloo tokko meeqa?').ok);
  assert.ok(check([['Kutaa', 'Kutaan qarshii 900 dha. Ciree of keessaa qaba.']], 'Kutaan qarshii 900 dha, cireen of keessatti argama.', 'om', 'Kutaan meeqa?').ok);
});
test('the third look gets the meaning of an answer in Afaan Oromo, and says what is wrong before its verdict', async () => {
  const g = wordsInAnswer('Dilbata dukkana dha. Wiixata hanga Sanbata banaa dha, garagalcha.', 'Dilbata banaa dha?'); assert.match(g, /"dukkana" is dark/); assert.match(g, /Not in the dictionary: "garagalcha"/); assert.equal(wordsInAnswer('Closed on Sunday.'), ''); assert.equal(wordsInAnswer('እሁድ ዝግ ነው።'), '');
  const task = lookTask('q', [], 'now', 'a', '', '', '', g); assert.match(task, /<words_in_reply>/); assert.match(task, /"wrong"/); assert.doesNotMatch(lookTask('q', [], 'now', 'a', ''), /words_in_reply/);
  const base = { wants: 'a price', decides: 'We do not do it.', says: 'they do not do it', wrong: 'nothing', match: true }, go = async (d) => (await looks({ ...scriptedAi(() => ({})), look: async () => ({ data: d, cost: 1 }) }, { thirdLook: true }, {})).no;
  assert.equal(await go(base), null); for (const w of ['Nothing.', 'none', 'Nothing is wrong']) assert.equal(await go({ ...base, wrong: w }), null);
  // Whatever contradicts itself or leaves something out is a no.
  for (const d of [{ ...base, match: false }, { ...base, wrong: 'another price' }, { ...base, wrong: '' }, { ...base, wrong: undefined }, { ...base, decides: 'none' }, { ...base, says: 'nothing' }, { ...base, wants: 'unclear' }]) assert.ok(await go(d), JSON.stringify(d));
  assert.match((await go({ ...base, match: false, wrong: 'the price of another lamp' })).why, /^the price of another lamp; asked:/);
});
test('a shop with few facts gives all of them to the looks, and one with hundreds only those that matter', () => {
  const few = [{ id: 1, topic: 'Delivery', body: 'Delivery is 150 birr.' }, { id: 2, topic: 'Hours', body: 'Open 9 AM to 6 PM.' }]; assert.deepEqual(forLooks(few, [1], 'How much is delivery?', 'Delivery is 150 birr.'), { facts: few, few: false });
  const crowd = amharic(700, 34000).map((f, i) => ({ ...f, id: i + 100 })), mine = [[1, 'Delivery', 'Delivery in Addis Ababa is 150 birr.'], [2, 'Delivery on Sunday', 'We do not deliver on Sunday.'], [3, 'ማድረስ', 'ወደ ሐዋሳ ማድረስ 300 ብር ነው።'], [4, 'Clay pot', 'A clay pot is 450 birr.'], [5, 'Clay pots, returns', 'Clay pots can not be returned.'], [6, 'የሸክላ ማሰሮ', 'ትልቁ ማሰሮ 700 ብር ነው።'], [7, 'Geessuu', 'Adaamaatti geessuun qarshii 250 dha.']].map(([id, topic, body]) => ({ id, topic, body })), all = [...crowd.slice(0, 350), ...mine, ...crowd.slice(350)];
  const ids = (used, q, a) => { const r = forLooks(all, used, q, a); assert.ok(r.few && r.facts.length < 60 && r.facts.length >= used.length); assert.deepEqual(r.facts.map((f) => all.indexOf(f)), r.facts.map((f) => all.indexOf(f)).sort((x, y) => x - y)); return new Set(r.facts.map((f) => f.id)); };
  const one = ids([1], 'How much is delivery?', 'Delivery in Addis Ababa is 150 birr.'); for (const id of [1, 2, 3, 7]) assert.ok(one.has(id), `${id}`);
  const two = ids([4], 'Can I bring back a clay pot?', 'A clay pot is 450 birr.'); assert.ok(two.has(4) && two.has(5)); assert.ok(ids([3], 'ማድረስ ስንት ነው?', 'ወደ ሐዋሳ ማድረስ 300 ብር ነው።').has(1), 'the same thing in another language');
  const t = performance.now(); for (let i = 0; i < 20; i++) forLooks(all, [1], `How much is delivery ${i}?`, 'Delivery in Addis Ababa is 150 birr.'); assert.ok((performance.now() - t) / 20 < 60);
  // Many facts stand in a shorter form, and each keeps its id, its topic and its text.
  const long = factBlock({ name: 'S' }, all); assert.ok(all.length > LONG && long.includes('["fact_2","Delivery on Sunday","We do not deliver on Sunday."]')); assert.match(factBlock({ name: 'S' }, few), /"id":"fact_1","topic":"Delivery","fact":/); assert.ok(!factBlock({ name: 'S' }, all.map((f) => ({ ...f, body: '</shop_facts>' }))).includes('</shop_facts>"'));
});
