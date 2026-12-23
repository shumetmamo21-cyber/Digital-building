import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startApp } from './helpers.js';
import { verifyWebhook } from '../src/billing.js';

const DAY = 86400000, ENV = { POLAR_ACCESS_TOKEN: 'polar_test' };
const SECRET = 'whsec_' + Buffer.from('a webhook secret for tests').toString('base64');
const sign = (body, now, { id = 'msg_' + crypto.randomUUID(), secret = SECRET, key } = {}) => {
  const ts = String(Math.floor(now / 1000)), k = key || Buffer.from(secret.replace('whsec_', ''), 'base64');
  return { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': `v1,${crypto.createHmac('sha256', k).update(`${id}.${ts}.${body}`).digest('base64')}` };
};
// A small Polar: keeps products, subscriptions and what was asked of it.
function polar(w) {
  const p = { products: {}, subs: new Map(), down: false, n: 0, made: [] };
  w.polar = ({ method, path, body, headers }) => {
    assert.equal(headers.authorization, 'Bearer polar_test'); assert.equal(headers['polar-version'], '2026-10');
    if (p.down) return { status: 503, body: {} };
    if (path === '/v1/products/') { const id = `prod_${body.metadata.plan}`; p.products[body.metadata.plan] = body; return { status: 201, body: { id } }; }
    if (/^\/v1\/products\/prod_/.test(path) && method === 'GET') return Object.keys(p.products).some((k) => path.endsWith(`prod_${k}`)) ? { body: { id: path.slice(13) } } : { status: 404, body: {} };
    if (path === '/v1/webhooks/endpoints/wh' && method === 'PATCH') { p.hook = { ...p.hook, ...body }; return { body: p.hook }; }
    if (path === '/v1/webhooks/endpoints') { p.hook = body; return { status: 201, body: { id: 'wh', secret: SECRET } }; }
    if (path === '/v1/checkouts/') { p.made.push(body); return { status: 201, body: { url: p.badUrl || `${w.url}/pay/1` } }; }
    if (path === '/v1/customer-sessions/') return { status: 201, body: { customer_portal_url: `${w.url}/portal/${body.external_customer_id}` } };
    let m = /^\/v1\/customers\/external\/([^/]+)\/state$/.exec(path);
    if (m) { const all = [...p.subs.values()].filter((s) => s.who === m[1]); return all.length ? { body: { external_id: m[1], active_subscriptions: all.filter((s) => s.status === 'active') } } : { status: 404, body: {} }; }
    m = /^\/v1\/subscriptions\/([^/]+)$/.exec(path);
    if (m) { const s = p.subs.get(m[1]); if (!s) return { status: 404, body: {} }; if (method === 'PATCH') s.product_id = body.product_id; if (method === 'DELETE') s.status = 'canceled'; p.last = { method, body }; return { body: s }; }
    return { status: 404, body: {} };
  };
  return p;
}
async function setup(t) {
  const s = await startApp({ env: ENV }); t.after(s.stop);
  const p = polar(s.world), boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner();
  s.hook = async (data, opt = {}) => { const body = JSON.stringify(data); const r = await fetch(s.base + '/webhooks/polar', { method: 'POST', headers: { 'content-type': 'application/json', ...sign(body, s.clock.t, opt) }, body: opt.body || body }); await new Promise((r) => setImmediate(r)); await s.app.billing.work(); return r.status; };
  s.event = (type, who) => s.hook({ type, data: type === 'customer.state_changed' ? { external_id: who } : { customer: { external_id: who } } });
  return { s, p, boss, o };
}

test('the admin connects Polar with one press, and only once', async (t) => {
  const { s, p, boss, o } = await setup(t);
  assert.match((await o.get('/app/billing')).html, /not open yet/); assert.equal((await o.post('/app/billing/buy/starter')).status, 503);
  await boss.post('/admin/polar');
  assert.deepEqual(Object.entries(p.products).map(([k, v]) => [k, v.prices[0].price_amount, v.recurring_interval]), [['starter', 1900, 'month'], ['growth', 3900, 'month'], ['pro', 9900, 'month']]);
  assert.equal(p.hook.url, s.base + '/webhooks/polar'); assert.ok(p.hook.events.includes('customer.state_changed'));
  const made = () => s.world.of('polar').filter((c) => c.method === 'POST').length, calls = made(); await boss.post('/admin/polar'); assert.equal(made(), calls, 'nothing is made twice');
  assert.ok(!JSON.stringify(s.db.all('SELECT * FROM settings')).includes(SECRET), 'the secret is stored encrypted'); assert.match((await boss.get('/admin')).html, /Plans can be bought/);
});

test('buy, change, cancel, fail to pay, recover and end', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar');
  const a = o.account(), who = a.external_id;
  assert.equal((await o.post('/app/billing/buy/starter')).headers.get('location'), `${s.world.url}/pay/1`);
  assert.equal(p.made[0].external_customer_id, who); assert.deepEqual(p.made[0].products, ['prod_starter']); assert.equal(p.made[0].customer_email, 'owner@example.com');
  assert.equal(o.account().plan_status, 'none', 'coming back from the payment page gives nothing by itself'); assert.equal((await o.get('/app/billing?paid=1')).status, 200); assert.equal(o.account().plan_status, 'none');
  const sub = { id: 'sub_1', who, product_id: 'prod_starter', status: 'active', current_period_end: '2027-01-21T09:00:00Z', cancel_at_period_end: false }; p.subs.set('sub_1', sub);
  assert.equal(await s.event('subscription.created', who), 202); assert.equal(o.account().plan, 'starter'); assert.equal(o.account().plan_status, 'active');
  s.clock.t += 20 * DAY; assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'answered', 'the plan works after the trial');
  assert.equal((await o.post('/app/billing/buy/pro')).headers.get('location'), '/app/billing', 'no second plan by accident');
  assert.match((await o.get('/app/billing/change/growth')).html, /Growth at \$39/); await o.post('/app/billing/change/growth'); assert.equal(o.account().plan, 'growth'); assert.deepEqual(p.last.body ?? p.last, { product_id: 'prod_growth', proration_behavior: 'invoice' });
  for (const n of ['Two', 'Three']) assert.equal((await o.post('/app/new', { name: n, timezone: 'UTC' })).status, 303); assert.equal((await o.post('/app/new', { name: 'Four', timezone: 'UTC' })).status, 403);
  assert.match((await o.get('/app/billing/change/starter')).html, /Delete some first/); await o.post('/app/billing/change/starter'); assert.equal(o.account().plan, 'growth');
  assert.equal((await o.post('/app/billing/portal')).headers.get('location'), `${s.world.url}/portal/${who}`);
  sub.cancel_at_period_end = true; await s.event('subscription.canceled', who); assert.equal(o.account().plan_cancels, 1); assert.equal(o.account().plan_status, 'active'); assert.match((await o.get('/app/billing')).html, /You cancelled it\. It works until 21 Jan 2027/);
  sub.cancel_at_period_end = false; await s.event('subscription.uncanceled', who); assert.equal(o.account().plan_cancels, 0);
  sub.status = 'past_due'; sub.past_due_at = new Date(s.clock.t).toISOString(); await s.event('subscription.past_due', who); assert.equal(o.account().plan_status, 'past_due');
  assert.match((await o.get(o.at(''))).html, /last payment did not go through/); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'answered', 'seven days of grace');
  s.clock.t += 8 * DAY; assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'passed');
  sub.status = 'active'; await s.event('subscription.active', who); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'answered');
  sub.status = 'canceled'; await s.event('subscription.revoked', who); assert.equal(o.account().plan_status, 'none'); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'passed'); assert.match((await o.get(o.at(''))).html, /plan has ended/);
});

