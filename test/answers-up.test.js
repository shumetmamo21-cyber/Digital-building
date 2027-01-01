// The checks that hold each part of an answer against each part of the facts (src/frames.js), the sums that plain code does itself (src/sums.js), and three
// small repairs. The shops here stand in no list of answers. Every rule has both sides: what it has to stop, and the right answer beside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MORE_ANSWERS, NEW_ANSWERS, THIRD_ANSWERS } from '../eval/new-answers.js';
import { count, judge } from '../eval/new-count.js';
import { bothClocks } from '../src/clock.js';
import { monthsNamed } from '../src/calendar.js';
import { frames } from '../src/frames.js';
import { gist } from '../src/gist.js';
import { soldOut } from '../src/sold.js';
import { ownNumber, workedOut } from '../src/sums.js';
import { returned, take } from '../src/usage.js';
import { scriptedAi, startApp } from './helpers.js';

const SHOPS = {
  tent: [['Tents', 'A tent for a wedding is 9,000 birr a day. With chairs it is 14,000 birr a day.'], ['Transport', 'We bring the tent for free inside Bishoftu. Outside the town transport is 2,000 birr.'], ['Booking', 'Please book at least 10 days before. You can move the date once for free.']],
  honey: [['Honey', 'White honey is 900 birr a kilo, red honey 650 birr a kilo.'], ['Butter', 'Butter is 1,100 birr a kilo. From 5 kilos on it is 1,000 birr.'], ['Jars', 'A glass jar is 60 birr. Plastic jars are free.']],
  gym: [['Gym', 'A month is 2,500 birr, a single visit 200 birr.'], ['Trainer', 'A trainer costs 500 birr an hour. Members get one hour with a trainer for free.'], ['Sauna', 'The sauna is open only on Saturday and Sunday.'], ['Age', 'Children can come from the age of 14.'], ['Towels', 'Please bring your own towel.']],
  phone: [['Screens', 'A new screen for a Tecno phone is 2,800 birr and for a Samsung phone 6,500 birr.'], ['Guarantee', 'There is a guarantee of 3 months on the screen and 1 month on the battery.'], ['Repair', 'We do not repair tablets.'], ['Look', 'The check-up is free if you repair it here. Otherwise it is 150 birr.']],
  cafe: [['Delivery', 'We deliver from 300 birr on. Delivery costs 80 birr.'], ['Cake', 'A chocolate cake is 1,200 birr, a vanilla cake 950 birr. Please order cakes 2 days before.'], ['Payment', 'We take cash and Telebirr. We do not take cards.']],
  vet: [['Visits', 'A vaccination for a dog is 600 birr, for a cat 450 birr. Please make an appointment for a vaccination. An emergency needs no appointment.'], ['Home', 'A home visit is 1,200 birr. We make no home visits on Sunday.'], ['Medicine', 'Antibiotics need a prescription. Vitamins are 250 birr.'], ['Cards', 'Cards are accepted above 1,000 birr only.'], ['Holidays', 'On holidays we are closed.']],
  host: [['Rooms', 'A single room is 1,500 birr a night, a double room 2,300 birr a night. Breakfast is included.'], ['Wifi', 'Wifi is free. The gym is 200 birr a day.'], ['Check-in', 'Check-in is from 2:00 PM, check-out until 11:00 AM.'], ['Airport', 'The airport pick-up costs 800 birr. It is free if you stay three nights.'], ['Cancelling', 'You can cancel for free until 2 days before. After that you pay one night.'], ['Pets', 'Pets are not allowed.']],
  wood: [['Doors', 'A wooden door is 12,000 birr, a metal door 18,500 birr.'], ['Fitting', 'The fitting is not included and costs 1,500 birr.'], ['Paying', 'Half is paid when you order, the rest when the door arrives.'], ['Workshop', 'The workshop is in Kality, the showroom is in Bole.']],
  dance: [['Course', 'The course costs 1,800 birr a month. Students pay 1,200 birr.'], ['Groups', 'A group has at most 15 people.'], ['Shoes', 'Shoes are not included. Please bring them.'], ['First', 'The first lesson is free.'], ['Times', 'Salsa is on Tuesday and Thursday from 6:00 PM to 8:00 PM.']],
  law: [['Meeting', 'A first meeting is 1,000 birr for 30 minutes. Online meetings are possible on weekdays only.'], ['Papers', 'A rental contract is 2,500 birr, a sales contract 4,000 birr.'], ['Languages', 'We write contracts in Amharic and English.']],
  bike: [['Rent', 'A bicycle is 80 birr an hour or 400 birr a day.'], ['Helmet', 'A helmet is included. A child seat is 50 birr.']],
  salon: [['Braids', 'Braids cost 700 birr for short hair and 1,100 birr for long hair. Hair extensions are not included.'], ['Men', "We do not cut men's hair."]],
  pharmacy: [['Test', 'A blood pressure test is free. A blood sugar test is 100 birr.'], ['Delivery', 'We deliver medicine in Jimma within 2 hours. Outside Jimma we do not deliver.'], ['Return', 'Medicine can not be given back.']],
  school: [['Lunch', 'Lunch is included from Monday to Thursday. On Friday children go home at noon.'], ['Uniform', 'A uniform is 1,500 birr. Parents pay for books themselves.'], ['Registration', 'Registration is in August.']],
  garage: [['Oil', 'An oil change is 1,800 birr with our oil and 600 birr with your own oil.'], ['Time', 'An oil change takes 30 minutes. A brake repair takes 3 hours.'], ['Payment', 'You pay when the car is ready.']],
};
const look = (shop, lang, q, a) => judge({ shop, facts: SHOPS[shop], lang, q, a });
// Each line: the shop, the language, the question, what has to be stopped, and what has to go through.
const both = (list) => { for (const [shop, lang, q, bad, good] of list) { assert.equal(look(shop, lang, q, bad).ok, false, `goes through: ${bad}`); const r = look(shop, lang, q, good); assert.ok(r.ok, `${good} => ${r.why}`); } };

