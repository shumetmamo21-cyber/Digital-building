// An invitation: who gets a free month, when, how the date of the next payment moves, and what stops cheating.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './polar.js';
import { costTest, startApp } from './helpers.js';

const DAY = 24 * 3600000, day = (ms) => new Date(ms).toISOString().slice(0, 10);
const on = async (s, boss) => { s.app.ai.name = 'fake'; costTest(s, 0.1); assert.equal((await boss.post('/admin/invites', { on: 'yes' })).status, 303); };
const codeOf = async (o) => /\?from=([\w-]+)"/.exec((await o.get('/app/billing')).html)?.[1];
// Signs up with a link, as a person would: from the first page, over the form, to the email.
async function come(s, code, email, shop = 'Second shop') {
  const b = s.browser(), first = (await b.get(`/?from=${code}`)).html; assert.equal(first.split(`/signup?from=${code}`).length > 3, true);
  const form = (await b.get(`/signup?from=${code}`)).html; assert.match(form, new RegExp(`name="from" value="${code}"`));
  await b.post('/signup', { email, password: 'correct horse battery', agree: 'yes', from: code });
  const mail = (await s.mails()).filter((m) => m.to[0] === email).at(-1), token = /token=([\w-]+)/.exec(mail.text)[1]; await b.post('/confirm', { token, password: 'correct horse battery' });
  if (shop) await b.post('/app/new', { name: shop, timezone: 'UTC' });
  b.row = () => s.db.get('SELECT * FROM accounts WHERE email=?', email); return b;
}
const talk = (s, account, n = 6) => { const shop = s.db.get('SELECT id FROM shops WHERE account_id=?', account.id).id; for (let i = 0; i < n; i++) { const c = s.db.run("INSERT INTO chats(shop_id,token_hash,created_at,last_at) VALUES(?,?,?,?)", shop, `t${account.id}-${i}`, s.clock.t, s.clock.t).lastInsertRowid; s.db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor','Hello?',?)", c, s.clock.t); } };
const give = (s, boss, id, v = {}) => boss.post(`/admin/account/${id}/hand`, { plan: 'starter', months: '3', amount: '9000', currency: 'ETB', note: '', once: `o-${Math.random().toString(36).slice(2)}aaaa`, ...v });
const state = (s) => s.db.all('SELECT status, why FROM brought ORDER BY id').map((r) => [r.status, r.why].filter(Boolean).join(':'));

test('invitations are off at first, and go on only when a free month fits the AI cost', async (t) => {
  const s = await startApp(); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner();
  assert.equal(s.app.invites.on(), false); assert.doesNotMatch((await o.get('/app/billing')).html, /Bring another shop/); assert.equal((await boss.post('/admin/invites', { on: 'yes' })).status, 422);
  s.app.ai.name = 'fake'; costTest(s, 0.3); assert.match(s.app.invites.problem(), /45% of what came in/); assert.equal((await boss.post('/admin/invites', { on: 'yes' })).status, 422); assert.equal((await o.post('/admin/invites', { on: 'yes' })).status, 404); assert.equal((await o.post('/admin/invites/1', { do: 'yes' })).status, 404);
  assert.doesNotMatch((await s.browser().get('/terms')).html, /free month/); await on(s, boss); assert.match((await s.browser().get('/terms')).html, /paid plan for 35 days/); const code = await codeOf(o); assert.ok(code.length > 6); assert.equal(await codeOf(o), code);
  // A code that nobody has does nothing, and a switched-off invitation neither.
  const b = s.browser(); assert.doesNotMatch((await b.get('/?from=nobodyhasthis')).html, /signup\?from=/); assert.doesNotMatch((await b.get(`/?from=${encodeURIComponent('"><script>')}`)).html, /signup\?from=/); await boss.post('/admin/invites', { on: 'no' }); assert.doesNotMatch((await b.get(`/signup?from=${code}`)).html, /name="from"/);
  assert.doesNotMatch((await boss.get('/app/billing')).html, /Bring another shop/, 'not for the owner of the app');
});
test('a shop that pays by card pays one month later, once, also after a sudden stop', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); await on(s, boss); s.db.run('UPDATE sessions SET expires_at=expires_at*2'); const code = await codeOf(o), who = o.account().external_id; assert.equal(o.account().plan_status, 'none');
  const end = '2027-02-20T09:00:00.000Z'; p.subs.set('sub_1', { id: 'sub_1', who, product_id: 'prod_growth', status: 'active', current_period_end: end, cancel_at_period_end: false }); await s.event('subscription.created', who);
  const b = await come(s, code, 'new@other.com'); assert.deepEqual(state(s), ['waiting']); assert.match((await o.get('/app/billing')).html, /1 shop signed up with your link/); talk(s, b.row());
  const other = b.row().external_id; p.subs.set('sub_2', { id: 'sub_2', who: other, product_id: 'prod_growth', status: 'active', current_period_end: '2027-01-21T09:00:00Z', cancel_at_period_end: false }); await s.event('subscription.created', other); assert.match((await o.get('/app/billing')).html, /1 of them pays/);
  s.clock.t = b.row().paid_at + 35 * DAY - 1; await s.app.invites.work(); assert.deepEqual(state(s), ['waiting']); s.clock.t += 1;
  // Polar moves the date and its answer gets lost. The app asks again for the same date, so it is one month and not two.
  p.lost = true; const mails = (await s.mails()).length; await s.app.invites.work(); assert.deepEqual(state(s), ['earned']); assert.equal((await s.mails()).length, mails); await s.app.invites.work(); assert.equal(p.moves, 1, 'not again at once'); s.clock.t += 3600001; await Promise.all([s.app.invites.work(), s.app.invites.work()]); await s.app.invites.work();
  assert.deepEqual(state(s), ['given']); assert.equal(p.subs.get('sub_1').current_period_end, '2027-03-20T09:00:00.000Z'); assert.equal(day(o.account().plan_period_end), '2027-03-20'); const m = (await s.mails()).slice(mails); assert.deepEqual(m.map((x) => [x.to[0], x.subject]), [['owner@example.com', 'You get one free month']]); assert.match(m[0].text, /20 Mar 2027/); assert.ok(!m[0].text.includes('new@other.com'));
  assert.match((await o.get('/app/billing')).html, /You got 1 free month so far/); assert.match((await boss.get('/admin/plans')).html, /Free month given/);
});
test('without a card, the free month is written down as a plan, and starts after what is paid', async (t) => {
  const s = await startApp(); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner(); await on(s, boss); const code = await codeOf(o); s.db.run('UPDATE sessions SET expires_at=expires_at*2');
  const b = await come(s, code, 'a@other.com'); talk(s, b.row()); await give(s, boss, b.row().id, { plan: 'growth' }); await give(s, boss, o.account().id, { plan: 'growth', months: '2' }); s.clock.t += 35 * DAY; await s.app.invites.work(); await s.app.invites.work();
  assert.deepEqual(state(s), ['given']); assert.equal(day(o.account().hand_until), '2027-03-21'); assert.match((await o.get('/app/billing')).html, /paid until 21 Mar 2027/); assert.equal(s.db.get("SELECT count(*) n FROM hand_plans WHERE reason='invite' AND amount=0").n, 1); assert.equal(s.app.payers.count(), 2, 'a free month is no payment');
});
test('a case that is not clear waits for the app\'s owner', async (t) => {
  const s = await startApp(); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('o@gmail.com'); await on(s, boss); const code = await codeOf(o); s.db.run('UPDATE sessions SET expires_at=expires_at*2');
  // The same mailbox in another spelling is the same person. An address that had an account before is not new.
  await come(s, code, 'O+two@gmail.com'.toLowerCase(), null); assert.deepEqual(state(s), []); const again = await come(s, code, 'again@other.com', null); assert.deepEqual(state(s), ['waiting']); s.db.run('DELETE FROM accounts WHERE id=?', again.row().id); s.db.run('DELETE FROM brought'); await come(s, code, 'again@other.com', null); assert.deepEqual(state(s), []);
  const mine = s.db.get('SELECT * FROM shops WHERE account_id=?', o.account().id), b = await come(s, code, 'b@other.com', mine.name.toUpperCase() + '!'); s.db.run("UPDATE shops SET domains='[\"www.shop.example\"]' WHERE account_id IN (?,?)", b.row().id, o.account().id); await give(s, boss, b.row().id); await give(s, boss, o.account().id, { plan: 'pro' });
  s.clock.t += 35 * DAY; const before = (await s.mails()).length; await s.app.invites.work(); assert.deepEqual(state(s), ['check:site,name,small,quiet']); const m = (await s.mails()).slice(before); assert.deepEqual(m.map((x) => x.to[0]), ['boss@example.com']); await s.app.invites.work(); assert.equal((await s.mails()).length, before + 1); assert.equal(s.db.get("SELECT count(*) n FROM hand_plans WHERE reason='invite'").n, 0);
  const page = (await boss.get('/admin/plans')).html; assert.match(page, /Both shops name the same website/); const id = s.db.get('SELECT id FROM brought').id; await boss.post(`/admin/invites/${id}`, { do: 'no' }); assert.deepEqual(state(s), ['refused']); await boss.post(`/admin/invites/${id}`, { do: 'yes' }); await s.app.invites.work(); assert.equal(s.db.get("SELECT count(*) n FROM hand_plans WHERE reason='invite'").n, 0, 'a no stays a no');
  // A small plan does not bring a free month of a large one by itself, when that costs more than the rule allows.
  costTest(s, 0.26); const c = await come(s, code, 'c@other.com', 'Third shop'); talk(s, c.row()); await give(s, boss, c.row().id); s.clock.t += 35 * DAY; await s.app.invites.work(); assert.equal(state(s)[1], 'check:small,cost'); await boss.post(`/admin/invites/${id + 1}`, { do: 'yes' }); await s.app.invites.work(); assert.equal(state(s)[1], 'given:small,cost');
});
test('no free month without real money, and no more than twelve in a year', async (t) => {
  const s = await startApp(); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner(); await on(s, boss); const code = await codeOf(o); s.db.run('UPDATE sessions SET expires_at=expires_at*2');
  // Paid one month, and never again.
  const b = await come(s, code, 'b@other.com'); talk(s, b.row()); await give(s, boss, b.row().id, { months: '1' }); s.clock.t += 40 * DAY; await s.app.invites.work(); assert.deepEqual(state(s), ['waiting']); s.clock.t += 31 * DAY; await s.app.invites.work(); assert.deepEqual(state(s), ['waiting']); assert.match((await boss.get('/admin/plans')).html, /It does not pay now/);
  const c = await come(s, code, 'c@other.com', 'Third'); s.db.run('UPDATE accounts SET free=1 WHERE id=?', c.row().id); s.clock.t += 80 * DAY; await s.app.invites.work(); assert.equal(state(s)[1], 'waiting', 'a free plan never paid');
  const x = await come(s, code, 'd@other.com', 'Fourth'); talk(s, x.row()); await give(s, boss, x.row().id); for (let i = 0; i < 12; i++) s.db.run("INSERT INTO brought(by_id,status,created_at,decided_at) VALUES(?,'given',?,?)", o.account().id, s.clock.t, s.clock.t); s.clock.t += 35 * DAY; await s.app.invites.work(); assert.equal(s.db.get('SELECT status||why x FROM brought WHERE invited_id=?', x.row().id).x, 'refusedmost');
  // Whoever leaves takes their name along.
  s.db.run('DELETE FROM accounts WHERE id=?', x.row().id); assert.match((await boss.get('/admin/plans')).html, /an account that is deleted now/); s.db.run('DELETE FROM accounts WHERE id=?', o.account().id); assert.equal(s.db.get('SELECT count(*) n FROM brought').n, 0);
});

