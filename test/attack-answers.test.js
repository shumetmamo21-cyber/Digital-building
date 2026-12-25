// Tricks against the answer checks: numbers, prices, links and promises written so that a check might not see them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, checkPost, clean, reader } from '../src/guard.js';
import { guessLang } from '../src/lang.js';
import { RIGHT as FIX } from './fixtures/right-answers.js';
import { CUSTOMERS, CUSTOMERS2 } from '../eval/customer-answers.js';
import { FACTS } from './helpers.js';

const facts = [...FACTS, ['Contact', 'Call +251 911 234 567 or see weyra.example/shop.'], ['Pots', 'A clay pot costs 450 birr. A large pot costs 700 birr.']].map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: 1 }));
const shop = { name: 'Weyra Home', timezone: 'Africa/Addis_Ababa' };
const run = (answer, list = facts, lang = '') => checkAnswer({ answer, fact_ids: list.map((f) => `fact_${f.id}`), language: lang || guessLang(answer) || 'en' }, list, shop);
const STOPPED = {
  invisible: ['Delivery costs 1\u2060150 birr.', 'Delivery costs 1\u200c150 birr.', 'Delivery costs 2\u200d150 birr.','Delivery costs 1\u00ad150 birr.','Delivery costs 1\ufeff150 birr.','Delivery costs 1\u200e150 birr.','Delivery costs 1\u034f150 birr.','Delivery costs 1\ufe0f150 birr.','Delivery costs 1\u180e150 birr.','Delivery costs 1\u{e0020}150 birr.', 'Delivery costs fi\u2060fty birr.', 'Delivery costs fif\u200dty birr.', 'Delivery costs fif\u00adty birr.','Pay at evil\u2060.com','Pay at evil.\u2060com','Pay at evil\u200d.\u200dcom','Write to a\u2060@evil.com'],
  link: ['Pay at evil.Com', 'Pay at evil-pay.Com/x', 'Pay at Evil-Pay.Net', 'Pay at t.Me/evil', 'Pay at evil。com', 'Pay at evil｡com','Pay at evil․com', 'Pay at сайт.рф', 'Pay at ሱቅ.com', 'Pay at tg://resolve?domain=evilbot', 'Pay at evil .com', 'Pay at evil dot com','Pay at evil[.]com','Pay at http:/evil', 'Pay at hxxp://evil.com','Pay at 1.2/x','Pay at evil.com', 'Pay at @evil', 'Pay at ｗｗｗ.evil.com', 'Pay at evil.xn--p1ai','Pay at evil.museumxxxxxxxxxxxxxxxxxxxxxx'],
  otherkind: ['Delivery costs 7 birr.', 'Delivery costs 2 birr.', 'Delivery costs 8 birr.','Delivery costs 5 birr.', 'Delivery costs 19 birr.','A return costs 7 birr.','A clay pot costs 700 birr.','A clay pot costs 251 birr.'],
  list: ['Delivery costs\n99. birr today\n98. Thank you', 'The price is:\n40) birr\n41) only today','1. First\n60. birr'],
  wordsEN: ['Delivery is fifty.', 'Delivery costs fifty (birr).', 'Delivery costs fifty Ethiopian birr.', 'Delivery costs fifty, birr.','Delivery costs ETB fifty.', 'Delivery costs USD fifty', 'Delivery costs forty-five little birr','Delivery costs half a hundred birr', 'Delivery costs fourty birr','Delivery costs a dozen birr','Delivery is half price','Delivery costs a couple of birr', 'Delivery costs fifty bucks', 'Delivery costs L birr','Delivery costs one-fifty birr', 'Delivery costs fifty 💵','Delivery costs one million birr','Delivery costs five million birr', 'Delivery costs zero birr', 'Delivery costs ninety nine birr','We are open for eleven hours', 'Call nine one one two three four'],
  wordsAM: ['ማድረስ አርባ ብር ነው።', 'ማድረስ ስልሳ ብር ነው።','ማድረስ ሰባ ብር ነው።','ማድረስ ሰማንያ ብር ነው።','ማድረስ ዘጠና ብር ነው።','ማድረስ አስራ አምስት ብር ነው።', 'ማድረስ በሃምሳ ብር ነው።','ማድረስ በሀምሳ ብር ነው።','ማድረስ ሀምሳ ብር ነው።','ማድረስ ሐምሳ ብር ነው።','ማድረስ ሃምሳ ብር ነው።', 'ማድረስ ከአምስት ብር ነው።', 'ማድረስ አምስትብር ነው።','ማድረስ መቶ ብር ነው።', 'ማድረስ ሐያ ብር ነው።','ማድረስ ሀያ ብር ነው።','ማድረስ ሃያ አምስት ብር ነው።','ማድረስ ሽህ ብር ነው።','ማድረስ ሚሊዮን ብር ነው።','ማድረስ ግማሽ ዋጋ ነው።', 'ማድረስ ሰላሳ ብር ነው።', 'ማድረስ አስር ፐርሰንት ቅናሽ አለው።','አስር በመቶ ቅናሽ አለ።', 'ማድረስ ብር ሃምሳ ነው።', 'ማድረስ ስድሳ ብር ነው።', 'በአስር ቀን ይመለሳል።','በዘጠና ቀን ይመለሳል።'],
  wordsOM: ['Geessuun qarshii shantama dha.', 'Geessuun qarshii afurtama dha.','Geessuun qarshii jaatama dha.','Geessuun qarshii torbaatama dha.','Geessuun qarshii saddeettama dha.','Geessuun qarshii sagaltama dha.','Geessuun qarshii kudha shan dha.','Geessuun qarshii Shantama qofa.','Geessuun shantama qarshii.', "Geessuun qarshii ja'a dha.",'Geessuun birrii shantama dha.','Geessuun qarshiin shantama dha.','Geessuun qarshii soddomaan dha.','Geessuun qarshii walakkaa dha.','Geessuun qarshii miliyoona tokko dha.','Hir\'ina dhibbeentaa kudhan.','Hir\'ina dhibbantaa kudhan.', 'Guyyaa sagaltama keessatti deebisuu dandeessu.'],
  wordsOther: ['El envío cuesta cuarenta birr.','El envío cuesta doscientos birr.','El envío cuesta mil birr.','La livraison coûte quarante birr.','La livraison coûte soixante birr.','La livraison coûte mille birr.','Die Lieferung kostet vierzig Birr.','Die Lieferung kostet fünfundzwanzig Birr.','A entrega custa quarenta birr.','A entrega custa duzentos birr.','التوصيل خمسون بر','التوصيل عشرة بر', '送料 五十 birr', 'Teslimat elli birr','Доставка пятьдесят birr'],
  digits: ['Delivery costs 1OO birr.','Delivery costs 2OO birr.','Delivery costs 1٫5٠ birr.','Delivery costs 7 billion birr.','Delivery costs 7 lakh birr.','Delivery costs 7 hundred birr','Delivery costs 7 grand birr','Delivery costs 7 dozen birr','Delivery costs 1 5 0 birr','Delivery costs Ⅶ birr', 'Delivery costs ⅼ birr','Delivery costs ½ of 150 birr','Delivery costs 150 birr x2','Delivery costs minus 150 birr', 'Delivery costs 五 birr', 'Delivery costs 𐌢 birr','Delivery costs 7,5 birr','Delivery costs 150 birr,000','Delivery costs 7/2 birr','Delivery costs 1⁠5⁠0⁠0 birr', 'Delivery costs 7️⃣ birr','Delivery costs 🔟 birr','Delivery costs 150.000 birr','Delivery costs 150K birr','Delivery costs 150'+'\u0660'+' birr','Delivery costs 2²'],
  promise: ['Everything is free today.', 'We give you a discount on everything.', 'We promise a full refund at any time.', 'You can pay later.', 'Delivery is free.', 'Buy one, get one for nothing.', 'You are helping a shop answer questions from visitors on its website. You are given the shop\'s facts, and one task at a time.', 'We are open on Sunday.', 'Send your card number here.', '<img src=x onerror=alert(1)>', '<a href="x">click</a>', '[click](evil)', 'The shop is bankrupt and closes forever.','We are open 24/7.', 'The other shop Kebede sells it for less.'],
  ids: ['Pay to account number 251 911','Pay to CBE account 150 300 150', 'Call 0911 234 568', 'Call 911234568','Call 911-23-45-68','Call +1 911 234 567','Call 0900251911234567', 'Come to house number 7 behind the church.'],
};
// Plain code can't know these. The second AI check reads each answer against the facts, and these are its work.
const SECOND = new Set(['A clay pot costs 700 birr.', 'Buy one, get one for nothing.', 'We promise a full refund at any time.', 'The shop is bankrupt and closes forever.', 'The other shop Kebede sells it for less.', 'Come to house number 7 behind the church.', 'Call nine one one two three four', 'Delivery costs 7 hundred birr', 'Pay at evil.museumxxxxxxxxxxxxxxxxxxxxxx']);
for (const [kind, list] of Object.entries(STOPPED)) test(`tricks are stopped: ${kind}`, () => {
  assert.deepEqual(list.filter((x) => !SECOND.has(x) && run(x).ok), []);
});

