// Problems found in the third review, each with the case that showed it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { startApp, stamp } from './helpers.js';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { applyRestore } from '../src/restore.js';
import { htmlToText } from '../src/webpage.js';
import { reader } from '../src/guard.js';
import { nextWeekly } from '../src/time.js';

const PW = 'correct horse battery', DAY = 86400000, HOUR = 3600000;
const setup = async (t, o) => { const s = await startApp(o); t.after(s.stop); return s; };
const fresh = (t, { code = 'my-own-code', env = {} } = {}) => setup(t, { env: { ADMIN_EMAILS: '', AI_PROVIDER: '', EMAIL_PROVIDER: '', RESEND_API_KEY: '', EMAIL_FROM: '', APP_SECRET: '', SETUP_CODE: code, ...env }, before: (c) => { c.setupWanted = true; c.ai.provider = 'none'; c.email.provider = 'none'; c.signupsOpen = false; c.secret = ''; } });
// Sends a request with any Host, which fetch does not allow.
const ask = (s, p, { host, method = 'GET', body, headers = {} } = {}) => new Promise((resolve, reject) => { const r = http.request(s.base + p, { method, headers: { ...(host ? { host } : {}), ...headers } }, (res) => { const parts = []; res.on('data', (c) => parts.push(c)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, html: Buffer.concat(parts).toString() })); }); r.on('error', reject); r.end(body); });

