// What a strict review of 25 December 2026 tried on src/beside.js and src/latin.js: right answers that must get through, questions about something
// else, and answers beside the question. No fact stands behind them, because only the question and the answer are held against each other here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { asks, besideIt, nothingAnswered } from '../src/beside.js';
import { wordsOf } from '../src/gloss.js';
import { guessLang } from '../src/lang.js';
import { meanings } from '../src/latin.js';

// The question, and full answers to it.
const RIGHT = {
  'When are you open?': ['From 9 to 6.', '9-6', 'Mon-Sat 9-6', 'Weekdays 9 to 6', 'Every weekday.', 'By appointment only.', 'We are open to ideas and open every day.'],
  'When do you close?': ['At 9.', 'At nine.'],
  'What time do you open?': ["At 8 o'clock."],
  'Quand ouvrez-vous ?': ['De 9h à 18h.', 'À 18h30.', 'À 9 h.', 'Sur rendez-vous.'],
  'Wann haben Sie geöffnet?': ['Um 9 Uhr.', '9 bis 18 Uhr', 'Nach Vereinbarung.'],
  '¿A qué hora abren?': ['De 9 a 18.', 'A las 9.'],
  'A que horas abrem?': ['Às 9h.', 'Das 9 às 18.'],
  'መቼ ነው የምትከፍቱት?': ['ከጠዋቱ 3 እስከ ምሽቱ 1።', 'ጠዋት 3።', 'በማንኛውም ጊዜ።', 'በቀጠሮ ብቻ።', 'ሁሌም።'],
  'متى تفتحون؟': ['من 9 إلى 6.', 'من التاسعة إلى السادسة.'],
  'Are you open on Sunday?': ['Sorry, no.', 'Not now.', 'We are.', 'Of course, please come.'],
  'እሁድ ትከፍታላችሁ?': ['አዎን፣ ይምጡ።', 'አንከፍትም።'],
  'Dilbata banaa dhaa?': ['Eyyee, kottaa.', 'Miti.'],
  '¿Abren el domingo?': ['Claro que sí.', 'Lamentablemente no.'],
  'Ouvrez-vous le dimanche ?': ['Bien sûr.', 'Malheureusement non.'],
  'Abrem no domingo?': ['Claro!', 'Infelizmente não.'],
  'Haben Sie am Sonntag geöffnet?': ['Leider nicht.', 'Leider nein.', 'Natürlich.'],
  'When will it be back?': ['Today.', 'Later today.', '15 Jan', '15/1/2027', 'In spring.', 'In Tahsas.', 'It is in stock now.', 'It is available now.', 'It is back now.', 'It is not coming back.', 'That was the last batch.', '45 mins', 'In 1 hr.', 'Within 24 hrs.'],
  '¿Cuándo vuelve?': ['No volverá.', 'El 15 de enero.', 'Hoy mismo.'],
  'Quand revient-il ?': ['Ça ne reviendra pas.', 'Le 15 janvier.', "Aujourd'hui.", 'Ce soir.', 'Cet après-midi.'],
  'Quando volta?': ['Em janeiro.', 'Hoje.'],
  'Wann kommt es wieder?': ['Am 15. Januar.', 'Heute.'],
  'መቼ ይመጣል?': ['ጥር 15።', 'በሚያዝያ።', 'ዛሬ።', 'ዛሬ ማታ።'],
  'Yoom dhufa?': ['Amajjii 15.', 'Bitootessa keessa.', 'Harʼa.'],
  'متى يصل؟': ['15 يناير'],
  'When is breakfast available?': ['From 7 to 10.'],
  'When is the pool available?': ['We have no pool.'],
  'How much is it?': ['Twenty five birr', 'Forty dollars.', 'Six hundred.', 'Nothing.', 'It costs you nothing at all.', 'It is on us.', 'It is already in the price.', 'It comes with the room.', 'The same price as the red one.', '450', '450 per kilo', 'It is 450.', 'We stopped selling it.'],
  'ዋጋው ስንት ነው?': ['ሃምሳ ብር።', 'ሃያ አምስት ብር ነው።', 'ስድስት መቶ።', 'አንድ ሺህ ሁለት መቶ።', 'ምንም ክፍያ የለውም።', 'ያለ ክፍያ ነው።', 'በዋጋው ውስጥ አለ።', 'ከቀዩ ጋር ተመሳሳይ ዋጋ ነው።', '450 ነው።'],
  'Gatiin isaa meeqa?': ['Qarshii shantama.', 'Dhibba jaʼa.', 'Kaffaltii hin qabu.', 'Hin kaffalamu.'],
  '¿Cuánto cuesta?': ['Seiscientos birr.', 'No cuesta nada.', 'Sin costo.', 'Lo mismo que el rojo.'],
  'Combien ça coûte ?': ['Six cents birrs.', 'Sans frais.', 'Elle ne coûte rien.', "C'est compris dans le prix.", 'Le même prix que le rouge.'],
  'Quanto custa?': ['Seiscentos birr.', 'Não custa nada.', 'Sem custo.'],
  'بكم السلة؟': ['٦٠٠', 'ستمائة بر.', 'بدون رسوم.', 'بلا مقابل.', 'نفس سعر الأحمر.'],
  'How much do I pay first?': ['The full amount.', 'Everything. We ask for full payment first.', 'The price of one night.', 'There is no deposit.'],
  'በቅድሚያ ስንት ብር ነው የምከፍለው?': ['ሙሉውን።', 'ግማሹን።'],
  'Jalqaba qarshii meeqa kaffala?': ['Guutuu isaa.'],
  'How much is it to fix my screen?': ['Send us a photo and we will tell you the price.', 'We check it first and then give you the price.', 'Bring it in and we will quote you.'],
  'ስንት ብር ነው?': ['አይተን እንነግርዎታለን።', 'ዋጋው ሲያዙ ይነገርዎታል።', 'ስልክ መሸጥ አቁመናል።'],
  'Gatiin suphaa meeqa?': ['Erga ilaallee booda isinitti himna.'],
  '¿Cuánto cuesta el envío?': ['No hay envío.', 'Le decimos el precio después de verlo.'],
  'Combien coûte la livraison ?': ["Il n'y a pas de livraison.", "Nous n'en vendons plus."],
  'Quanto custa a entrega?': ['Não há entrega.'],
  'How much discount do you give?': ['We give no discounts.'],
  'Where are you?': ['By the hospital.', 'At the bus stop.', 'Close to the bank.', 'Facing the bank.', 'Under the bridge.', 'Inside the bank.', 'Above the bank.', 'Between the bank and the mosque.', 'Left of the bank.', '5 minutes from the church on foot.', 'Yirgalem.', 'Butajira, by the hospital.', 'we are in yirgalem', 'Berlin.', 'Nairobi.', 'kebele 03, house 122', 'Woreda 5.', 'There is no physical shop.', 'We only sell on the internet.', 'We do not have a shop. We deliver to your home.', 'goo.gl/maps/xyz', '9.0123, 38.7654'],
  'የት ናችሁ?': ['ይርጋለም ነው።', 'ወልቂጤ ነው።', 'ቀበሌ 03፣ የቤት ቁጥር 122።', 'ሱቅ የለንም፤ ቤትዎ ድረስ እናመጣለን።', 'ከባንኩ ቀጥሎ ነው።', 'ከቤተ ክርስቲያኑ ኋላ ነው።', 'ከቴሌ ፊትለፊት።', 'ባንክ ቤቱ ስር።'],
  'Eessa jirtu?': ['Ganda 03, lakk. manaa 122.', 'Baankiitti aanee.', 'Baankii jala.'],
  '¿Dónde están?': ['No tenemos tienda física, vendemos por internet.', 'Al lado del banco.', 'Junto al banco.', 'Detrás de la iglesia.'],
  'Où êtes-vous ?': ['À côté de la banque.', "Derrière l'église."],
  'Onde fica a loja?': ['Não temos loja física.', 'Só vendemos pela internet.', 'Ao lado do banco.', 'Atrás da igreja.'],
  'Wo ist der Laden?': ['Gegenüber.'],
  'أين المحل؟': ['في بولي.', 'خلف الكنيسة.', 'أمام البنك.'],
  'أين أنتم؟': ['نحن في هواسا.'],
  'How can I contact you?': ['You can write to us right here.', 'Come by the shop in Bole.', 'Ask here, and the owner will reply.', 'Send us a letter to PO Box 1234.', 'We are in Bole, next to the bank.'],
  'እንዴት ላነጋግራችሁ?': ['እዚህ ይጻፉልን።', 'ሱቃችን ቦሌ ነው፤ ይምጡ።'],
  'Akkamitti isin quunnama?': ['Asitti nuuf barreessaa.'],
  '¿Cómo puedo contactarlos?': ['Puede escribirnos aquí.'],
  'Comment vous contacter ?': ['Écrivez-nous ici.'],
  'Wie kann ich Sie erreichen?': ['Schreiben Sie uns hier.'],
  'كيف أتواصل معكم؟': ['اكتب لنا هنا.'],
  'Do you have a phone number?': ['No.'],
  'ما هو رقم هاتفكم؟': ['ليس لدينا هاتف.', '٠٩١١٢٣٤٥٦٧'],
  'What is your phone number?': ['0911.23.45.67', '09.11.23.45.67', '0911,234,567', '0911 23 45 67', 'Call 8910.'],
  'How much is the shirt?': ['The price is 600 birr but red is not available.', 'The price is 600 birr, and delivery is not available.'],
  'Can I get gift wrapping?': ['At this time gift wrapping is not available.'],
  'Can I book?': ['We cannot confirm a booking without a deposit.'],
  'Do you sew?': ['If we do not know your size, we measure you in the shop.'],
  'Do you share my number?': ['We do not give any information to others.'],
  'Can I return without receipt?': ['The receipt does not show the price.'],
  'What do you need?': ['No details are needed, only your phone number.'],
  'Is there data?': ['The basic SIM has calls only and no data.'],
};
// Questions that are none of: price, contact, place, hours, or when something comes back.
const NONE = ['ዕቃዬ የት ነው?', 'ቀሚሱ የት ነው የተሠራው?', 'ገንዘቡን የት ነው የምከፍለው?', 'መፀዳጃ ቤቱ የት ነው?', 'ሳጥኑ የት ነው?', 'ቡናው ከየት ነው የሚመጣው?', 'أين يقع الحمام؟', 'ስልክ ቁጥራችሁ? ቀሚስ አላችሁ?', 'የት ናችሁ? ቀይ ቀሚስ አላችሁ?', 'ክፍት ናችሁ? ቀሚስ አላችሁ?', 'أين المحل وهل عندكم أحذية؟', 'رقم هاتفكم؟ وهل لديكم قهوة؟', '38 kutir ale', '40 kutir ale?', 'kutir 40 alachu?', 'What is the shop number?', 'Do you share my phone number?', 'Why do you need my phone number?', 'Can you change my phone number?', 'Is it OK to give my phone number?', 'What is your number one product?', 'What is your number of rooms?', 'What is your phone brand?', 'Can you send me the phone?', 'Tell me the phone colour', 'How can I talk to you in Oromo?', 'How can I call the taxi?', 'How can I call the reception from my room?', 'how can I reach you by bus', 'What is the store number on my receipt?', 'shop information', 'ስልክ ቁጥሬን መቀየር እችላለሁ?', 'Lakkoofsa bilbila koo jijjiiruu nan dandaʼa?', 'El teléfono tiene garantía?', '¿El teléfono es nuevo?', 'O telefone é novo?', 'Qual o telefone mais barato?', '¿Cuál es el número de personas?', 'El número de mesa?', 'Are you open to negotiation?', 'When do you open the registration?', 'When do you open bookings?', 'When do you open the new branch?', 'How long is the store time for honey?', 'When are you open for bookings?', 'Kann man die Fenster öffnen?', '¿Abren botellas?', 'Vous ouvrez un nouveau magasin ?', 'እንዴት ነው ሳጥኑን የምትከፍቱት?', 'Saanduqa akkamitti bantu?', 'Where is the restaurant?', 'Where is the gym?', 'Where is it?', 'How much caffeine is in it?', 'How much milk is in the coffee?', 'How much medicine should I take?', 'How much can it carry?', 'How much people can sit?', 'how much days', 'How much data?', 'How much before the event must I book', 'How much power does it use?', 'Fixed price?', 'best price?', 'Which basket has the best price?', 'What is included in the price?', 'What can I get for this price?', 'And are the prices for tourists the same?', 'I love your prices!', 'Hi, is the cost of the delivery refundable?', 'Hello, does the price of the room include breakfast?', 'hello do you have wholesale prices?', 'ዋስትናው ስንት ነው?', 'ቁመቱ ስንት ነው?', 'ስፋቱ ስንት ነው?', 'ስንት ነው ክብደቱ?', 'ሜሞሪው ስንት ነው?', 'ስንት ነው ሰዓቱ?', 'saat sint new?', 'kumetu sint new?', 'edmew sint new?', 'kibdetu sint new?', 'liku sint new?', 'size sint new?', 'wastnaw sint new?', 'wagaw yikenesal?', 'waga tikensalachihu wey', 'When can I send it back?', 'When do I get my money back?', 'When do you call me back?', 'ገንዘቤ መቼ ይመለሳል?', 'Yoom dhufuu qaba?', 'When is the wifi available?'];
const ASKED = {
  price: ['Was kostet der Korb?', 'Was kostet das?', 'Was kosten die Schuhe?', 'Cual es el precio?', 'Quel est le prix?', 'Can you tell me the price?', 'wagaw sent new', 'how much does delivery cost', 'how much is it for two people'],hours: ['Yoom bantu?', 'Wann habt ihr offen?', 'what are your timings'],place: ['Wo seid ihr?', 'ur location pls'],contact: ['whats ur number'],
};
// The question, and answers that hold nothing of what was asked.
const WRONG = {
  'How much is the basket?': ['Delivery is free.', 'We do not deliver.', 'Made in 2019.', 'Call 0911234567.', 'We have 5 left.', 'iPhone 13 is available.', 'The Samsung A15 is available.'],
  'ዋጋው ስንት ነው?': ['ቁጥር 42 አለን።', 'ማድረስ የለንም።', 'በነፃ እናደርሳለን።'],
  'What is your phone number?': ['We do not have delivery.', "We don't offer refunds.", 'Baskets cost from 600 to 1800.', 'We were founded in 2015.', 'Our account number is 1000123456789.'],
  'Where are you?': ['We have dresses in stock.', 'You can pay by Telebirr.', 'We deliver in Bole and Kazanchis.'],
  'የት ናችሁ?': ['ዋጋው 450 ብር ነው።'],
  'Eessa jirtu?': ['Meeshaan keessan qophii dha.'],
  'When are you open?': ['Delivery takes 2 days.', 'You can return it within 7 days.'],
  'When will it be back?': ['You can return it in 7 days.', 'It is sold out today.', 'It is not available today.'],
  'What is it?': ['No lo sé.', 'La tienda no lo dice.', 'La boutique ne le précise pas.', 'No tengo ese dato.', 'لا أعلم.', 'I could not find that.', 'Not that I know of.'],
  'Yoom bantu?': ['Boolee jirra.'],
  'Was kostet der Korb?': ['Er ist da.'],
};

