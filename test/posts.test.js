import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { scriptedAi, startApp } from './helpers.js';

// Lets the app finish the posts it started by itself after a button press.
const done = async (s) => { for (let i = 0; i < 200; i++) { await s.app.posts.run(); if (!s.db.get("SELECT 1 FROM targets WHERE status='sending'")) return; await new Promise((r) => setTimeout(r, 10)); } };
const TOKEN = `12345678:${'A'.repeat(35)}`, HOUR = 3600000;
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7)]);
// A small Telegram. `say` lets a test choose the next answers to a post.
function tg(w) {
  const p = { sent: [], say: [], admin: true, may: true, type: 'channel' };
  w.telegram = ({ path: u, body, raw }) => {
    const method = u.split('/').at(-1);
    if (!u.startsWith(`/bot${TOKEN}/`)) return { status: 401, body: { ok: false, error_code: 401, description: 'Unauthorized' } };
    if (method === 'getMe') return { body: { ok: true, result: { id: 99, username: 'weyra_bot' } } };
    if (method === 'getChat') return body.chat_id === '@weyra' ? { body: { ok: true, result: { id: -1001, type: p.type, title: 'Weyra channel' } } } : { status: 400, body: { ok: false, error_code: 400, description: 'Bad Request: chat not found' } };
    if (method === 'getChatMember') return { body: { ok: true, result: { status: p.admin ? 'administrator' : 'left', can_post_messages: p.may } } };
    const next = p.say.shift(); if (next) return next;
    p.sent.push({ method, text: body?.text, raw: raw.toString('latin1'), chat: body?.chat_id }); return { body: { ok: true, result: { message_id: p.sent.length } } };
  };
  return p;
}
async function setup(t, opt) {
  const s = await startApp(opt); t.after(s.stop); const p = tg(s.world), o = await s.owner();
  await o.post(o.at('/channels/telegram'), { token: TOKEN, chat: 'https://t.me/weyra' }); const ch = String(s.db.get('SELECT id FROM channels').id);
  const last = () => s.db.get('SELECT * FROM posts ORDER BY id DESC LIMIT 1'), target = () => s.db.get('SELECT * FROM targets ORDER BY id DESC LIMIT 1');
  return { s, p, o, ch, last, target, plan: (f) => o.post(o.at('/posts/new'), { body: 'Hello', channel: ch, do: 'plan', date: '2026-12-21', time: '15:00', ...f }) };
}
test('a channel is connected only when the bot may really post there', async (t) => {
  const s = await startApp(); t.after(s.stop); const p = tg(s.world), o = await s.owner(), go = (f) => o.post(o.at('/channels/telegram'), { token: TOKEN, chat: '@weyra', ...f });
  assert.match((await go({ token: 'hello' })).html, /not look like a bot token/); assert.match((await go({ chat: 'a b' })).html, /check the channel/); assert.match((await go({ token: TOKEN.replace('8', '9') })).html, /does not accept this bot token\. Copy it again/);
  assert.match((await go({ chat: '@other' })).html, /cannot find that channel/); p.admin = false; assert.match((await go()).html, /not allowed to post there yet/); p.admin = true; p.may = false; assert.match((await go()).html, /not allowed to post there yet/);
  assert.equal(s.db.get('SELECT count(*) n FROM channels').n, 0); p.may = true; assert.equal((await go()).status, 303); await go(); const c = s.db.all('SELECT * FROM channels'); assert.equal(c.length, 1, 'connecting again only renews the token');
  assert.ok(!c[0].token_enc.includes(TOKEN)); assert.ok(!(await o.get(o.at('/channels'))).html.includes(TOKEN)); assert.equal(p.sent.length, 0, 'checking posts nothing');
});
test('a planned post goes out once, at its time, in the shop’s time zone', async (t) => {
  const { s, p, plan, last, o } = await setup(t); assert.equal((await plan()).status, 303); assert.equal(new Date(last().due_at).toISOString(), '2026-12-21T12:00:00.000Z');
  await s.app.posts.run(); assert.equal(p.sent.length, 0); s.clock.t = last().due_at - 1; await s.app.posts.run(); assert.equal(p.sent.length, 0);
  s.clock.t += 1; await Promise.all([s.app.posts.run(), s.app.posts.run(), s.app.posts.run()]); await s.app.posts.run(); assert.deepEqual(p.sent.map((x) => [x.text, x.chat]), [['Hello', '-1001']]);
  assert.equal(last().status, 'sent'); const page = (await o.get(o.at(`/posts/${last().id}`))).html; assert.match(page, /Posted/); assert.equal((await o.post(o.at(`/posts/${last().id}`), { body: 'changed', do: 'draft' })).headers.get('location').includes('nopost'), true); assert.equal(last().body, 'Hello');
  assert.equal(s.db.get('SELECT posts n FROM usage WHERE account_id=?', o.shop().account_id).n, 1);
});
test('wrong plans are refused with a clear reason', async (t) => {
  const { plan, s } = await setup(t);
  for (const [f, re] of [[{ body: '' }, /Write some text/], [{ time: '08:00' }, /time has passed/], [{ date: '' }, /Pick a day and a time/], [{ date: '2026-02-31' }, /does not exist/], [{ channel: [] }, /at least one place/], [{ body: 'x'.repeat(4097) }, /1 characters too long/], [{ date: '2028-01-01' }, /next year/]]) { const r = await plan(f); assert.equal(r.status, 422, JSON.stringify(f).slice(0, 60)); assert.match(r.html, re); }
  assert.equal(s.db.get('SELECT count(*) n FROM posts').n, 0); assert.equal((await plan({ body: 'x'.repeat(4096) })).status, 303);
});
test('photos: only real pictures, sent with the text, short captions', async (t) => {
  const { s, p, o, plan, last } = await setup(t), up = async (buf) => { const r = await o.raw(o.at('/photos'), buf, { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-csrf': await o.csrf() }); return { status: r.status, ...JSON.parse(r.html) }; };
  assert.equal((await o.raw(o.at('/photos'), JPG, { 'content-type': 'application/octet-stream', accept: 'application/json' })).status, 403); assert.equal((await up(Buffer.from('<svg onload=alert(1)>'))).status, 422); assert.equal((await up(Buffer.alloc(9e6))).status, 413);
  const { name } = await up(JPG); assert.match(name, /\.jpg$/); assert.equal((await o.get(o.at(`/photos/${name}`))).headers.get('content-type'), 'image/jpeg'); assert.equal((await o.get(o.at('/photos/..%2F..%2Fapp.db'))).status, 404);
  assert.match((await plan({ photo: name, body: 'x'.repeat(1025) })).html, /1,024/); await plan({ photo: name, body: 'ፎቶ ከዋጋ ጋር' }); s.clock.t += 4 * HOUR; await s.app.posts.run(); assert.equal(p.sent[0].method, 'sendPhoto'); assert.ok(p.sent[0].raw.includes('image/jpeg')); assert.ok(Buffer.from(p.sent[0].raw, 'latin1').includes(Buffer.from('ፎቶ ከዋጋ ጋር'))); assert.ok(Buffer.from(p.sent[0].raw, 'latin1').includes(JPG));
  const file = path.join(s.dir, 'photos', String(o.shopId), name); assert.ok(fs.existsSync(file)); await o.post(o.at(`/posts/${last().id}/delete`)); assert.ok(!fs.existsSync(file));
});
test('refused posts say why, and can be tried again', async (t) => {
  const { s, p, o, plan, last, target } = await setup(t); await plan(); s.clock.t += 3 * HOUR; p.say = [{ status: 403, body: { ok: false, error_code: 403, description: 'Forbidden: bot was kicked from the channel chat' } }]; await s.app.posts.run();
  assert.equal(last().status, 'failed'); assert.match(target().error, /no longer allowed to post/); assert.match((await s.mails()).at(-1).text, /did not go out/); assert.equal(s.db.get('SELECT posts n FROM usage WHERE account_id=?', o.shop().account_id).n, 0, 'a refused post is not counted');
  await o.post(o.at(`/posts/${last().id}/retry`)); await done(s); assert.equal(last().status, 'sent'); assert.equal(p.sent.length, 1); await o.post(o.at(`/posts/${last().id}/retry`)); await done(s); assert.equal(p.sent.length, 1, 'a post that went out is never sent again');
});
test('when Telegram is busy the post waits, and gives up after five tries', async (t) => {
  const { s, p, plan, last, target } = await setup(t), busy = { status: 429, body: { ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 20 } } }, fault = { status: 500, body: { ok: false, error_code: 500, description: 'Internal Server Error' } };
  await plan(); s.clock.t += 3 * HOUR; p.say = [busy]; await s.app.posts.run(); assert.equal(last().status, 'planned'); await s.app.posts.run(); assert.equal(p.sent.length, 0, 'not before Telegram said'); s.clock.t += 21000; await s.app.posts.run(); assert.equal(last().status, 'sent');
  s.clock.t = Date.parse('2026-12-21T09:00:00Z'); await plan(); s.clock.t += 3 * HOUR; p.say = [fault]; await s.app.posts.run(); assert.equal(last().status, 'unsure', 'after a fault it may still be posted, so it is never sent again by itself'); p.say = Array(9).fill(busy); s.clock.t = Date.parse('2026-12-21T09:00:00Z'); await plan(); s.clock.t += 3 * HOUR; for (let i = 0; i < 9; i++) { await s.app.posts.run(); s.clock.t += 40 * 60000; } assert.equal(target().status, 'failed'); assert.equal(target().attempts, 5); assert.equal(p.say.length, 4);
});
test('when it is not known if a post went out, it is never sent twice', async (t) => {
  const { s, p, o, plan, last, target } = await setup(t); await plan(); s.clock.t += 3 * HOUR; p.say = [{ cut: true }]; await s.app.posts.run(); assert.equal(last().status, 'unsure'); assert.match(target().error, /may or may not/); assert.ok(!JSON.stringify([target(), s.logs]).includes(TOKEN), 'the token is not in errors or logs');
  s.clock.t += HOUR; await s.app.posts.run(); assert.equal(p.sent.length, 0); assert.match((await o.get(o.at(`/posts/${last().id}`))).html, /Check this one/);
  s.db.run("UPDATE targets SET status='sending'"); s.app.posts.recover(); assert.equal(last().status, 'unsure', 'the same after a crash');
});
test('late posts, used-up plans and reminders', async (t) => {
  const { s, p, o, plan, last, target } = await setup(t); await plan(); s.clock.t += 10 * HOUR; await s.app.posts.run(); assert.equal(last().status, 'missed'); assert.equal(p.sent.length, 0);
  s.db.run('UPDATE usage SET posts=10'); s.db.run('INSERT OR IGNORE INTO usage(account_id,month,posts) VALUES(?,?,10)', o.shop().account_id, '2026-12'); await o.post(o.at(`/posts/${last().id}/retry`)); await done(s); assert.match(target().error, /no posts left/); s.db.run('UPDATE usage SET posts=0');
  await o.post(o.at('/channels/reminder'), { network: 'instagram' }); const r = String(s.db.get("SELECT id FROM channels WHERE kind='reminder'").id); await o.post(o.at('/posts/new'), { body: 'By hand', channel: r, do: 'now' }); await done(s); await s.app.mailer.flush(); assert.equal(last().status, 'reminded'); assert.match((await s.mails()).at(-1).text, /post it by hand\.\n\nBy hand/); assert.ok(!(await o.get(o.at(`/posts/${last().id}`))).html.includes('>Posted<'), 'a reminder is never called posted');
  await o.post(o.at('/posts/new'), { body: 'Both', channel: [r, s.db.get("SELECT id FROM channels WHERE kind='telegram'").id], do: 'now' }); p.say = [{ status: 400, body: { ok: false, error_code: 400, description: 'Bad Request: message is too long' } }]; await done(s); await s.app.mailer.flush(); assert.equal(last().status, 'partly');
});
test('drafts, changes, copies, and removing a channel', async (t) => {
  const { s, o, ch, plan, last } = await setup(t); await o.post(o.at('/posts/new'), { body: 'Idea', do: 'draft' }); const id = last().id; assert.equal(last().status, 'draft'); await o.post(o.at(`/posts/${id}`), { body: 'Idea 2', channel: ch, do: 'plan', date: '2026-12-23', time: '09:00' }); assert.equal(last().status, 'planned'); assert.equal(last().body, 'Idea 2');
  await o.post(o.at(`/posts/${id}/copy`)); assert.equal(last().status, 'draft'); assert.notEqual(last().id, id); assert.match((await o.get(o.at('/posts'))).html, /Coming up[\s\S]*Drafts/);
  await o.post(o.at(`/channels/${ch}/delete`)); assert.equal(s.db.get('SELECT status FROM posts WHERE id=?', id).status, 'draft', 'a post with nowhere to go becomes a draft'); assert.ok(plan);
});
test('a post made from a fact keeps to the fact', async (t) => {
  let post = 'We deliver for 150 birr. Order today!'; const { s, o, last } = await setup(t, { ai: scriptedAi(() => ({ post })) }), f = s.db.get("SELECT * FROM facts WHERE topic='Delivery'  AND shop_id=?", o.shopId), go = () => o.post(o.at(`/facts/${f.id}/post`));
  await go(); assert.equal(last().body, post); assert.equal(last().status, 'draft'); post = 'Only 99 birr this week!'; await go(); assert.equal(last().body, f.body, 'a made-up price is thrown away'); s.db.run('UPDATE usage SET answers=100'); post = 'x'; await go(); assert.equal(last().body, f.body, 'works without AI answers left');
});