test('forged, old, repeated and mixed-up payment messages', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); const who = o.account().external_id;
  p.subs.set('s', { id: 's', who, product_id: 'prod_pro', status: 'active' }); const e = { type: 'customer.state_changed', data: { external_id: who } }, body = JSON.stringify(e);
  assert.equal(await s.hook(e, { secret: 'whsec_' + Buffer.from('wrong').toString('base64') }), 403); assert.equal(await s.hook(e, { body: body + ' ' }), 403); assert.equal((await fetch(s.base + '/webhooks/polar', { method: 'POST', body })).status, 403);
  s.clock.t += 0; const old = sign(body, s.clock.t - 600000); assert.equal((await fetch(s.base + '/webhooks/polar', { method: 'POST', headers: old, body })).status, 403);
  assert.equal(o.account().plan_status, 'none');
  assert.equal(await s.hook(e, { id: 'm1' }), 202); assert.equal(o.account().plan, 'pro'); const n = s.world.of('polar').length; assert.equal(await s.hook(e, { id: 'm1' }), 202); assert.equal(s.world.of('polar').length, n, 'a repeat does nothing');
  assert.equal(await s.hook({ type: 'order.paid', data: {} }), 202); assert.equal(await s.hook({ type: 'subscription.active', data: { customer: { external_id: 'acct_nobody' } } }), 202);
  // The message says "ended", but Polar itself says the plan is active. Polar wins.
  await s.hook({ type: 'subscription.revoked', data: { status: 'canceled', customer: { external_id: who } } }); assert.equal(o.account().plan_status, 'active');
  p.subs.set('other', { id: 'other', who, product_id: 'prod_of_something_else', status: 'active' }); p.subs.get('s').status = 'canceled'; await s.event('subscription.updated', who); assert.equal(o.account().plan_status, 'none', 'a different product gives no plan');
});

