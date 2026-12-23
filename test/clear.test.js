// Stage 1 of the plan: times on two clocks, dates in two calendars, prices as they are meant, and facts that need a look.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bothClocks, ethiopian, even, readTimes, readings, settle, showMinutes } from '../src/clock.js';
import { readDates, settleDates, toEthiopian, toWorld } from '../src/calendar.js';
import { askedTimes, choices, clearFact } from '../src/clear.js';
import { checkAnswer, checkPost } from '../src/guard.js';
import { notePair } from '../src/facts.js';
import { aboutHealth } from '../src/health.js';
import { misread } from '../src/meaning.js';
import { plainWhy } from '../src/why.js';
import { scriptedAi, startApp } from './helpers.js';

const ADDIS = { name: 'Weyra', timezone: 'Africa/Addis_Ababa' }, DAY = 86400000, at = Date.parse('2026-12-21');
const fact = (body, o = {}) => ({ id: 1, topic: 'Info', body, updated_at: at, ...o });
const says = (answer, body, lang = 'en', shop = ADDIS) => { const r = checkAnswer({ answer, fact_ids: ['fact_1'], language: lang }, [fact(body)], shop); return r.ok ? r.shown : `STOPPED: ${r.why}`; };
const ok = (answer, body, lang, shop) => assert.doesNotMatch(says(answer, body, lang, shop), /^STOPPED/, `${answer} <= ${body}`);
const no = (answer, body, lang, shop) => assert.match(says(answer, body, lang, shop), /^STOPPED/, `${answer} <= ${body}`);
const times = (text, o) => { const s = even(text), list = readTimes(s); return settle(list, o).got.map((m) => (m === null ? '?' : showMinutes(m))).join(' '); };

test('the planner’s example: 2:30 in the morning in Amharic is 8:30 AM', () => {
  const f = 'ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን።';
  no('We open at 2:30 AM', f); ok('We open at 8:30 AM', f); ok('We are open from 8:30 AM to 7 PM.', f); no('We are open from 8:30 AM to 1 PM.', f); no('We close at 1:00 AM', f);
  assert.equal(says('ከ8:30 AM እስከ 7:00 PM ክፍት ነን።', f, 'am'), 'ከ8:30 AM (ከጠዋቱ 2:30) እስከ 7:00 PM (ከምሽቱ 1:00) ክፍት ነን።');
  // A bare 8:30 in Amharic would be read as 2:30 in the afternoon. It never reaches a customer like that.
  assert.equal(says('8:30 ሰዓት እንከፍታለን።', 'We open at 8:30 AM.', 'am'), '8:30 AM (ከጠዋቱ 2:30) እንከፍታለን።'); no('2:30 ሰዓት እንከፍታለን።', f, 'am'); no('ከሰዓት 2:30 እንከፍታለን።', f, 'am');
});

