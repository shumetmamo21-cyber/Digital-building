// A true answer that does not answer the question: plain code stops it, and the owner gets the whole question.
import test from 'node:test';
import assert from 'node:assert/strict';
import { asks, besideIt, nothingAnswered } from '../src/beside.js';
import { wordsOf } from '../src/gloss.js';
import { guessLang } from '../src/lang.js';
import { plainWhy } from '../src/why.js';
import { ALL } from '../eval/all.js';
import { startApp } from './helpers.js';

const F = ['Basket\nThe fruit basket is available. It holds 12 mangoes.', 'Hours\nMonday to Saturday 8:30 AM to 6 PM. Closed on Sunday.', 'Delivery\nDelivery is free for orders over 3,000 birr.'];
// [question, answer], in the languages the app answers in.
const BAD = [
  ['How much is the fruit basket?', 'It is available. The shop has not given a price for it.'],
  ['How much is the fruit basket?', 'The fruit basket is available.'],
  ['How much is the fruit basket?', 'It holds 12 mangoes and we are open until 6 PM.'],
  ['What does the fruit basket cost?', "I don't have information about the price."],
  ['Do you sell milk?', 'The facts do not mention milk.'],
  ['Is it fresh?', "The shop hasn't said whether it is fresh."],
  ['Price of the basket?', 'No price is listed for the basket.'],
  ['የፍራፍሬ ቅርጫቱ ዋጋ ስንት ነው?', 'የፍራፍሬ ቅርጫቱ አለ። ዋጋው አልተገለጸም።'],
  ['የፍራፍሬ ቅርጫቱ ስንት ነው?', 'አዎ፣ የፍራፍሬ ቅርጫቱ አለን።'],
  ['ወተት አለ?', 'ስለ ወተት መረጃ የለንም።'],
  ['ወተት አለ?', 'በእውነታዎቹ ውስጥ ወተት የለም።'],
  ['ዋጋው ስንት ነው?', 'ሱቁ ዋጋውን አልጠቀሰም።'],
  ['ዋጋው ስንት ነው?', 'ሱቁ ዋጋ አልሰጠም።'],
  ['Guuboon fuduraa meeqa?', 'Guuboon fuduraa ni jira.'],
  ['Gatiin guuboo meeqa?', 'Gatiin isaa hin ibsamne.'],
  ['Aannan qabduu?', "Waa'ee aannanii odeeffannoon hin jiru."],
  ['Aannan qabduu?', 'Suuqiin waan kana hin himne.'],
  ['Cuánto cuesta la cesta?', 'La cesta está disponible.'],
  ['¿Hay leche?', 'No hay información sobre la leche.'],
  ['Combien coûte le panier ?', "Le magasin n'a pas indiqué le prix."],
  ['Quanto custa a cesta?', 'A loja não informou o preço.'],
  ['Was kostet der Korb?', 'Der Preis ist nicht angegeben.'],
  ['كم سعر السلة؟', 'السلة متوفرة.'],
  ['هل لديكم حليب؟', 'لا توجد معلومات عن الحليب.'],
  ['When do the mangoes come back?', 'Mangoes are sold out right now.'],
  ['When will you have mangoes again?', 'They are sold out today. We are open Monday to Saturday from 8:30 AM.'],
  ['ማንጎ መቼ ይመጣል?', 'ማንጎ አሁን አልቋል።'],
  ["Maangoon yoom deebi'a?", 'Maangoon amma dhumateera.'],
  ['Quand les mangues reviennent-elles ?', 'Les mangues sont épuisées.'],
  ['How much is delivery?', 'Delivery is not free.'],
];
const GOOD = [
  ['How much is delivery?', 'Delivery is free for orders over 3,000 birr.'],
  ['When are you open on Sunday?', 'We are closed on Sunday.'],
  ['How much is the basket?', 'It is 450 birr.'],
  ['How much is the basket?', 'It costs 450.'],
  ['How much do I pay first?', 'Half of the price.'],
  ['How much is breakfast?', 'Breakfast is included.'],
  ['How much is delivery to Jimma?', 'We do not deliver to Jimma.'],
  ['How much is a used phone?', 'We do not sell used phones.'],
  ['ማድረስ ስንት ነው?', 'ከ3,000 ብር በላይ ለሆኑ ትዕዛዞች ማድረስ ነፃ ነው።'],
  ['ጅማ ማድረስ ስንት ነው?', 'ወደ ጅማ አናደርስም።'],
  ['ስልክ ቁጥራችሁ ስንት ነው?', 'ስልካችን 0911 22 33 44 ነው።'],
  ['ቅዳሜ ስንት ሰዓት ትከፍታላችሁ?', 'ቅዳሜ 8:30 AM እንከፍታለን።'],
  ['ክፍሎቹ ስንት ናቸው?', '12 ክፍሎች አሉን።'],
  ['ስንት ቀን ይፈጃል?', '2 ቀን ይፈጃል።'],
  ['Kutaa meeqa qabdu?', 'Kutaa 12 qabna.'],
  ['Kutaaleen meeqa?', 'Kutaaleen 12 dha.'],
  ['Barsiisonni meeqa?', 'Barsiisota shan qabna.'],
  ["Guyyaa meeqa fudhata?","Guyyaa 2 fudhata."],
  ['Geessuun meeqa?', 'Ajaja qarshii 3,000 oliif geessuun bilisa.'],
  ['Geessuun Jimmaa meeqa?', 'Gara Jimmaa hin geessinu.'],
  ['Darbii meeqaffaa irra jirtu?', 'Darbii 2ffaa irra jirra.'],
  ["Sa'aatii meeqatti bantu?","8:30 AM irratti banna."],
  ['Namoonni meeqa seenuu dandaʼu?', 'Namoota 150 seenuu dandaʼu.'],
  ['How much memory does it have?', 'It has 8 GB.'],
  ['How much does it weigh?', 'It weighs 3 kg.'],
  ['Do your prices include tax?', 'Yes, tax is part of the price.'],
  ['Is the price fixed?', 'Yes, all prices are fixed.'],
  ['When do the mangoes come back?', 'New mangoes arrive every Friday.'],
  ['When does the order arrive?', 'It takes 2 days.'],
  ['When will you have it again?', 'We no longer sell it.'],
  ['ማንጎ መቼ ይመጣል?', 'ማንጎ ዓርብ ይመጣል።'],
  ["Maangoon yoom dhufa?", 'Maangoon Jimaata dhufa.'],
  ['Can I return it?', 'No refund is given without the receipt.'],
  ['Do you give discounts?', 'No discount is given on sale items.'],
  ['Is breakfast there?', 'Breakfast is not provided.'],
  ['Combien coûte la livraison ?', 'La livraison est gratuite à partir de 3 000 birr.'],
  ['Was kostet die Lieferung nach Jimma?', 'Wir liefern nicht nach Jimma.'],
  ['When can I come for braids?', 'You can come during our opening hours.'],
  ['When do you open again?', 'We open again Monday 8:30 AM.'],
  ['Can I pay cash when it arrives?', 'No, only by bank transfer.'],
  ['When are you back?', 'We are open from 8:30 AM.'],
  ['Booking?', 'Beellama hin barbaachisu.'],
  ['How much do I need to pay first?', 'Half.'],
  ['Is it true?', 'In fact we open at 8:30 AM.'],
  ['Can I pay later?', "We don't give credit."],
  ['ምንድን ነው?', 'ይህ አዲስ ነው።'],
];
// Whether nothing was answered, then the question, the answer, and the part that goes to the owner.
const PART = [
  [1, 'How much is the fruit basket?', 'It is available.', 'the price'],
  [1, 'የፍራፍሬ ቅርጫቱ ስንት ነው?', 'ቅርጫቱ አለ።', 'የቅርጫቱ ዋጋ'],
  [1, 'Guuboon fuduraa meeqa?', 'Guuboon ni jira.', 'gatii guuboo'],
  [1, 'When do the mangoes come back?', 'They are sold out.', 'when they are back'],
  [0, 'How much is the basket and how much is the box?', 'The box is 90 birr.', 'How much is the basket?'],
  [0, 'How much is the basket? Do you deliver?', 'We deliver in Bole.', 'How much is the basket?'],
  [0, 'How much is the big hall for 40 guests?', 'The hall is 18,000 birr.', 'for 40 guests?'],
  [0, 'How much is it?', 'It is 90 birr', 'the price of the other'],
];

