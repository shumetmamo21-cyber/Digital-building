// The whole app from beginning to end, as the business owner with a phone and only telebirr: what was still a dead end or not true on 30 December 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { costTest, secondTest, startApp, stamp } from './helpers.js';

const PW = 'correct horse battery', to = (r) => r.headers.get('location'), doc = (h) => new JSDOM(h).window.document, words = (d) => d.querySelector('main').textContent.replace(/\s+/g, ' ');
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii', bank0: '', number0: '', name0: '', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '', password: PW };
// An app where every step is done, with telebirr and no card service.
const ready = async (t) => {
  const s = await startApp({ plans: ['starter', 'growth'], env: { SUPPORT_EMAIL: 'help@me.example', COMPANY_NAME: 'Yuii', LEGAL_COUNTRY: 'Ethiopia' } }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null });
  s.app.ai = { ...s.app.ai, name: 'anthropic' }; s.app.setup.ownAddress = () => true; s.config.legalReviewed = true; s.app.setup.save({ baseUrl: s.base }); costTest(s); secondTest(s);
  s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: s.config.ai.thirdLook, right: 40, total: 40, unsafe: 0, down: 0, cost: 0, problems: [], can: 40, answered: 39, rounds: [1, 2, 3].map(() => ({ right: 40, total: 40, unsafe: 0, down: 0 })), model: `anthropic/${s.config.ai.model}` }));
  assert.equal((await boss.post('/admin/transfers', SET)).status, 303); assert.deepEqual(s.app.setup.missing(), []); assert.equal(to(await boss.post('/admin/open', { open: 'yes' })), '/admin?ok=opened');
  return { s, boss, page: async (p = '/admin') => (await boss.get(p)).html };
};
const pay = async (o, ref, plan = 'starter') => o.post('/app/billing/transfer', { quote: /name="quote" value="([^"]+)"/.exec((await o.get(`/app/billing/transfer?plan=${plan}&months=1`)).html)[1], ref });

test('a link to Admin from an email or Telegram opens for the owner after signing in, and tells a stranger nothing', async (t) => {
  const { s } = await ready(t), out = s.browser();
  for (const p of ['/admin', '/admin/transfers', '/admin/support/1', '/admin/no-such-page']) {
    const r = await out.get(p), a = [...doc(r.html).querySelectorAll('main a')].find((x) => /^Sign in$/.test(x.textContent)); assert.equal(r.status, 404, p); assert.equal(a?.getAttribute('href'), `/login?next=${encodeURIComponent(p)}`, p);
    // Every address there gives the same page, also one that does not exist.
    assert.equal(words(doc(r.html)), words(doc((await out.get('/admin/other')).html)));
  }
  assert.match((await out.get('/login?next=%2Fadmin%2Ftransfers')).html, /name="next" value="\/admin\/transfers"/); assert.equal(to(await out.raw('/login', { email: 'boss@example.com', password: PW, next: '/admin/transfers' })), '/admin/transfers'); assert.match((await out.get('/admin/transfers')).html, /Where the money goes/);
  // A page that is not there, anywhere else or for a shop owner who is signed in, says nothing of it.
  assert.doesNotMatch((await s.browser().get('/nothing')).html, /Do you run this app/); const o = await s.owner('o@example.com'), no = await o.get('/admin/transfers'); assert.equal(no.status, 404); assert.doesNotMatch(no.html, /Do you run this app/);
});

test('on a phone, where the menu at the side is hidden, every page of Admin can still be reached', async (t) => {
  const { s, page } = await ready(t); assert.match(fs.readFileSync(new URL('../public/app.css', import.meta.url), 'utf8'), /\.side\{display:none\}/);
  const d = doc(await page()), links = new Set([...d.querySelectorAll('main a')].map((a) => a.getAttribute('href'))), menu = [...d.querySelectorAll('.side nav a')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith('/admin') && h !== '/admin');
  assert.ok(menu.includes('/admin/transfers')); assert.deepEqual(menu.filter((h) => !links.has(h)), []); assert.equal(s.app.transfers.count(), 0, 'also on a day when no payment waits');
  // The same for a shop owner: what the menu at the side has stands on Home, in the bar below, or under "More".
  const o = await s.owner('o@example.com'), pages = [doc((await o.get(o.at(''))).html), doc((await o.get(o.at('/more'))).html)], all = new Set(pages.flatMap((x) => [...x.querySelectorAll('main a, .dock a')].map((a) => a.getAttribute('href')))); assert.deepEqual([...pages[0].querySelectorAll('.side nav a')].map((a) => a.getAttribute('href')).filter((h) => !all.has(h)), []);
});