test('every part of the day, in Amharic, Afaan Oromo and English', () => {
  for (const [text, want] of [
    ['ከጠዋቱ 2:30', '8:30 AM'], ['ጠዋት 8:30', '8:30 AM'], ['ከጠዋቱ 12:00', '6:00 AM'], ['ጠዋት 1 ሰዓት', '7:00 AM'], ['ከረፋዱ 4:30', '10:30 AM'], ['ከሰዓት በኋላ 8:00', '2:00 PM'], ['ከሰዓት 2:00', '2:00 PM'], ['ከቀኑ 8:00', '2:00 PM'], ['ከምሽቱ 1:00', '7:00 PM'], ['ምሽት 8:00', '8:00 PM'], ['ማታ 3 ሰዓት', '9:00 PM'], ['ከሌሊቱ 9:00', '3:00 AM'], ['ከንጋቱ 11:00', '5:00 AM'],
    ['እኩለ ሌሊት 6:00', '12:00 AM'], ['እኩለ ቀን 6:00', '12:00 PM'], ['ከምሽቱ 2:00 እስከ ሌሊቱ 8:00', '8:00 PM 2:00 AM'], ['ከምሽቱ 1:00 እስከ እኩለ ሌሊት', '7:00 PM 12:00 AM'], ['ከጠዋቱ 2:30 እስከ 1:00', '8:30 AM 7:00 PM'], ['2፡30 ጠዋት – 12፡00 ምሽት', '8:30 AM 6:00 PM'], ['ከጠዋቱ ሁለት ሰዓት ተኩል እስከ ምሽቱ አንድ ሰዓት', '8:30 AM 7:00 PM'], ['ከጠዋቱ 3:00-6:30 እና ከሰዓት 8:00-11:30', '9:00 AM 12:30 PM 2:00 PM 5:30 PM'], ['ጠዋት ፪:፴', '8:30 AM'],
    ["Ganama sa'aatii 2:30", '8:30 AM'], ['ganama saʼaatii 3', '9:00 AM'], ["galgala sa'aatii 1:00", '7:00 PM'], ["halkan sa'aatii 9", '3:00 AM'], ["waaree booda sa'aatii 8", '2:00 PM'], ["ganama sa'aatii lama fi walakkaa hanga galgala sa'aatii tokko", '8:30 AM 7:00 PM'],
    ['8:30 AM to 7 PM', '8:30 AM 7:00 PM'], ['9:00-18:00', '9:00 AM 6:00 PM'], ['6 PM to 2 AM', '6:00 PM 2:00 AM'], ['from noon to 2 AM', '12:00 PM 2:00 AM'], ['0:30', '12:30 AM'],
  ]) assert.equal(times(text), want, text);
  // The clock is known, so the rest follows. Without that it stays open.
  assert.equal(times('8:30 ሰዓት'), '?'); assert.equal(times('ከ2:30 እስከ 1:00 ሰዓት'), '? ?'); assert.equal(times('ከቀኑ 6:00'), '12:00 PM'); assert.equal(times('ከምሽቱ 5:00'), '?'); assert.equal(times('ከቀኑ 6:00', { clock: 'et' }), '12:00 PM');
  // How long something takes is no time of day.
  for (const t of ['በ2 ሰዓት ውስጥ እናደርሳለን', '24 ሰዓት ክፍት ነን', '3 ሰዓታት ይወስዳል', "sa'aatii 2 keessatti", 'It takes 2 hours', '150 ብር', 'በ1 ቀን']) assert.equal(times(t), '', t);
});

test('every minute of the day comes back from the other clock as it was', () => {
  for (let m = 0; m < 1440; m += 5) for (const lang of ['am', 'om']) { const s = even(ethiopian(m, lang)), list = readTimes(s), r = settle(list); assert.ok(r.got[0] === m || (r.got[0] === null && readings(list).some((x) => x[0] === m)), `${m} ${ethiopian(m, lang)} ${r.got}`); }
  assert.equal(bothClocks('ከጠዋቱ 8:30 AM እስከ ምሽቱ 7:00 PM', 'am'), 'ከ8:30 AM (ከጠዋቱ 2:30) እስከ 7:00 PM (ከምሽቱ 1:00)'); assert.equal(bothClocks("Sa'aatii 8:30 AM", 'om'), "Sa'aatii 8:30 AM (ganama 2:30)"); assert.equal(bothClocks('8:30 AM', 'en'), '8:30 AM');
});

