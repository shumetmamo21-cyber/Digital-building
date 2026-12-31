// Phase 1 of PLAN.md: safe to open.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { FACTS, START, costTest, fakeWorld, scriptedAi, secondTest, startApp, stamp } from './helpers.js';
import { fakeS3 } from './fake-s3.js';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { createAi, costOf } from '../src/ai/index.js';
import { largestAmharic, measured } from '../src/ai/measure.js';
import { codeAt, base32 } from '../src/totp.js';
import { readForm, seal, unseal } from '../src/outside.js';
import { applyRestore, letGo } from '../src/restore.js';
import { PLANS, dayKey } from '../src/plans.js';
import { stopToday } from '../src/usage.js';

const PW = 'correct horse battery', HOUR = 3600000, DAY = 24 * HOUR;
const setup = async (t, o) => { const s = await startApp(o); t.after(s.stop); return s; };
const withBoss = async (t, o) => { const s = await setup(t, o), boss = await s.owner('boss@example.com', { shop: null }); s.world.calls.length = 0; return { s, boss, sent: async (to = 'boss@example.com') => (await s.mails()).filter((m) => m.to[0] === to).map((m) => m.subject) }; };

// ---- 1. Alerts
test('an alert reaches every admin, once in six hours, and stands on Admin until it is solved', async (t) => {
  const { s, boss, sent } = await withBoss(t, { env: { ADMIN_EMAILS: 'boss@example.com,second@example.com,nobody@example.com' } }); await s.owner('second@example.com', { shop: null });
  s.app.alerts.raise('backup', 'disk <full>'); assert.deepEqual((await sent()).filter((x) => /backup/.test(x)).length, 1); assert.equal((await sent('second@example.com')).filter((x) => /backup/.test(x)).length, 1); assert.equal((await sent('nobody@example.com')).length, 0, 'only a confirmed account gets it');
  const seen = (await boss.get('/admin')).html; assert.match(seen, /The daily backup failed/); assert.match(seen, /disk &lt;full&gt;/);
  const n = async () => (await sent()).filter((x) => /backup/.test(x)).length;
  s.clock.t += 5 * HOUR; s.app.alerts.raise('backup'); s.app.alerts.close('backup'); s.app.alerts.raise('backup'); s.app.alerts.check(); assert.equal(await n(), 1, 'also when it was solved in between');
  s.clock.t += HOUR + 1; s.app.alerts.check(); assert.equal(await n(), 2, 'what happened in the quiet hours is told after them'); s.app.alerts.check(); s.clock.t += 7 * HOUR; s.app.alerts.check(); assert.equal(await n(), 2, 'nothing new, so no email');
  s.app.alerts.close('backup'); assert.doesNotMatch((await boss.get('/admin')).html, /The daily backup failed/);
  s.app.alerts.raise('payment_lost'); assert.match((await boss.get('/admin')).html, /I have looked at this/); await boss.post('/admin/alerts/hide', { kind: 'payment_lost' }); assert.doesNotMatch((await boss.get('/admin')).html, /paid without an account/);
});
test('the AI alert comes after several failures, not after one, and closes by itself', async (t) => {
  let down = true; const { s, sent } = await withBoss(t, { ai: scriptedAi(() => { if (down) throw new Error('no credit'); return { kind: 'unknown' }; }) }), o = await s.owner(), ask = () => s.widget(o.shop(), 'ask', { question: 'x' }), open = () => s.app.alerts.open().map((a) => a.kind);
  await ask(); await ask(); assert.deepEqual(open(), []); s.clock.t += 3 * 60000; await ask(); assert.deepEqual(open(), ['ai']); assert.ok((await sent()).some((x) => /The AI keeps failing/.test(x))); down = false; await ask(); assert.deepEqual(open(), []);
});
test('80% and 100% of the daily AI limit are told once each, and a new day or a higher limit solves them', async (t) => {
  const { s, sent } = await withBoss(t, { env: { AI_DAILY_BUDGET_USD: '1' } }), spend = (x) => { s.db.run('INSERT OR REPLACE INTO spend(day,cost_micro) VALUES(?,?)', dayKey(s.clock.t), x * 1e6); s.app.alerts.check(); return s.app.alerts.open().map((a) => a.kind); };
  assert.deepEqual(spend(0.79), []); assert.deepEqual(spend(0.8), ['budget80']); assert.deepEqual(spend(0.9), ['budget80']); assert.deepEqual(spend(1.01), ['budget100']); assert.deepEqual((await sent()).map((x) => x.replace(/^.*?: /, '')), ["80% of today's AI limit is used", "Today's AI limit is used up"]);
  s.config.ai.dailyBudgetUsd = 5; s.app.alerts.check(); assert.equal(s.app.alerts.open().length, 0); s.config.ai.dailyBudgetUsd = 1; s.app.alerts.check(); assert.equal(s.app.alerts.open().length, 1); s.clock.t += DAY; s.app.alerts.check(); assert.equal(s.app.alerts.open().length, 0);
});
test('emails, payments and backups that fail raise their alerts', async (t) => {
  const { s } = await withBoss(t), kinds = () => s.app.alerts.open().map((a) => a.kind).sort();
  s.world.email = () => ({ status: 422, body: {} }); s.app.mail({ to: 'x@example.com', subject: 'a', body: 'b' }); await s.app.mailer.flush(); assert.deepEqual(kinds(), ['mail']);
  s.world.email = () => ({ status: 401, body: {} }); for (let i = 0; i < 5; i++) s.app.mail({ to: 'x@example.com', subject: `a${i}`, body: 'b' }); await s.app.mailer.flush(); assert.deepEqual(kinds(), ['mail', 'mail_stuck']);
  s.world.email = null; s.clock.t += 2 * HOUR; await s.app.mailer.flush(); assert.deepEqual(kinds(), ['mail'], 'it closes when emails go out again');
  fs.writeFileSync(path.join(s.dir, 'backups'), 'a file in the way'); assert.equal(s.app.jobs.dailyBackup(), false); assert.ok(kinds().includes('backup')); fs.rmSync(path.join(s.dir, 'backups')); assert.equal(s.app.jobs.dailyBackup(), true); assert.ok(!kinds().includes('backup'));
});
test('the owner’s own Telegram gets the alerts too, and only the one with the link can connect', async (t) => {
  const { s, boss } = await withBoss(t), said = []; let news = [], down = false; const token = `12345678:${'a'.repeat(35)}`;
  s.world.telegram = (c) => (down ? { status: 500, body: { ok: false } } : c.path.endsWith('/getMe') ? { body: { ok: true, result: { id: 12345678, is_bot: true, username: 'my_alerts_bot' } } } : c.path.endsWith('/getUpdates') ? { body: { ok: true, result: news } } : (said.push(c.body), { body: { ok: true, result: { message_id: 1 } } }));
  assert.equal((await boss.post('/admin/alerts/start', { token: 'nonsense' })).status, 422); await boss.post('/admin/alerts/start', { token }); const page = (await boss.get('/admin/alerts')).html, code = /start=([\w-]+)"/.exec(page)[1]; assert.ok(!page.includes(token));
  const from = (id, text, type = 'private') => ({ update_id: id, message: { text, chat: { id, type }, from: { first_name: 'A<b>' } } });
  news = [from(5, '/start wrong'), from(6, `/start ${code}`, 'group')]; assert.equal((await boss.post('/admin/alerts/finish')).status, 422); news.push(from(7, `/start ${code}`)); assert.equal((await boss.post('/admin/alerts/finish')).status, 303); assert.equal(said.at(-1).chat_id, '7'); assert.match((await boss.get('/admin/alerts')).html, /A&lt;b&gt;/);
  s.app.alerts.raise('ai', 'x'); await s.app.alerts.idle(); assert.match(said.at(-1).text, /The AI keeps failing/); const n = said.length; s.app.alerts.raise('ai', 'x'); await s.app.alerts.idle(); assert.equal(said.length, n);
  down = true; s.app.alerts.raise('backup'); await s.app.alerts.idle(); assert.match((await boss.get('/admin/alerts')).html, /class="note bad"/); down = false; const m = said.length; s.clock.t += 60000; s.app.alerts.check(); await s.app.alerts.idle(); assert.equal(said.length, m, 'not every minute'); s.clock.t += 15 * 60000; s.app.alerts.check(); await s.app.alerts.idle(); assert.match(said.at(-1).text, /backup/, 'told once Telegram is back');
  await boss.post('/admin/alerts/stop'); assert.match((await boss.get('/admin/alerts')).html, /BotFather/); assert.ok(!JSON.stringify(s.db.all('SELECT * FROM settings')).includes(token));
});

