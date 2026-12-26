// Bookings: only what is free can be picked, nobody gets a place twice, and the reminder of the day before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDEM, bot as withBot, keys, shop as withShop } from './shop.js';
import { openOrders } from './page.js';
import { START } from './helpers.js';
import { STRINGS } from '../src/lang.js';
import { BOOK } from '../src/book-words.js';
import { plusDays } from '../src/bookings.js';

// START is Monday 21 December 2026, 12:00 in Addis Ababa.
const DAY = 86400000, HOUR = 3600000, TUE = '2026-12-22', WEEK = Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((d) => [[`from${d}`, '09:00'], [`to${d}`, '12:00']]));
const setup = (x, more = {}) => x.o.post(x.o.at('/bookings/setup'), { ...WEEK, minutes: '60', places: '1', ...more });
const last = (x) => x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1'), n = (x) => x.db.get('SELECT count(*) n FROM orders').n;
// Each customer of these tests has a phone and a network of their own.
const ENV = { app: { env: { TRUST_PROXY_HOPS: '1' } } }, shop = (t) => withShop(t, ENV), bot = (t) => withBot(t, ENV);
let phone = 0; const ask = (x, v = {}, more = {}) => x.order({ kind: 'visit', currency: undefined, day: TUE, time: '09:00', lines: [], phone: `09110${String(++phone).padStart(5, '0')}`, place: '', ...v }, { ip: `10.${phone >> 8}.${phone & 255}.7`, ...more });
const free = async (x, q = 'mode=visit') => (await x.s.widget(x.o.shop(), `free?${q}`)).data.days;
const said = (x, o) => x.db.all("SELECT body FROM messages WHERE chat_id=? AND role='order' ORDER BY id", o.chat_id).map((m) => m.body);
const salon = async (t, more) => { const x = await shop(t); await x.add({ name: 'Haircut', kprice: '300' }); await x.add({ name: 'Braids', kprice: '900' }); const r = await setup(x, more?.(x)); assert.equal(r.status, 303, r.html.match(/role="alert"[^]*?<\/div>/)?.[0]); return x; };

test('customers see only free times: hours, breaks, length, days off, and what is past', async (t) => {
  const x = await salon(t, (y) => ({ [`m${y.kind('Braids').id}`]: '120', break_from: '10:00', break_to: '10:30' })); assert.match(x.o.shop().asks, /visit/, 'customers can ask for a time from now on');
  let days = await free(x); assert.equal(days[0].day, TUE, 'today is over: the shop closed at 12:00'); assert.equal(days.length, 52, 'sixty days ahead, without Sundays'); assert.ok(!days.some((d) => new Date(d.day).getUTCDay() === 0), 'never on a Sunday');
  assert.deepEqual(days[0].times.map((y) => y[0]), ['09:00', '10:30', '11:00']); assert.match(days[0].times[0][1], /9:00 AM/); assert.deepEqual(await free(x, `mode=visit&kind=${x.kind('Braids').id}`), [], 'two hours fit nowhere beside the break');
  await setup(x, { [`m${x.kind('Braids').id}`]: '120', off_from: [TUE, '2026-12-24'], off_to: ['', '2026-12-26'] }); days = await free(x); assert.deepEqual(days.slice(0, 2).map((d) => d.day), ['2026-12-23', '2026-12-28']); assert.deepEqual((await free(x, `mode=visit&kind=${x.kind('Braids').id}`))[0].times.map((y) => y[0]), ['09:00', '09:30', '10:00']);
  // The server refuses what is not free, whatever a page sends.
  for (const v of [{ day: TUE }, { day: '2026-12-27' }, { day: '2026-12-23', time: '08:00' }, { day: '2026-12-23', time: '11:30' }, { day: '2026-12-23', time: '09:10' }, { day: '2026-12-23', time: '11:00', lines: [{ kind: x.kind('Braids').id, count: 1 }] }]) { const r = await ask(x, v); assert.equal(r.status, 409, JSON.stringify(v)); assert.equal(r.data.what, 'taken'); assert.match(r.data.error, /Somebody else just took that/); } assert.equal(n(x), 0);
  assert.equal((await ask(x, { day: '2026-12-23', time: '10:00', lines: [{ kind: x.kind('Braids').id, count: 1 }] })).status, 200); assert.equal(last(x).minutes, 120); assert.deepEqual((await free(x))[0].times.map((y) => y[0]), ['09:00']);
  // Today, only what is still to come. A shop that is open until midnight closes at the end of the day.
  await setup(x, { from1: '11:00', to1: '00:00' }); days = await free(x); assert.equal(days[0].day, '2026-12-21'); assert.equal(days[0].times[0][0], '12:30'); assert.equal(days[0].times.at(-1)[0], '23:00');
});

