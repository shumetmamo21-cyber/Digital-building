// A month is played with shops on all plans, and each number on the pages, in the emails and in the data is compared with what really happened (see month.js).
// The long one, with 50 shops, is started by hand: node test/month.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { month } from './month.js';
import { setup } from './polar.js';

const DAY = 86400000;
test('a month with shops on all plans: every number is what really happened', async () => {
  const r = await month({ shops: 25, days: 33, seed: 5 }); assert.deepEqual(r.wrong, []);
  // It was a real month: nothing of it is left out because a page looks different one day.
  assert.ok(r.values > 9000 && r.pages > 900 && r.mails > 900, JSON.stringify([r.values, r.pages, r.mails])); for (const k of ['asked, answered, passed, wrong', 'the same before', 'the whole row', 'income for a month', 'what was paid', 'worth, and paid', 'how many of them are listed', 'first day, last day, amount', 'until when the plan works', 'seven days after the card failed', 'questions that came to them since', 'how many things']) assert.ok(r.kinds[k] > 0, k);
});
test('a customer whose card failed for more than a week stands with their plan, and the sums agree', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); const who = o.account().external_id, sub = { id: 'sub_1', who, product_id: 'prod_growth', status: 'active', current_period_end: '2027-01-21T09:00:00Z' }; p.subs.set('sub_1', sub); await s.event('subscription.created', who); Object.assign(sub, { status: 'past_due', past_due_at: new Date(s.clock.t).toISOString() }); await s.event('subscription.past_due', who);
  for (const days of [1, 8]) { s.clock.t += days * DAY; const h = (await boss.get('/admin')).html; assert.match(h, /<b>1<\/b>paying customers/); assert.match(h, /Starter: 0, Growth: 1, Pro: 0/, `after ${days} more days`); }
});
test('the app’s owner is no sign-up', async (t) => {
  const { s } = await setup(t); assert.equal(s.db.get("SELECT sum(n) n FROM counts WHERE what='signup'").n, 1, 'only the shop');
});
