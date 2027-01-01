// A larger plan in the place of the one that runs, the page about each payment, the emails when a trial has ended, a failed card, and an app without cards.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { costTest, secondTest, startApp } from './helpers.js';
import { entitlement } from '../src/plans.js';
import { withLang } from '../src/i18n.js';

const DAY = 86400000, PW = 'correct horse battery', at = '/app/billing/transfer';
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii Shop', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '15000', password: PW };
const start = async (t, { set = {}, setUp = true, env = {}, ...more } = {}) => {
  const s = await startApp({ env: { SUPPORT_EMAIL: 'help@example.com', COMPANY_NAME: 'Yuii Software', LEGAL_COUNTRY: 'Ethiopia', ...env }, ...more }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('o@example.com');
  s.db.run('UPDATE sessions SET expires_at=expires_at*3'); s.app.ai.name = 'fake'; costTest(s, 0.1); if (setUp) assert.equal((await boss.post('/admin/transfers', { ...SET, ...set })).status, 303);
  let seen = (await s.mails()).length; const mails = async () => { const all = await s.mails(), out = all.slice(seen); seen = all.length; return out; };
  return { s, boss, o, mails, now: (x = o) => entitlement(x.account(), s.clock.t), rows: () => s.db.all('SELECT * FROM transfers ORDER BY id'), hand: () => s.db.all('SELECT * FROM hand_plans ORDER BY id') };
};
const quote = (h) => /name="quote" value="([^"]+)"/.exec(h)?.[1] || 'none';
const page = async (o, plan, months = 1, now = true) => (await o.get(`${at}?plan=${plan}&months=${months}${now ? '&start=now' : ''}`)).html;
let ref = 1000;
const pay = async (o, q) => { const r = await o.post(at, { quote: q, ref: `DAB1XY${ref++}` }); assert.equal(r.status, 303, /data-said[^]*?<\/div>/.exec(r.html)?.[0]); };
const receive = async (s, boss) => { const w = s.db.get("SELECT * FROM transfers WHERE status='waiting'"); const r = await boss.post(`/admin/transfers/${w.id}`, { do: 'received', ref: w.ref }); assert.equal(r.status, 303, r.html); };
const buy = async (s, boss, o, plan, months, now) => { await pay(o, quote(await page(o, plan, months, now))); await receive(s, boss); };
const date = (ms) => new Date(ms).toISOString().slice(0, 10);

