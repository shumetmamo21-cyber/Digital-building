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
const at = '/app/billing/transfer';
// Opens the page like a person, takes the hidden words of its form along, and sends the number.
const quoteOf = async (o, plan = 'starter', months = '3') => /name="quote" value="([^"]+)"/.exec((await o.get(`${at}?plan=${plan}&months=${months}`)).html)?.[1] || 'none';
const pay = async (o, { plan, months, ...v } = {}) => o.post(at, { quote: await quoteOf(o, plan, months), ref: 'DAB1XY9Z2K', ...v });
const decide = (boss, t, what, ref = t.ref) => boss.post(`/admin/transfers/${t.id}`, { do: what, ref });

test('it is off until the app\'s owner fills it in, and only they can', async (t) => {
  const { s, boss, o, mails } = await start(t, { setUp: false });
  assert.ok(!/telebirr/.test((await o.get('/app/billing')).html)); assert.equal((await o.get(at)).status, 303); assert.equal((await pay(o)).status, 303); assert.equal(s.db.get('SELECT count(*) n FROM transfers').n, 0);
  for (const r of [await o.get('/admin/transfers'), await o.post('/admin/transfers', SET), await o.post('/admin/transfers/1', { do: 'received' }), await s.browser().get('/admin/transfers')]) assert.equal(r.status, 404);
  assert.match((await boss.get('/admin/transfers')).html, /No payment waits/);
  const bad = async (v, re) => { const r = await boss.post('/admin/transfers', { ...SET, ...v }); assert.equal(r.status, 422, JSON.stringify(v)); assert.match(r.html, re); assert.equal(s.app.transfers.open, false); };
  await bad({ password: 'wrong' }, /Nothing was changed/); await bad({ telebirr: '12' }, /check the telebirr number/); await bad({ number0: '4242 4242 4242 4242' }, /number of a bank card/); await bad({ price_starter: 'much' }, /as a number, such as 2900/); await bad({ price_starter: '-5' }, /as a number/); await bad({ rate: 'x' }, /how many birr one US dollar costs/i);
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
  const good = await quoteOf(o), other = await quoteOf(await s.owner('q@example.com'));
  for (const [v, re] of [[{ quote: '' }, /open for too long/], [{ quote: good.replace('870000', '100') }, /open for too long/], [{ quote: good.replace('starter', 'pro') }, /open for too long/], [{ quote: good.replace('.3.', '.12.') }, /open for too long/], [{ quote: other }, /open for too long/], [{ ref: 'ДАВ1ХУ9999' }, /check the number/], [{ ref: '1234' }, /secret code/], [{ ref: '4242 4242 4242 4242' }, /secret code/], [{ ref: 'my pin is 123456' }, /secret code/], [{ ref: '' }, /check the number/], [{ ref: '<script>alert(1)</script>' }, /check the number/]]) { const r = await pay(o, v); assert.equal(r.status, 422, JSON.stringify(v)); assert.match(r.html, re, JSON.stringify(v)); assert.ok(!r.html.includes('<script>alert') && !r.html.includes('4242 4242') && !r.html.includes('my pin')); }
  assert.equal(rows().length, 0); await mails();
  assert.equal((await pay(o)).status, 303); await pay(o); await pay(o, { ref: 'OTHER12345' }); assert.equal(rows().length, 1); assert.deepEqual([rows()[0].amount, rows()[0].currency, rows()[0].months, rows()[0].status, rows()[0].ref], [870000, 'ETB', 3, 'waiting', 'DAB1XY9Z2K']);
  assert.equal(now().key, 'trial'); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 0);
  const told = await mails(); assert.deepEqual(told.map((m) => m.to[0]), ['boss@example.com']); assert.match(told[0].subject, /o@example\.com says they paid 8,700 birr/); assert.match(told[0].text, /DAB1XY9Z2K/); assert.match(told[0].text, /not before/);
  assert.match((await o.get(at)).html, /We are looking for your payment/); assert.match((await o.get('/app/billing')).html, /We are looking for your payment/); assert.match((await boss.get('/admin')).html, /A payment waits for you/);
  const list = (await boss.get('/admin/transfers')).html; assert.match(list, /DAB1XY9Z2K/); assert.match(list, /Received/);
  // Two presses at the same moment, and a third later.
  const id = rows()[0].id, both = await Promise.all([decide(boss, rows()[0], 'received'), decide(boss, rows()[0], 'received')]); assert.deepEqual(both.map((r) => r.status).sort(), [303, 422]); assert.match((await decide(boss, rows()[0], 'received')).html, /no longer waiting/); assert.equal((await decide(boss, rows()[0], 'refused')).status, 422);
  const got = s.db.all('SELECT * FROM hand_plans'); assert.equal(got.length, 1); assert.deepEqual([got[0].plan, got[0].months, got[0].amount, got[0].currency, got[0].reason], ['starter', 3, 870000, 'ETB', 'paid']); assert.equal(now().key, 'starter'); assert.equal(new Date(now().handEnds).toISOString().slice(0, 10), '2027-03-21');
  assert.equal(s.app.payers.count(), 1); assert.deepEqual((await mails()).map((m) => m.subject), ['Your Starter plan is active']); assert.ok(!/A payment waits/.test((await boss.get('/admin')).html));
  // More time comes after the time that runs.
  assert.match((await o.get(at)).html, /You have a plan until 21 Mar 2027/); await pay(o, { months: '1', ref: 'SECOND77' }); await decide(boss, rows()[1], 'received'); assert.equal(new Date(now().handEnds).toISOString().slice(0, 10), '2027-04-21');
  assert.deepEqual(JSON.parse((await o.get('/app/account/data')).html).account.paid_by_transfer.map((x) => [x.amount, x.number, x.state]), [[8700, 'DAB1XY9Z2K', 'received'], [2900, 'SECOND77', 'received']]);
  assert.equal((await boss.post('/admin/transfers/99', { do: 'received' })).status, 404); assert.equal((await boss.post(`/admin/transfers/${id}`, { do: 'other' })).status, 404);
});
test('a payment that is not there, a number with a mistake, and one number for two payments', async (t) => {
  const { s, boss, o, mails, now, rows } = await start(t);
  await pay(o); await mails(); assert.equal((await o.post(`${at}/number`, { ref: '123' })).status, 422); assert.equal((await o.post(`${at}/number`, { ref: 'dab-1xy 9z2k' })).status, 303); assert.equal(rows()[0].ref, 'dab-1xy 9z2k'); assert.match((await mails())[0].subject, /corrected the number/);
  await decide(boss, rows()[0], 'refused'); assert.equal(now().key, 'trial'); const [m] = await mails(); assert.equal(m.to[0], 'o@example.com'); assert.match(m.text, /could not find it/); assert.match(m.text, /help@example\.com/); assert.match((await o.get(at)).html, /could not find the payment with the number/); assert.match((await o.get('/app/billing')).html, /could not find the payment/);
  await pay(o, { ref: 'DAB1XY9Z2K' }); const p = await s.owner('p@example.com'); await pay(p, { ref: 'dab 1xy9z2k' }); const list = (await boss.get('/admin/transfers')).html; assert.match(list, /The same number was sent before: o@example\.com/); assert.ok(!(await p.get(at)).html.includes('o@example.com'), 'no customer hears of another one');
  // Nobody can touch the payment of somebody else, and taking it back leaves nothing waiting.
  await p.post(`${at}/back`, {}); assert.deepEqual(rows().map((r) => r.status), ['refused', 'waiting', 'back']); await p.post(`${at}/number`, { ref: 'STOLEN999' }); assert.equal(rows()[1].ref, 'DAB1XY9Z2K'); assert.equal((await decide(boss, rows()[2], 'received')).status, 422); assert.equal(now(p).key, 'trial');
  // Many tries and many corrections don't flood anybody.
  await mails(); for (let i = 0; i < 22; i++) await o.post(`${at}/number`, { ref: `NUMBER${i}00` }); assert.ok((await mails()).length <= 6);
  // After many corrections, a new payment is still told. After five that did not work out in a day, the customer hears that, and nothing is lost in silence.
  s.clock.t += 3600001; await decide(boss, rows()[1], 'refused'); await mails(); await pay(o, { ref: 'REAL123456' }); assert.match((await mails()).find((x) => x.to[0] === 'boss@example.com').text, /REAL123456/);
  for (let i = 0; i < 3; i++) { await o.post(`${at}/back`, {}); await pay(o, { ref: `AGAIN${i}0000` }); } await o.post(`${at}/back`, {}); const no = await pay(o, { ref: 'SIXTH12345' }); assert.equal(no.status, 422); assert.match(no.html, /several payments today/);
});
test('a card, a free plan, too many shops and a deleted account', async (t) => {
  const { s, boss, o, rows, now } = await start(t); const id = o.account().id;
  await pay(o); s.db.run("UPDATE accounts SET plan='growth', plan_status='active', polar_scope='live' WHERE id=?", id); const r = await decide(boss, rows()[0], 'received'); assert.equal(r.status, 422); assert.match(r.html, /pays by card now/); assert.equal(rows()[0].status, 'waiting'); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 0);
  s.db.run("UPDATE accounts SET plan='trial', plan_status='none', polar_scope=NULL, free=1 WHERE id=?", id); assert.match((await decide(boss, rows()[0], 'received')).html, /free plan/); s.db.run('UPDATE accounts SET free=0 WHERE id=?', id); await o.post(`${at}/back`, {});
  s.db.run("INSERT INTO shops(account_id,key,name,timezone,created_at) SELECT account_id,'second','Second',timezone,created_at FROM shops WHERE account_id=?", id); assert.equal((await pay(o)).status, 422); assert.match((await o.get(at)).html, /includes 1 shop, and you have 2/); assert.equal((await pay(o, { plan: 'growth', months: '1' })).status, 303);
  s.db.run('DELETE FROM accounts WHERE id=?', id); assert.deepEqual([rows().at(-1).ref, rows().at(-1).account_id, rows().at(-1).amount], ['', null, 590000]); assert.match((await boss.get('/admin/transfers')).html, /an account that is deleted now/); assert.match((await decide(boss, rows().at(-1), 'received')).html, /account is deleted/); assert.equal((await decide(boss, rows().at(-1), 'refused')).status, 303); assert.equal(s.app.transfers.count(), 0); void now;
});
test('who has paid what they were told is never turned away', async (t) => {
  const { s, boss, o, rows, now } = await start(t), again = async (q, ref) => { const r = await o.post(at, { quote: q, ref }), row = rows().at(-1); return [r.status, row?.ref === ref ? row.amount : 0]; };
  const q = await quoteOf(o); await boss.post('/admin/transfers', { ...SET, price_starter: '3100' }); assert.match((await o.get(`${at}?months=3`)).html, /9,300 birr/); assert.deepEqual(await again(q, 'PAID00001'), [303, 870000]); await o.post(`${at}/back`, {});
  s.app.sale.set('starter', false); assert.deepEqual(await again(q, 'PAID00002'), [303, 870000]); await o.post(`${at}/back`, {}); s.app.sale.set('starter', true);
  await boss.post('/admin/transfers', { ...SET, on: '' }); const slip = await o.post(at, { quote: q, ref: '1' }); assert.equal(slip.status, 422); assert.match(slip.html, /I have paid/); assert.deepEqual(await again(q, 'PAID00003'), [303, 870000]); assert.match((await o.get(at)).html, /PAID00003/); assert.equal((await decide(boss, rows().at(-1), 'received')).status, 303); assert.equal(now().key, 'starter');
  // A month later, the words on the old page count no more.
  s.db.run('UPDATE sessions SET expires_at=expires_at*2'); await boss.post('/admin/transfers', SET); s.clock.t += 31 * DAY; assert.equal((await o.post(at, { quote: q, ref: 'LATE12345' })).status, 422);
  // Somebody whose account is paused, or who has paid for more than a year, is told before they pay.
  await pay(o, { months: '12', ref: 'YEAR00001' }); await decide(boss, rows().at(-1), 'received'); await pay(o, { months: '1', ref: 'YEAR00002' }); await decide(boss, rows().at(-1), 'received'); const far = (await o.get(at)).html; assert.match(far, /more than a year ahead already/); assert.ok(!far.includes('Commercial Bank')); const p = await s.owner('p@example.com'); s.db.run("UPDATE accounts SET paused_at=1, paused_reason='x' WHERE email='p@example.com'"); assert.equal((await p.get(at)).status, 303);
});
test('while it is on, the prices and the help name it, and while it is off, they do not', async (t) => {
  // The guide also says that a free trial needs no telebirr, so there it is the offer itself that has to be gone.
  const { s, boss } = await start(t), v = s.browser(), OFFER = { '/pricing': /telebirr/, '/guides/plans': /Pay by telebirr or bank/ }; for (const p of ['/pricing', '/guides/plans']) assert.match((await v.get(p)).html, OFFER[p], p); await boss.post('/admin/transfers', { ...SET, on: '' }); for (const p of ['/pricing', '/guides/plans']) assert.ok(!OFFER[p].test((await v.get(p)).html), p);
});
test('one payment can\'t be used twice without a warning, and nobody decides about a number they did not see', async (t) => {
  const { s, boss, o, mails, rows, now } = await start(t), warned = async () => /The same number was sent before/.test((await boss.get('/admin/transfers')).html);
  await pay(o); const seen = { ...rows()[0] }; await o.post(`${at}/number`, { ref: 'RIGHT22222' }); for (const what of ['received', 'refused']) { const r = await decide(boss, seen, what); assert.equal(r.status, 422); assert.match(r.html, /corrected the number since/); } assert.equal(rows()[0].status, 'waiting'); await decide(boss, rows()[0], 'received'); assert.equal(now().key, 'starter');
  const p = await s.owner('p@example.com'); for (const ref of ['right 22222', 'RIGHT22222 8700', 'telebirr RIGHT22222', 'RIGHT-22222']) { await pay(p, { ref }); assert.equal(await warned(), true, ref); await p.post(`${at}/back`, {}); } for (const ref of ['RIGHT22222\u3164', 'ＲＩＧＨＴ22222']) { const r = await pay(p, { ref }); if (r.status === 303) { assert.equal(await warned(), true, ref); await p.post(`${at}/back`, {}); } }
  // Also after the first account was deleted.
  s.db.run('DELETE FROM accounts WHERE id=?', o.account().id); s.clock.t += 2 * DAY; s.db.run("DELETE FROM transfers WHERE status='back'"); await pay(p, { ref: 'RIGHT22222' }); assert.equal(await warned(), true); assert.ok(!s.db.all('SELECT * FROM transfers WHERE account_id IS NULL').some((r) => JSON.stringify(r).includes('RIGHT22222'))); void mails;
});
test('a card and a payment by hand never run into each other, and a new plan after the old one is named with its day', async (t) => {
  const { s, boss, o, mails, rows } = await start(t); s.app.billing.ready = () => true; assert.match((await o.get('/app/billing')).html, /Choose Starter/); await pay(o); const wait = (await o.get('/app/billing')).html; assert.ok(!wait.includes('Choose Starter')); assert.match(wait, /Please pay nothing more/); assert.equal((await o.post('/app/billing/buy/starter')).location || (await o.post('/app/billing/buy/starter')).headers.get('location'), '/app/billing');
  s.db.run("UPDATE accounts SET plan='growth', plan_status='active', polar_scope='live' WHERE id=?", o.account().id); await mails(); assert.match((await boss.get('/admin/transfers')).html, /The money came, but no plan/); assert.equal((await decide(boss, rows()[0], 'noplan')).status, 303); const [m] = await mails(); assert.match(m.text, /We have your payment of 8,700 birr/); assert.ok(!/could not find/.test(m.text)); s.db.run("UPDATE accounts SET plan='trial', plan_status='none', polar_scope=NULL WHERE id=?", o.account().id);
  await pay(o, { months: '1', ref: 'FIRST12345' }); await decide(boss, rows()[1], 'received'); await pay(o, { plan: 'growth', months: '1', ref: 'GROW12345' }); assert.match((await o.get(at)).html, /after the plan that you have now, on 21 Jan 2027/); await mails(); await decide(boss, rows()[2], 'received'); assert.equal((await mails())[0].subject, 'Your Growth plan begins on 21 Jan 2027'); s.db.run("UPDATE accounts SET plan='growth', plan_status='past_due', past_due_at=1 WHERE id=?", o.account().id); assert.match((await o.get('/app/billing')).html, /First end the plan that you pay by card/);
});
test('the reminder waits while a payment waits', async (t) => {
  const { s, boss, o, mails, rows } = await start(t); await pay(o, { months: '1' }); await decide(boss, rows()[0], 'received'); s.clock.t = o.account().hand_until - 7 * DAY + 1; await pay(o, { months: '1', ref: 'NEXT12345' }); await mails(); s.app.hands.work(); assert.equal((await mails()).length, 0); await decide(boss, rows()[1], 'refused'); await mails(); s.app.hands.work(); assert.ok((await mails()).some((m) => /plan ends on/.test(m.subject)));
});
test('a payment that waits is told again, a price that changes is never charged in silence, and the reminders name this way', async (t) => {
  const { s, boss, o, mails, rows } = await start(t);
  await boss.post('/admin/transfers', { ...SET, price_starter: '3100' }); await pay(o); await boss.post('/admin/transfers', { ...SET, price_starter: '4000' }); assert.equal(rows()[0].amount, 930000, 'what was agreed stays'); await mails();
  s.app.transfers.work(); assert.equal((await mails()).length, 0); s.clock.t += DAY + 1; s.app.transfers.work(); s.app.transfers.work(); assert.deepEqual((await mails()).map((m) => [m.to[0], /waits for you/.test(m.subject)]), [['boss@example.com', true]]); await decide(boss, rows()[0], 'received'); s.app.transfers.work(); assert.equal(s.app.alerts.open().filter((a) => a.kind === 'transfer').length, 0);
  await mails(); s.clock.t = o.account().hand_until - 7 * DAY + 1; s.app.hands.work(); const m = await mails(); assert.match(m.find((x) => x.to[0] === 'o@example.com').text, /pay by telebirr or bank on this page/); assert.match(m.find((x) => x.to[0] === 'boss@example.com').text, /you hear of it/);
});
test('older data opens, and an older version still works with the new table', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shop-app-')), 'a.db'); let db = openDb(file, 21); db.run("INSERT INTO accounts(id,email,pass_hash,external_id,trial_ends_at,created_at) VALUES(1,'a@b.c','x','e',1,1)"); db.close(); db = openDb(file);
  assert.equal(db.get('PRAGMA user_version').user_version >= 22, true); db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,ref,made_at) VALUES(1,'starter',1,5,'ETB','AB12345',1)"); assert.throws(() => db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,made_at) VALUES(1,'starter',1,5,'ETB',1)"), /UNIQUE/); db.close();
  db = openDb(file, 21); db.run('DELETE FROM accounts WHERE id=1'); assert.deepEqual({ ...db.get('SELECT ref, account_id a FROM transfers') }, { ref: '', a: null }); db.close();
});
test('a button that starts or drops something asks first, also in an older browser', async (t) => {
  const { s, boss, o } = await start(t); await pay(o); const { JSDOM, VirtualConsole } = await import('jsdom'), html = (await boss.get('/admin/transfers')).html, code = await (await fetch(`${s.base}/app.js`)).text();
  for (const old of [false, true]) {
    const { window } = new JSDOM(html, { url: `${s.base}/admin/transfers`, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: new VirtualConsole() }), asked = [], sent = []; let yes = false; window.confirm = (x) => { asked.push(x); return yes; };
    window.eval(code); window.addEventListener('submit', (e) => { sent.push(e.defaultPrevented); e.preventDefault(); }); if (old) window.document.addEventListener('submit', (e) => { Object.defineProperty(e, 'submitter', { value: undefined }); }, true);
    const b = window.document.querySelector('button[value="received"]'); b.click(); assert.match(asked[0], /Did 8,700 birr arrive in your account\?/, String(old)); assert.deepEqual(sent, [true]); yes = true; b.click(); assert.deepEqual(sent, [true, false]); assert.equal(asked.length, 2);
    window.close();
  }
});

