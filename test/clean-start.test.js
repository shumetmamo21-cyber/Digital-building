// A clean start: an empty database, and the app used from the first page on by a new shop owner, a salon, a shop that lives in Telegram, customers who write
// Amharic and Afaan Oromo, and the owner of the app. What the walks of 1 January 2027 found stands here, where no other test looked.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { costTest, secondTest, stamp, startApp } from './helpers.js';
import { IDEM, bot, shop } from './shop.js';
import am from '../src/words/am.js';
import om from '../src/words/om.js';

const PW = 'correct horse battery', DAY = 86400000, to = (r) => r.headers.get('location'), doc = (h) => new JSDOM(h).window.document;
// What somebody sees without opening anything: the main buttons on the page, and its words.
const seen = (e) => !e.closest('details:not([open])') && !e.closest('[hidden]'), mains = (d) => [...d.querySelectorAll('main .go')].filter(seen).map((e) => e.textContent.replace(/\s+/g, ' ').trim()), words = (d) => d.querySelector('main').textContent.replace(/\s+/g, ' ');

// ---- The app as its own process, as on a host, with the stand-in AI.
const free = () => new Promise((r) => { const s = http.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
function person(port, host) {
  const jar = new Map();
  const go = (method, url, form, headers = {}) => new Promise((ok, no) => {
    const q = http.request({ host: '127.0.0.1', port, path: url, method, headers: { host, 'x-forwarded-proto': 'https', 'x-forwarded-for': '10.0.0.1', cookie: [...jar].map((x) => x.join('=')).join('; '), ...(method === 'POST' ? { origin: `https://${host}`, 'content-type': 'application/x-www-form-urlencoded' } : {}), ...headers } }, (r) => {
      let html = ''; r.setEncoding('utf8'); r.on('data', (x) => { html += x; }); r.on('end', () => { for (const c of r.headers['set-cookie'] || []) { const [kv] = c.split(';'), i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); } ok({ status: r.statusCode, to: r.headers.location, html }); });
    }); q.on('error', no); q.end(typeof form === 'string' ? form : form && new URLSearchParams(form).toString());
  });
  return { go, post: async (url, form) => go('POST', url, { _csrf: /name="_csrf" value="([^"]+)"/.exec((await go('GET', '/app/account')).html)?.[1] || '', ...form }) };
}
test('as its own process with an empty disk: the first page leads to the setup, and a shop takes its first order', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clean-')), port = await free(), host = 'real.example'; let log = '';
  const c = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.js'], { cwd: path.join(import.meta.dirname, '..'), env: { PATH: process.env.PATH, PORT: String(port), DATA_DIR: dir, NODE_ENV: 'production', TRUST_PROXY_HOPS: '1', AI_PROVIDER: 'standin', ALLOW_STANDIN_AI: 'true' }, stdio: ['ignore', 'pipe', 'pipe'] });
  t.after(() => { if (c.exitCode === null && !c.signalCode) c.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); }); for (const s of [c.stdout, c.stderr]) s.on('data', (x) => { log += x; });
  const a = person(port, host), json = { origin: `https://${host}`, 'content-type': 'application/json' }; for (let i = 0; i < 100 && !(await a.go('GET', '/healthz').then((r) => r.status === 200, () => false)); i++) await new Promise((r) => { setTimeout(r, 100); });
  for (const p of ['/', '/signup', '/pricing', '/app']) assert.equal((await a.go('GET', p)).to, '/setup', p); assert.match((await a.go('GET', '/setup')).html, /your server(?:'|&#39;)s log, on the line with/);
  const code = /"code":"([^"]+)"/.exec(log)[1]; assert.equal((await a.go('POST', '/setup', { code, email: 'me@example.com', password: PW })).to, '/admin?ok=setup'); let d = doc((await a.go('GET', '/admin?ok=setup')).html); assert.equal(d.querySelectorAll('#next').length, 1); assert.match(d.querySelector('#next').textContent, /Fill in your name and details/); assert.deepEqual(mains(d), ['Save']);
  await a.post('/admin/details', { appName: 'Melsi', companyName: 'Hanna', legalCountry: 'Ethiopia', supportEmail: 'help@real.example' }); assert.match(doc((await a.go('GET', '/admin')).html).querySelector('#next').textContent, /Connect the AI\./);
  // While nobody can sign up, the page says so and leads on.
  d = doc((await person(port, host).go('GET', '/signup')).html); assert.match(words(d), /not open right now/); const on = [...d.querySelectorAll('main a')].map((x) => x.getAttribute('href')); assert.ok(on.includes('/write') && on.includes('/how')); for (const p of on) assert.equal((await person(port, host).go('GET', p)).status, 200, p);
  const at = /^\/app\/s\/\d+/.exec((await a.post('/app/new', { name: 'My shop', website: '', timezone: 'Africa/Addis_Ababa', trade: 'food' })).to)[0]; await a.post(`${at}/facts`, { topic: 'Delivery', body: 'Delivery costs 150 birr.' }); assert.match((await a.post(`${at}/start/try`, { q: 'How much is delivery?' })).html, /It used/);
  await a.post(`${at}/products/new`, { name: 'Shiro', kid: '', kprice: '120', kstock: '0', do: 'save' }); await a.post(`${at}/products/settings`, { asks: 'order', currency: 'ETB' });
  const key = /\/c\/([\w-]+)/.exec((await a.go('GET', `${at}/start?at=share`)).html)[1], guest = person(port, host), call = async (what, body) => { const r = await guest.go(body ? 'POST' : 'GET', `/w/v1/${key}/${what}`, body && JSON.stringify(body), json); return { status: r.status, data: JSON.parse(r.html) }; };
  assert.equal((await call('ask', { question: 'How much is delivery?', lang: 'en' })).data.answer, 'Delivery costs 150 birr.'); const kind = (await call('menu?lang=en')).data.products[0].kinds[0].id, o = await call('order', { lang: 'en', idem: IDEM(), kind: 'order', currency: 'ETB', name: 'Sara', phone: '0911 23 45 67', place: 'Bole', total: 12000, lines: [{ kind, count: 1 }] }); assert.equal(o.status, 200, JSON.stringify(o.data));
  d = doc((await a.go('GET', at)).html); assert.deepEqual(mains(d), ['Open requests']); const no = /requests\/(\d+)"/.exec((await a.go('GET', `${at}/requests`)).html)[1]; await a.post(`${at}/requests/${no}`, { to: 'confirmed', from: 'new', do: 'confirmed' }); assert.match((await a.go('GET', `${at}/requests?show=confirmed`)).html, /Request 101/);
  assert.ok(!/ReferenceError|TypeError/.test(log)); c.kill('SIGTERM'); await new Promise((r) => { c.once('exit', r); });
});

