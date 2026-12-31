// The desk of the app's owner: who needs them today, the message of the morning, the page of one account, and people who never confirmed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { costTest, secondTest, startApp, stamp } from './helpers.js';
import { openDb } from '../src/db.js';

const DAY = 86400000, HOUR = 3600000, PW = 'correct horse battery';
const text = (h) => new JSDOM(h).window.document.querySelector('main').textContent.replace(/\s+/g, ' ');
// An app whose setup is finished: every step has its mark.
async function finished(t, o = {}) {
  const s = await startApp({ env: { SUPPORT_EMAIL: 'help@example.com', COMPANY_NAME: 'Hana', LEGAL_COUNTRY: 'Ethiopia', ...o.env } }); t.after(s.stop);
  const boss = await s.owner('boss@example.com', { shop: null });
  s.finish = () => {
    s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s); secondTest(s); s.config.legalReviewed = true; s.config.signupsOpen = true;
    Object.assign(s.app.setup, { accuracyOk: () => true, ownAddress: () => true, canSignUp: () => true }); s.app.billing.ready = () => true;
    s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: true, right: 5, unsafe: 0, total: 5, down: 0, cost: 0.1, problems: [], can: 5, answered: 5, model: 'anthropic/x', rounds: [{}, {}, {}] }));
  };
  s.finish();
  return { s, boss, db: s.db, page: async (p = '/admin') => (await boss.get(p)).html, lines: () => s.app.today.lines().map((x) => `${x.what}. ${x.about}`) };
}
const month = (s) => new Date(s.clock.t).toISOString().slice(0, 7);