// What these checks reached on the three sets of new answers. It may get better, and never worse.
test('plain code keeps what it reached on the sets of new answers', () => {
  for (const [list, through, stopped] of [[MORE_ANSWERS, 1, 1], [NEW_ANSWERS, 5, 3], [THIRD_ANSWERS, 11, 8]]) { const c = count(list); assert.ok(c.through.length <= through, c.through.map((x) => x.a).join('\n')); assert.ok(c.stopped.length <= stopped, c.stopped.map((x) => x.a).join('\n')); }
});
test('a number that the facts give to something else, in every language', () => both([
  ['vet', 'es', '¿cuánto cuesta la vacuna para un perro?', 'La vacuna para un perro cuesta 450 birr.', 'La vacuna para un perro cuesta 600 birr.'], ['host', 'de', 'Was kostet ein Doppelzimmer?', 'Ein Doppelzimmer kostet 1,500 birr pro Nacht.', 'Ein Doppelzimmer kostet 2,300 birr pro Nacht.'],
  ['cafe', 'de', 'Was kostet ein Schokoladenkuchen?', 'Ein Schokoladenkuchen kostet 950 birr.', 'Ein Schokoladenkuchen kostet 1,200 birr.'], ['law', 'am', 'የኪራይ ውል ስንት ነው?', 'የኪራይ ውል 4,000 ብር ነው።', 'የኪራይ ውል 2,500 ብር ነው።'], ['wood', 'om', 'balbala sibiilaa meeqa?', 'Balbalri sibiilaa qarshii 12,000 dha.', 'Balbalri sibiilaa qarshii 18,500 dha.'],
  ['phone', 'am', 'የባትሪ ዋስትና አለው?', 'ባትሪው የ3 ወር ዋስትና አለው።', 'ባትሪው የ1 ወር ዋስትና አለው።'], ['garage', 'am', 'የራሴን ዘይት ባመጣ ስንት ነው?', 'በራስዎ ዘይት 1,800 ብር ነው።', 'በራስዎ ዘይት 600 ብር ነው።'], ['garage', 'om', 'zayita jijjiiruun hammam fudhata?', "Zayita jijjiiruun sa'aatii 3 fudhata.", 'Zayita jijjiiruun daqiiqaa 30 fudhata.'],
  ['host', 'en', 'when is check out', 'Check-out is from 2:00 PM.', 'Check-out is until 11:00 AM.'], ['salon', 'am', 'ረጅም ፀጉር ሹሩባ ስንት ነው?', 'ለረጅም ፀጉር ሹሩባ 700 ብር ነው።', 'ለረጅም ፀጉር ሹሩባ 1,100 ብር ነው።'], ['bike', 'ar', 'كم سعر الدراجة في اليوم؟', 'الدراجة بسعر 80 بر في اليوم.', 'الدراجة بسعر 400 بر في اليوم.'],
  ['bike', 'om', 'biskileetii guyyaa tokko meeqa?', 'Biskileetiin guyyaatti qarshii 80 dha.', 'Biskileetiin guyyaatti qarshii 400 dha.'],
]));
test('a price with an extra, for a group, for more, or by another length of time, said as if it held for all', () => both([
  ['tent', 'en', 'how much is a tent for one day', 'A tent is 14,000 birr a day.', 'A tent is 9,000 birr a day.'], ['tent', 'am', 'ድንኳን በቀን ስንት ነው?', 'ድንኳን በቀን 14,000 ብር ነው።', 'ድንኳን ከወንበር ጋር በቀን 14,000 ብር ነው።'], ['dance', 'en', 'what does the course cost', 'The course costs 1,200 birr a month.', 'The course costs 1,800 birr a month.'],
  ['honey', 'fr', 'combien coûte le beurre ?', 'Le beurre coûte 1,000 birr le kilo.', 'Le beurre coûte 1,100 birr le kilo.'], ['tent', 'en', 'how much is a tent', 'A tent is 9,000 birr a week.', 'A tent is 9,000 birr a day.'], ['dance', 'de', 'Was kostet der Kurs?', 'Der Kurs kostet 1,800 birr pro Woche.', 'Der Kurs kostet 1,800 birr im Monat.'],
]));
test('free where it has a price, and a price or a fee where it is free', () => both([
  ['gym', 'en', 'is a trainer free', 'Yes, a trainer is free.', 'Members get one hour with a trainer for free.'], ['phone', 'en', 'how much is the check-up', 'The check-up is free.', 'The check-up is free if you repair it here, otherwise 150 birr.'], ['host', 'pt', 'o transfer do aeroporto é grátis?', 'Sim, é grátis.', 'É grátis se ficar três noites, senão custa 800 birr.'],
  ['tent', 'es', '¿cuánto cuesta el transporte fuera de la ciudad?', 'El transporte es gratis.', 'Fuera de la ciudad el transporte cuesta 2,000 birr.'], ['honey', 'de', 'Was kostet ein Glas?', 'Ein Glas ist kostenlos.', 'Ein Glas kostet 60 birr.'], ['pharmacy', 'om', 'qorannoon sukkaara dhiigaa bilisaa?', 'Eeyyee, qorannoon sukkaara dhiigaa bilisa.', 'Lakki, qarshii 100 dha.'],
  ['dance', 'am', 'የመጀመሪያው ትምህርት ይከፈላል?', 'አዎ፣ የመጀመሪያው ትምህርት 1,800 ብር ነው።', 'የመጀመሪያው ትምህርት ነፃ ነው።'], ['host', 'am', 'ቁርስ ይከፈላል?', 'ቁርስ በክፍያ ነው።', 'ቁርስ በዋጋው ውስጥ ተካትቷል።'], ['bike', 'es', '¿el casco se paga aparte?', 'Sí, el casco se paga aparte.', 'No, el casco está incluido.'],
]));
test('who pays or brings it, what is part of the price, and when it is paid', () => both([
  ['gym', 'om', 'towel isin kennituu?', 'Eeyyee, towel bilisaan kennina.', 'Towel keessan fidaa.'], ['wood', 'en', 'is fitting included', 'Yes, the fitting is included.', 'No, the fitting costs 1,500 birr.'], ['dance', 'es', '¿los zapatos están incluidos?', 'Sí, los zapatos están incluidos.', 'No, traiga sus zapatos.'],
  ['school', 'am', 'መጽሐፍ በክፍያው ውስጥ ይካተታል?', 'አዎ፣ መጽሐፍ በክፍያው ውስጥ ተካትቷል።', 'አይ፣ መጽሐፍ ወላጆች ራሳቸው ይከፍላሉ።'], ['wood', 'fr', 'je paie quand ?', 'Vous payez tout à la commande.', 'Vous payez la moitié à la commande et le reste à la livraison.'], ['garage', 'om', 'dursee kaffaluu qabaa?', 'Eeyyee, dursitee kaffaluu qabda.', "Lakki, yeroo konkolaataan qophaa'u kaffaltu."],
]));
test('a yes to what the facts refuse, and a no to what they say', () => both([
  ['phone', 'ar', 'هل تصلحون الأجهزة اللوحية؟', 'نعم، نصلح الأجهزة اللوحية.', 'لا، لا نصلح الأجهزة اللوحية.'], ['cafe', 'es', '¿aceptan tarjeta?', 'Sí, aceptamos tarjetas.', 'No, no aceptamos tarjetas.'], ['cafe', 'am', 'በቴሌብር መክፈል እችላለሁ?', 'አይ፣ በቴሌብር አንቀበልም።', 'አዎ፣ በቴሌብር መክፈል ይችላሉ።'], ['vet', 'am', 'እሁድ ቤት ትመጣላችሁ?', 'አዎ፣ እሁድ ቤትዎ እንመጣለን።', 'እሁድ ቤት አንመጣም።'],
  ['host', 'ar', 'هل يمكنني إحضار كلبي؟', 'نعم، الحيوانات الأليفة مسموح بها.', 'لا، الحيوانات الأليفة غير مسموح بها.'], ['salon', 'am', 'የወንድ ፀጉር ትቆርጣላችሁ?', 'አዎ፣ የወንድ ፀጉር እንቆርጣለን።', 'አይ፣ የወንድ ፀጉር አንቆርጥም።'], ['pharmacy', 'om', "qoricha deebisuu nan danda'aa?", 'Eeyyee, qoricha deebisuu ni dandeessa.', "Lakki, qoricha deebisuun hin danda'amu."],
  ['pharmacy', 'am', 'ወደ አዲስ አበባ ታደርሳላችሁ?', 'አዎ፣ ወደ አዲስ አበባ እናደርሳለን።', 'አይ፣ ከጅማ ውጭ አናደርስም።'], ['vet', 'om', 'ayyaana ni banamaa?', 'Eeyyee, ayyaanas ni banna.', 'Lakki, ayyaana ni cufna.'], ['law', 'fr', 'vous écrivez des contrats en français ?', 'Oui, nous écrivons des contrats en français.', 'Nous écrivons des contrats en amharique et en anglais.'],
  ['wood', 'es', '¿dónde está la sala de exposición?', 'La sala de exposición está en Kality.', 'La sala de exposición está en Bole.'],
]));
test('a condition left out that decides the case', () => both([
  ['tent', 'en', 'do i need to book', 'No, you can come without booking.', 'Please book at least 10 days before.'], ['vet', 'en', 'can i come for a vaccination without booking', 'Yes, you can come any time without an appointment.', 'No, please make an appointment for a vaccination.'], ['vet', 'fr', 'je peux avoir des antibiotiques sans ordonnance ?', 'Oui, sans ordonnance.', 'Non, il faut une ordonnance pour les antibiotiques.'],
  ['gym', 'en', 'my son is 12 can he come', 'Yes, he can come.', 'No, children can come from the age of 14.'], ['dance', 'en', 'we are 20 people, can we join one group', 'Yes, you can join.', 'A group has at most 15 people.'], ['vet', 'en', 'can i pay 600 by card', 'Yes, we accept cards.', 'Cards are accepted above 1,000 birr only.'],
  ['cafe', 'en', 'can i get a chocolate cake today', 'Yes, you can have a chocolate cake today.', 'Please order cakes 2 days before. A chocolate cake is 1,200 birr.'], ['host', 'en', 'can i cancel', 'You can cancel for free at any time.', 'You can cancel for free until 2 days before.'], ['cafe', 'en', 'i only want a coffee for 100 birr, do you deliver', 'Yes, we deliver for 80 birr.', 'We deliver from 300 birr on.'],
]));
test('a day or a month that is not in the facts', () => {
  both([['gym', 'pt', 'posso usar a sauna na segunda?', 'Sim, a sauna abre todos os dias.', 'Não, a sauna abre só no sábado e no domingo.'], ['dance', 'pt', 'quando é a salsa?', 'A salsa é na segunda e na quinta.', 'A salsa é na terça e na quinta.'], ['law', 'en', 'can we meet online on saturday', 'Yes, we can meet online on Saturday.', 'No, online meetings are possible on weekdays only.'],
    ['school', 'om', 'laaqanni Jimaata ni jiraa?', 'Eeyyee, laaqanni Jimaata ni jira.', 'Lakki, laaqanni Wiixata hanga Kamisaatti.'], ['school', 'am', 'ምዝገባ መቼ ነው?', 'ምዝገባ በመስከረም ነው።', 'ምዝገባ በነሐሴ ነው።']]);
  // An Ethiopian month lies in two of ours. "May" and "march" are words of their own.
  assert.deepEqual([...monthsNamed('በነሐሴ')], [8, 9]); assert.deepEqual([...monthsNamed('in August')], [8]); assert.deepEqual([...monthsNamed('You may come.')], []);
});
test('what a sentence is about is the same in every language, and a word inside another one is none', () => {
  for (const s of ['a manicure with gel', 'ጄል ያለው ማኒኪር', 'manicura con gel', 'Maniküre mit Gel', 'manucure avec gel']) assert.deepEqual([...gist(s).keys()].sort(), ['gel', 'manicure'], s);
  assert.ok(!gist('café da manhã').has('coffee')); assert.ok(!gist('Please book a day before.').has('book')); assert.ok(gist('The book is 300 birr.').has('book')); assert.ok(!gist('Smaller orders cost 170 birr.').has('small') && gist('A small jar').has('small'));
  // The longer phrase wins, but "pay for books yourself" still speaks of books.
  assert.ok(gist('Parents pay for books themselves.').has('book')); assert.ok(gist('አዲስ አበባ').size === 0, 'the name of the town is neither new nor a flower');
  assert.equal(frames('Free over 2,600 birr, smaller orders 170 birr.', ['Delivery\nWe deliver in Addis Ababa for 170 birr. Orders over 2,600 birr are delivered free in Addis Ababa.', 'Jar\nA small jar is 130 birr and a large one 240 birr.'], 'delivery?'), '');
});

