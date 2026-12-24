// The numbers for the app's owner: what counts, what does not, and that nothing about a visitor is kept.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setup } from './polar.js';
import { startApp } from './helpers.js';
import { openDb } from '../src/db.js';

const DAY = 24 * 3600000, UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36';
// Each page is read to its end on a line of its own, so no half-read page is still open when the next one is asked for.
const whole = async (r) => { await r.arrayBuffer(); return r; }, open = async (s, p, h = {}) => whole(await fetch(s.base + p, { headers: { 'user-agent': UA, 'x-forwarded-for': '203.0.113.77', connection: 'close', ...h }, redirect: 'manual' }));
const all = (s) => Object.fromEntries(s.db.all('SELECT what, sum(n) n FROM counts GROUP BY what').map((r) => [r.what, r.n]));

test('a visit is a page opened from outside, without robots and without a trace of who it was', async (t) => {
  const s = await startApp(); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }); const before = all(s).visit || 0;
  await open(s, '/'); await open(s, '/for/salons', { referer: 'https://www.google.com/' }); await open(s, '/signup', { 'user-agent': 'Mozilla/5.0 (Linux; Android 12; CUBOT X50) Chrome/120.0 Mobile' }); assert.equal(all(s).visit - before, 3);
  // The next pages of the same visit, robots, looking ahead, pictures and wrong addresses don't count.
  await open(s, '/pricing', { referer: `${s.base}/` }); await open(s, '/', { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }); await open(s, '/', { 'user-agent': 'curl/8.5' }); await whole(await fetch(s.base + '/', { headers: { 'user-agent': '' } })); await open(s, '/', { 'sec-purpose': 'prefetch' }); await open(s, '/', { 'sec-fetch-dest': 'image' }); await open(s, '/nothing-here'); await open(s, '/for/nothing'); await open(s, '/healthz'); await whole(await fetch(s.base + '/', { method: 'HEAD', headers: { 'user-agent': UA } })); assert.equal(all(s).visit - before, 3);
  assert.deepEqual([all(s)['visit:front'], all(s)['visit:kinds'], all(s)['visit:other']].map(Number), [1, 1, 1]); const r = await open(s, '/'); assert.equal(r.headers.get('set-cookie'), null);
  // The whole file of the database holds neither the address nor the browser.
  s.db.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); const file = fs.readFileSync(path.join(s.config.dataDir, 'app.db')).toString('latin1'); assert.ok(!file.includes('203.0.113.77') && !file.includes('Android 14'));
  const h = (await boss.get('/admin/numbers')).html; assert.match(h, /<b>4<\/b>visits/); assert.match(h, /Front page: 2/); assert.match(h, /December 2026/); assert.notEqual((await s.browser().get('/admin/numbers')).status, 200); assert.equal((await (await s.owner('o@example.com')).get('/admin/numbers')).status, 404);
  // A count that can't be written never costs somebody the page.
  s.db.run('ALTER TABLE counts RENAME TO counts_away'); assert.equal((await open(s, '/')).status, 200);
});
test('from sign-up to first payment, loss and coming back', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); const who = o.account().external_id, day0 = s.clock.t; s.db.run('UPDATE sessions SET expires_at=expires_at*2'); const signups = all(s).signup;
  await s.widget(o.shop(), 'ask', { question: 'What does delivery cost?' }); let a = all(s); assert.equal(a.live, 1); assert.equal((a.answered || 0) + (a.passed || 0), 1); assert.equal(a.paid, undefined);
  s.clock.t += 3 * DAY; const sub = { id: 'sub_1', who, product_id: 'prod_growth', status: 'active', current_period_end: '2027-01-24T09:00:00Z', cancel_at_period_end: false }; p.subs.set('sub_1', sub); await s.event('subscription.created', who); await s.event('subscription.updated', who); s.app.numbers.work(); s.app.numbers.work(); a = all(s);
  assert.deepEqual([a.signup, a.paid, a.converted, a.lost], [signups, 1, 1, undefined]); assert.equal(s.db.get("SELECT day FROM counts WHERE what='converted'").day, new Date(day0).toISOString().slice(0, 10), 'it counts for the day of the sign-up'); assert.deepEqual(s.app.numbers.income(), { customers: 1, list: [{ currency: 'USD', n: 3900 }], plans: { growth: 1 } });
  // A greeting is no question.
  await s.widget(o.shop(), 'ask', { question: 'Hello' }); assert.equal((all(s).answered || 0) + (all(s).passed || 0), 1);
  // Paid another way comes next to it, in its own currency, and spread over its months.
  const x = await s.owner('x@example.com'); const id = x.account().id; await boss.post(`/admin/account/${id}/hand`, { plan: 'starter', months: '3', amount: '9,000', currency: 'ETB', note: '', once: 'once-aaaaaaaa' }); let h = (await boss.get('/admin/numbers')).html; assert.match(h, /\$39 and 3,000 ETB/); assert.match(h, /<b>2<\/b>paying customers/); assert.match((await boss.get('/admin')).html, /\$39 and 3,000 ETB/);
  // That one was a mistake. It leaves the numbers again.
  await boss.post(`/admin/account/${id}/hand/${s.db.get('SELECT id FROM hand_plans').id}`, { do: 'mistake' }); a = all(s); assert.deepEqual([a.paid, a.converted, s.app.payers.count()], [1, 1, 1]); assert.equal(x.account().paid_at, null); s.app.numbers.work(); assert.equal(all(s).lost, undefined);
  // The card plan ends: one loss, once. Later they come back, and that is no new customer.
  sub.status = 'canceled'; await s.event('subscription.revoked', who); s.app.numbers.work(); s.app.numbers.work(); assert.equal(all(s).lost, 1); assert.deepEqual(s.app.numbers.income(), { customers: 0, list: [], plans: {} }); sub.status = 'active'; await s.event('subscription.active', who); s.app.numbers.work(); a = all(s); assert.deepEqual([a.lost, a.back, a.paid], [1, 1, 1]);
  // Deleting an account that pays is a loss, and the old sums stay.
  p.subs.delete('sub_1'); const { removeAccount } = await import('../src/remove.js'); await removeAccount(s.app, o.account()); a = all(s); assert.deepEqual([a.lost, a.paid, a.live], [2, 1, 1]);
  h = (await boss.get('/admin/numbers')).html; assert.match(h, /<b>2<\/b>customers lost/); s.clock.t += 31 * DAY; h = (await boss.get('/admin/numbers')).html; assert.match(h, /January 2027/); assert.match(h, /<b>0<\/b>first payments<br><small class="soft">1 in the 30 days before/);
});
test('practice payments, test accounts and the owner\'s own account are no customers; marks of visitors count once', async (t) => {
  const { s, p, boss, o } = await setup(t); await boss.post('/admin/polar'); s.db.run("UPDATE accounts SET plan='pro', plan_status='active', polar_scope='sandbox' WHERE id=?", o.account().id); s.db.run("UPDATE accounts SET plan='pro', plan_status='active', polar_scope='live' WHERE email='boss@example.com'"); assert.equal(s.app.numbers.income().customers, 0); assert.ok(p);
  s.db.run('UPDATE accounts SET plan_status=\'none\''); const shop = o.shop(), r = await s.widget(shop, 'ask', { question: 'What does delivery cost?' }); if (r.data.status === 'answered') { await s.widget(shop, 'rate', { chat: r.data.chat, id: r.data.id, helpful: false }); await s.widget(shop, 'rate', { chat: r.data.chat, id: r.data.id, helpful: false }); assert.equal(all(s).wrong, 1); } else assert.fail(JSON.stringify([r.status, r.data]));
});
test('an older database gets its past numbers once, and keeps everything else', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'numbers-')), file = path.join(dir, 'app.db'), nov = Date.parse('2026-11-05T23:30:00Z');
  try {
    const old = openDb(file, 14), person = (email, v) => { const id = Number(old.run('INSERT INTO accounts(email,pass_hash,trial_ends_at,external_id,created_at) VALUES(?,?,0,?,?)', email, 'x', email, nov).lastInsertRowid); for (const [k, x] of Object.entries(v)) old.run(`UPDATE accounts SET ${k}=? WHERE id=?`, x, id); return id; };
    const a = person('a@x.com', { verified_at: nov, paid_at: nov + 5 * DAY, plan: 'growth', plan_status: 'active' }); person('b@x.com', { verified_at: nov + DAY }); person('never@x.com', {}); person('tester@x.com', { verified_at: nov, tester: 1, paid_at: nov }); person('demo@x.com', { verified_at: nov, is_system: 1 });
    const shop = Number(old.run('INSERT INTO shops(account_id,key,name,created_at,live_at) VALUES(?,?,?,?,?)', a, 'k', 'Shop', nov, nov).lastInsertRowid), chat = (test) => Number(old.run('INSERT INTO chats(shop_id,token_hash,is_test,created_at,last_at) VALUES(?,?,?,?,?)', shop, `t${test}`, test, nov, nov).lastInsertRowid), say = (c, status, helpful = null) => old.run("INSERT INTO messages(chat_id,role,body,status,helpful,created_at) VALUES(?,'bot','x',?,?,?)", c, status, helpful, nov);
    const real = chat(0), mine = chat(1); say(real, 'answered', 0); say(real, 'partial', 1); say(real, 'passed'); say(real, 'order'); say(mine, 'answered', 0); const before = old.all('SELECT * FROM accounts'); assert.equal(old.get('PRAGMA user_version').user_version, 14); old.raw.close();
    for (let i = 0; i < 2; i++) { const db = openDb(file); assert.deepEqual(db.all('SELECT day,what,n FROM counts ORDER BY what,day').map((r) => `${r.day} ${r.what} ${r.n}`), ['2026-11-05 answered 2', '2026-11-05 converted 1', '2026-11-05 live 1', '2026-11-10 paid 1', '2026-11-05 passed 1', '2026-11-05 signup 1', '2026-11-06 signup 1', '2026-11-05 wrong 1']); db.all('SELECT * FROM accounts').forEach((row, n) => { for (const [k, v] of Object.entries(before[n])) assert.deepEqual(row[k], v, k); }); assert.equal(db.get('SELECT pays_now p FROM accounts WHERE id=?', a).p, 1); assert.equal(db.all('PRAGMA foreign_key_check').length, 0); db.raw.close(); }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