test('full answers in nine ways of writing get through', () => {
  for (const [q, list] of Object.entries(RIGHT)) for (const a of list) assert.equal(besideIt(q, a, [a]), '', `${q} ${a}`);
});
// Six made-up shops of a second review: a driving school, a car wash, a printer, a poultry farm, a language school and a tailor.
test('hundreds of full answers for six more shops get through', () => {
  const shops = JSON.parse(readFileSync(new URL('./fixtures/right-shops.json', import.meta.url))); assert.ok(shops.reduce((n, x) => n + x.pairs.length, 0) > 350);
  for (const x of shops) for (const [q, a] of x.pairs) assert.equal(besideIt(q, a, x.facts), '', `${q} ${a}`);
});
test('a question about something else is left alone, and a clear one is known', () => {
  for (const q of NONE) assert.deepEqual([asks.topicOf(q), asks.wantsPrice(q), asks.wantsBack(q)], ['', '', false], q);
  for (const [want, list] of Object.entries(ASKED)) for (const q of list) assert.equal(want === 'price' ? asks.wantsPrice(q) : asks.topicOf(q), want, q);
});
test('answers beside a clear question are stopped, also when it is the only part that goes to the owner', () => {
  for (const [q, list] of Object.entries(WRONG)) for (const a of list) assert.ok(besideIt(q, a, ['x']), `${q} ${a}`);
  for (const [q, m] of [['Where are you?', 'where the shop is'], ['የት ናችሁ?', 'ሱቁ የት እንደሆነ'], ['Eessa jirtu?', 'teessoo suuqii'], ['What is your phone number?', 'phone'], ['When are you open?', 'the hours'], ['When will it be back?', 'the restock date']]) assert.equal(nothingAnswered(q, 'We sell pots.', m), true, `${q} ${m}`);
});
test('words in Latin letters that look like others get their own meaning, and other languages stay what they are', () => {
  for (const [q, want] of Object.entries({ 'wagaw sent new': 'how much', '600 birr bicha': 'yellow, or only', kefelku: 'I paid', 'shuruba sint new': 'braids', 'netela ale': 'netela', 'tigena ale': 'repair', 'hisab sint new': 'bill', 'lijoch yigebalu': 'go in', 'sil kutir': 'phone number', 'irguz nat': 'pregnant', 'tikus buna ale': 'hot', 'nech shinkurt ale': 'garlic', 'alga meche yimetal': 'come back' })) assert.ok(meanings(q).includes(` is ${want}`), `${q}: ${meanings(q)}`);
  for (const [q, not] of [['metalachihu wey', 'evening'], ['kebede ale', 'deposit'], ['machine alachihu', 'when'], ['lideta nachihu', 'birthday'], ['sanduk ale', 'child'], ['metal ale', 'evening']]) assert.ok(!meanings(q).includes(` is ${not}`), `${q}: ${meanings(q)}`);
  for (const [q, want] of [['arba birr yihonal wey', 'forty'], ['ferenj alachihu', 'foreigner'], ['kiremt timhrt meche yjemral', 'rainy season'], ['hospital fit lefit nachu', 'opposite'], ['yunifrom masefat enfelgalen', 'to sew'], ['algebagnm', 'I did not understand']]) assert.ok(meanings(q).includes(` is ${want}`), `${q}: ${meanings(q)}`);
  for (const q of ['wheel align price', 'Machu Picchu tour', 'Lela and Sara', 'Sint Maarten', 'sew and mend']) assert.notEqual(guessLang(q), 'am', q);
  for (const q of ['dabo ale', 'size 42 ale', 'wifi ale', 'delivery ale', 'sntnw', 'megzat felige neber', 'yehabesha kemis', 'eshi', 'yet nachu']) assert.equal(guessLang(q), 'am', q);
  for (const q of ['cuesta meche', 'Combien la meche', 'la meche del pelo', 'wist ihr', 'zig Leute', 'new silk bag', 'silk seat', 'Seat Ibiza new', 'zig zag scarf', 'ginger ale', 'Ken and Sara', 'Selam, is it new?', 'is it betam hot', 'Weyra Suk', 'Preço betam']) assert.notEqual(guessLang(q), 'am', q);
});
test('no text without spaces, and no first question in Latin letters, holds the app up', () => {
  for (const x of ['እንደገና', 'a ', '12 ', 'when do ', 'ስንት ', 'no price ', 'መቼ ', 'not ', 'de 9 ']) { const s = x.repeat(20000).slice(0, 30000), q = s.slice(0, 2000), a = s.slice(0, 1500), at = performance.now(); besideIt(q, `${a} depends`, [s]); asks.topicOf(q); nothingAnswered(q, a, q, [s]); assert.ok(performance.now() - at < 1500, `${x} ${performance.now() - at}`); }
  const at = performance.now(); wordsOf('selam yihe ekaw sint new, mata tadersalachihu wey'); assert.ok(performance.now() - at < 700, `${performance.now() - at}`);
});
