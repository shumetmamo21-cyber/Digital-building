// Exact words: plain code and the shop's own sentences write the answer, and the AI only chooses the facts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearFact } from '../src/clear.js';
import { ABOUT, SAY, exact, nameIn, ofFact, payOf, phoneOf, priceOf, quoteOf, sayPay, sayWeek, weekOf } from '../src/exact.js';
import { checkAnswer } from '../src/guard.js';
import { addFact } from '../src/facts.js';
import { SCHEMAS } from '../src/ai/prompts.js';
import { weekIn } from '../src/hours.js';
import { saveProduct } from '../src/products.js';
import { startApp } from './helpers.js';

const shop = { timezone: 'Africa/Addis_Ababa' }, F = (topic, body, id = 1) => clearFact({ id, topic, body, updated_at: 1 }, shop), LANGS = Object.keys(SAY);
const say = (facts, about, question, lang, more = {}) => exact({ facts, ids: facts.map((f) => f.id), about, question, lang, currency: 'ETB', ...more });

test('the AI chooses from the same kinds that plain code knows', () => { assert.deepEqual(SCHEMAS.choose.properties.about.enum, ABOUT); assert.equal(LANGS.length, 8); });
test('the hours of a week are said in eight languages, and read back as the same week', () => {
  const weeks = ['We are open Monday to Saturday, 8:30 AM to 7 PM. We are closed on Sunday.', 'We are open every day from 7:00 AM to 10:00 PM.', 'Monday to Friday 8:30 AM to 5:30 PM, Saturday 9:00 AM to 1:00 PM. Closed on Sunday.', 'Open Tuesday to Sunday from 9:00 AM to 7:00 PM. Closed on Monday.', 'ከሰኞ እስከ ዓርብ ከጠዋቱ 1:30 እስከ ምሽቱ 3:00፣ ቅዳሜና እሁድ ከጠዋቱ 2:30 እስከ ምሽቱ 4:30 ክፍት ነን።', 'Wiixata hanga Jimaataatti 8:00 AM hanga 6:00 PM banaa dha. Sanbata fi Dilbata cufaa dha.'];
  for (const body of weeks) {
    const f = F('Hours', body), w = weekOf(f); assert.ok(w, body);
    for (const l of LANGS) {
      const s = sayWeek(w, l), r = checkAnswer({ answer: s, fact_ids: ['fact_1'], language: l }, [f], shop, l, 'When are you open?'); assert.ok(r.ok, `${l}: ${s}: ${r.why}`);
      if (['en', 'am', 'om', 'es', 'fr', 'de'].includes(l)) { const b = weekIn(s); assert.equal(b.odd, false, s); assert.deepEqual(b.days.map((d) => (d === undefined ? b.rest : d)), w.days, s); }
      for (let d = 0; d < 7; d++) { const one = sayWeek(w, l, d, 'Are you open then?'); assert.ok(one.startsWith(w.days[d] === null ? SAY[l].no : SAY[l].yes), one); assert.ok(one.includes(SAY[l].days[d]), one); }
    }
  }
  assert.equal(sayWeek(weekOf(F('Hours', weeks[0])), 'en', 6, 'When do you open on Saturday?'), 'We are open on Saturday from 8:30 AM to 7:00 PM.', 'no yes when nobody asked for one');
});
test('hours that are not certain, or not of the shop, are not said by plain code', () => {
  for (const [t, b] of [['Lunch', 'Lunch is from 12 PM to 2 PM.'], ['Hours', 'We are open every day from 8:30 AM to 7:30 PM, on Friday closed from 12:00 PM to 2:00 PM.'], ['Hours', 'Open 8 AM to 5 PM. The doctor comes on Monday.'], ['Hours', 'We are open on weekdays until late.'], ['Kitchen', 'The kitchen is open from 7 AM to 9 PM.'], ['Hours', 'Open every day 9 AM to 6 PM. Closed on January 7, 2027.'], ['Hours', 'Open Monday 9 AM to 6 PM. On Monday we are closed.'], ['ዋና', 'በበዓል ቀን ከ8:00 AM እስከ 12:00 PM ክፍት ነን።']]) assert.equal(weekOf(F(t, b)), null, b);
});
test('ways to pay are said only when the whole fact is understood', () => {
  assert.deepEqual(payOf(F('Paying', 'You can pay with cash or Telebirr. We do not take cards.')), { yes: ['cash', 'telebirr'], no: ['cards'] }); assert.deepEqual(payOf(F('ክፍያ', 'በቴሌብር ወይም በጥሬ ገንዘብ መክፈል ይቻላል። ካርድ አንቀበልም።')), { yes: ['telebirr', 'cash'], no: ['cards'] });
  for (const b of ['In Addis Ababa you can pay cash on delivery.', 'You can pay with telebirr. Half is paid first.', 'You can pay by card only over 500 birr.', 'You can pay with telebirr or gold.', 'We accept cash from known customers.']) assert.equal(payOf(F('Paying', b)), null, b);
  const p = payOf(F('Paying', 'You can pay with cash or Telebirr. We do not take cards.')), f = F('Paying', 'You can pay with cash or Telebirr. We do not take cards.');
  for (const l of LANGS) { const s = sayPay(p, l, 'Can I pay by card?'); assert.ok(s.startsWith(SAY[l].no), s); const r = checkAnswer({ answer: s, fact_ids: ['fact_1'], language: l }, [f], shop, l, 'Can I pay by card?'); assert.ok(r.ok, `${l}: ${s}: ${r.why}`); assert.ok(sayPay(p, l, 'Can I pay with telebirr?').startsWith(SAY[l].yes)); assert.ok(!sayPay(p, l, 'How can I pay?').startsWith(SAY[l].yes)); }
});
test('a phone number is said alone only when nothing is said about what it is for', () => {
  assert.equal(phoneOf(F('Contact', 'Call us on +251 900 000 000 or write to hello@weyra.example.')), '+251 900 000 000'); assert.equal(phoneOf(F('ስልክ', 'ስልካችን 0911 22 33 44 ነው።')), '0911 22 33 44');
  for (const b of ['For emergencies call 0911 22 33 44.', 'Call 0911 22 33 44 or 0922 33 44 55.', 'Call 0911 22 33 44 before 5 PM.', 'Bookings: 0911 22 33 44']) assert.equal(phoneOf(F('Contact', b)), '', b);
});
test('one price of one thing crosses languages only with a name that plain code knows', () => {
  assert.deepEqual(priceOf(F('Pot', 'A jebena is 450 birr.')), { name: 'jebena', price: 450 }); assert.equal(priceOf(F('Pot', 'A jebena is from 450 birr.')), null); assert.equal(priceOf(F('Pot', 'A jebena is 450 birr. A large one is 700 birr.')), null);
  assert.ok(nameIn('butter', 'am')); assert.equal(nameIn('blue thing', 'am'), ''); const l = say([F('Butter', 'Butter is 900 birr.')], 'price', 'ቅቤ ስንት ነው?', 'am'); assert.equal(l[0].text, 'የቅቤ ዋጋ 900 ብር ነው።');
});
test('the owner\'s sentence is never cut at a condition, an exception, a limit or an "other"', () => {
  const cut = (b, q) => ofFact(F('X', b), q).join(' ');
  for (const [b, q] of [['Shortening a dress is free if you bought it here. Otherwise it costs 200 birr.', 'Can you shorten my dress?'], ['Delivery in Addis Ababa is 150 birr. We do not deliver to other towns.', 'How much is delivery in Addis Ababa?'], ['The power bank is 2,200 birr. It is sold out until 10 January 2027.', 'Do you have the power bank?'], ['The bride package costs 6,500 birr. Please pay 2,000 birr first. Only with a booking.', 'How much is the bride package?'], ['Rooms cost 900 birr. Breakfast is free.', 'How much is a room?'], ['The A15 costs 21,900 birr. Both are new.', 'Price of the A15?'], ['ሳውና 200 ብር ነው። ለአባላት ነፃ ነው።', 'ሳውና ስንት ነው?']]) assert.equal(cut(b, q), b);
  assert.equal(cut('Shampoo is 300 birr. Honey is 350 birr.', 'How much is honey?'), 'Honey is 350 birr.'); assert.equal(cut('Shampoo is 300 birr. Honey is 350 birr. It is from Tigray.', 'How much is honey?'), 'Honey is 350 birr. It is from Tigray.');
  assert.equal(cut('Shampoo is 300 birr. A comb is 350 birr.', 'How much is a massage?'), 'Shampoo is 300 birr. A comb is 350 birr.', 'a word that the fact does not know leaves it whole');
});
test('which side of a limit somebody is on is not guessed by quoting', () => { assert.equal(quoteOf(F('Delivery', 'Delivery is 150 birr. Orders over 3,000 birr are delivered free.'), 'I spend 4,000 birr, what is delivery?'), ''); assert.ok(quoteOf(F('Delivery', 'Delivery is 150 birr. Orders over 3,000 birr are delivered free.'), 'How much is delivery?')); });
test('yes and no stand first only where plain code sees them too', () => {
  const first = (b, yes, q) => say([F('X', b)], 'other', q, 'en', { yes })[0].text;
  assert.equal(first('We do not repair shoes.', 'no', 'Do you repair shoes?'), 'No. We do not repair shoes.'); assert.equal(first('We repair shoes.', 'yes', 'Do you repair shoes?'), 'Yes. We repair shoes.');
  for (const [b, yes, q] of [['We repair shoes.', 'no', 'Do you repair shoes?'], ['We do not repair shoes.', 'yes', 'Do you repair shoes?'], ['We repair shoes only on Monday.', 'yes', 'Do you repair shoes?'], ['We deliver in Bole.', 'yes', 'Do you deliver to Adama?'], ['We do not give refunds unless it is broken.', 'no', 'Do you give refunds?']]) assert.equal(first(b, yes, q), b);
});
test('"yes" stands in front only when the AI said it, and only when the question asks for just that', () => {
  const week = F('Hours', 'Monday to Friday 8:30 AM to 7 PM, Saturday 9 AM to 12 PM, Sunday closed'), pay = F('Paying', 'You can pay with cash or telebirr.');
  for (const [q, l] of [['Are you open on Saturday afternoon?', 'en'], ['Are you open all day on Saturday?', 'en'], ['Are you closed on Sunday?', 'en'], ['እሁድ ዝግ ናችሁ?', 'am'], ['ቅዳሜ ከሰዓት በኋላ ክፍት ናችሁ?', 'am'], ['Dilbata cufaadhaa?', 'om'], ['¿Abren el sábado por la tarde?', 'es'], ['Êtes-vous ouverts samedi après-midi ?', 'fr'], ['Haben Sie am Sonntag geschlossen?', 'de'], ['Haben Sie am Samstagnachmittag offen?', 'de'], ['Abrem no sábado à tarde?', 'pt'], ['هل أنتم مغلقون يوم الأحد؟', 'ar']]) for (const yes of ['yes', 'no', '']) { const [a] = say([week], 'open_on_day', q, l, { yes }); assert.ok(a && ![SAY[l].yes, SAY[l].no].some((w) => new RegExp(`^${w}[,፣،.። ]`).test(a.text)), `${q} ${yes}: ${a?.text}`); }
  assert.match(say([week], 'open_on_day', 'Are you open on Saturday?', 'en', { yes: 'yes' })[0].text, /^Yes, /); assert.match(say([week], 'open_on_day', 'Are you open on Saturday?', 'en', { yes: 'no' })[0].text, /^We are open/); assert.match(say([week], 'open_on_day', 'Are you open on Sunday?', 'en', { yes: 'no' })[0].text, /^No, /);
  for (const q of ['Do I have to pay in cash?', 'Do you only accept cash?', 'Can I pay cash with a discount?', 'በጥሬ ገንዘብ ብቻ ነው?']) assert.ok(!/^(?:Yes|አዎ)/.test(say([pay], 'payment', q, /[a-z]/i.test(q) ? 'en' : 'am', { yes: 'yes' })[0].text), q);
  assert.match(say([pay], 'payment', 'Can I pay with cash?', 'en', { yes: 'yes' })[0].text, /^Yes\. /);
  const dress = { kindOf: () => ({ name: 'Wedding dress', about: 'The price is for rent.', unit: '', price: 300000, stock: true }) }; assert.match(say([F('Wedding dress', 'x')], 'price', 'How much is the wedding dress?', 'en', dress)[0].text, /The price is for rent\.$/);
  assert.deepEqual(say([F('Wedding dress', 'x')], 'price', 'የሰርግ ልብስ ስንት ነው?', 'am', dress), [], 'words about it that plain code cannot put into Amharic are never left out in silence'); assert.deepEqual(say([F('Netela', 'x')], 'stock', 'Is the netela sold out?', 'en', { yes: 'yes', kindOf: () => ({ name: 'Netela', about: '', unit: '', price: 100, stock: true }) }), []);
  for (const [b, q, yes] of [['We refuse returns of underwear.', 'Do you take returns of underwear?', 'yes'], ['Delivery in Bole costs 100 birr.', 'Is delivery in Bole free?', 'yes'], ['We deliver in Addis Ababa.', 'Do you deliver outside Addis Ababa?', 'yes']]) assert.equal(say([F('X', b)], 'other', q, 'en', { yes })[0].text, b); assert.equal(say([F('ቀጠሮ', 'ቀጠሮ አያስፈልግም።')], 'booking', 'ቀጠሮ ያስፈልጋል?', 'am', { yes: 'yes' })[0].text, 'ቀጠሮ አያስፈልግም።');
});
test('a sentence that belongs to all the others is never cut off', () => {
  for (const [b, q] of [['A cake is 500 birr. Tax of 15% comes on top.', 'How much is a cake?'], ['A cake is 500 birr. On Fridays everything costs double.', 'How much is a cake?'], ['A single room is 1,200 birr. VAT and service charge are added to the bill.', 'How much is a single room?'], ['You can return shoes. The receipt has to come with them, and the box.', 'Can I return shoes?'], ['ወደ ቦሌ ማድረስ 100 ብር ነው። ቅዳሜ አናደርስም።', 'ወደ ቦሌ ማድረስ ስንት ነው?'], ['ልብስ በ7 ቀን መመለስ ይቻላል። ያለ ደረሰኝ አናስተናግድም።', 'ልብስ መመለስ ይቻላል?']]) assert.equal(ofFact(F('X', b), q).join(' '), b);
});
test('a number for messages is not given as a number to call', () => { for (const b of ['WhatsApp 0911 22 33 44', 'Write to us on WhatsApp: 0911 22 33 44', 'Telegram 0911 22 33 44']) assert.equal(phoneOf(F('Contact', b)), '', b); assert.equal(phoneOf(F('Contact', 'Call or WhatsApp us on 0911 22 33 44')), '0911 22 33 44'); });
// A shop with an AI that only chooses.
async function chooser(t, reply, { check = async () => ({ data: { supported: true, reason: '' }, cost: 1 }), facts = [['Power bank', 'The power bank is 2,200 birr. It is sold out until 10 January 2027.']], env } = {}) {
  const seen = [], ai = { name: 'fake', answer: async (i) => { seen.push(i); return { data: { missing: '', language: 'en', answer: '', yes: '', about: 'other', kind: 'answer', fact_ids: [`fact_${i.facts[0].id}`], ...(typeof reply === 'function' ? reply(i, seen.length) : reply) }, cost: 1 }; }, check }, s = await startApp({ ai, env }); t.after(s.stop);
  const o = await s.owner(), one = o.shop(); s.config.ai.waitMs = 5; s.db.run('DELETE FROM facts WHERE shop_id=?', one.id); for (const [a, b] of facts) addFact(s.db, one, a, b, s.clock.t);
  const ask = async (question) => { s.clock.t += 61000; return (await s.widget(one, 'ask', { question })).data; };
  return { s, o, c: { ask }, seen, shop: () => o.shop(), last: () => s.db.get("SELECT * FROM messages WHERE role='bot' ORDER BY id DESC") };
}
test('the customer reads the whole sentence of the shop, and the app keeps who wrote it', async (t) => {
  const x = await chooser(t, {}); const r = await x.c.ask('Do you have the power bank?'); assert.match(JSON.stringify(r), /sold out until 10 January 2027/); assert.equal(x.last().way, 'quote'); assert.equal(x.seen.length, 1);
});
test('words of the AI are used only when plain code and the shop have none, and it is asked for them once', async (t) => {
  const x = await chooser(t, (i) => ({ language: 'am', answer: i.own ? 'ፓወር ባንኩ 2,200 ብር ነው። እስከ January 10, 2027 አልቋል።' : '' })); await x.c.ask('ፓወር ባንክ አለ?'); assert.equal(x.seen.length, 2); assert.equal(x.seen[1].own, true); assert.equal(x.last().way, 'ai'); assert.match(x.last().body, /2,200/);
});
test('a sentence that a look stopped is not tried again word for word', async (t) => {
  let n = 0; const texts = []; const x = await chooser(t, (i) => ({ answer: i.own ? 'It costs 2,200 birr, and it is sold out until 10 January 2027.' : '' }), { check: async (i) => { texts.push(i.answer); return { data: { supported: ++n > 1, reason: 'not sure' }, cost: 1 }; } }); await x.c.ask('Do you have the power bank?'); assert.equal(texts.length, 2); assert.notEqual(texts[0], texts[1]);
});
test('with exact words off, the AI writes as before', async (t) => { const x = await chooser(t, { answer: 'It is sold out until 10 January 2027.' }, { env: { AI_EXACT_WORDS: 'false' } }); await x.c.ask('Do you have the power bank?'); assert.equal(x.last().body, 'It is sold out until 10 January 2027.'); assert.equal(x.last().way, 'ai'); });
test('products are said from their own list, in every language', async (t) => {
  const x = await chooser(t, {}); const id = saveProduct(x.s.db, x.shop(), 0, { name: 'Honey cake', about: '', unit: 'kilo', kinds: [{ id: 0, name: '', price: 45000, stock: true }] }, 1); assert.ok(id); const row = x.s.db.get('SELECT * FROM facts WHERE kind_id IS NOT NULL'), f = clearFact(row, x.shop());
  for (const l of LANGS) for (const stock of [true, false]) for (const about of ['price', 'stock']) {
    const fact = clearFact({ ...row, body: stock ? row.body : 'It is sold out right now. The price is 450 birr per kilo.' }, x.shop()), [a] = exact({ facts: [fact], ids: [f.id], about, yes: 'yes', question: 'Honey cake?', lang: l, currency: 'ETB', kindOf: () => ({ name: 'Honey cake', about: '', unit: 'kilo', price: 45000, stock }) }); assert.ok(a?.text.includes('Honey cake'), l);
    const r = checkAnswer({ answer: a.text, fact_ids: [`fact_${f.id}`], language: l }, [fact], x.shop(), l, 'Honey cake?'); assert.ok(r.ok, `${l} ${about} ${stock}: ${a.text}: ${r.why}`);
  }
});