test('Today stands on top once the setup is finished, and an empty day says so in one line', async (t) => {
  const { s, page, boss } = await finished(t); let h = await page(), d = new JSDOM(h).window.document;
  assert.deepEqual([...d.querySelectorAll('main h2')].slice(0, 4).map((x) => x.textContent), ['Today', 'Setup', 'Business', 'Customers']); assert.match(text(h), /Nothing needs you today\./);
  // The steps are one line that opens, and everything in them is still there.
  const box = [...d.querySelectorAll('main details')].find((x) => x.querySelector('.steplist')); assert.ok(!box.open); assert.equal(box.querySelectorAll('.steplist > li').length, 11); assert.equal(box.querySelectorAll('.steplist > li.ok').length, 11);
  for (const a of ['/admin/accuracy', '/admin/second', '/admin/third-look', '/admin/test-ai']) assert.ok(box.querySelector(`form[action="${a}"]`), a);
  // Whoever has just started a test finds the steps open, with the word that it runs.
  s.app.ai = { ...s.app.ai, name: 'none' }; await boss.post('/admin/third-look', { on: 'yes' }); s.finish(); d = new JSDOM(await page('/admin?ok=accuracy')).window.document; assert.ok([...d.querySelectorAll('main details')].find((x) => x.querySelector('.steplist')).open);
  // As long as one step is open, the steps come first, and the first open one is open.
  s.config.legalReviewed = false; await s.owner('new@example.com'); d = new JSDOM(await page()).window.document; const order = [...d.querySelectorAll('main h2')].map((x) => x.textContent); assert.equal(order[0], 'The steps'); assert.ok(order.indexOf('Today') === 1); assert.equal(d.querySelectorAll('.steplist details[open]').length, 1); assert.match(d.querySelector('.steplist details[open]').parentElement.textContent, /Terms and privacy/);
});
test('a problem that is told at the top is never hidden behind "nothing needs you"', async (t) => {
  const { s, page } = await finished(t); s.app.alerts.raise('backup', 'x'); const h = text(await page()); assert.match(h, /TodayThe daily backup failed/); assert.doesNotMatch(h, /Nothing needs you/);
});
test('each kind of thing that needs the owner has a line that leads to the account or the task', async (t) => {
  const { s, db, page, lines } = await finished(t), now = s.clock.t, make = async (n, set = '', more = '') => { const o = await s.owner(`${n}@example.com`, { shop: `Shop ${n}` }); db.run('UPDATE shops SET step=? WHERE id=?', '', o.shopId); if (set) db.run(`UPDATE accounts SET ${set} WHERE email=?`, o.email); if (more) db.run(`UPDATE shops SET ${more} WHERE account_id=?`, o.account().id); return o.account().id; };
  const old = `verified_at=${now - 20 * DAY}`, end = now + 20 * DAY, id = {};
  id.trial = await make('trial', `${old}, trial_ends_at=${now + 2 * DAY}`); db.run('INSERT INTO usage(account_id,month,answers) VALUES(?,?,41),(?,?,4)', id.trial, month(s), id.trial, '2026-11');
  id.fresh = await make('fresh'); id.stuck = await make('stuck', `verified_at=${now - 3 * DAY}, trial_ends_at=${end}`, `step='try', created_at=${now - 3 * DAY}`);
  id.quiet = await make('quiet', `${old}, plan='growth', plan_status='active', polar_scope='live', plan_period_end=${end}`, `created_at=${now - 20 * DAY}`);
  id.card = await make('card', `${old}, plan='starter', plan_status='past_due', past_due_at=${now - DAY}`); id.left = await make('left', `${old}, plan='starter', plan_status='active', plan_cancels=1, plan_period_end=${end}`);
  id.cost = await make('cost', `${old}, plan='starter', plan_status='active', polar_scope='live', plan_period_end=${end}`); db.run('INSERT INTO usage(account_id,month,cost_micro) VALUES(?,?,9500000)', id.cost, month(s)); id.fine = await make('fine', `${old}, plan='starter', plan_status='active', plan_period_end=${end}`, `created_at=${now - 20 * DAY}`);
  // A shop that somebody asked this week is not quiet, and the owner's own try is no question of a customer.
  const ask = (shop, test, at) => { const c = Number(db.run('INSERT INTO chats(shop_id,token_hash,is_test,created_at,last_at) VALUES(?,?,?,?,?)', shop, `h${shop}${test}`, test, at, at).lastInsertRowid); db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor','Secret question of Sara',?)", c, at); }; const shopOf = (k) => db.get('SELECT id FROM shops WHERE account_id=?', id[k]).id;
  ask(shopOf('fine'), 0, now - 3 * DAY); ask(shopOf('quiet'), 1, now - DAY); ask(shopOf('quiet'), 0, now - 15 * DAY);
  db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,ref,made_at) VALUES(?,'starter',1,100000,'ETB','AB12345',?)", id.fine, now); s.app.today.notice();
  const all = lines(); assert.deepEqual(all, [
    'A payment waits for you. The plan starts when you say that the money came', 'A trial ends on 23 Dec 2026. trial@example.com. 45 AI answers used so far', 'A new account. fresh@example.com. Shop fresh', 'A shop is stuck in setup. stuck@example.com. Shop stuck stopped at step 3 of 4, "Try it"',
    'A paying shop hears nothing. quiet@example.com. Shop quiet: the last question of a customer came on 6 Dec 2026', 'A card did not work. card@example.com. Since 20 Dec 2026. The plan still works', 'A plan was cancelled. left@example.com. Starter runs until 10 Jan 2027', 'The AI of an account costs too much. cost@example.com. $9.50 this month, and it pays $19']);
  const h = await page(), d = new JSDOM(h).window.document, links = [...d.querySelectorAll('main .menu')[0].querySelectorAll('a')].map((a) => a.getAttribute('href')); assert.deepEqual(links, ['/admin/transfers', ...['trial', 'fresh', 'stuck', 'quiet', 'card', 'left', 'cost'].map((k) => `/admin/account/${id[k]}`)]); assert.doesNotMatch(h, /Secret question/);
  // A cancellation is new for three days, and taking it back takes the line away.
  db.run("UPDATE accounts SET plan_cancels=0 WHERE id=?", id.left); s.app.today.notice(); assert.ok(!lines().some((x) => /cancelled/.test(x))); db.run("UPDATE accounts SET plan_cancels=1 WHERE id=?", id.left); s.app.today.notice(); assert.ok(lines().some((x) => /cancelled/.test(x))); s.clock.t += 3 * DAY; assert.ok(!lines().some((x) => /cancelled/.test(x)));
});
test('test accounts, free plans, paused accounts and prepared shops make no line, and a long list is short', async (t) => {
  const { s, db, page, lines } = await finished(t), now = s.clock.t; for (const [n, set] of [['tester', 'tester=1'], ['free', 'free=1'], ['paused', "paused_at=1, paused_reason='x'"], ['unconfirmed', 'verified_at=NULL']]) { await s.owner(`${n}@example.com`); db.run(`UPDATE accounts SET ${set}, trial_ends_at=? WHERE email=?`, now + DAY, `${n}@example.com`); } assert.deepEqual(lines(), []);
  for (let i = 0; i < 9; i++) db.run("INSERT INTO accounts(email,pass_hash,verified_at,trial_ends_at,external_id,created_at) VALUES(?,'x',?,?,?,?)", `p${i}@example.com`, now - 9 * DAY, now + DAY, `e${i}`, now - 9 * DAY);
  const all = s.app.today.lines(); assert.equal(all.filter((x) => /trial ends/.test(x.what)).length, 5); assert.deepEqual(all.filter((x) => /only=trial/.test(x.to)).map((x) => [x.n, x.what]), [[4, 'And 4 more']]); const h = await page('/admin/accounts?only=trial'); for (let i = 0; i < 9; i++) assert.ok(h.includes(`p${i}@example.com`)); assert.match(h, /No AI answer used so far/);
  assert.equal(all.filter((x) => x.what === 'An account has no shop yet').length, 5); assert.equal((await page('/admin/accounts?only=__proto__')).includes('Part of an email address'), true);
});
test('one message comes in the morning, only when something needs the owner, by email and in Telegram, and never twice', async (t) => {
  const { s, db, boss } = await finished(t), sent = () => db.all("SELECT * FROM outbox WHERE subject LIKE '%for you today%'"), tg = []; s.world.telegram = (c) => { tg.push(c.body); return { body: { ok: true, result: {} } }; };
  s.app.setup.save({ alertBot: { token: `123456:${'a'.repeat(35)}`, chat: '5', username: 'x_bot' } }); s.clock.t = Date.parse('2026-12-22T04:30:00Z'); // half past seven in Addis Ababa
  s.app.today.morning(); assert.equal(sent().length, 0, 'an empty day is quiet'); await s.owner('new@example.com', { shop: 'Weyra' }); s.app.today.morning(); assert.equal(sent().length, 0, 'and it was decided for today');
  s.clock.t += 20 * HOUR; s.app.today.morning(); assert.equal(sent().length, 0, 'not in the night'); s.clock.t = Date.parse('2026-12-23T04:10:00Z'); db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,ref,made_at) VALUES((SELECT id FROM accounts WHERE email='new@example.com'),'starter',1,100000,'ETB','AB12345',1)"); db.run('UPDATE accounts SET verified_at=? WHERE email=?', s.clock.t - HOUR, 'new@example.com');
  s.app.today.morning(); s.app.today.morning(); await s.app.alerts.idle(); const mails = (await s.mails()).filter((m) => /for you today/.test(m.subject)); assert.equal(mails.length, 1); assert.match(mails[0].subject, /2 things for you today/); assert.deepEqual(mails[0].to, ['boss@example.com']); assert.match(mails[0].text, /A payment waits for you\. .*\n.*\/admin\/transfers\n\nA new account\. new@example\.com\. Weyra\.\n.*\/admin\/account\/\d+/); assert.equal(tg.length, 1); assert.match(tg[0].text, /2 things for you today/);
  // The switch.
  assert.match((await boss.get('/admin/alerts')).html, /It is <b>on<\/b>/); assert.equal((await boss.post('/admin/alerts/morning', { on: 'no' })).status, 303); assert.match((await boss.get('/admin/alerts')).html, /It is <b>off<\/b>/); s.clock.t += DAY; s.app.today.morning(); assert.equal(sent().length, 1); const o = await s.owner('o@example.com'); assert.equal((await o.post('/admin/alerts/morning', { on: 'yes' })).status, 404); await boss.post('/admin/alerts/morning', { on: 'yes' }); s.app.today.morning(); assert.equal(sent().length, 2);
  // A long list ends after a whole line in Telegram.
  for (let i = 0; i < 40; i++) db.run("INSERT INTO shops(account_id,key,name,step,created_at) VALUES((SELECT id FROM accounts WHERE email='new@example.com'),?,?,'facts',1)", `k${i}`, 'ሱ'.repeat(900)); db.run("UPDATE accounts SET verified_at=? WHERE email='new@example.com'", s.clock.t - 3 * DAY); s.clock.t += DAY; s.app.today.morning(); await s.app.alerts.idle(); assert.ok(tg.at(-1).text.length < 4000); assert.match(tg.at(-1).text, /The rest stands on Admin:\n.*\/admin$/);
});
test('the page of an account says what the owner of the app needs to help somebody', async (t) => {
  const { s, db, boss, page } = await finished(t), o = await s.owner('hana@example.com', { shop: 'ሐና <b>Sweets</b>' }), id = o.account().id, at = `/admin/account/${id}`; await o.post(o.at('/products/new'), { name: 'Pot', kid: '', kprice: '100', kstock: '0', do: 'save' }); await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' });
  for (const [n, d] of [[1, 2], [2, 29], [3, 31]]) db.run("INSERT INTO orders(shop_id,number,idem,kind,created_at,changed_at) VALUES(?,?,?,'order',?,?)", o.shopId, n, `i${n}`, s.clock.t - d * DAY, s.clock.t); await s.mails();
  let h = await page(at), x = text(h); assert.match(h, /ሐና &lt;b&gt;Sweets/); assert.ok(h.includes(`href="${s.base}/c/${o.shop().key}"`)); for (const w of [/The free trial ends on 2027-01-04/, /Last here on 2026-12-21/, /Email address confirmed on 2026-12-21/, /The last email was taken by the email service/, /3 facts, 1 product/, /Last question of a customer: Mon, 21 Dec 2026/, /2 requests in the last 30 days/, /Setup: stopped at step 2 of 4, "What it knows"/, /Reads the app in English/]) assert.match(x, w); assert.match(h, /href="mailto:hana@example\.com">Email them/);
  // A plan that was paid by hand, a payment that waits, and an email that failed.
  await boss.post(`${at}/hand`, { plan: 'starter', months: '3', amount: '9000', currency: 'ETB', note: '', once: 'once-aaaaaaaa' }); db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,ref,made_at) VALUES(?,'starter',1,100000,'ETB','AB12345',1)", id); await s.app.mailer.flush(); db.run("UPDATE outbox SET status='failed', error='no such mailbox' WHERE id=(SELECT max(id) FROM outbox WHERE to_addr='hana@example.com')"); db.run("UPDATE shops SET step='', language='om', chat_on=0");
  x = text(await page(at)); for (const w of [/Paid another way until 2027-03-21/, /9,000 ETB/, /They sent a payment, and it waits for you/, /could not be sent: no such mailbox/, /Setup: finished/, /Language: Oromo/, /The chat is switched off/]) assert.match(x, w);
  // Found by a part of the name, a part of the address, and the public link.
  for (const q of ['sweet', 'ሐና', 'HANA@', `${s.base}/c/${o.shop().key}`]) assert.match(await page(`/admin/accounts?find=${encodeURIComponent(q)}`), new RegExp(`href="${at}"`), q); assert.match(await page('/admin/accounts?find=100%25_'), /No account fits this/);
  // The day of the last visit moves on, and is written once a day.
  s.clock.t += 5 * DAY; await o.get('/app'); assert.equal(o.account().last_day, '2026-12-26'); assert.equal((await o.get(at)).status, 404);
});
test('an account moves to another address with the password of the app’s owner only', async (t) => {
  const { s, db, boss, page } = await finished(t), o = await s.owner('lost@example.com'), other = await s.owner('other@example.com'), id = o.account().id, at = `/admin/account/${id}`, move = (email, password = PW, who = boss) => who.post(`${at}/move`, { email, password }), mail = () => db.get('SELECT email FROM accounts WHERE id=?', id).email;
  assert.equal((await move('new@example.com', 'wrong password')).status, 422); assert.equal((await move('nonsense')).status, 422); let r = await move('OTHER@example.com'); assert.equal(r.status, 422); assert.match(r.html, /has an account already/); assert.match(r.html, /<details open>/); assert.equal((await move('new@example.com', PW, other)).status, 404); assert.equal(mail(), 'lost@example.com');
  r = await move(' New@Example.com '); assert.equal(r.status, 303); assert.equal(mail(), 'new@example.com'); assert.match(await page(r.headers.get('location')), /The account has its new address/); assert.equal((await o.get('/app')).status, 303, 'signed out everywhere'); const to = (await s.mails()).slice(-2).map((m) => m.to[0]).sort(); assert.deepEqual(to, ['lost@example.com', 'new@example.com']);
  const b = s.browser(); assert.equal((await b.raw('/login', { email: 'new@example.com', password: PW })).status, 303); assert.equal(db.get('SELECT count(*) n FROM shops WHERE account_id=?', id).n, 1); const me = boss.account().id; assert.equal((await boss.post(`/admin/account/${me}/move`, { email: 'x@example.com', password: PW })).status, 422); assert.doesNotMatch(await page(`/admin/account/${me}`), /Move to another address/);
});
test('people who never confirmed are seen, get one reminder by itself, and the link can be sent again', async (t) => {
  const { s, db, boss, page } = await finished(t), again = () => db.all("SELECT * FROM outbox WHERE subject LIKE '%nearly ready%' OR subject LIKE '%መለያ%' ORDER BY id"), b = s.browser(), up = (email, h) => s.browser().raw('/signup', { email, password: PW, agree: 'yes' }, h);
  await up('a@example.com', { 'accept-language': 'am' }); await up('b@example.com'); await up('c@example.com'); await s.mails(); db.run("UPDATE outbox SET status='failed', error='no such mailbox' WHERE to_addr='c@example.com'"); assert.match(await page(), /3 did not confirm yet/);
  let h = await page('/admin/unconfirmed'); for (const x of ['a@example.com', 'b@example.com', 'could not be sent: no such mailbox', 'It may lie in their spam']) assert.ok(h.includes(x), x); s.app.jobs.confirmAgain(); assert.equal(again().length, 0, 'not on the first day');
  const first = (await s.mails()).find((m) => m.to[0] === 'b@example.com').text.match(/token=([\w-]+)/)[1]; s.clock.t += 25 * HOUR; s.app.jobs.confirmAgain(); s.app.jobs.confirmAgain(); const got = again(); assert.deepEqual(got.map((m) => m.to_addr), ['a@example.com', 'b@example.com'], 'one each, and none to an address that does not exist'); assert.match(got[0].subject, /[\u1200-\u137f]/, 'in the language they signed up in'); s.clock.t += 25 * HOUR; s.app.jobs.confirmAgain(); assert.equal(again().length, 2, 'never more');
  // The first link works to its own end, and after it was used, the second one opens nothing.
  s.clock.t -= 4 * HOUR; const last = (await s.mails()).filter((m) => m.to[0] === 'b@example.com').at(-1).text.match(/token=([\w-]+)/)[1]; assert.notEqual(first, last); assert.equal((await b.raw('/confirm', { token: first, password: PW })).status, 303); assert.equal((await s.browser().raw('/confirm', { token: last, password: PW })).status, 410); s.clock.t += 4 * HOUR;
  const id = (e) => db.get('SELECT id FROM accounts WHERE email=?', e).id; assert.equal((await boss.post(`/admin/unconfirmed/${id('a@example.com')}`)).headers.get('location'), '/admin/unconfirmed?ok=askedagain'); assert.equal(again().length, 3); const r = await boss.post(`/admin/unconfirmed/${id('b@example.com')}`); assert.equal(r.status, 409); assert.match(r.html, /has confirmed in the meantime/); assert.equal((await b.post(`/admin/unconfirmed/${id('a@example.com')}`)).status, 404);
  for (let i = 0; i < 2; i++) await boss.post(`/admin/unconfirmed/${id('a@example.com')}`); assert.equal((await boss.post(`/admin/unconfirmed/${id('a@example.com')}`)).status, 429); assert.equal((await boss.post('/admin/unconfirmed/99999')).status, 404);
});
test('an older database gets the new table and columns, and the version before can work with them', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shop-app-')), 'a.db'); let db = openDb(file, 25); db.run("INSERT INTO accounts(id,email,pass_hash,external_id,trial_ends_at,created_at,plan_cancels,plan_status) VALUES(1,'a@b.c','x','e',1,1,1,'active')"); db.run("INSERT INTO sessions(hash,account_id,created_at,expires_at) VALUES('h',1,?,?)", Date.parse('2026-12-20T10:00:00Z'), 1); db.close();
  db = openDb(file); const a = db.get('SELECT * FROM accounts'); assert.equal(a.last_day, '2026-12-20'); assert.ok(a.cancels_at < DAY, 'an old cancellation is not a new one'); assert.equal(a.asked_again_at, null);
  // What the version before writes still fits, and an account takes its messages along.
  db.run("INSERT INTO accounts(id,email,pass_hash,external_id,trial_ends_at,created_at) VALUES(2,'c@b.c','x','f',1,1)"); db.run("INSERT INTO support(id,kind,account_id,body,created_at) VALUES(1,'owner',1,'x',1)"); db.run("INSERT INTO support_replies(support_id,body,at) VALUES(1,'y',1)"); db.run('DELETE FROM accounts WHERE id=1'); assert.equal(db.get('SELECT count(*) n FROM support').n + db.get('SELECT count(*) n FROM support_replies').n, 0); db.close();
});
