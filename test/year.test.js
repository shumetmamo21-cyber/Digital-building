// A plan by the year: ten months' price, off until the app's owner switches it on, and only when its AI cost fits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './polar.js';
import { costTest as cost, startApp } from './helpers.js';
import { monthlyOf, partsOf, priceOf } from '../src/plans.js';

test('ten months for a year, and what that brings in for each month', () => {
  assert.equal(priceOf('starter', 'year'), 190); assert.equal(priceOf('pro', 'month'), 99); assert.ok(Math.abs(monthlyOf('growth', 'year') - 32.5) < 1e-9); assert.deepEqual(partsOf('growth_year'), { plan: 'growth', every: 'year' }); assert.deepEqual(partsOf('growth'), { plan: 'growth', every: 'month' });
});
test('it is off at first, and goes on only when the AI cost fits a year', async (t) => {
  const s = await startApp({ plans: ['starter'] }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), press = (k, on = 'yes') => boss.post(`/admin/plans/${k}/year`, { on }), site = async () => (await s.browser().get('/pricing')).html + (await s.browser().get('/terms')).html;
  assert.deepEqual(s.app.sale.years(), []); assert.doesNotMatch(await site(), /for a year/); assert.equal((await press('starter')).status, 422, 'no cost test yet');
  s.app.ai.name = 'fake';
  // 36% of the monthly price is fine by the month, and too much for a year.
  cost(s, 0.36); assert.equal(s.app.sale.problem('starter'), ''); assert.match(s.app.sale.problem('starter', 'year'), /43% of what a year brings in/); assert.equal((await press('starter')).status, 422); assert.deepEqual(s.app.sale.years(), []);
  cost(s, 0.3); assert.match((await boss.get('/admin/plans')).html, /This sentence is then added to your terms by itself/); assert.equal((await press('growth')).status, 422, 'not without the monthly plan'); assert.equal((await press('nope')).status, 404); assert.equal((await press('starter')).status, 303); assert.deepEqual(s.app.sale.years(), ['starter']);
  const h = await site(); assert.match(h, /Or \$190 for a year, so 2 months are free/); assert.match(h, /renews every year until you cancel/);
  // Taking the plan off sale takes the year with it.
  await boss.post('/admin/plans/starter', { on: 'no' }); assert.deepEqual(s.app.sale.years(), []); await boss.post('/admin/plans/starter', { on: 'yes' }); await press('starter', 'no'); assert.doesNotMatch(await site(), /for a year/);
  const o = await s.owner('o@example.com', { shop: null }); assert.equal((await o.post('/admin/plans/starter/year', { on: 'yes' })).status, 404);
});
test('buy a year, change between month and year, and what a year counts for', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); assert.ok(!p.products.growth_year); const buy = (k, f) => o.post(`/app/billing/buy/${k}`, f), who = o.account().external_id;
  assert.equal((await buy('growth', { every: 'year' })).status, 404, 'nobody can buy what is not on sale'); s.app.ai.name = 'fake'; cost(s, 0.2); await boss.post('/admin/plans/growth/year', { on: 'yes' }); assert.deepEqual([p.products.growth_year.recurring_interval, p.products.growth_year.prices[0].price_amount], ['year', 39000]); assert.ok(!p.products.starter_year);
  assert.match((await o.get('/app/billing')).html, /A year for \$390/); assert.equal((await buy('growth', { every: 'year' })).headers.get('location'), `${s.world.url}/pay/1`); assert.deepEqual(p.made.at(-1).products, ['prod_growth_year']); assert.equal((await buy('starter', { every: 'year' })).status, 404);
  const sub = { id: 'sub_1', who, product_id: 'prod_growth_year', status: 'active', current_period_end: '2027-12-21T09:00:00Z', cancel_at_period_end: false }; p.subs.set('sub_1', sub); await s.event('subscription.created', who); let a = o.account(); assert.deepEqual([a.plan, a.plan_every, a.plan_status], ['growth', 'year', 'active']);
  let h = (await o.get('/app/billing')).html; assert.match(h, /\$390 a year/); assert.match(h, /renews on 21 Dec 2027/); assert.match(h, /Pay by the month/); assert.match(h, /of 4,000/, 'the answers still count by the month'); assert.match((await boss.get('/admin')).html, /\$32\.50<\/b>a month from plans/);
  h = (await o.get('/app/billing/change/growth')).html; assert.match(h, /Pay by the month\?/); assert.match(h, /takes it off what you pay next/); await o.post('/app/billing/change/growth', { every: 'month' }); a = o.account(); assert.equal(a.plan_every, 'month'); assert.equal((await o.get('/app/billing/change/growth')).status, 303); h = (await o.get('/app/billing/change/growth?every=year')).html; assert.match(h, /charges the difference to your card today/); await o.post('/app/billing/change/growth', { every: 'year' }); assert.equal(o.account().plan_every, 'year');
  // The warning about AI cost looks at what a year brings in for each month: 40% of $32.50.
  const month = '2026-12'; s.db.run('INSERT OR REPLACE INTO usage(account_id,month,answers,cost_micro) VALUES(?,?,1,?)', a.id, month, 14e6); s.app.sale.check(); assert.match(s.app.alerts.open().map((x) => x.detail || '').join(), /\$14\.00 of the \$32\.50 that this plan costs/);
  // Off sale: whoever has it keeps it.
  await boss.post('/admin/plans/growth/year', { on: 'no' }); await s.app.billing.refreshAll(); assert.equal(o.account().plan_every, 'year'); assert.equal((await o.get('/app/billing/change/pro?every=year')).status, 303);
});

test('the year goes off with its plan, and two presses change a plan once', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); s.app.ai.name = 'fake'; cost(s, 0.3); await boss.post('/admin/plans/starter/year', { on: 'yes' }); assert.deepEqual(s.app.sale.years(), ['starter']); await boss.post('/admin/plans/starter', { on: 'no' }); cost(s, 0.38); await boss.post('/admin/plans/starter', { on: 'yes' }); assert.ok(s.app.sale.list().includes('starter')); assert.deepEqual(s.app.sale.years(), []);
  const who = o.account().external_id; p.subs.set('sub_1', { id: 'sub_1', who, product_id: 'prod_starter', status: 'active', current_period_end: '2027-01-21T09:00:00Z', cancel_at_period_end: false }); await s.event('subscription.created', who); const n = () => s.world.of('polar').filter((c) => c.method === 'PATCH' && c.path.includes('/subscriptions/')).length, before = n(); const r = await Promise.all([o.post('/app/billing/change/growth'), o.post('/app/billing/change/growth')]); assert.deepEqual(r.map((x) => x.status), [303, 303]); assert.equal(n() - before, 1); assert.equal(o.account().plan, 'growth');
});