test('when Polar is slow, the message is tried again later', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); const who = o.account().external_id; p.subs.set('s', { id: 's', who, product_id: 'prod_starter', status: 'active' });
  p.down = true; assert.equal(await s.event('subscription.active', who), 202); assert.equal(o.account().plan_status, 'none'); await s.app.billing.work(); assert.equal(s.db.get("SELECT attempts a FROM events WHERE status='waiting'").a, 1, 'not before its time');
  assert.equal((await o.post('/app/billing/buy/starter')).status, 502); p.down = false; s.clock.t += 61000; await s.app.billing.work(); assert.equal(o.account().plan, 'starter');
  p.subs.get('s').status = 'canceled'; await s.app.billing.refreshAll(); assert.equal(o.account().plan_status, 'none', 'the daily look catches a message that never came');
});
test('payment pages are only ever Polar’s, and deleting an account ends the plan', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); p.badUrl = 'https://polar.sh.evil.example/pay'; assert.equal((await o.post('/app/billing/buy/starter')).status, 502);
  p.badUrl = 'https://buy.polar.sh/x'; assert.equal((await o.post('/app/billing/buy/starter')).headers.get('location'), 'https://buy.polar.sh/x');
  const who = o.account().external_id; p.subs.set('s', { id: 's', who, product_id: 'prod_starter', status: 'active' }); await s.event('subscription.active', who);
  p.down = true; assert.equal((await o.post('/app/account/delete', { password: 'correct horse battery' })).status, 502); assert.ok(o.account(), 'kept, so nobody pays for a deleted account');
  p.down = false; await o.post('/app/account/delete', { password: 'correct horse battery' }); assert.equal(p.subs.get('s').status, 'canceled'); assert.equal(o.account(), undefined);
});
test('a payment whose message is late is still found, and never goes on after the account is gone', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); const who = o.account().external_id, pay = () => p.subs.set('late', { id: 'late', who, product_id: 'prod_starter', status: 'active' });
  await o.post('/app/billing/buy/starter'); pay(); assert.match((await o.get('/app/billing?paid=1')).html, /Your plan is active/); assert.equal(o.account().plan, 'starter');
  s.db.run("UPDATE accounts SET plan='trial', plan_status='none', polar_subscription_id=NULL WHERE external_id=?", who); const made = p.made.length; assert.equal((await o.post('/app/billing/buy/pro')).headers.get('location'), '/app/billing', 'nobody pays twice'); assert.equal(p.made.length, made);
  s.db.run("UPDATE accounts SET plan='trial', plan_status='none', polar_subscription_id=NULL WHERE external_id=?", who); await s.app.billing.refreshAll(); assert.equal(o.account().plan_status, 'active', 'the daily look finds it too');
  s.db.run("UPDATE accounts SET plan='trial', plan_status='none', polar_subscription_id=NULL WHERE external_id=?", who); await o.post('/app/account/delete', { password: 'correct horse battery' }); assert.equal(o.account(), undefined); assert.equal(p.subs.get('late').status, 'canceled');
  await s.event('subscription.active', who); assert.match((await boss.get('/admin')).html, /paid for an account that no longer exists/);
});
test('a new price keeps the customers who pay the old one, and deleting ends every plan', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); const who = o.account().external_id; p.subs.set('s', { id: 's', who, product_id: 'prod_starter', status: 'active' }); await s.event('subscription.active', who); assert.equal(o.account().plan, 'starter');
  s.config.polar.products.starter = 'prod_new_price'; await s.app.billing.refreshAll(); assert.equal(o.account().plan_status, 'active');
  p.subs.get('s').product_id = 'prod_never_seen'; await s.app.billing.refreshAll(); assert.equal(o.account().plan_status, 'none'); assert.match((await boss.get('/admin')).html, /1 customer\(s\) pay for a product/); await o.post('/app/account/delete', { password: 'correct horse battery' }); assert.equal(p.subs.get('s').status, 'canceled');
});
test('after a failed payment and its seven days, the page says how to fix it', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); const who = o.account().external_id; p.subs.set('s', { id: 's', who, product_id: 'prod_starter', status: 'active' }); await s.event('subscription.active', who); Object.assign(p.subs.get('s'), { status: 'past_due', past_due_at: new Date(s.clock.t).toISOString() }); await s.event('subscription.past_due', who); s.clock.t += 20 * DAY;
  const h = (await o.get('/app/billing')).html; assert.match(h, /Starter<\/b>, \$19 a month\. It is paused/); assert.match(h, /Update your card<\/button>/); assert.ok(!/Free trial|Pick a plan/.test(h));
});
test('a plan that is too small for the shops is not sold', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); s.db.run("INSERT INTO shops(account_id,key,name,created_at) VALUES(?,'k2','Two',0)", o.account().id);
  const r = await o.post('/app/billing/buy/starter'); assert.equal(r.status, 422); assert.match(r.html, /Delete some first/); assert.equal(p.made.length, 0); assert.equal((await o.post('/app/billing/buy/growth')).status, 303);
});
test('signatures: both kinds of Polar secret', () => {
  const now = Date.now(), body = Buffer.from('{"a":"ሰላም"}');
  assert.ok(verifyWebhook(body, sign(body, now), SECRET, now)); assert.ok(verifyWebhook(body, sign(body, now, { key: Buffer.from('polar_whs_plain') }), 'polar_whs_plain', now), 'older secrets sign with their plain text');
  assert.ok(!verifyWebhook(body, sign(body, now), '', now)); assert.ok(!verifyWebhook(body, { ...sign(body, now), 'webhook-timestamp': 'x' }, SECRET, now)); const h = sign(body, now); h['webhook-signature'] = 'v1a,abc ' + h['webhook-signature']; assert.ok(verifyWebhook(body, h, SECRET, now));
});
