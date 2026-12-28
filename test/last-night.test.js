// What an attack on everything new found, before it went live: each one stays closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bot as withBot, keys, shop as withShop, two } from './shop.js';
import { openOrders, openPage } from './page.js';
import { keepNumbers } from '../src/bidi.js';
import { ow } from '../src/order-words.js';
import { pw } from '../src/pay-words.js';
import { readRef } from '../src/getpaid.js';
import { removeAccount } from '../src/remove.js';

const DAY = 86400000, TUE = '2026-12-22', PW = 'correct horse battery', WEEK = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].flatMap((d) => [[`from${d}`, '09:00'], [`to${d}`, '12:00']]));
const last = (x) => x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1');
let phone = 0; const ask = (x, v = {}, more = {}) => x.order({ kind: 'visit', currency: undefined, day: TUE, time: '09:00', lines: [], phone: `09220${String(++phone).padStart(5, '0')}`, place: '', ...v }, { ip: `10.${phone >> 8}.${phone & 255}.9`, ...more });
const salon = async (t, more = {}) => { const x = await withShop(t, { app: { env: { TRUST_PROXY_HOPS: '1' } } }); await x.add({ name: 'Haircut', kprice: '300' }); const r = await x.o.post(x.o.at('/bookings/setup'), { ...WEEK, minutes: '60', places: '1', ...more }); assert.equal(r.status, 303); return x; };
const others = async (x) => (await x.s.mails()).filter((m) => !m.to.includes('owner@example.com'));

