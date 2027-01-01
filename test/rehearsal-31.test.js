// The rehearsal: the owner of the app plays a shop and a customer once. Each step is ticked by what stands in the database. The made-up account counts in no
// number, writes to nobody but the owner, touches no other shop, and is gone afterwards without a trace.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { costTest, startApp } from './helpers.js';
import { polar } from './polar.js';
import { openDb } from '../src/db.js';

const DAY = 86400000, PW = 'correct horse battery', IDEM = () => Array.from({ length: 24 }, () => 'abcdefgh'[Math.floor(Math.random() * 8)]).join('');
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii Shop', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '', password: PW };
const start = async (t, { birr = true, open = false, env = {} } = {}) => {
  const s = await startApp({ plans: ['starter'], env: { SUPPORT_EMAIL: 'help@example.com', COMPANY_NAME: 'Yuii Software', LEGAL_COUNTRY: 'Ethiopia', ...env } }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), real = await s.owner('real@example.com'); s.app.ai.name = 'fake'; costTest(s, 0.1); if (birr) assert.equal((await boss.post('/admin/transfers', SET)).status, 303);
  s.config.signupsOpen = open; s.app.setup.save({ signupsOpen: open }); const html = async () => (await boss.get('/admin/rehearsal')).html, ticks = () => Object.keys(s.app.rehearsal.state()?.done || {});
  return { s, boss, real, html, ticks };
};
const link = (h) => /<pre id="rlink">[^<]*(\/signup\?invite=[\w-]+)<\/pre>/.exec(h)[1];
// Everything in the database that is not about the rehearsal itself, so that two moments can be compared.
const SKIP = new Set(['rehearsals', 'sqlite_sequence', 'sessions', 'outbox', 'settings', 'spend']);
const all = (db) => Object.fromEntries(db.all("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").filter((x) => !SKIP.has(x.name)).map(({ name }) => [name, db.all(`SELECT * FROM ${name}`).map((r) => JSON.stringify(r)).sort()]));
const signUp = async (s, boss) => {
  await boss.post('/admin/rehearsal', { do: 'start' }); const p = s.browser(), url = link((await boss.get('/admin/rehearsal')).html), form = (await p.get(url)).html, email = /name="email"[^>]*value="([^"]+)" readonly/.exec(form)[1];
  const r = await p.post('/signup', { email, password: PW, agree: 'yes', invite: url.split('=')[1] }); assert.equal(r.status, 200, r.html.slice(0, 900)); const mail = (await s.mails()).filter((m) => /^Rehearsal: Confirm/.test(m.subject)).at(-1); return { p, email, url, mail, confirm: () => p.post('/confirm', { token: /token=([\w-]+)/.exec(mail.text)[1], password: PW }) };
};

