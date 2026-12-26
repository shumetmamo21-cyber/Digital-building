// Paying for the app itself by telebirr or bank transfer. No plan may start before the app's owner says that the money came.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { costTest, startApp } from './helpers.js';
import { openDb } from '../src/db.js';
import { entitlement } from '../src/plans.js';

const DAY = 24 * 3600000, PW = 'correct horse battery';
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii Shop', bank0: 'Commercial Bank of Ethiopia', number0: '1000 1234 5678 9', name0: 'Yuii Shop', rate: '150', price_starter: '2,900', price_growth: '5900', price_pro: '', password: PW };
const start = async (t, { set = {}, setUp = true, ...more } = {}) => {
  const s = await startApp({ env: { SUPPORT_EMAIL: 'help@example.com' }, ...more }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('o@example.com');
  s.app.ai.name = 'fake'; costTest(s, 0.1); let seen = (await s.mails()).length;
  if (setUp) { const r = await boss.post('/admin/transfers', { ...SET, ...set }); assert.equal(r.status, 303, r.html); }
  const mails = async () => { const all = await s.mails(), out = all.slice(seen); seen = all.length; return out; }; await mails();
  return { s, boss, o, mails, now: (x = o) => entitlement(x.account(), s.clock.t), rows: () => s.db.all('SELECT * FROM transfers ORDER BY id') };
};
const at = '/app/billing/transfer', pay = (o, v = {}) => o.post(at, { plan: 'starter', months: '3', seen: '870000', ref: 'DAB1XY9Z2K', ...v });

test('it is off until the app\'s owner fills it in, and only they can', async (t) => {
  const { s, boss, o, mails } = await start(t, { setUp: false });
  assert.ok(!/telebirr/.test((await o.get('/app/billing')).html)); assert.equal((await o.get(at)).status, 303); assert.equal((await pay(o)).status, 303); assert.equal(s.db.get('SELECT count(*) n FROM transfers').n, 0);
  for (const r of [await o.get('/admin/transfers'), await o.post('/admin/transfers', SET), await o.post('/admin/transfers/1', { do: 'received' }), await s.browser().get('/admin/transfers')]) assert.equal(r.status, 404);
  assert.match((await boss.get('/admin/transfers')).html, /No payment waits/);
  const bad = async (v, re) => { const r = await boss.post('/admin/transfers', { ...SET, ...v }); assert.equal(r.status, 422, JSON.stringify(v)); assert.match(r.html, re); assert.equal(s.app.transfers.open, false); };
  await bad({ password: 'wrong' }, /Nothing was changed/); await bad({ telebirr: '12' }, /check the telebirr number/); await bad({ number0: '4242 4242 4242 4242' }, /number of a bank card/); await bad({ price_starter: 'much' }, /as a number, such as 2900/); await bad({ price_starter: '-5' }, /as a number/); await bad({ rate: 'x' }, /as a number, such as 150/);
  await bad({ telebirr: '', telebirrName: '', bank0: '', number0: '', name0: '' }, /before you switch this on/); await bad({ price_starter: '', price_growth: '' }, /at least one plan/); await bad({ rate: '' }, /what one US dollar costs in birr/);
  // The rule of 40% holds in birr as well: $19 at 150 birr is 2,850 birr, and a tenth of it is what the AI costs.
  await bad({ price_starter: '600', price_growth: '' }, /at full use, the AI takes 48% of it/);
  await mails(); assert.equal((await boss.post('/admin/transfers', SET)).status, 303); const [m] = await mails(); assert.equal(m.to[0], 'boss@example.com'); assert.match(m.subject, /how shops pay you was changed/); assert.ok(!/1000 1234 5678/.test(m.text) && /…6789/.test(m.text)); assert.deepEqual(s.app.transfers.plans(), ['starter', 'growth']);
  // A plan that goes off sale, or an AI that costs more, takes it away here too.
  s.app.sale.set('growth', false); assert.deepEqual(s.app.transfers.plans(), ['starter']); costTest(s, 0.5); assert.deepEqual(s.app.transfers.plans(), []); assert.equal((await o.get(at)).status, 303);
  costTest(s, 0.1); await boss.post('/admin/transfers', { ...SET, on: '' }); assert.equal(s.app.transfers.open, false); assert.equal(s.app.transfers.get().price.starter, 290000, 'what was typed stays');
});
test('from the plan page to a plan: nothing starts before "Received", and one payment gives one plan', async (t) => {
  const { s, boss, o, mails, now, rows } = await start(t);
  const plan = (await o.get('/app/billing')).html; assert.match(plan, /Pay by telebirr or bank/); assert.ok(!plan.includes('No card that works abroad')); assert.ok(!plan.includes('0911'), 'the numbers stand only on the page for paying');
  const page = (await o.get(`${at}?plan=starter&months=3`)).html; assert.match(page, /8,700 birr/); assert.match(page, /telebirr: \+251911223344 \(Yuii Shop\)|telebirr: 0911/); assert.match(page, /Commercial Bank of Ethiopia/); assert.equal((page.match(/class="go"/g) || []).length, 1); assert.ok(!page.includes('value="pro"'), 'a plan without a price is not offered');
  // What a form can't do: another amount, another plan, a length that is not offered, a secret.
  for (const [v, re] of [[{ seen: '1' }, /price has changed/], [{ plan: 'pro', seen: '0' }, /pick a plan/], [{ plan: 'trial' }, /pick a plan/], [{ months: '2', seen: '580000' }, /pick a plan/], [{ months: '-3' }, /pick a plan/], [{ ref: '1234' }, /secret code/], [{ ref: '4242 4242 4242 4242' }, /secret code/], [{ ref: 'my pin is 123456' }, /secret code/], [{ ref: '' }, /check the number/], [{ ref: '<script>alert(1)</script>' }, /check the number/]]) { const r = await pay(o, v); assert.equal(r.status, 422, JSON.stringify(v)); assert.match(r.html, re, JSON.stringify(v)); assert.ok(!r.html.includes('<script>alert') && !r.html.includes('4242 4242') && !r.html.includes('my pin')); }
  assert.equal(rows().length, 0); await mails();
  assert.equal((await pay(o)).status, 303); await pay(o); await pay(o, { ref: 'OTHER12345' }); assert.equal(rows().length, 1); assert.deepEqual([rows()[0].amount, rows()[0].currency, rows()[0].months, rows()[0].status, rows()[0].ref], [870000, 'ETB', 3, 'waiting', 'DAB1XY9Z2K']);
  assert.equal(now().key, 'trial'); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 0);
  const told = await mails(); assert.deepEqual(told.map((m) => m.to[0]), ['boss@example.com']); assert.match(told[0].subject, /o@example\.com says they paid 8,700 birr/); assert.match(told[0].text, /DAB1XY9Z2K/); assert.match(told[0].text, /not before/);
  assert.match((await o.get(at)).html, /We are looking for your payment/); assert.match((await o.get('/app/billing')).html, /We are looking for your payment/); assert.match((await boss.get('/admin')).html, /A payment waits for you/);
  const list = (await boss.get('/admin/transfers')).html; assert.match(list, /DAB1XY9Z2K/); assert.match(list, /Received/);
  // Two presses at the same moment, and a third later.
  const id = rows()[0].id, both = await Promise.all([boss.post(`/admin/transfers/${id}`, { do: 'received' }), boss.post(`/admin/transfers/${id}`, { do: 'received' })]); assert.deepEqual(both.map((r) => r.status).sort(), [303, 422]); assert.match((await boss.post(`/admin/transfers/${id}`, { do: 'received' })).html, /no longer waiting/); assert.equal((await boss.post(`/admin/transfers/${id}`, { do: 'refused' })).status, 422);
  const got = s.db.all('SELECT * FROM hand_plans'); assert.equal(got.length, 1); assert.deepEqual([got[0].plan, got[0].months, got[0].amount, got[0].currency, got[0].reason], ['starter', 3, 870000, 'ETB', 'paid']); assert.equal(now().key, 'starter'); assert.equal(new Date(now().handEnds).toISOString().slice(0, 10), '2027-03-21');
  assert.equal(s.app.payers.count(), 1); assert.deepEqual((await mails()).map((m) => m.subject), ['Your Starter plan is active']); assert.ok(!/A payment waits/.test((await boss.get('/admin')).html));
  // More time comes after the time that runs.
  assert.match((await o.get(at)).html, /You have a plan until 21 Mar 2027/); await pay(o, { months: '1', seen: '290000', ref: 'SECOND77' }); await boss.post(`/admin/transfers/${rows()[1].id}`, { do: 'received' }); assert.equal(new Date(now().handEnds).toISOString().slice(0, 10), '2027-04-21');
  assert.deepEqual(JSON.parse((await o.get('/app/account/data')).html).account.paid_by_transfer.map((x) => [x.amount, x.number, x.state]), [[8700, 'DAB1XY9Z2K', 'received'], [2900, 'SECOND77', 'received']]);
  assert.equal((await boss.post('/admin/transfers/99', { do: 'received' })).status, 404); assert.equal((await boss.post(`/admin/transfers/${id}`, { do: 'other' })).status, 404);
});
test('a payment that is not there, a number with a mistake, and one number for two payments', async (t) => {
  const { s, boss, o, mails, now, rows } = await start(t);
  await pay(o); await mails(); assert.equal((await o.post(`${at}/number`, { ref: '123' })).status, 422); assert.equal((await o.post(`${at}/number`, { ref: 'dab-1xy 9z2k' })).status, 303); assert.equal(rows()[0].ref, 'dab-1xy 9z2k'); assert.match((await mails())[0].subject, /corrected the number/);
  await boss.post(`/admin/transfers/${rows()[0].id}`, { do: 'refused' }); assert.equal(now().key, 'trial'); const [m] = await mails(); assert.equal(m.to[0], 'o@example.com'); assert.match(m.text, /could not find it/); assert.match(m.text, /help@example\.com/); assert.match((await o.get(at)).html, /could not find the payment with the number/); assert.match((await o.get('/app/billing')).html, /could not find the payment/);
  await pay(o, { ref: 'DAB1XY9Z2K' }); const p = await s.owner('p@example.com'); await pay(p, { ref: 'dab 1xy9z2k' }); const list = (await boss.get('/admin/transfers')).html; assert.match(list, /The same number was sent before: o@example\.com/); assert.ok(!(await p.get(at)).html.includes('o@example.com'), 'no customer hears of another one');
  // Nobody can touch the payment of somebody else, and taking it back leaves nothing waiting.
  await p.post(`${at}/back`, {}); assert.deepEqual(rows().map((r) => r.status), ['refused', 'waiting', 'back']); await p.post(`${at}/number`, { ref: 'STOLEN999' }); assert.equal(rows()[1].ref, 'DAB1XY9Z2K'); assert.equal((await boss.post(`/admin/transfers/${rows()[2].id}`, { do: 'received' })).status, 422); assert.equal(now(p).key, 'trial');
  // Many tries and many corrections don't flood anybody.
  await mails(); for (let i = 0; i < 22; i++) await o.post(`${at}/number`, { ref: `NUMBER${i}00` }); assert.ok((await mails()).length <= 6);
});
test('a card, a free plan, too many shops and a deleted account', async (t) => {
  const { s, boss, o, rows, now } = await start(t); const id = o.account().id;
  await pay(o); s.db.run("UPDATE accounts SET plan='growth', plan_status='active', polar_scope='live' WHERE id=?", id); const r = await boss.post(`/admin/transfers/${rows()[0].id}`, { do: 'received' }); assert.equal(r.status, 422); assert.match(r.html, /pays by card now/); assert.equal(rows()[0].status, 'waiting'); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 0);
  s.db.run("UPDATE accounts SET plan='trial', plan_status='none', polar_scope=NULL, free=1 WHERE id=?", id); assert.match((await boss.post(`/admin/transfers/${rows()[0].id}`, { do: 'received' })).html, /free plan/); s.db.run('UPDATE accounts SET free=0 WHERE id=?', id); await o.post(`${at}/back`, {});
  s.db.run("INSERT INTO shops(account_id,key,name,timezone,created_at) SELECT account_id,'second','Second',timezone,created_at FROM shops WHERE account_id=?", id); assert.equal((await pay(o)).status, 422); assert.match((await o.get(at)).html, /includes 1 shop, and you have 2/); assert.equal((await pay(o, { plan: 'growth', months: '1', seen: '590000' })).status, 303);
  s.db.run('DELETE FROM accounts WHERE id=?', id); assert.deepEqual([rows().at(-1).ref, rows().at(-1).account_id, rows().at(-1).amount], ['', null, 590000]); assert.match((await boss.get('/admin/transfers')).html, /an account that is deleted now/); assert.match((await boss.post(`/admin/transfers/${rows().at(-1).id}`, { do: 'received' })).html, /account is deleted/); assert.equal((await boss.post(`/admin/transfers/${rows().at(-1).id}`, { do: 'refused' })).status, 303); assert.equal(s.app.transfers.count(), 0); void now;
});
test('a payment that waits is told again, a price that changes is never charged in silence, and the reminders name this way', async (t) => {
  const { s, boss, o, mails, rows } = await start(t);
  await boss.post('/admin/transfers', { ...SET, price_starter: '3100' }); assert.equal((await pay(o)).status, 422); await pay(o, { seen: '930000' }); await boss.post('/admin/transfers', { ...SET, price_starter: '4000' }); assert.equal(rows()[0].amount, 930000, 'what was agreed stays'); await mails();
  s.app.transfers.work(); assert.equal((await mails()).length, 0); s.clock.t += DAY + 1; s.app.transfers.work(); s.app.transfers.work(); assert.deepEqual((await mails()).map((m) => [m.to[0], /waits for you/.test(m.subject)]), [['boss@example.com', true]]); await boss.post(`/admin/transfers/${rows()[0].id}`, { do: 'received' }); s.app.transfers.work(); assert.equal(s.app.alerts.open().filter((a) => a.kind === 'transfer').length, 0);
  await mails(); s.clock.t = o.account().hand_until - 7 * DAY + 1; s.app.hands.work(); const m = await mails(); assert.match(m.find((x) => x.to[0] === 'o@example.com').text, /pay by telebirr or bank on this page/); assert.match(m.find((x) => x.to[0] === 'boss@example.com').text, /you hear of it/);
});
test('older data opens, and an older version still works with the new table', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shop-app-')), 'a.db'); let db = openDb(file, 21); db.run("INSERT INTO accounts(id,email,pass_hash,external_id,trial_ends_at,created_at) VALUES(1,'a@b.c','x','e',1,1)"); db.close(); db = openDb(file);
  assert.equal(db.get('PRAGMA user_version').user_version >= 22, true); db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,ref,made_at) VALUES(1,'starter',1,5,'ETB','AB12345',1)"); assert.throws(() => db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,made_at) VALUES(1,'starter',1,5,'ETB',1)"), /UNIQUE/); db.close();
  db = openDb(file, 21); db.run('DELETE FROM accounts WHERE id=1'); assert.deepEqual({ ...db.get('SELECT ref, account_id a FROM transfers') }, { ref: '', a: null }); db.close();
});