test('two people never get the same last place, also when both press at once', async (t) => {
  const x = await salon(t); const r = await Promise.all(Array.from({ length: 12 }, () => ask(x))); assert.equal(r.filter((y) => y.status === 200).length, 1); assert.equal(r.filter((y) => y.data.what === 'taken').length, 11); assert.equal(n(x), 1); assert.equal(last(x).status, 'new', 'it waits for the shop, and holds the place meanwhile');
  assert.ok(!(await free(x))[0].times.some((y) => y[0] === '09:00' || y[0] === '09:30'));
  // Three chairs: three at a time, also when they overlap only by half an hour.
  await setup(x, { places: '3' }); const more = await Promise.all(Array.from({ length: 9 }, () => ask(x, { time: '09:30' }))); assert.equal(more.filter((y) => y.status === 200).length, 2); assert.equal((await ask(x, { time: '10:00' })).status, 200); assert.equal((await ask(x, { time: '10:00' })).status, 409); assert.equal((await ask(x, { time: '09:00' })).status, 409, 'from 9:30 on, all three are taken');
  // What the shop can't do is free again. What it opens again has to fit.
  const first = x.db.get('SELECT * FROM orders ORDER BY id LIMIT 1'); await x.o.post(x.o.at(`/requests/${first.id}`), { from: 'new', to: 'cancelled' }); assert.equal((await ask(x, { time: '09:00' })).status, 200);
  const again = await x.o.post(x.o.at(`/requests/${first.id}`), { from: 'cancelled', to: 'confirmed' }); assert.match(again.headers.get('location'), /bookfull/); assert.equal(x.db.get('SELECT status FROM orders WHERE id=?', first.id).status, 'cancelled'); assert.match((await x.o.get(again.headers.get('location'))).html, /Somebody else has this time or room by now/);
  await setup(x, { places: '4' }); await x.o.post(x.o.at(`/requests/${first.id}`), { from: 'cancelled', to: 'confirmed' }); assert.equal(x.db.get('SELECT status FROM orders WHERE id=?', first.id).status, 'confirmed');
});

test('what is done and opened again, a stay that began, and an undone delete never sell a place twice', async (t) => {
  const x = await salon(t), move = (o, from, to) => x.o.post(x.o.at(`/requests/${o.id}`), { from, to }), state = (o) => x.db.get('SELECT status FROM orders WHERE id=?', o.id).status; await ask(x); const a = last(x); await move(a, 'new', 'confirmed'); await move(a, 'confirmed', 'done'); assert.equal((await ask(x)).status, 200, 'who is done has left the chair'); await move(a, 'done', 'confirmed'); assert.equal(state(a), 'done');
  // Cancelled by mistake at five past, and opened again: nobody has it, so it works, though the time began.
  await ask(x, { time: '11:00' }); const b = last(x); await move(b, 'new', 'confirmed'); x.s.clock.t = Date.parse('2026-12-22T08:05:00Z'); await move(b, 'confirmed', 'cancelled'); await move(b, 'cancelled', 'confirmed'); assert.equal(state(b), 'confirmed');
  await x.add({ name: 'Single room', kprice: '800' }); const k = x.kind('Single room').id; await setup(x, { [`q${k}`]: '1' }); const stay = (v) => ask(x, { kind: 'stay', time: undefined, nights: 6, day: '2026-12-22', lines: [{ kind: k, count: 1 }], ...v });
  assert.equal((await stay()).status, 200); const c = last(x); await move(c, 'new', 'confirmed'); await move(c, 'confirmed', 'done'); assert.equal((await stay({ day: '2026-12-24', nights: 1 })).status, 409, 'a guest who is marked as done still sleeps there'); await move(c, 'done', 'confirmed'); assert.equal(state(c), 'confirmed');
  x.s.clock.t = Date.parse('2026-12-24T08:00:00Z'); await move(c, 'confirmed', 'cancelled'); assert.equal((await stay({ day: '2026-12-25', nights: 2 })).status, 200); await move(c, 'cancelled', 'confirmed'); assert.equal(state(c), 'cancelled', 'the rest of the stay is somebody else’s now');
  const pid = x.kind('Single room').product_id, gone = await x.o.post(x.o.at(`/products/${pid}/delete`)); const undo = new URL(gone.headers.get('location'), x.s.base).searchParams.get('undo'); assert.deepEqual((await x.s.widget(x.o.shop(), 'menu?lang=en')).data.modes, ['visit'], 'without a room, no stay is offered'); await x.o.post('/app/undo', { key: undo, at: x.o.at('/products') }); assert.equal(x.db.get('SELECT rooms FROM services WHERE kind_id=?', k)?.rooms, 1); assert.equal((await stay({ day: '2026-12-26', nights: 1 })).status, 409);
});