test('closing the app for new sign-ups again is no new setup: Today stays on top, and nobody who is in is locked out', async (t) => {
  const { s, boss, page } = await ready(t), heads = async () => [...doc(await page()).querySelectorAll('main h2')].map((x) => x.textContent), o = await s.owner('o@example.com');
  assert.equal(to(await boss.post('/admin/open', { open: 'no' })), '/admin?ok=shut'); let d = doc(await page()); assert.equal(d.querySelector('h1').textContent, 'Admin'); assert.equal((await heads())[0], 'Today'); assert.match(words(d), /New sign-ups are closed\. Open the steps/); assert.doesNotMatch(words(d), /Every step is done/); assert.ok(d.querySelector('form[action="/admin/open"] button[value="yes"]'));
  assert.equal((await o.get(o.at(''))).status, 200); for (const p of ['/signup', '/', '/pricing', '/how', '/for/salon', '/guides']) assert.match((await s.browser().get(p)).html, /not open right now/, p); assert.doesNotMatch((await s.browser().get('/login')).html, /not open right now/);
  // Something that is really missing brings the steps back to the top. So does an app that nobody uses yet.
  s.config.legalReviewed = false; assert.equal((await heads())[0], 'The steps'); s.config.legalReviewed = true; s.db.run("DELETE FROM accounts WHERE email='o@example.com'"); assert.equal((await heads())[0], 'The steps');
});

test('a price in birr stands beside what the terms promise, and money that went back leaves no paper that says it is here', async (t) => {
  const { s, boss, page } = await ready(t), o = await s.owner('o@example.com'), box = doc(await page('/admin/transfers')); assert.match(words(doc((await s.browser().get('/terms')).html)), /at least 30 days before a price goes up/); assert.match(words(box), /Your terms promise an email at least 30 days before a price goes up/); assert.ok(box.querySelector('form a[href="/admin/news"]'));
  await pay(o, 'DAB1XY9Z2K'); const w = s.db.get('SELECT * FROM transfers'); await boss.post(`/admin/transfers/${w.id}`, { do: 'received', ref: w.ref }); const at = `/admin/account/${o.account().id}`, row = s.db.get('SELECT * FROM hand_plans'); assert.match((await o.get(`/app/billing/paid/${row.id}`)).html, /We have your payment/);
  assert.match(words(doc(await page('/admin/transfers'))), /or did you give the money back\? Open the page of the account/); assert.match(words(doc(await page(at))), /Did you give all of the money back\?.*press "It was a mistake" at that plan.*the app sends no email about it/);
  // What the sentence says is what happens.
  const mails = (await s.mails()).length; assert.equal(s.app.numbers.income().customers, 1); assert.equal((await boss.post(`${at}/hand/${row.id}`, { do: 'mistake' })).status, 303); assert.equal((await o.get(`/app/billing/paid/${row.id}`)).status, 404); assert.doesNotMatch((await o.get('/app/billing')).html, /What you paid/); assert.equal(s.app.numbers.income().customers, 0); s.app.hands.work(); assert.equal((await s.mails()).length, mails); assert.doesNotMatch(words(doc(await page(at))), /Did you give all of the money back/);
});

test('LAUNCH.md names the steps, pages and buttons that are there, and its way with telebirr alone works', async (t) => {
  const { s, boss, page } = await ready(t), text = fs.readFileSync(new URL('../LAUNCH.md', import.meta.url), 'utf8'), d = doc(await page()), steps = [...d.querySelectorAll('.steplist > li > div > h3')].map((x) => x.firstChild.textContent.trim());
  assert.deepEqual([...text.split('## 3.')[1].split('## 4.')[0].matchAll(/^\| \*\*(.+?)\*\* \|/gm)].map((m) => m[1]), steps);
  const seen = (await Promise.all(['/admin', '/admin/transfers', '/admin/accounts', '/admin/support', '/admin/alerts', '/admin/two-step', '/admin/outside'].map(page))).join(' ').replace(/&quot;/g, '"'); for (const name of ['Paid by transfer', 'Support', 'Today', 'Accounts', 'Numbers', 'Better words', 'Testers', 'Email all account holders', 'Two-step sign-in', 'Alerts in Telegram', 'Backups away from the server', 'Download a backup', 'Prepared shops']) { assert.ok(text.includes(name), `LAUNCH: ${name}`); assert.ok(seen.includes(name), name); }
  // Trying the way with telebirr before opening: a tester sends a made-up number, the owner says "Received", and the plan starts. No money moves.
  assert.match(text, /made-up number/); await boss.post('/admin/open', { open: 'no' }); const link = s.app.testers.create().split(s.base)[1], x = s.browser(); await x.post('/signup', { email: 'try@example.com', password: PW, agree: 'yes', invite: new URL(link, s.base).searchParams.get('invite') });
  const token = (await s.mails()).filter((m) => m.to[0] === 'try@example.com').at(-1).text.match(/token=([\w-]+)/)[1]; await x.post('/confirm', { token, password: PW }); assert.equal((await pay(x, 'TEST12345')).status, 303); const w = s.db.get('SELECT * FROM transfers'); assert.match(words(doc(await page('/admin/transfers'))), /Test account/); await boss.post(`/admin/transfers/${w.id}`, { do: 'received', ref: w.ref });
  assert.match((await x.get('/app/billing')).html, /Starter/); assert.equal(s.app.numbers.income().customers, 0, 'a test account is no income');
});
