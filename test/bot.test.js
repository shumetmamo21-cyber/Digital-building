// The shop's own Telegram bot, against a small made-up Telegram.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scriptedAi, startApp } from './helpers.js';
import { STRINGS } from '../src/lang.js';
import OM from '../src/words/om.js';

const TOKEN = `12345678:${'a'.repeat(35)}`, OTHER = `87654321:${'b'.repeat(35)}`;
async function setup(t, o = {}) {
  const s = await startApp(o); t.after(s.stop);
  const g = { sent: [], calls: [], hooks: new Map(), fail: null, n: 100, u: 1 };
  s.world.telegram = ({ path, body }) => {
    const [, token, method] = /^\/bot([^/]+)\/(\w+)$/.exec(path); g.calls.push({ token, method, body });
    const bad = g.fail?.(method, body); if (bad) return bad;
    if (token !== TOKEN && token !== OTHER) return { status: 401, body: { ok: false, error_code: 401, description: 'Unauthorized' } };
    if (method === 'getMe') return { body: { ok: true, result: { id: token === TOKEN ? 12345678 : 87654321, username: token === TOKEN ? 'weyra_bot' : 'other_bot' } } };
    if (method === 'setWebhook') g.hooks.set(token, body); if (method === 'deleteWebhook') g.hooks.delete(token);
    if (method === 'sendMessage') { g.sent.push(body); return { body: { ok: true, result: { message_id: ++g.n } } }; }
    return { body: { ok: true, result: true } };
  };
  const owner = await s.owner();
  // Telegram delivers a message to the app.
  g.raw = (update, { secret = g.hooks.get(TOKEN)?.secret_token, url = `/tg/${owner.shop().key}` } = {}) => fetch(s.base + url, { method: 'POST', headers: { 'content-type': 'application/json', ...(secret ? { 'x-telegram-bot-api-secret-token': secret } : {}) }, body: JSON.stringify(update) }).then((r) => r.status);
  g.write = async (from, text, more = {}) => { const from0 = g.sent.length, code = await g.raw({ update_id: g.u++, message: { message_id: ++g.n, chat: { id: from, type: 'private' }, from: { id: from, first_name: `P${from}`, language_code: 'en' }, text, ...more } }); await s.app.bots.idle(); assert.equal(code, 200); return g.sent.slice(from0); };
  return { s, g, o: owner };
}
const connect = async ({ o }) => { const r = await o.post(o.at('/telegram'), { token: TOKEN }); assert.equal(r.headers.get('location'), o.at('/telegram?ok=bot')); };
const linkOwner = async (x) => { const code = (await x.o.get(x.o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; return x.g.write(999, `/start ${code}`); };

test('a bot is connected, checked, and answers customers from the facts', async (t) => {
  const x = await setup(t), { s, g, o } = x;
  assert.match((await o.post(o.at('/telegram'), { token: 'nope' })).html, /does not look like a bot token/); assert.match((await o.post(o.at('/telegram'), { token: `11111111:${'c'.repeat(35)}` })).html, /does not accept this bot token\. Copy it again/); await connect(x);
  const hook = g.hooks.get(TOKEN); assert.equal(hook.url, `${s.base}/tg/${o.shop().key}`); assert.ok(hook.secret_token.length > 20); assert.ok(!JSON.stringify(s.db.all('SELECT * FROM bots')).includes(TOKEN)); assert.ok(!JSON.stringify(s.db.all('SELECT * FROM bots')).includes(hook.secret_token));
  s.db.run("UPDATE shops SET suggestions='[\"How much is delivery?\"]' WHERE id=?", o.shopId); const [hi] = await g.write(5, '/start'); assert.match(hi.text, /Weyra Home/); assert.match(hi.text, /can be wrong/); assert.equal(hi.reply_markup.keyboard[0][0].text, 'How much is delivery?');
  const [a] = await g.write(5, 'How much is delivery?'); assert.match(a.text, /150 birr/); assert.equal(a.chat_id, '5'); assert.ok(g.calls.some((c) => c.method === 'sendChatAction'));
  const [p] = await g.write(5, 'Do you engrave names?'); assert.equal(p.text, STRINGS.en.passed); const [am] = await g.write(6, 'ስጦታ ትጠቀልላላችሁ?', { from: { id: 6, language_code: 'am' } }); assert.equal(am.text, STRINGS.am.passed);
  assert.equal(s.db.get('SELECT count(*) n FROM chats WHERE shop_id=? AND is_test=0', o.shopId).n, 2, 'one chat for each person'); assert.match((await o.get(o.at('/telegram'))).html, /@weyra_bot is answering/); assert.ok(o.shop().live_at);
  const id = s.db.get("SELECT id FROM questions WHERE body='Do you engrave names?'").id; g.sent.length = 0; await o.post(o.at(`/questions/${id}`), { reply: 'Yes, for 80 birr.' }); await s.app.bots.idle(); assert.equal(g.sent.length, 1); assert.equal(g.sent[0].chat_id, '5'); assert.match(g.sent[0].text, /Reply from the shop:\nYes, for 80 birr\./);
});
test('only Telegram can bring messages, and each one counts once', async (t) => {
  const x = await setup(t), { s, g, o } = x; await connect(x); const m = { update_id: 50, message: { message_id: 1, chat: { id: 5, type: 'private' }, from: { id: 5 }, text: 'How much is delivery?' } };
  assert.equal(await g.raw(m, { secret: '' }), 403); assert.equal(await g.raw(m, { secret: 'wrong' }), 403); assert.equal(await g.raw(m, { url: '/tg/unknown' }), 403); assert.equal(await g.raw(m), 200); assert.equal(await g.raw(m), 200); await s.app.bots.idle(); assert.equal(g.sent.length, 1, 'a repeat is not answered twice');
  assert.equal(await g.raw({ update_id: 51, message: { ...m.message, chat: { id: -9, type: 'group' } } }), 200); assert.equal(await g.raw({ update_id: 52 }), 200); assert.equal(await g.raw({ update_id: 53, message: { chat: { id: 7, type: 'private' }, photo: [] } }), 200); await s.app.bots.idle(); assert.equal(g.sent.length, 2); assert.equal(g.sent[1].text, STRINGS.en.placeholder, 'a picture gets a hint');
  assert.equal((await g.write(5, 'x'.repeat(501)))[0].text, STRINGS.en.long); for (let i = 0; i < 12; i++) await g.write(8, 'How much is delivery?'); assert.equal((await g.write(8, 'How much is delivery?'))[0].text, STRINGS.en.slow);
  s.db.run('UPDATE shops SET chat_on=0 WHERE id=?', o.shopId); assert.equal((await g.write(5, 'How much is delivery?'))[0].text, STRINGS.en.off);
});
test('the owner gets questions in Telegram and answers with a reply', async (t) => {
  const x = await setup(t), { s, g, o } = x; await connect(x); assert.match((await g.write(666, '/start owner_guessguess'))[0].text, /out of date/); const [ok] = await linkOwner(x); assert.match(ok.text, /You are connected to Weyra Home/); assert.match((await o.get(o.at('/telegram'))).html, /go to <b>P999<\/b>/); assert.match((await g.write(666, '/start owner_guessguess'))[0].text, /out of date/, 'the link works once');
  const r = await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' }); await s.app.bots.idle(); const note = g.sent.at(-1), noteId = g.n; assert.equal(note.chat_id, '999'); assert.match(note.text, /New question:\n\nDo you wrap gifts\?/); assert.equal(note.reply_markup.force_reply, true);
  // Someone else can't answer in the owner's place.
  await g.write(5, 'No we do not', { reply_to_message: { message_id: noteId } }); assert.equal(s.db.get('SELECT status FROM questions WHERE body=?', 'Do you wrap gifts?').status, 'open');
  const [sent] = await g.write(999, 'Yes, for 20 birr.\nJust ask.', { reply_to_message: { message_id: noteId } }); assert.match(sent.text, /^Sent\. Should I remember/); const data = sent.reply_markup.inline_keyboard[0][0].callback_data;
  assert.deepEqual((await s.widget(o.shop(), 'updates', { chat: r.data.chat, after: 0 })).data.messages.map((m) => m.body), ['Yes, for 20 birr.\nJust ask.']); assert.match((await g.write(999, 'again', { reply_to_message: { message_id: noteId } }))[0].text, /already answered/);
  const press = async (from, d) => { await g.raw({ update_id: g.u++, callback_query: { id: 'c', from: { id: from }, data: d, message: { message_id: 7, chat: { id: from, type: 'private' } } } }); await s.app.bots.idle(); }; const facts = () => s.db.all("SELECT topic, body FROM facts WHERE shop_id=? AND topic LIKE 'Do you%'", o.shopId).length;
  await press(5, data); assert.equal(facts(), 0, 'a stranger can’t write facts'); await press(999, 'no'); assert.equal(facts(), 0); await press(999, data); await press(999, data); assert.equal(facts(), 1, 'saved once'); assert.match(g.calls.filter((c) => c.method === 'editMessageText').at(-1).body.text, /saved as a fact/);
  const before = s.db.get('SELECT count(*) n FROM questions').n, [own] = await g.write(999, 'Do you sell old bicycles?'); assert.match(own.text, /Only you see this\. Your facts don't say this\. Add a fact, and the chat can answer it next time\./); assert.equal(s.db.get('SELECT count(*) n FROM questions').n, before, 'the owner’s own tries are not customer questions');
  await o.post(o.at('/telegram/forget')); await s.widget(o.shop(), 'ask', { question: 'Do you sell red rugs?' }); await s.app.bots.idle(); assert.ok(!g.sent.some((m) => /red rugs/.test(m.text)));
});
test('one bot belongs to one shop, and leaves when it is disconnected or the shop goes', async (t) => {
  const x = await setup(t), { s, g, o } = x, two = await s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); await connect(x); assert.match((await two.post(two.at('/telegram'), { token: TOKEN })).html, /already answers for another shop/);
  await o.post(o.at('/telegram'), { token: OTHER }); assert.ok(!g.hooks.has(TOKEN), 'the old bot stops'); assert.equal(s.db.get('SELECT username FROM bots').username, 'other_bot'); await o.post(o.at('/telegram/stop')); assert.equal(g.hooks.size, 0); assert.equal(s.db.get('SELECT count(*) n FROM bots').n, 0);
  await connect(x); await o.post(o.at('/delete'), { sure: 'Weyra Home' }); assert.equal(g.hooks.size, 0); await two.post(two.at('/telegram'), { token: TOKEN }); await two.post('/app/account/delete', { password: 'correct horse battery' }); assert.equal(g.hooks.size, 0);
});
test('a blocked bot, a busy Telegram and a new web address', async (t) => {
  const x = await setup(t), { s, g, o } = x; await connect(x); g.fail = (m) => m === 'sendMessage' && { status: 403, body: { ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' } }; await g.write(5, 'How much is delivery?'); g.fail = null; assert.match((await g.write(5, 'How much is delivery?'))[0].text, /150/);
  let busy = 1; g.fail = (m) => m === 'sendMessage' && busy-- > 0 && { status: 429, body: { ok: false, error_code: 429, description: 'Too Many Requests', parameters: { retry_after: 1 } } }; assert.match((await g.write(6, 'How much is delivery?'))[0].text, /150/, 'one busy moment is waited out'); g.fail = null;
  s.config.baseUrl = 'https://new.example'; await s.app.bots.check(); assert.equal(g.hooks.get(TOKEN).url, `https://new.example/tg/${o.shop().key}`); const n = g.calls.length; await s.app.bots.check(); assert.equal(g.calls.length, n);
});
test('the same bot can post to a channel without its token again', async (t) => {
  const x = await setup(t), { s, g, o } = x; await connect(x); const prev = s.world.telegram; s.world.telegram = (c) => (c.path.endsWith('getChat') ? { body: { ok: true, result: { id: -100123, type: 'channel', title: 'C' } } } : c.path.endsWith('getChatMember') ? { body: { ok: true, result: { status: 'administrator', can_post_messages: true } } } : prev(c));
  assert.match((await o.get(o.at('/channels'))).html, /already connected @weyra_bot/); await o.post(o.at('/channels/telegram'), { token: '', chat: '@myshop' }); assert.equal(s.db.get("SELECT bot_name FROM channels WHERE kind='telegram'").bot_name, 'weyra_bot');
});
test('the owner reads the bot in their own language, and customers in theirs', async (t) => {
  const x = await setup(t), { s, g, o } = x; await connect(x); await o.post('/language', { lang: 'om', back: '/app' }); const [ok] = await linkOwner(x); assert.ok(ok.text.startsWith(OM['You are connected to {1}.'].replace('{1}', 'Weyra Home')), ok.text);
  const [c] = await g.write(5, 'Do you wrap gifts?'); await s.app.bots.idle(); assert.equal(g.sent.find((m) => m.chat_id === '5').text, STRINGS.en.passed); assert.ok(c); const note = g.sent.find((m) => m.chat_id === '999' && /Do you wrap gifts/.test(m.text)); assert.ok(note.text.startsWith(OM['New question:']), note.text);
});