test('all languages: the right hour passes and the wrong one is stopped', () => {
  const f = 'ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን።';
  for (const [lang, good, bad] of [
    ['en', 'We are open from 8:30 AM to 7 PM.', 'We are open from 2:30 AM.'], ['es', 'Abrimos de 8:30 a 19:00.', 'Abrimos a las 2:30.'], ['fr', 'Nous sommes ouverts de 8h30 à 19h.', 'Nous ouvrons à 2h30.'], ['pt', 'Abrimos das 8:30 às 19:00.', 'Abrimos às 2:30.'], ['de', 'Wir haben von 8:30 Uhr bis 19 Uhr geöffnet.', 'Wir öffnen um 2:30 Uhr.'], ['ar', 'نفتح من 8:30 صباحا إلى 7:00 مساء.', 'نفتح الساعة 2:30 صباحا.'], ['om', "Sa'aatii 8:30 AM irraa hanga 7:00 PM banaa dha.", "Sa'aatii 2:30 AM banna."], ['am', 'ከ8:30 AM እስከ 7:00 PM ክፍት ነን።', 'በ2:30 AM እንከፍታለን።'],
  ]) { ok(good, f, lang); no(bad, f, lang); }
  // A shop elsewhere, with visitors who write Amharic.
  const paris = { name: 'P', timezone: 'Europe/Paris' }; assert.equal(says('ከ9:00 እስከ 18:00 ክፍት ነን።', 'Ouvert de 9:00 à 18:00.', 'am', paris), 'ከ9:00 AM (ከጠዋቱ 3:00) እስከ 6:00 PM (ከምሽቱ 12:00) ክፍት ነን።'); ok('Open 9:00 to 18:00.', 'Ouvert de 9:00 à 18:00.', 'en', paris);
  assert.equal(clearFact(fact('Open 9:00 to 5:00.'), paris).open, false, 'outside Ethiopia there is one clock'); assert.equal(clearFact(fact('Open 9:00 to 5:00.'), paris).body, 'Open 9:00 to 5:00.');
});

test('a time that could be either clock is asked about, and never told before that', () => {
  const f = fact('8:30 ሰዓት እንከፍታለን።'), c = clearFact(f, ADDIS); assert.equal(c.open, true); assert.match(c.body, /has not said which time/); assert.doesNotMatch(c.body, /8:30/);
  no('We open at 8:30 AM', f.body); no('We open at 2:30 PM', f.body); no('8:30 ሰዓት እንከፍታለን።', f.body, 'am');
  assert.deepEqual(choices(f, ADDIS).map((x) => x.says), ['2:30 PM (ከቀኑ 8:30)', '8:30 AM (ከጠዋቱ 2:30)', '2:30 AM (ከሌሊቱ 8:30)', '8:30 PM (ከምሽቱ 2:30)', 'This is not a time of day']);
  assert.deepEqual(choices(fact('ከ2:30 እስከ 1:00 ሰዓት ክፍት ነን'), ADDIS)[0].says, '8:30 AM (ከጠዋቱ 2:30) to 7:00 PM (ከምሽቱ 1:00)'); assert.equal(choices(fact('Open 9 to 6'), ADDIS)[0].says, '9:00 AM (ከጠዋቱ 3:00) to 6:00 PM (ከምሽቱ 12:00)');
  assert.ok(choices(fact('ለ2 ሰዓት ይቆያል'), ADDIS).some((x) => /not a time of day/.test(x.says)));
  assert.match(askedTimes('ቅዳሜ 3 ሰዓት ክፍት ናችሁ?'), /9:00 AM.*did not say/); assert.match(askedTimes('ከጠዋቱ 3 ሰዓት'), /is 9:00 AM/); assert.equal(askedTimes('Are you open at 9?'), '');
});