test('an answer beside the question is stopped, and each right one gets through', () => {
  for (const [q, a] of BAD) assert.ok(besideIt(q, a, F), `${q} ${a}`);
  for (const [q, a] of GOOD) assert.equal(besideIt(q, a, F), '', `${q} ${a}`);
});
test('"we have no information" may be said when the shop says it, and a part that goes to the owner is not asked of the answer', () => {
  const used = ['Used parts\nWe have no information about the age of used parts.']; assert.equal(besideIt('How old are the used parts?', 'We have no information about their age.', used), ''); assert.ok(besideIt('How old are the used parts?', 'We have no information about their age.', F));
  assert.equal(besideIt('How much is the basket, and do you deliver?', 'We deliver in Bole.', F, 'How much is the basket?'), ''); assert.ok(besideIt('How much is the basket, and do you deliver?', 'We deliver in Bole.', F, 'Is it fresh?'));
  for (const [want, q, a, m] of PART) assert.equal(nothingAnswered(q, a, m), !!want, `${q} ${a}`);
});
test('no long text holds the check up', () => {
  for (const x of ['when do ', 'price ', 'ስንት ', 'meeqa ', 'has not ', 'no price ', '12 ', 'yoom ']) { const at = performance.now(), s = x.repeat(4000).slice(0, 30000); besideIt(s.slice(0, 1000), s.slice(0, 1500), [s]); nothingAnswered(s.slice(0, 1000), s.slice(0, 1500), s.slice(0, 500), [s]); assert.ok(performance.now() - at < 1500, `${x} ${performance.now() - at}`); }
});
// The two of the real test: the owner gets the whole question, and the visitor hears no more than that it was passed on, and that it is sold out.
test('in the chat such a question ends with the owner after the second try, whole, with the sold out line where it fits', async (t) => {
  let asked = 0, reply; const s = await startApp({ ai: { name: 'fake', answer: async () => { asked++; return { data: { kind: 'answer', missing: '', language: 'en', ...reply }, cost: 1 }; }, check: async () => ({ data: { supported: true, reason: '' }, cost: 1 }) } }); t.after(s.stop);
  const o = await s.owner('o@example.com', { facts: [['Jam', 'Jam is sold out right now.'], ['Fruit basket', 'The fruit basket is available.'], ['Hours', 'We open at 8:30 AM.']] }), shop = o.shop(), id = Object.fromEntries(s.db.all('SELECT id, topic FROM facts WHERE shop_id=?', shop.id).map((f) => [f.topic, `fact_${f.id}`]));
  const ask = async (question, topic, answer, missing = '') => { reply = { answer, missing, fact_ids: [id[topic]] }; asked = 0; s.clock.t += 61000; const r = (await s.widget(shop, 'ask', { question })).data; return { ...r, why: s.db.get("SELECT why FROM messages WHERE role='bot' ORDER BY id DESC LIMIT 1").why, left: s.db.get('SELECT body FROM questions ORDER BY id DESC LIMIT 1')?.body }; };
  let r = await ask('How much is the fruit basket?', 'Fruit basket', 'It is available. The shop has not given a price for it in the facts.'); assert.equal(r.status, 'passed'); assert.equal(asked, 2); assert.equal(r.left, 'How much is the fruit basket?'); assert.ok(!/available|price/.test(r.answer)); assert.match(r.why, /^checked\|it says what the shop/);
  r = await ask('What does the fruit basket cost?', 'Fruit basket', 'The fruit basket is available.'); assert.equal(r.status, 'passed'); assert.match(plainWhy(...r.why.split('|')), /asked for a price, and the AI gave none/);
  r = await ask('When does the jam come back?', 'Jam', 'Jam is sold out right now.'); assert.equal(r.status, 'passed'); assert.match(r.answer, /^Sold out right now: Jam\./); assert.equal(r.left, 'When does the jam come back?'); assert.match(plainWhy(...r.why.split('|')), /no day and no time/);
  // The part that goes is all that was asked: the owner gets the visitor's own words, not the part.
  r = await ask('Price of the fruit basket?', 'Fruit basket', 'The fruit basket is available.', 'the price'); assert.equal(r.status, 'passed'); assert.equal(r.left, 'Price of the fruit basket?'); assert.equal(asked, 1);
  // A real part answer stays one.
  r = await ask('When do you open, and how much is the fruit basket?', 'Hours', 'We open at 8:30 AM.', 'How much is the basket with fruit?'); assert.equal(r.status, 'partial'); assert.match(r.answer, /8:30 AM/); assert.equal(r.left, 'How much is the basket with fruit?');
});

