// Found in the second bug hunt. Each one stays here so it can't come back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scriptedAi, startApp } from './helpers.js';

const DAY = 86400000, HOUR = 3600000, PW = 'correct horse battery', TOKEN = `12345678:${'a'.repeat(35)}`, JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]);
const setup = async (t, o = {}) => { const s = await startApp(o); t.after(s.stop); return s; };
const tgOk = ({ path }) => ({ body: { ok: true, result: path.endsWith('getMe') ? { id: 1, username: 'b' } : path.endsWith('getChat') ? { id: -100123, type: 'channel', title: 'C' } : path.endsWith('getChatMember') ? { status: 'administrator', can_post_messages: true } : { message_id: 5 } } });
const telegram = async (s, o) => { s.world.telegram = tgOk; await o.post(o.at('/channels/telegram'), { token: TOKEN, chat: '@myshop' }); return String(s.db.get("SELECT id FROM channels WHERE kind='telegram'").id); };
const settle = async (s) => { for (let i = 0; i < 4; i++) { await new Promise((r) => setImmediate(r)); await s.app.posts.run(); } await s.app.mailer.flush(); };

test('two quick presses on Confirm keep the free trial', async (t) => {
  const s = await setup(t), b = s.browser(); await b.post('/signup', { email: 'n@example.com', password: PW, agree: 'yes' }); const token = (await s.mails()).at(-1).text.match(/token=([\w-]+)/)[1];
  const r = await Promise.all([b.raw('/confirm', { token, password: PW }), s.browser().raw('/confirm', { token, password: PW })]); assert.deepEqual(r.map((x) => x.status), [303, 303]); assert.equal(s.db.get("SELECT trial_ends_at t FROM accounts WHERE email='n@example.com'").t, s.clock.t + 14 * DAY);
});
test('two quick presses on a new password do not look like an error', async (t) => {
  const s = await setup(t); await s.owner(); await s.browser().post('/forgot', { email: 'owner@example.com' }); const token = (await s.mails()).at(-1).text.match(/reset\?token=([\w-]+)/)[1];
  const r = await Promise.all([1, 2].map(() => s.browser().raw('/reset', { token, password: 'a brand new password' }))); assert.deepEqual(r.map((x) => x.status), [303, 303]);
});
test('signing up again gives the new link its full time', async (t) => {
  const s = await setup(t), b = s.browser(), f = { email: 'late@example.com', password: PW, agree: 'yes' }; await b.post('/signup', f); s.clock.t += 13.9 * DAY; await b.post('/signup', f); s.clock.t += DAY; s.app.jobs.cleanUp();
  assert.equal((await b.raw('/confirm', { token: (await s.mails()).at(-1).text.match(/token=([\w-]+)/)[1], password: PW })).status, 303);
});
test('after signing in, people land where the email pointed, and only on our own pages', async (t) => {
  const s = await setup(t), o = await s.owner(), b = s.browser(), p = o.at('/questions'), r = await b.get(p); assert.equal(r.headers.get('location'), `/login?next=${encodeURIComponent(p)}`);
  assert.match((await b.get(r.headers.get('location'))).html, new RegExp(`name="next" value="${p}"`)); assert.equal((await b.raw('/login', { email: 'owner@example.com', password: PW, next: p })).headers.get('location'), p);
  for (const next of ['https://evil.example', '//evil.example', '/app//evil.example/../x?y', '/apple']) assert.equal((await s.browser().raw('/login', { email: 'owner@example.com', password: PW, next })).headers.get('location'), next === '/app//evil.example/../x?y' ? '/app' : '/app', next);
});
test('a post never loses its photo without a word', async (t) => {
  const s = await setup(t), o = await s.owner(), r = await o.post(o.at('/posts/new'), { body: 'Hi', photo: 'gone-photo-name-1.jpg', do: 'draft' }); assert.equal(r.status, 422); assert.match(r.html, /add it again/); assert.equal(s.db.get('SELECT count(*) n FROM posts').n, 0);
});
test('photos have a limit, and the oldest posted ones make room', async (t) => {
  const s = await setup(t), o = await s.owner(), P = s.app.posts, id = o.shopId, a = P.savePhoto(id, JPG, 500), b = P.savePhoto(id, JPG, 500); assert.ok(a && b); assert.equal(P.savePhoto(id, JPG, 500), '');
  s.db.run("INSERT INTO posts(shop_id,body,photo,status,created_at,updated_at) VALUES(?,'x',?,'sent',0,0)", id, a); assert.ok(P.savePhoto(id, JPG, 500)); assert.equal(P.readPhoto(id, a), null); assert.ok(P.readPhoto(id, b)); assert.equal(s.db.get('SELECT photo FROM posts').photo, null);
});
test('on a smaller plan, facts can still be corrected and shortened', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { facts: Array.from({ length: 20 }, (_, i) => [`T${i}`, 'x'.repeat(1400)]) }), f = s.db.get('SELECT * FROM facts WHERE shop_id=?', o.shopId), edit = async (body) => (await o.post(o.at(`/facts/${f.id}`), { topic: f.topic, body })).status;
  assert.equal(await edit('x'.repeat(1300)), 303); assert.equal(await edit('Now 90 birr'), 303); assert.equal(await edit('x'.repeat(1400)), 422); assert.equal((await o.post(o.at('/facts'), { topic: 'New', body: 'y' })).status, 422);
});
test('lists of facts take every kind of Amharic colon', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { facts: [] }); await o.post(o.at('/facts/bulk'), { bulk: 'ማድረስ፦ በ2 ቀን\nየመላኪያ፡ዋጋ: 150 ብር\nሰዓት፥ 9 AM\nመክፈያ፡- ቴሌብር\nመመለስ፡ በ7 ቀን' });
  assert.deepEqual(s.db.all('SELECT topic, body FROM facts WHERE shop_id=? ORDER BY id', o.shopId).map((f) => [f.topic, f.body]), [['ማድረስ', 'በ2 ቀን'], ['የመላኪያ፡ዋጋ', '150 ብር'], ['ሰዓት', '9 AM'], ['መክፈያ', 'ቴሌብር'], ['መመለስ', 'በ7 ቀን']]);
});
test('"Finish setting up" stays finished', async (t) => {
  const s = await setup(t), o = await s.owner(); assert.match((await o.get(o.at(''))).html, /Finish setting up/); await o.post(o.at('/try'), { q: 'How much is delivery?' }); await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' }); assert.ok(!/Finish setting up/.test((await o.get(o.at(''))).html));
  s.db.run('UPDATE sessions SET expires_at=expires_at+?', 200 * DAY); s.clock.t += 91 * DAY; s.app.jobs.cleanUp(); assert.equal(s.db.get('SELECT count(*) n FROM chats').n, 0); assert.ok(!/Finish setting up/.test((await o.get(o.at(''))).html));
});
test('email waits out a full day without service, and a reminder only counts once it is sent', async (t) => {
  const s = await setup(t), o = await s.owner(); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = String(s.db.get('SELECT id FROM channels').id); let code = 429; s.world.email = () => ({ status: code, body: {} });
  await o.post(o.at('/posts/new'), { body: 'By hand', channel: ch, do: 'now' }); await settle(s); assert.equal(s.db.get('SELECT status FROM targets').status, 'mailing'); assert.match((await o.get(o.at('/posts'))).html, /Planned/);
  for (let i = 0; i < 30; i++) { s.clock.t += HOUR; await s.app.mailer.flush(); } assert.equal(s.db.get('SELECT status FROM outbox WHERE target_id IS NOT NULL').status, 'waiting'); code = 200; s.clock.t += DAY; await s.app.mailer.flush(); assert.equal(s.db.get('SELECT status FROM posts').status, 'reminded');
  code = 422; await o.post(o.at('/posts/new'), { body: 'Two', channel: ch, do: 'now' }); await settle(s); assert.equal(s.db.get('SELECT status FROM posts ORDER BY id DESC').status, 'failed'); assert.equal(s.db.get('SELECT posts n FROM usage WHERE account_id=?', o.account().id).n, 1);
});
test('a post waits when Telegram can’t be reached at all', async (t) => {
  const s = await setup(t), o = await s.owner(), ch = await telegram(s, o), real = s.app.fetch; let down = true; s.app.fetch = (...a) => (down ? Promise.reject(Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } })) : real(...a));
  await o.post(o.at('/posts/new'), { body: 'Hi', channel: ch, do: 'now' }); await settle(s); assert.equal(s.db.get('SELECT status FROM targets').status, 'waiting'); down = false; s.clock.t += 61000; await settle(s); assert.equal(s.db.get('SELECT status FROM posts').status, 'sent');
});
test('stopping the app waits for a post that is on its way, and a crash tells the owner', async (t) => {
  const s = await startApp(), o = await s.owner(), ch = await telegram(s, o); s.world.telegram = async () => { await new Promise((r) => setTimeout(r, 400)); return { body: { ok: true, result: { message_id: 9 } } }; };
  await o.post(o.at('/posts/new'), { body: 'Hi', channel: ch, do: 'now' }); await new Promise((r) => setTimeout(r, 100)); let seen; const close = s.db.close; s.db.close = () => { seen = s.db.get('SELECT status FROM targets').status; close(); }; await s.stop(); assert.equal(seen, 'sent');
  const s2 = await setup(t), o2 = await s2.owner(), ch2 = await telegram(s2, o2); await o2.post(o2.at('/posts/new'), { body: 'Hi', channel: ch2, do: 'draft' }); s2.db.run("UPDATE targets SET status='sending'"); s2.app.posts.recover(); assert.match((await s2.mails()).at(-1).text, /may or may not have gone out/);
});
test('removing a channel keeps the history', async (t) => {
  const s = await setup(t), o = await s.owner(), ch = await telegram(s, o); await o.post(o.at('/posts/new'), { body: 'Hi', channel: ch, do: 'now' }); await settle(s); await o.post(o.at(`/channels/${ch}/delete`));
  const h = (await o.get(o.at('/posts'))).html; assert.match(h, /Telegram: C/); assert.ok(!/No place picked yet/.test(h)); assert.equal(s.db.get('SELECT token_enc FROM channels').token_enc, null); assert.ok(!/Posts through your bot/.test((await o.get(o.at('/channels'))).html)); assert.match((await o.get(o.at(''))).html, /<b>1<\/b>post sent/);
  await telegram(s, o); assert.equal(s.db.get('SELECT count(*) n FROM channels WHERE removed_at IS NULL').n, 1, 'it can be connected again');
});
test('after a hundred questions, replies still reach the visitor', async (t) => {
  const s = await setup(t, { ai: scriptedAi({ kind: 'unknown' }) }), o = await s.owner(), shop = o.shop(), r = await s.widget(shop, 'ask', { question: 'Do you wrap gifts?' }), chat = s.db.get('SELECT * FROM chats'); for (let i = 0; i < 99; i++) s.db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor','x',0)", chat.id);
  const n = await s.widget(shop, 'ask', { question: 'Something else entirely?', chat: r.data.chat }); await o.post(o.at(`/questions/${s.db.get('SELECT id FROM questions').id}`), { reply: 'Yes, for free.' }); assert.deepEqual((await s.widget(shop, 'updates', { chat: n.data.chat, after: 0 })).data.messages.map((m) => m.body), ['Yes, for free.']);
});
test('the same visitor asking again later in a chat is one question', async (t) => {
  const s = await setup(t, { ai: scriptedAi({ kind: 'unknown' }) }), shop = (await s.owner()).shop(); let chat; for (const q of ['Do you sell rugs?', 'And do you wrap them?', 'And do you wrap them?', 'And do you wrap them?']) chat = (await s.widget(shop, 'ask', { question: q, chat })).data.chat;
  assert.deepEqual(s.db.all('SELECT times FROM questions ORDER BY id').map((q) => q.times), [1, 3]); await s.widget(shop, 'ask', { question: 'And do you wrap them?' }); assert.equal(s.db.get('SELECT count(*) n FROM questions').n, 3, 'someone else’s chat stays apart');
});
test('a slow AI ends before the chat box gives up', async (t) => {
  const s = await setup(t, { ai: scriptedAi(() => new Promise((r) => setTimeout(() => r({ kind: 'unknown' }), 600))) }); s.config.ai.totalMs = 150; const o = await s.owner(), r = await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' }); assert.equal(r.data.status, 'passed'); assert.equal(s.db.get('SELECT reason FROM questions').reason, 'ai_down'); assert.equal(s.db.get('SELECT answers n FROM usage WHERE account_id=?', o.account().id).n, 0);
  await new Promise((r2) => setTimeout(r2, 700)); assert.equal(s.db.get('SELECT cost_micro n FROM spend').n, 500, 'its cost still counts');
});
test('deleting an account while the AI writes gives the visitor no error', async (t) => {
  let go; const s = await setup(t, { ai: scriptedAi(() => new Promise((r) => { go = () => r({ kind: 'unknown' }); })) }), o = await s.owner(), p = s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' }); while (!go) await new Promise((r) => setTimeout(r, 5)); await o.post('/app/account/delete', { password: PW }); go(); assert.equal((await p).status, 200);
});
test('the question email never leaves any out', async (t) => {
  const s = await setup(t, { ai: scriptedAi({ kind: 'unknown' }), env: { TRUST_PROXY_HOPS: '1' } }), o = await s.owner(); s.clock.t += 1000; for (let i = 0; i < 12; i++) await s.widget(o.shop(), 'ask', { question: `Do you sell item ${'abcdefghijkl'[i]}?` }, { ip: `8.8.8.${i}` }); s.clock.t += HOUR; s.app.jobs.questionMail(); assert.match((await s.mails()).at(-1).text, /- and 2 more/);
});
test('the chat box opens on phones that send no Origin', async (t) => {
  const s = await setup(t), shop = (await s.owner()).shop(); assert.equal((await s.widget(shop, 'config', null, { origin: null })).status, 200); assert.equal((await s.widget(shop, 'ask', { question: 'x' }, { origin: null })).status, 403); const css = await (await fetch(`${s.base}/widget.css`)).text(); assert.match(css, /\.fab\{position:fixed/); assert.ok(!css.includes('${'));
});