test('dates: both calendars, each day of 200 years, and never the wrong month', () => {
  for (let d = Date.UTC(1900, 0, 1); d < Date.UTC(2100, 0, 1); d += DAY) { const x = new Date(d), g = { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }, e = toEthiopian(g); assert.deepEqual(toWorld(e.y, e.m, e.d), g); assert.ok(e.m <= 12 ? e.d <= 30 : e.d <= 6); }
  assert.deepEqual(toWorld(2019, 4, 29), { y: 2027, m: 1, d: 7 }); assert.deepEqual(toWorld(2019, 1, 1), { y: 2026, m: 9, d: 11 }); assert.deepEqual(toWorld(2016, 1, 1), { y: 2023, m: 9, d: 12 }); assert.deepEqual(toWorld(2017, 5, 11), { y: 2025, m: 1, d: 19 });
  const f = 'የገና ቅናሽ እስከ ታህሳስ 29 ነው።';
  ok('The offer ends on January 7.', f); ok('The offer ends on January 7, 2027.', f); no('The offer ends on January 8.', f); no('The offer ends on February 7.', f); no('The offer ends on January 7, 2026.', f); no('It ends on December 29.', f); ok('Hasta el 7 de enero.', f, 'es'); no('Hasta el 7 de febrero.', f, 'es'); ok('Jusqu’au 7 janvier.', f, 'fr'); ok('Bis zum 7. Januar.', f, 'de'); ok('Até 7 de janeiro.', f, 'pt'); ok('حتى 7 يناير.', f, 'ar');
  assert.equal(says('ቅናሹ እስከ January 7, 2027 ነው።', f, 'am'), 'ቅናሹ እስከ January 7, 2027 (ታኅሣሥ 29) ነው።'); assert.equal(says('ቅናሹ እስከ ታህሳስ 29 ነው።', f, 'am'), 'ቅናሹ እስከ January 7, 2027 (ታኅሣሥ 29) ነው።');
  // "January" put into Amharic as "ጥር" is another day.
  no('ቅናሹ እስከ ጥር 7 ነው።', f, 'am'); no('ቅናሹ እስከ ጥር 7 ነው።', 'The offer ends on January 7, 2027.', 'am'); assert.match(says("Hanga January 7, 2027.", f, 'om'), /\(Muddee 29 A\.L\.I\)/);
  // The same names stand for both calendars in Afaan Oromo, so the owner is asked.
  const base = { y: 2026, m: 12, d: 21 }, of = (s, cal) => settleDates(readDates(s), base, cal); assert.deepEqual(of('Muddee 29'), [null]); assert.deepEqual(of('Muddee 29', 'et'), [['2027-01-07']]); assert.deepEqual(of('Muddee 29', 'world'), [['2026-12-29']]); assert.deepEqual(of('Muddee 29 bara 2019'), [['2027-01-07']]); assert.deepEqual(of('ጥር 10 ቀን 2027'), [null]); assert.deepEqual(of('ከታህሳስ 20 እስከ 29'), [['2026-12-29', '2027-01-07']]); assert.deepEqual(of('ጳጉሜን 6 ቀን 2018'), [null], 'no such day'); assert.deepEqual(readDates('You may 3 times'), []);
  assert.equal(choices(fact('Muddee 29 cufaa dha'), ADDIS).length, 2);
});

test('a price is told as it is meant: per kilo, from, a range, the old one, and with its condition', () => {
  const T = [
    ['Coffee costs 450 birr per kilo.', ['It costs 450 birr per kilo.', 'ቡና በኪሎ 450 ብር ነው።', 'Bunni kiiloo tokko qarshii 450.', 'El café cuesta 450 birr el kilo.', 'Le café coûte 450 birrs le kilo.', 'Kaffee kostet 450 Birr pro Kilo.', 'O café custa 450 birr por quilo.', 'سعر الكيلو 450 بر.'], ['It costs 450 birr.', 'Coffee is 450 birr each.', 'ቡና 450 ብር ነው።']],
    ['ሻማ በጥንድ 80 ብር ነው።', ['Candles are 80 birr a pair.'], ['A candle is 80 birr.', 'Candles are 80 birr per dozen.']], ['A double room costs 1,800 birr per night.', ['A double room is 1,800 birr a night.', 'ክፍሉ በአዳር 1,800 ብር ነው።'], ['A double room is 1,800 birr.', 'It is 1,800 birr per week.']],
    ['Dresses cost 1,200 to 2,500 birr.', ['Between 1,200 and 2,500 birr.', 'From 1,200 birr.', 'Up to 2,500 birr.', 'ከ1,200 እስከ 2,500 ብር።'], ['A dress costs 1,200 birr.', 'It costs 2,500 birr.']],
    ['Haircuts start at 300 birr.', ['Haircuts start at 300 birr.', 'ከ300 ብር ጀምሮ ነው።', 'Qarshii 300 irraa eegala.', 'Desde 300 birr.', 'À partir de 300 birrs.', 'Ab 300 Birr.', 'A partir de 300 birr.', 'تبدأ من 300 بر.'], ['A haircut costs 300 birr.', 'ፀጉር መቁረጥ 300 ብር ነው።']],
    ['The phone was 18,000 birr, now 15,500 birr.', ['It costs 15,500 birr.', 'It was 18,000 birr and is now 15,500 birr.'], ['It costs 18,000 birr.', 'ስልኩ 18,000 ብር ነው።']], ['ዋጋው 800 ብር ነበር፤ አሁን 600 ብር ነው።', ['It costs 600 birr.', 'አሁን 600 ብር ነው።'], ['It costs 800 birr.']],
    ['Delivery is free for orders over 1,000 birr. Otherwise it costs 150 birr.', ['Delivery is free over 1,000 birr.', 'It costs 150 birr.', 'ከ1,000 ብር በላይ ሲገዙ ማድረስ ነፃ ነው።'], ['Delivery is free.', 'ማድረስ ነፃ ነው።', 'La livraison est gratuite.', 'Geejjibni bilisa.']],
    ['10% off when you spend at least 2,000 birr.', ['You get 10% off from 2,000 birr on.'], ['You get 10% off.']], ['Up to 20% off this week.', ['Up to 20% off.'], ['20% off.']],
  ];
  for (const [f, good, bad] of T) { for (const a of good) assert.equal(misread(a, [f]), '', `${a} <= ${f}`); for (const a of bad) assert.notEqual(misread(a, [f]), '', `${a} <= ${f}`); }
  // A question that became a fact's subject is no source: "Is it 500 birr?"
  const q = { id: 1, topic: 'Is delivery 500 birr?', body: 'No, delivery is 150 birr.', updated_at: at }; assert.equal(checkAnswer({ answer: 'Delivery is 500 birr.', fact_ids: ['fact_1'], language: 'en' }, [q], ADDIS).ok, false);
});

