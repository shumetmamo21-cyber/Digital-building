// What a walk through every part of the app, and four months in the life of one shop, found on 30 December 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import { costTest, startApp } from './helpers.js';

const PW = 'correct horse battery', DAY = 86400000;
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii', bank0: '', number0: '', name0: '', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '', password: PW };

test('before a plan that was paid by telebirr ends, the owner reads what the last month brought, and one link leads to paying again', async (t) => {
  const s = await startApp({ plans: ['starter', 'growth'] }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner(), id = o.account().id; s.app.ai.name = 'fake'; costTest(s, 0.1); await boss.post('/admin/transfers', SET);
  const quote = /name="quote" value="([^"]+)"/.exec((await o.get('/app/billing/transfer?plan=starter&months=1')).html)[1]; await o.post('/app/billing/transfer', { quote, ref: 'CIF8K2M9QX' }); const row = s.db.get('SELECT * FROM transfers'); assert.equal((await boss.post(`/admin/transfers/${row.id}`, { do: 'received', ref: 'CIF8K2M9QX' })).status, 303);
  const chat = Number(s.db.run("INSERT INTO chats(shop_id,token_hash,language,created_at,last_at) VALUES(?,'x','en',?,?)", o.shopId, s.clock.t, s.clock.t).lastInsertRowid), said = (at) => s.db.run("INSERT INTO messages(chat_id,role,body,status,fact_ids,created_at) VALUES(?,'bot','a','answered','[]',?)", chat, at);
  s.clock.t = o.account().hand_until - 7 * DAY + 1; said(s.clock.t - 40 * DAY); for (let i = 1; i < 4; i++) said(s.clock.t - i * DAY); s.app.hands.work();
  const mail = async (re) => (await s.mails()).filter((m) => m.to[0] === 'owner@example.com' && re.test(m.subject)).at(-1).text; let m = await mail(/plan ends on/);
  assert.match(m, /^In the last 30 days, the chat answered 3 questions of your customers\./, 'what came before is not counted'); const link = /\/app\/billing\/transfer\?plan=starter&months=1/.exec(m)[0]; assert.match((await o.get(link)).html, /name="quote"/);
  // Without a question it praises nothing, and when the plan has ended, the email says only what is so now.
  s.db.run('DELETE FROM messages'); s.db.run('UPDATE accounts SET hand_told=0 WHERE id=?', id); s.app.hands.work(); assert.match(await mail(/plan ends on/), /^After that, your chat/); said(s.clock.t - DAY);
  s.clock.t = o.account().hand_until + 1; s.app.hands.work(); assert.doesNotMatch(await mail(/plan has ended/), /In the last/);
});
test('nobody hears of a chat that they don’t have, and who runs the app gets no tips about it', async (t) => {
  const s = await startApp(); t.after(s.stop); s.config.supportEmail = 'help@me.example'; const boss = await s.owner('boss@example.com', { shop: 'Mine', website: '' }), none = await s.owner('none@example.com', { shop: null }), o = await s.owner(), to = async (re) => (await s.mails()).filter((m) => re.test(m.subject)).map((m) => m.to[0]); assert.ok(boss.shop() && none.account());
  s.clock.t += 3 * DAY; s.app.tips.work(); await s.mails(); s.clock.t = o.account().trial_ends_at - 2 * DAY; s.app.jobs.trialMail(); await s.mails(); s.clock.t = o.account().trial_ends_at + 1000; s.app.jobs.trialOverMail();
  assert.deepEqual(await to(/trial ends soon|trial has ended/), ['owner@example.com', 'owner@example.com']); assert.deepEqual([...new Set((await to(/waiting for your shop|ask your chat|may ask next/)))].sort(), ['none@example.com', 'owner@example.com']);
});