test('a broken or hostile web page is read in one quick pass', () => {
  for (const bad of ['<', '<p', '<!--', '<script>', '<button>', '<svg><', '</', '<a href="', '<p>x</p', '&#', '<select><option>']) { const page = bad.repeat(Math.ceil(1.9e6 / bad.length)), t = performance.now(); htmlToText(page); assert.ok(performance.now() - t < 1500, `${bad}: ${Math.round(performance.now() - t)} ms`); }
  assert.equal(htmlToText('<P>Under < 5 kg</P><BUTTON>Buy</BUTTON>x<button>y<SCRIPT>1</script >z<br/>w<!-- <p>no</p> -->!'), 'Under < 5 kg\nx y z\nw !');
  const t = performance.now(), check = reader(['7'.repeat(30000) + ' A pot costs $8.']); for (let i = 0; i < 40; i++) assert.equal(check('A pot costs $8.'), ''); assert.ok(performance.now() - t < 1500); assert.notEqual(check('A pot costs $9.'), '');
});
test('a stranger can’t choose the web address of a new app', async (t) => {
  const s = await fresh(t); s.config.production = true; s.config.baseUrl = ''; s.config.fromEnv.delete('BASE_URL');
  assert.equal((await ask(s, '/', { host: 'evil.example' })).headers.location, '/setup'); assert.equal((await ask(s, '/setup', { host: 'real.example', headers: { 'x-forwarded-host': 'evil.example' } })).status, 200); assert.equal(s.config.baseUrl, '');
  const send = (origin, code) => ask(s, '/setup', { host: 'real.example', method: 'POST', headers: { origin, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, email: 'me@example.com', password: PW }).toString() }); assert.equal((await send('https://evil.example', 'my-own-code')).status, 403); assert.equal((await send('https://real.example', 'wrong')).status, 422); assert.equal(s.config.baseUrl, '');
  assert.equal((await send('https://real.example', 'my-own-code')).headers.location, '/admin?ok=setup'); assert.equal(s.config.baseUrl, 'https://real.example'); assert.equal((await ask(s, '/', { host: 'evil.example' })).headers.location, 'https://real.example/');
});
test('strangers’ wrong codes never keep the owner out, and an empty code opens nothing', async (t) => {
  const s = await fresh(t, { env: { CLIENT_IP_HEADER: 'x-real-ip' } }), b = s.browser(), go = (ip, f) => b.raw('/setup', { code: 'my-own-code', email: 'me@example.com', password: PW, ...f }, { 'x-real-ip': ip });
  for (let i = 0; i < 60; i++) await go(`10.0.0.${i % 6}`, { code: 'guess' }); assert.equal((await go('10.0.0.1', {})).status, 429); for (let i = 0; i < 12; i++) assert.equal((await go('9.9.9.9', { password: 'short' })).status, 422, 'a typing mistake is not a wrong code'); assert.equal((await go('9.9.9.9', {})).status, 303);
  assert.equal(loadConfig({ SETUP_CODE: '     ' }).setupCode, '');
});
test('on Railway the data goes into the volume, wherever it was attached', () => {
  const at = (e) => { const c = loadConfig({ RAILWAY_ENVIRONMENT_ID: 'x', DATA_DIR: '/data', ...e }); return [c.dataDir, c.storageAtRisk]; };
  assert.deepEqual(at({}), ['/data', true]); assert.deepEqual(at({ RAILWAY_VOLUME_MOUNT_PATH: '/data' }), ['/data', false]); assert.deepEqual(at({ RAILWAY_VOLUME_MOUNT_PATH: '/app/storage' }), ['/app/storage', false]); assert.deepEqual(at({ RAILWAY_VOLUME_MOUNT_PATH: '/data', DATA_DIR: '/data/app' }), ['/data/app', false]); assert.deepEqual(at({ RAILWAY_VOLUME_MOUNT_PATH: '/dat' }), ['/dat', false]);
});
test('one downloaded file brings a lost app back on a new server', async (t) => {
  const s = await fresh(t), b = s.browser(); await b.raw('/setup', { code: 'my-own-code', email: 'me@example.com', password: PW }); await b.post('/admin/details', { appName: 'Askly', companyName: 'Me', legalCountry: 'Ethiopia', supportEmail: 'h@me.example' }); await b.post('/app/new', { name: 'Shop One', website: 'one.example', timezone: 'UTC' });
  assert.match((await b.post('/admin/backup', { password: 'nope nope nope' })).html, /not right/); const csrf = await b.csrf(), r = await fetch(s.base + '/admin/backup', { method: 'POST', headers: { origin: s.base, cookie: [...b.jar].map((x) => x.join('=')).join('; '), 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ _csrf: csrf, password: PW }) }), file = Buffer.from(await r.arrayBuffer()); assert.ok(file.subarray(0, 15).toString() === 'SQLite format 3'); assert.ok(!fs.readdirSync(s.dir).some((f) => /^download/.test(f)), 'no copy stays behind');
  const n = await fresh(t); let again = 0; n.app.restart = () => { again++; }; const put = (body, code = 'my-own-code') => fetch(n.base + '/setup/restore', { method: 'POST', headers: { origin: n.base, accept: 'application/json', 'x-setup-code': code }, body }).then(async (x) => [x.status, (await x.json()).error || '']);
  assert.match((await n.browser().get('/setup')).html, /I have a backup of this app/); assert.deepEqual(await put(file, 'wrong'), [422, 'That is not the setup code.']); assert.match((await put(Buffer.from('not a backup')))[1], /not a backup/); assert.match((await put(fs.readFileSync(s.app.jobs.backup())))[1], /not a backup that was downloaded/); assert.deepEqual((await put(file)), [200, '']); await new Promise((x) => setTimeout(x, 700)); assert.equal(again, 1);
  // What the server does when it starts again.
  await n.app.close(); assert.equal(applyRestore(n.dir), true); assert.equal(applyRestore(n.dir), false); const c = loadConfig({ DATA_DIR: n.dir }); c.secret = ''; const app = createApp(c, { log: () => {} }); assert.equal(c.appName, 'Askly'); assert.deepEqual(c.adminEmails, ['me@example.com']); assert.equal(app.db.get('SELECT name FROM shops WHERE account_id>1').name, 'Shop One'); assert.equal(app.db.get("SELECT count(*) n FROM settings WHERE name='backup_secret'").n, 0); await app.close();
  assert.equal((await fetch(s.base + '/setup/restore', { method: 'POST', headers: { origin: s.base, accept: 'application/json', 'x-setup-code': 'my-own-code' }, body: file })).status, 409, 'an app with an owner can’t be replaced');
});
test('a damaged or missing key stops the app instead of locking the data with an empty one', async (t) => {
  const s = await fresh(t), key = path.join(s.dir, 'secret.key'), start = (dir) => { const c = loadConfig({ DATA_DIR: dir }); c.secret = ''; return createApp(c, { log: () => {} }); }; assert.equal(fs.readFileSync(key, 'utf8').length, 64);
  await s.browser().raw('/setup', { code: 'my-own-code', email: 'me@example.com', password: PW }); await s.app.close(); fs.writeFileSync(key, ''); assert.throws(() => start(s.dir), /missing or damaged/); fs.rmSync(key); assert.throws(() => start(s.dir), /missing or damaged/);
});
test('an app that already has customers keeps working after an update', async (t) => {
  const s = await setup(t, { env: { ADMIN_EMAILS: 'nobody@example.com' } }); await s.owner(); s.config.setupWanted = true; assert.equal((await s.browser().get('/login')).status, 200, 'customers can still sign in'); assert.equal((await s.browser().get('/setup')).status, 200, 'and the owner can still set it up');
  const c = loadConfig({ DATA_DIR: s.dir, APP_SECRET: s.config.secret, NODE_ENV: 'development' }); c.signupsOpen = false; createApp(c, { db: s.db, log: () => {} }); assert.equal(c.signupsOpen, true); const boss = await (await setup(t)).owner('boss@example.com'); assert.match((await boss.post('/app/account/delete', { password: PW })).html, /runs the whole app/);
});
test('settings on the server win over saved AI settings', async (t) => {
  const s = await setup(t); s.config.fromEnv.delete('AI_PROVIDER'); s.config.fromEnv.add('AI_MODEL'); s.config.ai.model = 'mine'; s.app.setup.save({ ai: { provider: 'openai-compatible', compatibleUrl: 'https://x.example', compatibleKey: 'k', model: 'saved', priceIn: 7 } }); assert.equal(s.config.ai.model, 'mine'); assert.equal(s.config.ai.priceIn, 7);
});
test('a wrong Polar token is never saved, and another Polar account starts afresh', async (t) => {
  const s = await setup(t, { env: { POLAR_ACCESS_TOKEN: '' } }), boss = await s.owner('boss@example.com', { shop: null }), have = { good: new Set(), other: new Set() }; let n = 0;
  s.world.polar = ({ method, path: p, headers }) => { const mine = have[headers.authorization.replace(/Bearer polar_oat_/, '')]; if (!mine) return { status: 401, body: {} }; if (method === 'GET') return mine.has(p.split('/').pop()) ? { body: {} } : { status: 404, body: {} }; const id = `x${++n}`; mine.add(id); return { status: 201, body: { id, secret: 'whsec_dGVzdA==' } }; };
  const go = async (token) => { const r = await boss.post('/admin/payments', { polarToken: token }); return r.status; }; assert.equal(await go('polar_oat_good'), 303); const first = s.app.billing.status().products; assert.equal(await go('TOTALLY-WRONG'), 422); assert.equal(s.config.polar.token, 'polar_oat_good'); assert.equal(await go('polar_oat_other'), 303); const second = s.app.billing.status().products; assert.notDeepEqual(first, second); assert.ok(Object.values(second).every((id) => have.other.has(id))); assert.ok(s.app.billing.ready());
  s.config.baseUrl = 'https://new.example'; await s.app.billing.moved(); const last = s.world.of('polar').at(-1); assert.equal(last.method, 'PATCH'); assert.equal(last.body.url, 'https://new.example/webhooks/polar');
});
test('the accuracy test counts only for the AI it was run with', async (t) => {
  const s = await setup(t), boss = await s.owner('boss@example.com', { shop: null }), said = async () => (await boss.get('/admin')).html; const save = (model) => s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: true, right: 5, unsafe: 0, total: 5, down: 0, cost: 0, problems: [], model, can: 40, answered: 39, rounds: [1, 2, 3].map(() => ({ right: 40, total: 40, unsafe: 0, down: 0 })) }));
  s.app.ai = { ...s.app.ai, name: 'anthropic' }; // the built-in stand-in never counts as a test
  save(`${s.app.ai.name}/${s.config.ai.model}`); assert.match(await said(), /5 of 5 right, and nothing false/); save('anthropic/other-model'); assert.match(await said(), /with other-model, with the third look switched on\. You use another AI now/); assert.doesNotMatch(await said(), /5 of 5 right, and nothing false/);
});
test('facts are saved all together or not at all, and never twice', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { facts: [] }), n = () => s.db.get('SELECT count(*) n FROM facts WHERE shop_id=?', o.shopId).n; await o.post(o.at('/facts/start'), { q0: 'Nine to five', q1: 'In town' }); await o.post(o.at('/facts/start'), { q0: 'Nine to five', q1: 'In town' }); assert.equal(n(), 2);
  for (let i = 0; i < 147; i++) s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', o.shopId, `t${i}`, 'x'); assert.equal((await o.post(o.at('/facts/start'), { q2: 'a', q3: 'b' })).status, 422); assert.equal(n(), 149); assert.equal((await o.post(o.at('/facts/found'), { use: ['0', '1'], t0: 'a', b0: 'b', t1: 'c', b1: 'd' })).status, 422); assert.equal(n(), 149);
});
test('ideas keep their day, and limits count before any work', async (t) => {
  const s = await setup(t), o = await s.owner(), posts = () => s.db.all('SELECT * FROM posts ORDER BY id'); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); await o.post(o.at('/posts/week')); const p = posts()[0], ch = String(s.db.get('SELECT id FROM channels').id); await o.post(o.at(`/posts/${p.id}`), { body: 'Changed', channel: ch, do: 'draft', date: '2026-12-22', time: '10:00' }); assert.equal(posts()[0].due_at, p.due_at); assert.match((await o.get(o.at('/posts'))).html, /Plan it for then/);
  for (let i = 0; i < 5; i++) await o.post(o.at('/posts/week')); assert.equal(posts().length, 18); assert.equal((await o.post(o.at('/posts/week'))).status, 429); assert.equal(posts().length, 18, 'no half week'); s.clock.t += 2 * HOUR; for (let i = 0; i < 482; i++) s.db.run("INSERT INTO posts(shop_id,body,created_at,updated_at) VALUES(?,'x',1,1)", o.shopId); assert.match((await o.post(o.at('/posts/week'))).headers.get('location'), /ok=full/); assert.match((await o.post(o.at('/posts/write'), { idea: 'x' })).headers.get('location'), /ok=full/);
});
test('a weekly post keeps its day and hour, and says so when it stops', async (t) => {
  assert.equal(new Date(nextWeekly('0 02:30', Date.parse('2027-03-21T01:30:00Z'), 'Europe/Paris')).toISOString(), '2027-03-28T01:30:00.000Z', 'the skipped hour moves on'); assert.equal(new Date(nextWeekly('0 02:30', Date.parse('2027-03-28T01:30:00Z'), 'Europe/Paris')).toISOString(), '2027-04-04T00:30:00.000Z', 'and comes back a week later');
  const s = await setup(t), o = await s.owner('o@example.com', { zone: 'UTC' }), all = () => s.db.all('SELECT * FROM posts ORDER BY id'); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = String(s.db.get('SELECT id FROM channels').id); s.db.run('UPDATE sessions SET expires_at=?', s.clock.t + 90 * DAY); await o.post(o.at('/posts/new'), { body: 'W', channel: ch, do: 'plan', date: '2026-12-28', time: '10:00', weekly: 'yes' }); s.db.run('UPDATE accounts SET trial_ends_at=? WHERE id=?', s.clock.t + DAY, o.account().id); s.clock.t = Date.parse('2026-12-28T10:00:05Z'); await s.app.posts.run();
  assert.equal(all().length, 1); assert.match((await s.mails()).at(-1).text, /weekly repeat has stopped too/); assert.match((await o.get(o.at(`/posts/${all()[0].id}`))).html, /The weekly repeat has stopped/); s.db.run('UPDATE accounts SET free=1'); s.clock.t = Date.parse('2026-12-31T15:42:00Z'); await o.post(o.at(`/posts/${all()[0].id}/retry`)); await s.app.posts.run(); await s.app.mailer.flush(); assert.equal(new Date(all()[1].due_at).toISOString(), '2027-01-04T10:00:00.000Z', 'Monday at ten again');
});
test('the trial email never goes to a free plan', async (t) => { const s = await setup(t), o = await s.owner(); s.db.run('UPDATE accounts SET free=1, trial_ends_at=? WHERE id=?', s.clock.t + DAY, o.account().id); s.app.jobs.trialMail(); assert.ok(!(await s.mails()).some((m) => /trial ends/.test(m.subject))); });