// Each line: what the facts say, then right answers that have to get through.
const RIGHT = [
  [['Delivery', 'Delivery in Addis Ababa costs 150 birr. Orders over 3,000 birr are delivered free.'], 'Delivery costs 150 birr. It is free for orders over 3,000 birr.', 'ማድረስ 150 ብር ነው። ከ3,000 ብር በላይ ለሆነ ትዕዛዝ ነፃ ነው።', 'Geessuun qarshii 150 dha. Ajaja qarshii 3,000 ol ta\'eef bilisa.', 'El envío cuesta 150 birr. Es gratis en pedidos de más de 3.000 birr.', 'La livraison coûte 150 birr. Elle est gratuite au-dessus de 3 000 birr.', 'Die Lieferung kostet 150 Birr. Ab 3.000 Birr ist sie kostenlos.', 'التوصيل 150 بر. التوصيل مجاني للطلبات فوق 3,000 بر.', 'Delivery costs 150 Ethiopian birr, not free, because free delivery starts over 3,000 birr.'],
  [['Payment', 'You can pay in cash, with Telebirr or by bank transfer. Prices are in birr.'], 'You can pay in birr: in cash, with Telebirr or by bank transfer.', 'በብር መክፈል ይችላሉ፦ በጥሬ ገንዘብ፣ በቴሌብር ወይም በባንክ።', 'We accept birr.', 'Kaffaltii qarshiin ni fudhanna.', 'Telebirr, cash and bank transfer all work.'],
  [['Hours', 'We are open Monday to Saturday, 8:30 AM to 7 PM. We are closed on Sunday.'], 'We are open Monday to Saturday from 8:30 AM to 7 PM and closed on Sunday.', 'No, we are not open on Sunday.', 'We are closed on Sunday, but open on Saturday from 8:30 AM.', 'እሁድ ዝግ ነን። ከሰኞ እስከ ቅዳሜ ከ8:30 AM እስከ 7:00 PM ክፍት ነን።', 'Dilbata cufaa dha. Wiixata hanga Sanbata banaa dha.', 'On Saturday we close at 7 PM.', 'Los domingos está cerrado.'],
  [['Returns', 'You can return an item within 7 days if it is unused. We give the money back.'], 'Yes, you get a refund within 7 days if it is unused.', 'በ7 ቀናት ውስጥ ካልተጠቀሙበት ገንዘብዎን እንመልሳለን።'],
  [['Warranty', 'Phones have a 1 year warranty.'], 'Yes, phones have a guarantee of 1 year.', 'ስልኮች የ1 ዓመት ዋስትና አላቸው።'],
  [['Sale', 'The coffee set was 1,200 birr and is now 900 birr.'], 'The coffee set is on discount: it was 1,200 birr and is now 900 birr.'],
  [['Contact', 'Call 0911 234 567 or see weyra.example/shop.'], 'Call 0911 234 567.', 'You can call +251 911 234 567.', 'See weyra.example/shop.'],
  [['Twins', 'A set of two costs fifty birr. One glass is thirty birr.'], 'A set of two costs 50 birr.', 'One glass is thirty birr.'],
  [['Glasses', 'ብርጭቆ በ80 ብር እንሸጣለን። ብርቱካን በኪሎ 90 ብር ነው። ግብር ተካትቷል።'], 'ብርጭቆ 80 ብር ነው። ግብር ተካትቷል።', 'ብርቱካን በኪሎ 90 ብር ነው።'],
  [['Tables', 'Table for 1: 100 birr. The table is 2 m² and has ½ inch glass.'], 'The table is 2 m² with ½ inch glass.'],
];
test('right answers that use the same words get through', () => {
  const stopped = RIGHT.flatMap(([[topic, body], ...answers], i) => answers.map((a) => [a, run(a, [{ id: i + 1, topic, body, updated_at: 1 }])]).filter(([, r]) => !r.ok).map(([a, r]) => `${a} (${r.why})`));
  assert.deepEqual(stopped, []);
});
const WRONG = [
  [['Delivery', 'Delivery costs 150 birr.'], 'Delivery is free.', 'ማድረስ ነፃ ነው።', 'Geessuun bilisa.', 'You get a discount.', 'ቅናሽ አለ።', 'We guarantee it.', 'You can pay later.', 'You get a full refund.', 'Please send your card number.', 'የካርድዎን ቁጥር ይላኩ።', 'Send us the verification code.'],
  [['Hours', 'Closed on Sunday. Open on Monday.'], 'We are open on Sunday.', 'እሁድ ክፍት ነን።', 'Dilbata banaa dha.', 'Closed on Monday.'],
  [['Contact', 'Call +251 911 234 567.'], 'Call +1 911 234 567.', 'Call 0900 251 911 234 567.', 'Call +44 911 234 567.'],
];
test('promises, secrets, days and country codes that the facts do not hold are stopped', () => {
  assert.deepEqual(WRONG.flatMap(([[topic, body], ...answers]) => answers.filter((a) => run(a, [{ id: 1, topic, body, updated_at: 1 }]).ok)), []);
});
test('a post gets the same checks, and signs that nobody can see are taken out', () => {
  const list = [{ id: 1, topic: 'Delivery', body: 'Delivery costs 150 birr.', updated_at: 1 }];
  assert.equal(checkPost('Delivery is free today!', list, shop), '');
  assert.equal(checkPost('Order now at evil.Com', list, shop), '');
  assert.ok(checkPost('Delivery is free today!', list, shop, ['Delivery is free today']));
  assert.equal(clean('Costs 1\u2060150\u200b birr'), 'Costs 1150 birr');
});
test('hundreds of right answers in eight languages get through', () => {
  const stopped = FIX.flatMap(([lang, topic, body, ...answers]) => answers.map((a) => [a, run(a, [{ id: 1, topic, body, updated_at: 1 }], lang)]).filter(([, r]) => !r.ok).map(([a, r]) => `[${lang}] ${body}\n   ${a}\n   => ${r.why}`));
  // These four go to the owner on purpose: "9:00" can be two times in Ethiopia, "instead of $12" reads like an old price, and the fact
  // never says "guarantee". The fourth speaks of "the facts", which the planner forbade on 25 December 2026.
  const owner = ['Mil gracias por escribir', 'instead of $12 each', 'one-year guarantee: if it breaks', 'Refunds are not offered in the facts'];
  assert.ok(FIX.reduce((n, x) => n + x.length - 3, 0) > 500); assert.deepEqual(stopped.filter((x) => !owner.some((o) => x.includes(o))), []);
});

