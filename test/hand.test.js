// Plans that are paid another way: their times, reminders, limits, and how they get along with a plan that is paid by card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';
import { setup } from './polar.js';
import { addMonths } from '../src/hand.js';
import { entitlement, handOf, pays } from '../src/plans.js';
import { isUnpaid } from '../src/usage.js';

const DAY = 24 * 3600000, day = (ms) => new Date(ms).toISOString().slice(0, 10);
const start = async (t, o = {}) => { const s = await startApp({ env: { SUPPORT_EMAIL: 'help@example.com' }, ...o }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o1 = await s.owner('o@example.com'); s.db.run('UPDATE sessions SET expires_at=?', s.clock.t + 2000 * DAY); return { s, boss, o: o1, id: o1.account().id }; };
const once = () => `once-${Math.random().toString(36).slice(2, 12)}`;
const add = (boss, id, v = {}) => boss.post(`/admin/account/${id}/hand`, { plan: 'starter', months: '1', amount: '2,500', currency: 'ETB', note: '', once: once(), ...v });

test('months are counted on the calendar', () => {
  const at = (x) => Date.parse(`${x}T10:30:00Z`), plus = (x, n) => new Date(addMonths(at(x), n)).toISOString();
  assert.equal(plus('2026-12-23', 1), '2027-01-23T10:30:00.000Z'); assert.equal(plus('2027-01-31', 1), '2027-02-28T10:30:00.000Z'); assert.equal(plus('2028-01-31', 1), '2028-02-29T10:30:00.000Z'); assert.equal(plus('2026-10-31', 12), '2027-10-31T10:30:00.000Z'); assert.equal(plus('2026-08-31', 6), '2027-02-28T10:30:00.000Z');
});
test('a plan that was paid another way counts at once, everywhere, and ends by itself', async (t) => {
  const { s, boss, o, id } = await start(t); let seen = (await s.mails()).length; const fresh = async () => { const all = await s.mails(), out = all.slice(seen); seen = all.length; return out; }, now = () => entitlement(o.account(), s.clock.t);
  assert.equal(now().key, 'trial'); assert.equal(isUnpaid(o.account(), s.clock.t), true);
  const form = (await boss.get(`/admin/account/${id}`)).html; assert.match(form, /Paid another way/); assert.match(form, /What they paid in all/);
  for (const bad of [{ plan: 'trial' }, { months: '0' }, { months: '13' }, { months: '1.5' }, { amount: '' }, { amount: 'much' }, { amount: '0' }, { amount: '-5' }, { currency: 'XXX' }, { note: 'card 4242 4242 4242 4242' }, { once: '' }]) { const r = await add(boss, id, bad); assert.equal(r.status, 422, JSON.stringify(bad)); } assert.equal(now().key, 'trial'); assert.match((await add(boss, id, { amount: 'much', note: 'Transfer 77', months: '3' })).html, /value="Transfer 77"/, 'what was typed is still there');
  const key = once(); assert.equal((await add(boss, id, { plan: 'growth', months: '3', amount: '15,000', note: 'Transfer 77', once: key })).status, 303); await add(boss, id, { plan: 'growth', months: '3', amount: '15,000', note: 'Transfer 77', once: key }); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 1, 'a double press gives one plan');
  assert.equal(now().key, 'growth'); assert.equal(now().active, true); assert.equal(isUnpaid(o.account(), s.clock.t), false); assert.equal(pays(o.account(), s.clock.t), true); assert.equal(day(now().handEnds), '2027-03-21'); assert.equal(s.app.payers.count(), 1);
  const [hello, none] = await fresh(); assert.ok(!none); assert.equal(hello.subject, 'Your Growth plan is active'); assert.match(hello.text, /works until 21 Mar 2027/);
  s.app.billing.ready = () => true;
  const plan = (await o.get('/app/billing')).html; assert.match(plan, /It is paid until 21 Mar 2027, and then ends by itself/); assert.match(plan, /of 4,000/); assert.match(plan, /You paid for this time already/); assert.ok(!plan.includes('Transfer 77')); assert.ok(!/action="\/app\/billing\/buy/.test(plan)); assert.match((await boss.get(`/admin/account/${id}`)).html, /Runs now/);
  const mine = JSON.parse((await o.get('/app/account/data')).html).account; assert.deepEqual(mine.paid_another_way.map((x) => [x.plan, x.months, x.amount, x.currency]), [['growth', 3, 15000, 'ETB']]); assert.ok(!JSON.stringify(mine).includes('Transfer 77'));
  // No email of the free trial reaches somebody who pays.
  s.clock.t = o.account().trial_ends_at - DAY; s.app.jobs.trialMail(); s.app.tips.work(); assert.deepEqual((await fresh()).map((m) => m.to[0]).filter((x) => x !== 'boss@example.com'), []);
  // Reminders 7 days and 1 day before, and when it has ended. The app's owner hears once.
  const end = now().handEnds, look = async (ms) => { s.clock.t = end + ms; s.app.hands.work(); s.app.hands.work(); return (await fresh()).map((m) => [m.to[0], m.subject]); };
  assert.deepEqual(await look(-8 * DAY), []); assert.deepEqual(await look(-7 * DAY + 1), [['o@example.com', 'Your Growth plan ends on 21 Mar 2027'], ['boss@example.com', 'o@example.com: the plan ends on 21 Mar 2027']]); assert.deepEqual(await look(-3 * DAY), []); assert.match((await o.get('/app/billing')).html, /action="\/app\/billing\/buy|Paid plans are not open yet/); assert.deepEqual(await look(-DAY + 1), [['o@example.com', 'Your Growth plan ends on 21 Mar 2027']]);
  assert.equal(now().key, 'growth'); assert.deepEqual(await look(1), [['o@example.com', 'Your Growth plan has ended']]); assert.equal(now().active, false); assert.deepEqual(await look(60 * DAY), []); assert.match((await o.get(o.at(''))).html, /Your plan has ended, so the chat passes every question to you/); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'passed');
});
test('the next months wait in line, and there is no gap between two plans', async (t) => {
  const { s, boss, o, id } = await start(t), now = () => entitlement(o.account(), s.clock.t); await add(boss, id); await add(boss, id, { months: '2' }); assert.equal(day(now().handEnds), '2027-03-21'); assert.equal(day(s.db.get('SELECT ends_at e FROM hand_plans WHERE id=1').e), '2027-01-21');
  await add(boss, id, { plan: 'pro', months: '1' }); assert.equal(now().key, 'starter', 'another plan begins after this one'); const change = now().handEnds; let seen = (await s.mails()).length;
  for (const ms of [-1, 0, 1, 59000]) { s.clock.t = change + ms; assert.equal(now().key, ms < 0 ? 'starter' : 'pro', String(ms)); assert.equal(now().active, true); } s.app.hands.work(); assert.equal(now().key, 'pro'); assert.equal(day(now().handEnds), '2027-04-21'); assert.equal((await s.mails()).length, seen, 'nobody is told that a plan ends when the next one is paid');
  s.clock.t = now().handEnds - DAY; s.app.hands.work(); assert.ok((await s.mails()).length > seen);
});
test('a plan can be ended early or taken back, and what comes after it moves up', async (t) => {
  const { s, boss, o, id } = await start(t), now = () => entitlement(o.account(), s.clock.t), press = (row, what) => boss.post(`/admin/account/${id}/hand/${row}`, { do: what }); await add(boss, id, { months: '6' }); await add(boss, id, { plan: 'growth', months: '1' });
  s.clock.t += 10 * DAY; assert.equal((await press(1, 'end')).status, 303); assert.equal(now().key, 'growth'); assert.equal(day(now().handEnds), '2027-01-31', 'its full month begins now'); await press(2, 'mistake'); assert.equal(now().key, 'trial'); assert.equal(handOf(o.account(), s.clock.t), null); const before = (await s.mails()).length; s.app.hands.work(); assert.equal((await s.mails()).length, before, 'the owner ended it, so no email says so');
  assert.match((await boss.get(`/admin/account/${id}`)).html, /Ended early on 2026-12-31[^]*|Removed/); assert.equal((await press(99, 'end')).status, 404); assert.equal((await press(1, 'x')).status, 404); await add(boss, id, { months: '1' }); assert.equal(now().key, 'starter');
  // Only an admin gets there, and only for the account in the address.
  assert.equal((await o.post(`/admin/account/${id}/hand`, { plan: 'pro', months: '12', amount: '1', currency: 'ETB', once: once() })).status, 404); const other = await s.owner('p@example.com'); assert.equal((await boss.post(`/admin/account/${other.account().id}/hand/3`, { do: 'end' })).status, 404); assert.equal(now().key, 'starter');
});
test('card and another way: nobody pays twice by mistake, and the larger plan counts', async (t) => {
  const { s, boss, o, id } = await start(t), set = (q) => s.db.run(`UPDATE accounts SET ${q} WHERE id=?`, id), now = () => entitlement(o.account(), s.clock.t); set("plan='starter', plan_status='active', polar_scope='live', polar_subscription_id='s1'"); const r = await add(boss, id); assert.equal(r.status, 422); assert.match(r.html, /pays by card through Polar/); assert.doesNotMatch((await boss.get(`/admin/account/${id}`)).html, /Add a plan/); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 0);
  set("plan_status='none'"); await add(boss, id, { plan: 'growth', months: '2' }); const buy = await o.post('/app/billing/buy/pro', {}); assert.equal(buy.headers.get('location'), '/app/billing', 'no card payment for time that is paid already');
  // A payment that was already on its way still counts.
  set("plan='pro', plan_status='active'"); assert.equal(now().key, 'pro'); set("plan='starter'"); assert.equal(now().key, 'growth'); set("plan='growth', plan_status='past_due', past_due_at=" + s.clock.t); assert.equal(now().active, true); set("plan_status='none'"); assert.equal(now().key, 'growth'); set("plan='pro', plan_status='past_due', past_due_at=1"); assert.equal(now().key, 'growth', 'a card that failed takes nothing away'); assert.match((await o.get('/app/billing')).html, /paid until/);
});
test('what was paid stays in the numbers when an account goes, without a name or a note', async (t) => {
  const { s, boss, o, id } = await start(t); await add(boss, id, { note: 'Sara, transfer 9' }); await o.post('/app/account/delete', { password: 'correct horse battery' }); assert.equal(s.db.get('SELECT count(*) n FROM accounts WHERE id=?', id).n, 0); const r = s.db.get('SELECT * FROM hand_plans'); assert.deepEqual([r.account_id, r.note, r.amount, r.currency], [null, '', 250000, 'ETB']);
});

