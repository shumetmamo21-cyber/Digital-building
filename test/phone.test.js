// The app on the owner's phone, and its notifications. The service of the browser is a stand-in here; the encryption is the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import { startApp } from './helpers.js';
import { shop, two } from './shop.js';
import { goodAddress, goodKeys, isQuiet, seal, waits } from '../src/push.js';
import { nameOf } from '../src/pages/phone.js';

const b = (s) => Buffer.from(s, 'base64url'), t64 = (x) => Buffer.from(x).toString('base64url'), MINUTE = 60000, HOUR = 60 * MINUTE;
// What a phone does: it makes two keys, and opens what comes with them.
function device(host = 'fcm.googleapis.com') {
  const e = crypto.createECDH('prime256v1'); e.generateKeys(); const auth = crypto.randomBytes(16), id = crypto.randomBytes(8).toString('hex');
  return { endpoint: `https://${host}/send/${id}`, p256dh: t64(e.getPublicKey()), auth: t64(auth), open(body) {
    const salt = body.subarray(0, 16), from = body.subarray(21, 86), h = (k, s, i, n) => Buffer.from(crypto.hkdfSync('sha256', k, s, i, n)), base = h(e.computeSecret(from), auth, Buffer.concat([Buffer.from('WebPush: info\0'), e.getPublicKey(), from]), 32);
    const d = crypto.createDecipheriv('aes-128-gcm', h(base, salt, 'Content-Encoding: aes128gcm\0', 16), h(base, salt, 'Content-Encoding: nonce\0', 12)); d.setAuthTag(body.subarray(-16)); const plain = Buffer.concat([d.update(body.subarray(86, -16)), d.final()]); assert.equal(plain.at(-1), 2); return JSON.parse(plain.subarray(0, -1).toString());
  } };
}
async function phones(t, o) {
  const x = await shop(t, o), { s } = x, got = [], all = new Map(); let status = 201;
  s.app.fetchPush = async (url, q) => { const d = all.get(url); got.push({ url, headers: q.headers, data: d ? d.open(q.body) : null, options: q }); return { status: typeof status === 'function' ? status(url) : status }; };
  const on = async (who = x.o, { d = device(), ...v } = {}) => { all.set(d.endpoint, d); const r = await fetch(`${s.base}/app/phone/on`, { method: 'POST', headers: { cookie: [...who.jar].map(([k, y]) => `${k}=${y}`).join('; '), origin: s.base, 'content-type': 'application/json', accept: 'application/json', 'x-csrf': await who.csrf(), 'user-agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0 Mobile Safari/537.36' }, body: JSON.stringify({ endpoint: d.endpoint, p256dh: d.p256dh, auth: d.auth, kinds: ['question', 'request', 'payment'], quiet_from: '', quiet_to: '', zone: 'Africa/Addis_Ababa', ...v }) }), c = /phone=([\w-]+)/.exec(r.headers.get('set-cookie') || ''); if (c) who.jar.set('phone', c[1]); return { status: r.status, data: await r.json(), d }; };
  const calm = async () => { await new Promise((r) => { setTimeout(r, 20); }); await s.app.push.run(); };
  return { ...x, got, on, calm, says: (x2) => { status = x2; }, row: () => s.db.get('SELECT * FROM phones ORDER BY id DESC LIMIT 1') };
}
const ask = (x, q) => x.s.widget(x.o.shop(), 'ask', { question: q });