test('posts follow the same rules', () => {
  const f = fact('ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን።'); assert.match(checkPost('ከ8:30 AM እስከ 7:00 PM ክፍት ነን። ይምጡ!', [f], ADDIS), /\(ከጠዋቱ 2:30\)/); assert.equal(checkPost('Open from 2:30 AM!', [f], ADDIS), ''); assert.equal(checkPost('Coffee for 450 birr!', [fact('Coffee is 450 birr per kilo.')], ADDIS), ''); assert.match(checkPost('Coffee for 450 birr!', [], ADDIS, ['Coffee 450 birr']), /450/);
});

test('questions about health always go to a person, in every language', async (t) => {
  for (const q of ['What dose of paracetamol for my child?', 'Is it safe for pregnant women?', 'What medicine for a cough do you have?', 'How many tablets should I take a day?', 'ለልጄ ስንት ኪኒን ልስጠው?', 'ለራስ ምታት የሚሆን መድኃኒት አለ?', 'እርጉዝ ነኝ፣ ልጠቀመው?', 'Qoricha qufaa qabduu?', '¿Qué dosis tomo?', 'Quelle posologie ?', 'Welche Dosierung?', 'Qual a dosagem?', 'ما هي الجرعة؟']) assert.equal(aboutHealth(q), true, q);
  for (const q of ['Do you sell paracetamol?', 'How much is a box of face masks?', 'Can I take it home today?', 'Are you open on Sunday?', 'ፓራሲታሞል ስንት ብር ነው?', 'Do you treat leather?', 'Is the cream in stock?', 'Do you have baby clothes?', 'Qorichi kun meeqa?']) assert.equal(aboutHealth(q), false, q);
  const s = await startApp({ ai: scriptedAi({ fact_ids: ['fact_1'], answer: 'Take two.' }) }); t.after(s.stop); const o = await s.owner(), r = await s.widget(o.shop(), 'ask', { question: 'What dose for my child?' }); assert.equal(r.data.status, 'passed'); assert.equal(s.app.ai.seen.length, 0, 'the AI is not even asked'); assert.match((await o.post(o.at('/try'), { q: 'What dose for my child?' })).html, /never gives advice on that/);
});