// ---- 2. A fair daily limit
test('one account can’t use up the day for the others', async (t) => {
  const s = await setup(t, { env: { AI_DAILY_BUDGET_USD: '1' } }), a = await s.owner('a@example.com'), b = await s.owner('b@example.com', { shop: 'B', website: 'b.example' }), now = s.clock.t, acc = (o, plan = 'trial') => ({ ...o.account(), plan, plan_status: plan === 'trial' ? 'none' : 'active' });
  const day = (o, answers, cost = 0) => s.db.run('INSERT OR REPLACE INTO days(account_id,day,answers,cost_micro) VALUES(?,?,?,?)', o.account().id, dayKey(now), answers, cost * 1e6), total = (x) => s.db.run('INSERT OR REPLACE INTO spend(day,cost_micro) VALUES(?,?)', dayKey(now), x * 1e6), stop = (x) => stopToday(s.db, s.config, x, now);
  total(0); day(a, PLANS.trial.day - 1); assert.equal(stop(acc(a)), ''); day(a, PLANS.trial.day); assert.equal(stop(acc(a)), 'day'); assert.equal(stop(acc(a, 'starter')), '', 'a paying shop has more');
  // Most of the money is gone. Whoever had their sure part waits, and a paying shop that asked little still gets answers.
  total(0.8); assert.equal(stop(acc(a, 'starter')), ''); day(a, PLANS.starter.sure); assert.equal(stop(acc(a, 'starter')), 'kept'); assert.equal(stop(acc(b, 'starter')), ''); total(1); assert.equal(stop(acc(b, 'starter')), 'budget');
  // Trials together never take more than their share.
  total(0.45); day(a, 5); s.db.run('UPDATE spend SET free_micro=?', 0.41 * 1e6); assert.equal(stop(acc(b)), 'kept'); assert.equal(stop(acc(b, 'starter')), '');
  for (const p of Object.values(PLANS).filter((x) => x.answers > 200)) assert.ok(p.day * 5 >= p.answers, 'five busy days use the whole month, so the plan keeps its promise');
});
test('at the day’s limit questions go to the owner, who is told why, and tomorrow it answers again', async (t) => {
  const s = await setup(t), boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner(), ask = async () => (await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status; assert.equal(await ask(), 'answered');
  s.db.run('UPDATE days SET answers=?', PLANS.trial.day); assert.equal(await ask(), 'passed'); assert.equal(s.db.get('SELECT reason FROM questions').reason, 'day'); assert.match((await o.get(o.at('/questions'))).html, /limit for one day/); assert.match((await o.get(o.at(''))).html, /AI answers are used, so the chat passes/);
  assert.match((await boss.get('/admin')).html, /owner@example\.com<\/a>: 30 of 30 answers today/); s.clock.t += DAY; assert.equal(await ask(), 'answered');
});

// ---- 3. What the AI really costs
test('over 100,000 tokens the whole request costs five times as much', () => {
  const cfg = { model: 'claude-haiku-5-5', priceIn: 0.1, priceOut: 0.5 };
  assert.equal(costOf({ input_tokens: 100000, output_tokens: 1000 }, cfg), 10500); assert.equal(costOf({ input_tokens: 100001, output_tokens: 1000 }, cfg), Math.ceil(100001 * 0.5 + 2500));
  assert.equal(costOf({ input_tokens: 1000, cache_read_input_tokens: 99001, output_tokens: 0 }, cfg), Math.ceil((1000 + 9900.1) * 0.5), 'what comes from the cache counts for the line'); assert.equal(costOf({ input_tokens: 200000, output_tokens: 0 }, { ...cfg, model: 'other' }), 20000);
});
test('facts that are too long are never sent and never cut, and the owner hears why', async (t) => {
  const w = await fakeWorld(); t.after(w.close); let tokens = 99000; const facts = largestAmharic().facts;
  w.ai = (c) => (c.path.endsWith('/count_tokens') ? { body: { input_tokens: tokens } } : { body: { id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', content: [{ type: 'text', text: '{"result":{"kind":"unknown","fact_ids":[],"answer":"","missing":"","language":"am"}}' }], usage: { input_tokens: 1, output_tokens: 1 } } });
  const ai = createAi({ provider: 'anthropic', model: 'claude-haiku-5-5', anthropicKey: 'k', timeoutMs: 2000, priceIn: 0.1, priceOut: 0.5 }, { anthropicOptions: { baseURL: `${w.url}/ai` } }), ask = { shop: { name: 'ሱቅ' }, facts, question: 'ሰላም', history: [], now: 'x' };
  await assert.rejects(ai.answer(ask), (e) => e.tooLong); assert.equal(w.of('ai').filter((c) => c.path === '/v1/messages').length, 0, 'nothing was sent'); assert.equal(await ai.fits(ask), false);
  const ai2 = createAi({ provider: 'anthropic', model: 'claude-haiku-5-5', anthropicKey: 'k', timeoutMs: 2000, priceIn: 0.1, priceOut: 0.5 }, { anthropicOptions: { baseURL: `${w.url}/ai` } }); tokens = 60000; assert.equal(await ai2.fits(ask), true); await ai2.answer(ask); const body = w.of('ai').at(-1).body; assert.ok(facts.every((f) => body.system.map((x) => x.text).join('').includes(`fact_${f.id}"`)), 'every fact is there');
  // The largest sets of the two smaller plans are under the line whatever the AI counts, because a token is never less than one byte.
  const calls = w.of('ai').length; tokens = 1e9; for (const p of [PLANS.trial, PLANS.starter]) { const each = Math.floor(p.factChars / p.facts), all = Array.from({ length: p.facts }, (_, i) => ({ id: 1e6 + i, topic: 'ሰ'.repeat(5), body: 'ሰ'.repeat(each - 5) })); assert.equal(await ai2.fits({ shop: { name: 'ሰ'.repeat(80) }, facts: all }), true, p.name); } assert.equal(w.of('ai').length, calls, 'known without asking');
});
test('facts that would not fit are refused when they are saved, in every way to save them', async (t) => {
  const ai = { ...scriptedAi(() => { throw Object.assign(new Error('x'), { tooLong: true }); }), fits: async ({ facts }) => facts.reduce((n, f) => n + f.body.length, 0) < 60 }, s = await setup(t, { ai }), o = await s.owner('o@example.com', { facts: [['A', 'x'.repeat(50)]] }), n = () => s.db.get('SELECT count(*) n FROM facts WHERE shop_id=?', o.shopId).n, long = 'y'.repeat(40);
  for (const [p, f] of [['/facts', { topic: 'B', body: long }], ['/facts/bulk', { bulk: `B: ${long}` }], ['/facts/start', { q0: long }], ['/facts/found', { use: ['0'], t0: 'B', b0: long }]]) { const r = await o.post(o.at(p), f); assert.equal(r.status, 422, p); assert.match(r.html, /can(?:'|&#39;)t read this many facts/, p); }
  assert.equal(n(), 1); const id = s.db.get('SELECT id FROM facts WHERE shop_id=?', o.shopId).id; assert.equal((await o.post(o.at(`/facts/${id}`), { topic: 'A', body: 'x'.repeat(70) })).status, 422); assert.equal((await o.post(o.at(`/facts/${id}`), { topic: 'A', body: 'short' })).status, 303);
  await s.widget(o.shop(), 'ask', { question: 'hm' }); const q = s.db.get('SELECT * FROM questions'); assert.equal(q.reason, 'too_long'); assert.equal(s.app.alerts.open().length, 0, 'the AI itself is fine'); assert.equal((await o.post(o.at(`/questions/${q.id}`), { reply: 'z'.repeat(70), learn: 'yes', topic: 'Q' })).status, 422); assert.equal(n(), 1);
});
test('the size of the largest Amharic facts is measured and shown', async (t) => {
  const { s, boss } = await withBoss(t), big = largestAmharic(); assert.equal(big.facts.length, PLANS.pro.facts); assert.ok(big.chars > PLANS.pro.factChars * 0.98 && big.chars <= PLANS.pro.factChars); assert.match(big.facts[3].body, /[\u1200-\u137f]{3}/);
  s.config.ai.model = 'claude-haiku-5-5'; s.app.ai = { ...s.app.ai, name: 'anthropic', largest: async (f) => f.length * 100 }; assert.equal(measured(s.app), null); await boss.post('/admin/test-ai'); await new Promise((r) => { setTimeout(r, 50); }); assert.match((await boss.get('/admin')).html, new RegExp(`takes ${(big.facts.length * 100).toLocaleString('en-US')} of the 100,000 tokens`));
});

// ---- 4. Opening
test('the app opens only when everything is done, and says what is missing', async (t) => {
  const { s, boss } = await withBoss(t); s.config.production = true; const c = s.config, open = () => boss.post('/admin/open', { open: 'yes' }); c.signupsOpen = false; s.config.fromEnv.delete('SIGNUPS_OPEN');
  // The made-up browser speaks plain http, so the address is looked at apart from the pages.
  const own = c.baseUrl; s.app.setup.ownAddress = ((real) => () => { const was = c.baseUrl; c.baseUrl = s.addr || own; try { return real(); } finally { c.baseUrl = was; } })(s.app.setup.ownAddress);
  const missing = () => s.app.setup.missing().join(' '), test1 = (x) => s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: true, right: 40, total: 40, unsafe: 0, down: 0, cost: 0, problems: [], model: `anthropic/${c.ai.model}`, can: 40, answered: 39, rounds: [1, 2, 3].map(() => ({ right: 40, total: 40, unsafe: 0, down: 0 })), ...x }));
  let r = await open(); assert.equal(r.status, 422); assert.equal(c.signupsOpen, false); for (const x of ['Connect the AI.', 'Use a web address of your own.', 'Connect payments.', 'run the cost test', 'Fill in your name', 'Read and approve your terms', 'Run the accuracy test', 'Run the test of the second check']) assert.ok(r.html.includes(x), x);
  s.app.ai = { ...s.app.ai, name: 'anthropic' }; c.companyName = 'Me'; c.legalCountry = 'Ethiopia'; c.supportEmail = 'me@example.com'; c.legalReviewed = true; s.app.billing.ready = () => true; costTest(s); secondTest(s, { stopped: 1 }); assert.match(missing(), /The second check and the third look let \d+ of \d+ wrong answers through/); secondTest(s); let scope = 'sandbox'; const st = s.app.billing.status; s.app.billing.status = () => ({ ...st(), scope });
  for (const [a, ok] of [['https://x.up.railway.app', false], ['http://me.example', false], ['https://me.example', true]]) { s.addr = a; assert.equal(!/web address/.test(missing()), ok, a); }
  test1({ unsafe: 1 }); assert.match(missing(), /practice only.* found 1 wrong answer/); scope = ''; test1({ down: 2 }); assert.equal(missing(), 'In the accuracy test, 2 questions got no reply from the AI. Run it again.'); test1({ model: 'anthropic/old' }); assert.match(missing(), /^Run the accuracy test with the AI you use now\.$/); test1({ total: 0 }); assert.ok(missing()); test1({ error: 'x' }); assert.ok(missing()); c.email.provider = 'none'; test1({}); assert.equal(missing(), 'Connect email.'); c.email.provider = 'resend';
  assert.equal(missing(), ''); r = await open(); assert.equal(r.status, 303); assert.equal(c.signupsOpen, true); assert.match((await s.browser().get('/signup')).html, /Create my account/);
  // It stays open when something breaks later, and the owner sees it. Closing always works.
  test1({ unsafe: 3 }); assert.match((await boss.get('/admin')).html, /something is no longer right/); await boss.post('/admin/open', { open: '' }); assert.equal(c.signupsOpen, false);
});
test('the server’s settings can’t open an unfinished app, and an app with customers stays open', async (t) => {
  const s = await setup(t); s.config.production = true; s.config.signupsOpen = true; s.config.fromEnv.add('SIGNUPS_OPEN'); assert.match((await s.browser().get('/signup')).html, /not open right now/); assert.equal((await s.browser().post('/signup', { email: 'a@example.com', password: PW, agree: 'yes' })).status, 403); s.config.production = false; await s.owner(); s.config.production = true; assert.match((await s.browser().get('/signup')).html, /Create my account/);
});

// ---- 5. Pause, and news for everyone
test('a paused account: the chat closes politely, posts wait, and the owner can still leave', async (t) => {
  const { s, boss, sent } = await withBoss(t), o = await s.owner(), id = o.account().id, other = await s.owner('other@example.com', { shop: 'Other', website: 'other.example' });
  await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = String(s.db.get('SELECT id FROM channels').id); await o.post(o.at('/posts/new'), { body: 'P', channel: ch, do: 'plan', date: '2026-12-22', time: '10:00' });
  assert.equal((await boss.post(`/admin/account/${id}/pause`, { reason: 'bad' })).status, 422); assert.equal((await boss.post(`/admin/account/${boss.account().id}/pause`, { reason: 'I want to pause me' })).status, 422); await boss.post(`/admin/account/${id}/pause`, { reason: 'You sold <things> that our terms forbid.' }); assert.ok((await sent('owner@example.com')).some((x) => /is paused/.test(x)));
  const r = await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' }); assert.equal(r.status, 200); assert.equal(r.data.status, 'closed'); assert.match(r.data.answer, /./); assert.equal(s.db.get('SELECT count(*) n FROM questions').n, 0); assert.equal((await s.widget(other.shop(), 'ask', { question: 'How much is delivery?' }, { origin: 'https://other.example' })).data.status, 'answered', 'nobody else is touched');
  assert.match((await o.get(o.at(''))).html, /Your account is paused.*You sold &lt;things&gt; that/s); const no = await o.post(o.at('/facts'), { topic: 'a', body: 'b' }); assert.equal(no.status, 403); assert.match(no.html, /paused/); assert.equal((await o.get('/app/account/data')).status, 200, 'the data can be downloaded');
  s.clock.t = Date.parse('2026-12-22T07:00:05Z'); await s.app.posts.run(); assert.equal(s.db.get('SELECT status FROM posts').status, 'planned'); s.clock.t += 7 * HOUR; await s.app.posts.run(); s.db.run('UPDATE sessions SET expires_at=expires_at+?', DAY * 30); await boss.post(`/admin/account/${id}/resume`); assert.equal(o.account().paused_at, null); await s.app.posts.run(); assert.match((await o.get(o.at(`/posts/${s.db.get('SELECT id FROM posts').id}`))).html, /account was paused at the planned time/); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'answered');
  // Signing in, a new password and deleting work during a pause.
  await boss.post(`/admin/account/${id}/pause`, { reason: 'Another good reason' }); const b2 = s.browser(); assert.equal((await b2.raw('/login', { email: 'owner@example.com', password: PW })).headers.get('location'), '/app'); assert.equal((await b2.get('/app/account')).status, 200); assert.equal((await b2.post('/app/account/delete', { password: PW, sure: 'yes', confirm: 'yes' })).status, 303); assert.equal(o.account(), undefined);
});
test('news goes to everyone once, after a look, a test and the right number', async (t) => {
  const { s, boss, sent } = await withBoss(t); for (let i = 0; i < 4; i++) await s.owner(`c${i}@example.com`, { shop: null }); s.db.run("INSERT INTO accounts(email,pass_hash,trial_ends_at,external_id,created_at) VALUES('unconfirmed@example.com','x',1,'e1',1)");
  const r = await boss.post('/admin/news', { subject: 'New <price>', body: 'Hello\n\nFrom May it is $20.' }), at = r.headers.get('location'); assert.match((await boss.get(at)).html, /New &lt;price&gt;/); assert.equal((await boss.post(`${at}/confirm`, { count: '5' })).status, 422, 'not before a test'); await boss.post(`${at}/test`); assert.equal((await sent()).filter((x) => x.startsWith('Test: New')).length, 1); assert.match((await boss.get(at)).html, /It goes to <b>5 people/);
  await boss.post(at, { subject: 'New price', body: 'Changed' }); assert.equal((await boss.post(`${at}/confirm`, { count: '5' })).status, 422, 'a changed text is tested again'); await boss.post(`${at}/test`); assert.equal((await boss.post(`${at}/confirm`, { count: '4' })).status, 422); assert.equal((await boss.post(`${at}/confirm`, { count: '5' })).status, 303); await boss.post(`${at}/confirm`, { count: '5' });
  for (let i = 0; i < 3; i++) s.app.letters.work(); const got = async () => (await s.mails()).filter((m) => m.subject === 'New price').map((m) => m.to[0]).sort(); assert.deepEqual(await got(), ['boss@example.com', 'c0@example.com', 'c1@example.com', 'c2@example.com', 'c3@example.com']); s.clock.t += 40 * DAY; s.app.jobs.cleanUp(); s.app.letters.work(); assert.equal((await got()).length, 5, 'also a month later'); assert.match((await got(), await s.mails()).find((m) => m.subject === 'New price').text, /not advertising/);
});
test('news stays inside the daily email limit, can be stopped, and is never sent twice after an unclear failure', async (t) => {
  const { s, boss } = await withBoss(t); for (let i = 0; i < 30; i++) s.db.run("INSERT INTO accounts(email,pass_hash,verified_at,trial_ends_at,external_id,created_at) VALUES(?,'x',1,1,?,1)", `p${i}@example.com`, `e${i}`); await boss.post('/admin/news/daily', { daily: '20' }); s.db.run('DELETE FROM outbox');
  const l = () => s.app.letters.get(1); s.app.letters.write('N', 'b'); s.app.letters.test(l(), 'boss@example.com'); await s.mails(); assert.ok(s.app.letters.confirm(l(), '31')); const n = async () => (await s.mails()).filter((m) => m.subject === 'N').length;
  s.app.letters.work(); assert.equal(await n(), 13, '70% of 20, less the test'); s.app.letters.work(); assert.equal(await n(), 13); s.clock.t += DAY; s.app.letters.work(); assert.equal(await n(), 27);
  // The next one gets no reply at all, for more than a day. The email service may have sent it, so it isn't tried again.
  s.world.email = () => ({ cut: true }); s.clock.t += DAY; s.app.letters.work(); await s.mails(); const ids = new Set(s.world.of('email').slice(-4).map((c) => c.headers['idempotency-key'])); s.world.email = null; const before = await n(); s.clock.t += HOUR * 2; await s.mails(); const again = s.world.of('email').slice(before + 1 + 0).filter((c) => c.body.subject === 'N'); assert.ok(again.every((c) => ids.has(c.headers['idempotency-key'])), 'a second try carries the same mark'); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE letter_id=1 AND status='sent'").n, 31);
  s.app.letters.write('Late', 'b'); const l2 = () => s.app.letters.get(2); s.app.letters.test(l2(), 'boss@example.com'); s.app.letters.confirm(l2(), '31'); s.world.email = () => ({ cut: true }); s.clock.t += DAY; s.app.letters.work(); await s.app.mailer.flush(); s.world.email = null; s.clock.t += 30 * HOUR; await s.app.mailer.flush(); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE letter_id=2 AND status='sent'").n, 0); assert.ok(s.app.letters.counts(2).failed > 0);
  await boss.post('/admin/news/2/stop'); s.clock.t += DAY; s.app.letters.work(); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE letter_id=2 AND status!='failed'").n, 0);
});

// ---- 6. Two-step sign-in
test('the codes are the ones every authenticator app makes', () => {
  const secret = base32(Buffer.from('12345678901234567890')); for (const [at, code] of [[59, '287082'], [1111111109, '081804'], [1111111111, '050471'], [1234567890, '005924'], [2000000000, '279037'], [20000000000, '353130']]) assert.equal(codeAt(secret, Math.floor(at / 30)), code);
});
test('two-step sign-in: on, in, one-time codes, off, and never locked out', async (t) => {
  const { s, boss, sent } = await withBoss(t), step = () => Math.floor(s.clock.t / 30000); const other = s.browser(); await other.raw('/login', { email: 'boss@example.com', password: PW });
  assert.equal((await boss.post('/admin/two-step/start', { password: 'wrong' })).status, 422); const page = (await boss.post('/admin/two-step/start', { password: PW })).html, secret = /secret=([A-Z2-7]{32})/.exec(page)[1], sealed = /name="sealed" value="([^"]+)"/.exec(page)[1]; assert.match(page, /<svg/);
  assert.equal((await boss.post('/admin/two-step/on', { sealed, code: '000000' })).status, 422); assert.equal(boss.account().totp_enc, null, 'a wrong code turns nothing on'); assert.equal((await boss.post('/admin/two-step/on', { sealed: 'x', code: codeAt(secret, step()) })).status, 422);
  const done = await boss.post('/admin/two-step/on', { sealed, code: codeAt(secret, step()) }), codes = done.html.match(/[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}/g); assert.equal(codes.length, 10); assert.ok(!JSON.stringify([boss.account(), s.db.all('SELECT * FROM recovery')]).includes(codes[0]), 'codes are not kept in plain'); assert.ok(!JSON.stringify(boss.account()).includes(secret)); assert.equal((await other.get('/admin')).status !== 200, true, 'other devices are signed out'); assert.equal((await boss.get('/admin')).status, 200);
  const first = async () => { const b = s.browser(), r = await b.raw('/login', { email: 'boss@example.com', password: PW }); assert.equal(r.status, 200); assert.equal(b.jar.size, 0, 'the password alone signs nobody in'); return [b, /name="token" value="([^"]+)"/.exec(r.html)[1]]; };
  let [b, token] = await first(); assert.equal((await b.raw('/login/code', { token, code: codeAt(secret, step()) })).status, 401, 'the same code never works twice'); s.clock.t += 30000; assert.equal((await b.raw('/login/code', { token, code: codeAt(secret, step()) })).headers.get('location'), '/app'); assert.equal((await b.get('/admin')).status, 200); assert.equal((await b.raw('/login/code', { token, code: codes[0] })).status, 410, 'and neither does the first step');
  [b, token] = await first(); assert.equal((await b.raw('/login/code', { token, code: codes[0].toLowerCase().replace(/-/g, ' ') })).status, 303); [b, token] = await first(); assert.equal((await b.raw('/login/code', { token, code: codes[0] })).status, 401, 'a recovery code works once');
  for (let i = 0; i < 9; i++) assert.equal((await b.raw('/login/code', { token, code: '111111' })).status, 401); assert.equal((await b.raw('/login/code', { token, code: codeAt(secret, step()) })).status, 429, 'guessing stops'); assert.equal((await sent()).filter((x) => /many wrong sign-in codes/.test(x)).length, 1); assert.equal((await b.raw('/login/code', { token, code: codes[1] })).status, 303, 'and a recovery code still works'); [b, token] = await first(); s.clock.t += 16 * 60000; assert.equal((await b.raw('/login/code', { token, code: codes[2] })).status, 410);
  // A new password by email doesn't go around it.
  await s.browser().raw('/forgot', { email: 'boss@example.com' }); const link = (await s.mails()).at(-1).text.match(/\/reset\?token=([\w-]+)/)[1], c = s.browser(), r = await c.raw('/reset', { token: link, password: `${PW} 2` }); assert.match(r.html, /Code from your authenticator app/); assert.equal(c.jar.size, 0); const c3 = s.browser(); for (let i = 0; i < 12; i++) await c3.raw('/login', { email: 'boss@example.com', password: 'x' }); assert.equal((await c3.raw('/login/code', { token: /name="token" value="([^"]+)"/.exec(r.html)[1], code: codes[3] })).status, 303, 'nobody can lock the owner out by typing wrong passwords');
  // The last way back, from the server's settings.
  s.clock.t += 20 * 60000; s.config.twoStepOff = 'boss@example.com'; s.app.twoStep.offFromServer(); assert.equal(boss.account().totp_enc, null); assert.ok((await sent()).some((x) => /two-step sign-in is off/.test(x))); assert.equal((await c.raw('/login', { email: 'boss@example.com', password: `${PW} 2` })).status, 303); assert.match((await c.get('/admin/two-step')).html, /TWO_STEP_OFF is still/);
});
test('two-step sign-in is turned off only with the password and a code', async (t) => {
  const { s, boss } = await withBoss(t), secret = s.app.twoStep.newSecret(), step = () => Math.floor(s.clock.t / 30000); const codes = s.app.twoStep.start(boss.account(), secret, codeAt(secret, step()), s.db.get('SELECT hash FROM sessions').hash); assert.equal(codes.length, 10);
  assert.equal((await boss.post('/admin/two-step/off', { password: PW, code: '123456' })).status, 422); assert.equal((await boss.post('/admin/two-step/off', { password: 'no', code: codes[0] })).status, 422); s.clock.t += 60000; const fresh = (await boss.post('/admin/two-step/codes', { code: codeAt(secret, step()) })).html.match(/[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}/g); assert.equal(s.app.twoStep.check(boss.account().id, codes[1]), false, 'old codes stop'); assert.equal((await boss.post('/admin/two-step/off', { password: PW, code: fresh[0] })).status, 303); assert.equal(boss.account().totp_enc, null);
});

// ---- 7. Copies away from the server
test('a file is locked, and only its own key and name open it', () => {
  const box = seal('ABCD-EFGH', 'photos/1/a.png', Buffer.from('secret things')); assert.ok(!box.includes('secret things')); assert.equal(unseal('abcd efgh', 'photos/1/a.png', box).toString(), 'secret things'); assert.throws(() => unseal('ABCD-EFGX', 'photos/1/a.png', box)); assert.throws(() => unseal('ABCD-EFGH', 'photos/2/a.png', box)); box[box.length - 1] ^= 1; assert.throws(() => unseal('ABCD-EFGH', 'photos/1/a.png', box));
  for (const bad of [{ endpoint: 'http://x.example' }, { endpoint: 'https://x.example?a=1' }, { bucket: 'Bad_Name' }, { region: 'a b' }, { secretKey: '' }]) assert.ok(readForm({ endpoint: 'https://x.example', bucket: 'my-bucket', region: 'auto', keyId: 'a', secretKey: 'b', ...bad }).bad, JSON.stringify(bad));
});
test('the storage form takes what the services show', () => { const f = (endpoint, region = '') => readForm({ endpoint, bucket: 'my-bucket', region, keyId: 'a', secretKey: 'b' }).cfg; assert.deepEqual([f('abc.r2.cloudflarestorage.com/my-bucket').endpoint, f('abc.r2.cloudflarestorage.com').region], ['https://abc.r2.cloudflarestorage.com', 'auto']); assert.equal(f('s3.us-west-004.backblazeb2.com').region, 'us-west-004'); assert.equal(f('https://s3.eu-west-1.amazonaws.com').region, 'eu-west-1'); assert.equal(f('https://s3.eu-west-1.amazonaws.com', 'eu-west-2').region, 'eu-west-2'); });
test('the outside copy: tried, kept daily, and it brings everything back on a new server, photos too', async (t) => {
  const store = await fakeS3(); t.after(store.close); const { s, boss } = await withBoss(t), o = await s.owner();
  const png = fs.readFileSync(new URL('./fixtures/dot.png', import.meta.url)), up = await fetch(`${s.base}${o.at('/photos')}`, { method: 'POST', headers: { cookie: [...o.jar].map(([k, v]) => `${k}=${v}`).join('; '), origin: s.base, 'content-type': 'image/png', 'x-csrf': await o.csrf() }, body: png }), { name } = await up.json(); assert.ok(name, String(up.status));
  await o.post(o.at('/channels/reminder'), { network: 'facebook' }); await o.post(o.at('/posts/new'), { body: 'With photo', photo: name, channel: String(s.db.get('SELECT id FROM channels').id), do: 'plan', date: '2027-01-22', time: '10:00' });
  for (const [bad, says] of [[{ secretKey: 'wrong' }, /does not accept these keys/], [{ bucket: 'other-one' }, /no bucket with this name/], [{ endpoint: 'http://127.0.0.1:1' }, /could not be reached/]]) { const r = await boss.post('/admin/outside', { ...store.form, password: PW, ...bad }); assert.equal(r.status, 422); assert.match(r.html, says); assert.ok(!r.html.includes(store.form.secretKey), 'the key is never shown again'); assert.equal(s.app.outside.settings(), null); }
  assert.equal((await boss.post('/admin/outside', store.form)).status, 422, 'the password is asked'); assert.equal(s.app.outside.settings(), null);
  const ok = await boss.post('/admin/outside', { ...store.form, password: PW }), key = /([A-Z2-7]{4}(?:-[A-Z2-7]{4}){7})/.exec(ok.html)[1]; await s.app.outside.running; assert.ok(!JSON.stringify(s.db.all('SELECT * FROM settings')).includes(key)); assert.match((await boss.get('/admin/outside')).html, /Last copy: /); assert.equal((await boss.post('/admin/outside/key', { password: 'no' })).status, 422); assert.ok((await boss.post('/admin/outside/key', { password: PW })).html.includes(key));
  const names = [...store.files.keys()]; assert.equal(names.length, 2, names.join()); assert.ok(names.every((n) => n.startsWith('shop-app-'))); for (const f of store.files.values()) assert.ok(!f.includes('owner@example.com') && !f.includes(png), 'nothing readable leaves the server');
  // Each day one more, the seven newest stay, a photo is sent once, and another app's files are left alone.
  store.files.set('someone-else/file', Buffer.from('x')); for (let i = 0; i < 9; i++) { s.clock.t += DAY; await s.app.outside.work(); assert.equal(s.app.outside.work() ?? null, null, 'once a day'); } const data = () => [...store.files.keys()].filter((k) => k.includes('/data/')); assert.equal(data().length, 7); assert.ok(store.files.has('someone-else/file')); assert.equal(store.calls.filter((c) => c.startsWith('PUT') && c.includes('/photos/')).length, 1);
  s.db.run('UPDATE facts SET body=? WHERE topic=?', 'The very last change', FACTS[0][0]); await s.app.outside.again();
  // The old server is gone. A new, empty one takes it back.
  const n = await startApp({ env: { ADMIN_EMAILS: '', APP_SECRET: '', SETUP_CODE: 'my-own-code' }, before: (c) => { c.setupWanted = true; c.secret = ''; } }); n.app.restart = () => {}; const b = n.browser(), form = { ...store.form, code: 'my-own-code', backupKey: key.toLowerCase() }; assert.match((await b.get('/setup')).html, /I have a copy in outside storage/);
  assert.equal((await b.raw('/setup/outside', { ...form, code: 'nope' })).status, 422); assert.equal(n.app.outside.restoring, null);
  const until = async () => { for (let i = 0; i < 100 && !n.app.outside.restoring.done && !n.app.outside.restoring.error; i++) await new Promise((r) => { setTimeout(r, 30); }); return (await b.get('/setup')).html; };
  await b.raw('/setup/outside', { ...form, backupKey: 'AAAA-BBBB' }); assert.match(await until(), /backup key does not fit/); await b.raw('/setup/outside', form); assert.match(await until(), /is in place, with 1 photo\./); await n.app.close(); applyRestore(n.dir);
  const c2 = loadConfig({ DATA_DIR: n.dir }); c2.secret = ''; const back = createApp(c2, { now: () => s.clock.t, log: () => {} });
  for (const table of ['accounts', 'shops', 'facts', 'posts', 'targets', 'channels']) assert.deepEqual(back.db.all(`SELECT * FROM ${table} ORDER BY id`), s.db.all(`SELECT * FROM ${table} ORDER BY id`), table);
  assert.equal(back.outside.settings().key, key); assert.deepEqual(back.alerts.open().map((a) => a.kind).sort(), ['copy_wait', 'held']);
  // Trying a restore must never harm the copies of the app that is still running.
  const files = new Map(store.files), folder = back.outside.settings().folder; assert.equal(back.outside.work(), undefined); letGo(back); assert.equal(back.held(), false); assert.notEqual(back.outside.settings().folder, folder); await back.outside.work(); for (const [k, v] of files) assert.ok(store.files.get(k)?.equals(v), k); assert.equal(back.alerts.open().length, 0); assert.deepEqual(fs.readFileSync(path.join(n.dir, 'photos', String(o.shopId), name)), png); await back.close(); await n.world.close(); fs.rmSync(n.dir, { recursive: true, force: true });
});
test('a copy that fails is told, tried again each hour, and after 7 days without one there is a warning', async (t) => {
  const store = await fakeS3(); t.after(store.close); const { s, boss, sent } = await withBoss(t); await boss.post('/admin/outside', { ...store.form, password: PW }); await s.app.outside.running; const kinds = () => s.app.alerts.open().map((a) => a.kind).sort(), first = s.app.outside.lastAt();
  store.broken = (m) => (m === 'PUT' ? 500 : 0); s.clock.t += DAY; await s.app.outside.work(); assert.deepEqual(kinds(), ['copy']); const n = store.calls.length; await s.app.outside.work(); assert.equal(store.calls.length, n, 'not again at once'); s.clock.t += HOUR; await s.app.outside.work(); assert.ok(store.calls.length > n); assert.equal(s.app.outside.lastAt(), first);
  s.clock.t = first + 7 * DAY + 1; await s.app.outside.work(); assert.deepEqual(kinds(), ['copy', 'copy_old']); assert.ok((await sent()).some((x) => /older than 7 days/.test(x))); store.broken = null; s.clock.t += HOUR; await s.app.outside.work(); assert.deepEqual(kinds(), []); await boss.post('/admin/outside/stop'); assert.equal(s.app.outside.settings(), null); assert.ok(store.files.size > 0, 'what is there stays there');
});

// ---- Older data
test('the database of the older version opens with everything still in it', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-old-')); fs.writeFileSync(path.join(dir, 'app.db'), zlib.gunzipSync(fs.readFileSync(new URL('./fixtures/older-app.db.gz', import.meta.url)))); const { DatabaseSync } = await import('node:sqlite'), old = new DatabaseSync(path.join(dir, 'app.db')), tables = old.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map((x) => x.name); assert.equal(old.prepare('PRAGMA user_version').get().user_version, 7);
  const before = Object.fromEntries(tables.map((n) => [n, old.prepare(`SELECT * FROM "${n}"`).all()])); old.close(); const c = loadConfig({ DATA_DIR: dir, APP_SECRET: 'test-secret-test-secret-test-secret', AI_PROVIDER: 'standin' }), app = createApp(c, { now: () => START + HOUR, log: () => {} });
  for (const n of tables) { const now = app.db.all(`SELECT * FROM "${n}"`); assert.equal(now.length, before[n].length, n); before[n].forEach((row, i) => { for (const [k, v] of Object.entries(row)) assert.deepEqual(now[i][k], v, `${n}.${k}`); }); }
  assert.equal(c.appName, 'Askly', 'the saved setup still opens'); assert.equal(app.db.all('PRAGMA foreign_key_check').length, 0); const a = app.db.get("SELECT * FROM accounts WHERE email='paying@example.com'"); assert.equal(stopToday(app.db, c, a, START + HOUR), ''); assert.equal(a.paused_at, null); await app.close(); fs.rmSync(dir, { recursive: true, force: true });
});
test('only the owner of the app can use the new pages', async (t) => {
  const { s, boss } = await withBoss(t), o = await s.owner(), id = o.account().id; s.app.letters.write('N', 'b');
  for (const p of ['/admin/alerts', '/admin/accounts', `/admin/account/${id}`, '/admin/news', '/admin/news/1', '/admin/two-step', '/admin/outside']) { assert.equal((await boss.get(p)).status, 200, p); assert.ok([403, 404].includes((await o.get(p)).status), p); assert.notEqual((await s.browser().get(p)).status, 200, p); }
  for (const p of ['/admin/alerts/hide', '/admin/alerts/start', '/admin/alerts/finish', '/admin/alerts/stop', '/admin/alerts/test', `/admin/account/${id}/pause`, `/admin/account/${id}/resume`, '/admin/news', '/admin/news/daily', '/admin/news/1', '/admin/news/1/test', '/admin/news/1/confirm', '/admin/news/1/stop', '/admin/news/1/delete', '/admin/two-step/start', '/admin/two-step/on', '/admin/two-step/codes', '/admin/two-step/off', '/admin/outside', '/admin/outside/now', '/admin/outside/key', '/admin/outside/stop']) { assert.ok([403, 404].includes((await o.post(p, { reason: 'long enough reason', count: '2' })).status), p); assert.equal((await boss.raw(p, {})).status, 403, `${p} without the form's mark`); }
  assert.equal(o.account().paused_at, null); assert.ok(s.app.letters.get(1));
});

// ---- What the strict review found
test('trials can’t get more by deleting their account, and what they cost stays counted', async (t) => {
  const s = await setup(t, { env: { AI_DAILY_BUDGET_USD: '0.01' } }), pay = await s.owner('pay@example.com', { shop: 'Pay', website: 'pay.example' }); s.db.run("UPDATE accounts SET plan='starter', plan_status='active' WHERE email='pay@example.com'"); s.app.ai = scriptedAi({ kind: 'unknown' });
  for (let i = 0; i < 4; i++) { const o = await s.owner(`t${i}@example.com`, { shop: `T${i}`, website: `t${i}.example` }); for (let k = 0; k < 4; k++) await s.widget(o.shop(), 'ask', { question: `q${k}` }, { origin: `https://t${i}.example` }); await o.post('/app/account/delete', { password: PW }); assert.equal(o.account(), undefined); }
  assert.ok(s.db.get('SELECT free_micro n FROM spend').n <= 4500); await s.widget(pay.shop(), 'ask', { question: 'x' }, { origin: 'https://pay.example' }); assert.equal(s.db.get('SELECT reason FROM questions').reason, 'unknown', 'the paying shop is still answered by the AI');
});
test('news waits while the email service refuses everything, and everyone gets it once afterwards', async (t) => {
  const { s, boss } = await withBoss(t); for (let i = 0; i < 30; i++) s.db.run("INSERT INTO accounts(email,pass_hash,verified_at,trial_ends_at,external_id,created_at) VALUES(?,'x',1,1,?,1)", `p${i}@example.com`, `e${i}`); const l = () => s.app.letters.get(1); s.app.letters.write('N', 'b'); s.app.letters.test(l(), 'boss@example.com'); await s.mails(); s.app.letters.confirm(l(), '31'); await boss.get('/admin');
  s.world.email = () => ({ status: 429, body: {} }); for (let i = 0; i < 6 * 24; i++) { s.clock.t += HOUR; s.app.letters.work(); await s.app.mailer.flush(); s.app.alerts.check(); } assert.equal(s.app.letters.counts(1).failed, 0); assert.equal(s.app.letters.counts(1).sent, 0);
  s.world.calls.length = 0; s.world.email = null; for (let i = 0; i < 4 * 24; i++) { s.clock.t += HOUR; await s.app.mailer.flush(); s.app.letters.work(); } const got = s.world.of('email').filter((c) => c.body.subject === 'N').map((c) => c.body.to[0]); assert.equal(got.length, 31); assert.equal(new Set(got).size, 31);
  s.db.run('UPDATE sessions SET expires_at=?', s.clock.t + 99 * DAY); s.clock.t += 40 * DAY; s.app.jobs.cleanUp(); const c = s.app.letters.counts(1); assert.equal(c.sent, 31, 'also a month later'); assert.equal(c.total, 31); assert.equal(c.left, 0); assert.ok(!s.db.get("SELECT 1 FROM outbox WHERE letter_id=1 AND to_addr!=''"), 'without the addresses');
});
test('stopping news also stops what waits for the email service', async (t) => {
  const { s, boss } = await withBoss(t); for (let i = 0; i < 9; i++) s.db.run("INSERT INTO accounts(email,pass_hash,verified_at,trial_ends_at,external_id,created_at) VALUES(?,'x',1,1,?,1)", `p${i}@example.com`, `e${i}`); s.app.letters.write('N', 'b'); const l = () => s.app.letters.get(1); s.app.letters.test(l(), 'boss@example.com'); await s.mails(); s.app.letters.confirm(l(), '10'); s.world.email = () => ({ status: 429, body: {} }); s.app.letters.work(); await s.app.mailer.flush(); await boss.post('/admin/news/1/stop'); s.world.email = null; s.world.calls.length = 0; s.clock.t += 3 * DAY; await s.app.mailer.flush(); assert.equal(s.world.of('email').filter((c) => c.body.subject === 'N').length, 0); assert.match((await boss.get('/admin/news/1')).html, /10 not sent/);
});
test('alerts never pile up or feed themselves', async (t) => {
  const { s } = await withBoss(t); s.world.email = () => ({ status: 429, body: {} }); for (let i = 0; i < 5; i++) s.app.mail({ to: 'x@example.com', subject: `a${i}`, body: 'b' }); for (let i = 0; i < 48; i++) { await s.app.mailer.flush(); s.app.alerts.check(); s.clock.t += HOUR; } s.world.calls.length = 0; s.world.email = null; for (let i = 0; i < 24; i++) { s.clock.t += HOUR; await s.app.mailer.flush(); s.app.alerts.check(); } assert.ok(s.world.of('email').filter((c) => /not going out/.test(c.body.subject)).length <= 1);
  s.world.email = (c) => (c.body.to[0] === 'boss@example.com' ? { status: 422, body: {} } : { status: 200, body: {} }); s.app.alerts.raise('payment_odd'); await s.app.mailer.flush(); assert.ok(!s.app.alerts.open().some((a) => a.kind === 'mail'));
});
test('the owner hears it when only the second check fails, and when someone pays with no account number', async (t) => {
  const { s } = await withBoss(t, { ai: scriptedAi({ kind: 'answer', fact_ids: ['fact_1'], answer: 'Yes.' }, () => { throw new Error('slow'); }), env: { POLAR_WEBHOOK_SECRET: 'whsec_dGVzdA==' } }), o = await s.owner(), id = s.db.get("SELECT id FROM facts WHERE topic='Returns' AND shop_id=?", o.shopId).id; s.app.ai.answer = async () => ({ data: { kind: 'answer', fact_ids: [`fact_${id}`], answer: 'You can return an unused item.', missing: '', language: 'en' }, cost: 1 });
  for (let i = 0; i < 5; i++) await s.widget(o.shop(), 'ask', { question: 'Can I return it?' }); assert.deepEqual(s.app.alerts.open().map((a) => a.kind), ['ai']); s.app.alerts.ai(null); assert.equal(s.app.alerts.open().length, 1, 'a good first call is not enough'); s.app.alerts.ai(null, 'check'); assert.equal(s.app.alerts.open().length, 0);
  const body = JSON.stringify({ type: 'subscription.active', data: { customer: { external_id: null } } }), ts = String(Math.floor(s.clock.t / 1000)), sig = crypto.createHmac('sha256', Buffer.from('dGVzdA==', 'base64')).update(`w1.${ts}.${body}`).digest('base64'); s.app.billing.receive(Buffer.from(body), { 'webhook-id': 'w1', 'webhook-timestamp': ts, 'webhook-signature': `v1,${sig}` }); assert.deepEqual(s.app.alerts.open().map((a) => a.kind), ['payment_lost']);
});
test('one damaged photo doesn’t hold back a restore, and changed settings never show a false last copy', async (t) => {
  const store = await fakeS3(); t.after(store.close); const { s, boss } = await withBoss(t); await boss.post('/admin/outside', { ...store.form, password: PW }); await s.app.outside.running; const { key, folder } = s.app.outside.settings(); store.files.set(`${folder}/photos/1/aaaaaaaaaaaa.png`, Buffer.from('SC1 cut'));
  const n = await startApp({ env: { ADMIN_EMAILS: '' } }); t.after(n.stop); await n.app.outside.restore(readForm(store.form, false).cfg, key, n.base); assert.equal(n.app.outside.restoring.error, ''); assert.match(n.app.outside.restoring.text, /1 more could not be read/);
  s.clock.t += DAY; const running = s.app.outside.work(); s.app.outside.save(readForm({ ...store.form, region: 'auto' }, false).cfg); s.db.run("UPDATE settings SET value=value WHERE name='x'"); s.clock.t += 1; const o = s.app.outside.settings(); s.app.setup.save({ outside: { ...o, since: o.since + 5 } }); await running; assert.equal(s.app.outside.lastAt(), 0);
  store.broken = () => 500; s.clock.t += DAY; const r2 = s.app.outside.work(); s.app.outside.stop(); await r2; assert.equal(s.app.alerts.open().length, 0);
});
test('the five times higher price is seen under any name of the model', () => { for (const [m, yes] of [['claude-haiku-5-5', true], ['claude-haiku-5-5-20260901', true], ['anthropic/claude-haiku-5.5', true], ['claude-haiku-5-51', false], ['claude-haiku-4-5', false], ['my-claude-haiku-5-5', false]]) assert.equal(costOf({ input_tokens: 200000 }, { model: m, priceIn: 0.1, priceOut: 0.5 }) > 20000, yes, m); });