test('the encryption gives exactly the example of the standard, and only real services and keys are taken', () => {
  assert.equal(t64(seal('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', { own: b('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), salt: b('DGv6ra1nlYgDCS1FRnbzlw') })),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
  for (const u of ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/Q', 'https://wns2-db5p.notify.windows.com/w/?token=x']) assert.ok(goodAddress(u), u);
  for (const u of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'https://a:b@fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.example/x', 'https://evilpush.apple.com.example/x', 'https://127.0.0.1/x', 'https://169.254.169.254/latest', 'https://localhost/x', 'https://notpush.apple.community/x', 'file:///etc/passwd', '', null, {}, `https://fcm.googleapis.com/${'a'.repeat(1100)}`]) assert.ok(!goodAddress(u), String(u));
  const d = device(); assert.ok(goodKeys(d.p256dh, d.auth)); assert.ok(!goodKeys(t64(Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)])), d.auth), 'a point that is not on the curve'); assert.ok(!goodKeys(d.p256dh, 'abc')); assert.ok(!goodKeys('', '')); assert.ok(!goodKeys(d.p256dh.slice(0, 40), d.auth));
  const z = { zone: 'Africa/Addis_Ababa', quiet_from: '21:00', quiet_to: '07:00' }, at = (s) => Date.parse(`2026-12-21T${s}:00+03:00`); for (const [s, q] of [['20:59', false], ['21:00', true], ['03:00', true], ['06:59', true], ['07:00', false]]) assert.equal(isQuiet(z, at(s)), q, s); assert.equal(isQuiet({ ...z, quiet_from: '13:00', quiet_to: '14:00' }, at('13:30')), true); assert.equal(isQuiet({ ...z, quiet_from: '' }, at('23:00')), false);
  assert.equal(waits(z, at('20:58')), 120, 'a phone without internet gets nothing late, in the quiet hours'); assert.equal(waits(z, at('07:00')), 43200); assert.equal(waits({ ...z, quiet_from: '' }, at('20:58')), 43200);
  assert.equal(nameOf('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Version/17.0 Mobile Safari/604.1'), 'Safari, iPhone'); assert.equal(nameOf('Mozilla/5.0 (Linux; Android 14; SM-A145F) SamsungBrowser/25.0 Chrome/121 Mobile Safari/537.36'), 'Samsung Internet, Android'); assert.equal(nameOf('<b>'), 'Browser');
});
test('off until it is turned on, then a new question and a new request are told, without a word about the customer', async (t) => {
  const x = await phones(t), { s, o, db } = x; await two(x); await ask(x, 'Old unknown thing before?'); assert.equal(x.got.length, 0); assert.equal(db.get('SELECT count(*) n FROM phones').n, 0); assert.match((await o.get('/app/phone')).html, /They are off/);
  assert.equal((await x.on()).status, 200); let h = (await o.get('/app/phone')).html; assert.match(h, /Chrome, Android|>On</); assert.match(h, /Send me a test/); await x.calm(); assert.equal(x.got.length, 0, 'what came before is not told'); db.run("UPDATE questions SET status='replied'");
  s.clock.t += 5 * MINUTE; await ask(x, 'Can Sara Bekele, 0911 23 45 67, get a unicorn saddle?'); await x.calm(); assert.equal(x.got.length, 1); const g = x.got[0]; assert.equal(g.data.title, 'Weyra Home'); assert.equal(g.data.body, 'A customer has a new question for you.'); assert.equal(g.data.url, `/app/s/${o.shopId}/questions`); assert.doesNotMatch(JSON.stringify(g.data), /Sara|0911|unicorn/);
  assert.equal(g.options.redirect, 'manual'); assert.equal(g.headers['content-encoding'], 'aes128gcm'); assert.match(g.headers.topic, /^[\w-]{32}$/); assert.equal(g.headers.ttl, '43200');
  // The signed note names the service it is for, and holds with the key that the phone got.
  const [, jwt, k] = /^vapid t=([\w.-]+), k=([\w-]+)$/.exec(g.headers.authorization), [head, claim, sign] = jwt.split('.'), c = JSON.parse(b(claim)), raw = b(k), key = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: t64(raw.subarray(1, 33)), y: t64(raw.subarray(33)) }, format: 'jwk' }); assert.equal(c.aud, 'https://fcm.googleapis.com'); assert.ok(c.exp * 1000 > Date.now() && c.exp * 1000 < Date.now() + 24 * HOUR); assert.ok(crypto.verify('sha256', Buffer.from(`${head}.${claim}`), { key, dsaEncoding: 'ieee-p1363' }, b(sign))); assert.equal(k, s.app.push.openKey());
  await x.calm(); assert.equal(x.got.length, 1, 'nothing is told twice');
  // Many in a short time are one notification.
  await ask(x, 'Do you sell purple elephants?'); await ask(x, 'Do you sell green zebras?'); await x.calm(); assert.equal(x.got.length, 1); s.clock.t += 3 * MINUTE; await x.calm(); assert.equal(x.got.length, 2); assert.equal(x.got[1].data.body, '3 questions are waiting for you.', 'all that wait, because the newer one takes the place of the older one'); assert.equal(x.got[1].data.tag, g.data.tag);
  // One that was answered before it could be told is not told.
  await ask(x, 'Do you sell yellow lions?'); db.run("UPDATE questions SET status='replied' WHERE body LIKE '%lions%'"); s.clock.t += 3 * MINUTE; await x.calm(); assert.equal(x.got.length, 2);
  await o.post(o.at('/products/settings'), { asks: 'order', currency: 'ETB' }); const r = await x.order({ lines: [{ kind: x.kind('Coffee').id, count: 1 }], total: 80050 }); assert.equal(r.status, 200, JSON.stringify(r.data)); await x.calm(); assert.equal(x.got.length, 3); assert.equal(x.got[2].data.body, 'There is a new request from a customer.'); assert.doesNotMatch(JSON.stringify(x.got[2].data), /Sara|0911|Bole|Coffee/); assert.equal(x.got[2].data.url, `/app/s/${o.shopId}/requests`);
  // The owner tries it out. That is no customer.
  await o.post(o.at('/try'), { q: 'Do you sell clouds?' }); s.clock.t += 3 * MINUTE; await x.calm(); assert.equal(x.got.length, 3);
});
test('each kind is a choice, quiet hours hold everything back, and a stopped payment is told once', async (t) => {
  const x = await phones(t), { s, o, db } = x; await x.on(o, { kinds: ['question'], quiet_from: '21:00', quiet_to: '07:00' }); const id = x.row().id;
  s.clock.t = Date.parse('2026-12-21T22:00:00+03:00'); await ask(x, 'Do you sell purple elephants?'); await ask(x, 'Do you sell green zebras?'); await x.calm(); assert.equal(x.got.length, 0); s.clock.t = Date.parse('2026-12-22T06:59:00+03:00'); await x.calm(); assert.equal(x.got.length, 0); s.clock.t += 2 * MINUTE; await x.calm(); assert.equal(x.got.length, 1); assert.match(x.got[0].data.body, /^2 questions are waiting/);
  db.run("UPDATE accounts SET plan='starter', plan_status='past_due', past_due_at=? WHERE id=?", s.clock.t, o.account().id); await x.calm(); assert.equal(x.got.length, 1, 'payments were not chosen');
  await o.post('/app/phone', { id: String(id), kinds: ['question', 'payment'], quiet_from: '', quiet_to: '' }); await x.calm(); assert.equal(x.got.length, 2); assert.match(x.got[1].data.body, /payment did not go through/); assert.equal(x.got[1].data.url, '/app/billing'); await x.calm(); assert.equal(x.got.length, 2);
  const r = await o.post('/app/phone', { id: String(id) }); assert.equal(r.status, 422); assert.match(r.html, /Tick at least one/); assert.equal((await x.on(o, { kinds: [] })).status, 422);
});
test('signing out, a new password, turning off, and a phone that is gone', async (t) => {
  const x = await phones(t), { s, o, db } = x, n = () => db.get('SELECT count(*) n FROM phones').n; await x.on(); const second = s.browser(); await second.post('/login', { email: o.email, password: 'correct horse battery' }); second.csrf = second.csrf.bind(second); await x.on(second); assert.equal(n(), 2);
  await second.post('/logout'); assert.equal(n(), 1, 'only the phone that signed out'); assert.ok(o.jar.get('phone'));
  await second.post('/login', { email: o.email, password: 'correct horse battery' }); await x.on(second); assert.equal(n(), 2); await o.post('/app/account/password', { old: 'correct horse battery', new: 'another horse battery' }); assert.equal(n(), 1); assert.match((await o.get('/app/phone')).html, /Send me a test/, 'the phone that changed the password keeps them');
  const r = await o.post('/app/phone/test'); assert.equal(r.headers.get('location'), '/app/phone?ok=phonetest'); assert.equal(x.got.length, 1); assert.match(x.got[0].data.body, /^It works/);
  // Another account can't change or end it.
  const other = await s.owner('other@example.com', { shop: 'Other', website: 'other.example' }), id = x.row().id; await other.post(`/app/phone/off/${id}`); await other.post('/app/phone', { id: String(id), kinds: ['payment'] }); assert.equal(n(), 1); assert.match(x.row().kinds, /question/); assert.doesNotMatch((await other.get('/app/phone')).html, /Chrome, Android/);
  // The browser says it is gone, or fails for a while.
  x.says(503); s.clock.t += 5 * MINUTE; await ask(x, 'Do you sell purple elephants?'); await x.calm(); assert.equal(n(), 1); assert.equal(x.row().fails, 1); const tries = x.got.length; await x.calm(); assert.equal(x.got.length, tries, 'it waits before the next try'); x.says(201); s.clock.t += 3 * MINUTE; await x.calm(); assert.equal(x.row().fails, 0); assert.equal(x.got.at(-1).data.tag.startsWith('question'), true);
  x.says(410); s.clock.t += 5 * MINUTE; await ask(x, 'Do you sell green zebras?'); await x.calm(); assert.equal(n(), 0); assert.equal((await ask(x, 'Do you sell blue cows?')).status, 200);
  x.says(201); await x.on(); await o.post(`/app/phone/off/${x.row().id}`); assert.equal(n(), 0);
});
test('a wrong address, somebody else’s form and too many phones are turned away', async (t) => {
  const x = await phones(t), { s, o, db } = x, bad = device('127.0.0.1'); assert.equal((await x.on(o, { d: bad })).status, 422); assert.equal((await x.on(o, { auth: 'x' })).status, 422);
  assert.equal((await fetch(`${s.base}/app/phone/on`, { method: 'POST', headers: { origin: s.base, 'content-type': 'application/json' }, body: '{}' })).status, 401); assert.equal((await fetch(`${s.base}/app/phone/on`, { method: 'POST', headers: { cookie: [...o.jar].map(([k, v]) => `${k}=${v}`).join('; '), origin: s.base, 'content-type': 'application/json', 'x-csrf': 'no' }, body: '{}' })).status, 403);
  // The same browser with another account: it then belongs to that one, and the first one hears nothing there.
  const d = device(); await x.on(o, { d }); const other = await s.owner('other@example.com', { shop: 'Other', website: 'other.example' }); await x.on(other, { d }); assert.equal(db.get('SELECT count(*) n FROM phones').n, 1); assert.equal(x.row().account_id, other.account().id);
  for (let i = 0; i < 10; i++) assert.equal((await x.on()).status, 200); const r = await x.on(); assert.equal(r.status, 422); assert.match(r.data.error, /10 phones/);
  assert.equal(JSON.parse((await o.get('/app/account/data')).html).account.phones.length, 10); assert.doesNotMatch((await o.get('/app/account/data')).html, /fcm\.googleapis|p256dh/);
  // A copy that was put in place somewhere else sends nothing until its owner says so.
  const n = x.got.length; s.app.held = () => true; await ask(x, 'Do you sell purple elephants?'); await x.calm(); await o.post('/app/phone/test'); assert.equal(x.got.length, n);
});
test('the helper file keeps only the page without internet, and opens only pages of this app', async (t) => {
  const s = await startApp(); t.after(s.stop); const code = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), on = {}, kept = [], shown = [], opened = [];
  const page = (await s.browser().get('/app/offline')).html; assert.match(page, /can&#39;t be reached|can't be reached/); assert.equal((await fetch(`${s.base}/sw.js`)).headers.get('content-type'), 'text/javascript; charset=utf-8'); assert.match(JSON.stringify(await (await fetch(`${s.base}/app.webmanifest`)).json()), /"display":"standalone"/);
  const tabs = []; const world = { URL, Response, location: { origin: 'https://a.example', hostname: 'a.example' }, caches: { open: async () => ({ addAll: async (l) => kept.push(...l) }), keys: async () => [], match: async (p) => `kept ${p}` }, fetch: async (r) => { if (r.off) throw new Error('off'); return 'fresh'; } };
  world.self = { addEventListener: (k, f) => { on[k] = f; }, skipWaiting: async () => {}, registration: { showNotification: async (...a) => shown.push(a) }, clients: { claim: async () => {}, matchAll: async () => tabs, openWindow: async (u) => opened.push(u) } };
  vm.runInNewContext(code, world); const run = async (k, e) => { let p; on[k]({ waitUntil: (q) => { p = q; }, respondWith: (q) => { p = q; }, ...e }); return p && await p; };
  await run('install', {}); assert.deepEqual(kept, ['/app/offline', '/app.css']); assert.equal(await run('fetch', { request: { url: 'https://a.example/app/s/1/chats', mode: 'navigate' } }), 'fresh'); assert.equal(await run('fetch', { request: { url: 'https://a.example/app/s/1/chats', mode: 'navigate', off: true } }), 'kept /app/offline'); assert.equal(await run('fetch', { request: { url: 'https://a.example/app/s/1/photos/x.jpg', mode: 'no-cors', off: true } }), undefined); assert.ok(kept.every((k) => ['/app/offline', '/app.css'].includes(k)), 'only these two are ever kept'); assert.doesNotMatch(code, /\.put\(/);
  await run('push', { data: { json: () => ({ title: 'T', body: 'B', url: '/app/s/1/questions', tag: 'q' }) } }); assert.equal(shown[0][0], 'T'); await run('push', { data: { json: () => { throw new Error(); } } }); assert.equal(shown.length, 2);
  for (const [url, to] of [['/app/s/1/questions', 'https://a.example/app/s/1/questions'], ['https://evil.example/app', 'https://a.example/app'], ['//evil.example/app', 'https://a.example/app'], ['/logout', 'https://a.example/app'], ['javascript:alert(1)', 'https://a.example/app']]) { opened.length = 0; await run('notificationclick', { notification: { close() {}, data: { url } } }); assert.deepEqual(opened, [to], url); }
  // An open page with a half-written reply is brought to the front and never changed.
  let front = 0; tabs.push({ url: 'https://a.example/app/s/1/questions?ok=x', focus: async () => { front++; } }); opened.length = 0; const tap = (url) => run('notificationclick', { notification: { close() {}, data: { url } } }); await tap('/app/s/1/questions'); assert.deepEqual([front, opened], [1, []]); await tap('/app/s/1/requests'); assert.deepEqual([front, opened.length], [1, 1]);
});
test('what the strict review found stays fixed', async (t) => {
  const x = await phones(t), { s, o, db } = x, n = () => db.get('SELECT count(*) n FROM phones').n; await x.on();
  // A wrong clock or another fault of ours loses no phone, and a new signed note is made for the next try.
  x.says(403); await ask(x, 'Do you sell purple elephants?'); await x.calm(); assert.equal(n(), 1); assert.equal(x.row().fails, 1); x.says(201); s.clock.t += 3 * MINUTE; await x.calm(); assert.equal(x.row().fails, 0); assert.equal(x.got.length, 2);
  db.run('UPDATE phones SET next_at=?', s.clock.t + 29 * 24 * HOUR); s.app.jobs.unstick(); assert.equal(x.row().next_at, 0);
  // Two shops: each has a notification of its own, and one never takes the place of the other.
  db.run("INSERT INTO shops(account_id,key,name,domains,created_at) VALUES(?,'second-key','Second Shop','[\"weyra.example\"]',1)", o.account().id); const two = db.get("SELECT * FROM shops WHERE name='Second Shop'"); s.clock.t += 5 * MINUTE; const at = x.got.length; await ask(x, 'Do you sell green zebras?'); await s.widget(two, 'ask', { question: 'Do you sell clouds?' }); s.clock.t += 3 * MINUTE; await x.calm(); const both = x.got.slice(at).filter((g) => g.data.title); assert.deepEqual([...new Set(both.map((g) => g.data.title))].sort(), ['Second Shop', 'Weyra Home']); assert.equal(new Set(both.map((g) => g.headers.topic)).size, 2);
  // One slow service doesn't hold up another phone, and turning off in the middle ends it.
  const slow = device('updates.push.services.mozilla.com'); await x.on(o, { d: slow }); const real = s.app.fetchPush; let free; s.app.fetchPush = async (u, q) => { if (u === slow.endpoint) await new Promise((r) => { free = r; }); return real(u, q); };
  s.clock.t += 5 * MINUTE; const before = x.got.length; await ask(x, 'Do you sell blue cows?'); await new Promise((r) => { setTimeout(r, 50); }); assert.ok(x.got.length > before, 'the quick one is there already'); assert.ok(free, 'and the slow one still waits'); free(); await s.app.push.idle(); s.app.fetchPush = real;
  // A kind that is ticked later says nothing about what is old.
  await o.post('/app/phone', { id: String(x.row().id), kinds: ['payment'], quiet_from: '', quiet_to: '' }); s.clock.t += 5 * MINUTE; await ask(x, 'Do you sell red dogs?'); await x.calm(); const m = x.got.filter((g) => g.url === slow.endpoint).length; await o.post('/app/phone', { id: String(x.row().id), kinds: ['question', 'payment'], quiet_from: '', quiet_to: '' }); s.clock.t += 5 * MINUTE; await x.calm(); assert.equal(x.got.filter((g) => g.url === slow.endpoint).length, m);
  const half = await o.post('/app/phone', { id: String(x.row().id), kinds: ['question'], quiet_from: '21:00', quiet_to: '' }); assert.equal(half.status, 422); assert.match(half.html, /quiet hours need a beginning/); assert.equal((await x.on(o, { quiet_from: '21:00', quiet_to: '21:00' })).status, 422);
  // The language of the account, also when it was changed afterwards.
  db.run("UPDATE accounts SET lang='am'"); s.clock.t += 5 * MINUTE; await ask(x, 'Do you sell white cats?'); await x.calm(); assert.match(x.got.at(-1).data.body, /[\u1200-\u137f]/);
  // Another account signs in with the same browser, without a sign-out before.
  const other = await s.owner('other@example.com', { shop: 'Other', website: 'other.example' }), had = n(); other.jar.set('phone', o.jar.get('phone')); await other.get('/app/phone'); assert.equal(n(), had - 1);
  const off = await fetch(`${s.base}/app/offline`, { headers: { cookie: [...o.jar].map(([k, v]) => `${k}=${v}`).join('; ') } }); assert.equal(off.headers.get('cache-control'), 'no-store');
});
