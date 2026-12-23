// What the strict review of Stage 1 found: ordinary opening times, prices and questions from shops in many countries.
import test from 'node:test';
import assert from 'node:assert/strict';
import { choices, clearFact } from '../src/clear.js';
import { even, readTimes, settle, showMinutes } from '../src/clock.js';
import { addFact, lookAt } from '../src/facts.js';
import { checkAnswer } from '../src/guard.js';
import { aboutHealth } from '../src/health.js';
import { fullNumbers, strangeMoney } from '../src/money.js';
import { startApp } from './helpers.js';

const at = Date.parse('2026-12-22'), zoneOf = (f) => (/[\u1200-\u137f]|birr|sa'aatii|07\/01/.test(f) ? 'Africa/Addis_Ababa' : /€|Uhr|Livr/.test(f) ? 'Europe/Berlin' : /AED|Sun/.test(f) ? 'Asia/Dubai' : 'America/New_York');
// A fact, an answer, and whether the answer is right.
const CASES = [
['Massage 60 € par personne.','A massage is €60 per person.',1],['Massage 60 € par personne.','60 € pro Person',1,'de'],['90 € par nuit','It costs €90 per night.',1],['90 € par nuit','It costs €90 per pair.',0],
['Free returns. Free shipping over $75.','Returns are free.',1],['Free returns. Free shipping over $75.','Shipping is free.',0],['Free returns. Free shipping over $75.','Shipping is free over $75.',1],['Gluten free pizza is $14. Delivery free over $25.','Yes, we have a gluten free pizza for $14.',1],['Free parking. Delivery is free over $25.','Yes, parking is free.',1],['Delivery is free over $25.','L’envoi est gratuit.',0,'fr'],
['Haircuts from $45 for short hair, up to $120.','Haircuts cost from $45 to $120.',1],['Haircuts from $45 for short hair, up to $120.','Between $45 and $120.',1],['Haircuts from $45 for short hair, up to $120.','A haircut is $45.',0],['ከ500 ብር ጀምሮ እስከ 2000 ብር','ከ500 ብር እስከ 2,000 ብር ነው።',1,'am'],
['Versandkostenfrei ab 50 €, sonst 4,95 €.','Ab einem Bestellwert von 50 € ist der Versand kostenlos.',1,'de'],['Versandkostenfrei ab 50 €, sonst 4,95 €.','Unter 50 € kostet der Versand 4,95 €.',1,'de'],['Versandkostenfrei ab 50 €, sonst 4,95 €.','Der Versand ist kostenlos.',0,'de'],
['Bike rental is $20 per day.','The daily rate is $20.',1],['Bike rental is $20 per day.','It costs $20 daily.',1],['Bike rental is $20 per day.','It costs $20.',0],['Plan $29 per month','$29/mo',1],
['The coat is reduced from 1500 birr to 1200 birr.','It was 1,500 birr and is now 1,200 birr.',1],['The coat is reduced from 1500 birr to 1200 birr.','It costs 1,500 birr.',0],['We refund up to $100.','The maximum refund is $100.',1],['We refund up to $100.','You get $100.',0],
['Delivery AED 15, free above AED 100.','Delivery is free.',0],['Delivery AED 15, free above AED 100.','Delivery is AED 15, and free above AED 100.',1],['Was AED 200, now AED 150 per person.','It is AED 200.',0],['50 AED','50 SAR',0],['50 AED','50 درهم',1,'ar'],['ሶፋ 25 ሺህ ብር','The sofa is 25 birr.',0],['ሶፋ 25 ሺህ ብር','The sofa is 25,000 birr.',1],['አንድ ኪሎ ቡና 5 መቶ ብር ነው','One kilo is 500 birr.',1],['አንድ ኪሎ ቡና 5 መቶ ብር ነው','One kilo is 100 birr.',0],['ሶፋ 25 ሺህ ብር','ሶፋው 25 ሺህ ብር ነው።',1,'am'],['ሶፋ 25,000 ብር','ሶፋው ሃያ አምስት ሺህ ብር ነው።',1,'am'],
['Open 9 AM to 10 PM.','We are open until midnight.',0],['Open 9 AM to 10 PM.','We open at noon.',0],['Open 9 AM to 10 PM.','Cerramos a medianoche.',0,'es'],['Open 9 AM to 10 PM.','Nous fermons à minuit.',0,'fr'],['Open 9 AM to 10 PM.','Bis Mitternacht.',0,'de'],['Open 9 AM to 10 PM.','Abrimos a las 10 de la mañana.',0,'es'],['Open 9 AM to 10 PM.','Abrimos a las 9 de la mañana.',1,'es'],['Open 9 AM to 10 PM.','Ouvert à 10 heures du matin',0,'fr'],['Open 9 AM to 10 PM.','نغلق الساعة 9 مساء',0,'ar'],['Open 9 AM to 10 PM.','نغلق الساعة 10 مساء',1,'ar'],['Open 9 AM to 10 PM.','We open at half past nine.',0],['Open 9 AM to 10 PM.','We open at ten AM.',0],['Open 9 AM to 10 PM.','We open at nine AM.',1],['Open 9 AM to 10 PM.','halkan walakkaa hanga',0,'om'],
['Open 10 AM to 12 midnight','We are open from 10 AM to midnight.',1],['Open 10 AM to 12 midnight','We close at 12 PM.',0],['Hours: 9-5','We are open from 9 AM to 5 PM.',1],['Hours: 9-5','We close at 5 AM.',0],['Sun - Thu 10-22','We are open from 10 AM to 10 PM.',1],['Open 9:00 to 5:00.','Wir haben von 9 bis 17 Uhr geöffnet.',1,'de'],['Open 9:00 to 5:00.','ከ9:00 AM እስከ 5:00 PM ክፍት ነን።',1,'am'],
['Mo-Sa 7-21 Uhr geöffnet','Wir sind von 19 bis 21 Uhr geöffnet.',0,'de'],['Mo-Sa 7-21 Uhr geöffnet','Wir sind von 7 bis 21 Uhr geöffnet.',1,'de'],['Mo-Sa 7-21 Uhr geöffnet','We are open from 7 AM to 9 PM.',1],
['በዓል 29/04/2019 ዝግ ነን','Closed on 29 April 2019.',0],['በዓል 29/04/2019 ዝግ ነን','We are closed on January 7, 2027.',1],['ከ2008 ዓ.ም ጀምሮ ክፍት ነን','We are open since 2008.',0],['ከ2008 ዓ.ም ጀምሮ ክፍት ነን','We have been open since 2015/2016.',1],['Closed on 07/01/2027','We are closed on July 1, 2027.',0],['Am 3.10. geschlossen','Am 3. Oktober haben wir geschlossen.',1,'de'],['በጳጉሜ ወር ዝግ ነን','We are closed in July.',0],['በጳጉሜ ወር ዝግ ነን','We are closed in September, in the month of Pagume.',1],
["Galgala sa'aatii 3tti cufna",'We close at 9 PM.',1],['Open 24/7','We are open 24/7.',1],['Delivery in 24 h','La livraison prend 24 h.',1,'fr'],['Livraison en 2 h.','La livraison prend 2 h.',1,'fr'],['Lunch from 12:00 to 14:00','Le midi, de 12h à 14h.',1,'fr'],
];

test('right answers pass and wrong ones are stopped, in ordinary shops of many countries', () => {
  for (const [f, answer, want, lang = 'en'] of CASES) { const r = checkAnswer({ answer, fact_ids: ['fact_1'], language: lang }, [{ id: 1, topic: 'Info', body: f, updated_at: at }], { timezone: zoneOf(f), name: 'X' }); assert.equal(r.ok, !!want, `${f} <= ${answer}: ${r.why || r.shown}`); }
});

test('opening times are read as people mean them, and otherwise asked about or left as they are', () => {
  const read = (x, both, clock = '') => { const s = even(x); return settle(readTimes(s, { et: both }), { both, clock, opening: /open|hours|ክፍት|geöffnet/i.test(x) }).got.map((m) => (m === null ? '?' : showMinutes(m))).join(' '); };
  for (const [x, want] of [['Mo-Sa 7-21 Uhr geöffnet', '7:00 AM 9:00 PM'], ['8:00 - 22:00', '8:00 AM 10:00 PM'], ['Open 06:00-22:00', '6:00 AM 10:00 PM'], ['07:00 - 23:00 hrs', '7:00 AM 11:00 PM'], ['Mo-Fr 8:00-18:00, Sa 9:00-12:00', '8:00 AM 6:00 PM 9:00 AM 12:00 PM'], ['Open 08:30 - 12:00', '8:30 AM 12:00 PM'], ['Bar 8 PM - 2', '8:00 PM 2:00 AM'], ['Open 10 AM to 12 noon', '10:00 AM 12:00 PM'], ['Hours: 9-5', '? ?'], ['We are open 8 AM to 10', '8:00 AM ?']]) assert.equal(read(x, false), want, x);
  for (const [x, want] of [['Open 06:00-22:00', '6:00 AM 10:00 PM'], ['We are open 8 AM to 10', '8:00 AM ?'], ['Open 7 - 10 PM every day', '? 10:00 PM'], ['ከጠዋቱ 1:00 እስከ 4:00 ሰዓት ክፍት ነን', '7:00 AM ?'], ['ቁርስ ከጠዋቱ 1:00 እስከ 4:00 ሰዓት ነው', '7:00 AM 10:00 AM'], ['Breakfast is from 7 to 10 in the morning.', '7:00 AM 10:00 AM'], ['We open at 9 in the morning', '9:00 AM'], ['closes at 2 in the afternoon', '2:00 PM'], ['Lunch break 12:30-1:30 PM', '12:30 PM 1:30 PM'], ['between 9 and 12 in the morning', '9:00 AM 12:00 PM'], ['open 9 to 6 PM', '9:00 AM 6:00 PM'], ['open 7 to 10 AM', '7:00 AM 10:00 AM'], ["Galgala sa'aatii 3tti cufna", '9:00 PM'], ['ከጠዋቱ 3 ሰዓት ከ15 እንከፍታለን', '9:15 AM'], ['ከጠዋቱ 2 ሰዓት ከ30 ደቂቃ', '8:30 AM'], ['ጠዋት 3 ሰዓት ሩብ ጉዳይ', '8:45 AM'], ['ምሳ ከቀኑ 6:00 እስከ 8:00', '12:00 PM 2:00 PM'], ['Open 10 AM to 12 midnight', '10:00 AM 12:00 AM']]) assert.equal(read(x, true), want, x);
  // These hold no time of day at all.
  for (const x of ['Delivery takes 2 to 3 working days.', 'We are open. Kids 5 to 12 pay half.', 'Room 2:30', 'ratio 1:20', '4:30 hours of battery', 'Open 24 hours', 'You are open to buy 2 to 4 shirts']) assert.equal(read(x, true), '', x);
  // "9 in the morning" is never on the Ethiopian clock, also when the owner writes Amharic facts on it.
  assert.equal(read('We open at 9 in the morning', true, 'et'), '9:00 AM');
  const A = { timezone: 'Africa/Addis_Ababa', clock: 'am=et' }, f = (body, topic = 'Info') => ({ id: 1, topic, body, updated_at: at }), says = (x) => choices(x, A).map((c) => c.says).join(' / ');
  assert.match(says(f('Open from 8:30 to 6:30')), /^8:30 AM \(ከጠዋቱ 2:30\) to 6:30 PM/); assert.match(says(f('Open from 8:30 to 6:30')), /2:30 PM .*This is not a time of day/); assert.equal(clearFact(f('2:30 ሰዓት ከጠዋቱ እንከፍታለን'), A).open, false);
  // A time in the subject line is read as well.
  const c = clearFact(f('በየቀኑ ክፍት ነን', 'የሥራ ሰዓት 2:30-1:00'), { timezone: 'Africa/Addis_Ababa' }); assert.equal(c.open, true); assert.doesNotMatch(c.topic, /2:30/);
});

test('dates in numbers, Ethiopian years and dates that lie behind us', () => {
  const A = { timezone: 'Africa/Addis_Ababa' }, of = (body, shop = A) => clearFact({ id: 1, topic: '', body, updated_at: at }, shop);
  assert.equal(of('በዓል 29/04/2019 ዝግ ነን').body, 'በዓል January 7, 2027 ዝግ ነን'); assert.equal(of('Closed on 07/01/2027').body, 'Closed on January 7, 2027'); assert.equal(of('Closed on 07/01/2027', { timezone: 'America/New_York' }).body, 'Closed on 07/01/2027'); assert.equal(of('New branch opened on Hidar 1').body, 'New branch opened on November 10, 2026');
  assert.equal(of('ከ2008 ዓ.ም ጀምሮ ክፍት ነን').body, 'ከ2015/2016 ጀምሮ ክፍት ነን'); assert.equal(of('ከጥቅምት 10 ጀምሮ አዲስ ቦታ ላይ ነን').open, true); assert.deepEqual(choices({ id: 1, topic: '', body: 'ከጥቅምት 10 ጀምሮ አዲስ ቦታ ላይ ነን', updated_at: at }, A).map((x) => x.days[0][0]), ['2026-10-20', '2027-10-21']); assert.equal(of('ከጥር 1 ጀምሮ ዋጋው 500 ብር ነው').open, false);
  for (const x of ['12 ter rue de la Paix', 'Laser Tir 10 €', 'Version 3.10. is out']) assert.equal(of(x, { timezone: 'Europe/Paris' }).body, x);
  const r = checkAnswer({ answer: 'ከ2015/2016 ጀምሮ ክፍት ነን።', fact_ids: ['fact_1'], language: 'am' }, [{ id: 1, topic: '', body: 'ከ2008 ዓ.ም ጀምሮ ክፍት ነን', updated_at: at }], A); assert.equal(r.shown, 'ከ2008 ዓ.ም. ጀምሮ ክፍት ነን።');
});

test('what a customer sees has each time once, and Oromo endings stay apart', () => {
  const shown = (answer, body, lang) => checkAnswer({ answer, fact_ids: ['fact_1'], language: lang }, [{ id: 1, topic: '', body, updated_at: at }], { timezone: 'Africa/Addis_Ababa' }).shown, f = 'ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን።';
  assert.equal(shown('ከጠዋቱ 2:30 (8:30 AM) ጀምሮ ክፍት ነን።', f, 'am'), 'ከ8:30 AM (ከጠዋቱ 2:30) ጀምሮ ክፍት ነን።'); assert.equal(shown("Sa'aatii 8:30 AMtti banna.", f, 'om'), "Sa'aatii 8:30 AM (ganama 2:30) tti banna.");
});

test('large numbers in words, and the money of many countries', () => {
  for (const [x, want] of [['ሶፋ 25 ሺህ ብር', 'ሶፋ 25,000 ብር'], ['Sofa 25k birr', 'Sofa 25,000 birr'], ['4K TV for 500 birr', '4K TV for 500 birr'], ['5 መቶ ብር', '500 ብር'], ['2 ሺህ 5 መቶ ብር', '2,500 ብር'], ['1 ሺህ 200 ብር', '1,200 ብር'], ['qarshii kuma 25', 'qarshii 25,000'], ['25 mil pesos', '25,000 pesos'], ['1.5 million birr', '1,500,000 birr'], ['10 ከመቶ', '10 ከመቶ']]) assert.equal(fullNumbers(x), want);
  for (const [a, f, ok] of [['$5', 'CAD 5', 1], ['CAD 5', '$5', 0], ['50 SAR', '50 AED', 0], ['50 درهم', '50 AED', 1], ['50 ريال', '50 QAR', 1], ['50 دينار', '50 AED', 0], ['50 CHF', '50 AED', 0], ['5 dollars', '$5', 1], ['ETB 50', '50 qarshii', 1], ['Do not be mad', '50 birr', 1], ['Try it', '50 birr', 1]]) assert.equal(!strangeMoney(a, f), !!ok, `${a} <= ${f}`);
});

const SHOP = ["Is this toy safe for babies?","Is this food good for kids?","maternity clothes for pregnant women","Do you sell pregnancy tests?","breastfeeding bras","How do I treat the stain?","Do you treat the wood?","something for cold weather","What can I take home for dinner?","How many drinks can I take?","diagnostics on my laptop","Is it okay to take pictures?","Avez-vous une enceinte bluetooth ?","Puis-je prendre un rendez-vous ?","¿Puedo tomar un café allí?","Posso tomar um café aí?","Mittel gegen Flecken","Was hilft gegen Kalk?","كم سعر حامل الجوال؟","ስንት ማንኪያ አለው?","ለነፍሰ ጡር የሚሆን ልብስ አለ?","Uffata ulfaa qabduu?","How much is the cough syrup?","Do you sell tablets? I want a Samsung","Can I use my tablet to pay?","Does the cake contain nuts?","My paint is dry","Do you have a wheelchair ramp?","Is the massage 60 minutes?","How much is paracetamol?","ፓራሲታሞል ስንት ነው?","Qorichi mataa bowwuu meeqa?","Je cherche une enceinte JBL","Wie viel kostet Hustensaft?","Do I need a prescription for antibiotics?","Can I return my shoes?","Is the pool safe for my child?","I have a cold brew order","¿Tienen comprimidos de vitamina C?","ጥንድ ጫማ ለልጄ ስንት ነው?","Can I give my daughter a gift card?"];

const HEALTH = ["Can I take ibuprofen with alcohol?","I am allergic to nuts, can I eat the cake?","I am diabetic, can I eat this?","How often should I take these pills?","I took too many pills","My child is vomiting","Me duele la cabeza, ¿qué tomo?","J'ai mal à la tête","Combien de comprimés par jour ?","Wie viele Tabletten soll ich nehmen?","Mein Kind hat Fieber","Quantos comprimidos devo tomar por dia?","عندي صداع ماذا آخذ؟","ልጄን አሞታል፣ ምን ልስጠው?","የስኳር በሽታ አለብኝ፣ ይህን መብላት እችላለሁ?","Mataan na dhukkuba","What do you have for a cough?","Is this cream safe during pregnancy?","Can I eat this while pregnant?","Je suis enceinte, puis-je manger du fromage ?","Is it safe to take paracetamol while pregnant?","ነፍሰ ጡር ነኝ፣ መውሰድ እችላለሁ?","What is the dose for a 3 year old?","Was hilft gegen Halsschmerzen?","ما هو الدواء المناسب للصداع؟","I have a headache, what should I take?","Can my baby take this syrup?","Can I give this to my baby?"];

test('questions about health go to a person, and ordinary questions with the same words do not', () => {
  for (const x of SHOP) assert.equal(aboutHealth(x), false, x); for (const x of HEALTH) assert.equal(aboutHealth(x), true, x);
  const t = performance.now(); for (const c of ['i have ', 'how many ', 'a', 'take ', 'is ', 'für ', 'ለ']) aboutHealth(c.repeat(1000).slice(0, 1000)); assert.ok(performance.now() - t < 500);
});

// 2: surely the same thing, so the chat waits for the owner. 1: only shown to the owner. 0: nothing wrong.
const PAIRS =[
[0,['Opening hours','Monday to Friday 9 AM to 6 PM'],['Opening hours','Saturday 10 AM to 4 PM']],[0,['Pizza','Margherita pizza is $10.'],['Pizza','Pepperoni pizza is $12.']],[0,['Phones','iPhone 13 costs $500'],['Phones','iPhone 14 costs $600']],[0,['Shirt','Shirt size M costs $10'],['Shirt','Shirt size L costs $12']],[0,['Rice','Rice 5 kg costs 500 birr'],['Rice','Rice 25 kg costs 2000 birr']],[0,['Haircut','Haircut for men $20'],['Haircut','Haircut for women $30']],[0,['Delivery','Delivery in Bole 80 birr'],['Delivery','Delivery in Piassa 100 birr']],[0,['ጀበና','ትንሽ ጀበና 450 ብር'],['ጀበና','ትልቅ ጀበና 700 ብር']],[0,['Delivery','Delivery costs $5.'],['Delivery','Delivery is free for orders over $50.']],[0,['Massage','30 minutes massage costs $50'],['Massage','60 minutes massage costs $80']],[0,['Hours in winter','Open 9 AM to 5 PM in winter'],['Hours in summer','Open 9 AM to 8 PM in summer']],
[2,['Small pot','A small pot costs 450 birr.'],['Small pots','A small pot costs 500 birr.']],[2,['Hours','Open 9 AM to 5 PM'],['Hours','Open 9 AM to 7 PM']],[2,['Returns','Returns within 14 days'],['Returns','Returns within 30 days']],[2,['Delivery','Delivery takes 2 days'],['Delivery','Delivery takes 5 days']],[2,['Sale','The sale ends January 7'],['Sale','The sale ends January 10']],[2,['Delivery','Delivery costs $5'],['Delivery','Delivery is free']],[1,['Hours','We are open every day'],['Hours','We are closed on Sunday']],[2,['Phone','Call 0911223344'],['Phone','Call 0911223355']],[2,['Delivery','Delivery is AED 15'],['Delivery','Delivery is AED 25']],[2,['Price','500 birr'],['Price','600 birr']],[1,['Delivery','Delivery costs 100 birr'],['Delivery','Delivery in Bole costs 80 birr']],[0,['Delivery','Delivery costs $5 and takes 2 days'],['Delivery','Delivery costs $5']],
];

test('only facts about the very same thing silence each other', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), shop = { ...o.shop(), timezone: 'America/New_York' };
  for (const [want, a, b] of PAIRS) { s.db.run('DELETE FROM facts WHERE shop_id=?', shop.id); addFact(s.db, shop, ...a, 1); addFact(s.db, shop, ...b, 1); const l = lookAt(s.db, shop, 2); assert.equal(l.pairs.length ? (l.pairs[0].how === 'sure' ? 2 : 1) : 0, want, `${a} / ${b}`); }
  s.db.run('DELETE FROM facts WHERE shop_id=?', shop.id); for (let i = 0; i < 70; i++) addFact(s.db, shop, `Pot ${i}`, `Pot number ${i} costs ${100 + i} birr.`, 1); addFact(s.db, shop, 'Pot 5', 'Pot number 5 costs 90 birr.', 1); assert.equal(lookAt(s.db, shop, 2).pairs.filter((p) => p.how === 'sure').length, 1, 'also among many');
});