test('somebody whose answers are used up changes to a larger plan now, and pays only what is missing', async (t) => {
  const { s, boss, o, mails, now, rows, hand } = await start(t); await buy(s, boss, o, 'starter', 1, false); await mails(); s.clock.t += 3 * DAY; const id = o.account().id;
  // January has 31 days, so 21 December to 21 January is 31 days, and 28 of them are left.
  const worth = Math.floor((290000 * 28) / 31), due = Math.floor((590000 - worth) / 100) * 100;
  s.db.run("INSERT INTO usage(account_id,month,answers) VALUES(?,'2026-12',1000) ON CONFLICT DO UPDATE SET answers=1000", id); const plan = (await o.get('/app/billing')).html; assert.match(plan, /plan=growth&(?:amp;)?start=now/); assert.match(plan, /Do you want a larger plan/);
  // Without the choice, the page works as before and offers it.
  const plain = await page(o, 'growth', 1, false); assert.match(plain, /added after it/); assert.match(plain, /Change now/); assert.match(plain, /5,900 birr/);
  const h = await page(o, 'growth'); assert.match(h, /28 days are left/); assert.ok(h.includes(`${(due / 100).toLocaleString('en-US')} birr`), 'the amount to pay'); assert.match(h, /Starter ends then/); assert.equal((h.match(/class="go"/g) || []).length, 1);
  await pay(o, quote(h)); assert.deepEqual([rows()[1].amount, rows()[1].credit, rows()[1].less, rows()[1].swap], [due, worth, 0, String(hand()[0].id)]); assert.equal(now().key, 'starter', 'nothing starts before the money is there'); assert.match((await o.get(at)).html, /the one that you have now ends then/);
  const told = (await mails()).find((m) => m.to[0] === 'boss@example.com'); assert.match(told.text, /takes the place of the plan/); assert.match((await boss.get('/admin/transfers')).html, /takes the place of the plan/);
  s.clock.t += DAY; await receive(s, boss); assert.equal(now().key, 'growth'); assert.equal(date(now().handEnds), '2027-01-25'); assert.equal(s.app.hands.then(id), null); assert.deepEqual([hand()[0].ended_at, hand()[1].credit, hand()[1].cut], [s.clock.t, worth, 0]);
  const m = (await mails()).find((x) => x.to[0] === 'o@example.com'); assert.match(m.subject, /Your Growth plan is active/); assert.match(m.text, /takes the place of your Starter plan/); assert.ok(m.text.includes(`Amount: ${(due / 100).toLocaleString('en-US')} birr`));
  assert.equal(s.app.numbers.income().list.find((x) => x.currency === 'ETB').n, due + worth, 'a month of Growth counts whole');
  // Up once more, from what was really paid for both.
  const up = s.app.transfers.change(o.account(), 'pro', 1); assert.equal(up.worth, due + worth, 'nothing was used of it yet'); assert.equal(s.app.transfers.change(o.account(), 'starter', 1), null, 'a smaller plan comes after'); assert.match(await page(o, 'starter'), /smaller than what you have now/);
});
test('a mistake gives back the plan that ended for it, and what was paid by hand in another money is settled together', async (t) => {
  const { s, boss, o, now, hand } = await start(t); await buy(s, boss, o, 'starter', 3, false); const until = now().handEnds, id = o.account().id; s.clock.t += 5 * DAY; await buy(s, boss, o, 'growth', 3, true); assert.equal(now().key, 'growth');
  await boss.post(`/admin/account/${id}/hand/${hand()[1].id}`, { do: 'mistake' }); assert.deepEqual([now().key, now().handEnds, s.app.payers.count()], ['starter', until, 1]);
  const p = await s.owner('p@example.com'); s.app.hands.give(p.account(), { plan: 'starter', months: 1, amount: 1900, currency: 'USD', once: 'by-hand-1' }); const h = await page(p, 'growth'); assert.match(h, /Write to help@example\.com, and we change it together/); assert.doesNotMatch(h, /Change now/); assert.match(h, /added after it/); assert.equal(s.app.transfers.change(p.account(), 'growth', 1).no, 'unclear');
  // A free month is worth nothing, and gives way.
  const f = await s.owner('f@example.com'); s.app.hands.give(f.account(), { plan: 'starter', months: 1, amount: 0, currency: 'USD', once: 'invite-9', reason: 'invite' }); assert.match(await page(f, 'growth'), /your free month ends then/); await buy(s, boss, f, 'growth', 1, true); assert.equal(now(f).key, 'growth'); assert.equal(s.db.get("SELECT amount FROM transfers ORDER BY id DESC").amount, 590000);
});
test('a plan that has more left than the new time costs, and time that waits behind it', async (t) => {
  const { s, boss, o, now, hand } = await start(t); await buy(s, boss, o, 'starter', 6, false); await buy(s, boss, o, 'starter', 3, false); await buy(s, boss, o, 'growth', 1, false); assert.equal(hand().length, 3);
  const h = await page(o, 'growth', 1); assert.match(h, /pick a longer time above/); assert.match(h, /Pay this amount/); const c = s.app.transfers.change(o.account(), 'growth', 6); assert.equal(c.worth, 9 * 290000, 'both times of Starter count'); assert.equal(c.pay, 6 * 590000 - 9 * 290000);
  await buy(s, boss, o, 'growth', 6, true); assert.equal(now().key, 'growth'); assert.equal(date(now().handEnds), '2027-07-21', 'six months now, and the month that was paid before comes behind'); assert.equal(hand().filter((r) => r.ended_at).length, 2);
});
test('a number that is sent late takes nothing that was used up: the new plan ends earlier, and the amount holds', async (t) => {
  const { s, boss, o, now, rows } = await start(t); await buy(s, boss, o, 'starter', 1, false); const q = quote(await page(o, 'growth')), first = rows()[0].id; s.clock.t += 20 * 3600000; const next = s.app.transfers.readQuote(o.account(), q); assert.equal(next.credit, 290000);
  // Two days before Starter ends, with the page of the first day.
  s.clock.t = o.account().hand_until - 2 * DAY; await boss.post('/admin/transfers', { ...SET, price_growth: '7000' }); await pay(o, q); const w = rows().find((r) => r.id !== first); assert.equal(w.amount, 300000, 'nobody pays another amount than they were told'); const two = Math.floor((290000 * 2) / 31); assert.equal(w.less, 290000 - two);
  await receive(s, boss); const days = (now().handEnds - s.clock.t) / DAY; assert.equal(now().key, 'growth'); assert.ok(Math.abs(days - 31 * ((300000 + two) / 590000)) < 0.01, `${days} days`);
  // The same page twice buys no second month for the part of a price.
  s.clock.t += 1000; const before = now().handEnds; await pay(o, q); await receive(s, boss); assert.ok((now().handEnds - before) / DAY < 31 * (300000 / 590000) + 0.6); s.app.hands.settle(o.account().id); assert.ok((now().handEnds - before) / DAY < 16.5, 'also after the times were put in order again');
});
test('going up and down gives nobody a plan for less than it is worth', async (t) => {
  const { s, boss, o } = await start(t), rate = { starter: 290000, growth: 590000, pro: 1500000 }, id = o.account().id; let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  let paid = 0, got = 0, from = s.clock.t;
  const used = () => { for (const r of s.db.all('SELECT * FROM hand_plans WHERE account_id=?', id)) { const a = Math.max(from, r.starts_at), b = Math.min(s.clock.t, r.ended_at || r.ends_at); if (b > a) got += (rate[r.plan] * r.months * (b - a)) / (s.app.hands.worth({ ...r, amount: 0, credit: 0 }, r.starts_at).left * DAY); } from = s.clock.t; };
  let ups = 0;
  for (let i = 0; i < 90; i++) {
    const k = ['starter', 'growth', 'pro'][rnd(3)], n = [1, 3, 6][rnd(3)], c = s.app.transfers.change(o.account(), k, n), now = !!c && !c.no; if (s.app.transfers.tooFar(o.account()) && !now) { s.clock.t += 40 * DAY; used(); continue; }
    const q = s.app.transfers.quote(o.account(), k, n, now ? c.pay : rate[k] * n, now ? c.worth : null), before = s.app.transfers.send(o.account(), { quote: q, ref: `LOOP${i}ABCD` }); assert.ok(!before.error, before.error); used(); paid += before.amount; if (now) ups++;
    assert.equal((await s.app.transfers.received(before.id, before.ref)).status, 'received'); s.clock.t += rnd(50 * DAY); used(); s.app.hands.settle(id);
  }
  s.clock.t += 800 * DAY; used(); assert.ok(ups > 5, `${ups} times up`);
  // One day of the old plan at most for each change, because the day of today counts whole, and one birr for the rounding.
  const slack = ups * (590000 / 28 + 100); assert.ok(got <= paid + slack, `${got} of ${paid}`); assert.ok(got >= paid - 91 * 100, `never against the shop: ${got} of ${paid}`); void boss;
});
test('each payment has a page to print and an email that says all of it, and only its own account opens it', async (t) => {
  const { s, boss, o, mails, hand } = await start(t); await buy(s, boss, o, 'starter', 3, false); const m = (await mails()).find((x) => x.to[0] === 'o@example.com'), id = hand()[0].id, num = s.db.get('SELECT ref FROM transfers').ref;
  for (const x of ['Amount: 8,700 birr', `Number of the payment: ${num}`, 'Plan: Starter, 3 months', 'First day: 21 Dec 2026', 'Last day: 21 Mar 2027', 'Paid to: Yuii Software, Ethiopia', 'not a tax receipt', `/app/billing/paid/${id}`]) assert.ok(m.text.includes(x), `${x}\n${m.text}`); assert.ok(!/Tax number/.test(m.text));
  const list = (await o.get('/app/billing')).html; assert.match(list, /What you paid/); assert.ok(list.includes(`href="/app/billing/paid/${id}"`)); const h = (await o.get(`/app/billing/paid/${id}`)).html; assert.match(h, /8,700 birr/); assert.match(h, /not a tax receipt/); assert.match(h, /data-print/); assert.ok(h.includes('o@example.com') && h.includes(num));
  const p = await s.owner('p@example.com'); assert.equal((await p.get(`/app/billing/paid/${id}`)).status, 404); assert.equal((await s.browser().get(`/app/billing/paid/${id}`)).status, 303); assert.doesNotMatch((await p.get('/app/billing')).html, /What you paid/);
  // The number for the tax stands there once it is written, and is escaped. A payment by hand has a page too, without the private note.
  await boss.post('/admin/transfers', { ...SET, tax: '0012345 <b>' }); assert.match((await boss.get('/admin/transfers')).html, /value="0012345 &lt;b&gt;"/); assert.match((await o.get(`/app/billing/paid/${id}`)).html, /Tax number<\/dt><dd dir="auto">0012345 &lt;b&gt;/);
  await boss.post(`/admin/account/${p.account().id}/hand`, { plan: 'growth', months: '2', amount: '78', currency: 'USD', note: 'a secret note', once: 'handhandhand' }); const own = hand()[1].id, x = (await p.get(`/app/billing/paid/${own}`)).html; assert.match(x, /\$78/); assert.ok(!x.includes('secret note') && !/Number of the payment/.test(x)); assert.ok(!(await mails()).some((y) => y.to[0] === 'p@example.com' && /secret note/.test(y.text)));
  // A free month and a mistake are no payments.
  s.app.hands.give(p.account(), { plan: 'growth', months: 1, amount: 0, currency: 'USD', once: 'invite-5', reason: 'invite' }); assert.equal((await p.get(`/app/billing/paid/${hand()[2].id}`)).status, 404); await boss.post(`/admin/account/${p.account().id}/hand/${own}`, { do: 'mistake' }); assert.equal((await p.get(`/app/billing/paid/${own}`)).status, 404);
  for (const l of ['am', 'om']) { s.db.run('UPDATE accounts SET lang=? WHERE id=?', l, o.account().id); const y = (await o.get(`/app/billing/paid/${id}`)).html; assert.doesNotMatch(y, /Amount|First day|tax receipt/); }
});
test('when the trial has ended: one email then, one a week later, and no more', async (t) => {
  const { s, o, mails } = await start(t), id = o.account().id, own = async () => (await mails()).filter((m) => m.to[0] === 'o@example.com' && /trial has ended|answer by itself/.test(m.subject)), run = () => s.app.jobs.trialOverMail();
  const c = s.db.run("INSERT INTO chats(shop_id,token_hash,is_test,created_at,last_at) VALUES(?,'x',0,?,?)", o.shopId, s.clock.t, s.clock.t).lastInsertRowid; for (let i = 0; i < 3; i++) s.db.run("INSERT INTO messages(chat_id,role,body,status,created_at) VALUES(?,'bot','x','answered',?)", c, s.clock.t);
  s.clock.t = o.account().trial_ends_at - 1000; run(); assert.equal((await own()).length, 0); s.clock.t += 2000; run(); run(); const [m, more] = await own(); assert.equal(more, undefined); assert.match(m.subject, /Your free trial has ended/); assert.match(m.text, /the chat answered 3 questions/); assert.match(m.text, /can't send orders/); assert.match(m.text, /\/app\/billing/); assert.match(m.text, /\/emails\/off\?/); assert.ok(m.headers['List-Unsubscribe']);
  s.clock.t += 6 * DAY; run(); assert.equal((await own()).length, 0); s.db.run("INSERT INTO questions(shop_id,body,norm,reason,created_at) VALUES(?,'a','a','ended',?)", o.shopId, s.clock.t); s.clock.t += DAY; run(); run(); const [w, no] = await own(); assert.equal(no, undefined); assert.match(w.text, /one question came to you/); assert.match(w.text, /last email about this/); s.clock.t += 2 * DAY; run(); assert.equal((await own()).length, 0);
  // At night it waits for the morning. In the language of the account.
  const n = await s.owner('n@example.com'); s.db.run("UPDATE accounts SET lang='om' WHERE id=?", n.account().id); s.clock.t = Math.ceil(n.account().trial_ends_at / DAY) * DAY; await mails(); run(); assert.equal((await mails()).length, 0); s.clock.t += 8 * 3600000; run(); const [om] = await mails(); assert.match(om.subject, /xumurameera/); void id;
});
test('no email about the trial for whoever paid, switched such mail off, or had a trial before', async (t) => {
  const { s, boss, mails } = await start(t), a = await s.owner('a@example.com'), b = await s.owner('b@example.com'), c = await s.owner('c@example.com'), d = await s.owner('d@example.com'), e = await s.owner('e@example.com');
  await buy(s, boss, a, 'starter', 1, false); await b.post('/app/account/tips', {}); s.db.run("UPDATE accounts SET plan='starter', plan_status='active', polar_scope='live' WHERE id=?", c.account().id); s.db.run('UPDATE accounts SET trial_ends_at=verified_at WHERE id=?', d.account().id); await pay(e, quote(await page(e, 'starter', 1, false)));
  s.app.jobs.trialOverMail(); s.clock.t = b.account().trial_ends_at + 3600000; await mails(); s.app.jobs.trialOverMail(); assert.deepEqual((await mails()).map((m) => m.to[0]).filter((x) => /^[a-e]@/.test(x)), []);
  // Nobody is asked to pick a plan that nobody can pay.
  const f = await s.owner('f@example.com'); await boss.post('/admin/transfers', { ...SET, on: '' }); s.config.supportEmail = ''; s.clock.t = f.account().trial_ends_at + 3600000; await mails(); s.app.jobs.trialOverMail(); assert.equal((await mails()).length, 0);
});
test('after a failed card, the button to put it right stands there from the first day', async (t) => {
  const { s, o } = await start(t, { setUp: false }), id = o.account().id, set = (x) => { for (const [k, v] of Object.entries(x)) s.db.run(`UPDATE accounts SET ${k}=? WHERE id=?`, v, id); };
  set({ plan: 'starter', plan_status: 'active', polar_scope: 'live', plan_period_end: s.clock.t + 9 * DAY }); let h = (await o.get('/app/billing')).html; assert.ok(!/<button[^>]*>Update your card/.test(h)); assert.match(h, /<button>Cancel, invoices and card/);
  set({ plan_status: 'past_due', past_due_at: s.clock.t }); h = (await o.get('/app/billing')).html; assert.match(h, /<button class="go">Update your card<\/button>/); assert.match(h, /<button>Cancel, invoices and card/); assert.equal((h.match(/class="(?:btn )?go"/g) || []).length, 1);
});
test('telebirr or bank is enough to open the app, and nothing else gets looser', async (t) => {
  const { s, boss } = await start(t, { setUp: false }), has = (re) => s.app.setup.missing().some((x) => re.test(x)); assert.ok(has(/^Connect payments/));
  await boss.post('/admin/transfers', { ...SET, on: '' }); assert.ok(has(/^Connect payments/), 'written down but off is not enough'); await boss.post('/admin/transfers', SET); assert.ok(!has(/payments/)); assert.ok(has(/accuracy test/) && has(/second check/) && has(/terms and privacy/), 'the tests stay'); s.db.run("DELETE FROM settings WHERE name='second_check'");
  assert.equal((await boss.post('/admin/open', { open: 'yes' })).status, 422); assert.equal(s.config.signupsOpen && !s.app.setup.missing().length, false);
  // A plan that costs too much AI for its price, or that is not on sale, opens nothing.
  costTest(s, 0.5); assert.ok(has(/^Connect payments/) && has(/costs too much/)); costTest(s, 0.1); for (const k of ['starter', 'growth', 'pro']) s.app.sale.set(k, false); assert.ok(has(/^Connect payments/) && has(/at least one plan on sale/)); s.app.sale.set('starter', true); assert.ok(!has(/payments/));
  // A Polar that is only for practice still has to become a real one.
  const { ready, status } = s.app.billing; s.app.billing.ready = () => true; s.app.billing.status = () => ({ ...status(), scope: 'sandbox' }); assert.ok(has(/Connect real payments/)); s.app.billing.ready = ready; s.app.billing.status = status; secondTest(s); assert.match((await boss.get('/admin')).html, /Cards are not connected/);
});
test('without cards, the prices are in birr and say how to pay, and with cards everything is as before', async (t) => {
  const { s, o, boss } = await start(t, { set: { price_pro: '' } }), v = s.browser(); let h = (await v.get('/pricing')).html; assert.match(h, /2,900 birr/); assert.match(h, /by telebirr or bank transfer/); assert.match(h, /from abroad, is not possible yet/); assert.ok(!/\$\d|Polar|at checkout/.test(h.replace(/<head>[^]*<\/head>/, '')), 'nothing about cards'); assert.ok(!/<h3>Pro/.test(h), 'a plan that nobody can pay is not shown');
  const front = (await v.get('/')).html; assert.match(front, /5,900 birr/); assert.ok(!/class="price">\$/.test(front)); const plan = (await o.get('/app/billing')).html; assert.doesNotMatch(plan, /billing\/buy|Polar/); assert.match(plan, /from abroad, is not possible yet/); assert.doesNotMatch((await v.get('/guides/plans')).html, /Polar/);
  for (const l of ['am', 'om']) { const x = (await v.get(`/pricing?lang=${l}`)).html; assert.doesNotMatch(x, /You pay in birr|for a month/); }
  await v.get('/pricing?lang=en'); s.app.billing.ready = () => true; h = (await v.get('/pricing')).html; assert.match(h, /\$19/); assert.match(h, /Polar/); assert.match(h, /<p class="price">2,900 birr <small>for a month<\/small><\/p><p class="soft small">Or \$19 a month, by card/, 'the price in birr comes first (B4 of 31 December)'); assert.match((await v.get('/guides/plans')).html, /Polar/); assert.match((await o.get('/app/billing')).html, /billing\/buy\/starter/); s.app.billing.ready = () => false; await boss.post('/admin/transfers', { ...SET, on: '' }); assert.match((await v.get('/pricing')).html, /\$19/); void withLang;
});
