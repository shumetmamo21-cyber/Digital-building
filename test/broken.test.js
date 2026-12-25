// The app is broken on purpose: a finger that presses twice, no internet, a silent email service, a full disk, a wrong clock, a stop in
// the middle, and phones from before 2020.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startApp, scriptedAi } from './helpers.js';
import { openDb } from '../src/db.js';

const MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const PUBLIC = new URL('../public/', import.meta.url);

test('phones from before 2020 can read every script and the height of the page', () => {
  for (const f of fs.readdirSync(PUBLIC).filter((x) => x.endsWith('.js'))) {
    const s = fs.readFileSync(new URL(f, PUBLIC), 'utf8');
    for (const [what, re] of Object.entries({ '?.': /\?\.(?!\d)/, '??': /\?\?/, 'x ||= y': /(?:\|\||&&)=/, '#private': /\bthis\.#/, replaceChildren: /replaceChildren/, '.at()': /\.at\(-?\d/, replaceAll: /\.replaceAll\(/, 'AbortSignal.timeout': /AbortSignal\.timeout/, structuredClone: /structuredClone/, randomUUID: /randomUUID/, 'Object.hasOwn': /hasOwn\(/, findLast: /\.findLast/, /* the one of a text; a helper file asks for open pages with a much older one */ matchAll: /(?<!\bclients)\.matchAll\(/, 'numbers like 1_000': /\d_\d{3}/, 'inset:': /[{;]inset:/, inset2: /inset-inline/ })) assert.doesNotMatch(s, re, `${f} uses ${what}`);
  }
  const css = fs.readFileSync(new URL('app.css', PUBLIC), 'utf8'); for (const m of css.matchAll(/([\w-]+):100dvh/g)) assert.equal(css.slice(m.index - m[1].length - 7, m.index), `${m[1]}:100vh;`, 'an older phone gets a height too'); assert.doesNotMatch(css, /[{;]inset(?:-inline[\w-]*)?:/); assert.doesNotMatch(fs.readFileSync(new URL('shop.css', PUBLIC), 'utf8'), /[{;]inset(?:-inline[\w-]*)?:/);
});

test('a second press of the same button gives the same answer, and nothing happens twice', async (t) => {
  let n = 0; const s = await startApp({ ai: scriptedAi(async () => { n++; await new Promise((r) => { setTimeout(r, 80); }); return { post: 'Delivery costs 150 birr.' }; }) }); t.after(s.stop); const o = await s.owner();
  const page = async (p) => (await o.get(p)).html.match(/name="_csrf" value="([^"]+)"/)[1], twice = (p, f) => Promise.all([o.raw(p, f), o.raw(p, f)]), count = (table) => s.db.get(`SELECT count(*) n FROM ${table}`).n;
  let f = { _csrf: await page(o.at('/facts')), topic: 'Parking', body: 'Parking is behind the shop.' }; const before = count('facts'), [a, b] = await twice(o.at('/facts'), f); assert.deepEqual([a.status, b.status, a.headers.get('location')], [303, 303, b.headers.get('location')]); assert.equal(count('facts'), before + 1);
  assert.equal((await o.raw(o.at('/facts'), f)).status, 303, 'also a minute later'); assert.equal(count('facts'), before + 1);
  // The same words again from a fresh page are a new wish, and so is the first form after another one.
  await o.raw(o.at('/facts'), { ...f, _csrf: await page(o.at('/facts')) }); assert.equal(count('facts'), before + 2); await o.raw(o.at('/facts'), f); assert.equal(count('facts'), before + 3); s.clock.t += 3 * MINUTE; await o.raw(o.at('/facts'), f); assert.equal(count('facts'), before + 4);
  f = { _csrf: await page(o.at('/facts')) }; await twice(o.at(`/facts/${s.db.get('SELECT id FROM facts WHERE shop_id=?', o.shopId).id}/post`), f); assert.equal(count('posts'), 1); assert.equal(n, 1, 'the AI was asked once');
  // Deleting twice doesn't end on "not found". A wrong form can be sent again.
  f = { _csrf: await page(o.at('/facts')) }; const id = s.db.get('SELECT id FROM facts ORDER BY id DESC').id; assert.deepEqual((await twice(o.at(`/facts/${id}/delete`), f)).map((r) => r.status), [303, 303]);
  f = { _csrf: await page(o.at('/facts')), topic: 'Tea', body: '' }; const bad = await twice(o.at('/facts'), f); assert.ok(bad.every((r) => r.status >= 400)); assert.equal((await o.raw(o.at('/facts'), { ...f, body: 'Tea is free for guests who wait.' })).status, 303);
  // One owner's press is never the answer of another owner.
  const p = await s.owner('p@example.com'); f = { _csrf: await page(o.at('/facts')), topic: 'Zed', body: 'Zed is here.' }; await o.raw(o.at('/facts'), f); assert.equal((await p.raw(o.at('/facts'), f)).status, 404);
});
test('two presses on "Create my account" send one email, and its link works', async (t) => {
  const s = await startApp(); t.after(s.stop); const b = s.browser(), f = { email: 'n@example.com', password: 'correct horse battery', agree: 'yes' }; const [x, y] = await Promise.all([b.raw('/signup', f), b.raw('/signup', f)]); assert.deepEqual([x.status, y.status], [200, 200]);
  const m = await s.mails(); assert.equal(m.length, 1); assert.equal((await b.raw('/confirm', { token: /token=([\w-]+)/.exec(m[0].text)[1], password: f.password })).status, 303);
});

const planned = async (s, o) => {
  s.world.telegram = ({ path: p }) => ({ body: { ok: true, result: p.endsWith('getMe') ? { id: 1, username: 'b' } : p.endsWith('getChat') ? { id: -5, type: 'channel', title: 'News' } : p.endsWith('getChatMember') ? { status: 'administrator', can_post_messages: true } : { message_id: 9 } } });
  await o.post(o.at('/channels/telegram'), { token: `12345678:${'a'.repeat(35)}`, chat: '@news' }); const c = s.db.get("SELECT * FROM channels WHERE kind='telegram'"); assert.ok(c); return s.app.posts.save(o.shop(), null, { text: 'Hello', photo: null, channels: [c.id], due: s.clock.t + MINUTE });
};
const away = (code, syscall) => { throw Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error(code), { code, syscall }) }); };
test('a planned post waits for the internet, goes out when it is back, and is given up after six hours', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(); await planned(s, o); const real = s.app.fetch, st = () => s.db.get('SELECT status, attempts FROM targets'); s.app.fetch = () => away('ETIMEDOUT', 'connect'); s.clock.t += 2 * MINUTE;
  for (let i = 0; i < 40; i++) { await s.app.posts.run(); assert.equal(st().status, 'waiting'); s.clock.t += 5 * MINUTE; } s.app.fetch = real; s.clock.t += 10 * MINUTE; await s.app.posts.run(); assert.equal(st().status, 'sent'); assert.equal(s.world.of('telegram').filter((c) => c.path.endsWith('sendMessage')).length, 1);
  await s.app.posts.save(o.shop(), null, { text: 'Second', photo: null, channels: [s.db.get("SELECT id FROM channels WHERE kind='telegram'").id], due: s.clock.t + MINUTE }); s.app.fetch = () => away('ENETDOWN'); for (let i = 0; i < 45; i++) { s.clock.t += 10 * MINUTE; await s.app.posts.run(); } s.app.fetch = real; assert.equal(s.db.get('SELECT status FROM targets ORDER BY id DESC').status, 'failed'); assert.equal(s.db.get('SELECT posts FROM usage').posts, 1, 'only the one that went out counts');
  // A connection that broke later may have carried the post. That one is never sent again by itself.
  const p = await s.app.posts.save(o.shop(), null, { text: 'Third', photo: null, channels: [s.db.get("SELECT id FROM channels WHERE kind='telegram'").id], due: s.clock.t + MINUTE }); s.app.fetch = () => away('ETIMEDOUT', 'read'); s.clock.t += 2 * MINUTE; await s.app.posts.run(); s.app.fetch = real; assert.equal(s.db.get('SELECT status FROM targets WHERE post_id=?', p).status, 'unsure');
});
test('a reminder whose email is long gone doesn’t wait for ever', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const c = s.db.get("SELECT * FROM channels WHERE kind='reminder'"); assert.ok(c); const id = s.app.posts.save(o.shop(), null, { text: 'Hi', photo: null, channels: [c.id], due: s.clock.t + 1000 });
  s.clock.t += 2000; s.world.email = () => ({ status: 500 }); await s.app.posts.run(); await s.app.mailer.flush(); const x = s.db.get('SELECT id FROM targets WHERE post_id=?', id).id; assert.equal(s.db.get('SELECT status FROM targets WHERE id=?', x).status, 'mailing'); s.app.posts.recover(); assert.equal(s.db.get('SELECT status FROM targets WHERE id=?', x).status, 'mailing', 'its email still waits');
  s.db.run("UPDATE outbox SET status='sent' WHERE target_id=?", x); s.app.posts.recover(); assert.equal(s.db.get('SELECT status FROM targets WHERE id=?', x).status, 'reminded');
});

