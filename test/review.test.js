// Each of these was found in a strict review of the first version. They stay here so none of them comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { scriptedAi, startApp } from './helpers.js';

const DAY = 86400000, PW = 'correct horse battery';
const setup = async (t, o = {}) => { const s = await startApp(o); t.after(s.stop); return s; };

test('short follow-up questions from different chats are kept apart', async (t) => {
  const s = await setup(t, { ai: scriptedAi({ kind: 'unknown' }) }), shop = (await s.owner()).shop(), ask = async (question, chat) => (await s.widget(shop, 'ask', { question, chat })).data.chat;
  const a = await ask('Do you sell blue pots?'), b = await ask('Do you sell red rugs?'); await ask('And how much are they?', a); await ask('And how much are they?', b); await ask('Price?'); await ask('Price?');
  assert.deepEqual(s.db.all('SELECT body, times FROM questions ORDER BY id').map((q) => q.times), [1, 1, 1, 1, 1, 1]);
  await ask('do you sell blue pots'); assert.equal(s.db.get("SELECT times n FROM questions WHERE body='Do you sell blue pots?'").n, 2);
  await ask('Do you sell blue pots?', a); assert.equal(s.db.get("SELECT times n FROM questions WHERE body='Do you sell blue pots?'").n, 3, 'the same person asking again is one question');
});
test('the demo shop collects no questions and no addresses', async (t) => {
  const s = await setup(t), shop = s.db.get('SELECT * FROM shops WHERE key=?', s.app.demoKey), r = await s.widget(shop, 'ask', { question: 'Do you wrap gifts?' }, { origin: s.base });
  assert.equal(r.data.status, 'passed'); assert.equal(r.data.canEmail, false); assert.equal(s.db.get('SELECT count(*) n FROM questions').n, 0); assert.equal((await s.widget(shop, 'contact', { chat: r.data.chat, email: 'a@b.co' }, { origin: s.base })).status, 403);
});
test('a very long chat goes on in a new one, and keeps the address', async (t) => {
  const s = await setup(t), shop = (await s.owner()).shop(), r = await s.widget(shop, 'ask', { question: 'Do you wrap gifts?' }), chat = s.db.get('SELECT * FROM chats'); await s.widget(shop, 'contact', { chat: r.data.chat, email: 'v@example.com' });
  for (let i = 0; i < 99; i++) s.db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor','x',0)", chat.id);
  const n = await s.widget(shop, 'ask', { question: 'How much is delivery?', chat: r.data.chat }); assert.equal(n.status, 200); assert.notEqual(n.data.chat, r.data.chat); assert.equal(s.db.get('SELECT contact FROM chats ORDER BY id DESC').contact, 'v@example.com');
});
test('reply emails are limited, and carry no links during a trial', async (t) => {
  const s = await setup(t, { ai: scriptedAi({ kind: 'unknown' }), env: { TRUST_PROXY_HOPS: '1' } }), o = await s.owner(), shop = o.shop();
  for (let i = 0; i < 12; i++) { const r = await s.widget(shop, 'ask', { question: 'Where can I find a map?' }, { ip: `9.9.9.${i}` }); await s.widget(shop, 'contact', { chat: r.data.chat, email: `v${i}@example.com` }, { ip: `9.9.9.${i}` }); }
  const q = s.db.get('SELECT * FROM questions'); assert.equal(q.times, 12);
  const r = await o.post(o.at(`/questions/${q.id}`), { reply: 'See https://spam.example/x or spam.example, we open at 9.30.' }); assert.match(r.headers.get('location'), /ok=held/);
  const mails = (await s.mails()).filter((m) => /^v\d+@/.test(m.to[0])); assert.equal(mails.length, 10); assert.ok(!mails[0].text.includes('spam.example')); assert.match(mails[0].text, /9\.30/); assert.match(mails[0].text, /did not write the reply/);
  assert.match(s.db.get("SELECT body FROM messages WHERE role='owner'").body, /spam\.example\/x/, 'the chat shows the reply as written');
});
test('tabs become spaces, and a line that is too long is refused, not cut', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { facts: [] }); await o.post(o.at('/facts'), { topic: 'Sizes', body: 'Small\t10 cm\tLarge\t20 cm' }); assert.equal(s.db.get('SELECT body FROM facts WHERE shop_id=?', o.shopId).body, 'Small 10 cm Large 20 cm');
  const r = await o.post(o.at('/facts/bulk'), { bulk: `A: b\nLong: ${'x'.repeat(1501)}` }); assert.equal(r.status, 422); assert.match(r.html, /Line 2 is too long/); assert.equal(s.db.get('SELECT count(*) n FROM facts WHERE shop_id=?', o.shopId).n, 1);
});
test('someone already signed in can still reset a password, sign in again and confirm', async (t) => {
  const s = await setup(t), o = await s.owner(), raw = async (p, f) => (await o.raw(p, f)).status;
  assert.equal(await raw('/forgot', { email: 'owner@example.com' }), 200); const token = (await s.mails()).at(-1).text.match(/reset\?token=([\w-]+)/)[1]; assert.equal(await raw('/reset', { token, password: 'a brand new password' }), 303); assert.equal(await raw('/login', { email: 'owner@example.com', password: 'a brand new password' }), 303); assert.equal(await raw('/signup', { email: 'two@example.com', password: PW, agree: 'yes' }), 200);
  assert.equal((await o.raw('/login', { email: 'owner@example.com', password: PW }, { origin: 'https://evil.example' })).status, 403, 'still only from our own pages');
});
test('changing the password ends an older reset link', async (t) => {
  const s = await setup(t), o = await s.owner(); await s.browser().post('/forgot', { email: 'owner@example.com' }); const token = (await s.mails()).at(-1).text.match(/reset\?token=([\w-]+)/)[1];
  assert.equal((await o.post('/app/account/password', { old: PW, new: 'a brand new password' })).status, 303); assert.equal((await s.browser().get(`/reset?token=${token}`)).status, 410);
});
test('one free trial for each mailbox', async (t) => {
  const s = await setup(t), a = await s.owner('me.too@gmail.com'), left = () => s.db.get("SELECT trial_ends_at t FROM accounts WHERE is_system=0 ORDER BY id DESC LIMIT 1").t - s.clock.t; assert.equal(left(), 14 * DAY);
  await a.post('/app/account/delete', { password: PW }); const b = await s.owner('metoo+again@gmail.com', { shop: null }); assert.equal(left(), 0); assert.match((await b.get('/app/billing')).html, /free trial has ended/); assert.ok(!JSON.stringify(s.db.all('SELECT * FROM trials')).includes('gmail'), 'only a one-way code is kept');
  await s.owner('someone@example.com', { shop: null }); assert.equal(left(), 14 * DAY);
});
test('settings that are refused keep what was typed', async (t) => {
  const s = await setup(t), o = await s.owner(), r = await o.post(o.at('/settings'), { name: 'New name', domains: 'good.example\nnot-a-domain!', timezone: 'Asia/Calcutta', language: 'fr', color: '#ff0000', welcome: 'Hi there', suggestions: 'One?\nTwo?' });
  assert.equal(r.status, 422); for (const x of ['New name', 'good.example\nnot-a-domain!', 'value="Asia/Calcutta" selected', 'value="fr" selected', 'value="#ff0000"', 'Hi there', 'One?\nTwo?']) assert.ok(r.html.includes(x), x); assert.ok(!/name="chat_on" value="yes" checked/.test(r.html)); assert.match(r.html, />Asia\/Kolkata</); assert.equal(o.shop().name, 'Weyra Home');
});
test('posts: a channel in use stays, an empty list is not "posted", and a mix says so', async (t) => {
  const s = await setup(t), o = await s.owner(), at = o.at, run = async () => { for (let i = 0; i < 4; i++) { await new Promise((r) => setImmediate(r)); await s.app.posts.run(); } };
  s.world.telegram = ({ path }) => ({ body: { ok: true, result: path.endsWith('getMe') ? { id: 1, username: 'b' } : path.endsWith('getChat') ? { id: -100123, type: 'channel', title: 'C' } : path.endsWith('getChatMember') ? { status: 'administrator', can_post_messages: true } : { message_id: 5 } } });
  await o.post(at('/channels/telegram'), { token: `12345678:${'a'.repeat(35)}`, chat: '@myshop' }); await o.post(at('/channels/reminder'), { network: 'facebook' }); const [tg, fb] = s.db.all('SELECT id FROM channels ORDER BY id').map((c) => String(c.id));
  await o.post(at('/posts/new'), { body: 'Both', channel: [tg, fb], do: 'now' }); await run(); await s.app.mailer.flush(); const p = s.db.get('SELECT * FROM posts'); assert.equal(p.status, 'mixed'); assert.match((await o.get(at('/posts'))).html, /Posted, and reminder emailed/);
  s.db.run("UPDATE targets SET status='sending' WHERE channel_id=?", tg); assert.match((await o.post(at(`/channels/${tg}/delete`))).headers.get('location'), /sendingnow/); assert.equal(s.db.get('SELECT count(*) n FROM channels').n, 2);
  s.db.run('DELETE FROM targets'); s.db.run("UPDATE posts SET status='planned'"); s.app.posts.settle(p.id); assert.equal(s.db.get('SELECT status FROM posts').status, 'planned');
});
test('the warning about answers comes again on a bigger plan', async (t) => {
  const s = await setup(t), o = await s.owner(), n = async () => (await s.mails()).filter((m) => /used up/.test(m.subject)).length; s.db.run("INSERT INTO usage(account_id,month,answers) VALUES(?,'2026-12',100)", o.account().id); s.app.jobs.allowanceMail(); assert.equal(await n(), 1);
  s.db.run("UPDATE accounts SET plan='starter', plan_status='active' WHERE id=?", o.account().id); s.app.jobs.allowanceMail(); assert.equal(await n(), 1); s.db.run('UPDATE usage SET answers=1000'); s.app.jobs.allowanceMail(); s.app.jobs.allowanceMail(); assert.equal(await n(), 2);
});
test('deleting a chat takes its open question along, unless someone else asked it too', async (t) => {
  const s = await setup(t, { ai: scriptedAi({ kind: 'unknown' }) }), o = await s.owner(), shop = o.shop(); for (const q of ['Do you sell blue pots?', 'Do you sell blue pots?', 'Do you sell red rugs?']) await s.widget(shop, 'ask', { question: q }); const [a, , c] = s.db.all('SELECT id FROM chats ORDER BY id').map((x) => x.id);
  await o.post(o.at(`/chats/${a}/delete`)); await o.post(o.at(`/chats/${c}/delete`)); assert.deepEqual(s.db.all('SELECT body FROM questions').map((q) => q.body), ['Do you sell blue pots?']);
});
test('email goes on after the database was busy once', async (t) => {
  const s = await setup(t), get = s.db.get; s.db.get = () => { throw new Error('busy'); }; await assert.rejects(s.app.mailer.flush()); s.db.get = get; s.app.mail({ to: 'x@example.com', subject: 's', body: 'b' }); await s.app.mailer.flush(); assert.equal(s.db.get('SELECT status FROM outbox').status, 'sent');
});
test('the app stops even when a browser holds an unused connection open', async () => {
  const s = await startApp(), c = net.connect(s.config.port, '127.0.0.1'); c.on('error', () => {}); await new Promise((r) => c.once('connect', r)); const from = Date.now(); await s.stop(); assert.ok(Date.now() - from < 8000);
});