test('no way to spam or to block: reminders to one address, a whole calendar from one computer, and a slow look', async (t) => {
  const x = await salon(t, () => ({ auto: 'yes', places: '20' })); for (let i = 0; i < 30; i++) await ask(x, { day: '2026-12-23', time: '09:30', email: 'victim@example.com' }, { ip: '10.9.9.9' }); assert.equal(n(x), 12, 'one computer gets twelve'); for (let i = 0; i < 6; i++) assert.equal((await ask(x, { day: '2026-12-23', email: 'Victim@example.com' })).status, 200);
  x.s.clock.t = Date.parse('2026-12-22T07:00:00Z'); await x.s.mails(); x.s.world.calls.length = 0; x.s.app.bookings.remind(); assert.equal((await x.s.mails()).filter((m) => /victim/i.test(m.to[0])).length, 2);
  // Six hundred bookings without any contact stand in front of the one that wants a reminder.
  x.db.tx(() => { for (let i = 0; i < 600; i++) x.db.run("INSERT INTO orders(shop_id,number,idem,kind,name,phone,day,time,minutes,status,created_at,changed_at) VALUES(2,?,?,'visit','a','1','2026-12-24','09:00',60,'confirmed',1,1)", 5000 + i, `z${i}`); for (let i = 0; i < 4000; i++) { const id = Number(x.db.run("INSERT INTO orders(shop_id,number,idem,kind,name,phone,day,nights,status,created_at,changed_at) VALUES(2,?,?,'stay','a','1',?,3,'done',1,1)", 9000 + i, `y${i}`, plusDays('2026-12-01', -(i % 900))).lastInsertRowid); x.db.run('INSERT INTO order_lines(order_id,kind_id,name,count) VALUES(?,?,?,1)', id, x.kind('Haircut').id, 'r'); } });
  await setup(x, { places: '99', [`q${x.kind('Haircut').id}`]: '3', auto: 'yes' }); assert.equal((await ask(x, { day: '2026-12-24', time: '11:00', email: 'late@example.com' })).status, 200); x.s.clock.t += DAY; x.s.app.bookings.remind(); assert.ok((await x.s.mails()).some((m) => m.to[0] === 'late@example.com'));
  const at = performance.now(); for (let i = 0; i < 20; i++) x.s.app.bookings.free(x.o.shop(), 'stay', x.kind('Haircut').id); const each = (performance.now() - at) / 20; assert.ok(each < 60, `${each} ms for one look`);
});

test('the owner can stop it, sees what does not fit, and writes down what is sold out', async (t) => {
  const x = await salon(t, (y) => ({ [`m${y.kind('Braids').id}`]: '240' })), page = async (p = '/bookings/setup') => (await x.o.get(x.o.at(p))).html; assert.match(await page(), /nobody can pick a time for it: Braids|longer than you are open[^]*Braids/); await ask(x); await setup(x, { off_from: [TUE], off_to: [''] }); assert.match(await page('/bookings'), /on your days off[^]*Request 101/);
  await setup(x, { [`m${x.kind('Braids').id}`]: '120' }); await x.o.post(x.o.at(`/products/stock/${x.kind('Braids').id}`), { stock: 'no' }); const r = await x.o.post(x.o.at('/bookings/add'), { kind: 'visit', name: 'Abebe', day: '2026-12-23', time: '09:00', service: String(x.kind('Braids').id) }); assert.match(r.headers.get('location'), /booked/); assert.equal(last(x).minutes, 120); assert.match(await page('/bookings?day=2026-12-23'), /Abebe, Braids/);
  const none = Object.fromEntries(Object.keys(WEEK).map((k) => [k, ''])); assert.match((await setup(x, none)).headers.get('location'), /bookoff/); assert.doesNotMatch(x.o.shop().asks, /visit/); assert.equal((await ask(x, { day: '2026-12-27', time: '03:00' })).status, 403);
  // A stay from before the rooms were written down has none, and the owner hears of it.
  await x.on('stay'); await ask(x, { kind: 'stay', time: undefined, nights: 2 }); await setup(x, { ...none, [`q${x.kind('Haircut').id}`]: '1' }); assert.match(await page('/bookings'), /before you wrote down your rooms/); assert.equal(x.o.shop().asks, 'stay');
  // Right after another booking is a time too: 45 minutes leave no hole.
  await setup(x, { minutes: '45' }); await ask(x, { day: '2026-12-24' }); assert.deepEqual((await free(x)).find((d) => d.day === '2026-12-24').times.map((y) => y[0]), ['09:45', '10:00', '10:30', '11:00']); for (const day of ['9999-12-31', '0000-01-01', '2026-13-45']) assert.match(await page(`/bookings?day=${day}&view=week`), /21 Dec/); assert.equal((await ask(x, { day: '2026-12-25', lines: { slice: 1 } })).status, 200);
});