test('a payment that was not found comes back as the same plan and amount, whatever the prices are by now, and nobody is asked to pay twice', async (t) => {
  const { s, boss, o, rows } = await start(t); await pay(o, { plan: 'growth', months: 3 }); const sent = { ...rows()[0] }; assert.equal(sent.plan, 'growth'); await decide(boss, sent, 'refused');
  const look = async () => { const p = (await o.get(at)).html; assert.match(p, /What you told us you paid/); assert.match(p, /don(&#39;|')t pay again/); assert.doesNotMatch(p, /Pay this amount/); return p; }; await look(); assert.match((await o.get(`${at}?plan=starter&months=1`)).html, /Pay this amount/);
  // The price changes, and then this way is switched off.
  await boss.post('/admin/transfers', { ...SET, price_growth: '9900' }); await look(); await boss.post('/admin/transfers', { ...SET, on: '' }); const p = await look(); assert.match((await o.get('/app/billing')).html, /We could not find the payment[^]*Send the right number/);
  assert.equal((await o.post(at, { quote: /name="quote" value="([^"]+)"/.exec(p)[1], ref: 'RIGHT12345' })).status, 303); const now = rows().at(-1).ref === 'RIGHT12345' ? rows().at(-1) : rows()[0]; assert.deepEqual([now.ref, now.plan, now.months, now.amount, now.status], ['RIGHT12345', 'growth', 3, sent.amount, 'waiting']); void s;
  assert.match((await o.post(`${at}/back`, {})).headers.get('location'), /ok=takenback/);
});
