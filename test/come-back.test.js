// B3: customers who come back. "Tell me when it is back" sends one message and nothing else, an email address is confirmed first, and the owner's list of
// customers is made from what is there, with a private note and one way to delete somebody completely.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bot, keys, shop, two } from './shop.js';
import { openOrders } from './page.js';
import { openDb } from '../src/db.js';
import { ORDER, ow } from '../src/order-words.js';
import { phoneKey } from '../src/customers.js';

const MIN = 60000, DAY = 24 * 60 * MIN, W = ow('en');
const gone = async (x, name = 'Coffee', on = 'no') => x.o.post(x.o.at(`/products/stock/${x.kind(name).id}`), { stock: on });
const waits = (x) => x.db.all('SELECT * FROM waits ORDER BY id');
// The jobs of a minute, and of a few minutes later.
const tick = async (x, ms = 3 * MIN) => { x.s.app.waits.work(); x.s.clock.t += ms; x.s.app.waits.work(); await x.s.app.bots.send(); await x.s.app.bots.idle(); return x.s.mails(); };
const to = (all, who) => all.filter((m) => m.to[0] === who);
const linkIn = (m, what) => new URL(m.text.match(new RegExp(`https?://\\S+/wait/${what}\\?\\S+`))[0]);
const ask = (x, email, v = {}, more) => x.s.widget(x.o.shop(), 'tell', { kind: x.kind(v.name || 'Coffee').id, email, lang: v.lang || 'en' }, more);

test('by email: nothing counts before the link, then one message when it is back, and the address is gone', async (t) => {
  const x = await shop(t), { s, db, o } = x; await two(x); await gone(x); const v = s.browser(), id = x.kind('Coffee').id, r = await ask(x, 'Hana@Example.org'); assert.equal(r.status, 200); assert.equal(r.data.said, W.tellCheck);
  const [m] = to(await s.mails(), 'hana@example.org'); assert.match(m.subject, /^Coffee: shall we tell you/); assert.match(m.text, /at Weyra Home[\s\S]*Coffee/); assert.ok(m.headers['List-Unsubscribe'].includes('/wait/off?')); assert.equal(m.reply_to, undefined);
  // Back in stock without a yes: nobody hears of it, and the owner counts nobody.
  assert.equal(s.app.waits.count(o.shopId, id), 0); await gone(x, 'Coffee', 'yes'); assert.equal(to(await tick(x), 'hana@example.org').length, 1); await gone(x);
  const yes = linkIn(m, 'yes'), at = yes.pathname + yes.search; const p = await v.get(at); assert.match(p.html, /Yes, tell me once/); assert.match(p.headers.get('x-robots-tag'), /noindex/); assert.equal(waits(x)[0].yes_at, null, 'a mail program that opens the link confirms nothing'); await v.raw(at, {}); assert.ok(waits(x)[0].yes_at); assert.match((await v.get(at)).html, /Done\. You get one email/);
  const list = (await o.get(o.at('/products'))).html; assert.match(list, /One customer waits for it/); assert.doesNotMatch(list + (await o.get(o.at('/customers'))).html, /hana@example\.org/i, 'the shop never sees the address'); assert.match((await o.get(o.at('/products?only=waited'))).html, /1 found/);
  const back = await gone(x, 'Coffee', 'yes'); assert.match((await o.get(back.headers.get('location'))).html, /whoever waits for it gets one message/); s.app.waits.work(); assert.equal(to(await s.mails(), 'hana@example.org').length, 1, 'not in the same minute'); const all = to(await tick(x), 'hana@example.org'); assert.equal(all.length, 2);
  assert.match(all[1].subject, /^Coffee is there again at Weyra Home$/); assert.match(all[1].text, /Price now: 800\.50 birr \/ kg/); assert.ok(all[1].text.includes(`/c/${o.shop().key}`)); assert.ok(all[1].headers['List-Unsubscribe']); assert.equal(waits(x).length, 0); await tick(x); assert.equal(to(await tick(x), 'hana@example.org').length, 2, 'only once');
  assert.ok(!JSON.stringify(db.all('SELECT * FROM outbox')).includes('hana@example.org'), 'the list of sent emails forgets the address too'); await gone(x); await gone(x, 'Coffee', 'yes'); assert.equal(to(await tick(x), 'hana@example.org').length, 2);
});

test('everything is sold out: "Order" in Telegram says so, and offers the one message', async (t) => {
  const x = await bot(t), { db } = x; await two(x); await x.on('order'); db.run('UPDATE kinds SET stock=0'); const [no, list] = await x.write(41, '/order'), W = ow('en'); assert.equal(no.text, W.shut); assert.equal(list.text, W.tellPick); assert.equal(keys(list).length, 3); await x.press(41, keys(list)[0]); assert.equal(db.get("SELECT count(*) n FROM waits WHERE chat='41'").n, 1);
});

test('back for a moment only, or by mistake: nobody is told', async (t) => {
  const x = await bot(t); await two(x); await gone(x); await x.press(71, `c:wait:${x.kind('Coffee').id}`); await gone(x, 'Coffee', 'yes'); x.s.app.waits.work(); x.s.clock.t += MIN; x.s.app.waits.work(); await gone(x); const n = x.g.sent.length; x.s.clock.t += 5 * MIN; await tick(x); assert.equal(x.g.sent.length, n); assert.equal(waits(x).length, 1); assert.equal(waits(x)[0].back_at, null);
  await gone(x, 'Coffee', 'yes'); await tick(x); assert.equal(x.g.sent.length, n + 1);
});

