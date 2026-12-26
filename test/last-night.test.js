// What an attack on everything new found, before it went live: each one stays closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shop as withShop } from './shop.js';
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
