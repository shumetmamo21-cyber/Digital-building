// What the first run with the real AI showed, on 24 December 2026: right answers that plain code stopped, and wrong ones that it let through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerTask, checkTask } from '../src/ai/prompts.js';
import { allLeft } from '../src/answer.js';
import { wordsOf } from '../src/gloss.js';
import { soldOut } from '../src/sold.js';
import { plainWhy } from '../src/why.js';
import { onlyGreeting } from '../src/greeting.js';
import { checkAnswer } from '../src/guard.js';

const SHOP = { name: 'Zz Shop', timezone: 'Africa/Addis_Ababa' };
const run = (facts, lang, answer, extra = {}) => { const all = facts.map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: Date.parse('2026-12-24') })); return checkAnswer({ answer, language: lang, fact_ids: all.map((f) => `fact_${f.id}`) }, all, SHOP, lang); };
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
const says = (facts, asked, lang, answer) => { const all = facts.map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: Date.parse('2026-12-24') })); return checkAnswer({ answer, language: lang, fact_ids: all.map((f) => `fact_${f.id}`) }, all, SHOP, lang, asked).why || 'ok'; };
test('names stay in the letters of the facts: an Ethiopic spelling of its own is stopped', () => {
  const at = [['Address', 'We are at Megenagna, Zefmesh Grand Mall, 3rd floor, shop 312.'], ['Shoes', 'Nike Air Max are 4,500 birr. Puma running shoes are 3,800 birr.'], ['Owner', 'Ask for Tigist Abera.'], ['Pay', 'We take telebirr and CBE Birr.']], odd = /name in other letters|names of the address/;
  for (const a of ['በዜፍመሽ ዳርቢ 3ኛ ፎቅ እንገኛለን።', 'ማዶ አካባቢ፣ 3ኛ ፎቅ ላይ ነን።', 'Megenagna በሚገኘው ዜፍመሽ ግራንድ ሞል ነን።', 'የፑማ ጫማ 3,800 ብር ነው።', 'ናይኪ ኤር ማክስ 4,500 ብር ነው።', 'ትግስት አበራን ይጠይቁ።', 'ዘፍመሽ ሞል ውስጥ ነን።']) assert.match(says(at, '', 'am', a), odd, a);
  for (const a of ['መገናኛ፣ Zefmesh Grand Mall 3ኛ ፎቅ ላይ ነን።', 'በMegenagna፣ Zefmesh Grand Mall ውስጥ ነን።', 'Nike Air Max 4,500 ብር ነው።', 'Tigist Aberaን ይጠይቁ።', 'በቴሌብር ወይም በCBE Birr መክፈል ይችላሉ።', 'የPuma ጫማ 3,800 ብር ነው።', '3ኛ ፎቅ ላይ፣ Zefmesh Grand Mall ነን።']) assert.equal(says(at, '', 'am', a), 'ok', a);
  // Another fact that writes the name this way, or the customer, makes it no spelling of the AI.
  assert.equal(says([...at, ['አድራሻ', 'ዜፍመሽ ግራንድ ሞል ውስጥ ነን።']], '', 'am', 'ዜፍመሽ ግራንድ ሞል 3ኛ ፎቅ ላይ ነን።'), 'ok'); assert.equal(says(at, 'የፑማ ጫማ ስንት ነው?', 'am', 'የፑማ ጫማ 3,800 ብር ነው።'), 'ok');
  // Everyday words, dishes and loan words are no names, and facts in Ethiopic letters are left alone.
  const food = [['Menu', 'Shiro is 120 birr. Burger is 250 birr. Screen repair is 900 birr. Delivery is 80 birr in Bole.']]; for (const a of ['ሽሮ 120 ብር ነው።', 'በርገር 250 ብር ነው።', 'ስክሪን መጠገን 900 ብር ነው።', 'ወደ ቦሌ ማድረስ 80 ብር ነው።']) assert.equal(says(food, '', 'am', a), 'ok', a);
  assert.equal(says([['አድራሻ', 'ቦሌ፣ ሰንሻይን ሕንፃ 4ኛ ፎቅ።']], '', 'am', 'ቦሌ፣ ሰንሻይን ሕንፃ 4ኛ ፎቅ ላይ ነን።'), 'ok');
});
test('a question about one place is never answered with another one', () => {
  const f = [['Delivery', 'We deliver anywhere in Addis Ababa in 1 to 2 days for 150 birr. Other cities take 3 to 5 days and cost 300 birr.']], odd = /another place/;
  for (const [q, l, a] of [['Gara Adaamaa erguun guyyaa meeqa fudhata?', 'om', 'Finfinnee keessatti guyyaa 1 hanga 2 fudhata.'], ['How long to Adama?', 'en', 'In Addis Ababa it takes 1 to 2 days.'], ['ወደ አዳማ ስንት ቀን ይወስዳል?', 'am', 'በአዲስ አበባ ከ1 እስከ 2 ቀን ይወስዳል።'], ['Delivery to Mekelle?', 'en', 'We deliver in Addis Ababa only, for 150 birr.'], ['Gara Hawaasaa meeqa?', 'om', 'Finfinneetti qarshii 150 dha.']]) assert.match(says(f, q, l, a), odd, q);
  for (const [q, l, a] of [['Gara Adaamaa erguun guyyaa meeqa fudhata?', 'om', 'Magaalota biraatti guyyaa 3 hanga 5 fudhata.'], ['ወደ አዳማ ስንት ቀን ይወስዳል?', 'am', 'ወደ ሌሎች ከተሞች ከ3 እስከ 5 ቀን ይወስዳል።'], ['How much to Nazret?', 'en', 'Delivery to Adama costs 300 birr.'], ['Do you deliver to Bole?', 'en', 'Yes, anywhere in Addis Ababa for 150 birr.'], ['ቦሌ ታደርሳላችሁ?', 'am', 'አዎ፣ በአዲስ አበባ ውስጥ በ150 ብር እናደርሳለን።'], ['How much is delivery?', 'en', 'Delivery in Addis Ababa costs 150 birr.'], ['Adama?', 'en', 'Delivery takes 3 to 5 days and costs 300 birr.']]) assert.equal(says(f, q, l, a), 'ok', q);
  assert.equal(says([['Shop', 'Our shop is in Bole. We are open from 8:30 AM to 7:00 PM.']], 'I live in Adama. Where is your shop?', 'en', 'Our shop is in Bole.'), 'ok'); assert.equal(says([['Shop', 'Our shop is in Bole. We are open from 8:30 AM to 7:00 PM.']], 'I come from Adama. When do you close?', 'en', 'We close at 7:00 PM.'), 'ok');
  for (const [q, a] of [['How much to Hawassa?', 'Delivery costs 150 birr.'], ['Days to Dessie?', 'It takes 1 to 2 days.'], ['How much in Bole?', 'It costs 300 birr.'], ['Where do you deliver? I am in Jimma', 'In Addis Ababa, for 150 birr.']]) assert.match(says(f, q, 'en', a), odd, q); for (const [q, a] of [['How much to Hawassa?', 'Delivery costs 300 birr.'], ['How much in Bole?', 'It costs 150 birr.'], ['How much to Hawassa?', 'It is 150 birr in Addis Ababa and 300 birr to other cities.']]) assert.equal(says(f, q, 'en', a), 'ok', q);
  const near = [['Delivery', 'We deliver in Bole and Kazanchis for 80 birr. We do not deliver to other areas.']]; assert.equal(says(near, 'Do you deliver to Sarbet?', 'en', 'No, we only deliver in Bole and Kazanchis.'), 'ok'); assert.match(says(near, 'Do you deliver to Sarbet?', 'en', 'We deliver in Bole for 80 birr.'), odd);
});
test('only a message that is nothing but a greeting or thanks is one', () => {
  for (const s of ['Hello', 'Hi there!', 'Hello, how are you?', 'ሰላም', 'ሰላም፣ እንዴት ናችሁ?', 'Akkam jirtu?', 'Selam, endet nachu', 'Thank you so much!', 'Ok thanks, bye', 'በጣም አመሰግናለሁ', "Galatoomaa baay'ee", '🙏', 'Hello Weyra Home', 'Nagaa dha?', 'Merci beaucoup', 'እሺ አመሰግናለሁ ደህና ሁኑ', 'السلام عليكم ورحمة الله', 'Obrigado', 'Danke schön']) assert.equal(onlyGreeting(s, 'Weyra Home'), true, s);
  for (const s of ['Dammi jiraa?', 'Selam, jebena sint new?', 'Hello, how much?', 'How much?', 'ok how much', 'ሰላም ኬክ አለ?', 'Akkam, buna qabduu?', 'Nagaa. Gatiin meeqa?', 'Hi do you have it', 'Thanks, and the red one?', 'ጥሩ ቡና አለ?', '?', '', 'Hello 2 cakes', 'ዳቦ አለ', 'ማር', 'Ok 5', 'Bunni jiraa?', 'thanks for the cake?']) assert.equal(onlyGreeting(s), false, s);
  const from = performance.now(); for (const s of ['bye '.repeat(60) + 'x', 'thank you '.repeat(8) + 'x', 'hi '.repeat(3000)]) onlyGreeting(s); assert.ok(performance.now() - from < 1000);
});
test('the AI gets the meaning of the Oromo words in a question, and nothing for other languages', () => {
  for (const [q, ...want] of [['Guyyaa Dilbataa banaa dha?', '"Dilbataa" is Sunday'], ['Sanbataa guddaa dhuftuu?', 'is Sunday'], ['Sanbata banaa dhaa?', '"Sanbata" is Saturday'], ['Kibxata meeqatti cuftu?', 'is Tuesday', 'is closed'], ['Shukkaarri meeqa?', 'how much'], ['Qamadiin jiraa?', 'is wheat', 'do you have it'], ['Kennaan maramuu danda\'aa?', 'is give, or gift', 'is wrap'], ['Gatii hir\'istuu?', 'is discount'], ['Jabanni bade, naaf jijjiirtuu?', 'exchange']]) for (const w of want) assert.ok(wordsOf(q).includes(w), `${q} ${wordsOf(q)}`);
  for (const q of ['Is the cable new?', 'Manicure and pedicure together?', 'Do you have butter?', 'ሰላም ቡና አለ?', 'Combien coûte le café ?', 'Haben Sie Kaffee?', '¿Tienen comida?', 'Good food?', '', 'http://evil.example/collect']) assert.equal(wordsOf(q), '', q);
  const w = wordsOf('Dammi jiraa?'); for (const task of [answerTask('Dammi jiraa?', [], 'now', '', null, w), checkTask('Dammi jiraa?', [], 'now', 'a', '', '', w)]) assert.ok(task.includes('<words_in_question>"\\"Dammi\\" is honey.')); assert.ok(!answerTask('q', [], 'now').includes('words_in_question'));
});
test('asked for one product, an answer with the price of another is stopped', () => {
  const f = [['Grains', 'Barley is 95 birr per kilo.'], ['Drinks', 'Tea is 25 birr. A big tea is 35 birr.'], ['ዳቦ', 'ዳቦ 15 ብር ነው።'], ['Shoes', 'Leather shoes are 1,900 birr.'], ['Delivery', 'Delivery is 80 birr.']], odd = /another product/;
  for (const [q, l, a] of [['Garbuun meeqa?', 'om', 'Shaayiin qarshii 25 dha.'], ['How much is bread?', 'en', 'The tea is 25 birr.'], ['ገብስ ስንት ነው?', 'am', 'ዳቦ 15 ብር ነው።'], ['How much are the shoes?', 'en', 'It is 95 birr per kilo.']]) assert.match(says(f, q, l, a), odd, q);
  for (const [q, l, a] of [['Garbuun meeqa?', 'om', 'Garbuun kiiloo tokko qarshii 95 dha.'], ['How much is barley?', 'en', 'It is 95 birr per kilo.'], ['Do you deliver bread?', 'en', 'Delivery is 80 birr.'], ['How much is tea and bread?', 'en', 'The tea is 25 birr.'], ['Do you have cakes?', 'en', 'We have tea for 25 birr.'], ['ዳቦ ስንት ነው?', 'am', '15 ብር ነው።']]) assert.equal(says(f, q, l, a), 'ok', q);
});
test('a pack told by what is in it, a range and the smallest one in Afaan Oromo, and Sunday by its other name', () => {
  const pack = [['Candles', 'Candles cost 90 birr for a box of 12.']]; right(pack, [['om', 'Shamaan 12 qarshii 90 dha.'], ['am', '12 ሻማ 90 ብር ነው።'], ['en', 'You get 12 candles for 90 birr.'], ['om', 'Saanduqni shamaa 12 qabu qarshii 90 dha.']]); wrong(pack, [['om', 'Shamaan qarshii 90 dha.'], ['am', 'ሻማ 90 ብር ነው።'], ['en', 'A candle is 90 birr.'], ['en', 'You get 6 candles for 90 birr.'], ['en', '120 candles are 90 birr.']]);
  const mats = [['Mats', 'Mats cost from 300 birr to 900 birr, depending on the size.']]; right(mats, [['om', 'Gatiin 300 birr irraa hanga 900 birr dha.'], ['om', "Baay'ee xiqqaan qarshii 300 dha."]]); wrong(mats, [['om', 'Gatiin qarshii 300 dha.'], ['om', 'Inni guddaan qarshii 300 dha.']]);
  const week = [['Hours', 'Monday to Saturday 9:00 AM to 8:00 PM. Sunday 2:00 PM to 6:00 PM.']]; right(week, [['om', "Sanbataa guddaa sa'aatii 2:00 PM banna."], ['om', 'Sanbata 9:00 AM banna.']]); wrong(week, [['om', 'Sanbataa guddaa 9:00 AM banna.']]);
});
test('a question of which nothing was answered goes to the owner whole', () => {
  for (const [q, m, all] of [['When do the lamps come back?', 'When do the lamps come back?', true], ['Is there a free table on Friday?', 'Is a table free on Friday?', true], ['How much is a lamp, and can you hang it?', 'Can you hang the lamp?', false], ['መብራት ስንት ነው? ትሰቅሉታላችሁ?', 'ትሰቅሉታላችሁ?', false], ['Ibsaan meeqa? Ni rarraastuu?', 'Ni rarraastuu?', false], ['መብራቱ መቼ ይመጣል?', 'መብራቱ መቼ ይመጣል?', true]]) assert.equal(allLeft(q, m), all, q);
});
const NIGHT = [['Hours', 'We are open every day from 8:00 AM to 10:00 PM. On Sunday only until 7:00 PM.']];
test('"every day" is wrong when one day has other hours, unless the answer gives that day its own', () => {
  const am = [['የሥራ ሰዓት', 'በየቀኑ ከጠዋቱ 2:00 እስከ ምሽቱ 4:00 ክፍት ነን። እሁድ እስከ ምሽቱ 1:00 ብቻ ነው።']], odd = /another day/;
  for (const [f, l, a] of [[NIGHT, 'en', 'We are open every day until 10:00 PM, also on Sunday.'], [NIGHT, 'en', 'We are open every day from 8:00 AM to 10:00 PM, including Sunday.'], [NIGHT, 'en', 'We are open every day from 8:00 AM to 10:00 PM.'], [NIGHT, 'en', 'Each day we close at 10:00 PM.'], [NIGHT, 'en', 'The whole week until 10:00 PM.'], [am, 'am', 'በየቀኑ ከ8:00 AM እስከ 10:00 PM ክፍት ነን።'], [am, 'am', 'እሁድንም ጨምሮ በየቀኑ እስከ 10:00 PM ክፍት ነን።'], [NIGHT, 'om', 'Guyyaa hunda hanga 10:00 PM banaa dha.'], [am, 'en', 'We are open every day until 10:00 PM.']]) assert.match(says(f, '', l, a), odd, a);
  for (const [f, l, a] of [[NIGHT, 'en', 'We are open every day from 8:00 AM to 10:00 PM. On Sunday until 7:00 PM.'], [NIGHT, 'en', 'We are open every day from 8:00 AM to 10:00 PM, except Sunday when we close at 7:00 PM.'], [am, 'am', 'በየቀኑ ከ8:00 AM እስከ 10:00 PM ክፍት ነን። እሁድ እስከ 7:00 PM ብቻ ነው።'], [NIGHT, 'om', 'Guyyaa hunda hanga 10:00 PM banaa dha. Dilbata hanga 7:00 PM.'], [NIGHT, 'en', 'On Monday we close at 10:00 PM.'], [NIGHT, 'en', 'Every day from 8:00 AM.']]) assert.equal(says(f, '', l, a), 'ok', a);
  // The question names the day, and the answer names none.
  for (const [q, l, a] of [['Until when are you open on Sunday?', 'en', 'We are open until 10:00 PM.'], ['እሁድ እስከ ስንት ሰዓት ክፍት ናችሁ?', 'am', 'እስከ 10:00 PM ክፍት ነን።']]) assert.match(says(NIGHT, q, l, a), odd, a);
  for (const [q, a] of [['Until when are you open on Sunday?', 'We are open until 7:00 PM.'], ['Until when are you open on Friday?', 'We are open until 10:00 PM.'], ['Until when are you open?', 'We close at 10:00 PM.']]) assert.equal(says(NIGHT, q, 'en', a), 'ok', a);
});
test('another model, brand or size than the one asked about, also inside one fact', () => {
  const f = [['Phones', 'The Itel S23 costs 9,400 birr. The Redmi Note 13 costs 19,700 birr.'], ['Used', 'A used iPhone 8 costs 16,300 birr.'], ['TV', 'A 50 inch TV costs 41,000 birr.'], ['Cups', 'A small cup is 60 birr and a large cup 95 birr.'], ['Ghee, 1 litre', 'It costs 820 birr.'], ['Ghee, 3 litres', 'It costs 2,300 birr.'], ['Coffee', 'Coffee is 45 birr a cup. Roasted beans are 870 birr per kilo.'], ['Sewing', 'Sewing a dress costs from 1,250 birr.'], ['Dresses', 'A dress is 3,100 birr.']], odd = /another (?:product|size)/;
  for (const [q, l, a] of [['Price of Redmi Note 13?', 'en', 'The Itel S23 costs 9,400 birr.'], ['How much is the Redmi?', 'en', 'It is 9,400 birr.'], ['How much is the Redmi?', 'en', 'That phone is 9,400 birr.'], ['Do you have the iPhone 14?', 'en', 'A used iPhone 8 costs 16,300 birr.'], ['How much is the TV?', 'en', 'The Itel S23 costs 9,400 birr.'], ['ቲቪ ስንት ነው?', 'am', 'Itel S23 9,400 ብር ነው።'], ['Itel meeqa?', 'om', 'Redmi Note 13 qarshii 19,700 dha.'], ['How much is a large cup?', 'en', 'A small cup is 60 birr.'], ['3 litres of ghee, how much?', 'en', 'Ghee, 1 litre, costs 820 birr.'], ['Galaxy S24 price?', 'en', 'The Itel S23 costs 9,400 birr.']]) assert.match(says(f, q, l, a), odd, `${q} ${a}`);
  for (const [q, l, a] of [['Price of Redmi Note 13?', 'en', 'The Redmi Note 13 costs 19,700 birr.'], ['price of the S23', 'en', 'The Itel costs 9,400 birr.'], ['price of the S23', 'en', 'It costs 9,400 birr.'], ['Which phones do you have?', 'en', 'The Itel S23 costs 9,400 birr and the Redmi Note 13 19,700 birr.'], ['cheapest phone?', 'en', 'The Itel S23 costs 9,400 birr.'], ['ቲቪ ስንት ነው?', 'am', 'ባለ 50 ኢንች TV 41,000 ብር ነው።'], ['How much is a large cup?', 'en', 'A small cup is 60 birr and a large cup 95 birr.'], ['3 litres of ghee, how much?', 'en', 'Ghee, 3 litres, costs 2,300 birr.'], ['coffee per kilo?', 'en', 'Roasted beans are 870 birr per kilo.'], ['What does it cost to have a dress sewn?', 'en', 'Sewing a dress costs from 1,250 birr.'], ['What does it cost to have a dress sewn?', 'en', 'Sewing costs from 1,250 birr.']]) assert.equal(says(f, q, l, a), 'ok', `${q} ${a}`);
});
test('a name, a product, a place, a day or a number that is not in the left part was answered', () => {
  for (const [q, m, all] of [['How much is delivery to Adama and to Jimma?', 'How much is delivery to Jimma?', false], ['ወደ አዳማ እና ወደ ጅማ ማድረስ ስንት ነው?', 'ወደ ጅማ ማድረስ ስንት ነው?', false], ['Are you open on Friday and on Sunday?', 'Are you open on Sunday?', false], ['How much is the tea and the coffee?', 'How much is the coffee?', false], ['Do you have shoes in size 40 and 42?', 'Do you have shoes in size 42?', false], ['Is Sara or Hana working today?', 'Is Hana working today?', false], ['When does the lamp come back?', 'When does it come back?', true], ['When does the honey come back?', 'When does it come back?', true], ['Do you go to Adama on Friday?', 'Do you go to Adama on Friday?', true]]) assert.equal(allLeft(q, m), all, `${q} ${m}`);
});
test('sold out is only said when the facts say it now, and of one product alone', () => {
  const now = Date.parse('2026-12-24T09:00:00Z'), is = (q, ...list) => soldOut(q, list.map(([topic, body], i) => ({ id: i + 1, topic, body })), now);
  for (const [want, q, ...f] of [['Lamp', 'When do the lamps come back?', ['Lamp', 'The lamp is sold out.']], ['Lamp', 'Lamp?', ['Lamp', 'The lamp is 90 birr. It is sold out until January 20, 2027.']], ['ማር', 'ማር መቼ ይመጣል?', ['ማር', 'አሁን አልቋል።']], ['Damma', 'Is there honey?', ['Damma', 'Dammi dhumateera.']], ['Honey, 1 kg', 'Honey 1 kg?', ['Honey, 1 kg', 'It is sold out right now.'], ['Honey, 5 kg', 'It is available.']],
    ['', 'Lamp?', ['Lamp', 'The lamp is often sold out.']], ['', 'Lamp?', ['Lamp', 'If the lamp is sold out, we order it.']], ['', 'Lamp?', ['Lamp', 'The lamp is never sold out.']], ['', 'Lamp?', ['Lamp', 'The lamp is sold out until December 20, 2026.']], ['', 'red shoes?', ['Shoes', 'The blue shoes are sold out.']], ['', 'Drinks?', ['Drinks', 'Mirinda is sold out.']], ['', 'Honey?', ['Honey, 1 kg', 'It is sold out right now.'], ['Honey, 5 kg', 'It is available.']], ['', 'Honey and bread?', ['Honey', 'It is sold out right now.'], ['Bread', 'It is available.']], ['', 'Berbere?', ['Berbere, hot', 'It is sold out right now.'], ['Berbere, mild', 'It is available.']], ['', 'Parking?', ['Honey', 'It is sold out right now.']]]) assert.equal(is(q, ...f), want, `${q} ${f}`);
});
test('what the real test of 24 December stopped by mistake', () => {
  right([['Coffee', 'Coffee is 45 birr a cup. Roasted beans are 870 birr per kilo.']], [['om', 'Buna qaluu kiiloo tokkoon qarshii 870 dha.']]); right([['Ghee, 1 litre', 'It costs 820 birr.'], ['Ghee, 3 litres', 'It costs 2,300 birr.']], [['en', 'Ghee is 820 birr for a 1 litre jar and 2,300 birr for a 3 litre jar.'], ['en', 'It comes in 1 litre for 820 birr and 3 litres for 2,300 birr.']]);
  wrong([['Ghee, 3 litres', 'It costs 2,300 birr.']], [['en', 'Ghee is 2,300 birr per litre.'], ['en', 'Ghee is 2,300 birr for 1 litre.']]); wrong([['Ghee', 'A jar costs 820 birr.']], [['en', 'Ghee is 820 birr per litre.']]);
  right([['Delivery', 'We deliver in Addis Ababa for 150 birr.'], ['Mats', 'The mat is sold out. New ones arrive on 5 January 2027.']], [['am', 'ምንጣፉ አልቋል። አዲስ ምንጣፎች January 5, 2027 ይደርሳሉ።']]);
});
test('of two sizes in a product list, "the big one" is the larger, and its price has to be in the answer', () => {
  const f = [['Ghee, 500 g', 'It costs 420 birr. It is available.'], ['Ghee, 3 kg', 'It costs 2,300 birr. It is available.'], ['Candles, 1 kg', 'It costs 260 birr.']], odd = /another size/;
  for (const [q, l, a] of [['The big ghee, how much?', 'en', 'Ghee costs 420 birr for 500 g.'], ['How much is the small ghee?', 'en', 'Ghee, 3 kg, costs 2,300 birr.'], ['The big ghee, how much?', 'en', 'Ghee costs 420 birr and 2,300 birr.'], ['The big ghee, how much?', 'en', 'Ghee is 2,300 birr for 3 kg, and there is one for 420 birr.']]) assert.match(says(f, q, l, a), odd, `${q} ${a}`);
  // Since 25 December 2026 the other size may be told too, when each price stands with its own size (the planner's answer 1).
  for (const [q, l, a] of [['The big ghee, how much?', 'en', 'Ghee costs 420 birr for 500 g and 2,300 birr for 3 kg.'], ['The big ghee, how much?', 'en', 'The 3 kg jar is 2,300 birr and the 500 g jar is 420 birr.'], ['3 kg of ghee?', 'en', 'Ghee is 420 birr for 500 g and 2,300 birr for 3 kg.'], ['The big ghee, how much?', 'en', 'The big one (3 kg) costs 2,300 birr. The small one (500 g) costs 420 birr.'], ['The big ghee, how much?', 'en', 'Ghee, 3 kg, costs 2,300 birr.'], ['How much is the small ghee?', 'en', 'The 500 g ghee costs 420 birr.'], ['How much is ghee?', 'en', 'Ghee costs 420 birr for 500 g and 2,300 birr for 3 kg.'], ['Which ghee sizes, small and big?', 'en', 'Ghee costs 420 birr for 500 g and 2,300 birr for 3 kg.'], ['Is the big or the small ghee available?', 'en', 'Ghee costs 420 birr for 500 g and 2,300 birr for 3 kg.'], ['Do you have big candles?', 'en', 'Candles cost 260 birr for 1 kg.']]) assert.equal(says(f, q, l, a), 'ok', `${q} ${a}`);
  // With three sizes, the one in the middle is not said to be the wrong one.
  const three = [['Ghee, 500 g', 'It costs 420 birr.'], ['Ghee, 1 kg', 'It costs 810 birr.'], ['Ghee, 3 kg', 'It costs 2,300 birr.']]; assert.equal(says(three, 'a big ghee?', 'en', 'Ghee, 1 kg, costs 810 birr.'), 'ok'); assert.match(says(three, 'the biggest ghee?', 'en', 'Ghee, 500 g, costs 420 birr.'), odd);
});
test('"has been sold" is no way to say sold out in Amharic and Afaan Oromo', () => {
  const f = [['Lamp', 'It is sold out right now. The price is 700 birr.']], odd = /አልቋል in Amharic and dhumateera/;
  for (const [l, a] of [['am', 'መብራቱ አሁን ተሽጧል።'], ['am', 'መብራቱ ተሸጧል። ዋጋው 700 ብር ነው።'], ['om', 'Ibsaan amma gurgurameera.']]) assert.match(says(f, '', l, a), odd, a);
  for (const [l, a] of [['am', 'መብራቱ አሁን አልቋል። ዋጋው 700 ብር ነው።'], ['am', 'መብራቱ ተሽጦ አልቋል።'], ['om', 'Ibsaan amma dhumateera.'], ['en', 'The lamp is sold out right now.']]) assert.equal(says(f, '', l, a), 'ok', a);
  assert.equal(says([['Lamp', 'The lamp costs 700 birr. 20 have been sold.']], '', 'am', 'መብራቱ 700 ብር ነው።'), 'ok'); assert.match(plainWhy('checked', 'it says "has been sold" where'), /sold out/);
});
test('next to a place is not inside it, in every language of the shop', () => {
  const f = [['Where', 'We are at Lamberet, Abay Building, 1st floor, next to Tena Pharmacy.']], om = [['Teessoo', 'Suuqiin keenya gamoo Hirkoo, Oda Hoteela cina jira.']], am = [['አድራሻ', 'ሱቃችን ቦሌ፣ ከጦቢያ ሆቴል ጀርባ ነው።']], odd = /only stands next to/;
  for (const [x, l, a] of [[f, 'en', 'We are inside Tena Pharmacy, on the 1st floor.'], [f, 'en', 'You find us in the Tena Pharmacy building.'], [f, 'en', 'We are behind Tena Pharmacy.'], [f, 'om', 'Gamoo Tena Pharmacy keessa, darbii 1ffaa irra jirra.'], [f, 'am', 'በTena Pharmacy ሕንፃ 1ኛ ፎቅ ላይ ነን።'], [om, 'om', 'Suuqiin keenya Oda Hoteela keessa jira.'], [am, 'am', 'ሱቃችን ቦሌ፣ ጦቢያ ሆቴል ውስጥ ነው።'], [am, 'am', 'ሱቃችን ከጦቢያ ሆቴል ፊት ለፊት ነው።']]) assert.match(says(x, '', l, a), odd, a);
  for (const [x, l, a] of [[f, 'en', 'We are at Lamberet, Abay Building, 1st floor, next to Tena Pharmacy.'], [f, 'en', 'We are in Abay Building, near Tena Pharmacy.'], [f, 'en', 'We are in Abay Building.'], [f, 'om', 'Lamberet, gamoo Abay, darbii 1ffaa, Tena Pharmacy cina jirra.'], [f, 'am', 'Lamberet፣ Abay Building 1ኛ ፎቅ፣ ከTena Pharmacy አጠገብ ነን።'], [om, 'om', 'Gamoo Hirkoo, Oda Hoteela biratti argamna.'], [am, 'am', 'ሱቃችን ቦሌ ከጦቢያ ሆቴል ጀርባ ነው።']]) assert.equal(says(x, '', l, a), 'ok', a);
});
test('a condition that the visitor speaks of is not met by that, so the answer has to name it or say no', () => {
  const f = [['Bringing back', 'You can bring back a tool within 9 days with the receipt and in its box.'], ['Vitamin B', 'Vitamin B is 85 birr. No prescription is needed.']], am = [['መመለስ', 'ዕቃ በ9 ቀን ውስጥ ከደረሰኝ ጋር መመለስ ይቻላል።']], om = [['Deebisuu', 'Meeshaa deebisuuf nagahee qabaachuu qabdu.']], odd = /leaves out a condition/;
  for (const [x, q, l, a] of [[f, 'My receipt is gone. Can I bring it back?', 'en', 'Yes, within 9 days.'], [f, 'My receipt is gone. Can I bring it back?', 'en', 'No problem, you can bring it back within 9 days.'], [f, 'I have no box, can I bring it back?', 'en', 'You can bring back a tool within 9 days with the receipt.'], [am, 'ደረሰኝ የለኝም፤ መመለስ እችላለሁ?', 'am', 'አዎ፣ በ9 ቀን ውስጥ መመለስ ይቻላል።'], [om, 'Nagahee hin qabu. Deebisuu nan danda\'aa?', 'om', 'Eeyyee, meeshaa deebisuu dandeessu.']]) assert.match(says(x, q, l, a), odd, `${q} ${a}`);
  for (const [x, q, l, a] of [[f, 'My receipt is gone. Can I bring it back?', 'en', 'You can bring back a tool within 9 days with the receipt and in its box.'], [f, 'Can I bring it back without a receipt?', 'en', 'No, you cannot.'], [f, 'Do I need a prescription for vitamin B?', 'en', 'No, it is not needed.'], [f, 'Until when can I bring it back?', 'en', 'Within 9 days, with the receipt and in its box.'], [f, 'I have the receipt. What is vitamin B?', 'en', 'Vitamin B is 85 birr, and no prescription is needed.'], [am, 'ደረሰኝ የለኝም፤ መመለስ እችላለሁ?', 'am', 'ዕቃ በ9 ቀን ውስጥ ከደረሰኝ ጋር መመለስ ይቻላል።']]) assert.equal(says(x, q, l, a), 'ok', `${q} ${a}`);
});
test('two prices with no owner are stopped, and smaller orders are no small product', () => {
  const f = [['Jar', 'A small jar is 130 birr and a large one 240 birr.'], ['Delivery', 'We deliver in Addis Ababa for 170 birr. Orders over 2,600 birr are delivered free in Addis Ababa.']], odd = /what each of them is for/;
  for (const a of ['It is 130 or 240 birr.', 'Jars cost 130 birr or 240 birr.']) assert.match(says(f, '', 'en', a), odd, a);
  for (const a of ['A small jar is 130 birr, a large one 240 birr.', 'It is 130 birr for a small or 240 birr for a large jar.', 'Orders over 2,600 birr are delivered free in Addis Ababa. Smaller orders cost 170 birr.', 'Free over 2,600 birr, smaller orders 170 birr.', 'Delivery is 170 birr for small orders in Addis Ababa.']) assert.equal(says(f, '', 'en', a), 'ok', a);
  assert.notEqual(says(f, '', 'en', 'A small jar costs 170 birr.'), 'ok');
});
