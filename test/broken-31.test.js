// Broken on purpose once more, now with the app as its own process that is stopped dead (SIGKILL) at one exact write: in the middle of an order, a payment, a
// question, a change from Telegram and a migration. Then a full disk, an outage of Telegram and a clock that jumps, for the newest parts too.
// The full disk here is a limit on the size of the database, because a test may not mount a small disk.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { AI_ENV, DAY, aiOf, base, outside } from './real-shop.js';
import { real, wait } from './real.js';
import { VERSION, openDb } from '../src/db.js';

const HOUR = 3600000, MINUTE = 60000, ENV = { POLAR_ACCESS_TOKEN: 'polar_test' };
const mine = (r, q, ...a) => r.db((d) => d.get(q, ...a)), n = (r, q) => mine(r, `SELECT count(*) n FROM ${q}`).n;
// One step, stopped at each of these writes. Then the app starts again, and whoever got no answer does it once more: the phone of a customer, Telegram, or the owner.
async function stopped(t, x, points, act, check) {
  const home = x.copy(); t.after(() => fs.rmSync(home, { recursive: true, force: true })); await x.s.app.mailer.flush(); x.s.db.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); fs.cpSync(path.join(x.s.dir, 'app.db'), path.join(home, 'app.db'));
  const run = async (kill) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'real-')), o = await outside(x), mem = {}; fs.cpSync(home, dir, { recursive: true }); let r = await real({ dir, s: x.s, world: o.w, fast: 1, env: ENV });
    try {
      const go = () => act(r, { mem, o: r.as(x.o), boss: r.as(x.boss), csrf: (b) => b.csrf() }); mem.warm = await r.as(x.o).csrf(); await r.tell({ kill }); const said = await go().catch(() => false); await r.until(() => r.dead(), 1000); const dead = r.dead(); await r.stop();
      r = await real({ dir, s: x.s, at: x.s.clock.t + 5000, world: o.w, fast: 100, env: ENV, on: r.port }); assert.ok(!r.dead(), r.said.slice(-2).join()); if (!said) assert.ok(await go(), 'the second try is taken'); await wait(700); await r.tell({ by: 130000 }); await wait(700);
      await check(r, o, JSON.stringify(kill)); assert.equal(mine(r, 'PRAGMA integrity_check').integrity_check, 'ok'); assert.ok(!r.said.some((l) => /"error"|bot_failed/.test(l)), r.said.find((l) => /"error"|bot_failed/.test(l))); return dead;
    } finally { await r.stop(); await o.w.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  };
  const dead = []; for (let i = 0; i < points.length; i += 2) dead.push(...await Promise.all(points.slice(i, i + 2).map(run))); assert.ok(dead.filter(Boolean).length >= points.length - 1, 'it really stopped there');
}