// How to reach the shop, where it is and when it is open. Amharic in Latin letters has many spellings.
const TOPICS = {
  contact: ['What is your phone number?', 'How can I contact you?', 'Can I have your WhatsApp number please', 'ስልክ ቁጥራችሁ ስንት ነው?', 'እንዴት ላግኛችሁ?', 'Lakkoofsi bilbila keessanii meeqa?', '¿Cuál es su número de teléfono?', 'Comment vous contacter ?', 'Qual é o seu telefone?', 'Wie ist Ihre Telefonnummer?', 'ما رقم الهاتف؟', 'silk kutrachihu sint new?', 'silk qutr lakulign', 'endet ledewel echilalehu', 'slk qutrachu', 'telegram username sitelign'],
  place: ['Where are you?', 'Where is your shop?', 'where are you located', 'What is your address?', 'Your location please', 'የት ናችሁ?', 'ሱቃችሁ የት ነው?', 'አድራሻችሁ የት ነው?', 'Eessa jirtu?', 'Suuqiin keessan eessa jira?', '¿Dónde están?', 'Où êtes-vous ?', 'Onde fica a loja?', 'Wo ist der Laden?', 'أين المحل؟', 'suk yet nachihu', 'adrashachu yet new', 'yet nachu?', 'sukachihu yet new', 'selam yet tigegnalachihu'],
  hours: ['When are you open?', 'What time do you close on Friday?', 'Are you open on Saturday and Sunday?', 'Opening hours?', 'ቅዳሜ ስንት ሰዓት ትከፍታላችሁ?', 'እሁድ ክፍት ናችሁ?', 'Dilbata sa\'aatii meeqatti bantu?', '¿Abren el domingo?', 'Vos horaires ?', 'Ist am Sonntag geöffnet?', 'متى تفتحون؟', 'selam seat sint tikeftalachihu', 'ehud kift nachu?', 'kidame eske sint seat kift nachu', 'zare kift nachihu wey', 'eske sint seat kifit nachihu'],
  '': ['Where do you deliver?', 'Where can I park?', 'Do you have a phone for kids?', 'Where are the pots made?', 'Is the kitchen open for lunch?', 'Do you open boxes before delivery?', 'How long is the warranty on a phone?', 'What time is breakfast?', 'silk alachihu?', 'delivery yet yet alachihu', 'Where is my order?', 'I opened the box, can I return it?', 'Where are you, and do you have parking?', 'የት የት ታደርሳላችሁ?', 'Is the pharmacy next to you open?', 'Can I order by phone number?', 'meskot kift new', 'suk wist min alachihu'],
  price: ['waga sint new', 'yihe chama sint new', 'jebena sint new'],
};
const FACTS = ['Where\nWe are in Bole, next to Hana Cafe.', 'Hours\nMonday to Saturday 8:30 AM to 6 PM. Closed on Sunday.', 'Phone\nCall +251 911 000 000 or write to us on Telegram.', 'Pets\nPets are not allowed.', 'Returns\nMedicine can not be returned.', 'Hair colour\nHair colour starts at 900 birr for short hair. Long hair costs more, and we say the price when we see it.'];
const FULL = [
  ['What is your phone number?', 'Our number is +251 911 000 000.'],
  ['How can I contact you?', 'You can write to us on Telegram.'],
  ['How can I reach you?', 'We are in Bole, next to Hana Cafe.'],
  ['ስልክ ቁጥራችሁ ስንት ነው?', 'ስልካችን +251 911 000 000 ነው።'],
  ['silk kutrachihu sint new?', 'ስልካችን 0911 000 000 ነው።'],
  ['silk kutrachihu sint new?', '8910 call argulign'],
  ['Where are you?', 'We are in Bole.'],
  ['Where are you?', 'We only sell online.'],
  ['የት ናችሁ?', 'ቦሌ ነን።'],
  ['የት ናችሁ?', 'ከሐና ካፌ አጠገብ ነን።'],
  ['suk yet nachihu', 'ቦሌ ከ Hana Cafe አጠገብ ነን።'],
  ['suk yet nachihu', 'Bole nen, Hana Cafe atgeb.'],
  ['Eessa jirtu?', 'Bole, Hana Cafe cina jirra.'],
  ['Eessa jirtu?', 'Boolee jirra.'],
  ['When are you open?', 'We are closed on Sunday.'],
  ['Are you open on Sunday?', 'No.'],
  ['ehud kift nachu?', 'እሁድ ዝግ ነን።'],
  ['seat sint tikeftalachihu', 'ከጠዋቱ 8:30 AM እንከፍታለን።'],
  ['Dilbata banaa dhaa?', 'Dilbata cufaa dha.'],
  ['When are you open?', 'Every day from 8:30 AM.'],
  ['How much does it cost to bring my dog?', 'Pets are not allowed.'],
  ['How much does it cost to return a medicine?', 'Medicine can not be returned.'],
  ['How much is hair colour for long hair?', 'Long hair costs more, and we say the price when we see it.'],
  ['How much to bring my dog?', 'Sorry, pets are not allowed in the rooms.'],
  ['ለረጅም ፀጉር ቀለም ስንት ነው?', 'ረጅም ፀጉር የበለጠ ያስከፍላል፤ ዋጋውን ስናይ እንነግርዎታለን።'],
  ['መድኃኒት ለመመለስ ስንት ነው?', 'መድኃኒት አይመለስም።'],
  ['Saree fiduun meeqa?', 'Bineensonni hin hayyamaman.'],
  ['Qoricha deebisuun meeqa?', 'Qorichi hin deebi\'u.'],
  ['¿Cuánto cuesta llevar mi perro?', 'No se permiten mascotas.'],
  ['Combien coûte pour amener mon chien ?', 'Les animaux ne sont pas autorisés.'],
  ['Quanto custa levar meu cão?', 'Animais não são permitidos.'],
  ['Was kostet es, meinen Hund mitzubringen?', 'Haustiere sind nicht erlaubt.'],
  ['كم سعر إحضار كلبي؟', 'الحيوانات غير مسموح بها.'],
];
const EMPTY = [
  ['What is your phone number?', 'We are open from 8:30 AM to 6 PM.'],
  ['What is your phone number?', 'A pot is 450 birr.'],
  ['silk kutrachihu sint new?', 'ሱቃችን ቦሌ ነው።'],
  ['silk kutrachihu sint new?', 'ከ8:30 AM እንከፍታለን።'],
  ['Where are you?', 'We are open from Monday to Saturday.'],
  ['suk yet nachihu', 'ከሰኞ እስከ ቅዳሜ ክፍት ነን።'],
  ['suk yet nachihu', 'ዋጋው 450 ብር ነው።'],
  ['ehud kift nachu?', 'ሱቃችን ቦሌ ነው።'],
  ['seat sint tikeftalachihu', 'ጀበና 450 ብር ነው።'],
  ['When are you open?', 'We are in Bole, next to Hana Cafe.'],
  ['Eessa jirtu?', 'Wiixata hanga Sanbataatti banaa dha.'],
  ['jebena sint new', 'ጀበና አለን።'],
  ['How much is the honey?', 'Honey is sold out right now.'],
  ['How much is the honey?', 'Honey can not be bought now, it is sold out.'],
  ['How much is the room?', 'Pets are allowed.'],
];
test('plain code knows a question about contact, place or hours, and leaves every other one alone', () => {
  for (const [want, list] of Object.entries(TOPICS)) for (const q of list) assert.equal(asks.topicOf(q) || (asks.wantsPrice(q) ? 'price' : ''), want, q);
});
test('such a question gets its number, place or hours, and a rule of the shop answers a question about a price', () => {
  for (const [q, a] of FULL) assert.equal(besideIt(q, a, FACTS), '', `${q} ${a}`);
  for (const [q, a] of EMPTY) assert.ok(besideIt(q, a, FACTS), `${q} ${a}`);
  // Only when the facts have that rule.
  assert.ok(besideIt('How much does it cost to bring my dog?', 'Pets are not allowed.', ['Rooms\nA room is 900 birr.']));
  assert.equal(nothingAnswered('Where is your shop?', 'We open at 8:30 AM.', 'Is there parking?'), false); assert.equal(nothingAnswered('Where is your shop?', 'We open at 8:30 AM.', 'Where is your shop?'), true);
});
test('Amharic in Latin letters is seen as Amharic, and the AI gets the meaning of its words', () => {
  for (const [q, ...want] of [['Selam, suk yet nachihu?', 'hello', 'shop', 'where'], ['silk qutrachu sint nw', 'phone number', 'how much'], ['ehud kft nachu wey', 'Sunday', 'open'], ['eske sint seat tkeftalachu', 'until', 'open'], ['tilik size ale? qey kelem', 'big', 'red', 'colour'], ['qetero lemeyaz endet new', 'appointment', 'how'], ['memeles yichalal deresegn kelelegn', 'give back', 'receipt'], ['meche yimetal addisu', 'when', 'come back', 'new'], ['wagaw betam wud new, kinash ale?', 'price', 'expensive', 'discount'], ['jebenawn mata tadersalachihu', 'coffee pot', 'evening', 'deliver']]) {
    assert.equal(guessLang(q), 'am', q); const w = wordsOf(q); for (const x of want) assert.ok(w.includes(` is ${x}`), `${q}: ${x} in ${w}`);
  }
  // Words that are English or Oromo too, a name such as Selam, and every other language stay what they are.
  for (const q of ['Selam, how much is delivery?', 'Is Selam Pharmacy open?', 'any new dress yet', 'silk dress sale', 'man bag price', 'cheapest phone u have', 'Akkam, gatiin meeqa?', 'Suuqiin keessan eessa jira?', 'Hola, cuánto cuesta', 'onde fica a loja', 'Two kitfo and one shiro']) assert.notEqual(guessLang(q), 'am', q);
  for (const s of ALL) for (const c of s.questions) if (!c.apart && /^[\x20-\x7e]+$/.test(c.q) && !/\bsint new\b/.test(c.q)) assert.notEqual(guessLang(c.q), 'am', c.q);
  const at = performance.now(); for (const x of ['sint ', 'a', 'yi', 'se\'at ', 'ach', 'new yet ']) { const q = x.repeat(700).slice(0, 2000); wordsOf(q); asks.topicOf(q); } assert.ok(performance.now() - at < 3000, `${performance.now() - at}`);
});