test('in Telegram: from the list, from an answer and from the link, with a way to stop, and only once', async (t) => {
  const x = await bot(t), { g, db, o } = x; await two(x); await x.on('order'); await gone(x); const id = x.kind('Coffee').id; const [l] = await x.write(71, W.order); assert.ok(keys(l).includes('c:gone:0')); let [m] = await x.press(71, 'c:gone:0'); assert.equal(m.text, W.tellPick); assert.deepEqual(keys(m), [`c:wait:${id}`]);
  [m] = await x.press(71, `c:wait:${id}`); assert.equal(m.text, W.tellOn.replace('{1}', 'Coffee')); await x.press(71, `c:wait:${id}`); assert.equal(waits(x).length, 1, 'twice is once'); const stop = keys(m)[0]; await x.press(72, stop); assert.equal(waits(x).length, 1, 'nobody stops it for somebody else'); await x.press(71, stop); assert.equal(waits(x).length, 0); assert.equal(g.edits.at(-1).text, W.tellOff);
  // The chat says that it is sold out, and offers it.
  const a = (await x.write(73, 'How much is the Coffee?')).at(-1); assert.match(a.text, /sold out/i); assert.deepEqual(keys(a), [`c:wait:${id}`]); assert.ok(!(await x.write(73, 'How much is delivery?')).at(-1).reply_markup, 'not beside other answers'); await x.press(73, `c:wait:${id}`);
  // The link of the page, in the customer's own language.
  [m] = await x.write(74, `/start back_${id}`, { lang: 'am' }); assert.ok(m.text.startsWith(ORDER.am.tellOn.split('{1}')[0])); [m] = await x.write(74, '/start back_999999'); assert.match(m.text, /./); assert.equal(waits(x).length, 2); [m] = await x.write(75, `/start back_${x.kind('Clay pot, small').id}`); assert.equal(m.text, W.tellThere);
  await gone(x, 'Coffee', 'yes'); const n = g.sent.length; await tick(x); const told = g.sent.slice(n); assert.deepEqual(told.map((q) => q.chat_id).sort(), ['73', '74']); assert.match(told.find((q) => q.chat_id === '73').text, /^Coffee is there again at Weyra Home\.[\s\S]*800\.50 birr/); assert.equal(told.find((q) => q.chat_id === '73').reply_markup.keyboard[0][0].text, W.order); assert.ok(told.find((q) => q.chat_id === '74').text.includes('800.50 ብር')); assert.equal(waits(x).length, 0); await tick(x); assert.equal(g.sent.length, n + 2);
  // Everything is sold out: there is nothing to order, and that is what the bot offers.
  for (const k of ['Coffee', 'Clay pot, small', 'Clay pot, large']) await gone(x, k); [m] = await x.write(76, '/start'); assert.equal(m.reply_markup.keyboard[0][0].text, W.tellMe); [m] = await x.write(76, W.tellMe); assert.equal(keys(m).length, 3); [, m] = await x.write(76, W.order); assert.equal(keys(m).length, 3);
  // Somebody who blocked the bot gets nothing, and the owner gets no email about it. The bot goes: so does who waited there.
  await x.press(76, `c:wait:${id}`); await gone(x, 'Coffee', 'yes'); g.fail = true; const mails = (await x.s.mails()).length; await tick(x); g.fail = false; assert.equal((await x.s.mails()).length, mails); assert.equal(db.get('SELECT count(*) n FROM bot_out').n, 0); await gone(x); await x.press(76, `c:wait:${id}`); await o.post(o.at('/telegram/stop')); assert.equal(waits(x).length, 0);
});

