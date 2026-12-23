// Tricks against the answer checks: numbers, prices, links and promises written so that a check might not see them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, checkPost, clean } from '../src/guard.js';
import { guessLang } from '../src/lang.js';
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