test('the same request sent twice is one booking', async (t) => {
  const x = await salon(t), idem = IDEM(), a = await ask(x, { idem }); assert.equal(a.status, 200); const b = await ask(x, { idem, chat: a.data.chat, phone: '0911000001' }); assert.equal(b.status, 200); assert.equal(n(x), 1);
});

test('rooms: each kind has so many, night by night', async (t) => {
  const x = await shop(t); await x.add({ name: 'Single room', kprice: '800' }); await x.add({ name: 'Double room', kprice: '1200' }); const one = x.kind('Single room').id, two = x.kind('Double room').id; assert.equal((await setup(x, { ...Object.fromEntries(Object.keys(WEEK).map((k) => [k, ''])), [`q${one}`]: '1', [`q${two}`]: '2' })).status, 303); assert.equal(x.o.shop().asks, 'stay');
  const stay = (v) => ask(x, { kind: 'stay', time: undefined, nights: 2, day: '2026-12-24', lines: [{ kind: one, count: 1 }], ...v });
  assert.equal((await stay({ lines: [] })).data.what, 'badRoom'); const r = await Promise.all(Array.from({ length: 5 }, () => stay({}))); assert.equal(r.filter((y) => y.status === 200).length, 1);
  // Somebody can come on the day the other one leaves, and leave on the day the other one comes.
  assert.equal((await stay({ day: '2026-12-26', nights: 3 })).status, 200); assert.equal((await stay({ day: '2026-12-22', nights: 2 })).status, 200); assert.equal((await stay({ day: '2026-12-21', nights: 2 })).status, 409); assert.equal((await stay({ day: '2026-12-28', nights: 1 })).status, 409);
  const days = await free(x, `mode=stay&kind=${one}`); assert.deepEqual(days.slice(0, 3).map((d) => [d.day, d.most]), [['2026-12-21', 1], ['2026-12-29', 60], ['2026-12-30', 60]]);
  assert.equal((await stay({ lines: [{ kind: two, count: 1 }] })).status, 200); assert.equal((await stay({ lines: [{ kind: two, count: 1 }], day: '2026-12-25' })).status, 200); assert.equal((await stay({ lines: [{ kind: two, count: 1 }], day: '2026-12-25', nights: 1 })).status, 409, 'both double rooms are taken that night');
  assert.equal((await free(x, 'mode=stay&kind=999')).length, 0); assert.equal((await free(x, 'mode=stay')).length, 0);
});

test('a shop that wrote nothing down works as before', async (t) => {
  const x = await shop(t); await x.on('visit', 'stay'); assert.equal((await ask(x, { time: '03:15' })).status, 200); assert.equal(last(x).minutes, null); assert.equal((await ask(x, { kind: 'stay', time: undefined, nights: 3 })).status, 200); assert.deepEqual(await free(x), []); assert.deepEqual((await x.s.widget(x.o.shop(), 'menu?lang=en')).data.book, { visit: false, stay: null });
});

