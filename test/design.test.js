// The design: every page uses the shared parts, colors stay readable, pages travel light, and old shops keep their look.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import zlib from 'node:zlib';
import { startApp } from './helpers.js';
import { masked, unmasked } from '../src/crypto.js';
import { apart, inkFor, rimFor } from '../src/widget-api.js';
import { asHtml } from '../src/email.js';
import { daily } from '../src/report.js';
import { ICON_NAMES, bars, icon, meter } from '../src/pages/parts.js';

const css = fs.readFileSync(new URL('../public/app.css', import.meta.url), 'utf8');
const DAY = 86400000;

test('letters on any shop color can be read, and a pale or dark color gets an edge', () => {
  let least = 99;
  for (let r = 0; r <= 255; r += 15) for (let g = 0; g <= 255; g += 15) for (let b = 0; b <= 255; b += 15) {
    const hex = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join(''); least = Math.min(least, apart(hex, inkFor(hex)));
    const [day, night] = rimFor(hex); assert.ok(apart(hex, '#ffffff') >= 3 || day !== 'transparent', hex); assert.ok(apart(hex, '#1c1712') >= 3 || night !== 'transparent', hex);
  }
  assert.ok(least >= 4.5, `the weakest is ${least.toFixed(2)} to 1`);
});
test('the words of the app can be read on every surface, in light and in dark', () => {
  const looks = [css.slice(css.indexOf(':root{'), css.indexOf('/* The dark look')), css.slice(css.indexOf(':root.own[data-look=dark]{'))].map((part) => Object.fromEntries([...part.slice(0, part.indexOf('\n}')).matchAll(/--([\w-]+):(#[0-9a-f]{3,6})\b/g)].map(([, k, v]) => [k, v.length === 4 ? '#' + [...v.slice(1)].map((x) => x + x).join('') : v])));
  for (const c of looks) {
    for (const [text, on] of [['ink', 'paper'], ['ink', 'card'], ['ink', 'sunk'], ['soft', 'paper'], ['soft', 'card'], ['soft', 'sunk'], ['link', 'paper'], ['link', 'card'], ['link', 'go-soft'], ['go-ink', 'go'], ['go-ink', 'go-over'], ['red', 'card'], ['red', 'paper'], ['red', 'red-soft'], ['ok', 'ok-soft'], ['gold-ink', 'gold-soft'], ['ink', 'red-soft'], ['ink', 'gold-soft'], ['ink', 'ok-soft'], ['code-ink', 'code']]) assert.ok(apart(c[text], c[on]) >= 4.5, `${text} on ${on}: ${apart(c[text], c[on]).toFixed(2)}`);
    for (const on of ['card', 'paper']) assert.ok(apart(c.edge, c[on]) >= 3, `the edge of a field on ${on}`);
  }
  // The dark look stands twice, once for the device's choice and once for the owner's. They have to be the same.
  const names = (from) => { const x = css.slice(css.indexOf(from) + from.length); return x.slice(0, x.indexOf('}')).replace(/\s+/g, ' ').trim(); };
  assert.equal(names(':root.own:not([data-look=light]){'), names(':root.own[data-look=dark]{'));
});
test('colors stand in one place, and pages carry no style of their own', () => {
  const rest = css.slice(css.indexOf('/* 2. Text and the page */')), used = [...rest.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toLowerCase());
  // The closing band and the poster look the same in light and dark, so these few are named there.
  assert.deepEqual([...new Set(used)].filter((c) => !['#fff', '#211a14', '#dcebe3', '#0b4d3b', '#f3eee4'].includes(c)), []);
  for (const f of fs.readdirSync(new URL('../src/pages/', import.meta.url))) { const s = fs.readFileSync(new URL(`../src/pages/${f}`, import.meta.url), 'utf8'); assert.ok(!/ style="[^\["]/.test(s), f); assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(s), `${f} uses no emoji as an icon`); }
  for (const x of ICON_NAMES) assert.match(String(icon(x)), /<path d="M/);
  // The page of a shop has a small file of its own.
  const ofShop = new Set([...fs.readFileSync(new URL('../public/shop.css', import.meta.url), 'utf8').matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]));
  const known = new Set([...css.matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]));
  for (const f of fs.readdirSync(new URL('../src/pages/', import.meta.url))) for (const [, names] of fs.readFileSync(new URL(`../src/pages/${f}`, import.meta.url), 'utf8').matchAll(/ class="([\w -]+)"/g)) for (const c of names.split(' ').filter(Boolean)) assert.ok(known.has(c) || (f === 'shop-page.js' && ofShop.has(c)), `${f} uses .${c}, which app.css does not know`);
});
test('numbers and little charts are right with nothing, a little and a lot', () => {
  assert.match(String(meter(0, 0, 'x')), /value="0"/); assert.match(String(meter(1990, 2000, 'x')), /high.*1,990.*of 2,000.*value="100"/s); assert.match(String(meter(99999, 10, 'x')), /value="100"/);
  const day = (answered, passed) => ({ label: '1 Dec', answered, passed }); assert.ok(!/NaN|undefined|false/.test(String(bars([day(0, 0), day(0, 0)])))); const h = String(bars([day(10000, 5), day(0, 1)])); assert.match(h, /10000 answered, 5 passed on/); for (const [, y] of h.matchAll(/ y="([-\d.]+)"/g)) assert.ok(Number(y) >= 0);
});
test('two weeks are counted on the shop’s own clock, without the owner’s tries', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), shop = o.shop(), at = (x) => Date.parse(x);
  s.clock.t = at('2026-12-21T09:00:00Z'); const chat = (test) => Number(s.db.run('INSERT INTO chats(shop_id,token_hash,language,is_test,created_at,last_at) VALUES(?,?,?,?,?,?)', shop.id, `x${test}`, 'en', test, 0, 0).lastInsertRowid), a = chat(0), b = chat(1);
  const say = (c, status, when) => s.db.run("INSERT INTO messages(chat_id,role,body,status,created_at) VALUES(?,'bot','x',?,?)", c, status, at(when));
  say(a, 'answered', '2026-12-20T21:30:00Z'); say(a, 'passed', '2026-12-20T20:30:00Z'); say(a, 'partial', '2026-12-08T00:10:00Z'); say(a, 'answered', '2026-12-07T10:00:00Z'); say(b, 'answered', '2026-12-21T08:00:00Z'); say(a, 'greeting', '2026-12-21T08:00:00Z');
  const d = daily(s.db, shop, s.clock.t); assert.equal(d.length, 14); assert.deepEqual(d.at(-1), { answered: 1, passed: 0, label: '21 Dec' }); assert.deepEqual(d.at(-2), { answered: 0, passed: 1, label: '20 Dec' }); assert.deepEqual(d[0], { answered: 1, passed: 0, label: '8 Dec' }); assert.equal(d.reduce((n, x) => n + x.answered + x.passed, 0), 3);
  // Around a change of the clocks, each day still stands there once.
  for (const [zone, now] of [['America/New_York', '2026-11-06T04:30:00Z'], ['America/New_York', '2026-03-13T04:10:00Z'], ['Europe/London', '2026-10-26T00:30:00Z'], ['Pacific/Apia', '2026-06-01T00:30:00Z']]) { const x = daily(s.db, { ...shop, timezone: zone }, at(now)).map((d) => d.label); assert.equal(new Set(x).size, 14, zone); for (let i = 1; i < 14; i++) assert.equal(Date.parse(`${x[i]} 2026 UTC`) - Date.parse(`${x[i - 1]} 2026 UTC`), DAY, `${zone} ${x}`); }
});
test('the home page says what needs the owner, and is calm when nothing does', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), shop = o.shop();
  let h = (await o.get(o.at(''))).html; assert.match(h, /<h1>Welcome<\/h1>/); assert.match(h, /Good next steps/); assert.match(h, /Nobody asked anything in these two weeks/); assert.ok(!/Needs you now|Nothing needs you/.test(h));
  await o.post(o.at('/try'), { q: 'How much is delivery?' }); await s.widget(shop, 'ask', { question: 'How much is delivery?' }); s.db.run('UPDATE shops SET seen_at=?, seen_origin=? WHERE id=?', s.clock.t, 'https://weyra.example', shop.id);
  h = (await o.get(o.at(''))).html; assert.match(h, /<h1>Home<\/h1>/); assert.match(h, /Nothing needs you right now/); assert.match(h, /A good next step/); assert.match(h, /1 answered, 0 passed on/);
  await s.widget(shop, 'ask', { question: 'Do you wrap gifts?' }); h = (await o.get(o.at(''))).html; assert.match(h, /Needs you now.*1 question is<?.*waiting for you/s); assert.ok(!/Nothing needs you/.test(h));
  // It is never called calm while the chat is off, the trial is over or the account is paused.
  await o.post(o.at(`/questions/${s.db.get('SELECT id FROM questions').id}/dismiss`)); s.db.run("UPDATE questions SET status='closed'"); const calm = async () => /Nothing needs you/.test((await o.get(o.at(''))).html); assert.ok(await calm());
  s.db.run('UPDATE shops SET chat_on=0 WHERE id=?', shop.id); assert.ok(!(await calm())); assert.match((await o.get(o.at(''))).html, /Your chat is switched off/); s.db.run('UPDATE shops SET chat_on=1 WHERE id=?', shop.id); s.db.run("UPDATE accounts SET paused_at=1, paused_reason='x' WHERE id=?", o.account().id); assert.ok(!(await calm())); s.db.run('UPDATE accounts SET paused_at=NULL WHERE id=?', o.account().id); const end = o.account().trial_ends_at; s.db.run('UPDATE accounts SET trial_ends_at=1 WHERE id=?', o.account().id); assert.ok(!(await calm())); s.db.run('UPDATE accounts SET trial_ends_at=? WHERE id=?', end, o.account().id); assert.ok(await calm());
  // Ten thousand questions still give one short page.
  const c = s.db.get('SELECT id FROM chats WHERE is_test=0').id; s.db.tx(() => { for (let i = 0; i < 10000; i++) { s.db.run("INSERT INTO messages(chat_id,role,body,status,created_at) VALUES(?,'bot','x',?,?)", c, i % 10 ? 'answered' : 'passed', s.clock.t - (i % (13 * 24)) * 3600000); if (i % 10 === 0) s.db.run("INSERT INTO questions(shop_id,chat_id,body,norm,status,reason,created_at) VALUES(?,?,'Q?',?,'open','unknown',?)", shop.id, c, `q${i}`, s.clock.t); } });
  const began = performance.now(); h = (await o.get(o.at(''))).html; assert.ok(performance.now() - began < 1000); assert.match(h, /1,000 questions are/); assert.match(h, /999\+/); assert.ok(h.length < 30000, String(h.length));
});
test('the owner picks light or dark for their pages, and one for the chat', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner();
  assert.match((await o.get('/app/account')).html, /<html lang="en" class="own">/); const r = await o.post('/app/account/look', { look: 'dark' }); assert.match(r.headers.getSetCookie().join(), /look=dark; Path=\/; Max-Age=31536000; SameSite=Lax/);
  assert.match((await o.get('/app/account')).html, /class="own" data-look="dark"/); assert.ok(!/data-look/.test((await o.get('/')).html), 'the public pages stay light'); await o.post('/app/account/look', { look: '"><script>' }); assert.match((await o.get('/app/account')).html, /<html lang="en" class="own">/);
  const look = async () => (await s.widget(o.shop(), 'config')).data.look, set = (v) => o.post(o.at('/settings'), { name: 'Weyra Home', domains: 'weyra.example', timezone: 'UTC', language: 'auto', color: '#0b5f49', chat_on: 'yes', ...(v ? { look: v } : {}) });
  assert.equal(await look(), 'light'); await set('dark'); assert.equal(await look(), 'dark'); assert.match((await o.get(`/c/${o.shop().key}`)).html, /data-look="dark"/); await set('auto'); assert.equal(await look(), 'auto'); assert.match((await o.get(`/c/${o.shop().key}`)).html, /class="own">/); await set('pink'); assert.equal(await look(), 'light');
  assert.equal(o.shop().color, '#0b5f49'); assert.equal((await o.get('/admin/design')).status, 404); const boss = await s.owner('boss@example.com', { shop: null }), d = await boss.get('/admin/design'); assert.equal(d.status, 200); assert.ok(!/undefined|\[object|NaN/.test(d.html.replace(/value="[\w-]{20,}"/g, "")), "the form code is random and may hold any letters");
});
test('pages and files travel packed, and the form code looks different each time', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const raw = (path, accept) => new Promise((done, bad) => http.get(s.base + path, { headers: accept ? { 'accept-encoding': accept } : {} }, (r) => { const c = []; r.on('data', (x) => c.push(x)); r.on('end', () => done({ h: r.headers, status: r.statusCode, body: Buffer.concat(c) })); }).on('error', bad));
  const plain = await raw('/'), gz = await raw('/', 'gzip, deflate, br'); assert.ok(!plain.h['content-encoding']); assert.equal(gz.h['content-encoding'], 'gzip'); assert.match(gz.h.vary, /Accept-Encoding/); assert.equal(Number(gz.h['content-length']), gz.body.length); assert.match(zlib.gunzipSync(gz.body).toString(), /even while you sleep/); assert.ok(gz.body.length < plain.body.length / 2);
  const css1 = await raw('/app.css', 'br'), css2 = await raw('/app.css'); assert.equal(css1.h['content-encoding'], 'br'); assert.deepEqual(zlib.brotliDecompressSync(css1.body), css2.body); assert.ok(!(await raw('/icon-512.png', 'gzip, br')).h['content-encoding']); assert.ok(!(await raw('/fonts/figtree-latin-wght-normal.woff2', 'br')).h['content-encoding']);
  // What a first visit to the front page needs before it can be read, and what the chat box costs a shop's website before anybody opens it.
  const size = async (p) => (await raw(p, 'br, gzip')).body.length; const first = gz.body.length + css1.body.length + (await size('/fonts/figtree-latin-wght-normal.woff2')), box = await size('/widget.js'); assert.ok(first < 60000, `the front page: ${first}`); assert.ok(box < 9000, `the chat box: ${box}`);
  for (const x of ['abc', 'a'.repeat(64)]) { assert.equal(unmasked(masked(x)), x); assert.notEqual(masked(x), masked(x)); } const o = await s.owner(), code = async () => (await o.get('/app/account')).html.match(/name="_csrf" value="([^"]+)"/)[1], [a, b] = [await code(), await code()]; assert.notEqual(a, b);
  for (const c of [a, b]) assert.equal((await o.raw('/app/account/look', { _csrf: c, look: 'light' })).status, 303); for (const c of ['', 'x', a.slice(0, -4), 'A'.repeat(a.length)]) assert.equal((await o.raw('/app/account/look', { _csrf: c, look: 'light' })).status, 403, c);
});
test('headings go down one level at a time, and every menu is there, for no shop, one and two', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), boss = await s.owner('boss@example.com', { shop: null }); s.db.run('UPDATE accounts SET plan=?, plan_status=?, plan_period_end=? WHERE id=?', 'growth', 'active', s.clock.t + 20 * DAY, o.account().id); await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' }); await o.post(o.at('/posts/new'), { body: 'Hi', do: 'draft' });
  const steps = async (b, p) => { const h = (await b.get(p)).html, l = [...h.matchAll(/<h([1-6])/g)].map((m) => Number(m[1])); assert.equal(l[0], 1, p); assert.equal(l.filter((x) => x === 1).length, 1, `${p} has one title`); for (let i = 1; i < l.length; i++) assert.ok(l[i] <= l[i - 1] + 1, `${p}: ${l}`); return h; };
  for (const p of ['/', '/pricing', '/guides', '/guides/facts', '/privacy', '/terms', '/login', '/signup', '/nope']) await steps(s.browser(), p);
  for (const p of ['', '/questions', '/facts', '/try', '/chats', '/report', '/posts', '/posts/new', '/channels', '/install', '/settings', '/telegram', '/more', '/facts/start', '/facts/find', '/poster']) await steps(o, o.at(p));
  const side = (h) => /<div class="side">/.test(h); for (const p of ['/app/billing', '/app/account']) { const h = await steps(o, p); assert.ok(side(h)); assert.match(h, new RegExp(`href="${p}" aria-current="page"`)); assert.match(h, /Add a shop/); assert.ok(!side(await steps(boss, p)), 'no shop, no shop menu'); }
  for (const p of ['/admin', '/admin/plans', '/admin/transfers', '/admin/prepared', '/admin/accounts', '/admin/testers', '/admin/news', '/admin/two-step', '/admin/alerts', '/admin/outside', '/admin/design']) { const h = await steps(boss, p); assert.match(h, new RegExp(`href="${p}" aria-current="page"`)); assert.equal(h.match(/Sign out/g).length >= 2, true); }
  await o.post('/app/new', { name: 'Second', timezone: 'UTC' }); assert.ok(!side(await steps(o, '/app/billing')), 'with two shops, neither is picked for them'); assert.match(await steps(o, o.at('')), /All my shops/); await steps(o, '/app');
});
test('emails are readable, show the whole address, and hold no code from outside', () => {
  const h = asHtml('Hi <b>you</b>\n\nOpen this link:\nhttps://a.example/x?y=1&z="2\nThen sign in.\n\nSee https://b.example.', 'Melsi & Co');
  assert.match(h, /Melsi &amp; Co/); assert.match(h, /Hi &lt;b&gt;you/); assert.match(h, /href="https:\/\/a\.example\/x\?y=1&amp;z=&quot;2">https:\/\/a\.example\/x\?y=1&amp;z=&quot;2<\/a>/); assert.ok(!/<b>you|<script/.test(h)); assert.match(h, /Then sign in\./);
});
test('no page of a new owner has more than one main button', async (t) => {
  const { JSDOM } = await import('jsdom'), s = await startApp(); t.after(s.stop); const many = [], look = (name, r) => { if (r.status !== 200) return; const g = [...new JSDOM(r.html).window.document.querySelectorAll('.go')].filter((e) => !e.closest('details:not([open])') && !e.closest('[hidden]')); if (g.length > 1) many.push(`${name}: ${g.map((e) => e.textContent.trim()).join(', ')}`); };
  const v = s.browser(); for (const p of ['/signup', '/login', '/forgot', '/guides']) look(p, await v.get(p)); const e = await s.owner('new@example.com', { shop: null }); look('/app/new', await e.get('/app/new')); const o = await s.owner('o@example.com');
  const all = async (when) => { for (const p of ['', '/start', '/start?at=facts', '/start?at=try', '/start?at=share', '/facts', '/facts/start', '/facts/find', '/try', '/questions', '/products', '/products/new', '/requests', '/bookings', '/bookings/setup', '/pay', '/delivery', '/page', '/install', '/telegram', '/channels', '/posts', '/posts/new', '/report', '/settings', '/more', '/chats']) look(`${when}: ${p}`, await o.get(o.at(p))); for (const p of ['/app/billing', '/app/account', '/app/phone']) look(`${when}: ${p}`, await o.get(p)); };
  s.db.run('DELETE FROM facts'); await all('empty'); for (const [topic, body] of [['Delivery', 'It costs 150 birr.'], ['Opening hours', 'Every day 8 AM to 6 PM'], ['Ways to pay', 'Cash']]) await o.post(o.at('/facts'), { topic, body }); await o.post(o.at('/products/new'), { name: 'Pot', kid: '', kprice: '100', kstock: '0', do: 'save' }); await o.post(o.at('/products/settings'), { asks: 'order', currency: 'ETB' }); await all('begun'); assert.deepEqual(many, []);
});
