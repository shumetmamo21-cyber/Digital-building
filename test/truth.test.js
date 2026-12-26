// The page of a shop and its facts say the same thing, or the owner is asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shop } from './shop.js';
import { addFact, lookAt } from '../src/facts.js';
import { weekIn } from '../src/hours.js';
import { EMPTY } from '../src/shop-page.js';
import { sayWeek, truth } from '../src/truth.js';
import { clearFact } from '../src/clear.js';
import { withLang } from '../src/i18n.js';

const WEEK = [null, ...Array(5).fill(['08:30', '18:00']), ['09:00', '13:00']], ALL = (a, b) => Array(7).fill([a, b]), at = (s) => Date.parse(`${s}:00+03:00`);
const FORM = { line: '', phone: '', place: '', shown: ['products', 'hours', 'place', 'phone'], from1: '08:30', to1: '18:00', from2: '08:30', to2: '18:00', from3: '08:30', to3: '18:00', from4: '08:30', to4: '18:00', from5: '08:30', to5: '18:00', from6: '09:00', to6: '13:00', do: 'save' };
const setup = async (t, facts = []) => {
  const x = await shop(t), { s, o } = x, now = () => s.app.now(); s.clock.t = at('2026-12-21T10:00'); x.db.run('DELETE FROM facts WHERE shop_id=?', o.shop().id); for (const [a, b] of facts) await o.post(o.at('/facts'), { topic: a, body: b });
  const items = () => truth(x.db, o.shop(), s.app.pages.get(o.shop().id), now()).items, item = (what) => items().find((i) => i.what === what);
  const press = async (what, use, key = item(what)?.key) => (await o.post(o.at('/page/truth'), { what, use, key, from: 'page' })).headers.get('location');
  return { ...x, items, item, press, send: (v = {}) => o.post(o.at('/page'), { ...FORM, ...v }), on: () => o.post(o.at('/page/turn'), { on: 'yes' }), view: async () => (await s.browser().get(`/c/${o.shop().key}`)).html, facts: () => x.db.all('SELECT topic, body FROM facts WHERE shop_id=? ORDER BY id', o.shop().id).map((f) => f.body) };
};
const states = (facts, p, zone = 'Africa/Addis_Ababa') => { const db = { all: () => facts.map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: 1, clear: null })) }; return Object.fromEntries(truth(db, { id: Math.random(), timezone: zone }, { ...EMPTY, agreed: '{}', ...p }, at('2026-12-21T10:00')).items.map((i) => [i.what, i.state])); };