test('from signing up to renewing, each step is ticked by what happened, and afterwards nothing is left', async (t) => {
  const { s, boss, real, html, ticks } = await start(t); await s.mails(); const before = all(s.db), income = s.app.numbers.income(), months = JSON.stringify(s.app.numbers.months()), mails = (await s.mails()).length;
  assert.match(await html(), /Begin the rehearsal/); const { p, email, mail, confirm } = await signUp(s, boss); assert.equal(mail.to[0], 'boss@example.com'); assert.deepEqual(ticks(), []); assert.match(await html(), /The account is there\. Now open the email/);
  // Looking at the page or pressing the button ticks nothing.
  await boss.get('/admin/rehearsal?seen=1'); assert.deepEqual(ticks(), []); assert.equal((await confirm()).status, 303); assert.deepEqual(ticks(), ['signup']);
  const made = await p.post('/app/new', { name: 'Practice shop', website: '', timezone: 'Africa/Addis_Ababa' }), at = `/app/s/${/\/s\/(\d+)/.exec(made.headers.get('location'))[1]}`, shop = () => s.db.get('SELECT s.* FROM shops s JOIN accounts a ON a.id=s.account_id WHERE a.email=?', email);
  await p.post(`${at}/facts`, { topic: 'Delivery', body: 'Delivery in the city costs 150 birr and takes 2 days.' }); if (!s.db.get('SELECT 1 FROM facts WHERE shop_id=? AND kind_id IS NULL', shop().id)) s.db.run("INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,'Delivery','Delivery in the city costs 150 birr and takes 2 days.',1,1)", shop().id);
  assert.deepEqual(ticks(), ['signup']); await p.post(`${at}/products/new`, { name: 'Clay pot', kid: '', kprice: '450', kstock: '0', do: 'save' }); await p.post(`${at}/products/settings`, { asks: 'order', currency: 'ETB' }); assert.deepEqual(ticks(), ['signup', 'shop']);
  // A try of the owner is no customer, and a question that was passed on is no answer.
  await p.post(`${at}/start/try`, { q: 'How much is delivery in the city?' }); assert.deepEqual(ticks(), ['signup', 'shop']);
  const asked = await s.widget(shop(), 'ask', { question: 'How much is delivery in the city?', lang: 'en' }, { origin: s.base }); assert.equal(asked.status, 200, JSON.stringify(asked.data)); assert.deepEqual(ticks(), ['signup', 'shop', 'ask'], JSON.stringify(asked.data));
  const kind = s.db.get('SELECT k.id FROM kinds k JOIN products x ON x.id=k.product_id WHERE x.shop_id=?', shop().id).id, o = await s.widget(shop(), 'order', { lang: 'en', idem: IDEM(), kind: 'order', currency: 'ETB', name: 'Sara', phone: '0911 23 45 67', place: 'Bole', total: 45000, lines: [{ kind, count: 1 }] }, { origin: s.base }); assert.equal(o.status, 200, JSON.stringify(o.data)); assert.equal(ticks().at(-1), 'order');
  const req = s.db.get('SELECT * FROM orders WHERE shop_id=?', shop().id); await p.post(`${at}/requests/${req.id}`, { to: 'confirmed', from: 'new', do: 'confirmed' }); if (s.db.get('SELECT status FROM orders WHERE id=?', req.id).status === 'new') assert.fail('the request was not confirmed'); assert.equal(ticks().at(-1), 'confirm');
  const pay = async (n) => { const h = (await p.get('/app/billing/transfer?plan=starter&months=1')).html; assert.equal((await p.post('/app/billing/transfer', { quote: /name="quote" value="([^"]+)"/.exec(h)[1], ref: `REHEARSAL${n}` })).status, 303); assert.match(await html(), /press <b>Received<\/b>/); const w = s.db.get("SELECT * FROM transfers WHERE status='waiting'"); assert.equal((await boss.post(`/admin/transfers/${w.id}`, { do: 'received', ref: w.ref })).status, 303); };
  assert.match(await html(), /<pre id="num">REHEARSAL1<\/pre>/); await pay(1); assert.equal(ticks().at(-1), 'pay'); assert.match(await html(), /<pre id="num">REHEARSAL2<\/pre>/); await pay(2); assert.equal(ticks().at(-1), 'renew'); assert.match(await html(), /You did all of it/);
  // An address of somebody else, typed in as the customer, gets nothing either: not for a reminder, a reply or "tell me when it is back".
  s.app.mail({ shopId: shop().id, to: 'guest@example.com', replyTo: null, subject: 'reminder', body: 'x' }); s.app.mail({ to: 'guest@example.com', replyTo: email, subject: 'reply', body: 'x' }); s.db.run('UPDATE kinds SET stock=0 WHERE id=?', kind); assert.equal(s.app.waits.byMail(shop(), 'guest@example.com', kind, 'en').say, 'tellCheck'); s.db.run('UPDATE kinds SET stock=1 WHERE id=?', kind); s.app.mail({ shopId: s.db.get('SELECT min(id) id FROM shops').id, to: 'boss@example.com', subject: 'real', body: 'x' });
  // It counted nowhere, and wrote to nobody else.
  assert.deepEqual(s.app.numbers.income(), income); assert.equal(JSON.stringify(s.app.numbers.months()), months, 'not even while it runs'); assert.equal(s.app.payers.count(), 0); assert.equal(s.app.testers.count(), 0); assert.ok(!s.app.setup.missing().some((m) => /test account/.test(m))); assert.ok(!(await boss.get('/admin/testers')).html.includes('rehearsal-'));
  assert.ok(!(await boss.get('/admin')).html.includes('rehearsal-')); assert.equal(s.app.letters.people(), 2, 'news goes to the real accounts alone');
  const sent = (await s.mails()).slice(mails); assert.ok(sent.length >= 5); assert.deepEqual([...new Set(sent.map((m) => m.to[0]))], ['boss@example.com']); assert.ok(s.world.calls.every((c) => !JSON.stringify(c.body?.to || '').includes('rehearsal')));
  // Everything goes, in one press. The real shop is what it was.
  assert.equal((await boss.post('/admin/rehearsal', { do: 'end' })).status, 303); const after = all(s.db); for (const k of Object.keys(before)) assert.deepEqual(after[k].filter((x) => !/"what":"(?:customers|income:ETB)"/.test(x)), before[k], k); assert.equal(s.db.get('SELECT count(*) n FROM outbox WHERE to_addr LIKE ?', '%rehearsal%').n, 0); assert.ok(!s.db.all('SELECT * FROM settings').some((r) => /rehearsal-/.test(r.value))); assert.equal((await p.get('/app')).status, 303, 'signed out'); assert.equal(real.shop().name, 'Weyra Home');
  assert.match(await html(), /You did all 7 steps/); assert.equal(s.app.rehearsal.last().whole, true); assert.ok(fs.existsSync(s.dir));
});
test('what nobody deletes goes by itself after a day, and the payment that waited with it', async (t) => {
  const { s, boss } = await start(t), { p, email, confirm } = await signUp(s, boss); await confirm(); const h = (await p.get('/app/billing/transfer?plan=starter&months=1')).html; await p.post('/app/billing/transfer', { quote: /name="quote" value="([^"]+)"/.exec(h)[1], ref: 'REHEARSAL1' }); assert.equal(s.app.transfers.count(), 1);
  s.clock.t += DAY - 60000; await s.app.rehearsal.work(); assert.ok(s.db.get('SELECT 1 FROM accounts WHERE email=?', email)); s.clock.t += 60001; await Promise.all([s.app.rehearsal.work(), s.app.rehearsal.work()]); assert.ok(!s.db.get('SELECT 1 FROM accounts WHERE email=?', email)); assert.equal(s.app.transfers.count(), 0); assert.equal(s.app.rehearsal.now(), undefined); assert.deepEqual([s.app.rehearsal.last().whole, s.app.rehearsal.last().n], [false, 1]); assert.equal(s.db.get('SELECT count(*) n FROM accounts').n, 3);
  // One that nobody signed up for ends too.
  await boss.post('/admin/rehearsal', { do: 'start' }); s.clock.t += DAY + 1; await s.app.rehearsal.work(); assert.equal(s.app.rehearsal.now(), undefined);
});
test('the link opens once, for its own address only, also while the app is open, and nobody else gets near', async (t) => {
  const { s, boss, real } = await start(t, { open: true }); await boss.post('/admin/rehearsal', { do: 'start' }); await boss.post('/admin/rehearsal', { do: 'start' }); assert.equal(s.db.get('SELECT count(*) n FROM rehearsals').n, 1, 'two presses begin one'); const url = link((await boss.get('/admin/rehearsal')).html), token = url.split('=')[1], r = s.app.rehearsal.now(), v = s.browser(), up = (email, invite) => v.post('/signup', { email, password: PW, agree: 'yes', invite });
  const bad = await up('stranger@example.com', token); assert.equal(bad.status, 422); assert.match(bad.html, /leave the address as it is/); assert.equal((await up(r.email, '')).status, 422, 'the address without the link'); assert.equal((await up('x@rehearsal.invalid', 'A'.repeat(43))).status, 422); assert.equal((await up(r.email, token)).status, 200); assert.equal(s.db.get('SELECT tester FROM accounts WHERE email=?', r.email).tester, 1); assert.equal(s.app.rehearsal.find(token), null); s.clock.t += 20000; assert.equal((await up(r.email, token)).status, 422);
  // It can't be kept as a real account, moved to a real address, or deleted as if it were an ordinary tester.
  const id = s.db.get('SELECT id FROM accounts WHERE email=?', r.email).id; await boss.post('/admin/testers/keep', { id: String(id) }); await boss.post('/admin/testers/delete', { id: String(id) }); assert.equal(s.db.get('SELECT tester FROM accounts WHERE id=?', id).tester, 1); assert.match((await s.app.auth.moveAccount({ id }, 'somebody@example.com')).error, /rehearsal/);
  const was = (await s.mails()).length; s.app.auth.askMove(real.account(), 'new@example.com'); assert.equal((await s.mails()).at(-1).to[0], 'new@example.com', 'mail of real accounts goes its own way'); assert.equal((await s.mails()).length, was + 1);
  // Another admin deletes it; an email that still waits for the made-up address goes nowhere.
  s.app.mail({ to: r.email, subject: 'late', body: 'late' }); await boss.post('/admin/rehearsal', { do: 'end' }); s.app.mail({ to: r.email, subject: 'later', body: 'later' }); assert.ok(!(await s.mails()).some((m) => /later/.test(m.subject))); assert.equal(s.db.get("SELECT status FROM outbox WHERE subject='later'").status, 'stopped');
});
test('without a way to pay, without email and on a copy, it says what to do first', async (t) => {
  const { s, boss, html } = await start(t, { birr: false }), { confirm } = await signUp(s, boss); await confirm(); s.db.run('UPDATE rehearsals SET done=?', JSON.stringify(Object.fromEntries(['signup', 'shop', 'ask', 'order', 'confirm'].map((k) => [k, s.clock.t])))); const h = await html(); assert.match(h, /Switch on telebirr and bank first/); assert.ok(!h.includes('REHEARSAL1'));
  await boss.post('/admin/rehearsal', { do: 'end' }); s.config.email.provider = 'none'; assert.match(await html(), /Connect email first/); assert.equal((await boss.post('/admin/rehearsal', { do: 'start' })).status, 422); s.config.email.provider = 'resend'; s.app.held = () => true; assert.match(await html(), /real app/); assert.equal(s.app.rehearsal.now(), undefined);
});
test('when Polar does not answer, nothing is half deleted, and the next try finishes it', async (t) => {
  const { s, boss } = await start(t), { email, confirm } = await signUp(s, boss); await confirm(); const a = s.db.get('SELECT * FROM accounts WHERE email=?', email), end = s.app.billing.endNow; s.app.billing.endNow = async () => { throw new Error('away'); }; await assert.rejects(s.app.rehearsal.end()); assert.ok(s.db.get('SELECT 1 FROM accounts WHERE id=?', a.id)); assert.ok(s.app.rehearsal.now()); s.app.billing.endNow = end; await s.app.rehearsal.end(); assert.ok(!s.db.get('SELECT 1 FROM accounts WHERE id=?', a.id));
});
test('older data opens with the new table, and the version before still works with it', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shop-app-')), 'a.db'), add = "INSERT INTO accounts(id,email,pass_hash,external_id,trial_ends_at,created_at) VALUES(?,?,'x',?,1,1)"; let db = openDb(file, 28); db.run(add, 1, 'a@b.c', 'e1'); db.close(); db = openDb(file); assert.ok(db.get('PRAGMA user_version').user_version >= 29); assert.equal(db.get('SELECT email FROM accounts').email, 'a@b.c'); db.run("INSERT INTO rehearsals(email,account_id,started_at) VALUES('r@rehearsal.invalid',1,1)"); db.close();
  db = openDb(file, 28); db.run(add, 2, 'b@b.c', 'e2'); db.run('DELETE FROM accounts WHERE id=1'); assert.equal(db.get('SELECT account_id FROM rehearsals').account_id, null); db.close();
});
test('with practice cards it is played through as well, and the payment company never gets a made-up address', async (t) => {
  const { s, boss, html, ticks } = await start(t, { birr: false }), p = polar(s.world), inner = s.world.polar; s.world.polar = (c) => inner({ ...c, path: c.path.replace('/sandbox', '') }); Object.assign(s.config.polar, { token: 'polar_test', apiUrl: `${s.world.url}/polar/sandbox` }); assert.equal((await boss.post('/admin/polar')).status, 303); assert.equal(s.app.billing.ready(), true);
  assert.equal(await s.app.billing.probe(), false); delete p.products.starter; assert.equal(await s.app.billing.probe(), true); p.products.starter = {};
  const { p: shop, email, confirm } = await signUp(s, boss); await confirm(); s.db.run('UPDATE rehearsals SET done=?', JSON.stringify(Object.fromEntries(['signup', 'shop', 'ask', 'order', 'confirm'].map((k) => [k, s.clock.t])))); assert.match(await html(), /practice card/); assert.equal((await shop.post('/app/billing/buy/starter')).status, 303);
  const a = s.db.get('SELECT * FROM accounts WHERE email=?', email); assert.equal(p.made.at(-1).customer_email, `boss+${email.split('@')[0]}@example.com`); p.subs.set('sub_r', { id: 'sub_r', who: a.external_id, status: 'active', product_id: 'prod_starter', current_period_end: new Date(s.clock.t + 30 * DAY).toISOString(), cancel_at_period_end: false });
  await s.app.billing.refresh(a.external_id); assert.deepEqual(ticks().slice(-2), ['pay', 'renew']); assert.equal(s.app.numbers.income().customers, 0); assert.equal(s.app.payers.count(), 0); await boss.post('/admin/rehearsal', { do: 'end' }); assert.equal(p.subs.get('sub_r').status, 'canceled', 'the practice plan ends too'); assert.ok(!s.db.get('SELECT 1 FROM accounts WHERE email=?', email));
});