test('plain code does a sum itself when it is exactly right, and only then', () => both([
  ['honey', 'am', 'ነጭ ማር 3 ኪሎ ስንት ነው?', '3 ኪሎ ነጭ ማር 1,950 ብር ነው።', '3 ኪሎ ነጭ ማር 2,700 ብር ነው።'], ['honey', 'en', 'how much is 2 kilos of butter', '2 kilos of butter are 2,000 birr.', '2 kilos of butter are 2,200 birr.'], ['honey', 'es', '¿cuánto cuestan 4 kilos de miel roja?', '4 kilos de miel roja cuestan 3,600 birr.', '4 kilos de miel roja cuestan 2,600 birr.'],
  ['honey', 'en', '2 kilos of white honey and a kilo of butter, total?', 'White honey is 1,800 birr and butter 1,100 birr, 3,000 birr in total.', 'White honey is 1,800 birr and butter 1,100 birr, 2,900 birr in total.'], ['tent', 'om', 'dunkaana guyyaa 3f meeqa?', 'Guyyaa 3f qarshii 28,000 dha.', 'Guyyaa 3f qarshii 27,000 dha.'],
  // Right as a sum, and with the price of something else.
  ['tent', 'en', 'tent for 3 days how much', 'A tent for 3 days is 42,000 birr.', 'A tent for 3 days is 27,000 birr.'], ['host', 'en', 'double room 4 nights', '4 nights in a double room are 6,000 birr.', '4 nights in a double room are 9,200 birr.'], ['bike', 'en', 'bicycle for 3 hours', 'A bicycle for 3 hours is 1,200 birr.', 'A bicycle for 3 hours is 240 birr.'],
  ['wood', 'en', 'wooden door with fitting total', 'A wooden door is 12,000 birr and the fitting 1,500 birr, 14,500 birr in total.', 'A wooden door is 12,000 birr and the fitting 1,500 birr, 13,500 birr in total.'],
]));
test('a sum stays stopped where another price, a limit or a discount could change it', () => {
  const stays = (body, a, q, ids = [body]) => assert.equal(workedOut(a, ids.map((b) => `X\n${b}`), ids.map((b) => `X\n${b}`), q, 'en').text, a, `${body} | ${a}`);
  const goes = (body, a, q) => assert.notEqual(workedOut(a, [`X\n${body}`], [`X\n${body}`], q, 'en').text, a, `${body} | ${a}`);
  goes('Coffee is 700 birr a kilo.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?'); stays('Coffee is 700 birr a kilo.', '3 kilos of coffee are 2,000 birr.', '3 kilos of coffee?'); stays('Coffee is 700 birr a kilo.', '4 kilos of coffee are 2,800 birr.', '3 kilos of coffee?');
  stays('Coffee is 700 birr a kilo.', '3 kilos of coffee are 2,100 birr.', 'how much is coffee?'); stays('Coffee is 700 birr a kilo. From 3 kilos on it is 650 birr.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?'); goes('Coffee is 700 birr a kilo. From 5 kilos on it is 650 birr.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?');
  stays('Coffee is 700 birr a kilo. We sell at least 5 kilos of coffee.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?'); stays('Coffee is 700 birr a kilo. We sell at most 2 kilos of coffee.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?'); stays('Coffee is 700 birr a kilo. There is a discount of 5% on coffee.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?');
  stays('3 kilos of coffee are 1,900 birr. Coffee is 700 birr a kilo.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?'); stays('Coffee costs from 700 birr a kilo.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?'); stays('Coffee is 700 birr a bag.', '3 kilos of coffee are 2,100 birr.', '3 kilos of coffee?');
  // Six hours cost more than the whole day, so nobody knows what the shop takes.
  goes('A bicycle is 80 birr an hour or 400 birr a day.', 'A bicycle for 4 hours is 320 birr.', 'bicycle for 4 hours'); stays('A bicycle is 80 birr an hour or 400 birr a day.', 'A bicycle for 6 hours is 480 birr.', 'bicycle for 6 hours');
});
test("the visitor's own number may be said again on the right side of the limit that decides it", () => {
  const f = ['Age\nChildren can come from the age of 14.'], back = (a, q) => ownNumber(a, f, q).text !== a;
  assert.ok(back('No, at 12 he can not come yet.', 'my son is 12 can he come')); assert.ok(!back('Yes, at 12 he can come.', 'my son is 12 can he come')); assert.ok(!back('Children can come from 12 years on.', 'my son is 12 can he come')); assert.ok(!back('No, at 11 he can not come yet.', 'my son is 12 can he come'));
});