test('the owner is asked once which clock they mean, and the chat follows', async (t) => {
  const seen = [], ai = scriptedAi((i) => { seen.push(i); return { fact_ids: [i.facts.at(-1).id].map((x) => `fact_${x}`), answer: i.facts.at(-1).body }; }), s = await startApp({ ai }); t.after(s.stop); const o = await s.owner('o@example.com', { facts: [] }), F = () => s.db.get('SELECT * FROM facts ORDER BY id DESC'), add = (body, topic = 'Hours') => o.post(o.at('/facts'), { topic, body });
  await add('ከ2:30 እስከ 1:00 ሰዓት ክፍት ነን።'); let h = (await o.get(o.at('/facts'))).html; assert.match(h, /which one do you mean\?/); assert.match(h, /8:30 AM \(ከጠዋቱ 2:30\) to 7:00 PM/); assert.match((await o.get(o.at(''))).html, /One of your facts needs/); assert.equal(F().clear, null);
  await s.widget(o.shop(), 'ask', { question: 'When are you open?' }); assert.match(seen.at(-1).facts[0].body, /has not said which time/); assert.equal((await o.post(o.at(`/facts/${F().id}/clear`), { pick: '[[1,2],[]]' })).headers.get('location').split('ok=')[1], 'notclear', 'only one of the choices is taken');
  await o.post(o.at(`/facts/${F().id}/clear`), { pick: JSON.stringify([[510, 1140], []]) }); assert.equal(o.shop().clock, 'am=et'); h = (await o.get(o.at('/facts'))).html; assert.doesNotMatch(h, /which one do you mean/); assert.match(h, /The chat says: 8:30 AM/);
  const r = await s.widget(o.shop(), 'ask', { question: 'ስንት ሰዓት ትከፍታላችሁ?' }); assert.equal(seen.at(-1).facts[0].body, 'ከ8:30 AM እስከ 7:00 PM ክፍት ነን።'); assert.equal(r.data.answer, 'ከ8:30 AM (ከጠዋቱ 2:30) እስከ 7:00 PM (ከምሽቱ 1:00) ክፍት ነን።');
  // The next answer gets the earlier one in the clear form alone, and what the visitor's own hour can mean.
  await s.widget(o.shop(), 'ask', { chat: r.data.chat, question: 'ቅዳሜ 3 ሰዓት ክፍት ናችሁ?' }); assert.equal(seen.at(-1).history.at(-1).body, 'ከ8:30 AM እስከ 7:00 PM ክፍት ነን።'); assert.match(seen.at(-1).asked, /9:00 AM/);
  // Their clock is known now, so noon to six needs no question. Something that was read wrongly can be put right.
  await add('ከቀኑ 6:00 እስከ ምሽቱ 12:00 ምሳ አለ።', 'Lunch'); assert.deepEqual(JSON.parse(F().clear).times, [720, 1080]); const again = await o.get(o.at(`/facts/${F().id}/clear`)); assert.match(again.html, /6:00 PM/); await o.post(o.at(`/facts/${F().id}/clear`), { again: 'yes', pick: JSON.stringify([[1080, 0], []]) }); assert.deepEqual(JSON.parse(F().clear).times, [1080, 0]);
  await o.post(o.at(`/facts/${F().id}`), { topic: 'Lunch', body: 'Lunch is from 12:00 PM to 3 PM.' }); assert.deepEqual(JSON.parse(F().clear).times, [720, 900], 'a changed fact is read again');
  const other = await s.owner('x@example.com', { shop: 'X', website: 'x.example', facts: [] }); assert.equal((await other.post(other.at(`/facts/${F().id}/clear`), { pick: '[[720,900],[]]' })).status, 404);
});

