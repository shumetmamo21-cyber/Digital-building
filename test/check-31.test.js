// "Check everything": what is free is tried for real, each line is green or says in one sentence what to do, one failure never stops the others, and the one
// next step is the same everywhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { costTest, secondTest, stamp, startApp } from './helpers.js';
import { tryCopy } from '../src/try-copy.js';

const DAY = 86400000, PW = 'correct horse battery', KEY = 'sk-ant-secret-key-of-the-owner', MAILKEY = 're_test', BOT = '12345678:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii Shop', rate: '150', price_starter: '2900', price_growth: '', price_pro: '', password: PW };
// An app whose owner has done every step. Its AI, its email and Telegram are made up, and can be told what to answer.
const start = async (t, { setUp = true, other = false, env = {} } = {}) => {
  const s = await startApp({ plans: ['starter'], env: { SUPPORT_EMAIL: 'help@example.com', COMPANY_NAME: 'Yuii Software', LEGAL_COUNTRY: 'Ethiopia', ...env } }); t.after(s.stop); const c = s.config, boss = await s.owner('boss@example.com', { shop: null }), o = other ? await s.owner('o@example.com') : null; s.db.run("UPDATE accounts SET free=1 WHERE email='boss@example.com'"); s.clock.t = Date.now(); s.db.run('UPDATE sessions SET expires_at=?', s.clock.t + 40 * DAY);
  const said = { ai: 12 }; s.app.ai = { ...s.app.ai, name: 'anthropic', largest: async () => { if (said.ai instanceof Error) throw said.ai; return said.ai; } }; c.ai.provider = 'anthropic'; c.ai.anthropicKey = KEY; costTest(s, 0.1);
  if (setUp) {
    await boss.post('/admin/transfers', SET); secondTest(s); Object.assign(c, { legalReviewed: true, refunds: 'Within 14 days.', hosting: 'Railway, in the Netherlands', legalDate: '1 January 2027', signupsOpen: false }); s.app.setup.ownAddress = () => true; s.app.setup.checkAddress = async () => said.address || ''; s.app.certificate = async () => s.clock.t + 60 * DAY;
    s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: s.clock.t, ...stamp(s, 'anthropic'), third: c.ai.thirdLook, total: 30, right: 30, unsafe: 0, down: 0, can: 20, answered: 20, rounds: [1, 2, 3], problems: [], cost: 0, model: `anthropic/${c.ai.model}` }));
    assert.deepEqual(s.app.setup.missing(), []);
  }
  const line = (k) => s.app.check.lines().find((l) => l.key === k), run = () => boss.post('/admin/check', {});
  return { s, c, boss, o, said, line, run, next: () => s.app.check.next() };
};

