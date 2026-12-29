// What a second look at version 29 found: plans that change places, another email address, support, and an app where only telebirr and bank work.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { costTest, startApp } from './helpers.js';
import { entitlement } from '../src/plans.js';

const DAY = 86400000, PW = 'correct horse battery', at = '/app/billing/transfer', PRICE = { starter: 290000, growth: 590000, pro: 1500000 };
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii Shop', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '15000', password: PW };
const start = async (t, { set = SET, env = {} } = {}) => {
  const s = await startApp({ env: { SUPPORT_EMAIL: 'help@example.com', ...env } }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('o@example.com'), X = s.app.transfers, a = () => o.account(); let n = 1000;
  s.db.run('UPDATE sessions SET expires_at=expires_at*3'); if (set) { s.app.ai.name = 'fake'; costTest(s, 0.1); assert.equal((await boss.post('/admin/transfers', set)).status, 303); }
  const send = (quote) => { const r = X.send(a(), { quote, ref: `REF${n++}AB` }); assert.ok(!r.error, r.error); return r; }, receive = async (r) => assert.equal((await X.received(r.id, r.ref)).status, 'received');
  const up = (plan, months = 1) => { const c = X.change(a(), plan, months); return X.quote(a(), plan, months, c.pay, c.worth); }, hand = (id) => s.db.get('SELECT * FROM hand_plans WHERE id=?', id);
  return { s, boss, o, X, a, send, receive, up, hand, buy: (plan, months = 1) => receive(send(X.quote(a(), plan, months, PRICE[plan] * months))), now: () => entitlement(a(), s.clock.t).key };
};

test('an old page of "Change now" gives no cheap month, also not after the payment was not found at first', async (t) => {
  const { s, o, X, a, send, receive, buy, up } = await start(t); await buy('starter'); const q = up('growth'); await receive(send(q)); s.clock.t += 2 * DAY; const w = send(q); assert.deepEqual([w.amount, w.less], [300000, 290000]);
  X.close(w.id, w.ref, 'refused'); const again = send(/name="quote" value="([^"]+)"/.exec((await o.get(at)).html)[1]); assert.deepEqual([again.amount, again.less], [300000, 290000]);
  const before = a().hand_until; await receive(again); assert.ok((a().hand_until - before) / DAY < 16.5, 'only the days that 3,000 birr buy');
});
test('while a change waits, the plan ends and a free month begins: the new plan runs at once, and a mistake brings the free month back', async (t) => {
  const { s, a, send, receive, buy, up, hand, now } = await start(t); await buy('starter'); s.app.hands.give(a(), { plan: 'starter', months: 1, amount: 0, currency: 'USD', once: 'invite-1', reason: 'invite' }); s.clock.t += 30 * DAY; const w = send(up('growth')); s.clock.t += 2 * DAY; assert.equal(now(), 'starter');
  await receive(w); assert.equal(now(), 'growth'); s.app.hands.end(a(), hand(3), true); assert.equal(now(), 'starter'); assert.equal(hand(2).ended_at, null);
});
test('while a change waits, a larger plan that was paid before begins: the new one comes after it', async (t) => {
  const { s, a, send, receive, buy, up, hand, now } = await start(t); await buy('starter'); await buy('pro'); s.clock.t += 30 * DAY; const w = send(up('growth')); s.clock.t += 2 * DAY; assert.equal(now(), 'pro'); await receive(w); assert.equal(now(), 'pro'); assert.equal(hand(3).starts_at, hand(2).ends_at); assert.equal(s.app.hands.then(a().id).plan, 'growth');
});
test('a month that was paid after the page was opened is not taken away by the change', async (t) => {
  const { s, send, receive, buy, up, hand, now } = await start(t); await buy('starter'); const q = up('growth'); s.clock.t += 3600000; await buy('starter'); const w = send(q); assert.deepEqual([w.credit, w.less, w.swap], [290000, 0, '1']);
  await receive(w); assert.equal(now(), 'growth'); assert.equal(hand(2).ended_at, null); assert.equal(hand(2).starts_at, hand(3).ends_at);
});
test('"It was a mistake" from an old page, at a plan that a larger one has replaced, takes nothing from the larger one', async (t) => {
  const { s, boss, a, send, receive, buy, up, now } = await start(t); await buy('starter', 3); s.clock.t += DAY; await receive(send(up('growth', 3))); s.clock.t += DAY; await receive(send(up('pro', 3))); assert.equal(now(), 'pro'); const until = a().hand_until;
  await boss.post(`/admin/account/${a().id}/hand/2`, { do: 'mistake' }); assert.deepEqual([now(), a().hand_until], ['pro', until]);
});
test('a typing mistake in the number a day later does not change the amount that was paid', async (t) => {
  const { s, o, X, buy, up } = await start(t); await buy('starter'); const q = up('growth'); s.clock.t += 5 * DAY; const r = await o.post(at, { quote: q, ref: 'ab' }); assert.equal(r.status, 422); assert.ok(r.html.includes(`value="${q}"`), 'the same amount stays'); assert.match(r.html, /3,000 birr/); assert.equal((await o.post(at, { quote: q, ref: 'GOODREF123' })).status, 303); assert.equal(X.waiting(o.account().id).amount, 300000);
});
test('Polar hears the newest address last, and no address stands in the log', async (t) => {
  const { s, a } = await start(t, { set: null, env: { POLAR_ACCESS_TOKEN: 'polar_test' } }), id = a().id, got = [], acc = () => s.db.get('SELECT * FROM accounts WHERE id=?', id); s.db.run('UPDATE accounts SET checkout_at=1 WHERE id=?', id);
  s.world.polar = async (c) => { if (c.method !== 'PATCH') return null; if (!got.length && !s.slow) { s.slow = true; await new Promise((r) => { setTimeout(r, 150); }); } got.push(c.body.email); return { status: 422, body: { detail: [{ loc: ['body', 'email'], msg: 'already exists', input: c.body.email }] } }; };
  s.app.auth.moveAccount(acc(), 'one@example.com'); s.app.auth.moveAccount(acc(), 'two@example.com'); for (let i = 0; i < 100 && got.length < 2; i++) await new Promise((r) => { setTimeout(r, 20); }); await new Promise((r) => { setTimeout(r, 50); });
  assert.equal(got.at(-1), 'two@example.com'); const log = JSON.stringify(s.logs.filter((l) => l.what === 'polar_failed')); assert.match(log, /answered 422/); assert.doesNotMatch(log, /@example\.com/); assert.equal(acc().email, 'two@example.com');
});
test('mail that waits goes to the new address with a new key, and what somebody wrote on the contact page goes with the account', async (t) => {
  const { s, o, a } = await start(t, { set: null }); await s.browser().raw('/write', { email: 'o@example.com', text: 'Before I had an account' }); await s.mails(); s.world.email = () => ({ status: 500, body: {} }); s.app.mail({ to: 'o@example.com', subject: 'Waits', body: 'x' }); await s.app.mailer.flush(); const key = () => s.world.of('email').filter((c) => c.body.subject === 'Waits').at(-1), first = key().headers['idempotency-key'];
  s.app.auth.moveAccount(a(), 'new@example.com'); s.world.email = null; s.clock.t += 3600000; await s.app.mailer.flush(); assert.equal(key().body.to[0], 'new@example.com'); assert.notEqual(key().headers['idempotency-key'], first);
  await o.post('/login', { email: 'new@example.com', password: PW }); assert.equal((await o.post('/app/account/delete', { password: PW })).status, 303); assert.equal(s.db.get('SELECT count(*) n FROM support').n, 0);
});
test('addresses that could not be reached keep nobody else from the second email to confirm', async (t) => {
  const { s } = await start(t, { set: null }); for (let i = 0; i < 25; i++) { s.db.run("INSERT INTO accounts(email,pass_hash,trial_ends_at,external_id,created_at) VALUES(?,'x',1,?,?)", `x${i}@example.com`, `e${i}`, s.clock.t); if (i < 20) s.db.run("INSERT INTO outbox(to_addr,subject,body,next_at,idem,created_at,status) VALUES(?,'s',NULL,0,?,?,'failed')", `x${i}@example.com`, `i${i}`, s.clock.t); }
  s.clock.t += 2 * DAY; s.app.jobs.confirmAgain(); s.app.jobs.confirmAgain(); assert.deepEqual(s.db.all('SELECT email FROM accounts WHERE asked_again_at IS NOT NULL ORDER BY id').map((x) => x.email), [20, 21, 22, 23, 24].map((i) => `x${i}@example.com`));
});
test('a flood on the contact page never hides what a shop owner wrote', async (t) => {
  const { s, boss, o } = await start(t, { set: null }); for (let i = 0; i < 200; i++) s.db.run("INSERT INTO support(kind,email,body,created_at) VALUES('visitor','v@example.com',?,?)", `noise ${i}`, s.clock.t); assert.equal((await o.post('/write', { text: 'My real problem' })).status, 303); assert.match((await boss.get('/admin/support')).html, /My real problem/);
});
test('Polar for practice still keeps the app closed when it is only half connected', async (t) => {
  const { s } = await start(t, { env: { POLAR_ACCESS_TOKEN: 'polar_test', POLAR_API_URL: '' } }); s.config.polar.apiUrl = 'https://sandbox-api.polar.sh'; assert.equal(s.app.billing.ready(), false); assert.ok(s.app.transfers.open); assert.ok(s.app.setup.missing().some((m) => /practice only/.test(m)));
});
test('where only telebirr and bank work, no page speaks of a card or of a plan that nobody can buy', async (t) => {
  const { s, o, a } = await start(t, { set: { ...SET, price_starter: '', price_pro: '' } }), b = s.browser(); assert.deepEqual(s.app.transfers.plans(), ['growth']);
  const g = (await b.get('/guides/plans')).html; assert.doesNotMatch(g, /Cancel, invoices and card|update your card/); assert.match(g, /There is nothing to cancel/); assert.doesNotMatch((await b.get('/safety')).html, /Polar/); assert.doesNotMatch((await b.get('/')).html, /Compare the plans/);
  s.clock.t += 5 * DAY; assert.equal(s.app.worth.fits(a()).key, 'growth'); void o;
});
test('the guide for trouble names the buttons that are there', async (t) => {
  const { o } = await start(t, { set: null }), g = (await o.get('/guides/trouble')).html; for (const x of ['Change your email', 'Remove', 'Money given back']) assert.ok(g.includes(`<b>${x}</b>`), x); assert.match((await o.get('/app/account')).html, /Change your email<\/h2>/);
});