test('the week that facts tell is read in English, Amharic and Afaan Oromo', () => {
  const read = (topic, body) => { const c = clearFact({ id: Math.random(), topic, body }, { timezone: 'Africa/Addis_Ababa' }), w = weekIn(`${c.topic}. ${c.body}`); return [w.days.map((d) => (d === undefined ? '?' : d ? `${d[0] / 60}-${d[1] / 60}` : 'x')).join(' '), w.pause ? w.pause.map((m) => m / 60).join('-') : '']; };
  for (const [b, week, pause = ''] of [
    ['Monday to Friday 8:30 AM to 5:30 PM, Saturday 9 AM to 1 PM, closed on Sunday', 'x 8.5-17.5 8.5-17.5 8.5-17.5 8.5-17.5 8.5-17.5 9-13'], ['Every day 8 AM to 12 PM and 2 PM to 6 PM', Array(7).fill('8-18').join(' '), '12-14'], ['Monday to Saturday 8 AM to 6 PM with a lunch break from 12 PM to 1 PM.', '? 8-18 8-18 8-18 8-18 8-18 8-18', '12-13'],
    ['ከሰኞ እስከ ቅዳሜ ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን። እሁድ ዝግ ነው።', 'x 8.5-19 8.5-19 8.5-19 8.5-19 8.5-19 8.5-19'], ['Wiixata hanga Sanbata Xiqqaa ganama 2:30 hanga galgala 12:30 banaa dha. Dilbata cufaa dha.', 'x 8.5-18.5 8.5-18.5 8.5-18.5 8.5-18.5 8.5-18.5 8.5-18.5'],
    ['Open 24 hours, every day', Array(7).fill('0-0').join(' ')], ['Every day 8 AM to 8 PM. On Sunday we close at 1 PM.', '8-13 8-20 8-20 8-20 8-20 8-20 8-20'], ['We open at 9 AM and close at 6 PM, Monday to Saturday.', '? 9-18 9-18 9-18 9-18 9-18 9-18'], ['Friday and Saturday 6 PM to 2 AM', '? ? ? ? ? 18-2 18-2'],
  ]) assert.deepEqual(read('Opening hours', b), [week, pause], b);
  // What the app writes itself says the same again when it is read.
  for (const p of [{ hours: WEEK }, { hours: ALL('08:00', '00:00') }, { hours: ALL('00:00', '00:00') }, { hours: WEEK, break_from: '12:30', break_to: '14:00' }, { hours: [['10:00', '02:00'], null, null, ['10:00', '22:00'], null, null, null] }]) for (const l of ['en', 'am', 'om']) assert.deepEqual(states([['Opening hours', withLang(l, () => sayWeek({ ...EMPTY, ...p }))]], p), {}, withLang(l, () => sayWeek({ ...EMPTY, ...p })));
});
test('the same in other words is the same, and what differs or is not sure is asked', () => {
  const H = { hours: WEEK }, same = [
    [[['Opening hours', 'Monday to Friday 8:30 AM to 6 PM, Saturday 9 AM to 1 PM.']], H], [[['Returns', 'Within 7 days.']], H], [[['Delivery', 'We deliver every day from 9 AM to 5 PM.']], H], [[['Phone', 'Call 0911 23 45 67.']], { phone: '+251911234567' }], [[['Ways to pay', 'Telebirr to 0911 23 45 67.']], { phone: '0922334455' }],
    [[['Where we are', 'Bole Road, 2nd floor of the Selam Building.']], { place: 'Selam Building, second floor, Bole' }], [[['Opening hours', 'Every day 7 AM to 7 PM']], { ...H, shown: ['products'] }],
  ];
  for (const [f, p] of same) assert.deepEqual(states(f, p), {}, JSON.stringify(f));
  for (const [f, p, want] of [
    [[['Opening hours', 'Monday to Saturday 8:30 AM to 7 PM']], H, { hours: 'differ' }], [[['Opening hours', 'Monday to Friday 8:30 AM to 6 PM']], H, { hours: 'differ' }], [[['Hours', '8:30 AM to 6 PM']], { hours: [null, ...Array(6).fill(['08:30', '18:00'])] }, { hours: 'unsure' }], [[['Opening hours', 'Monday to Friday 8:30 AM to 6 PM, Saturday 9 AM to 1 PM.']], { ...H, break_from: '12:00', break_to: '13:00' }, { hours: 'differ' }],
    [[['የሥራ ሰዓት', 'በየቀኑ ከጠዋቱ 2:00 እስከ ምሽቱ 2:00']], H, { hours: 'differ' }], [[['Phone', 'Call 0911 23 45 67.']], { phone: '0922334455' }, { phone: 'differ' }], [[['Where we are', 'Piassa, near the Taitu Hotel.']], { place: 'Bole, near Edna Mall' }, { place: 'differ' }], [[['Where we are', 'Bole Road, 2nd floor of the Selam Building.']], { place: 'Bole Road, 3rd floor of the Selam Building' }, { place: 'differ' }],
    [[['አድራሻ', 'ቦሌ፣ ሰላም ሕንፃ 2ኛ ፎቅ']], { place: 'Bole, Selam Building, 2nd floor' }, { place: 'unsure' }], [[['Opening hours', 'Monday to Friday 8:30 AM to 6 PM, Saturday 9 AM to 1 PM.']], { ...H, closed_from: '2026-12-25' }, { away: 'differ' }], [[['Opening hours', 'Monday to Friday 8:30 AM to 6 PM, Saturday 9 AM to 1 PM.'], ['Christmas', 'Closed on December 25, 2026.']], { ...H, closed_from: '2026-12-25' }, {}],
  ]) assert.deepEqual(states(f, p), want, JSON.stringify(f));
});
test('until the owner has chosen, the page leaves the line out, and one press sets both right', async (t) => {
  const x = await setup(t, [['Opening hours', 'Monday to Saturday, 8:30 AM to 7 PM. Closed on Sunday. On holidays, call first.'], ['Phone', 'Call us on 0911 23 45 67 or write on Telegram.'], ['Where we are', 'Piassa, near the Taitu Hotel.']]), { o } = x;
  await x.send({ phone: '0922 33 44 55', place: 'Bole, near Edna Mall' }); await x.on(); let h = await x.view();
  assert.doesNotMatch(h, /Open now|Opening hours|tel:|Edna Mall/); assert.match((await o.get(o.at('/page/preview'))).html, /Something is left out here/); assert.match((await o.get(o.at(''))).html, /Your page and your facts say different things/);
  for (const at of ['/page', '/facts']) { h = (await o.get(o.at(at))).html; assert.match(h, /Your page and your facts give different hours/); assert.match(h, /different phone numbers/); assert.match(h, /different places/); }
  // The fact goes by the page. What else stands in the fact stays.
  assert.match(await x.press('hours', 'fact'), /ok=agreed$/); assert.equal(x.facts()[0], 'Monday to Friday: 8:30 AM to 6:00 PM. Saturday: 9:00 AM to 1:00 PM. Closed on Sunday. On holidays, call first.'); assert.match(await x.view(), /Open now/);
  // The page goes by the fact.
  await x.press('phone', 'page'); assert.equal(x.db.get('SELECT phone p FROM pages').p.replace(/\D/g, '').slice(-9), '911234567'); assert.match(await x.view(), /tel:/); assert.equal(x.facts()[1], 'Call us on 0911 23 45 67 or write on Telegram.');
  // Both may stay as they are, until one of them is changed.
  const key = x.item('place').key; await x.press('place', 'both'); assert.match(await x.view(), /Edna Mall/); assert.deepEqual(x.items(), []); assert.match(await x.press('place', 'fact', key), /ok=agreednot$/); assert.equal(x.facts()[2], 'Piassa, near the Taitu Hotel.');
  const f = x.db.get("SELECT * FROM facts WHERE topic='Where we are'"); await o.post(o.at(`/facts/${f.id}`), { topic: f.topic, body: 'Megenagna, near the bridge.' }); assert.equal(x.item('place').state, 'differ'); assert.doesNotMatch(await x.view(), /Edna Mall/);
  // The hours on the page are changed: it is asked again.
  await x.send({ to1: '20:00', phone: '0911 23 45 67', place: 'Megenagna, near the bridge' }); assert.deepEqual(x.items().map((i) => [i.what, i.state]), [['hours', 'differ']]);
  // Nobody else can press it.
  const other = await x.s.owner('other@example.com', { shop: 'Other', website: 'other.example' }); assert.equal((await other.post(o.at('/page/truth'), { what: 'hours', use: 'page', key: x.item('hours').key })).status, 404);
});
test('a holiday on the page is told to the chat with one press', async (t) => {
  const x = await setup(t, [['Returns', 'Within 7 days.']]); await x.send({ closed_from: '2026-12-25', closed_to: '2026-12-27' }); await x.on(); assert.match(await x.view(), /Closed from/); assert.match((await x.o.get(x.o.at('/page'))).html, /doesn&#39;t know yet that you are closed|doesn't know yet that you are closed/);
  await x.press('away', 'fact'); assert.equal(x.facts().at(-1), 'We are closed from December 25, 2026 to December 27, 2026.'); assert.deepEqual(x.items(), []);
  x.s.clock.t = at('2026-12-29T10:00'); assert.deepEqual(x.items(), []); assert.equal(lookAt(x.db, x.o.shop(), x.s.app.now()).old[0].why, 'date');
});
test('two facts on one matter in other words are shown to the owner, and two different matters are not', async (t) => {
  const x = await shop(t), { o, db } = x, now = x.s.app.now(), pairs = (...facts) => { db.run('DELETE FROM facts WHERE shop_id=?', o.shop().id); for (const [a, b] of facts) addFact(db, o.shop(), a, b, now); return lookAt(db, o.shop(), now).pairs.map((p) => p.how); };
  for (const f of [[['Delivery', 'We deliver in the city for 150 birr.'], ['Bringing things', 'A motorbike brings it to your door for 200 birr.']], [['ማድረስ', 'በ150 ብር እናደርሳለን።'], ['Delivery', 'It costs 200 birr.']], [['Returns', 'You can return within 7 days.'], ['Exchange', 'You can swap things within 14 days.']], [['Opening hours', 'Every day 8 AM to 8 PM'], ['When we work', 'We are open Monday to Saturday 9 AM to 6 PM']]]) assert.deepEqual(pairs(...f), ['maybe'], JSON.stringify(f));
  for (const f of [[['Delivery', 'We deliver in the city for 150 birr.'], ['Other cities', 'We deliver outside the city for 400 birr.']], [['Delivery in Bole', '100 birr'], ['Delivery in Piassa', '150 birr']], [['Delivery', 'It costs 150 birr.'], ['Fast courier', 'We bring it on the same day for 300 birr.']], [['Delivery', 'It costs 150 birr.'], ['Bringing things', 'We bring it to your door for 150 birr.']], [['Opening hours', 'Monday to Friday 8 AM to 6 PM'], ['Saturday', 'We are open Saturday 9 AM to 1 PM']], [['Returns', 'Within 7 days.'], ['Delivery', 'It takes 2 days.']]]) assert.deepEqual(pairs(...f), [], JSON.stringify(f));
});