test('confirm by itself: at once, one message for the customer, and the owner hears of it', async (t) => {
  const x = await salon(t, () => ({ auto: 'yes' })); await x.s.mails(); x.s.world.calls.length = 0; const r = await ask(x); assert.equal(r.status, 200); const o = last(x); assert.equal(o.status, 'confirmed'); assert.equal(said(x, o).length, 1); assert.match(said(x, o)[0], /has confirmed your request/); assert.equal(r.data.requests[0].status, 'confirmed');
  x.s.app.orders.mail(); const m = (await x.s.mails()).at(-1); assert.match(m.text, /confirmed already/); assert.doesNotMatch(m.text, /waits until you confirm/); x.s.app.orders.mail(); assert.equal((await x.s.mails()).filter((y) => /new request/.test(y.subject)).length, 1);
  // Not for orders, and not for a time that nobody could pick from.
  await x.on('order', 'visit'); const k = x.kind('Haircut').id; assert.equal((await x.order({ lines: [{ kind: k, count: 1 }], total: 30000 })).status, 200); assert.equal(last(x).status, 'new');
});

test('the reminder: the day before, once, by Telegram or email, in the customer’s language, and to nobody else', async (t) => {
  const x = await salon(t); const A = async (v) => { assert.equal((await ask(x, v)).status, 200, JSON.stringify(v)); const o = last(x); await x.o.post(x.o.at(`/requests/${o.id}`), { from: 'new', to: 'confirmed' }); return last(x); };
  const one = await A({ day: '2026-12-23', email: 'sara@example.com', lang: 'am' }), none = await A({ day: '2026-12-23', time: '10:00' }), far = await A({ day: '2026-12-24', email: 'far@example.com' }), off = await A({ day: '2026-12-23', time: '11:00', email: 'off@example.com' }); await x.o.post(x.o.at(`/requests/${off.id}`), { from: 'confirmed', to: 'cancelled' });
  assert.equal((await ask(x, { day: '2026-12-23', time: '11:00', email: 'waits@example.com' })).status, 200); for (const bad of ['sara', 'a@b', 'x@example.com, y@example.com']) assert.equal((await ask(x, { day: '2026-12-26', email: bad })).data.what, 'badEmail');
  await x.s.mails(); x.s.world.calls.length = 0; const run = async () => { x.s.app.bookings.remind(); return (await x.s.mails()).filter((m) => !m.to.includes('owner@example.com')); };
  assert.equal((await run()).length, 0, 'two days before is too early'); x.s.clock.t = Date.parse('2026-12-22T05:30:00Z'); assert.equal((await run()).length, 0, 'not at 8:30 in the morning'); x.s.clock.t = Date.parse('2026-12-22T06:10:00Z');
  let got = await run(); assert.deepEqual(got.map((m) => m.to[0]), ['sara@example.com']); assert.match(got[0].subject, /ማስታወሻ/); assert.match(got[0].text, /Weyra Home/); assert.ok(got[0].text.includes('/r/')); assert.doesNotMatch(got[0].text, /0911/); got = await run(); assert.equal(got.length, 1, 'only once'); assert.ok(x.db.get('SELECT reminded_at FROM orders WHERE id=?', one.id).reminded_at); void none; void far;
  // Deleted details are not used any more, also when an older version of the app deleted them.
  x.s.app.orders.forget('id=?', far.id); assert.equal(x.db.get('SELECT email FROM orders WHERE id=?', far.id).email, ''); x.s.clock.t = Date.parse('2026-12-23T09:00:00Z'); assert.equal((await run()).length, 1);
  for (const l of Object.keys(STRINGS)) assert.deepEqual(Object.keys(BOOK[l]).sort(), Object.keys(BOOK.en).sort(), l);
});

test('who asks today for tomorrow gets no reminder a minute later', async (t) => {
  const x = await salon(t, () => ({ auto: 'yes' })); assert.equal((await ask(x, { email: 'sara@example.com' })).status, 200); await x.s.mails(); x.s.world.calls.length = 0; x.s.app.bookings.remind(); assert.ok(!(await x.s.mails()).some((m) => m.to.includes('sara@example.com')));
});