test('reminders can\'t be used to write to many strangers, and a trial shop sends no links of its own with them', async (t) => {
  const x = await salon(t, { places: '99', auto: 'yes' }); x.db.run("UPDATE accounts SET free=0, trial_ends_at=? WHERE email='owner@example.com'", x.s.clock.t + 14 * DAY); x.db.run("UPDATE order_lines SET name='x'"); const k = x.kind('Haircut').id; x.db.run("UPDATE products SET name='You won, see http://evil.example/prize'");
  for (let i = 0; i < 25; i++) assert.equal((await ask(x, { email: `stranger${i}@example.com`, lines: [{ kind: k, count: 1 }] })).status, 200); x.s.clock.t = Date.parse('2026-12-21T09:30:00Z'); x.db.run('UPDATE orders SET created_at=created_at-?', DAY); await x.s.mails(); x.s.world.calls.length = 0; x.s.app.bookings.remind();
  const m = await others(x); assert.equal(m.length, 10); for (const one of m) { assert.doesNotMatch(one.text + one.html, /evil\.example/); assert.ok(one.text.includes('/r/')); }
});
test('a day that does not exist is no day, and can\'t take a place twice', async (t) => {
  const x = await salon(t); x.db.run('UPDATE accounts SET free=1');
  assert.equal((await x.o.post(x.o.at('/bookings/add'), { kind: 'visit', name: 'Hana', day: '2027-02-30', time: '10:00' })).status, 422);
  x.s.clock.t = Date.parse('2027-02-20T07:00:00Z'); for (const day of ['2027-02-29', '2027-02-30', '2027-02-31', '2027-13-01', '2027-2-3', '٢٠٢٧-٠٢-٢٥']) assert.equal((await ask(x, { day })).status, 422, day); assert.equal(last(x), undefined); assert.equal((await ask(x, { day: '2027-03-01' })).status, 200); assert.equal((await ask(x, { day: '2027-03-01' })).status, 409);
});
test('a reminder that had to wait for the mail service never goes out for something that is over', async (t) => {
  const x = await salon(t, { places: '9' }), book = async (email) => { assert.equal((await ask(x, { email, day: '2026-12-23' })).status, 200); const o = last(x); await x.o.post(x.o.at(`/requests/${o.id}`), { from: 'new', to: 'confirmed' }); return o.id; };
  const a = await book('a@example.com'), b = await book('b@example.com'), c = await book('c@example.com'); await x.s.mails(); x.s.clock.t = Date.parse('2026-12-22T09:30:00Z'); x.s.app.held = () => true; x.s.app.bookings.remind(); assert.equal(x.db.get("SELECT count(*) n FROM outbox WHERE status='waiting' AND to_addr!='owner@example.com'").n, 3);
  await x.o.post(x.o.at(`/requests/${a}`), { from: 'confirmed', to: 'cancelled' }); await x.o.post(x.o.at(`/requests/${b}/forget`)); assert.deepEqual(x.db.all("SELECT to_addr FROM outbox WHERE status='waiting' AND to_addr!='owner@example.com'").map((m) => m.to_addr), ['c@example.com']);
  // The third one still counts, but the day has begun when the mail comes back.
  x.s.world.calls.length = 0; x.s.clock.t = Date.parse('2026-12-23T06:00:00Z'); x.s.app.held = () => false; assert.deepEqual(await others(x), []); assert.equal(x.db.get("SELECT status FROM outbox WHERE to_addr='c@example.com'").status, 'failed'); void c;
});
test('the address of a customer is gone from the list of emails too, when the shop, the account or the customer goes', async (t) => {
  const x = await salon(t, { places: '9' }), count = () => x.db.get("SELECT count(*) n FROM outbox WHERE to_addr LIKE 'guest%'").n; const send = async (email) => { x.s.clock.t = Date.parse('2026-12-21T09:00:00Z'); await ask(x, { email }); const o = last(x); await x.o.post(x.o.at(`/requests/${o.id}`), { from: 'new', to: 'confirmed' }); x.db.run('UPDATE orders SET created_at=created_at-? WHERE id=?', DAY, o.id); x.s.clock.t += 1800000; x.s.app.bookings.remind(); await x.s.mails(); return o.id; };
  const o = await send('guest1@example.com'); assert.equal(count(), 1); await x.o.post(x.o.at(`/requests/${o}/forget`)); assert.equal(count(), 0); await send('guest2@example.com'); assert.equal(count(), 1); await removeAccount(x.s.app, x.o.account()); assert.equal(count(), 0); assert.equal(x.db.get('SELECT count(*) n FROM accounts WHERE email=?', 'owner@example.com').n, 0);
});
test('a paused shop collects no money, and old payment details can be put right for everybody who still has to pay', async (t) => {
  const x = await withShop(t); await x.add({ name: 'Pot', kprice: '100' }); await x.on('order'); const ways = (number0) => x.o.post(x.o.at('/pay'), { bank0: 'CBE', number0, name0: 'Weyra', password: PW }), k = x.kind('Pot').id;
  await ways('1000111122223'); for (let i = 0; i < 2; i++) { assert.equal((await x.order({ lines: [{ kind: k, count: 1 }], total: 10000, phone: `091155566${i}` })).status, 200); await x.o.post(x.o.at(`/requests/${last(x).id}`), { from: 'new', to: 'confirmed' }); } const v = x.s.browser(), at = `/r/${last(x).token}`; assert.match((await v.get(at)).html, /1000111122223/);
  assert.doesNotMatch((await x.o.get(x.o.at('/pay'))).html, /old details/); await ways('1000999988887'); const m = (await x.s.mails()).at(-1); assert.match(m.text, /2 requests that wait for their money still show your old details/); assert.match((await x.o.get(x.o.at('/pay'))).html, /2 requests that wait/); assert.match((await v.get(at)).html, /1000111122223/);
  const thief = await x.s.owner('thief@example.com'); assert.equal((await thief.post(x.o.at('/pay/again'))).status, 404); assert.match((await v.get(at)).html, /1000111122223/); assert.match((await x.o.post(x.o.at('/pay/again'))).headers.get('location'), /ok=payagain/); assert.match((await v.get(at)).html, /1000999988887/); assert.doesNotMatch((await v.get(at)).html, /1000111122223/); assert.doesNotMatch((await x.o.get(x.o.at('/pay'))).html, /old details/);
  x.db.run('UPDATE accounts SET paused_at=1, paused_reason=? WHERE id=?', 'fraud', x.o.account().id); for (const l of ['en', 'am', 'om', 'ar']) { const p = (await v.get(`${at}?lang=${l}`)).html; assert.doesNotMatch(p, /1000999988887|name="ref"/); } assert.match((await v.get(at)).html, /don(&#39;|')t pay before you have talked to the shop/); await v.raw(at, { ref: 'FT25361ABCD9' }); assert.equal(last(x).ref, '');
});
test('one computer or one guest can\'t close a shop, and a stay is not taken further ahead than its names are kept', async (t) => {
  const x = await withShop(t, { app: { env: { TRUST_PROXY_HOPS: '1' } } }); await x.add({ name: 'Double room', kprice: '900' }); const k = x.kind('Double room').id; await x.o.post(x.o.at('/bookings/setup'), { minutes: '60', places: '1', [`q${k}`]: '20' }); const stay = (v, more) => ask(x, { kind: 'stay', time: undefined, nights: 10, lines: [{ kind: k, count: 1 }], ...v }, more);
  const mine = { phone: '0911777777' }; for (let i = 0; i < 3; i++) assert.equal((await stay({ ...mine, nights: 20 })).status, 200); const r = await stay({ ...mine, nights: 1 }); assert.notEqual(r.status, 200); assert.equal((await stay({ nights: 20 })).status, 200, 'somebody else still can');
  assert.equal((await stay({ day: '2027-10-01' })).status, 422); assert.equal((await stay({ day: '2027-04-01' })).status, 422);
  let shut = 0; for (let i = 0; i < 40; i++) if ((await stay({ nights: 1, day: '2027-01-10' }, { ip: '10.99.99.99' })).status === 429) shut++; assert.equal(shut, 28, 'twelve bookings from one place'); assert.notEqual((await stay({ nights: 1, day: '2027-02-10' }, { ip: '10.99.99.98' })).status, 429);
});
test('what is typed in odd ways is refused in words, and nobody can hide a request from the report', async (t) => {
  const x = await withShop(t); await x.add({ name: 'Pot', kprice: '100' }); await x.on('order'); await x.o.post(x.o.at('/pay'), { cash: 'yes', password: PW }); await x.order({ lines: [{ kind: x.kind('Pot').id, count: 1 }], total: 10000 }); const o = last(x); await x.o.post(x.o.at(`/requests/${o.id}`), { from: 'new', to: 'confirmed' });
  const r = await x.o.post(x.o.at(`/requests/${o.id}/pay`), { act: 'ask', amount: '1234567890123456789😀' }); assert.equal(r.status, 303); assert.match(r.headers.get('location'), /ok=badamount/); assert.equal((await x.order({ idem: `by-hand-${'a'.repeat(12)}`, lines: [{ kind: x.kind('Pot').id, count: 1 }], total: 10000 })).status, 422);
});
test('sixty orders in an hour are the most of a shop, and one place can make half of them', async (t) => {
  const x = await withShop(t, { app: { env: { TRUST_PROXY_HOPS: '1' } } }); await x.add({ name: 'Pot', kprice: '100' }); await x.on('order'); const v = (i) => ({ lines: [{ kind: x.kind('Pot').id, count: 1 }], total: 10000, phone: `09330${String(i).padStart(5, '0')}` });
  const got = []; for (let i = 0; i < 40; i++) got.push((await x.order(v(i), { ip: '10.88.88.88' })).status); assert.deepEqual([got.filter((c) => c === 200).length, got.filter((c) => c === 429).length], [30, 10]); assert.equal((await x.order(v(99), { ip: '10.88.88.89' })).status, 200);
});

const paying = { telebirr: '0911 22 33 44', telebirrName: 'Weyra', password: PW };
test('in Telegram nobody is told that something is cancelled when it is not, and money is spoken of when it is', async (t) => {
  const x = await withBot(t), { s, o, db, g } = x; await two(x); await x.on('order'); await o.post(o.at('/pay'), paying); const code = (await o.get(o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`); const pot = x.kind('Clay pot, small').id;
  const buy = async (id) => { await x.write(id, ow('en').order); await x.press(id, `c:add:${pot}`); await x.press(id, 'c:go'); await x.write(id, 'Sara'); await x.write(id, '0911234567'); await x.write(id, 'Bole'); await x.press(id, 'c:send'); return last(x); };
  const a = await buy(5); let [m] = await x.write(5, 'cancel'); assert.match(m.text, /still with the shop\. Nothing was cancelled/); [m] = await x.write(5, 'haqaa', { lang: 'om' }); assert.match(m.text, /Homtuu hin haqamne/); await x.press(999, `o:c:${a.id}`); assert.equal(last(x).status, 'confirmed');
  // The old button from before the shop confirmed.
  m = (await x.press(5, `c:back:${a.id}`)).find((y) => String(y.chat_id) === '5'); assert.match(m.text, /still with the shop/); assert.equal(last(x).status, 'confirmed');
  // A picture of the payment, and the number at the link that the answer names.
  [m] = await x.write(5, undefined, { photo: [{ file_id: 'x' }] }); assert.ok(m.text.includes(pw('en').noPhoto) && m.text.includes(`/r/${last(x).token}`)); await s.browser().raw(`/r/${last(x).token}`, { ref: 'FT25361ABCD9' });
  // With money in it, cancelling takes a second tap, and both sides read about the money.
  await x.press(999, `o:y:${a.id}`); assert.equal(last(x).status, 'confirmed'); assert.deepEqual(g.edits.at(-1).reply_markup.inline_keyboard.flat().map((k) => k.callback_data), [`o:q:${a.id}`, `o:n:${a.id}`]); await x.press(999, `o:n:${a.id}`); assert.equal(last(x).status, 'confirmed'); assert.ok(g.edits.at(-1).reply_markup.inline_keyboard.flat().some((k) => k.callback_data === `o:y:${a.id}`));
  await x.press(999, `o:y:${a.id}`); m = (await x.press(999, `o:q:${a.id}`)).find((y) => String(y.chat_id) === '5'); assert.equal(last(x).status, 'cancelled'); assert.match(m.text, /ask the shop for your money back/); assert.match(g.edits.at(-1).text, /If the money came, give it back/); [m] = await x.write(5, 'cancel'); assert.equal(m.text, ow('en').stopped);
  // Whoever starts again is not asked for a name in the middle of nothing.
  await x.write(6, ow('en').order); await x.press(6, `c:add:${pot}`); await x.press(6, 'c:go'); await x.write(6, '/start'); assert.equal(db.get('SELECT count(*) n FROM carts').n, 0); void keys;
});
test('the customer reads the Ethiopian clock, the amount that the shop asked for, and no word for an order at a booking', async (t) => {
  const x = await salon(t, { from2: '09:00', to2: '18:00' }); await x.o.post(x.o.at('/pay'), paying); await ask(x, { time: '15:00', lang: 'am', lines: [{ kind: x.kind('Haircut').id, count: 1 }] }); const o = last(x); await x.o.post(x.o.at(`/requests/${o.id}`), { from: 'new', to: 'confirmed', amount: '300' });
  const p = (await x.s.browser().get(`/r/${last(x).token}?lang=am`)).html; assert.match(p, /3:00 PM \(ከቀኑ 9:00\)/); assert.doesNotMatch(p, /15:00|ትዕዛዝ/); const om = (await x.s.browser().get(`/r/${last(x).token}?lang=om`)).html; assert.doesNotMatch(om.replace(/<style[^]*?<\/style>/g, ''), /[Aa]jaj/);
  const y = await withShop(t); await two(y); await y.on('order'); await y.o.post(y.o.at('/pay'), paying); await y.o.post(y.o.at('/delivery'), { id: '', name: 'Gondar', fee: '', from: '' }); const sent = await y.order({ lines: [{ kind: y.kind('Clay pot, small').id, count: 2 }], total: 90000, goes: String(y.db.get('SELECT id FROM areas').id) }), c = last(y); await y.o.post(y.o.at(`/requests/${c.id}`), { from: 'new', to: 'confirmed', amount: '1300' });
  const mine = (await y.s.widget(y.o.shop(), 'requests', { chat: sent.data.chat, lang: 'en' })).data.requests[0]; assert.match(mine.lines, /To pay: 1,300 birr/); assert.match(mine.lines, /Gondar: in the amount to pay/); assert.doesNotMatch(mine.lines, /Total: 900/); assert.doesNotMatch((await y.s.browser().get(`/r/${last(y).token}`)).html, /tells you the price/);
});
test('a phone number is no number of a payment, a discount is no mistake, and the table names what was asked for', async (t) => {
  const x = await withShop(t); await two(x); await x.on('order'); await x.o.post(x.o.at('/pay'), paying); await x.o.post(x.o.at('/delivery'), { id: '', name: 'Bole', fee: '150', from: '' }); await x.order({ lines: [{ kind: x.kind('Clay pot, small').id, count: 2 }], total: 105000, goes: String(x.db.get('SELECT id FROM areas').id) }); const o = last(x); await x.o.post(x.o.at(`/requests/${o.id}`), { from: 'new', to: 'confirmed' });
  const at = `/r/${last(x).token}`; for (const ref of ['0911 22 33 44', '+251911223344', '251-911-223344']) { const r = await x.s.browser().raw(at, { ref }); assert.equal(r.status, 422, ref); assert.match(r.html, /This is a phone number/); } assert.equal((await x.s.browser().raw(at, { ref: 'DAB0911223' })).status, 303);
  const r = await x.o.post(x.o.at(`/requests/${o.id}/pay`), { act: 'ask', amount: '1000' }); assert.doesNotMatch(r.headers.get('location'), /lowamount/); assert.equal(last(x).due, 100000);
});
test('days on which the page says closed can\'t be booked, and a new salon is shown how customers can book', async (t) => {
  const x = await salon(t); await x.o.post(x.o.at('/page'), { line: 'Hair', closed_from: '2026-12-23', closed_to: '2026-12-24' }); x.db.run("INSERT INTO pages(shop_id,is_on,closed_from,closed_to,changed_at) VALUES(?,1,'2026-12-23','2026-12-24',1) ON CONFLICT(shop_id) DO UPDATE SET is_on=1, closed_from='2026-12-23', closed_to='2026-12-24'", x.o.shopId);
  assert.equal((await ask(x, { day: '2026-12-23' })).status, 409); assert.equal((await ask(x, { day: '2026-12-25' })).status, 200); assert.match((await x.o.get(x.o.at('/bookings/setup'))).html, /Your page says that you are closed/); assert.ok(!JSON.parse(x.db.get('SELECT data FROM books').data).off.length, 'it is no day off of its own');
  const y = await withShop(t, { owner: {} }); y.db.run("UPDATE shops SET trade='salon', asks='' WHERE id=?", y.o.shopId); assert.match((await y.o.get(y.o.at('/start?at=share'))).html, /Let customers pick a free time or a room/); assert.match((await y.o.get(y.o.at('/bookings'))).html, /Customers can(&#39;|')t ask for a time yet/);
});
test('the order box says it when a price is still open, speaks the total, and does not call a lost answer a failure', async (t) => {
  const x = await withShop(t); await two(x); await x.on('order'); await x.o.post(x.o.at('/delivery'), { id: ['', ''], name: ['Bole', 'Gondar'], fee: ['150', ''], from: ['', ''] }); const p = await openOrders(x.s, x.o.shop()); t.after(() => p.window.close());
  p.press('See products and order'); await p.until(() => p.$('.pan h2'), 'the list'); p.click(p.$$('.step button').find((b) => b.textContent === '+' && b.getAttribute('aria-label').includes('small'))); p.click(p.$('.sum .go')); await p.until(() => p.$('#f-goes'), 'the form');
  const pick = (i) => { const g = p.$('#f-goes'); g.selectedIndex = i; g.dispatchEvent(new p.window.Event('input', { bubbles: true })); }, sum = () => p.$('.req b'); assert.equal(sum().getAttribute('role'), 'status'); pick(1); assert.match(sum().textContent, /Total: 600 birr$/); pick(2); assert.match(sum().textContent, /Total: 450 birr \(.+\)$/);
  // The order arrives, and only the answer gets lost. A second press makes no second order.
  const real = p.window.fetch; let drop = true; p.window.fetch = async (u, v) => { const r = await real(u, v); if (drop && /\/order$/.test(String(u))) { drop = false; throw new TypeError('lost'); } return r; };
  p.type('name', 'Hana'); p.type('phone', '0911234599'); p.type('place', 'Red gate'); p.submit(p.$('.pan form')); await p.until(() => p.$('#f-err') && !p.$('#f-err').hidden, 'the message'); assert.equal(p.$('#f-err').textContent, pw('en').lost); p.submit(p.$('.pan form')); await p.until(() => p.$('.m.order'), 'sent'); assert.equal(x.db.get('SELECT count(*) n FROM orders').n, 1);
});
test('new payment details go only to those who still have to pay, and to all of them', async (t) => {
  const x = await withShop(t); await two(x); await x.on('order'); await x.o.post(x.o.at('/pay'), paying); const k = x.kind('Clay pot, small').id, make = async (i) => { await x.order({ lines: [{ kind: k, count: 1 }], total: 45000, phone: `09445${String(i).padStart(5, '0')}` }); const o = last(x); await x.o.post(x.o.at(`/requests/${o.id}`), { from: 'new', to: 'confirmed' }); return last(x); };
  const a = await make(1), b = await make(2), c = await make(3); await x.s.browser().raw(`/r/${b.token}`, { ref: 'FT25361ABCD9' }); await x.o.post(x.o.at(`/requests/${c.id}`), { from: 'confirmed', to: 'done' }); await x.o.post(x.o.at('/pay'), { ...paying, telebirr: '0922334455' });
  const n = (o) => x.db.get("SELECT count(*) n FROM messages WHERE chat_id=? AND role='order'", o.chat_id).n, was = [a, b, c].map(n); assert.match((await x.o.get(x.o.at('/pay'))).html, /One request that waits for its money/); await x.o.post(x.o.at('/pay/again')); assert.deepEqual([a, b, c].map(n), [was[0] + 1, was[1], was[2]]);
});
test('numbers of payments that hold only digits are taken, and the number to pay to is not', () => {
  const phones = ['0911223344', '+251 922 33 44 55']; for (const v of ['0911 22 33 44', '0911/223344', '+251911223344', '911223344', 'Tel 0911223344', '0922-334455']) assert.equal(readRef(v, phones).error, 'phoneRef', v); for (const v of ['0933445566', 'DAB1XY9Z2K', 'FT25361ABCD9', '10002345678901', '1000 2345 6789 012', 'A0911223344']) assert.equal(readRef(v, phones).error, undefined, v);
  for (const v of ['4111 1111 1111 1111', 'card 4111111111111111', '123456', 'PIN 99887766']) assert.equal(readRef(v, phones).error, 'secret', v);
});
test('fake bookings don\'t use up the reminders, one phone written in many ways is one guest, and a corrected phone is kept', async (t) => {
  const x = await salon(t, { places: '99', auto: 'yes' }); x.db.run("UPDATE accounts SET free=0, trial_ends_at=? WHERE email='owner@example.com'", x.s.clock.t + 14 * DAY); for (let i = 0; i < 12; i++) await ask(x, { email: 'fake@example.com' }); for (let i = 0; i < 3; i++) await ask(x, { email: `real${i}@example.com` });
  x.s.clock.t = Date.parse('2026-12-21T09:30:00Z'); x.db.run('UPDATE orders SET created_at=created_at-?', DAY); await x.s.mails(); x.s.world.calls.length = 0; x.s.app.bookings.remind(); assert.deepEqual((await others(x)).map((m) => m.to[0]).sort(), ['fake@example.com', 'fake@example.com', 'real0@example.com', 'real1@example.com', 'real2@example.com']);
  const idem = 'c'.repeat(24), v = { idem, day: '2026-12-26', time: '10:00', phone: '0911000001' }, r = await ask(x, v); assert.equal(last(x).status, 'confirmed'); assert.equal((await ask(x, { ...v, phone: '0911000002', chat: r.data.chat })).status, 200); assert.match(last(x).phone, /911000002/);
  const y = await withShop(t, { app: { env: { TRUST_PROXY_HOPS: '1' } } }); await y.add({ name: 'Room', kprice: '900' }); const k = y.kind('Room').id; await y.o.post(y.o.at('/bookings/setup'), { minutes: '60', places: '1', auto: 'yes', [`q${k}`]: '20' }); const stay = async (tel, more = {}) => (await ask(y, { kind: 'stay', time: undefined, nights: 30, phone: tel, lines: [{ kind: k, count: 1 }], ...more })).status;
  assert.deepEqual([await stay('0911777777'), await stay('+251911777777'), await stay('251 911 777 777'), await stay('0911-777-777')].map((c) => c === 200), [true, true, false, false]); assert.equal(await stay('0911888888', { day: '2027-03-11', nights: 60 }), 422, 'names are gone by then'); assert.equal(await stay('0911888888', { day: '2027-03-11', nights: 5 }), 200);
});
test('in Arabic, a phone number and an account number keep their groups in order, and links stay as they are', async (t) => {
  const L = '\u2066', P = '\u2069'; assert.equal(keepNumbers('اتصل على 0911 22 33 44 الآن'), `اتصل على ${L}0911 22 33 44${P} الآن`); assert.equal(keepNumbers('الحساب +251 911-223344'), `الحساب ${L}+251 911-223344${P}`);
  for (const s of ['Call 0911 22 33 44', 'من 8:30 - 19:00', 'السعر 1,050 birr', 'انظر https://a.example/r/ab+1234567-89012 هنا', 'رقم 1000123456789']) assert.equal(keepNumbers(s), s);
  const x = await withShop(t); await two(x); await x.on('order'); await x.o.post(x.o.at('/pay'), { bank0: 'CBE', number0: '1000 1234 5678 9', name0: 'Weyra', password: PW }); await x.order({ lang: 'ar', lines: [{ kind: x.kind('Clay pot, small').id, count: 1 }], total: 45000 }); await x.o.post(x.o.at(`/requests/${last(x).id}`), { from: 'new', to: 'confirmed' });
  const page = (await x.s.browser().get(`/r/${last(x).token}?lang=ar`)).html; assert.ok(page.includes(`${L}1000 1234 5678 9${P}`)); assert.ok(!(await x.s.browser().get(`/r/${last(x).token}?lang=en`)).html.includes(L));
  const p = await openPage(x.s, x.o.shop(), { attrs: 'data-open data-lang="ar"' }); t.after(() => p.window.close()); assert.match(await (await fetch(`${x.s.base}/widget.js`)).text(), /u2066\$\{x\}/);
});
