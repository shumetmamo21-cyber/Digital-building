// What the first run with the real AI showed, on 24 December 2026: right answers that plain code stopped, and wrong ones that it let through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer } from '../src/guard.js';

const SHOP = { name: 'Zz Shop', timezone: 'Africa/Addis_Ababa' };
const run = (facts, lang, answer, extra = {}) => { const all = facts.map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: Date.parse('2026-12-24') })); return checkAnswer({ answer, language: lang, fact_ids: all.map((f) => `fact_${f.id}`) }, all, SHOP, lang, extra); };
const right = (facts, rows) => { for (const [lang, a, extra] of rows) { const r = run(facts, lang, a, extra); assert.equal(r.ok, true, `${a}\n${r.why}`); } }, wrong = (facts, rows) => { for (const [lang, a, extra] of rows) assert.equal(run(facts, lang, a, extra).ok, false, a); };

test('Arat Kilo is a place and no weight', () => {
  const town = [['Delivery', 'We deliver in Piassa, Arat Kilo and 6 Kilo for 60 birr. It takes 2 days.'], ['Where', 'Our shop is near Sidist Kilo.']];
  right(town, [['en', 'Yes, we deliver in Piassa for 60 birr.'], ['en', 'Delivery to Arat Kilo costs 60 birr.'], ['en', 'We are near Sidist Kilo.'], ['am', 'ወደ ፒያሳ በ60 ብር እናደርሳለን።'], ['om', "Piassa keessatti qarshii 60n ni geessina."]]);
  right([['ማድረስ', 'ወደ ፒያሳ፣ አራት ኪሎ እና ስድስት ኪሎ 60 ብር ነው። እናደርሳለን።']], [['am', 'ወደ ፒያሳ ማድረስ 60 ብር ነው።'], ['en', 'We deliver to Piassa for 60 birr.']]);
  right([['Delivery', 'Delivery to 4 Kilo and Amist Kilo is 80 birr.']], [['en', 'Delivery to Amist Kilo is 80 birr.'], ['om', "Geessuun qarshii 80 dha."]]);
  // Four kilos of meat stay four kilos, and a price per kilo stays one.
  wrong([['ሥጋ', 'የበሬ ሥጋ በኪሎ 900 ብር ነው።']], [['am', 'የበሬ ሥጋ 900 ብር ነው።']]); wrong([['Coffee', 'Coffee is 900 birr per kilo. We deliver.']], [['en', 'Coffee is 900 birr.']]); wrong([['Offer', 'Four kilos cost more. 4 kilo of teff is 600 birr.']], [['en', 'Teff is 600 birr.']]);
});
test('a day with other hours is not a closed day', () => {
  const hours = [['Hours', 'We are open every day from 8:00 AM to 10:00 PM. On Sunday only until 7:00 PM.']];
  right(hours, [['en', 'We are open every day from 8:00 AM to 10:00 PM, except Sunday when we close at 7:00 PM.'], ['en', 'Every day until 10:00 PM, except on Sunday, when we close at 7:00 PM.'], ['am', 'በየቀኑ ከ8:00 AM እስከ 10:00 PM ክፍት ነን፤ ከእሁድ በስተቀር። እሁድ እስከ 7:00 PM ብቻ ነው።'], ['om', 'Guyyaa hunda 8:00 AM hanga 10:00 PM banaa dha, Dilbata malee. Dilbata hanga 7:00 PM qofa.']]);
  wrong(hours, [['en', 'We are open every day except Sunday.'], ['en', 'We are open every day except Sunday, from 8:00 AM to 10:00 PM.'], ['en', 'We are open every day from 8:00 AM to 10:00 PM, except Sunday when we close at 10:00 PM.']]);
  right([['Hours', 'We are open every day from 8:30 AM to 7:30 PM, on Friday closed from 12:00 PM to 2:00 PM.']], [['en', 'We are open every day from 8:30 AM to 7:30 PM, except Friday, when we close from 12:00 PM to 2:00 PM.']]);
});
test('"qarshii" can mean money, and an amount beside it still has to stand in the facts', () => {
  const pay = [['Ways to pay', 'You can pay with telebirr, CBE Birr or bank transfer. In Addis Ababa you can also pay cash on delivery. Delivery is 150 birr.']];
  right(pay, [['om', 'Telebirr, CBE Birr ykn dabarsa baankii irratti qarshii kaffaluu dandeessu.'], ['om', 'Finfinnee keessatti yeroo meeshaan isin gahu qarshii callaa kaffaluu dandeessu.'], ['om', 'Karaa baankii qarshii erguu dandeessu.'], ['om', 'Qarshii harkaa ni fudhanna.'], ['om', 'Geessuun qarshii 150 dha.']]);
  wrong(pay, [['om', 'Shantama qarshii kaffaluu dandeessu.'], ['om', 'Qarshii shantama kaffaltu.'], ['om', 'Kudhashan qarshii kaffaltu.'], ['om', 'Qarshii kaffaltan dhibba lama.'], ['om', 'Dhibbatama qarshii callaa kaffaltu.'], ['om', 'Qarshii 90 callaa kaffaltu.']]);
});
test('an old price in the plural is an old price', () => {
  const shoes = [['Shoes', 'Leather shoes were 2,400 birr, now 1,900 birr.']];
  right(shoes, [['am', 'የቆዳ ጫማዎች 2,400 ብር ነበሩ፣ አሁን 1,900 ብር ናቸው።'], ['am', 'ጫማው 2,400 ብር ነበረ፣ አሁን 1,900 ብር ነው።'], ['om', 'Kopheen gogaa qarshii 2,400 turan, amma qarshii 1,900 dha.'], ['es', 'Los zapatos costaban 2.400 birr, ahora cuestan 1.900 birr.']]);
  wrong(shoes, [['am', 'የቆዳ ጫማዎች 2,400 ብር ናቸው።'], ['am', 'የቆዳ ጫማዎች 1,900 ብር ነበሩ።'], ['om', 'Kopheen qarshii 1,900 turan.']]);
});
test('an age limit may be said with "years"', () => {
  const kids = [['Children', "Children's braids are 200 birr for ages up to 10. They take 2 hours."]];
  right(kids, [['am', 'ለእስከ 10 ዓመት ልጆች 200 ብር ነው።'], ['en', 'For children up to 10 years it is 200 birr.'], ['om', "Ijoollee hanga waggaa 10tiif qarshii 200 dha."]]);
  right([['Bed', 'Children under 5 stay free. An extra bed takes 2 days to order.']], [['en', 'Children under 5 years stay free.'], ['am', 'ከ5 ዓመት በታች ያሉ ልጆች በነፃ ይቆያሉ።']]);
  wrong(kids, [['en', 'For children up to 2 years it is 200 birr.'], ['en', 'It takes 10 hours.']]); wrong([['Warranty', 'Phones have a 12 month warranty.']], [['en', 'Phones have a 12 year warranty.']]);
});
test('a full plate is not the half plate, and the smallest one has the lowest price', () => {
  const food = [['Kitfo', 'Kitfo costs 420 birr, and half a plate is 230 birr.']];
  right(food, [['en', 'Half a plate of kitfo is 230 birr, and a full plate is 420 birr.'], ['en', 'A half plate is 230 birr. A full plate is 420 birr.'], ['om', 'Walakkaan saanii qarshii 230, guutuun qarshii 420 dha.'], ['am', 'ግማሽ ክትፎ 230 ብር ነው።']]); wrong(food, [['en', 'A full plate is 230 birr.'], ['en', 'Half a plate is 420 birr.']]);
  const baskets = [['Baskets', 'Baskets cost from 600 birr to 1,800 birr, depending on the size.']];
  right(baskets, [['en', 'The smallest one costs 600 birr.'], ['om', 'Inni xiqqaan qarshii 600 dha.'], ['am', 'በጣም ትንሹ 600 ብር ነው።']]); wrong(baskets, [['en', 'A basket costs 600 birr.'], ['en', 'The smallest one costs 1,800 birr.']]);
});