test('the owner: day, week, a booking by phone, and only their own shop', async (t) => {
  const x = await salon(t); await ask(x, { name: 'Hana <i>', note: 'Long hair' }); let r = await x.o.get(x.o.at(`/bookings?day=${TUE}`)); assert.match(r.html, /Hana &lt;i&gt;/); assert.match(r.html, /Waits for your answer/); assert.match(r.html, /9:00 AM/); assert.match(r.html, /Long hair/); r = await x.o.get(x.o.at(`/bookings?day=${TUE}&view=week`)); assert.equal(r.html.match(/<section class="/g).length, 7); assert.match(r.html, /Hana/); assert.match((await x.o.get(x.o.at('/bookings?day=nonsense'))).html, /Nothing on this day/);
  const add = (v) => x.o.post(x.o.at('/bookings/add'), { kind: 'visit', name: 'Abebe', phone: '0911 555 777', day: TUE, time: '10:00', back: TUE, ...v }); assert.match((await add({})).headers.get('location'), /booked/); assert.equal(last(x).status, 'confirmed'); assert.equal(last(x).chat_id, null); assert.equal((await ask(x, { time: '10:00' })).status, 409, 'a customer can’t get it any more');
  r = await add({ name: 'Second' }); assert.equal(r.status, 422); assert.match(r.html, /Somebody has it already/); assert.match(r.html, /value="Second"/); assert.match(r.html, /Write it down anyway/); assert.match((await add({ name: 'Second', sure: 'yes' })).headers.get('location'), /booked/); assert.equal((await free(x))[0].times.map((y) => y[0]).join(), '11:00');
  for (const [v, says] of [[{ name: '' }, /write the name/], [{ phone: '12' }, /check the phone/], [{ day: '2026-12-01' }, /from today on/], [{ day: '2027-05-01' }, /next 80 days/], [{ time: '20:00' }, /outside your hours/], [{ time: '' }, /pick a time/], [{ kind: 'stay', nights: '2' }, /pick a room/], [{ kind: 'stay' }, /how many nights/]]) { r = await add(v); assert.equal(r.status, 422, JSON.stringify(v)); assert.match(r.html, says); }
  const b = await x.s.owner('b@example.com', { shop: 'B', website: 'b.example' }), k = x.kind('Haircut').id; await b.post(b.at('/bookings/setup'), { ...WEEK, minutes: '30', places: '2', [`m${k}`]: '15', [`q${k}`]: '9' }); assert.equal(x.db.get('SELECT count(*) n FROM services').n, 0, 'nobody can set the services of another shop'); await b.post(b.at('/bookings/add'), { kind: 'visit', name: 'X', day: TUE, time: '09:00', service: String(k) }); assert.equal(x.db.get('SELECT count(*) n FROM order_lines WHERE kind_id=?', k).n, 0); assert.doesNotMatch((await b.get(b.at(`/bookings?day=${TUE}`))).html, /Hana|Abebe/);
  // A wiped booking still holds its day, without a name.
  x.s.app.orders.forget('id=1'); assert.doesNotMatch((await x.o.get(x.o.at(`/bookings?day=${TUE}`))).html, /Hana/);
});

test('the form for hours and rooms says what is wrong, and starts with the hours of the page', async (t) => {
  const x = await shop(t); await x.add({ name: 'Haircut', kprice: '300' }); const k = x.kind('Haircut').id;
  for (const [v, says] of [[{ to1: '' }, /needs both times/], [{ from1: '18:00' }, /close after it opens/], [{ break_from: '10:00' }, /beginning and a later end/], [{ places: '0' }, /from 1 to 99/], [{ [`q${k}`]: '900' }, /from 0 to 500/], [{ off_from: ['2026-12-25'], off_to: ['2026-12-20'] }, /last day can(?:&#39;|')t be before/], [Object.fromEntries(Object.keys(WEEK).map((q) => [q, ''])), /at least one day/]]) { const r = await setup(x, v); assert.equal(r.status, 422, JSON.stringify(v)); assert.match(r.html, says); } assert.equal(x.db.get('SELECT count(*) n FROM books').n, 0);
  await x.o.post(x.o.at('/page'), { line: 'x', place: 'Bole', phone: '0911 23 45 67', shown: ['hours'], from1: '08:30', to1: '17:30', break_from: '12:00', break_to: '13:00', do: 'save' }); const p = (await x.o.get(x.o.at('/bookings/setup'))).html; assert.match(p, /value="08:30"/); assert.match(p, /value="12:00"/); assert.match(p, /opening hours of your page/);
  await setup(x, { off_from: ['2026-12-01', '2027-01-07'], off_to: ['', ''] }); assert.deepEqual(x.s.app.bookings.get(x.o.shopId).off, [{ from: '2027-01-07', to: '' }], 'what is long over is not kept');
});

test('the chat box: free days and times in lists, another service has others, and a taken time asks again', async (t) => {
  const x = await salon(t, (y) => ({ [`m${y.kind('Braids').id}`]: '180' })), p = await openOrders(x.s, x.o.shop()); t.after(() => p.window.close()); p.press('Ask for a day and time'); await p.until(() => p.$('#f-day') && p.$('#f-day').options.length > 1, 'the days');
  const pick = (id, v) => { const e = p.$(id); e.value = v; assert.equal(e.value, v, `${id} holds ${v}`); e.dispatchEvent(new p.window.Event('input', { bubbles: true })); }; assert.equal(p.$('#f-time').options.length, 1); pick('#f-day', TUE); assert.equal(p.$('#f-time').options.length, 6); pick('#f-time', '10:00');
  pick('#f-what', String(x.kind('Braids').id)); await p.until(() => p.$('#f-day').value === TUE && p.$('#f-time').options.length === 2, 'the times of the long one'); pick('#f-time', '09:00'); p.type('name', 'Sara'); p.type('phone', '0911234567'); p.type('email', 'sara@example.com'); await ask(x, { time: '11:00' });
  p.submit(p.$('.pan form')); await p.until(() => p.$('.pan .err') && !p.$('.pan .err').hidden, 'somebody was faster'); assert.match(p.$('.pan .err').textContent, /Somebody else just took that/); assert.equal(p.$('#f-name').value, 'Sara'); await p.until(() => ![...p.$('#f-day').options].some((o) => o.value === TUE) && p.$('#f-day').options.length > 1, 'the day is gone from the list'); pick('#f-day', '2026-12-23'); pick('#f-time', '09:00'); p.submit(p.$('.pan form')); await p.until(() => p.$('.m.order'), 'sent'); assert.equal(last(x).minutes, 180); assert.equal(last(x).email, 'sara@example.com');
});

test('the chat box: a room, a day and as many nights as are free, in Amharic', async (t) => {
  const x = await shop(t); await x.add({ name: 'ክፍል', kprice: '800' }); const k = x.kind('ክፍል').id; await setup(x, { ...Object.fromEntries(Object.keys(WEEK).map((q) => [q, ''])), [`q${k}`]: '1' }); await ask(x, { kind: 'stay', time: undefined, nights: 2, day: '2026-12-24', lines: [{ kind: k, count: 1 }] });
  const p = await openOrders(x.s, x.o.shop(), { lang: 'am' }); t.after(() => p.window.close()); p.click(p.$$('.acts button')[0]); await p.until(() => p.$('#f-what'), 'the form'); const pick = (id, v) => { const e = p.$(id); e.value = v; e.dispatchEvent(new p.window.Event('input', { bubbles: true })); }; assert.equal(p.$('#f-day').options.length, 1, 'first the room'); pick('#f-what', String(k)); await p.until(() => p.$('#f-day').options.length > 1, 'the days'); assert.match(p.$('#f-day').textContent, /ታኅሣሥ/); pick('#f-day', '2026-12-22'); assert.equal(p.$('#f-nights').options.length, 3); pick('#f-nights', '2'); p.type('name', 'ሳራ'); p.type('phone', '0911234567'); p.submit(p.$('.pan form')); await p.until(() => p.$('.m.order'), 'sent'); assert.equal(last(x).nights, 2);
});

test('Telegram: only free days and times, a taken one asks again, and the reminder comes there', async (t) => {
  const x = await bot(t); await x.add({ name: 'Haircut', kprice: '300' }); await setup(x); const go = async (u) => { await x.write(u, 'Ask for a day and time'); return (await x.press(u, 'c:what:0')).at(-1); }; let m = await go(71); assert.equal(keys(m)[0], `c:day:${TUE}`); assert.ok(!keys(m).includes('c:day:2026-12-27')); [m] = await x.press(71, `c:day:${TUE}`); assert.deepEqual(keys(m).slice(0, -1), ['c:time:09:00', 'c:time:09:30', 'c:time:10:00', 'c:time:10:30', 'c:time:11:00']);
  await x.press(71, 'c:time:09:00'); await x.write(71, 'Sara'); await x.write(71, '0911 23 45 71'); await ask(x, { time: '09:30' }); m = (await x.press(71, 'c:send')).at(-1); assert.match(m.text, /Somebody else just took that/); assert.equal(n(x), 1); await x.press(71, `c:day:${TUE}`); m = (await x.press(71, 'c:time:11:00')).at(-1); assert.match(m.text, /Sara/); await x.press(71, 'c:send'); assert.equal(last(x).time, '11:00'); await x.o.post(x.o.at(`/requests/${last(x).id}`), { from: 'new', to: 'confirmed' });
  await x.s.app.bots.idle(); x.s.clock.t = START + 5 * HOUR + 1; const k = x.g.sent.length; x.s.app.bookings.remind(); await x.s.app.bots.send(); assert.equal(x.g.sent.length, k, 'asked for today, so no reminder today'); x.db.run('UPDATE orders SET created_at=created_at-?', DAY); x.s.app.bookings.remind(); await x.s.app.bots.send(); assert.equal(x.g.sent.length, k + 1); assert.match(x.g.sent.at(-1).text, /this is tomorrow/);
  // Confirmed by itself: one clear message, and no button to take it back.
  await setup(x, { auto: 'yes' }); await go(72); await x.press(72, 'c:day:2026-12-23'); await x.press(72, 'c:time:09:00'); await x.write(72, 'Hana'); await x.write(72, '0911 23 45 72'); m = (await x.press(72, 'c:send')).at(-1); assert.match(m.text, /has confirmed your request/); assert.equal(last(x).status, 'confirmed'); assert.equal(plusDays(TUE, 1), '2026-12-23');
});

test('Telegram: a room first, then the days on which it is free', async (t) => {
  const x = await bot(t); await x.add({ name: 'Single', kprice: '800' }); await x.add({ name: 'Breakfast', kprice: '100' }); const k = x.kind('Single').id; await setup(x, { [`q${k}`]: '1' }); await ask(x, { kind: 'stay', time: undefined, nights: 1, day: '2026-12-23', lines: [{ kind: k, count: 1 }] });
  let m = (await x.write(81, 'Ask for a stay')).at(-1); assert.match(m.text, /Which room/); assert.deepEqual(keys(m), [`c:what:${k}`, 'c:stop'], 'breakfast is no room'); [m] = await x.press(81, `c:what:${k}`); assert.ok(!keys(m).includes('c:day:2026-12-23')); [m] = await x.press(81, `c:day:${TUE}`); assert.deepEqual(keys(m), ['c:nights:1', 'c:stop']); await x.press(81, 'c:nights:1'); await x.press(81, 'c:people:2'); await x.write(81, 'Sara'); m = (await x.write(81, '0911 23 45 81')).at(-1); assert.match(m.text, /Single/); await x.press(81, 'c:send'); assert.equal(last(x).day, TUE);
});

test('a week and a day name the same day in Afaan Oromo, and services stand after the days off', async (t) => {
  const x = await salon(t); await x.o.post('/language', { lang: 'om', back: '/app' }); const [, m, d] = TUE.split('-').map(Number);
  assert.ok((await x.o.get(x.o.at(`/bookings?view=week&day=${TUE}`))).html.includes(`<span class="soft">${d}/${m}</span>`)); assert.match((await x.o.get(x.o.at(`/bookings?day=${TUE}`))).html, /<h2>Kibxata, /);
  const page = (await x.o.get(x.o.at('/bookings/setup'))).html; assert.ok(page.indexOf('name="off_from"') < page.indexOf('class="lines services"')); assert.match(page, /Guyyaa jalqabaa/); assert.doesNotMatch(page, /Madda:/);
});

test('a mistake in the hours keeps what was typed, marks its field, and the clock is explained in Amharic and Oromo', async (t) => {
  const x = await salon(t), id = x.db.get('SELECT id FROM products ORDER BY id').id, r = await setup(x, { places: '0', [`q${id}`]: '900', break_from: '13:00', off_from: ['nonsense'], off_to: [''] }); assert.equal(r.status, 422);
  assert.equal(r.html.match(/id="said"/g).length, 1); assert.match(r.html, /name="places"[^>]*value="0"[^>]*aria-invalid/); assert.match(r.html, new RegExp(`name="q${id}"[^>]*value="900"[^>]*aria-invalid`)); assert.match(r.html, /<details class="card" open>/); assert.match(r.html, /name="break_from"[^>]*aria-invalid/); assert.match(r.html, /name="off_from"[^>]*aria-invalid/);
  assert.doesNotMatch(r.html, /3 o'clock in the morning/); await x.o.post('/language', { lang: 'am', back: '/app' }); assert.match((await x.o.get(x.o.at('/bookings/setup'))).html, /ከጠዋቱ 3 ሰዓት እዚያ 9:00 AM/);
});