test('a stop in the middle of an order, on the website and when the owner writes it down: one order, and one message', async (t) => {
  const x = await base(); t.after(x.s.stop);
  await stopped(t, x, [{ write: 6 }, { write: 9, after: true }], async (r) => (await x.order(r.base)).status === 200, async (r, o, at) => { assert.deepEqual([n(r, 'orders'), n(r, 'order_lines'), n(r, "messages WHERE role='order'")], [1, 1, 1], at); assert.equal(o.mails().filter((m) => /new request/.test(m.subject)).length, 1, at); });
  // It was saved, but the owner never heard so and presses again.
  await stopped(t, x, [{ write: 9, after: true }, { write: 3 }], async (r, p) => { p.mem.f ||= { _csrf: await p.csrf(p.o), [`k${x.kind('Clay pot, small').id}`]: '2', name: 'Abebe', phone: '', place: 'Shop' }; return (await p.o.raw(p.o.at('/requests/write'), p.mem.f)).status === 303; }, async (r, o, at) => assert.deepEqual([n(r, 'orders'), n(r, 'order_lines')], [1, 1], at));
  await stopped(t, x, [{ write: 6, after: true }], async (r, p) => { p.mem.f ||= { _csrf: await p.csrf(p.o), kind: 'visit', name: 'Abebe', day: '2026-12-29', time: '10:00' }; return (await p.o.raw(p.o.at('/bookings/add'), p.mem.f)).status === 303; }, async (r, o, at) => assert.equal(n(r, 'orders'), 1, at));
});
test('the same form once more after ten minutes, or from a fresh page, is a new order', async (t) => {
  const x = await base(); t.after(x.s.stop); const f = async () => ({ _csrf: await x.o.csrf(), [`k${x.kind('Clay pot, small').id}`]: '1', name: 'Walk-in', phone: '', place: 'Shop' }), all = () => x.db.get('SELECT count(*) n FROM orders').n, one = await f(), send = (v) => x.o.raw(x.o.at('/requests/write'), v);
  await send(one); await send(await f()); assert.equal(all(), 2); x.s.clock.t += 5 * MINUTE; await send(one); assert.equal(all(), 2); x.s.clock.t += 6 * MINUTE; await send(one); assert.equal(all(), 3);
  const b = { _csrf: await x.o.csrf(), kind: 'visit', name: 'Hana', day: '2026-12-29', time: '11:00' }; for (let i = 0; i < 2; i++) { await x.o.raw(x.o.at('/bookings/add'), b); x.s.clock.t += 3 * MINUTE; } assert.equal(all(), 4); await x.o.raw(x.o.at('/bookings/add'), { ...b, sure: 'yes' }); assert.equal(all(), 5, 'another form');
});
test('a stop in the middle of a payment for the app: one plan, one email', async (t) => {
  const x = await base(); t.after(x.s.stop); await x.o.post('/app/billing/transfer', { quote: await x.quote(), ref: 'DAB1XY9Z2K' }); const p0 = x.db.get('SELECT * FROM transfers');
  await stopped(t, x, [{ write: 8 }, { write: 13, after: true }], async (r, p) => { p.mem.f ||= { _csrf: await p.csrf(p.boss), do: 'received', ref: p0.ref }; return (await p.boss.raw(`/admin/transfers/${p0.id}`, p.mem.f)).status < 500; }, async (r, o, at) => {
    assert.deepEqual(r.db((d) => d.all('SELECT plan, months, amount FROM hand_plans').map((y) => ({ ...y }))), [{ plan: 'starter', months: 3, amount: 870000 }], at); assert.equal(mine(r, 'SELECT status FROM transfers').status, 'received'); assert.equal(o.mails().filter((m) => /plan is active/.test(m.subject)).length, 1, at); });
});
test('a customer wrote the number of their payment, and the app stopped right then: the shop hears of it all the same', async (t) => {
  const x = await base(); t.after(x.s.stop); await x.order(x.s.base); const id = x.db.get('SELECT id FROM orders').id; await x.o.post(x.o.at(`/requests/${id}`), { from: 'new', to: 'confirmed' }); const { token } = x.db.get('SELECT token FROM orders');
  await stopped(t, x, [{ write: 3 }, { write: 5 }], async (r, p) => { p.o.jar.clear(); return (await p.o.raw(`/r/${token}`, { ref: 'FT25361ABCD9' })).status === 303; }, async (r, o, at) => { assert.equal(mine(r, 'SELECT ref FROM orders').ref, 'FT25361ABCD9'); assert.equal(o.mails().filter((m) => /FT25361ABCD9/.test(m.text)).length, 1, at); });
});
test('a stop in the middle of a question and of a change in Telegram: asked once, changed once, and it can still be taken back', async (t) => {
  const x = await base(); t.after(x.s.stop); const u = x.write(5, 'Do you sell lamps?'), chats = (o, id) => o.g.sent.filter((m) => String(m.chat_id) === String(id));
  await stopped(t, x, [{ write: 7 }, { write: 15 }, { write: 20 }, { call: '/sendMessage' }], async (r) => (await x.bring(u, r.base, 5001)) === 200, async (r, o, at) => { assert.deepEqual([n(r, "questions WHERE status='open'"), n(r, "messages WHERE role='visitor'")], [1, 1], at); assert.ok(chats(o, 5).length >= 1, at); });
  const id = x.kind('Coffee').id; await x.tap(999, `s:pi:${id}`); const yes = (await x.say(999, '900')).at(-1).reply_markup.inline_keyboard.flat().map((b) => b.callback_data).find((k) => k.startsWith('s:yes')), q = x.press(999, yes);
  await stopped(t, x, [{ write: 5 }, { write: 7 }], async (r) => (await x.bring(q, r.base, 5002)) === 200, async (r, o, at) => { assert.equal(mine(r, 'SELECT price FROM kinds WHERE id=?', id).price, 90000, at); assert.equal(mine(r, 'SELECT state FROM bot_acts WHERE code=?', yes.split(':').at(-1)).state, 'done', at); await x.bring(x.press(999, yes.replace('yes', 'undo')), r.base, 5003); assert.ok(await r.until(() => mine(r, 'SELECT price FROM kinds WHERE id=?', id).price === 80050), `taken back after ${at}`); });
});
test('a stop while the AI reads the photo of a price list: no answer of the month is lost, the next try counts once, and its list and photo are kept', async (t) => {
  const chunk = (kind, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(kind, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; }, head = Buffer.alloc(13); head.writeUInt32BE(900, 0); head.writeUInt32BE(1200, 4); head[8] = 8; const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.alloc(1e5))), chunk('IEND', Buffer.alloc(0))]);
  const x = await base(); t.after(x.s.stop); const dir = x.copy(), o = await outside(x); aiOf(o.w); const env = { ...ENV, ...AI_ENV(o.w), AI_PHOTO_LIST: 'true' }; let r = await real({ dir, s: x.s, world: o.w, fast: 100, env }); t.after(async () => { await r.stop(); await o.w.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const send = async () => { const b = r.as(x.o); return b.raw(b.at('/products/photo'), png, { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-csrf': await b.csrf() }); }, used = () => mine(r, 'SELECT coalesce(sum(answers),0) n FROM usage').n; await r.as(x.o).csrf(); await r.tell({ kill: { call: '/chat/completions' } }); await send().catch(() => {}); assert.equal(await r.end(), 'SIGKILL'); assert.equal(used(), 3);
  r = await real({ dir, s: x.s, world: o.w, fast: 100, env, on: r.port }); assert.equal(used(), 0); assert.equal((await send()).status, 200); assert.equal(used(), 3); await wait(700); assert.equal(n(r, 'photo_lists'), 1); assert.equal(fs.readdirSync(path.join(dir, 'lists', String(x.o.shopId))).length, 1); await r.stop(); r = await real({ dir, s: x.s, world: o.w, fast: 100, env, on: r.port }); await wait(700); assert.deepEqual([used(), n(r, 'photo_lists')], [3, 1]);
});
test('a stop in the middle of a migration: the old data is whole, and the next start goes on', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'real-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true })); const w = { url: 'http://127.0.0.1:1' };
  for (const kill of [{ write: 1 }, { write: 2 }, { write: 2, after: true }, { write: 3, after: true }, { write: 4 }, { write: 9 }, { write: 15, after: true }]) {
    const at = path.join(dir, JSON.stringify(kill).replace(/\W/g, '')), file = path.join(at, 'app.db'), from = VERSION - 6, old = openDb(file, from); old.run("INSERT INTO accounts(id,email,pass_hash,verified_at,trial_ends_at,external_id,created_at) VALUES(7,'o@example.com','x',1,1,'e',1)"); old.run("INSERT INTO shops(id,account_id,key,name,timezone,created_at) VALUES(3,7,'kkkk','Old shop','UTC',1)"); old.run("INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(3,'Delivery','150 birr',1,1)"); old.close();
    const r = await real({ dir: at, world: w, kill, up: false, env: { NODE_ENV: '' } }); assert.equal(await r.end(), 'SIGKILL'); const v = r.db((d) => { assert.equal(d.get('PRAGMA integrity_check').integrity_check, 'ok'); assert.equal(d.get('SELECT body FROM facts').body, '150 birr'); return d.get('PRAGMA user_version').user_version; }); assert.ok(v >= from && v < VERSION);
    const db = openDb(file); assert.equal(db.get('PRAGMA user_version').user_version, VERSION); assert.equal(db.get('SELECT name FROM shops WHERE id=3').name, 'Old shop'); assert.equal(db.all('PRAGMA foreign_key_check').length, 0); db.close();
  }
});

test('a full disk: what Telegram brought waits for room, the same message never goes out twice, and nobody hears of what was not saved', async (t) => {
  const x = await base(); t.after(x.s.stop); const { s, db, g } = x, bots = s.app.bots; s.app.setup.save({ alertBot: { token: `777:${'b'.repeat(35)}`, chat: '5555', username: 'al' } });
  // The message is written down, and then there is no room for the rest of the work.
  const run = db.run, full = () => { throw Object.assign(new Error('database or disk is full'), { errcode: 13 }); }; db.run = (q, ...a) => (/INSERT INTO (?:messages|questions|chats)/.test(q) ? full() : run(q, ...a)); assert.equal(await x.bring(x.write(5, 'Do you sell lamps?')), 200); await bots.idle(); db.run = run;
  assert.ok(db.get('SELECT body FROM bot_seen ORDER BY update_id DESC').body, 'kept'); const k = g.sent.length; bots.resume(); await bots.idle(); assert.equal(g.sent.slice(k).filter((m) => String(m.chat_id) === '5').length, 1); assert.equal(db.get("SELECT count(*) n FROM messages WHERE role='visitor'").n, 1); assert.equal(db.get('SELECT count(*) n FROM bot_seen WHERE body IS NOT NULL').n, 0);
  // It went out, and the note of that found no room.
  db.run = (q, ...a) => (/DELETE FROM bot_out|UPDATE outbox SET status='sent'/.test(q) ? full() : run(q, ...a)); bots.queue(x.o.shopId, '5', 'One message', 'reply'); s.app.mail({ to: 'v@example.com', subject: 'One mail', body: 'x' }); for (let i = 0; i < 4; i++) { await bots.send(); await s.app.mailer.flush().catch(() => {}); s.clock.t += 5000; } db.run = run; await bots.send(); await s.app.mailer.flush();
  assert.equal(g.sent.filter((m) => m.text === 'One message').length, 1); assert.equal(s.world.of('email').filter((c) => c.body.subject === 'One mail').length, 1); assert.deepEqual([db.get('SELECT count(*) n FROM bot_out').n, db.get("SELECT count(*) n FROM outbox WHERE status='waiting'").n], [0, 0]);
  // The number of a payment that could not be saved is told to nobody.
  const quote = await x.quote(), exec = db.raw.exec, m = g.sent.length, e = s.world.of('email').length; const f = { _csrf: await x.o.csrf(), quote, ref: 'DAB1XY9Z2K' }; db.raw.exec = (q) => (q === 'COMMIT' ? full() : exec.call(db.raw, q)); const r = await x.o.raw('/app/billing/transfer', f); await wait(50); assert.equal(r.status, 500); assert.ok(!g.sent.slice(m).some((y) => /says they paid/.test(y.text)));
  // The app's owner hears of the disk by email too, although no email can wait in the list now.
  db.run = (q, ...a) => (/INTO (?:alerts|outbox)/.test(q) ? full() : run(q, ...a)); s.app.alerts.raise('backup', 'x'); await s.app.alerts.idle(); await wait(50); assert.ok(g.sent.slice(m).some((y) => /almost full/.test(y.text))); assert.deepEqual(s.world.of('email').slice(e).map((c) => [c.body.to[0], /almost full/.test(c.body.subject)]), [['boss@example.com', true]]); db.run = run; delete db.raw.exec; db.raw.exec = exec.bind(db.raw);
  assert.equal((await x.o.post('/app/billing/transfer', { quote, ref: 'DAB1XY9Z2K' })).status, 303); await wait(50); assert.equal(g.sent.filter((y) => /says they paid/.test(y.text)).length, 1);
});

test('Telegram is away for an hour: "Tell me when it is back" still arrives, and the app\'s owner hears of it', async (t) => {
  const x = await base(); t.after(x.s.stop); const { s, g, db } = x, big = x.kind('Clay pot, large').id, open = () => s.app.alerts.open().map((a) => a.kind).filter((k) => k === 'telegram'); await x.say(60, `/start back_${big}`); await x.o.post(x.o.at(`/products/stock/${big}`), { stock: 'yes' }); s.app.waits.work(); s.clock.t += 3 * MINUTE; g.away = () => ({ status: 502, body: {} }); s.app.waits.work(); await s.app.bots.idle();
  for (let i = 0; i < 12; i++) { await s.app.bots.send(); s.clock.t += 5 * MINUTE; } assert.deepEqual(open(), ['telegram']); assert.ok((await s.mails()).some((m) => /Telegram does not answer/.test(m.subject))); g.away = null; for (let i = 0; i < 8; i++) { s.clock.t += 5 * MINUTE; await s.app.bots.send(); }
  assert.equal(g.sent.filter((m) => String(m.chat_id) === '60' && /Clay pot, large/.test(m.text)).length, 2, 'the promise, and then the news once'); assert.deepEqual(open(), []); assert.equal(db.get('SELECT count(*) n FROM waits').n, 0);
});
test('the AI is away for an hour, in the real process: each question goes to the shop once, orders go on, and it answers again afterwards', async (t) => {
  const x = await base(); t.after(x.s.stop); x.db.run('UPDATE shops SET notified_at=0'); const dir = x.copy(), o = await outside(x), ai = aiOf(o.w), r = await real({ dir, s: x.s, world: o.w, fast: 200, env: { ...ENV, TRUST_PROXY_HOPS: '1', ...AI_ENV(o.w) } }); t.after(async () => { await r.stop(); await o.w.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const ask = async (q, ip) => (await x.ask(r.base, q, undefined, ip)).json(); assert.equal((await ask('How much is delivery?', '10.9.9.9')).status, 'answered'); ai.away = () => ({ status: 503, body: {} }); for (let i = 0; i < 12; i++) { assert.equal((await ask(`Is delivery to area ${i} possible?`, `10.4.0.${i}`)).status, 'passed'); await r.tell({ by: 5 * MINUTE }); if (i === 5) assert.equal((await x.order(r.base)).status, 200); if (i === 6) ai.away = () => ({ cut: true }); }
  assert.equal(n(r, "questions WHERE reason='ai_down'"), 12); assert.equal(mine(r, "SELECT closed_at FROM alerts WHERE kind='ai'").closed_at, null); assert.ok(await r.until(() => o.mails().some((m) => /The AI keeps failing/.test(m.subject)))); ai.away = null; assert.equal((await ask('Is delivery to area 99 possible?', '10.9.9.8')).status, 'answered'); assert.ok(mine(r, "SELECT closed_at FROM alerts WHERE kind='ai'").closed_at); assert.equal(n(r, 'orders'), 1); assert.equal(mine(r, 'SELECT answers FROM usage').answers, 2, 'what the AI did not answer costs the shop nothing');
});

test('the clock jumps a year ahead and back in the real process: customers, questions, chats, photo lists and sign-ins are all still there', async (t) => {
  const x = await base(); t.after(x.s.stop); await x.order(x.s.base); await x.say(5, 'Do you sell lamps?'); await x.say(60, `/start back_${x.kind('Clay pot, large').id}`); const file = `${'p'.repeat(32)}.png`, at = path.join(x.s.app.lists.root, String(x.o.shopId)); fs.mkdirSync(at, { recursive: true }); fs.writeFileSync(path.join(at, file), 'x'); x.db.run('INSERT INTO photo_lists(shop_id,photo,data,at) VALUES(?,?,?,?)', x.o.shopId, file, '{"lines":[],"more":false}', x.s.clock.t);
  const dir = x.copy(), o = await outside(x), r = await real({ dir, s: x.s, world: o.w, fast: 200, env: ENV }); t.after(async () => { await r.stop(); await o.w.close(); fs.rmSync(dir, { recursive: true, force: true }); }); await wait(700);
  const look = () => ['orders WHERE name!=\'\'', 'questions', 'chats', 'messages', 'waits', 'photo_lists', 'sessions', 'bot_acts'].map((y) => `${y} ${n(r, y)}`), was = look(); for (const by of [400 * DAY, -400 * DAY, -30 * DAY, 30 * DAY]) { await r.tell({ by }); await wait(900); assert.deepEqual(look(), was, `after ${by / DAY} days`); } assert.ok(o.mails().some((m) => /clock of your server jumped/.test(m.subject))); assert.ok(fs.existsSync(path.join(dir, 'lists', String(x.o.shopId), file)));
  assert.equal(r.db((d) => d.get("SELECT count(*) n FROM counts WHERE day>'2027-06-01'").n + d.get("SELECT count(*) n FROM spend WHERE day>'2027-06-01'").n), 0, 'no numbers stay in a month that never was'); assert.equal((await r.as(x.o).get(x.o.at(''))).status, 200);
});
test('after the clock jumped, nobody hears that a plan or a trial ended that runs, and the real end is still told', async (t) => {
  const x = await base(); t.after(x.s.stop); const { s, db, boss } = x, J = s.app.jobs, a = x.o.account(), two = await s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); await boss.post(`/admin/account/${a.id}/hand`, { plan: 'growth', months: '1', amount: '100', currency: 'USD', note: 'n', once: 'form-77000000000001' }); await s.mails(); J.clock(); s.app.numbers.work(); const k = s.world.of('email').length, round = async () => { J.clock(); J.trialMail(); J.trialOverMail(); J.cardMail(); s.app.hands.work(); s.app.numbers.work(); await s.mails(); return s.world.of('email').slice(k).map((c) => c.body).filter((m) => /ends|ended|paused/.test(m.subject)).map((m) => m.to[0]); };
  s.clock.t += 32 * DAY; assert.deepEqual(await round(), []); s.clock.t -= 32 * DAY; assert.deepEqual(await round(), []); assert.deepEqual({ ...db.get("SELECT coalesce(sum(n),0) n FROM counts WHERE what IN ('lost','back')") }, { n: 0 }, 'nobody left and came back'); assert.equal(two.account().trial_ends_at > s.clock.t, true);
  // Later the time really comes. The clock of the test stands still between, so what was seen last is taken along.
  J.seen = null; db.run("UPDATE settings SET value=? WHERE name='clock_seen'", String(s.clock.t + 25 * DAY)); s.clock.t += 25 * DAY; const told = await round(); assert.deepEqual([...new Set(told)].sort(), ['boss@example.com', 'owner@example.com']);
});