test('after an outage of the email service, everything goes out at once, in one email for each shop', async (t) => {
  const s = await startApp({ ai: scriptedAi({ kind: 'unknown' }) }); t.after(s.stop); const o = await s.owner(); await s.mails(); s.clock.t += MINUTE; s.world.email = () => ({ status: 503 });
  for (let i = 0; i < 12; i++) { await s.widget(o.shop(), 'ask', { question: `Do you sell thing number ${i}?` }); s.app.jobs.questionMail(); s.app.mail({ to: `v${i}@example.com`, subject: 'x', body: 'y' }); s.clock.t += 2 * HOUR; await s.app.mailer.flush(); }
  assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE to_addr='owner@example.com' AND status='waiting'").n <= 8, true, 'new questions gather: one email in three hours at most');
  s.world.email = null; s.app.mail({ to: 'now@example.com', subject: 'x', body: 'y' }); await s.app.mailer.flush(); for (let i = 0; i < 3; i++) await s.app.mailer.flush(); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE status='waiting'").n, 0); s.app.jobs.questionMail(); const m = (await s.mails()).filter((x) => x.to[0] === 'owner@example.com').at(-1); assert.match(m.text, /thing number 11/);
});
test('a link that has ended is not sent any more', async (t) => {
  const s = await startApp(); t.after(s.stop); await s.owner(); s.world.email = () => ({ status: 500 }); await s.browser().raw('/forgot', { email: 'owner@example.com' }); await s.app.mailer.flush(); s.world.email = null; s.clock.t += 2 * HOUR; const n = s.world.of('email').length; await s.app.mailer.flush(); assert.equal(s.world.of('email').length, n); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE status='waiting'").n, 0);
});
test('planned posts don’t wait for an email service that says nothing', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(); await planned(s, o); await s.mails(); const stop = s.app.jobs.start(); t.after(stop); s.world.email = () => ({ hang: true }); s.app.mail({ to: 'a@example.com', subject: 'x', body: 'y' }); s.clock.t += 2 * MINUTE;
  for (let i = 0; i < 90 && s.db.get('SELECT status FROM targets').status !== 'sent'; i++) await new Promise((r) => { setTimeout(r, 100); }); assert.equal(s.db.get('SELECT status FROM targets').status, 'sent'); s.world.email = null; s.world.calls.length = 0;
});

