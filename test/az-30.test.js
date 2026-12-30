// What a walk through every part of the app, and four months in the life of one shop, found on 30 December 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { costTest, startApp } from './helpers.js';
import { JSDOM } from 'jsdom';
import { bot, shop, two } from './shop.js';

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
test('whoever pays copies the bare number with one press: a customer of a shop, and a shop owner who pays for the plan', async (t) => {
  const copies = (h) => [...new JSDOM(h).window.document.querySelectorAll('button.copy')].map((b) => [b.textContent, b.getAttribute('aria-label'), b.ownerDocument.querySelector(b.dataset.copy).textContent]);
  const x = await shop(t), { s, o, db } = x; await two(x); await x.on('order'); assert.equal((await o.post(o.at('/pay'), { telebirr: '0911 22 33 44', telebirrName: 'Sara', bank0: 'Dashen Bank', number0: '5012 3456 789', name0: 'Sara', cash: 'yes', password: PW })).status, 303);
  await x.order({ total: 80050, lines: [{ kind: x.kind('Coffee').id, count: 1 }] }); const q = db.get('SELECT * FROM orders'); await o.post(o.at(`/requests/${q.id}`), { from: 'new', to: 'confirmed' });
  assert.deepEqual(copies((await s.browser().get(`/r/${db.get('SELECT token FROM orders').token}?lang=en`)).html), [['Copy the number', 'Copy the number: 0911 22 33 44', '0911 22 33 44'], ['Copy the number', 'Copy the number: 5012 3456 789', '5012 3456 789']], 'cash has no number'); assert.match((await s.browser().get(`/r/${db.get('SELECT token FROM orders').token}?lang=ar`)).html, /نسخ الرقم/);
  s.app.ai.name = 'fake'; costTest(s, 0.1); const boss = await s.owner('boss@example.com', { shop: null }); await boss.post('/admin/transfers', SET); assert.deepEqual(copies((await o.get('/app/billing/transfer?plan=starter&months=1')).html).map((c) => c[2]), ['0911 22 33 44']);
  // What the press puts on the clipboard has no spaces, because the app of a bank takes none.
  const { window } = new JSDOM((await o.get('/app/billing/transfer?plan=starter&months=1')).html, { url: 'https://app.example/', runScripts: 'outside-only' }), got = []; Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: async (v) => { got.push(v); } } });
  window.eval(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8')); const b = window.document.querySelector('button.copy'); b.click(); await new Promise((r) => { setTimeout(r, 20); }); assert.deepEqual(got, ['0911223344']); assert.equal(b.textContent, 'Copied'); window.close();
});
test('who sends a voice message to the bot reads that it only knows text, in their own language', async (t) => {
  const x = await bot(t), send = async (id, lang, what) => (await x.write(id, undefined, { lang, ...what })).at(-1).text;
  assert.match(await send(5, 'en', { voice: { file_id: 'v' } }), /^I can only read text\. .*voice messages.*Please type your question\.$/); assert.match(await send(6, 'am', { voice: { file_id: 'v' } }), /የድምፅ መልእክት/); assert.match(await send(7, 'om', { video_note: { file_id: 'p' } }), /Ergaa sagalee/); assert.match((await x.write(5, '/something')).at(-1).text, /Type your question/);
});