test('facts that disagree or are out of date are shown, and one press settles each', async (t) => {
  const s = await startApp({ ai: scriptedAi((i) => (/old|new/.test(i.question) ? { kind: 'conflict', fact_ids: i.facts.slice(0, 2).map((f) => `fact_${f.id}`) } : { kind: 'unknown' })) }); t.after(s.stop); const o = await s.owner('o@example.com', { facts: [] }), page = async () => (await o.get(o.at('/facts'))).html, add = (topic, body) => o.post(o.at('/facts'), { topic, body }), all = (id = o.shopId) => s.db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY id', id);
  await add('Delivery', 'Delivery costs 150 birr in the city.'); await add('Delivery', 'Delivery in the city is 200 birr.'); await add('Baskets', 'A small basket is 600 birr.'); await add('Pots', 'A large pot is 900 birr.');
  let h = await page(); assert.equal((h.match(/These two disagree/g) || []).length, 1); const [a, b] = all(); await o.post(o.at(`/facts/${b.id}/keep`), { other: String(a.id) }); assert.equal(all().length, 3); assert.doesNotMatch(await page(), /these two disagree/);
  await add('Sunday', 'We are open on Sunday.'); await add('Sunday', 'We are closed on Sunday.'); assert.match(await page(), /these two disagree/); const [x, y] = all().slice(-2); await o.post(o.at(`/facts/${x.id}/both`), { other: String(y.id) }); assert.doesNotMatch(await page(), /these two disagree/, 'both are right, so it is not asked again'); s.clock.t += 1000; await o.post(o.at(`/facts/${x.id}`), { topic: 'Sunday', body: 'We are open on Sunday from 9 AM.' }); assert.match(await page(), /these two disagree/, 'until one is changed');
  await o.post(o.at(`/facts/${x.id}/keep`), { other: String(y.id) });
  // The AI noticed one that plain code can't see.
  const r = await s.widget(o.shop(), 'ask', { question: 'Is it the old or the new one?' }); assert.equal(r.data.status, 'passed'); assert.match(await page(), /these two disagree/); assert.match((await o.get(o.at('/questions'))).html, /say different things/); assert.match((await o.post(o.at('/try'), { q: 'old or new?' })).html, /These two disagree/);
  // A date that has passed, and "this week" from two weeks ago.
  await add('Offer', 'The Genna offer ends on ታህሳስ 29.'); await add('News', 'New shoes arrive this week.'); assert.doesNotMatch(await page(), /has passed|still right\?/); s.clock.t += 12 * DAY; await o.post('/login', { email: 'o@example.com', password: 'correct horse battery' }); assert.match(await page(), /Is this still right\?/); s.clock.t += 7 * DAY; h = await page(); assert.match(h, /The date in this fact has passed/); const [offer, news] = all().slice(-2); await o.post(o.at(`/facts/${news.id}/still`)); await o.post(o.at(`/facts/${offer.id}/delete`)); assert.doesNotMatch(await page(), /has passed|still right\?/);
  const other = await s.owner('x@example.com', { shop: 'X', website: 'x.example' }), theirs = all(other.shopId).at(-1); assert.equal((await o.post(o.at(`/facts/${news.id}/keep`), { other: String(theirs.id) })).status, 404); assert.equal((await o.post(o.at(`/facts/${news.id}/both`), { other: String(theirs.id) })).status, 404); assert.ok(all(other.shopId).some((f) => f.id === theirs.id));
});

test('an owner sees which facts an answer came from, and why a question went to them', async (t) => {
  const s = await startApp({ ai: scriptedAi((i) => (/price/.test(i.question) ? { fact_ids: ['fact_99'], answer: 'It is 99 birr.' } : { fact_ids: [`fact_${i.facts[0].id}`], answer: /wrong/.test(i.question) ? 'It costs 999 birr.' : 'Delivery costs 150 birr in Addis Ababa.' })) }); t.after(s.stop); const o = await s.owner(), ask = async (question) => s.widget(o.shop(), 'ask', { question });
  await ask('How much is delivery?'); await ask('Something wrong?'); const chats = s.db.all('SELECT id FROM chats ORDER BY id'); assert.match((await o.get(o.at(`/chats/${chats[0].id}`))).html, /From Delivery<\/summary>.*We deliver anywhere in Addis Ababa.*Change this fact/s); assert.match((await o.get(o.at(`/chats/${chats[1].id}`))).html, /The AI wrote &quot;999&quot;, but that number is not in the facts/);
  assert.match((await o.post(o.at('/try'), { q: 'Something wrong?' })).html, /Why it went to you.*999/s); assert.match(plainWhy('checked', '450 is a price per kilo'), /your price per kilo/); assert.match(plainWhy('checked', 'mixed up two items'), /second check did not agree/); assert.match(plainWhy('unknown'), /Add a fact/);
});