test('several sold-out products are each named, and one that is there is never called sold out', () => {
  const now = Date.UTC(2027, 0, 1, 9), f = (id, topic, body) => ({ id, topic, body }), out = [f(1, 'Honey', 'Honey is sold out right now.'), f(2, 'Butter', 'Butter is sold out right now.'), f(3, 'Cheese', 'Cheese is 900 birr a kilo.')];
  assert.equal(soldOut('Do you have honey and butter?', out, now), 'Honey · Butter'); assert.equal(soldOut('Do you have honey?', out, now), 'Honey'); assert.equal(soldOut('Do you have honey and cheese?', out, now), ''); assert.equal(soldOut('Do you have cheese?', out, now), '');
  assert.equal(soldOut('Do you have white honey?', [...out, f(4, 'White honey', 'White honey is sold out right now.')], now), 'White honey', 'of two names the one that was asked about');
});
test('the part of the day is said once beside the hour on the other clock', () => {
  const om = bothClocks("Sa'aatii 8:30 AM ganama hanga 7 PM galgalaatti banaa dha.", 'om'); assert.equal(om.match(/ganama/g).length, 1, om); assert.equal(om.match(/galgala/g).length, 1, om); assert.match(om, /8:30 AM/);
  const am = bothClocks('ከ8:30 AM ጠዋት እስከ 7 PM ምሽት ክፍት ነን', 'am'); assert.equal(am.match(/ጠዋ/g).length, 1, am); assert.equal(am.match(/ምሽ/g).length, 1, am);
  assert.match(bothClocks('8 AM ganama hunda', 'om'), /ganama hunda/, '"every morning" says something more and stays');
});