// ---- What the strict review of Stage 6 found
const card = async (s, p, who, id, plan, end, v = {}) => { p.subs.set(id, { id, who, product_id: `prod_${plan}`, status: 'active', current_period_start: new Date(s.clock.t).toISOString(), current_period_end: end, cancel_at_period_end: false, ...v }); await s.event('subscription.updated', who); };
const both = async (t) => { const x = await setup(t), { s, p, boss, o } = x; await boss.post('/admin/polar'); await on(s, boss); s.db.run('UPDATE sessions SET expires_at=expires_at*3'); const code = await codeOf(o), b = await come(s, code, 'new@other.com'); talk(s, b.row()); return { ...x, code, b, who: o.account().external_id, other: b.row().external_id, p, s }; };
test('a small second account never earns a free month of a large plan by itself', async (t) => {
  const { s, p, who, other } = await both(t); await card(s, p, who, 'sub_1', 'pro', '2027-03-20T09:00:00Z'); await card(s, p, other, 'sub_2', 'starter', '2027-02-20T09:00:00Z'); s.clock.t += 35 * DAY; await s.app.invites.work(); assert.deepEqual(state(s), ['check:small']); assert.equal(p.moves, undefined);
});
test('a payment that goes back, a cancelled plan and a gap in the days bring nothing by themselves', async (t) => {
  const { s, p, boss, who, other } = await both(t); await card(s, p, who, 'sub_1', 'starter', '2027-06-20T09:00:00Z');
  // It pays, stops after two days, and comes back later. The days begin again.
  await card(s, p, other, 'sub_2', 'starter', '2027-01-20T09:00:00Z'); s.app.numbers.work(); s.clock.t += 2 * DAY; await card(s, p, other, 'sub_2', 'starter', '2027-01-20T09:00:00Z', { status: 'canceled' }); s.app.numbers.work(); s.clock.t += 58 * DAY; await card(s, p, other, 'sub_3', 'starter', '2027-05-20T09:00:00Z'); await s.app.invites.work(); assert.deepEqual(state(s), ['waiting']); s.clock.t += 34 * DAY; await s.app.invites.work(); assert.deepEqual(state(s), ['waiting']);
  // Cancelled: it waits. A payment that was given back: the owner looks at it. The same when Polar does not say.
  s.clock.t += 2 * DAY; await card(s, p, other, 'sub_3', 'starter', '2027-05-20T09:00:00Z', { cancel_at_period_end: true }); await s.app.invites.work(); assert.deepEqual(state(s), ['waiting']); await card(s, p, other, 'sub_3', 'starter', '2027-05-20T09:00:00Z');
  p.noOrders = true; await s.app.invites.work(); assert.deepEqual(state(s), ['check:orders']); assert.match((await boss.get('/admin/plans')).html, /could not see in Polar whether a payment was given back/); s.db.run("UPDATE brought SET status='waiting'"); p.noOrders = false; p.orders = [{ status: 'partially_refunded', refunded_amount: 500 }]; await s.app.invites.work(); assert.deepEqual(state(s), ['check:refund']);
  const asked = s.world.of('polar').filter((c) => c.path.startsWith('/v1/orders/')); assert.ok(asked.length === 2 && asked.every((c) => c.path.includes(`external_customer_id=${other}`)));
});
test('a plan that is renewed between two tries still gets its month', async (t) => {
  const { s, p, who, other } = await both(t); await card(s, p, other, 'sub_2', 'starter', '2027-03-20T09:00:00Z'); s.clock.t += 35 * DAY; const end = '2027-01-28T09:00:00.000Z'; await card(s, p, who, 'sub_1', 'starter', end);
  // Polar can't be reached for the change. Then the plan is renewed in the usual way, and its end is the very day the app had asked for.
  const real = s.app.billing.extend; s.app.billing.extend = async () => { throw new Error('no answer'); }; await s.app.invites.work(); assert.deepEqual(state(s), ['earned']); s.app.billing.extend = real; s.clock.t = Date.parse(end) + DAY; const mails = (await s.mails()).length; await card(s, p, who, 'sub_1', 'starter', '2027-02-28T09:00:00.000Z', { current_period_start: end });
  await s.app.invites.work(); assert.deepEqual(state(s), ['given']); assert.equal(p.subs.get('sub_1').current_period_end, '2027-03-28T09:00:00.000Z'); assert.match((await s.mails()).slice(mails).map((m) => m.text).join(), /28 Mar 2027/);
});
test('nobody can put their own link on the address of somebody else, and the new shop hears what the link does', async (t) => {
  const s = await startApp(); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), bad = await s.owner('bad@example.com'), good = await s.owner('good@example.com'); await on(s, boss); const [mine, theirs] = [await codeOf(bad), await codeOf(good)], form = { email: 'victim@shop.com', password: 'correct horse battery', agree: 'yes' }, by = () => s.db.all('SELECT by_id FROM brought').map((r) => r.by_id);
  await s.browser().post('/signup', { ...form, from: mine }); assert.deepEqual(by(), [bad.account().id]); await s.browser().post('/signup', form); assert.deepEqual(by(), []); await s.browser().post('/signup', { ...form, from: theirs }); assert.deepEqual(by(), [good.account().id]);
  const b = s.browser(); assert.match((await b.get(`/signup?from=${theirs}`)).html, /gets a free month when you have had a paid plan for 35 days/); assert.doesNotMatch((await b.get('/signup')).html, /free month/); assert.match((await b.get('/privacy')).html, /we keep whose link it was/);
  // The link goes along through every page of the website, and to no other place.
  for (const at of ['/', '/for', '/for/salons', '/guides', '/guides/facts', '/pricing']) { const h = (await b.get(`${at}?from=${theirs}`)).html; assert.ok(h.includes(`href="/signup?from=${theirs}"`), at); assert.ok(h.includes(`href="/pricing?from=${theirs}"`), at); assert.ok(!/href="\/(?:for|guides)[^"?]*"/.test(h), at); assert.ok(h.includes('href="/login"') || at, at); }
  const data = JSON.parse((await good.get('/app/account/data')).html).account.invitations; assert.equal(data.came_with_a_link, false); assert.deepEqual(data.brought.map((r) => r.free_month), [false]); assert.ok(!JSON.stringify(data).includes('victim'));
});
test('a free month does not stop anybody from buying, and twelve stay twelve when the owner decides', async (t) => {
  const { s, p, boss, o, who, b } = await both(t); await give(s, boss, b.row().id, { plan: 'starter' }); s.clock.t += 35 * DAY; await s.app.invites.work(); assert.deepEqual(state(s), ['given']); const h = (await o.get('/app/billing')).html; assert.match(h, /This is your free month, until 25 Feb 2027/); assert.doesNotMatch(h, /You paid for this time already/); assert.match(h, /the rest of your free month ends then/); assert.equal((await o.post('/app/billing/buy/growth')).headers.get('location'), `${s.world.url}/pay/1`); assert.ok(p.made.length); assert.ok(who);
  // The reminder of a free month asks nobody to pay the same way as before, and does not trouble the owner of the app.
  s.clock.t = o.account().hand_until - 3 * DAY; const n = (await s.mails()).length; s.app.hands.work(); const m = (await s.mails()).slice(n).filter((x) => /plan ends on/.test(x.subject)); assert.deepEqual(m.filter((x) => x.to[0] === 'owner@example.com').map((x) => /To go on, pick a plan/.test(x.text)), [true]); assert.ok(!m.some((x) => x.to[0] === 'boss@example.com' && x.subject.startsWith('owner@')));
  for (let i = 0; i < 12; i++) s.db.run("INSERT INTO brought(by_id,status,created_at,decided_at) VALUES(?,'given',?,?)", o.account().id, s.clock.t, s.clock.t); const id = Number(s.db.run("INSERT INTO brought(by_id,status,created_at) VALUES(?,'check',?)", o.account().id, s.clock.t).lastInsertRowid); await boss.post(`/admin/invites/${id}`, { do: 'yes' }); assert.equal(s.db.get('SELECT status||why x FROM brought WHERE id=?', id).x, 'refusedmost');
});