test('pressed once, everything that is free is tried for real, and a healthy app is green', async (t) => {
  const { s, boss, line, run, next } = await start(t); s.app.setup.save({ alertBot: { token: BOT, chat: '77', username: 'alert_bot' } }); s.world.telegram = () => ({ body: { ok: true, result: { message_id: 1 } } });
  assert.equal(next().key, 'check'); assert.match((await boss.get('/admin/check')).html, /Nothing was tried yet/); const before = fs.readdirSync(s.dir).sort(), mails = s.world.of('email').length;
  assert.equal((await run()).headers.get('location'), '/admin/check?ok=checked'); for (const k of ['storage', 'memory', 'backup', 'clock', 'ai', 'email', 'telegram', 'address', 'payments', 'accuracy', 'legal', 'plans', 'details']) assert.equal(line(k).ok, true, `${k}: ${line(k).say}`);
  assert.deepEqual(fs.readdirSync(s.dir).sort(), before, 'no copy stays'); assert.match(line('backup').say, /opened again and looked through/); assert.match(line('payments').say, /by telebirr or bank for Starter/);
  const sent = s.world.of('email').slice(mails); assert.deepEqual(sent.map((m) => m.body.to[0]), ['boss@example.com']); const tg = s.world.of('telegram'); assert.equal(tg.length, 2, 'the time was asked, and one message sent'); assert.equal(tg.find((x) => x.body?.chat_id).body.chat_id, '77');
  // What is left is good to have, and holds nothing back.
  assert.deepEqual(s.app.check.lines().filter((l) => !l.ok).map((l) => [l.key, l.soft]), [['outside', true], ['rehearsal', true]]); assert.equal(next().key, 'rehearsal');
  const h = (await boss.get('/admin/check')).html; for (const x of [KEY, MAILKEY, BOT, '0911', 'o@example.com']) assert.ok(!h.includes(x), x); assert.ok(!s.db.get("SELECT value FROM settings WHERE name='check_all'").value.match(/re_test|sk-ant|AAAA|0911|boss@/));
});
test('each thing that is broken has its own line with a button, in one sentence, and never stops the others', async (t) => {
  const { s, c, boss, said, line, run, next } = await start(t); s.app.setup.save({ alertBot: { token: BOT, chat: '77', username: 'alert_bot' } }); c.hosting = 'Railway';
  said.ai = Object.assign(new Error(`401 invalid x-api-key ${KEY}`), { status: 401 }); said.address = 'https://x.example does not lead to this app yet.'; s.world.email = () => ({ status: 403, body: { message: `The key ${MAILKEY} is not valid` } }); s.world.telegram = () => ({ status: 401, body: { ok: false, error_code: 401, description: 'Unauthorized' } });
  s.app.statfs = () => ({ blocks: 100, bavail: 10, bsize: 1048576 * 10 }); s.app.memory = () => ({ used: 480 * 1048576, limit: 512 * 1048576 }); s.clock.t += 3 * 3600000; await run();
  const want = { storage: /90% of it is used and only 100 MB are free/, memory: /480 MB of 512 MB/, clock: /3 hours ahead/, ai: /Paste a new key/, email: /Paste a new key, because Resend/, telegram: /Connect your Telegram alerts again/, address: /does not lead to this app/ };
  for (const [k, re] of Object.entries(want)) { const l = line(k); assert.equal(l.ok, false, k); assert.match(l.say, re); assert.ok(l.to && l.button, k); assert.equal((l.say.match(/[.!?](?:\s|$)/g) || []).length, 1, `one sentence: ${l.say}`); }
  assert.equal(line('backup').ok, true, 'the copy fits into 100 MB'); assert.equal(next().key, 'storage'); assert.equal(next().to, 'https://railway.com/dashboard');
  const h = (await boss.get('/admin/check')).html; assert.ok(!h.includes(KEY) && !h.includes(MAILKEY)); assert.ok(!s.logs.some((l) => JSON.stringify(l).includes(KEY)), 'no key in the log');
  // Repaired: what was tried with another key or address counts for nothing, and the rest holds for a day.
  s.app.statfs = undefined; s.app.memory = undefined; c.ai.anthropicKey = 'another'; assert.equal(line('ai').ok, null); assert.equal(line('storage').ok, false); s.clock.t += DAY; assert.equal(line('storage').ok, null);
});
test('a service that says nothing is waited for only so long, one that throws is a line, and two presses run it once', async (t) => {
  const { s, line, run } = await start(t); s.app.checkWait = 300; s.app.setup.checkAddress = () => new Promise(() => {}); s.app.jobs.disk = () => { throw new TypeErr('x'); }; class TypeErr extends Error {}
  let n = 0; const real = s.app.ai.largest; s.app.ai.largest = async (...a) => { n++; await new Promise((r) => { setTimeout(r, 100); }); return real(...a); };
  const all = [s.app.check.run('boss@example.com'), s.app.check.run('boss@example.com')]; assert.equal(all[0], all[1]); await Promise.all([...all, run(), run()]); assert.equal(n, 1); assert.match(line('address').say, /took too long/); assert.match(line('storage').say, /could not be tried/); for (const k of ['memory', 'backup', 'ai', 'email']) assert.equal(line(k).ok, true, k);
});
test('the test backup stands beside the live data, sees a broken key, and is not even begun on a full disk', async (t) => {
  const { s, line, run } = await start(t), o = s.db.get('SELECT count(*) n FROM accounts').n;
  // Somebody writes while the copy is made.
  const copy = tryCopy(s.dir, null); s.db.run("INSERT INTO settings(name,value) VALUES('written-meanwhile','1')"); const r = await copy; assert.equal(r.sound, true); assert.equal(r.counts.accounts, o); assert.equal(r.version, s.db.get('PRAGMA user_version').user_version);
  assert.ok((await tryCopy(s.dir, 1048576)).room > 20 * 1048576); s.app.jobs.left = () => 1048576; await run(); assert.match(line('backup').say, /Make the volume of this app larger, because a backup needs/); assert.ok(!fs.readdirSync(s.dir).some((f) => /^download-/.test(f)));
  // A copy with settings that its own secret can't open is no backup.
  s.app.setup.save({ morning: true }); s.app.jobs.left = () => null; await run(); assert.equal(line('backup').ok, true); const was = s.db.get("SELECT value FROM settings WHERE name='setup'").value; s.app.setup.get = () => ({}); s.db.run("UPDATE settings SET value='broken' WHERE name='setup'"); await s.app.check.run('boss@example.com'); assert.match(line('backup').say, /could not be opened again as it was/); s.db.run("UPDATE settings SET value=? WHERE name='setup'", was);
  await assert.rejects(tryCopy(`${s.dir}/nowhere`, null));
});
test('the one next step is the same on Setup, on the page of the checks and in the list of the last step', async (t) => {
  const { s, c, boss, next, run } = await start(t, { setUp: false }), top = (h) => /id="next"><p><b>Your next step:<\/b> ([^<]*)<\/p>/.exec(h)?.[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'"), same = async () => { const n = next(), a = (await boss.get('/admin')).html, b = (await boss.get('/admin/check')).html; assert.equal(top(a), n.say); assert.equal(top(b), n.say); assert.equal((a.match(/id="next"/g) || []).length, 1); return [n, a]; };
  c.supportEmail = ''; let [n, a] = await same(); assert.equal(n.key, 'details'); assert.match(a, /id="do-details"[^]*?<details open>/); assert.equal((a.match(/<details open/g) || []).length, 1, 'one step stands open');
  c.supportEmail = 'help@example.com'; [n, a] = await same(); assert.equal(n.key, 'accuracy'); assert.match(a.slice(a.indexOf('id="do-accuracy"')), /^[^]*?<details open>/); assert.match((await boss.get('/admin?do=legal')).html.split('id="do-legal"')[1], /^[^]*?<details open>[^]*?Approve these pages/);
  // A key that was refused comes before a test that needs it.
  s.app.ai.largest = async () => { throw Object.assign(new Error('no'), { status: 401 }); }; await run(); [n] = await same(); assert.equal(n.key, 'ai'); assert.match(n.say, /Paste a new key/);
  for (const x of s.app.setup.steps()) assert.equal((x.one.match(/[.!?](?:\s|$)/g) || []).length, 1, x.one);
});
test('when every step is done: check, rehearsal, open, and after that nobody is asked for anything', async (t) => {
  const { s, boss, next, run } = await start(t); await run(); assert.equal(next().key, 'rehearsal'); s.db.run("INSERT INTO rehearsals(email,started_at,ended_at,done) VALUES('ended-1',?,?,?)", s.clock.t, s.clock.t, JSON.stringify(Object.fromEntries(['signup', 'shop', 'ask', 'order', 'confirm', 'pay', 'renew'].map((k) => [k, s.clock.t])))); assert.equal(next().key, 'open');
  assert.match((await boss.get(next().to)).html, /Open my app/); s.config.signupsOpen = true; assert.equal(next(), null); assert.ok(!(await boss.get('/admin')).html.includes('id="next"')); assert.match((await boss.get('/admin/check')).html, /Nothing is left to do/);
  // An open app in which something breaks says so at the top.
  s.config.legalReviewed = false; assert.equal(next().key, 'legal');
});
test('another AI service is asked for its list of models, and one without a list says what to press', async (t) => {
  const { s, c, line } = await start(t); let answer = { status: 200, body: { data: [{ id: 'mine' }] } }; s.world.ai = (x) => (x.path === '/v1/models' ? answer : null); Object.assign(c.ai, { provider: 'openai-compatible', compatibleUrl: `${s.world.url}/ai/v1`, compatibleKey: 'other-key', model: 'mine' });
  const go = async () => { await s.app.check.run('boss@example.com'); return s.app.check.lines().find((l) => l.key === 'ai') ?? line('ai'); }; secondTest(s); await go(); const raw = () => JSON.parse(s.db.get("SELECT value FROM settings WHERE name='check_all'").value).lines.ai; assert.equal(raw().ok, true);
  answer = { status: 401, body: {} }; await go(); assert.match(raw().say, /Paste a new key/); answer = { status: 200, body: { data: [{ id: 'else' }] } }; await go(); assert.match(raw().say, /Choose another model/); answer = { status: 404, body: {} }; await go(); assert.match(raw().say, /Test it now/); assert.equal(raw().soft, true); assert.equal(s.world.of('ai').filter((x) => x.method === 'POST').length, 0, 'nothing that costs money was asked');
});
test('nobody but the owner of the app sees or presses any of it', async (t) => {
  const { s, o } = await start(t, { other: true }), v = s.browser(); for (const p of ['/admin/check', '/admin/rehearsal']) { for (const b of [o, v]) { assert.equal((await b.get(p)).status, 404, p); assert.ok([403, 404].includes((await b.post(p, { do: 'start' })).status), p); } } assert.equal(s.app.rehearsal.now(), undefined); assert.equal(s.app.check.last(), null);
  const boss = s.browser(); await boss.post('/login', { email: 'boss@example.com', password: PW }); assert.equal((await boss.raw('/admin/check', { x: '1' })).status, 403, 'a form without its code'); assert.equal((await boss.post('/admin/check', {}, { origin: 'https://evil.example' })).status, 403);
});