test('the owner’s own try waits for nothing, and a list has an end', async (t) => {
  const x = await bot(t), { o } = x; await two(x); await gone(x); const code = (await o.get(o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`); const [m] = await x.press(999, `c:wait:${x.kind('Coffee').id}`); assert.match(m.text, /only a try/); assert.equal(waits(x).length, 0);
  for (let i = 0; i < 11; i++) { await x.add({ name: `Thing ${i}`, kprice: '5' }); await gone(x, `Thing ${i}`); } let last; for (let i = 0; i < 11; i++) [last] = await x.press(71, `c:wait:${x.kind(`Thing ${i}`).id}`); assert.equal(last.text, W.tellMany); assert.equal(waits(x).length, 10);
});

test('nobody can annoy somebody else: limits for an address, a person and a shop, and the same words whatever became of it', async (t) => {
  const x = await shop(t), { s, db } = x; await two(x); for (let i = 0; i < 6; i++) { await x.add({ name: `Thing ${i}`, kprice: '5' }); await gone(x, `Thing ${i}`); } await gone(x);
  for (let i = 0; i < 6; i++) { const r = await ask(x, 'victim@example.org', { name: `Thing ${i}` }); assert.equal(r.status, 200); assert.equal(r.data.said, W.tellCheck); } assert.equal(to(await s.mails(), 'victim@example.org').length, 3, 'three links at most'); assert.equal(waits(x).length, 3);
  for (let i = 0; i < 4; i++) await ask(x, 'victim@example.org', { name: 'Thing 0' }); assert.equal(to(await s.mails(), 'victim@example.org').length, 3);
  // "It was not me": one press, and nobody can put this address on a list again.
  const off = linkIn(to(await s.mails(), 'victim@example.org')[0], 'off'), at = off.pathname + off.search, v = s.browser(); assert.match((await v.get(at)).html, /Stop all emails about things that are back/); assert.equal(waits(x).length, 3, 'opening it stops nothing'); await v.raw(at, {}); assert.equal(waits(x).length, 0); assert.ok(!JSON.stringify(db.all('SELECT * FROM outbox') .concat(db.all('SELECT * FROM waits_off'))).includes('victim@example.org'));
  s.clock.t += 3 * DAY; const again = await ask(x, 'victim@example.org'); assert.equal(again.data.said, W.tellCheck, 'whoever tries learns nothing'); assert.equal(to(await s.mails(), 'victim@example.org').length, 3); assert.match((await v.get(at)).html, /No such email comes to you any more[\s\S]*Allow them again/); await v.raw(at, { do: 'allow' }); await ask(x, 'victim@example.org'); assert.equal(to(await s.mails(), 'victim@example.org').length, 4);
  // One person, from one address of the network.
  let last; for (let i = 0; i < 13; i++) last = await ask(x, `p${i}@example.org`); assert.equal(last.status, 429);
});

test('the number of links that one shop can send in a day has an end, smaller in the trial', async (t) => {
  const x = await shop(t, { app: { env: { TRUST_PROXY_HOPS: '1' } } }), { s } = x; await two(x); await gone(x); const codes = []; for (let i = 0; i < 12; i++) codes.push((await ask(x, `q${i}@example.org`, {}, { ip: `10.0.0.${i}` })).status); assert.deepEqual(codes.slice(0, 10), Array(10).fill(200)); assert.equal(codes.at(-1), 429); assert.equal((await s.mails()).filter((m) => /^q\d+@/.test(m.to[0])).length, 10);
  // In the trial, the name of a shop can carry no link to strangers.
  x.db.run("UPDATE shops SET name='Win at evil.example now' WHERE id=?", x.o.shopId); s.clock.t += DAY + 1; await ask(x, 'z@example.org', {}, { ip: '10.0.1.1' }); const m = to(await s.mails(), 'z@example.org')[0]; assert.ok(m); assert.doesNotMatch(m.subject + m.text, /evil\.example/);
});

test('links that are old, forged or for somebody else, and the button of a mail program', async (t) => {
  const x = await shop(t), { s, db } = x; await two(x); await gone(x); await ask(x, 'a@example.org'); await ask(x, 'b@example.org'); const all = await s.mails(), A = linkIn(to(all, 'a@example.org')[0], 'yes'), B = linkIn(to(all, 'b@example.org')[0], 'yes'), v = s.browser();
  for (const q of [`id=${A.searchParams.get('id')}&k=${B.searchParams.get('k')}`, `id=${A.searchParams.get('id')}`, `id=x&k=${A.searchParams.get('k')}`, '']) { assert.equal((await v.get(`/wait/yes?${q}`)).status, 404, q); await v.raw(`/wait/yes?${q}`, {}); } assert.ok(waits(x).every((w) => !w.yes_at)); for (const q of ['m=abc&k=def', '', `m=${linkIn(to(all, 'a@example.org')[0], 'off').searchParams.get('m')}&k=x`]) { assert.equal((await v.get(`/wait/off?${q}`)).status, 404); await v.raw(`/wait/off?${q}`, {}); } assert.equal(waits(x).length, 2); assert.equal(db.get('SELECT count(*) n FROM waits_off').n, 0);
  // A mail program sends this without a page of ours, and without saying where it comes from. Another website can't do it for a signed-in owner.
  const off = linkIn(to(all, 'a@example.org')[0], 'off'); const r = await fetch(off, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' }); assert.equal(r.status, 200); assert.deepEqual(waits(x).map((w) => w.email), ['b@example.org']);
  assert.equal((await fetch(new URL(`/wait/yes${B.search}`, s.base), { method: 'POST' })).status, 403, 'a yes needs our own page'); s.clock.t += 2 * DAY + 1; assert.equal((await v.get(B.pathname + B.search)).status, 404); await v.raw(B.pathname + B.search, {}); await tick(x); assert.equal(waits(x).length, 0, 'the address of somebody who never said yes goes after two days');
});

test('after 90 days an address goes without an answer, and with the product, the shop or the account', async (t) => {
  const x = await bot(t), { s, db, o } = x; await two(x); await gone(x); const id = x.kind('Coffee').id; await x.press(71, `c:wait:${id}`);
  // A product that is deleted by mistake comes back with those who wait for it.
  const r = await o.post(o.at(`/products/${x.kind('Coffee').product_id}/delete`)); assert.equal(waits(x).length, 0); await o.post('/app/undo', { key: /undo=([\w-]+)/.exec(r.headers.get('location'))[1] }); assert.equal(waits(x).length, 1);
  await ask(x, 'c@example.org'); const data = JSON.parse((await o.get('/app/account/data')).html); assert.deepEqual(data.shops[0].waiting_for_products.map((w) => [w.product, w.way]), [['Coffee', 'telegram']]); assert.ok(!JSON.stringify(data).includes('c@example.org'));
  // "Never again" in the time between the delete and its "Undo" stays said.
  const was = db.get("SELECT mark m FROM waits WHERE email='c@example.org'").m, r2 = await o.post(o.at(`/products/${x.kind('Coffee').product_id}/delete`)); x.s.app.waits.off(was); await o.post('/app/undo', { key: /undo=([\w-]+)/.exec(r2.headers.get('location'))[1] }); x.s.app.waits.work(); assert.deepEqual(waits(x).map((w) => w.email), ['']); x.s.app.waits.allow(was); await ask(x, 'c@example.org');
  s.clock.t += 89 * DAY; await tick(x); assert.deepEqual(waits(x).map((w) => w.chat), ['71']); s.clock.t += 2 * DAY; await tick(x); assert.equal(waits(x).length, 0);
});
test('with the shop or the account goes everybody who waits there', async (t) => {
  for (const way of ['shop', 'account']) { const x = await bot(t), { s, db, o } = x; await two(x); await gone(x); await x.press(71, `c:wait:${x.kind('Coffee').id}`); s.world.email = () => ({ status: 503, body: {} }); await ask(x, 'c@example.org'); await s.app.mailer.flush(); assert.equal(waits(x).length, 2); await (way === 'shop' ? o.post(o.at('/delete'), { sure: 'Weyra Home' }) : o.post('/app/account/delete', { password: 'correct horse battery' })); assert.equal(waits(x).length, 0, way); assert.ok(!JSON.stringify(db.all('SELECT * FROM outbox')).includes('c@example.org'), way); }
});

test('a paused or closed shop takes nobody, and tells nobody until it works again', async (t) => {
  const x = await bot(t), { s, db, o } = x; await two(x); await gone(x); const id = x.kind('Coffee').id, v = s.browser(), at = `/c/${o.shop().key}/back/${id}`; await x.press(71, `c:wait:${id}`);
  const on = (v2) => db.run('UPDATE accounts SET paused_at=?, paused_reason=? WHERE id=?', v2 ? null : 1, v2 ? null : 'x', o.account().id); on(false); await gone(x); db.run('UPDATE kinds SET stock=1 WHERE id=?', id); const n = x.g.sent.length; await tick(x); assert.equal(x.g.sent.length, n); assert.equal(waits(x).length, 1); db.run('UPDATE kinds SET stock=0 WHERE id=?', id); assert.doesNotMatch((await v.get(at)).html, /name="email"/); assert.notEqual((await ask(x, 'a@example.org')).status, 200); on(true);
  db.run('UPDATE shops SET chat_on=0 WHERE id=?', o.shopId); assert.doesNotMatch((await v.get(at)).html, /name="email"/); await x.press(72, `c:wait:${id}`); assert.equal(waits(x).length, 1); db.run('UPDATE shops SET chat_on=1 WHERE id=?', o.shopId); db.run('UPDATE kinds SET stock=1 WHERE id=?', id); await tick(x); assert.equal(x.g.sent.length, n + 1);
});

test('on the shop page and in the chat box, without scripts too, in every language', async (t) => {
  const x = await bot(t), { s, o } = x; await two(x); await gone(x); await o.post(o.at('/page'), { shown: 'products' }); await o.post(o.at('/page/turn'), { on: 'yes' }); const v = s.browser(), key = o.shop().key, id = x.kind('Coffee').id, p = (await v.get(`/c/${key}`)).html; assert.ok(p.includes(`/c/${key}/back/${id}?lang=en`)); assert.ok(!p.includes(`/back/${x.kind('Clay pot, small').id}`)); assert.doesNotMatch((await o.get(o.at('/page/preview'))).html, /\/back\//);
  for (const l of Object.keys(ORDER)) { const h = (await v.get(`/c/${key}/back/${id}?lang=${l}`)).html; assert.ok(h.replaceAll('&#39;', "'").includes(ORDER[l].tellGo), l); assert.ok(h.includes(`https://t.me/weyra_bot?start=back_${id}`)); assert.match(h, new RegExp(`<html lang="${l}"`)); assert.doesNotMatch(h, /undefined|\{1\}|\[object/); }
  let r = await v.raw(`/c/${key}/back/${id}?lang=en`, { email: 'nonsense' }); assert.equal(r.status, 422); assert.match(r.html, /check that email address/); assert.match(r.html, /value="nonsense"/); r = await v.raw(`/c/${key}/back/${id}?lang=de`, { email: 'd@example.org' }); assert.ok(r.html.includes('Öffnen Sie jetzt Ihre E-Mails')); const m = to(await s.mails(), 'd@example.org')[0]; assert.match(m.subject, /^Coffee: Sollen wir/); const h = (await v.get(linkIn(m, 'yes').pathname + linkIn(m, 'yes').search)).html; assert.match(h, /Ja, einmal Bescheid sagen/);
  assert.equal((await v.get(`/c/${key}/back/999`)).status, 404); assert.equal((await v.get(`/c/nope/back/${id}`)).status, 404); const other = await s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); assert.equal((await v.get(`/c/${other.shop().key}/back/${id}`)).status, 404, 'a thing of another shop is not there');
  const c = await s.widget(o.shop(), `tell?kind=${id}&lang=en`); assert.deepEqual(c.data, { name: 'Coffee', there: false, tg: `https://t.me/weyra_bot?start=back_${id}`, mail: true }); assert.equal((await s.widget(other.shop(), `tell?kind=${id}`, null, { origin: 'https://two.example' })).status, 404);
  const a = await s.widget(o.shop(), 'ask', { question: 'How much is the Coffee?' }); assert.deepEqual(a.data.tell, [{ id, say: W.tellMe }]); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.tell, undefined); await x.on('order'); const menu = (await s.widget(o.shop(), 'menu?lang=en')).data; assert.equal(menu.tell, true); assert.equal(menu.text.tellAsk, undefined); assert.ok(menu.text.tellCheck);
  // Signed in, the owner can look at it, and a form without the code of the page is refused.
  assert.equal((await o.get(`/c/${key}/back/${id}`)).status, 200); assert.equal((await o.raw(`/c/${key}/back/${id}`, { email: 'x@example.org' })).status, 403);
});