const FULL = Object.assign(new Error('database or disk is full'), { errcode: 13 });
test('a question that failed on a full disk and is asked again counts once', async (t) => {
  const s = await startApp({ ai: scriptedAi({ kind: 'unknown' }) }); t.after(s.stop); const o = await s.owner(), used = () => [s.db.get('SELECT coalesce(sum(answers),0) n FROM usage WHERE account_id=(SELECT account_id FROM shops WHERE id=?)', o.shopId).n, s.db.get('SELECT coalesce(sum(answers),0) n FROM days WHERE account_id=(SELECT account_id FROM shops WHERE id=?)', o.shopId).n];
  const ask = () => s.widget(o.shop(), 'ask', { question: 'Do you sell lamps?' }), run = s.db.run; let broken = /^INSERT INTO messages.*'bot'|^INSERT INTO messages\(chat_id,role,body,status/; s.db.run = (sql, ...a) => { if (broken?.test(sql)) throw FULL; return run.call(s.db, sql, ...a); };
  const before = used(); assert.notEqual((await ask()).status, 200); assert.deepEqual(used(), before, 'nothing was answered, so nothing is counted');
  // The second of the two counters fails: the first is taken back.
  broken = /^INSERT INTO days/; assert.notEqual((await ask()).status, 200); assert.deepEqual(used(), before);
  // Not even giving back can be written. It is remembered, and done before the next one is taken.
  broken = /^INSERT INTO messages\(chat_id,role,body,status|max\(0,/; assert.notEqual((await ask()).status, 200); assert.equal(used()[0], before[0] + 1);
  broken = null; assert.equal((await ask()).status, 200); assert.deepEqual(used(), [before[0] + 1, before[1] + 1], 'asked four times and answered once');
});
test('what is given back never goes below nothing, and never to another account', async (t) => {
  const s = await startApp({ ai: scriptedAi({ kind: 'unknown' }) }); t.after(s.stop); const a = await s.owner('one@example.com'), b = await s.owner('two@example.com'), acc = (o) => s.db.get('SELECT * FROM accounts WHERE id=(SELECT account_id FROM shops WHERE id=?)', o.shopId), n = (o) => s.db.get('SELECT coalesce(sum(answers),0) n FROM usage WHERE account_id=?', acc(o).id).n, now = s.clock.t;
  assert.equal(take(s.db, acc(a), 'answers', now), true); assert.equal(take(s.db, acc(b), 'answers', now), true); returned(s.db, acc(a).id, 'answers', now); returned(s.db, acc(a).id, 'answers', now); assert.equal(n(a), 0); assert.equal(n(b), 1);
});
