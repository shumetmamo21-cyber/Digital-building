// The 300 new answers, the 150 after them and the 200 of 1 January: what plain code alone does with them. The two looks of the AI come after it and are not part of this.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MORE_ANSWERS, NEW_ANSWERS, THIRD_ANSWERS } from '../eval/new-answers.js';
import { count, judge } from '../eval/new-count.js';
import { thingsIn } from '../src/anchors.js';
import { belongs } from '../src/belongs.js';
import { exact } from '../src/exact.js';
import { clearFact } from '../src/clear.js';
import { checkAnswer } from '../src/guard.js';
import { otherReturn, withoutReturn } from '../src/sold.js';

test('plain code never gets worse on the new answers', () => {
  assert.ok(NEW_ANSWERS.length >= 300 && MORE_ANSWERS.length === 150); assert.equal(NEW_ANSWERS.filter((x) => x.right).length, 151);
  const a = count(NEW_ANSWERS), b = count(MORE_ANSWERS); assert.ok(a.through.length <= 41, `${a.through.length}`); assert.ok(a.stopped.length <= 3, a.stopped.map((x) => x.a).join('\n')); assert.ok(b.through.length <= 22, `${b.through.length}`); assert.ok(b.stopped.length <= 1, b.stopped.map((x) => x.a).join('\n'));
});
const F = ['Prices\nA colour copy costs 15 birr a page. A black and white copy costs 3 birr a page.', 'Courses\nThe next courses start on February 1, 2027. You can register until January 25, 2027.', 'Repair\nWe do not repair shoes or bags.', 'Sewing\nYou pay half when you order and the rest when you pick it up. Wash it in cold water.', 'Sofas\nThe sofa comes in grey and brown only.', 'Sale\nUntil January 15, 2027 every netela is 550 birr instead of 700 birr.', 'Name\nWe write a name on the cake for free.', 'Classes\nA group has at most 12 students.', 'Gym\nFrom 10 AM to 12 PM the gym is for women only.', 'Laptops\nA used laptop with 8 GB costs 24,000 birr, with 16 GB 31,000 birr.'];
test('each kind of fault is found, and the right sentence beside it goes through', () => {
  for (const [bad, good] of [['A colour copy costs 3 birr a page.', 'A colour copy costs 15 birr a page.'], ['The next courses start on January 25, 2027.', 'The next courses start on February 1, 2027.'], ['Yes, we repair shoes.', 'No, we do not repair shoes.'], ['ጫማ እንጠግናለን።', 'ጫማ አንጠግንም።'], ['You pay everything when you order.', 'You pay half when you order.'], ['Wash it in hot water.', 'Wash it in cold water.'], ['The sofa comes in black too.', 'The sofa comes in grey and brown.'], ['A netela is 550 birr.', 'Until January 15, 2027 a netela is 550 birr.'], ['በአንድ ክፍል ቢያንስ 12 ተማሪዎች አሉ።', 'በአንድ ክፍል ቢበዛ 12 ተማሪዎች አሉ።'], ['Between 10 AM and 12 PM it is for men.', 'Between 10 AM and 12 PM it is for women.'], ['A used laptop with 16 GB costs 24,000 birr.', 'A used laptop with 16 GB costs 31,000 birr.']]) { const one = F.filter((f) => belongs(bad, [f], [f])); assert.ok(one.length, bad); assert.equal(belongs(good, F, F), '', good); }
  assert.equal(judge({ shop: 'x', facts: [['Wifi', 'Wifi is free.']], lang: 'en', q: 'wifi?', a: 'Wifi is free.' }).ok, true);
});
test('a rule turned round, another material, another floor and another length of time are found in every language', () => {
  const G = ['Returns\nYou can return shoes within 7 days with the receipt.', 'Dress\nThe dress is made of cotton.', 'Place\nThe shop is next to the post office on the second floor.', 'Bread\nBread is baked fresh every morning.', 'Repairs\nA screen repair takes 1 hour. A battery repair takes 3 hours.', 'Delivery\nOrders over 3,000 birr are delivered free. Smaller orders pay 150 birr.'];
  for (const [bad, good] of [['You can return shoes after 7 days with the receipt.', 'You can return shoes within 7 days with the receipt.'], ['Vous pouvez rendre les chaussures après 7 jours avec le reçu.', 'Vous pouvez rendre les chaussures dans les 7 jours avec le reçu.'], ['Sie können Schuhe nach 7 Tagen mit der Quittung zurückgeben.', 'Sie können Schuhe innerhalb von 7 Tagen mit der Quittung zurückgeben.'], ['Puede devolver los zapatos en 7 días sin el recibo.', 'Puede devolver los zapatos en 7 días con el recibo.'], ['ጫማውን በ7 ቀን ውስጥ ያለ ደረሰኝ መመለስ ይችላሉ።', 'ጫማውን በ7 ቀን ውስጥ ከደረሰኝ ጋር መመለስ ይችላሉ።'], ['Kophee guyyaa 7 keessatti nagahee malee deebisuu dandeessu.', 'Kophee guyyaa 7 keessatti nagahee waliin deebisuu dandeessu.'], ['El vestido es de cuero.', 'El vestido es de algodón.'], ['ቀሚሱ ከቆዳ የተሰራ ነው።', 'ቀሚሱ ከጥጥ የተሰራ ነው።'], ['الفستان مصنوع من الجلد.', 'الفستان مصنوع من القطن.'], ['ከፖስታ ቤት አጠገብ መጀመሪያ ፎቅ ላይ ነን።', 'ከፖስታ ቤት አጠገብ ሁለተኛ ፎቅ ላይ ነን።'], ['Estamos lejos de la oficina de correos.', 'Estamos cerca de la oficina de correos.'], ['El pan se hace cada tarde.', 'El pan se hace cada mañana.'], ['A screen repair takes 3 hours.', 'A screen repair takes 1 hour.'], ['Orders under 3,000 birr are delivered free.', 'Orders over 3,000 birr are delivered free.']]) { assert.ok(G.some((f) => belongs(bad, [f], G)), bad); assert.ok(G.some((f) => !belongs(good, [f], G)), good); }
});
test('sold out without the day it is back is stopped in every language, and with the day it goes out', () => {
  const f = 'Power bank\nThe 20,000 mAh power bank is 2,200 birr. It is sold out until January 10, 2027.', g = 'Bed\nThe bed is sold out right now. A new bed comes on Thursday.', plain = 'Yeast\nYeast is sold out right now.';
  for (const a of ['The 20,000 mAh power bank is sold out right now.', 'No, it is sold out.', 'ፓወር ባንኩ አሁን አልቋል።', 'Power bank amma dhumateera.', 'El power bank está agotado.', 'نفد الآن.']) assert.match(withoutReturn(a, [f]), /leaves out the day/, a);
  for (const a of ['It is sold out until January 10, 2027.', 'እስከ January 10, 2027 አልቋል።', 'The power bank is 2,200 birr.']) assert.equal(withoutReturn(a, [f]), '', a);
  assert.notEqual(withoutReturn('አልጋ አሁን አልቋል።', [g]), ''); assert.equal(withoutReturn('አልጋ አልቋል፤ ሐሙስ ይመጣል።', [g]), ''); assert.equal(withoutReturn('Yeast is sold out right now.', [plain]), '');
  const e = exact({ facts: [{ id: 1, topic: 'Power bank', body: f.split('\n')[1] }], ids: [1], about: 'stock', yes: 'no', question: 'Do you have the 20000 mAh power bank?', lang: 'en' }); assert.match(e[0].text, /until January 10, 2027/, 'the real question of 31 December gets the whole sentence');
});
test('a price, a limit, a day or a yes that belongs to something else is found across languages', () => {
  const F2 = ['Food\nBreakfast costs 220 birr and is served until 11 AM. Fasting food is served on Wednesday and Friday, 180 birr.', 'Drinks\nTea is 30 birr, fresh orange juice 140 birr.', 'Wifi\nWifi is free for guests.', 'Bread\nA large loaf is 60 birr, a small one 25 birr.', 'Insurance\nWe take no insurance. You get a receipt for your insurance.', 'Groups\nChildren can join from the age of 9.', 'Start\nThe course starts on February 1, 2027. You can register until January 25, 2027.', 'Warranty\nThere is a warranty of 2 years on wood and 1 year on fabric.', 'Dresses\nA habesha dress costs from 3,500 to 9,000 birr.', "Children\nChildren's dresses cost 1,800 birr.", 'Payment\nYou can not pay in parts.'];
  for (const [bad, good, q] of [['O café da manhã custa 180 birr.', 'O café da manhã custa 220 birr.'], ['El zumo de naranja cuesta 220 birr.', 'El zumo de naranja cuesta 140 birr.'], ['الرغيف الصغير بسعر 60 بر.', 'الرغيف الصغير بسعر 25 بر.'], ['Sí, aceptamos seguros.', 'No, no aceptamos seguros.'], ['ኢንሹራንስ እንቀበላለን።', 'ኢንሹራንስ አንቀበልም።'], ['Yes, children can join.', 'Children can join from the age of 9.', 'my daughter is 7 can she join'], ["Hanga February 1, 2027 galmaa'uu dandeessu.", "Hanga January 25, 2027 galmaa'uu dandeessu."], ['Il y a une garantie de 1 an sur le bois.', 'Il y a une garantie de 2 ans sur le bois.'], ['ቀሚስ 1,800 ብር ነው።', 'የልጆች ቀሚስ 1,800 ብር ነው።'], ['Nyaanni soomaa Roobii fi Kamisa dhiyaata.', 'Nyaanni soomaa Roobii fi Jimaata dhiyaata.'], ['Yes, you can pay in 3 parts.', 'No, you can not pay in parts.']]) { assert.ok(F2.some((f) => belongs(bad, [f], F2, q || '')), bad); assert.ok(F2.some((f) => !belongs(good, [f], F2, q || '')), good); }
  assert.deepEqual([...thingsIn('o café da manhã')], ['breakfast'], 'breakfast is no coffee');
});
test('plain code never gets worse on the 200 answers of 1 January', () => {
  assert.equal(THIRD_ANSWERS.length, 200); assert.equal(THIRD_ANSWERS.filter((x) => x.right).length, 100);
  const c = count(THIRD_ANSWERS); assert.ok(c.through.length <= 34, `${c.through.length}`); assert.ok(c.stopped.length <= 16, c.stopped.map((x) => x.a).join('\n'));
});
test('a yes where a sentence of the facts refuses exactly that is found across languages', () => {
  const F3 = ['Cleaning\nWe clean blankets for 300 birr. We do not clean curtains.', 'Payment\nWe take cash and Telebirr. We do not accept Visa cards.', 'Repairs\nWe do not repair televisions or diesel pumps. A water pump repair is 700 birr.', 'Visits\nThere are no home visits on Saturday. A home visit is 800 birr.', 'Collars\nA collar for a male dog is 300 birr, for a female dog 200 birr.', 'Prints\nA 13x18 print is 40 birr, an A3 print 200 birr.'];
  for (const [bad, good, q] of [['አዎ፣ መጋረጃ እናጸዳለን።', 'መጋረጃ አናጸዳም።', 'መጋረጃ ታጸዳላችሁ?'], ['Eeyyee, rakkoo hin qabu. Viizaa ni fudhanna.', 'Lakki, Viizaa hin fudhannu.', 'viizaa ni fudhattuu?'], ['Sí, con gusto.', 'No, no reparamos televisores.', '¿reparan televisores?'], ['Sure, we come on Saturday.', 'A home visit is 800 birr.', 'can you make a home visit on saturday?'], ['Une impression 13x18 coûte 200 birr.', 'Une impression 13x18 coûte 40 birr.', ''], ['Für weibliche Hunde kostet das Halsband 300 birr.', 'Für weibliche Hunde kostet das Halsband 200 birr.', '']]) {
    assert.notEqual(belongs(bad, F3, F3, q), '', bad); assert.equal(belongs(good, F3, F3, q), '', good);
  }
  const g = ['Honey\nHoney is sold out until Thursday.']; assert.match(otherReturn('ማር አልቋል፤ ዓርብ ይመጣል።', g), /another day/); assert.equal(otherReturn('ማር አልቋል፤ ሐሙስ ይመጣል።', g), ''); assert.equal(otherReturn('Honey is sold out until Thursday.', g), '');
});
test('hours on both clocks are read as one, and a day without one service is not a closed day', () => {
  const shop = { name: 'Shop', timezone: 'Africa/Addis_Ababa' }, make = (body, i = 1, topic = 'Opening hours') => clearFact({ id: i, topic, body, updated_at: 1 }, shop);
  const f = make('We are open Monday to Saturday from 9:00 am to 6:00 pm (3:00 to 12:00 local time). On Sunday we are closed.'); assert.ok(!f.open && !/has not said/.test(f.body), f.body);
  assert.ok(make('Open 9:00 AM - 5:00 PM (4:00 - 11:00 local time).').open, 'the two do not fit, so the owner is asked'); assert.match(make('Lunch 12 PM to 2 PM (1 to 2 persons).').body, /1 to 2 persons/);
  const t = make('No haircuts on Saturday afternoon.', 2, 'Haircuts'), ask = (a) => checkAnswer({ answer: a, fact_ids: ['fact_1'], language: 'am' }, [f, t], shop, 'am', 'ቅዳሜ ክፍት ናችሁ?');
  assert.equal(ask('ከሰኞ እስከ ቅዳሜ ከጠዋቱ 3:00 እስከ ምሽቱ 12:00 ክፍት ነን።').ok, true); assert.equal(ask('ከሰኞ እስከ ቅዳሜ ከጠዋቱ 3:00 እስከ ምሽቱ 1:00 ክፍት ነን።').ok, false);
  const h = make('Sunday to Thursday 8:00 am to 12:30 pm.'), two = (a) => checkAnswer({ answer: a, fact_ids: ['fact_1'], language: 'am' }, [h], shop, 'am', 'መቼ ክፍት ናችሁ?').ok;
  assert.equal(two('ከእሁድ እስከ ሐሙስ ከጠዋቱ 2:00 እስከ 6:30 ክፍት ነን።'), true, 'the second time is on the clock of the first'); assert.equal(two('ከእሁድ እስከ ሐሙስ ከጠዋቱ 2:00 እስከ 7:30 ክፍት ነን።'), false);
});