// ---- The owner of the app
test('at every stage of the setup there is one next step and at most one main button, and opening never stands beside the check or the rehearsal', async (t) => {
  const s = await startApp({ plans: 'new' }); t.after(s.stop); const c = s.config, b = await s.owner('boss@example.com', { shop: null }); s.db.run('UPDATE accounts SET free=1');
  s.app.setup.save({ signupsOpen: false }); Object.assign(c, { signupsOpen: false, supportEmail: '', companyName: '', legalCountry: '' }); c.email.provider = 'none'; c.ai.provider = 'none'; s.app.ai.name = 'none';
  const look = async (key) => {
    const n = s.app.check.next(); assert.equal(n.key, key); let d;
    for (const p of ['/admin', n.to.split('#')[0]]) { d = doc((await b.get(p)).html); assert.ok(d.querySelectorAll('#next').length <= 1, `${key} ${p}`); assert.ok(mains(d).length <= 1, `${key} on ${p}: ${mains(d)}`); assert.ok(d.querySelectorAll('.steplist > li > div > details[open]').length <= 1, `${key} ${p}: one step stands open`); }
    d = doc((await b.get('/admin')).html); assert.equal(d.querySelectorAll('#next').length, 1, key); return d;
  };
  await look('details'); Object.assign(c, { supportEmail: 'help@example.com', companyName: 'Hanna', legalCountry: 'Ethiopia' });
  await look('ai'); s.app.ai.name = 'anthropic'; c.ai.provider = 'anthropic'; c.ai.anthropicKey = 'sk-ant-x';
  assert.deepEqual(mains(await look('accuracy')), ['Run it three times']); s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: c.ai.thirdLook, right: 40, total: 40, unsafe: 0, down: 0, cost: 0, problems: [], can: 40, answered: 39, rounds: [1, 2, 3].map(() => ({ right: 40, total: 40, unsafe: 0, down: 0 })), model: `anthropic/${c.ai.model}` }));
  assert.deepEqual(mains(await look('second')), ['Run the test of the second check']); secondTest(s); s.db.run("DELETE FROM settings WHERE name='fresh_test'"); assert.deepEqual(mains(await look('fresh')), ['Run the test with fresh questions']); secondTest(s);
  await look('email'); c.email.provider = 'resend'; await look('address'); s.app.setup.ownAddress = () => true; s.app.setup.save({ baseUrl: s.base }); await look('plans'); costTest(s);
  // Most owners here are paid by telebirr, so that way comes first. The one for cards stands below it.
  let d = await look('payments'); assert.deepEqual(mains(d), ['Open paid by transfer']); assert.match(words(d), /By card, through Polar/);
  const r = await b.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Hanna', rate: '150', price_starter: '2900', price_growth: '', price_pro: '', password: PW }); assert.equal(to(r), '/admin/transfers?ok=saved');
  // What was saved leads on to the next step.
  d = doc((await b.get(to(r))).html); assert.match(d.querySelector('#next').textContent, /Read and approve/); assert.deepEqual(mains(d), ['Open this step']); assert.match(words(d), /On Shop owners see this on their page/);
  await look('legal'); Object.assign(c, { legalReviewed: true, refunds: 'Within 14 days.', hosting: 'Railway, in the Netherlands', legalDate: '1 January 2027' }); d = await look('check'); assert.deepEqual(mains(d), ['Check everything']); assert.equal(d.querySelectorAll('form[action="/admin/check"]').length, 1); assert.ok(!seen(d.querySelector('button[name=open]')), 'nobody is asked to open the app at the same time');
  s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('check_all',?)", JSON.stringify({ at: s.clock.t, version: c.version, lines: {} })); assert.deepEqual(mains(await look('rehearsal')), ['Open the rehearsal']);
  s.db.run("INSERT INTO rehearsals(email,started_at,ended_at,done) VALUES('ended-1',?,?,?)", s.clock.t, s.clock.t, JSON.stringify(Object.fromEntries(['signup', 'shop', 'ask', 'order', 'confirm', 'pay', 'renew'].map((k) => [k, s.clock.t])))); d = doc((await b.get('/admin/rehearsal')).html); assert.match(d.querySelector('#next').textContent, /Open your app/); assert.equal(mains(d).length, 1, 'after the rehearsal the page leads on');
  assert.deepEqual(mains(await look('open')), ['Open my app']); assert.equal(to(await b.post('/admin/open', { open: 'yes' })), '/admin?ok=opened'); assert.equal(s.app.check.next(), null); d = doc((await b.get('/admin')).html); assert.equal(d.querySelectorAll('#next').length, 0); assert.match(words(d), /No question waits for a shop/);
});
test('a large disk with much free space is not called full', async (t) => {
  const s = await startApp(); t.after(s.stop); const GB = 1024 ** 3, line = async (free, all) => { s.app.statfs = () => ({ blocks: all, bavail: free, bsize: GB / 1024 }); await s.app.check.run('boss@example.com'); return s.app.check.lines().find((l) => l.key === 'storage'); };
  assert.equal((await line(50 * 1024, 250 * 1024)).ok, true); const l = await line(100, 512); assert.equal(l.ok, false); assert.match(l.say, /80% of it is used and only 100 MB are free/);
});

