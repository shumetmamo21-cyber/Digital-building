// What the first run with the real AI showed, on 24 December 2026: right answers that plain code stopped, and wrong ones that it let through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerTask, checkTask } from '../src/ai/prompts.js';
import { allLeft } from '../src/answer.js';
import { wordsOf } from '../src/gloss.js';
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