// ---- What the strict review of Stage 6 found
test('months that are added one by one end like months that are added together', async (t) => {
  const { s, boss, o, id } = await start(t); s.clock.t = Date.parse('2027-01-31T12:00:00Z'); for (let i = 0; i < 3; i++) await add(boss, id); assert.deepEqual(s.db.all('SELECT ends_at e FROM hand_plans ORDER BY id').map((r) => day(r.e)), ['2027-02-28', '2027-03-31', '2027-04-30']); assert.equal(day(o.account().hand_until), '2027-04-30');
  // The first one was a mistake. The rest moves forward, in whole months.
  await boss.post(`/admin/account/${id}/hand/1`, { do: 'mistake' }); assert.equal(day(o.account().hand_until), '2027-03-31'); assert.equal(JSON.parse((await o.get('/app/account/data')).html).account.paid_another_way.length, 2, 'what was a mistake is not in the file of the customer');
});
test('a form that was used already says so, and Admin counts these customers as customers', async (t) => {
  const { s, boss, o, id } = await start(t), key = once(); assert.equal((await add(boss, id, { once: key })).status, 303); assert.equal((await add(boss, id, { once: key })).status, 303); const r = await add(boss, id, { once: key, plan: 'growth', months: '6' }); assert.equal(r.status, 422); assert.match(r.html, /used already, so nothing was added/); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 1);
  const h = (await boss.get('/admin')).html; assert.match(h, /Starter: 1, Growth: 0/); assert.match(h, /<b>0<\/b>on a trial/); assert.match(h, /<td>Starter, until 2027-01-2\d<\/td>/); s.db.run('UPDATE accounts SET free=1 WHERE id=?', id); assert.equal(s.app.numbers.income().customers, 0, 'a free plan is no customer'); assert.ok(o);
});
test('by card and another way at the same time: a payment on its way is seen, the last days go along, and more than that is told', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); s.db.run('UPDATE sessions SET expires_at=expires_at*3'); const who = o.account().external_id, id = o.account().id, sub = (n, plan, end) => ({ id: n, who, product_id: `prod_${plan}`, status: 'active', current_period_start: new Date(s.clock.t).toISOString(), current_period_end: end, cancel_at_period_end: false });
  // The customer has just paid by card, and Polar's message is not here yet.
  await o.post('/app/billing/buy/starter'); p.subs.set('sub_1', sub('sub_1', 'starter', '2027-01-21T09:00:00Z')); const r = await add(boss, id, { plan: 'growth', months: '12' }); assert.equal(r.status, 422); assert.match(r.html, /has just paid by card/); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 0); p.subs.clear(); s.clock.t += 61000; await s.event('subscription.revoked', who);
  // Three days before the end they go on by card. They lose none of these days, and get them once.
  await add(boss, id, { months: '1' }); const end = o.account().hand_until; s.clock.t = end - 3 * DAY; let h = (await o.get('/app/billing')).html; assert.match(h, /The days you have left are added to it/); p.subs.set('sub_2', sub('sub_2', 'starter', '2027-02-18T09:00:00.000Z')); await s.event('subscription.created', who);
  p.lost = true; await s.app.hands.credit(); s.clock.t += 3600001; await s.app.hands.credit(); await s.app.hands.credit(); assert.equal(p.moves, 1); assert.equal(p.subs.get('sub_2').current_period_end, '2027-02-21T09:00:00.000Z'); assert.equal(day(o.account().plan_period_end), '2027-02-21'); assert.equal(s.db.get('SELECT done FROM credits').done, 1); assert.ok(!s.app.alerts.open().some((a) => a.kind === 'twice'));
  // Much time is left: the app's owner hears it, and the customer sees both.
  p.subs.clear(); await s.event('subscription.revoked', who); await add(boss, id, { plan: 'pro', months: '12' }); p.subs.set('sub_3', sub('sub_3', 'starter', '2027-03-18T09:00:00Z')); await s.event('subscription.created', who); await s.app.hands.credit(); await s.app.hands.credit(); assert.equal(p.moves, 1); assert.match(s.app.alerts.open().find((a) => a.kind === 'twice').detail, /owner@example\.com: Starter by card/); h = (await o.get('/app/billing')).html; assert.match(h, /After that you have Pro, until/); s.clock.t = end + 60000; s.app.hands.work(); h = (await o.get('/app/billing')).html; assert.match(h, /You also pay by card for Starter, \$19 a month/); assert.match(h, /<b>Pro<\/b>/);
});
test('what comes next stands on the plan page, and nothing there leads nowhere', async (t) => {
  const { s, boss, o, id } = await start(t); s.app.billing.ready = () => true; s.db.run('UPDATE sessions SET expires_at=expires_at*3'); await add(boss, id); await add(boss, id, { plan: 'pro', months: '12' }); let h = (await o.get('/app/billing')).html; assert.match(h, /After that you have Pro, until/); assert.doesNotMatch(h, /and then ends by itself/); s.clock.t = o.account().hand_until - DAY; h = (await o.get('/app/billing')).html; assert.doesNotMatch(h, /action="\/app\/billing\/buy/); assert.match(h, /To change your plan before that, write to/);
});