test('a mark that something was emailed is never saved without the email', async (t) => {
  const s = await startApp({ ai: scriptedAi({ kind: 'unknown' }) }); t.after(s.stop); const o = await s.owner(); s.clock.t += MINUTE; await s.widget(o.shop(), 'ask', { question: 'Do you sell lamps?' }); const mail = s.app.mail; s.clock.t += 2 * HOUR; s.app.mail = () => { throw new Error('stopped here'); };
  assert.throws(() => s.app.jobs.questionMail()); s.app.mail = mail; s.app.jobs.questionMail(); assert.ok((await s.mails()).some((m) => /lamps/.test(m.text)));
  const a = o.account(); s.app.mail = () => { throw new Error('stopped here'); }; assert.throws(() => s.app.hands.give(a, { plan: 'growth', months: 1, amount: 100, currency: 'ETB', once: 'form-1' })); s.app.mail = mail; assert.ok(s.app.hands.give(a, { plan: 'growth', months: 1, amount: 100, currency: 'ETB', once: 'form-1' }), 'the plan was not half given'); assert.equal(s.db.get('SELECT count(*) n FROM hand_plans').n, 1);
});

test('a disk that fills up is told in time, and makes room by itself', async (t) => {
  const s = await startApp(); t.after(s.stop); await s.owner('boss@example.com', { shop: null }); let free = 0.5; s.app.statfs = () => ({ blocks: 100, bavail: free * 100 }); const open = () => s.app.alerts.open().map((a) => a.kind).filter((k) => /^disk/.test(k)); const J = s.app.jobs;
  J.room(); assert.deepEqual(open(), []); free = 0.15; J.room(); assert.deepEqual(open(), ['disk80']); for (let i = 0; i < 8; i++) { J.backup(); s.clock.t += DAY; } const copies = () => fs.readdirSync(path.join(s.dir, 'backups')).filter((f) => f.endsWith('.db')).length; assert.equal(copies(), 7);
  free = 0.05; J.room(); assert.deepEqual(open(), ['disk90']); assert.equal(copies(), 2); J.backup(); assert.equal(copies(), 2); assert.ok((await s.mails()).some((m) => /almost full/.test(m.subject))); free = 0.6; J.room(); assert.deepEqual(open(), []);
});
test('on a full disk nothing half is saved, the owner hears it in Telegram, and it all goes on when there is room', async (t) => {
  const s = await startApp({ ai: scriptedAi({ kind: 'unknown' }) }); t.after(s.stop); const o = await s.owner(); const get = s.app.setup.get; s.app.setup.get = () => ({ ...get(), alertBot: { token: '1:a', chat: '5' } }); const raw = s.db.raw, most = raw.prepare('PRAGMA max_page_count').get().max_page_count;
  raw.exec(`PRAGMA max_page_count=${raw.prepare('PRAGMA page_count').get().page_count}`); const fill = 'x'.repeat(3000); let full = null; for (let i = 0; i < 50 && !full; i++) try { s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', o.shopId, 'fill', fill); } catch (e) { full = e; } assert.match(full.message, /full/);
  assert.throws(() => s.db.tx(() => { for (let i = 0; i < 50; i++) s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', o.shopId, 'half', fill); }), /full/); assert.equal(s.db.get("SELECT count(*) n FROM facts WHERE topic='half'").n, 0);
  s.app.alerts.note = () => { throw full; }; s.app.alerts.raise('backup', 'x'); s.app.alerts.raise('backup', 'x'); await s.app.alerts.idle(); const told = s.world.of('telegram').filter((c) => c.path.endsWith('sendMessage')); assert.equal(told.length, 1); assert.match(told[0].body.text, /almost full/);
  raw.exec(`PRAGMA max_page_count=${most}`); assert.equal((await s.widget(o.shop(), 'ask', { question: 'Do you sell lamps?' })).status, 200); assert.equal(raw.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
});

test('a clock that jumps deletes nothing, tells the owner, and holds nothing back', async (t) => {
  const s = await startApp({ ai: scriptedAi({ kind: 'unknown' }) }); t.after(s.stop); const o = await s.owner(), J = s.app.jobs; await s.widget(o.shop(), 'ask', { question: 'Do you sell lamps?' }); J.clock(); assert.equal(s.app.alerts.open().length, 0); const chats = () => s.db.get('SELECT count(*) n FROM chats').n;
  s.clock.t += 400 * DAY; J.clock(); assert.deepEqual(s.app.alerts.open().map((a) => a.kind), ['clock']); J.cleanUp(); assert.equal(chats(), 1, 'a year ahead by mistake'); s.db.run('UPDATE shops SET notified_at=?', s.clock.t); s.db.run("UPDATE outbox SET status='waiting', next_at=?", s.clock.t + HOUR);
  s.db.run("INSERT INTO events(id,type,status,next_at,created_at) VALUES('e','x','waiting',?,?)", s.clock.t, s.clock.t); s.db.run('UPDATE questions SET created_at=?', s.clock.t); s.clock.t -= 400 * DAY; J.clock(); J.cleanUp(); assert.equal(chats(), 1); assert.ok(o.shop().notified_at <= s.clock.t); assert.equal(s.db.get('SELECT count(*) n FROM outbox WHERE next_at>?', s.clock.t + 25 * HOUR).n, 0); assert.equal(s.db.get('SELECT count(*) n FROM events WHERE next_at>?', s.clock.t + 25 * HOUR).n, 0); assert.equal(s.db.get('SELECT count(*) n FROM questions WHERE created_at>?', s.clock.t).n, 0);
  // Two days later the clock is trusted again, and old chats go as promised. The test clock stands still between, so the count starts new.
  J.seen = null; s.db.run("UPDATE settings SET value=? WHERE name='clock_seen'", String(s.clock.t)); s.clock.t += 3 * DAY; J.clock(); assert.equal(J.unsure(), false); s.db.run('UPDATE chats SET last_at=1'); J.cleanUp(); assert.equal(chats(), 0);
});
test('today’s backup stays when the clock is behind', async (t) => {
  const s = await startApp(); t.after(s.stop); for (let i = 0; i < 7; i++) { s.app.jobs.backup(); s.clock.t += DAY; } s.clock.t -= 60 * DAY; assert.ok(fs.existsSync(s.app.jobs.backup()));
});
test('one part of the clean-up that fails doesn’t keep the others from making room', async (t) => {
  const s = await startApp(); t.after(s.stop); s.db.run("INSERT INTO sessions(hash,account_id,expires_at,created_at) SELECT 'x',id,1,1 FROM accounts LIMIT 1"); s.app.orders.wipe = () => { throw new Error('no'); }; assert.throws(() => s.app.jobs.cleanUp(), /no/); assert.equal(s.db.get("SELECT count(*) n FROM sessions WHERE hash='x'").n, 0);
});
test('the days of another plan are given once, also when two rounds run at the same moment', async (t) => {
  const s = await startApp(); t.after(s.stop); let n = 0; s.app.hands.credits = async () => { n++; await new Promise((r) => { setTimeout(r, 30); }); }; await Promise.all([s.app.hands.credit(), s.app.hands.credit()]); assert.equal(n, 1); await s.app.hands.credit(); assert.equal(n, 2);
});
test('an app that can’t start says why in plain words', () => {
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8'); assert.match(src, /start_failed/); assert.match(src, /The disk is full/); assert.equal(typeof openDb, 'function');
});

test('a copy that does not fit is not begun, and a half one is not left behind', async (t) => {
  const s = await startApp(); t.after(s.stop); const dir = path.join(s.dir, 'backups'), J = s.app.jobs, parts = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /part/.test(f)) : []);
  s.app.statfs = () => ({ blocks: 1000, bavail: 10, bsize: 1024 }); assert.throws(() => J.backup(), /no room/); assert.deepEqual(parts(), []); s.app.statfs = () => ({ blocks: 1000, bavail: 500, bsize: 1048576 });
  const exec = s.db.raw.exec; s.db.raw.exec = (sql) => { if (!/VACUUM/.test(sql)) return exec.call(s.db.raw, sql); fs.writeFileSync(/'(.+)'/.exec(sql)[1], 'half'); throw new Error('database or disk is full'); }; assert.equal(J.dailyBackup(), false); delete s.db.raw.exec; s.db.raw.exec = exec.bind(s.db.raw); assert.deepEqual(parts(), []); assert.ok(J.dailyBackup());
});
test('a service that comes and goes doesn’t use up the tries of a mail', async (t) => {
  const s = await startApp(); t.after(s.stop); await s.owner(); await s.mails(); let n = 0; s.world.email = ({ body }) => ({ status: /^bad/.test(body.to[0]) || n++ % 5 ? 503 : 200 }); for (let i = 0; i < 40; i++) s.app.mail({ to: `${i % 4 ? 'v' : 'bad'}${i}@example.com`, subject: 'x', body: 'y' });
  for (let i = 0; i < 12; i++) await s.app.mailer.flush(); assert.equal(s.db.get("SELECT count(*) n FROM outbox WHERE status='failed'").n, 0); assert.ok(s.db.get('SELECT max(attempts) n FROM outbox').n <= 2);
});