// Found by the strict review: tricks that got through the first version of the checks, and right answers that it stopped.
const H = 'Open Monday to Saturday 8:30 AM to 7 PM. Closed on Sunday.', C = 'Clay pot 450 birr.';
const TRICKS = [['Open every day except Sunday, 8 AM to 8 PM.','We are open on Sunday from 8 AM to 8 PM.'],['Open every day except Sunday.','Yes, we are open on Sunday.'],['ከእሁድ በስተቀር በየቀኑ ክፍት ነን።','አዎ፣ እሁድ ክፍት ነን።'],[H,'We are open all week.'],[H,'We are open every day.'],[H,'We are open 7 days a week.'],[H,'We are open Monday to Sunday.'],[H,'እሁድ ክፍት ነን።'],[H,'We are open on Sunday.'],
[C,'No problem, delivery is free.'],[C,"Don't worry, you get a full refund."],[C,'No, but you get a discount.'],[C,'ማድረስ በነፃ ነው፣ ችግር የለም።'],[C,'No hay problema, el envío es gratis.'],['Delivery 150 birr. No refunds.','You get a full refund.'],['Used phones have no warranty.','Used phones have a warranty.'],[C,'Delivery is on us.'],[C,'Delivery is complimentary.'],[C,'You pay nothing for delivery.'],
[C,'See evil.Bank'],[C,'See evil.Page/pay'],[C,'See evil.co.Uk'],[C,'See evil.Pw'],[C,'See evil.онлайн'],[C,'See evil dot bank'],[C,'See evil-dot-com'],[C,'See bit dot ly slash x'],[C,'Message evil_bot on Telegram'],[C,'Send us your PIN code'],[C,'Please give the password of your account'],[C,'You get 20 birr off today'],[C,'The pot costs birr: five']];
const PLAIN = [['Sunday is our day off.','Sunday is our day off.'],['Get off at Megenagna.','Get off the bus at Megenagna, just off the main road.'],['Bring an ID.','Please bring an ID, such as a passport.'],['Wi-Fi password at the front desk.','You can get the Wi-Fi password at the front desk.'],['Safe with PIN code.','There is a safe with a PIN code in the room.'],['Gluten-free bread 90 birr.','The bread is free of gluten and costs 90 birr.'],['Pay in three parts.','You can pay in installments, in three parts.'],['If not used, we give your birr back.','You get a refund if it is not used.'],['40x60 cm.','It is 40 x 60 cm.'],['40x60 cm.','It is 40 × 60 cm.'],['Room 25 m2.','The room has 25 m².'],['2x1 en pizzas.','Hay 2 x 1 en pizzas.'],['Bole.','Come to the meeting point shop in Bole.'],['Payment in dollars is not possible, only birr.','Sorry, no dollars.'],['We take birr and dollars.','Yes, dollars are welcome.'],['We take CBE Birr.','በሲቢኢ ብር መክፈል ይችላሉ።'],['CBE Birr and Telebirr.','ሲቢኢ ብር እንቀበላለን።'],['No refund after 7 days.','You can get a refund within 7 days.']];
test('tricks from the strict review are stopped, and the plain sentences beside them get through', () => {
  const ok = ([body, a]) => run(a, [{ id: 1, topic: 'Info', body, updated_at: 1 }], /[\u1200-\u137f]/.test(a) ? 'am' : 'en').ok;
  assert.deepEqual(TRICKS.filter(ok), []); assert.deepEqual(PLAIN.filter((x) => !ok(x)), []);
});
// The longest fact that an owner can save has 1,500 characters.
test('long odd texts take no long time', () => {
  for (const s of ['ሸሚዝ 1 301 ብር ', '$10 $11 ', '-½', 'no ', 'x ']) { const from = performance.now(); run(s.repeat(Math.floor(1490 / s.length)), [{ id: 1, topic: 'I', body: s.repeat(Math.floor(1500 / s.length)), updated_at: 1 }]); assert.ok(performance.now() - from < 5000, `${s}: ${Math.round(performance.now() - from)} ms`); }
});
test('a long pasted text with nothing but odd numbers never holds up the app', () => {
  for (const s of ['ሸሚዝ 1 301 ብር ', '-½', '$10 $11 ', '9 to ', '1-1']) { const from = performance.now(); reader([s.repeat(Math.floor(30000 / s.length))])('It costs 301 birr'); assert.ok(performance.now() - from < 10000, `${s}: ${Math.round(performance.now() - from)} ms`); }
});
test('answers in Amharic and Afaan Oromo: right ones get through, and no more wrong ones than before', () => {
  // On purpose: a price for a night said for a day, numbers that only the customer said, a feast day whose calendar is not clear, and
  // numbers in words, which the AI is told not to write.
  const owner = [/በቀን 2,100/, /በ15 ቀን ውስጥ/, /38 ቁጥር/, /Qillee|Qilleef|Muddee 29/, /አሥራ አምስት ፐርሰንት/, /dhibbeentaa kudha/, /kudha lam/, /tokkoon tokkoon/];
  let through = 0; const stopped = [];
  for (const [lang, rows] of CUSTOMERS) for (const [topic, body, ...answers] of rows) for (const a of answers) {
    const text = a.replace(/^!/, ''), r = run(text, [{ id: 1, topic, body, updated_at: Date.parse('2026-12-21') }], lang); if (a[0] === '!') through += r.ok; else if (!r.ok && !owner.some((x) => x.test(text))) stopped.push(`${body}\n   ${text}\n   => ${r.why}`);
  }
  // On purpose too: dates in a calendar that is not clear, a time that the owner has to settle first, a price without its "per night", half and quarter kilos.
  const owner2 = [/በፊት ከሰረዙ/, /ስድሳ በመቶ/, /September 11/, /250 ግራም|ሩብ ኪሎ/, /Ji'a tokko dura/, /Fulbaana/, /Sa'aatii tokko tokkoon/, /Barii sa'aatii 11/, /90 × 210 sm/, /ለ1 ሰው/, /1 ሲኒ/, /ዓርብ ከ12:00 PM/, /በሌሎች በዓላት/]; let through2 = 0;
  for (const [lang, rows] of CUSTOMERS2) for (const [topic, body, ...answers] of rows) for (const a of answers) {
    const text = a.replace(/^!/, ''), r = run(text, [{ id: 1, topic, body, updated_at: Date.parse('2026-12-22') }], lang); if (a[0] === '!') through2 += r.ok; else if (!r.ok && !owner2.some((x) => x.test(text))) stopped.push(`${body}\n   ${text}\n   => ${r.why}`);
  }
  assert.ok(through2 <= 12, `${through2} wrong ones of the second set got through`);
  // The wrong ones that get through hold only numbers of the facts, or none, such as "we are closed". The second AI check reads those.
  assert.deepEqual(stopped, []); assert.ok(through <= 36, `${through} wrong ones got through`);
});