test('without an email service and without a bot, nothing is offered', async (t) => {
  const x = await shop(t), { s, o } = x; await two(x); await gone(x); await x.on('order'); const id = x.kind('Coffee').id, v = s.browser(); assert.equal((await s.widget(o.shop(), 'menu?lang=en')).data.tell, true); s.config.email.provider = 'none'; assert.equal((await s.widget(o.shop(), 'menu?lang=en')).data.tell, false); assert.equal((await s.widget(o.shop(), `tell?kind=${id}`)).status, 404); assert.notEqual((await ask(x, 'a@example.org')).status, 200); assert.doesNotMatch((await v.get(`/c/${o.shop().key}/back/${id}`)).html, /name="email"/); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is the Coffee?' })).data.tell, undefined); s.config.email.provider = 'resend';
});

// ---- The list of customers
const order = async (x, v = {}) => { const r = await x.order({ lines: [{ kind: x.kind('Clay pot, small').id, count: 2 }], total: 90000, ...v }); assert.equal(r.status, 200, JSON.stringify(r.data)); return { chat: r.data.chat, ...x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1') }; };
const people = (x) => x.s.app.customers.all(x.o.shop());

test('one phone number is one number, however it is written', () => {
  const Z = 'Africa/Addis_Ababa', same = ['0911 23 45 67', '+251 911 234567', '251911234567', '00251911234567', '+2510911234567', '911234567']; for (const p of same) assert.equal(phoneKey(p, Z), 'p:251911234567', p); assert.notEqual(phoneKey('0911234568', Z), phoneKey('0911234567', Z)); assert.notEqual(phoneKey('+49 911 234567', Z), phoneKey('0911 234567', Z)); assert.notEqual(phoneKey('0911234567', 'Europe/Berlin'), phoneKey('+251911234567', 'Europe/Berlin'), 'without a country it is not certain'); assert.equal(phoneKey('12', Z), '');
});

test('customers stand together only when the phone or the email is the same, with what is unpaid', async (t) => {
  const x = await shop(t), { o, s, db } = x; await two(x); await x.on('order', 'visit'); const a = await order(x, { name: 'Sara', phone: '0911 23 45 67' }); await order(x, { name: 'Sara T.', phone: '+251 911 234567' }); await order(x, { name: 'Sara', phone: '0922 00 00 00' }); await x.order({ kind: 'visit', name: 'Sara', phone: '0933 00 00 00', day: '2026-12-29', time: '15:00', lines: [], email: 'sara@example.org' });
  const c = await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' }); await s.widget(o.shop(), 'contact', { chat: c.data.chat, email: 'Sara@example.org' }); await s.widget(o.shop(), 'contact', { chat: (await s.widget(o.shop(), 'ask', { question: 'Do you repair clocks?' })).data.chat, email: 'only@example.org' });
  let all = people(x); assert.equal(all.length, 4); const one = all.find((g) => g.phones.includes('0911 23 45 67') || g.phones.includes('+251 911 234567')); assert.equal(one.orders.length, 2); assert.deepEqual(one.names.sort(), ['Sara', 'Sara T.']); const visit = all.find((g) => g.bookings === 1); assert.equal(visit.chats.length, 2, 'the address in the chat is the one of the booking'); assert.ok(all.some((g) => g.emails[0] === 'only@example.org' && !g.orders.length));
  // Unpaid is what the shop confirmed and nobody marked as paid.
  assert.equal(one.unpaid, 0); await o.post(o.at(`/requests/${a.id}`), { from: 'new', to: 'confirmed' }); all = people(x); assert.deepEqual(all.find((g) => g.refs.includes(`r${a.id}`)).owed, [['ETB', 90000]]); const h = (await o.get(o.at('/customers'))).html; assert.match(h, /Still unpaid: 900 birr/); assert.match(h, /2 requests/); assert.match(h, /1 booking/); const only = (await o.get(o.at('/customers?only=unpaid'))).html; assert.match(only, /1 found/); await o.post(o.at(`/requests/${a.id}/pay`), { act: 'paid' }); assert.doesNotMatch((await o.get(o.at('/customers'))).html, /Still unpaid/);
  // Search: a name, a part of the number, an address, and the number of a request.
  for (const [q, n] of [['sara t.', 1], ['234567', 1], ['0922', 1], ['only@', 1], [String(a.number), 1], ['sara', 3], ['zebra', 0]]) assert.match((await o.get(o.at(`/customers?q=${encodeURIComponent(q)}`))).html, new RegExp(`${n} found`), q);
  db.run("UPDATE orders SET name='<img src=x onerror=1>' WHERE id=?", a.id); assert.doesNotMatch((await o.get(o.at('/customers'))).html + (await o.get(o.at(`/customers/r${a.id}`))).html, /<img src=x/);
});

test('a private note stays with the customer, and is read by nobody else', async (t) => {
  const x = await shop(t), { o, s, db } = x; await two(x); await x.on('order'); const a = await order(x), at = o.at(`/customers/r${a.id}`); await o.post(`${at}/note`, { note: 'Likes the blue one.\nPays late.' }); assert.match((await o.get(at)).html, /Pays late/); assert.match((await o.get(o.at('/customers?q=pays+late'))).html, /1 found/); assert.match((await o.get(o.at('/customers?only=note'))).html, /1 found/);
  const b = await order(x, { phone: '+251911234567', name: 'Sara' }); assert.match((await o.get(o.at(`/customers/r${b.id}`))).html, /Pays late/, 'the next request of the same number'); assert.match((await o.post(`${at}/note`, { note: 'card 4242 4242 4242 4242' })).html, /number of a bank card/); assert.match((await o.get(at)).html, /Pays late/);
  // The customer, the chat and another shop see nothing of it.
  const c = await s.widget(o.shop(), 'requests', { chat: a.chat, lang: 'en' }); assert.doesNotMatch(JSON.stringify(c.data), /Pays late/); const slip = (await s.browser().get(new URL(s.app.getpaid.link(a)).pathname)).html; assert.doesNotMatch(slip, /Pays late/); const r = await s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); for (const p of [`/customers/r${a.id}`, `/customers/r${a.id}/delete`]) { assert.equal((await r.get(o.at(p))).status, 404); assert.equal((await r.get(r.at(p))).status, 404); } for (const p of ['note', 'delete']) { await r.post(o.at(`/customers/r${a.id}/${p}`), { note: 'x' }); await r.post(r.at(`/customers/r${a.id}/${p}`), { note: 'x' }); } assert.match((await o.get(at)).html, /Pays late/); assert.equal((await s.browser().get(at)).status, 303); assert.equal((await o.raw(`${at}/delete`, {})).status, 403);
  assert.deepEqual(JSON.parse((await o.get('/app/account/data')).html).shops[0].notes_about_customers.map((n) => n.note), ['Likes the blue one.\nPays late.']);
  // When the details of the last request go after their time, the note goes too.
  s.clock.t += 40 * DAY; s.app.jobs.cleanUp(); assert.equal(db.get('SELECT count(*) n FROM customer_notes').n, 1); s.clock.t += 51 * DAY; s.app.jobs.cleanUp(); assert.equal(people(x).length, 0); assert.equal(db.get('SELECT count(*) n FROM customer_notes').n, 0);
});

test('a customer is deleted completely, and the sums stay without a name', async (t) => {
  const x = await bot(t), { s, o, db, g } = x; await two(x); await x.on('order', 'visit'); await gone(x); const P = 'Blen Zzmarker', TEL = '0944 55 66 77';
  // Everything that one person can leave behind: an order on the website, one in Telegram, a booking with an address, questions, a reply on its way, and a wait.
  const web = await order(x, { name: P, phone: TEL, place: 'Zzplace 7', note: 'Zznote' }); await s.widget(o.shop(), 'ask', { chat: web.chat, question: 'Zzquestion about a thing?' }); await s.widget(o.shop(), 'contact', { chat: web.chat, email: 'zz@example.org' });
  await x.write(71, W.order); await x.press(71, `c:add:${x.kind('Clay pot, small').id}`); await x.press(71, 'c:go'); await x.write(71, P); await x.write(71, '+251944556677'); await x.write(71, 'Zzplace 7'); await x.press(71, 'c:send'); await x.write(71, 'Zzsecond question, do you have it?'); await x.press(71, `c:wait:${x.kind('Coffee').id}`);
  await x.order({ kind: 'visit', name: P, phone: TEL, day: '2026-12-29', time: '15:00', lines: [], email: 'zz@example.org' }); await ask(x, 'zz@example.org'); const other = await order(x, { name: 'Keep Me', phone: '0955000000' }); const [me] = people(x).filter((k) => k.names.includes(P)); assert.equal(me.orders.length, 3); await o.post(o.at(`/customers/${me.id}/note`), { note: 'Zzprivate' });
  s.world.email = () => ({ status: 503, body: {} }); s.app.orders.mail(); await s.app.mailer.flush(); s.world.email = null; await o.post(o.at(`/requests/${web.id}`), { from: 'new', to: 'confirmed' }); const sums = () => db.get('SELECT sum(total) n, count(*) c FROM orders').n, was = sums(), total = db.get('SELECT total FROM orders WHERE id=?', web.id).total;
  const q = (await o.get(o.at(`/customers/${me.id}/delete`))).html; assert.match(q, /Delete Blen Zzmarker for good\?/); assert.match(q, /3 requests are still open/); assert.equal(people(x).length, 2, 'looking deletes nothing'); const r = await o.post(o.at(`/customers/${me.id}/delete`)); assert.match((await o.get(r.headers.get('location'))).html, /That customer is deleted/);
  const tables = db.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite%'").map((n) => n.name), left = tables.filter((n) => n !== 'bot_seen').flatMap((n) => db.all(`SELECT * FROM ${n}`).map((row) => `${n} ${JSON.stringify(row)}`)).filter((row) => /zz(marker|place|note|question|second|private|@)|944.?55.?66.?77|"71"/i.test(row)); assert.deepEqual(left, [], 'nowhere in the database');
  assert.ok(!JSON.stringify(db.all('SELECT body FROM bot_seen')).match(/zz(marker|place|note|question|second|@)/i)); assert.equal(sums(), was); assert.equal(db.get('SELECT total FROM orders WHERE id=?', web.id).total, total); assert.deepEqual(people(x).map((k) => k.names), [['Keep Me']]); assert.equal(s.app.orders.get(o.shopId, other.id).name, 'Keep Me'); assert.match((await o.get(o.at('/report'))).html, /\d/);
  assert.equal((await o.get(o.at(`/customers/${me.id}`))).status, 404); assert.equal((await o.post(o.at(`/customers/${me.id}/delete`))).status, 404); const n = g.sent.length; await gone(x, 'Coffee', 'yes'); await tick(x); assert.equal(g.sent.length, n, 'and nothing more is sent to them');
});

test('"Undo" of a smaller delete brings nobody back who was deleted for good, and one person’s chat is not another’s', async (t) => {
  const x = await shop(t), { o, db, s } = x; await two(x); await x.on('order'); const a = await order(x, { name: 'First', phone: '0911000001' }); await order(x, { name: 'First', phone: '0911000001' }); const r = await o.post(o.at(`/requests/${a.id}/forget`)), key = /undo=([\w-]+)/.exec(r.headers.get('location'))[1]; const [me] = people(x); await o.post(o.at(`/customers/${me.id}/delete`)); await o.post('/app/undo', { key }); assert.equal(people(x).length, 0); assert.equal(db.get("SELECT count(*) n FROM orders WHERE name!=''").n, 0);
  // Two people used the same phone. The one who stays keeps their details, only the chat goes.
  const b = await order(x, { name: 'Mother', phone: '0911000002' }); await order(x, { name: 'Daughter', phone: '0911000003', chat: b.chat }); const m = people(x).find((g) => g.names[0] === 'Mother'); await o.post(o.at(`/customers/${m.id}/delete`)); assert.deepEqual(people(x).map((g) => g.names[0]), ['Daughter']); assert.equal((await s.widget(o.shop(), 'history', { chat: b.chat })).status, 404);
});

test('the three pages in every language of the owner, with no data and with much of it', async (t) => {
  const x = await shop(t), { o, s, db } = x; await two(x); assert.match((await o.get(o.at('/customers'))).html, /No customers yet/); await x.on('order'); const a = await order(x); for (let i = 0; i < 70; i++) db.run("INSERT INTO orders(shop_id,number,idem,kind,status,name,phone,total,currency,created_at,changed_at) VALUES(?,?,?,'order','confirmed',?,?,?,?,?,?)", o.shopId, 500 + i, `written-${i}`, `Person ${i} ${'long '.repeat(12)}`, `09120000${10 + i}`, 1000, 'ETB', s.clock.t - 1000 * i, s.clock.t);
  assert.match((await o.get(o.at('/customers?page=1'))).html, /Older/); assert.doesNotMatch((await o.get(o.at('/customers?page=2'))).html, />Older</); for (const l of ['am', 'om', 'en']) { await o.post('/language', { lang: l, back: '/app' }); for (const p of ['/customers', `/customers/r${a.id}`, `/customers/r${a.id}/delete`, '/products', '/telegram']) { const h = await o.get(o.at(p)); assert.equal(h.status, 200); assert.ok(!/undefined|\{\d\}|\[object/.test(h.html.replace(/data-words="[^"]*"/, '')), `${l} ${p}`); } }
});

test('an older database opens, and the version before still works on the new one', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-29-')), file = path.join(dir, 'app.db'); let db = openDb(file, 28);
  db.run("INSERT INTO accounts(email,pass_hash,trial_ends_at,external_id,created_at) VALUES('a@example.com','x',1,'e',1)"); db.run("INSERT INTO shops(account_id,key,name,created_at) VALUES(1,'k','Old',1)"); db.run("INSERT INTO bots(shop_id,bot_id,username,token_enc,secret_hash,hook_url,link_code,owner_chat,created_at) VALUES(1,'1','old_bot','x','x','x','x','999',1)"); db.run("INSERT INTO bot_helpers(shop_id,chat,name,since) VALUES(1,'501','H',1)"); db.close();
  // Whoever was linked before could only answer. That stays so until the owner says more.
  db = openDb(file); assert.equal(db.get('SELECT may_chat m FROM bots').m, null); assert.equal(db.get('SELECT may m FROM bot_helpers').m, 0); assert.equal(db.get('SELECT count(*) n FROM waits').n, 0);
  // What the version before writes: it knows nothing of the new columns, and a new owner it links is not the one who was allowed.
  db.run("UPDATE bots SET may_chat='999'"); db.run("UPDATE bots SET owner_chat='777'"); assert.notEqual(db.get('SELECT may_chat m FROM bots').m, '777'); db.run("INSERT INTO bot_helpers(shop_id,chat,name,since) VALUES(1,'502','J',1)"); db.run("INSERT INTO products(shop_id,name,created_at,updated_at) VALUES(1,'P',1,1)"); db.run('INSERT INTO kinds(product_id,name) VALUES(1,\'\')'); db.run("INSERT INTO waits(shop_id,kind_id,chat,made_at) VALUES(1,1,'5',1)"); db.run('DELETE FROM products'); assert.equal(db.get('SELECT count(*) n FROM waits').n, 0); db.run('DELETE FROM accounts'); assert.equal(db.get('SELECT count(*) n FROM bot_helpers').n, 0); db.close(); fs.rmSync(dir, { recursive: true });
});

test('in the chat box: from the list and from an answer, with Telegram or an address, and the way back', async (t) => {
  const x = await bot(t), { s, o, db } = x; await two(x); await x.on('order'); await gone(x); const id = x.kind('Coffee').id, W = ow('en');
  const p = await openOrders(s, o.shop()); t.after(() => p.window.close()); await p.until(() => p.$('.acts button'), 'the buttons'); p.press(W.order); await p.until(() => p.$('.pan h2'), 'the list');
  const buttons = p.$$('.pan .tell'); assert.ok(buttons.length >= 1); const one = buttons.find((b) => b.getAttribute('aria-label').startsWith('Coffee')); assert.ok(one); p.click(one); await p.until(() => p.$('#f-mail'), 'the page for it');
  assert.equal(p.$('.pan h2').textContent, W.tellMe); assert.equal(p.$('.pan h3').textContent, 'Coffee'); assert.equal(p.$('.pan a.go').getAttribute('href'), `https://t.me/weyra_bot?start=back_${id}`); assert.equal(p.$('.pan a.go').rel, 'noopener');
  // A wrong address is said beside the field, and nothing goes out.
  const send = () => p.submit(p.$('.pan form')), mails = () => db.all("SELECT * FROM outbox WHERE to_addr='sara@example.org'").length; p.type('mail', 'sara@'); send(); await p.until(() => !p.$('#f-err').hidden, 'the error'); assert.equal(p.$('#f-err').textContent, W.tellBad); assert.equal(p.$('#f-mail').getAttribute('aria-invalid'), 'true'); assert.equal(mails(), 0);
  p.type('mail', 'sara@example.org'); send(); send(); await p.until(() => p.$('.pan .told'), 'the words for it'); assert.equal(p.$('.pan .told').textContent, W.tellCheck); assert.equal(mails(), 1, 'two presses are one email'); assert.equal(db.get('SELECT count(*) n FROM waits WHERE yes_at IS NOT NULL').n, 0);
  // The button at the top leads to the list again, and from there to the talk.
  p.click(p.$('.pan .bk')); await p.until(() => p.$('.pan ul.goods'), 'the list again'); p.click(p.$('.pan .bk')); await p.until(() => !p.$('.pan'), 'the talk');
  // An answer that says "sold out" has the same way, for just that thing.
  await p.say('How much is the Coffee?'); const ask = await p.until(() => p.$$('.sug button').find((b) => b.textContent === W.tellMe), 'the button under the answer'); p.click(ask); await p.until(() => p.$('#f-mail'), 'the page for it'); assert.equal(p.$('.pan h3').textContent, 'Coffee'); p.click(p.$('.pan .bk')); await p.until(() => !p.$('.pan'), 'the talk again');
  // It is back by the time somebody presses: no form, only the good news. And gone from the list for good: said, not a broken page.
  db.run('UPDATE kinds SET stock=1 WHERE id=?', id); p.click(ask); await p.until(() => p.$('.pan .told'), 'it is there'); assert.equal(p.$('.pan .told').textContent, W.tellThere); assert.equal(p.$('#f-mail'), null);
});

test('the chat box without a bot, and in a right-to-left language', async (t) => {
  const x = await shop(t), { s, o } = x; await two(x); await x.on('order'); await gone(x); const W = ow('ar'), p = await openOrders(s, o.shop(), { lang: 'ar' }); t.after(() => p.window.close()); await p.until(() => p.$('.acts button'), 'the buttons'); p.click(p.$('.acts button')); await p.until(() => p.$('.pan .tell'), 'the list'); p.click(p.$$('.pan .tell').find((b) => b.getAttribute('aria-label').startsWith('Coffee'))); await p.until(() => p.$('#f-mail'), 'the page'); assert.equal(p.$('.pan h2').textContent, W.tellMe); assert.equal(p.$('.pan a.go'), null); assert.equal(p.$('label[for=f-mail]').textContent, W.tellMail); assert.equal(p.$('#f-mail').getAttribute('dir'), 'ltr');
});