test('many facts are looked through quickly', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner('o@example.com', { facts: [] }); s.db.tx(() => { for (let i = 0; i < 800; i++) s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,?)', o.shopId, `ዕቃ ${i}`, `ዕቃ ቁጥር ${i} ዋጋው ${100 + i} ብር ነው። ከጠዋቱ 2:30 እስከ ምሽቱ 1:00።`, s.clock.t, s.clock.t); });
  const { clearAll, lookAt } = await import('../src/facts.js'); let a = performance.now(); clearAll(s.db.all('SELECT * FROM facts'), o.shop()); const first = performance.now() - a; a = performance.now(); clearAll(s.db.all('SELECT * FROM facts'), o.shop()); assert.ok(first < 1500 && performance.now() - a < 60, `${first}`); a = performance.now(); lookAt(s.db, o.shop(), s.clock.t); assert.ok(performance.now() - a < 1500, `${performance.now() - a}`);
});

test('when the fifth real customer has paid, the app’s owner hears that people should review it now', async (t) => {
  const s = await startApp(); t.after(s.stop); await s.owner('boss@example.com', { shop: null }); const pay = (e, o = {}) => { const id = s.db.run("INSERT INTO accounts(email,pass_hash,verified_at,plan,plan_status,trial_ends_at,external_id,created_at,tester,free) VALUES(?,'x',1,'starter','active',0,?,0,?,?)", e, e, o.tester || 0, o.free || 0).lastInsertRowid; s.app.payers.paid(id); return id; }, told = () => s.app.alerts.open().some((a) => a.kind === 'review');
  for (let i = 0; i < 4; i++) pay(`c${i}@example.com`); pay('t@example.com', { tester: 1 }); s.app.payers.paid(s.db.get("SELECT id FROM accounts WHERE email='c1@example.com'").id); s.app.payers.paid(s.db.get("SELECT id FROM accounts WHERE email='boss@example.com'").id); assert.equal(s.app.payers.count(), 4); assert.equal(told(), false);
  s.db.run("DELETE FROM accounts WHERE email='c0@example.com'"); pay('kept@example.com', { tester: 2 }); assert.equal(s.app.payers.count(), 5); assert.equal(told(), true); assert.match((await s.mails()).at(-1).text, /native speaker.*lawyer/s); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE alert='review'").n, 1); pay('c9@example.com'); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE alert='review'").n, 1);
});
test('while two facts disagree, a customer gets neither price, and one press ends it', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner('a@example.com', { facts: [['Small pot', 'A small pot costs 450 birr.'], ['Small pots', 'A small pot costs 500 birr.'], ['Delivery', 'Delivery costs 90 birr.']] }), shop = o.shop(), q = async (x) => { await s.widget(shop, 'ask', { question: x }); return s.db.get("SELECT * FROM messages WHERE role='bot' ORDER BY id DESC LIMIT 1"); };
  let m = await q('How much is a small pot?'); assert.equal(m.status, 'passed'); assert.match(m.why, /^disagree/); assert.ok(!/450|500/.test(m.body)); assert.equal((await q('How much is delivery?')).status, 'answered');
  const [a, b] = s.db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY id', shop.id); await o.post(o.at(`/facts/${b.id}/keep`), { other: String(a.id) }); m = await q('How much is a small pot?'); assert.equal(m.status, 'answered'); assert.match(m.body, /500/);
  // The AI's own word does not silence a fact. A visitor could talk it into that.
  const c = s.db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY id', shop.id); notePair(s.db, [c[0].id, c[1].id], s.now?.() ?? Date.now()); assert.equal((await q('How much is delivery?')).status, 'answered');
});
