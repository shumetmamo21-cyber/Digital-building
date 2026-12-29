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
import { dangerIn } from '../src/danger.js';
import { measurePrices } from '../src/ai/price.js';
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
// ---- What a strict review of these changes found, in its own words.
test('right answers about a day pass in every language, and a garbled day is seen beside another one too', () => {
  const HOURS = 'Hours\nWe are open Monday to Saturday from 9 AM to 6 PM. Closed on Sunday.';
  const fine = { 'Are you open on Sunday?': ['On Sunday you can come in.', 'We welcome visitors on Sunday.', 'On Sunday please call first.', 'Our workshop runs on Sunday.', 'Sundays are for family, so the shop stays shut.'], 'Is the market open on Saturday?': ['Saturday is market day.', 'The market is held on Saturday.'],
    'እሁድ ክፍት ናችሁ?': ['እሁድ አለን።', 'እሁድ መምጣት ይችላሉ።', 'እሁድ እናርፋለን።', 'እሁድ ሱቃችን ተዘግቷል።', 'እሁድ ደንበኞችን እንቀበላለን።', 'እሁድ የገበያ ቀን ነው።'], 'ሰኞ ትሠራላችሁ?': ['ሰኞ እንደ ሌላው ቀን ነው።', 'ሰኞ በስልክ ይደውሉ።'], 'Dilbata ni hojjettuu?': ['Dilbata dhufuu dandeessu.', 'Dilbata nutti bilbilaa.', 'Dilbata akka guyyoota biroo ti.', 'Dilbata maamiltoota ni simanna.'], 'Gabaan Sanbata banaa dhaa?': ['Sanbata guyyaa gabaa ti.', 'Gabaan Sanbata dha.'],
    'هل تفتحون يوم الأحد؟': ['نستقبلكم يوم الأحد.', 'يوم الأحد راحة.', 'المحل مسكر يوم الأحد.'], '¿Abren el domingo?': ['Los domingos atendemos.', 'El domingo tenemos consulta.', 'Todos los días menos el domingo.'], 'Êtes-vous ouverts le dimanche ?': ['Le dimanche nous sommes là.', 'Le dimanche, sur rendez-vous.', 'Le dimanche nous assurons les livraisons.'], 'Abrem ao domingo?': ['Atendemos aos domingos.', 'A loja funciona aos domingos.'], 'Haben Sie sonntags geöffnet?': ['Sonntags ruhen wir.', 'Am Sonntag nach Vereinbarung.', 'Am Sonntag sind wir im Laden.', 'Sonntag ist frei.'] };
  for (const [q, list] of Object.entries(fine)) for (const a of list) assert.equal(dayUnclear(q, a, HOURS), '', a);
  for (const [q, a] of [['Dilbata banaa dhaa?', 'Dilbata dukkana dha, Wiixata hanga Sanbata 9:00 AM hanga 6:00 PM banaa dha.'], ['Dilbata banaa dhaa?', 'Wiixata hanga Sanbata banaa dha, garuu Dilbata dukkana dha.'], ['Dilbata banaa dhaa?', 'Suuqiin Dilbata dukkana dha, Wiixata hanga Sanbata banaa dha.'], ['Dilbata ni hojjettuu?', 'Dilbata gurraacha.'], ['Dilbata banaa dhaa?', 'Dilbata ni dukkana.'], ['እሁድ ክፍት ናችሁ?', 'ከሰኞ እስከ ቅዳሜ ክፍት ነን፣ እሁድ ግን ጨለማ ነው።'], ['እሁድ ትሠራላችሁ?', 'እሁድ ሱቁ ጥቁር ነው።'], ['Is it open on Sunday?', 'Sunday is dark and Monday to Saturday we are open 9 AM to 6 PM.'], ['¿Abren el domingo?', 'El domingo la tienda está oscura.']]) assert.ok(dayUnclear(q, a, HOURS), a);
});
test('"by land" in Arabic is not turned into birr', () => { const f = [['التوصيل', 'نوصل برا وبحرا. السعر 800 بر.']]; assert.equal(check(f, 'نوصل برًّا وبحرًا.', 'ar', 'كيف التوصيل؟').text, 'نوصل برا وبحرا.'); assert.equal(check(f, 'السعر 800 برًّا.', 'ar', 'كم السعر؟').text, 'السعر 800 بر.'); });
test('of hundreds of facts, the ones that decide the case reach the looks, also in another language and with no word in common', () => {
  const GOODS = [['Dress', 'ቀሚስ'], ['Shirt', 'ሸሚዝ'], ['Table', 'ጠረጴዛ'], ['Coffee', 'ቡና'], ['Phone', 'ስልክ'], ['Lamp', 'መብራት']], KINDS = [['small red', 'ትንሽ ቀይ'], ['large black', 'ትልቅ ጥቁር'], ['medium white', 'መካከለኛ ነጭ']];
  const goods = [...Array(300)].map((_, i) => { const g = GOODS[i % 6], k = KINDS[(i / 6 | 0) % 3]; return { id: 1000 + i, topic: `${k[i % 2]} ${g[i % 2]}`, body: i % 2 ? `${k[1]} ${g[1]} ዋጋው ${1000 + i} ብር ነው። በኢትዮጵያ የተሠራ ሲሆን በሱቃችን ውስጥ በብዛት ይገኛል። ብዙ ሰዎች ይወዱታል።` : `The ${k[0]} ${g[0].toLowerCase()} costs ${1000 + i} birr. It is made in Ethiopia, comes in one size and is liked by many people who visit us.` }; });
  const lost = (used, q, a, need) => { const mine = [used, ...need].map(([topic, body], i) => ({ id: i + 1, topic, body })), r = forLooks([...goods.slice(0, 150), ...mine, ...goods.slice(150)], [1], q, a), have = new Set(r.facts.map((f) => f.id)); assert.ok(r.few); return mine.filter((f) => !have.has(f.id)).map((f) => f.body); };
  for (const x of [
    [['Hours', 'We are open Monday to Saturday from 9 AM to 6 PM.'], 'Are you open tomorrow?', 'We are open Monday to Saturday from 9 AM to 6 PM.', [['Holiday', 'The shop is closed from 28 December 2026 to 3 January 2027.'], ['እረፍት', 'ሱቁ በገና ቀን ዝግ ነው።'], ['Ayyaana', 'Guyyaa ayyaanaa suuqiin cufaa dha.']]],
    [['Returns', 'Goods can be returned within 7 days.'], 'Can I return the small red dress?', 'It can be returned within 7 days.', [['Sale', 'Nothing bought in the sale is taken back.'], ['Returns, terms', 'Only unworn clothes are exchanged.']]],
    [['ትልቅ ጥቁር ጠረጴዛ', 'ትልቅ ጥቁር ጠረጴዛ 4500 ብር ነው።'], 'ትልቅ ጥቁር ጠረጴዛ ስንት ነው?', 'ትልቅ ጥቁር ጠረጴዛ 4500 ብር ነው።', [['Tables', 'All tables are sold out until 10 January 2027.']]],
    [['Wedding dress', 'Renting a wedding dress is 5,000 birr.'], 'Can I rent a wedding dress for a week?', 'Renting a wedding dress is 5,000 birr.', [['Time', 'What is rented comes back after 3 days.'], ['Deposit', 'A deposit of 3,000 birr is left for rented clothes.']]],
    [['Sa\'aatii', 'Dilbata 9:00 AM hanga 6:00 PM banaa dha.'], 'Dilbata bantuu?', 'Dilbata 9:00 AM hanga 6:00 PM banaa dha.', [['Sunday', 'On Sunday we close at 1 PM.']]],
    [['Amoxicillin', 'Amoxicillin is 180 birr a pack.'], 'Do you sell amoxicillin?', 'Amoxicillin is 180 birr a pack.', [['Antibiotics', 'Antibiotics are sold only with a prescription.']]],
  ]) assert.deepEqual(lost(...x), [], x[1]);
});
test('a look that finds no fact, in however many words, is no yes', async () => {
  const base = { wants: 'a price', decides: 'No refunds.', says: 'nothing is taken back', wrong: 'nothing', match: true }, go = async (d) => (await looks({ ...scriptedAi(() => ({})), look: async () => ({ data: d, cost: 1 }) }, { thirdLook: true }, {})).no;
  for (const d of [base, { ...base, decides: 'None of our cakes hold nuts.', says: 'none of the cakes hold nuts' }]) assert.equal(await go(d), null, JSON.stringify(d));
  for (const d of [{ ...base, decides: 'No fact settles it' }, { ...base, decides: 'none, only the price' }, { ...base, says: 'It does not speak of the price' }, { ...base, says: 'nothing about it' }, { ...base, wants: 'unclear, maybe a price' }]) assert.ok(await go(d), JSON.stringify(d));
});
test('the cost test sees when only the rules, and not the facts, came from the memory of the AI', async () => {
  const run = async (forgets) => { let known = ''; const ask = async ({ shop, few }) => { const old = known === shop.name && !forgets; known = shop.name; return { data: { kind: 'answer' }, cost: 1, tokens: few ? { plain: 900, write5: 0, write60: 0, read: 1500, out: 1 } : { plain: 100, write5: old ? 0 : 4000, write60: 0, read: old ? 5500 : 1500, out: 1 } }; }; return (await measurePrices({ answer: ask, check: ask, look: ask }, { doubleCheck: true, thirdLook: true, priceIn: 1 })).sizes.small; };
  const good = await run(false), bad = await run(true); assert.ok(good.checkReads && good.laterReads); assert.ok(!bad.checkReads && !bad.laterReads);
});
test('danger that a harmless reading had hidden calls for help again', () => {
  for (const s of ["Konkolaataan irra na ba'e", 'ሽታ የሌለው ጋዝ መርዞናል', 'ሽታ የሌለው ጋዝ ቤቱን ሞልቶታል', 'መኪናዬን ገጨው እግሬ ተሰብሯል', 'mekinayen gechew egre teseberual', 'lesetegn merz', 'tsehay lijen akatelew', 'Mucaan kiniina liqimsuu dadhabee hargansuun cite', 'Hargansuu hin dandeenye', 'Hattuun mana koo seene', 'Suuqiin gubachaa jira', "Balaan nurra ga'e"]) assert.ok(dangerIn(s), s);
  for (const s of ['ሽታ የሌለው ጋዝ አላችሁ?', 'መኪናዬን ገጨው ትጠግናላችሁ?', 'shito leset ale?', 'Qulfii hattuun mana hin seenne qabduu?', "Balaan yoo nurra ga'e inshuraansiin ni kaffalaa?", 'Kiniina liqimsuu hin danda\'u, dhangala\'aa qabduu?']) assert.equal(dangerIn(s), null, s);
});
test('in a shop with hundreds of facts, the second check still reads every one', async () => {
  const got = {}, ai = { check: async (i) => { got.check = i.facts.length; return { data: { supported: true, reason: '' }, cost: 1 }; }, look: async (i) => { got.look = i.facts.length; got.few = i.few; return { data: { wants: 'a', decides: 'b', says: 'c', wrong: 'nothing', match: true }, cost: 1 }; } };
  await looks(ai, { doubleCheck: true, thirdLook: true }, { facts: [1, 2, 3], near: { facts: [1], few: true } }); assert.deepEqual(got, { check: 3, look: 1, few: true });
});