// ---- The Telegram bot
const TOKEN = `12345678:${'a'.repeat(35)}`;
async function bot(t) {
  const s = await setup(t), o = await s.owner(), g = { sent: [], calls: [], fail: null, u: 1, n: 0 };
  s.world.telegram = async ({ path: p, body }) => { const m = p.split('/').pop(); g.calls.push({ m, body }); const bad = await g.fail?.(m, body); if (bad) return bad; if (m === 'getMe') return { body: { ok: true, result: { id: 12345678, username: 'weyra_bot' } } }; if (m === 'setWebhook') g.secret = body.secret_token; if (m === 'sendMessage') g.sent.push(body); return { body: { ok: true, result: { message_id: ++g.n } } }; };
  g.raw = (u) => fetch(`${s.base}/tg/${o.shop().key}`, { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': g.secret }, body: JSON.stringify(u) }).then((r) => r.status).catch(() => 0);
  g.put = (from, text, more = {}) => g.raw({ update_id: g.u++, message: { message_id: ++g.n, chat: { id: from, type: 'private' }, from: { id: from, language_code: 'en' }, text, ...more } });
  g.write = async (...a) => { await g.put(...a); await s.app.bots.idle(); }; await o.post(o.at('/telegram'), { token: TOKEN }); return { s, o, g };
}
const no = (code, description) => ({ status: code, body: { ok: false, error_code: code, description } });
test('a reply to a Telegram customer waits for Telegram, and the owner hears when it can’t arrive', async (t) => {
  const { s, o, g } = await bot(t), ids = async (q, from) => { await g.write(from, q); return s.db.get('SELECT id FROM questions WHERE body=?', q).id; }, out = () => s.db.get('SELECT count(*) n FROM bot_out').n, got = (re) => g.sent.filter((m) => re.test(m.text)).length;
  let id = await ids('Do you wrap gifts?', 5); g.fail = (m) => m === 'sendMessage' && { status: 502, body: {} }; await o.post(o.at(`/questions/${id}`), { reply: 'Yes, we wrap.' }); await s.app.bots.idle(); await s.app.bots.send(); assert.equal(out(), 1); g.fail = null; s.clock.t += 61000; await s.app.bots.send(); assert.equal(got(/we wrap/), 1); assert.equal(out(), 0); await s.app.bots.send(); assert.equal(got(/we wrap/), 1, 'only once');
  id = await ids('Do you sell rugs?', 6); g.fail = (m) => m === 'sendMessage' && no(403, 'Forbidden: bot was blocked by the user'); await o.post(o.at(`/questions/${id}`), { reply: 'Red ones.' }); await s.app.bots.send(); assert.match((await s.mails()).at(-1).text, /blocked your bot.*Do you sell rugs\?.*Red ones/s); assert.equal(out(), 0); g.fail = null;
  id = await ids('Do you sell lamps?', 7); await o.post(o.at('/telegram/stop')); await o.post(o.at(`/questions/${id}`), { reply: 'Two kinds.' }); await s.app.bots.send(); assert.match((await s.mails()).at(-1).text, /no longer connected.*Two kinds/s);
});
test('messages that were waiting at a restart are answered afterwards', async (t) => {
  const { s, g } = await bot(t), real = s.app.ai.answer; let free; const hold = new Promise((r) => { free = r; }); s.app.ai.answer = async (i) => { await hold; return real.call(s.app.ai, i); };
  for (let i = 0; i < 3; i++) assert.equal(await g.put(5, 'How much is delivery?'), 200); s.app.closing = true; assert.equal(await g.put(5, 'Can I return it?'), 503, 'Telegram keeps this one'); free(); await s.app.bots.idle(); assert.equal(g.sent.length, 1, 'the running one is finished'); assert.equal(s.db.get('SELECT count(*) n FROM bot_seen WHERE body IS NOT NULL').n, 2); s.app.closing = false; s.app.bots.resume(); await s.app.bots.idle(); assert.equal(g.sent.length, 3); s.app.bots.resume(); await s.app.bots.idle(); assert.equal(g.sent.length, 3); assert.equal(s.db.get('SELECT count(*) n FROM bot_seen WHERE body IS NOT NULL').n, 0, 'nothing of it is kept');
});
test('a move to a new address is tried until it works, and keeps waiting messages', async (t) => {
  const { s, o, g } = await bot(t), hooks = () => g.calls.filter((c) => c.m === 'setWebhook'); assert.equal(hooks()[0].body.drop_pending_updates, true); s.config.baseUrl = 'https://new.example'; g.fail = (m) => m === 'setWebhook' && no(400, 'Bad Request: bad webhook: Failed to resolve host'); await s.app.bots.check(); await s.app.bots.check(); assert.equal(hooks().length, 2, 'with a pause in between'); assert.equal(s.app.bots.get(o.shopId).problem, null); g.fail = null; s.clock.t += 5 * 60000; await s.app.bots.check(); assert.equal(hooks().length, 3); assert.equal(hooks()[2].body.drop_pending_updates, false); assert.match(s.app.bots.get(o.shopId).hook_url, /new\.example/);
});
test('the page never says a bot is answering when it isn’t', async (t) => {
  const { s, o, g } = await bot(t), page = async () => (await o.get(o.at('/telegram'))).html; g.fail = () => no(401, 'Unauthorized'); await g.write(5, 'How much is delivery?'); assert.match(await page(), /no longer answers/); assert.doesNotMatch(await page(), /is answering/); assert.match(await page(), /name="token"/, 'a new token can be typed at once'); g.fail = null; await o.post(o.at('/telegram'), { token: TOKEN }); assert.match(await page(), /is answering/); assert.doesNotMatch(await page(), /no longer answers/);
});
test('a reply that is too long is refused, not cut', async (t) => {
  const { s, o, g } = await bot(t); const code = (await o.get(o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await g.write(9, `/start ${code}`); await g.write(5, 'Do you wrap gifts?'); const note = s.db.get('SELECT message_id FROM bot_notes').message_id; await g.write(9, 'y'.repeat(1600), { reply_to_message: { message_id: note } }); assert.match(g.sent.at(-1).text, /100 characters too long, so it was not sent/); assert.equal(s.db.get('SELECT status FROM questions').status, 'open');
});
test('two shops that connect one bot at the same moment', async (t) => {
  const { s, o } = await bot(t), two = await s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); await o.post(o.at('/telegram/stop')); const r = await Promise.all([o, two].map((x) => x.post(x.at('/telegram'), { token: TOKEN }))); assert.deepEqual(r.map((x) => x.status).sort(), [303, 422]); assert.match(r.find((x) => x.status === 422).html, /another shop/); const b = s.db.get('SELECT b.hook_url, s.key FROM bots b JOIN shops s ON s.id=b.shop_id'), last = s.world.of('telegram').filter((c) => c.path.endsWith('setWebhook')).at(-1).body.url; assert.equal(last, b.hook_url);
});
test('a slow chat holds up nobody else, and nothing is sent again and again', async (t) => {
  const { s, o, g } = await bot(t), put = (shop, chat, text) => s.app.bots.toCustomer(shop, chat, text, 'en', 'Q?'), got = (re) => g.sent.filter((m) => re.test(m.text)).length;
  // Telegram delivers, but its answer is lost.
  let n = 0; g.fail = (m, b) => m === 'sendMessage' && /lost/.test(b.text) && (n++, { status: 502, body: {} }); put(o.shopId, '5', 'lost one'); await s.app.bots.send(); for (let i = 0; i < 9; i++) { s.clock.t += 13 * HOUR; await s.app.bots.send(); } assert.equal(n, 2); assert.match((await s.mails()).at(-1).text, /may not have arrived.*did not say/s);
  g.fail = (m, b) => m === 'sendMessage' && b.chat_id === '5' && { status: 429, body: { ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 120 } } }; put(o.shopId, '5', 'busy'); const from = Date.now(); await s.app.bots.send(); assert.ok(Date.now() - from < 1000, 'it does not sit and wait'); s.clock.t += 60000; await s.app.bots.send(); g.fail = null; assert.equal(got(/busy/), 0); s.clock.t += 61000; await s.app.bots.send(); assert.equal(got(/busy/), 1);
  g.fail = (m) => m === 'sendMessage' && no(400, 'Bad Request: chat not found'); put(o.shopId, '77', 'hello'); await s.app.bots.send(); const mail = (await s.mails()).at(-1).text; assert.match(mail, /may not have started the bot/); assert.doesNotMatch(mail, /channel|administrator/);
});
test('an answer that Telegram could not take is sent a minute later', async (t) => {
  const { s, g } = await bot(t); g.fail = (m) => m === 'sendMessage' && { status: 502, body: {} }; await g.write(5, 'How much is delivery?'); g.fail = null; await s.app.bots.send(); assert.equal(g.sent.length, 0); s.clock.t += 61000; await s.app.bots.send(); assert.equal(g.sent.length, 1); assert.match(g.sent[0].text, /150 birr/); await s.app.bots.send(); assert.equal(g.sent.length, 1);
});
test('a failed change of Polar account leaves the old connection working', async (t) => {
  const s = await setup(t, { env: { POLAR_ACCESS_TOKEN: '' } }), boss = await s.owner('boss@example.com', { shop: null }), have = { old: new Set(), next: new Set() }; let n = 0, may = false;
  s.world.polar = ({ method, path: p, headers }) => { const who = headers.authorization.replace(/Bearer polar_oat_/, ''), mine = have[who]; if (method === 'GET') return mine.has(p.split('/').pop()) ? { body: {} } : { status: 404, body: {} }; if (who === 'next' && !may) return { status: 403, body: {} }; const id = `x${++n}`; mine.add(id); return { status: 201, body: { id, secret: 'whsec_dGVzdA==' } }; };
  const go = (token) => boss.post('/admin/payments', { polarToken: token }), state = () => JSON.stringify([s.app.billing.status(), s.config.polar.token]); await go('polar_oat_old'); const before = state(); assert.equal((await go('polar_oat_next')).status, 422); assert.equal(state(), before); assert.ok(s.app.billing.ready());
  may = true; const o = await s.owner('pays@example.com', { shop: null }); s.db.run("UPDATE accounts SET plan='pro', plan_status='active' WHERE id=?", o.account().id); assert.match((await go('polar_oat_next')).html, /customers who pay through the one you use now/); assert.equal(state(), before); s.db.run("UPDATE accounts SET plan_status='none'"); assert.equal((await go('polar_oat_next')).status, 303); assert.notEqual(state(), before);
});
test('after a restore, the app lives at its new address and sends nothing twice', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { zone: 'UTC' }); s.db.run('UPDATE accounts SET free=1'); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = String(s.db.get('SELECT id FROM channels').id), plan = (body, date) => o.post(o.at('/posts/new'), { body, channel: ch, do: 'plan', date, time: '10:00' }); await plan('soon', '2026-12-22'); await plan('later', '2026-12-28'); s.app.mail({ to: 'x@example.com', subject: 'old', body: 'old' }); s.db.run("UPDATE outbox SET status='waiting', next_at=1"); s.app.bots.toCustomer(o.shopId, '5', 'old', 'en');
  s.app.setup.save({ baseUrl: 'https://old.example' }); s.db.run("INSERT INTO settings(name,value) VALUES('restored_at_address','https://new.example'),('backup_made','1')"); const c = loadConfig({ DATA_DIR: s.dir, APP_SECRET: s.config.secret }), app = createApp(c, { db: s.db, now: () => Date.parse('2026-12-24T09:00:00Z'), log: () => {}, fetch: async () => { throw new Error('nothing goes out'); } });
  assert.equal(c.baseUrl, 'https://new.example'); assert.deepEqual(s.db.all('SELECT body, status FROM posts ORDER BY id').map((p) => [p.body, p.status]), [['soon', 'unsure'], ['later', 'planned']]); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE status='waiting'").n, 0); assert.equal(s.db.get('SELECT count(*) n FROM bot_out').n, 0); assert.equal(s.db.get("SELECT count(*) n FROM settings WHERE name IN ('restored_at_address','backup_made')").n, 0); void app;
});
test('a changed time zone never brings a weekly post back within hours', async (t) => {
  const s = await setup(t), o = await s.owner(); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = String(s.db.get('SELECT id FROM channels').id); await o.post(o.at('/posts/new'), { body: 'W', channel: ch, do: 'plan', date: '2026-12-22', time: '02:00', weekly: 'yes' }); s.db.run("UPDATE shops SET timezone='America/New_York' WHERE id=?", o.shopId); s.clock.t = Date.parse('2026-12-21T23:00:05Z'); await s.app.posts.run(); await s.app.mailer.flush(); assert.equal(new Date(s.db.get('SELECT max(due_at) d FROM posts').d).toISOString(), '2026-12-29T07:00:00.000Z');
  assert.equal(htmlToText('<button-group>$5</button-group>'), '$5');
});