// ---- A new shop
test('Home of a new shop: what a customer waits for comes first, and one thing has the main button', async (t) => {
  const x = await shop(t, {}), { s, o } = x, home = async () => doc((await o.get(o.at(''))).html);
  s.db.run('DELETE FROM facts'); assert.deepEqual(mains(await home()), ['Go on where you stopped']); s.db.run("UPDATE shops SET step='' WHERE id=?", o.shopId); let d = await home(); assert.deepEqual(mains(d), ['From your website, a text, or ready questions']); for (const l of ['am', 'om']) { s.db.run('UPDATE accounts SET lang=?', l); assert.equal(mains(await home()).length, 1, l); } s.db.run("UPDATE accounts SET lang='en'");
  for (const [a, b] of [['Delivery', 'Delivery costs 150 birr.'], ['Hours', 'We are open from 9 AM to 6 PM.'], ['Returns', 'Within 7 days.']]) await o.post(o.at('/facts'), { topic: a, body: b }); assert.deepEqual(mains(await home()), ['Try it']); s.db.run('UPDATE shops SET tried_at=1'); assert.deepEqual(mains(await home()), ['Share the chat']);
  // With products there, nobody is told to write them first, and the link leads to the box.
  await x.add({ name: 'Shiro', kprice: '120' }); d = doc((await o.get(o.at('/start?at=share'))).html); assert.match(words(d), /Tick "Order products"/); assert.doesNotMatch(words(d), /Write your products/); const there = [...d.querySelectorAll('main a')].map((a) => a.getAttribute('href')).find((h) => /products/.test(h)); assert.equal(there, o.at('/products#asks')); assert.ok(doc((await o.get(there)).html).querySelector('#asks input[name=asks]')); assert.match((await o.get(o.at('/requests'))).html, /products#asks">Turn it on/);
  await x.on('order'); await s.widget(o.shop(), 'ask', { question: 'Do you sell bicycles?', lang: 'en' }); assert.equal((await x.order({ total: 12000, lines: [{ kind: x.kind('Shiro').id, count: 1 }] })).status, 200);
  s.db.run('UPDATE shops SET tried_at=NULL, seen_at=NULL, live_at=NULL'); d = await home(); assert.deepEqual(mains(d), ['Reply']); assert.ok(words(d).indexOf('Needs you now') < words(d).indexOf('Good next steps')); assert.equal((words(d).match(/Needs you now/g) || []).length, 1);
  // "Hello" is no question, so the sum is what was answered and what was passed on.
  await s.widget(o.shop(), 'ask', { question: 'Hello', lang: 'en' }); assert.match(words(await home()), /1question asked0answered by the chat1passed to you/); assert.match(words(doc((await o.get(o.at('/report'))).html)), /1question 0answered 1passed|1question0answered1passed/);
});
test('the money has its name, also in the examples, and an hour and a half is one hour', async (t) => {
  const x = await shop(t, {}), { s, o } = x, page = async (p) => (await o.get(o.at(p))).html; s.db.run("UPDATE shops SET trade='salon'"); s.db.run('DELETE FROM facts');
  assert.match(await page('/products/new'), /Price in birr/); assert.match(await page('/facts/start'), /for 150 birr\. Other cities in 3 to 5 days for 300 birr\./); assert.match(await page('/facts/start'), /from 2,000 birr on/); assert.doesNotMatch(await page('/facts/start'), /\$\d/); assert.match(await page('/bookings/setup'), />1 hour and 30 minutes</);
  s.db.run("UPDATE shops SET timezone='America/New_York', currency=''"); assert.match(await page('/products/new'), /Price in USD/); assert.match(await page('/facts/start'), /for \$3\./); s.db.run("UPDATE shops SET timezone='Africa/Addis_Ababa'");
  for (const [l, re] of [['am', /ዋጋ በብር/], ['om', /Gatii, qarshiin/]]) { s.db.run('UPDATE accounts SET lang=?', l); assert.match(await page('/products/new'), re); }
  // The name of the plan ends its sentence as Amharic does.
  s.db.run("UPDATE accounts SET lang='am'"); assert.match(words(doc((await o.get('/app/billing')).html)), /ነጻ ሙከራ።/);
});
test('a salon that takes no orders writes down a booking, and a shop that has just paid is not asked to pay again', async (t) => {
  const x = await shop(t, { app: { plans: ['starter'] } }), { s, o } = x; await x.add({ name: 'Haircut', kprice: '300' }); await x.on('visit'); let d = doc((await o.get(o.at('/requests'))).html); const a = [...d.querySelectorAll('main a')].find((y) => /Write down/.test(y.textContent)); assert.match(a.textContent, /Write down a booking/); d = doc((await o.get(a.getAttribute('href'))).html); assert.ok(d.querySelector('#add form')); await x.on('visit', 'order'); assert.match((await o.get(o.at('/requests'))).html, /requests\/write">(?:<svg.*?<\/svg>)?Write down an order/);
  const boss = await s.owner('boss@example.com', { shop: null }); s.app.ai.name = 'fake'; costTest(s, 0.1); await boss.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Hanna', rate: '150', price_starter: '2900', price_growth: '', price_pro: '', password: PW }); const plan = async () => mains(doc((await o.get('/app/billing')).html));
  assert.deepEqual(await plan(), ['Pay by telebirr or bank']); s.app.hands.give(o.account(), { plan: 'starter', months: 1, amount: 290000, currency: 'ETB', once: 'x' }); assert.deepEqual(await plan(), []); assert.match((await o.get('/app/billing')).html, /href="\/app\/billing\/transfer"/); s.clock.t += 26 * DAY; assert.deepEqual(await plan(), ['Pay by telebirr or bank']);
});

// ---- Telegram, and customers who write Amharic or Afaan Oromo
const SOLD = { en: ['Tibs', 'What does Tibs cost?', /Sold out right now: Tibs/, 'Tell me when it is back'], am: ['ጥብስ', 'ጥብስ ዋጋው ስንት ነው?', /አሁን ያለቀ፦ ጥብስ/, 'ተመልሶ ሲገኝ ይንገሩኝ'], om: ['Waaddii', 'Waaddiin gatiin isaa meeqa?', /Amma kan dhumate: Waaddii/, "Yeroo deebi'u natti himaa"] };
test('a question about something sold out that goes to the shop: the customer can still ask to hear when it is back, in each language, on the web and in Telegram', async (t) => {
  const silent = { name: 'scripted', answer: async (i) => ({ data: { kind: 'unknown', about: 'stock', yes: '', fact_ids: [], answer: '', missing: '', language: /[\u1200-\u137f]/.test(i.question) ? 'am' : /Waad/.test(i.question) ? 'om' : 'en' }, cost: 1 }), check: async () => ({ data: { supported: true, reason: 'ok' }, cost: 1 }) };
  const x = await bot(t, { app: { ai: silent } }), { s, o } = x; let who = 60;
  for (const [l, [name, ask, said, button]] of Object.entries(SOLD)) {
    await x.add({ name, kprice: '350' }); assert.equal((await o.post(o.at(`/products/stock/${x.kind(name).id}`), { stock: 'no' })).status, 303);
    const r = (await s.widget(o.shop(), 'ask', { question: ask, lang: l })).data; assert.equal(r.status, 'passed', l); assert.match(r.answer, said); assert.equal(r.tell?.length, 1, `${l}: ${JSON.stringify(r)}`); assert.equal(r.tell[0].say, button); assert.equal(r.tell[0].id, x.kind(name).id);
    const m = (await x.write(who++, ask, { lang: l })).find((y) => said.test(y.text)); assert.ok(m, l); assert.ok(m.reply_markup.inline_keyboard.flat().some((b) => b.text === button), l);
    // Something else that the shop does not know offers nothing.
    assert.equal((await s.widget(o.shop(), 'ask', { question: 'Do you sell bicycles?', lang: l })).data.tell, undefined);
    // The three names mean the same dish, so only one of them stands in the list at a time.
    await o.post(o.at(`/products/${x.kind(name).product_id}/delete`));
  }
});
test('a shop that lives in Telegram: first its owner gets the questions, and the menu counts them by their right name', async (t) => {
  const x = await bot(t, {}), { s, o } = x, page = async () => doc((await o.get(o.at('/telegram'))).html); let d = await page(); assert.deepEqual(mains(d), ['Send questions to my Telegram']);
  await x.write(7, `/start ${/start=(owner_[\w-]+)/.exec(d.querySelector('main').innerHTML)[1]}`); assert.deepEqual(mains(await page()), ['Copy the link']); await x.write(50, 'Do you sell bicycles?');
  for (const [l, label] of [['en', 'Questions for you: 1'], ['am', 'ለእርስዎ የመጡ ጥያቄዎች: 1'], ['om', 'Gaaffilee isiniif dhufan: 1']]) { s.db.run('UPDATE accounts SET lang=?', l); const m = (await x.write(7, '/shop')).at(-1), all = m.reply_markup.inline_keyboard.flat().map((b) => b.text); assert.ok(all.includes(label), `${l}: ${all}`); }
  s.db.run("UPDATE accounts SET lang='en'"); const r = await o.post(o.at('/telegram/helper'), {}); assert.deepEqual(mains(doc(r.html || (await o.get(to(r))).html)), ['Copy the link']);
});
test('every button speaks to people in the polite form', () => {
  // The form for a friend, where the rules of src/words/README.md ask for the polite one. Only whole texts without a full stop are buttons and labels.
  const friend = { am: /(?:^|\s)(?:ቀይር|ላክ|ላኩልኝ|አሳይ|አስተዳድር|ክፈት|ሰርዝ|ጻፍ|ምረጥ|አስቀምጥ|ሞክር|አቁም|ዝጋ)$/, om: /(?:^|\s)(?:jijjiiri|ergi|agarsiisi|haqi|barreessi|filadhu|banaadhu|dhaabi|cufi|yaali|ilaali)$/ };
  for (const [l, book] of [['am', am], ['om', om]]) for (const [k, v] of Object.entries(book)) assert.ok(!friend[l].test(v), `${l}: "${k}" is "${v}"`);
});
test('the steps at the top of LAUNCH.md name buttons and pages that are there', async (t) => {
  const s = await startApp(); t.after(s.stop); const b = await s.owner('boss@example.com', { shop: null }); s.app.ai.name = 'anthropic'; s.app.fresh.save((await import('./helpers.js')).freshFile());
  const text = fs.readFileSync(new URL('../LAUNCH.md', import.meta.url), 'utf8').split('## What to do next')[1].split('\n## ')[0], names = [...text.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1].replace(/\.$/, '')); let all = ''; for (const p of ['/admin', '/admin/plans', '/admin/results', '/admin/check', '/admin/rehearsal']) all += ` ${words(doc((await b.get(p)).html))}`;
  // "Copy all results" and "Open my app" come only when there is a result, and when every step is done.
  const later = new Set(['Copy all results', 'Open my app', 'Your next step', 'Setup', 'Does the app run for you already?']); assert.ok(names.length > 12); for (const n of names) assert.ok(later.has(n) || all.includes(n), n);
});
