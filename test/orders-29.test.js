// After a request came: telling the customer by SMS, cancelling and asking to cancel, money given back, nobody came, a line from the shop,
// another time for a booking, and an order that came by phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { bot, keys, shop, two } from './shop.js';
import { openOrders } from './page.js';
import { openDb } from '../src/db.js';
import { ORDER, ow } from '../src/order-words.js';
import { PAY, pw } from '../src/pay-words.js';

const PW = 'correct horse battery', DAY = 86400000, HOUR = 3600000, TUE = '2026-12-22', WED = '2026-12-23', WEEK = Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((d) => [[`from${d}`, '09:00'], [`to${d}`, '12:00']]));
const ENV = { app: { env: { TRUST_PROXY_HOPS: '1' } } }, last = (x) => x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1'), get = (x, id) => x.db.get('SELECT * FROM orders WHERE id=?', id);
const said = (x, o) => x.db.all("SELECT body FROM messages WHERE chat_id=? AND role='order' ORDER BY id", o.chat_id).map((m) => m.body);
const move = (x, o, to, more = {}) => x.o.post(x.o.at(`/requests/${o.id}`), { from: get(x, o.id).status, to, ...more }), act = (x, o, a) => x.o.post(x.o.at(`/requests/${o.id}/pay`), { act: a });
const page = async (x, p) => (await x.o.get(x.o.at(p))).html, to = (r) => r.headers.get('location');
const setPay = (x) => x.o.post(x.o.at('/pay'), { telebirr: '0911 22 33 44', telebirrName: 'Weyra', password: PW });
let ip = 0; const buy = async (x, v = {}) => { const r = await x.order({ lines: [{ kind: x.kind('Clay pot, small').id, count: 2 }], total: 90000, note: 'gate code 4411', ...v }, { ip: `10.9.${++ip >> 8}.${ip & 255}` }); assert.equal(r.status, 200, JSON.stringify(r.data)); return { ...last(x), chat: r.data.chat }; };
const salon = async (t, more = {}) => { const x = await shop(t, ENV); await x.add({ name: 'Haircut', kprice: '300' }); assert.equal((await x.o.post(x.o.at('/bookings/setup'), { ...WEEK, minutes: '60', places: '1', ...more })).status, 303); return x; };
const book = (x, v = {}) => x.order({ kind: 'visit', currency: undefined, day: TUE, time: '09:00', lines: [], phone: `09110${String(++ip).padStart(5, '0')}`, place: '', ...v }, { ip: `10.8.${ip >> 8}.${ip & 255}` });
const booked = async (x, v) => { const r = await book(x, v); assert.equal(r.status, 200, JSON.stringify(r.data)); return { ...last(x), chat: r.data.chat }; };
const later = (x, ms) => { x.s.clock.t += ms; x.db.run('UPDATE sessions SET expires_at=?', x.s.clock.t + 1e10); };
const sms = (h) => { const a = /href="(sms:[^"]+)"/.exec(h)?.[1].replace(/&amp;/g, '&'); return a && { a, to: a.slice(4, a.indexOf('?')), text: decodeURIComponent(a.split('&body=')[1]) }; };

test('after an answer, the owner sends it by SMS or shares it: number, sum and link, in the customer’s language, and nothing private', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); await setPay(x); let o = await buy(x); assert.doesNotMatch(await page(x, '/requests'), /sms:/, 'nothing to tell before the shop answers');
  const r = await move(x, o, 'confirmed'); let h = (await x.o.get(to(r).split('#')[0])).html, s = sms(h); o = get(x, o.id);
  assert.equal(s.to, '0911234567'); assert.match(s.a, /^sms:0911234567\?&body=/, 'Android reads ?body=, iPhones &body='); assert.equal(s.text, `Weyra Home: The shop has confirmed your request 101.\nTo pay: 900 birr\nSee your request, and how to pay: ${x.s.base}/r/${o.token}`);
  assert.doesNotMatch(s.text, /4411|Sara|Bole|0911/); assert.ok(h.includes('data-share')); assert.match(h, /Send it by SMS too/); assert.equal(sms(await page(x, '/requests?show=confirmed')).text, s.text, 'also in the list');
  await act(x, o, 'paid'); assert.match(sms(await page(x, '/requests?show=confirmed')).text, /has got your payment for request 101/); await act(x, o, 'unpaid'); await move(x, o, 'cancelled'); assert.match(sms(await page(x, '/requests?show=finished')).text, /The shop has cancelled your request 101/);
  // In the customer's language, also a long name in Amharic.
  const a = await buy(x, { lang: 'am' }); x.db.run('UPDATE shops SET name=?', 'የወይራ ቤት ዕቃዎች መሸጫ '.repeat(8)); await move(x, a, 'confirmed'); s = sms(await page(x, '/requests?show=confirmed')); assert.ok(s.text.includes('ሱቁ ትዕዛዝዎን 102 አረጋግጧል።')); assert.ok(s.text.split('\n')[0].length < 100); assert.match(s.text, /900 ብር/);
  // Deleted details leave nothing to write to.
  await x.o.post(x.o.at(`/requests/${a.id}/forget`)); assert.doesNotMatch((await page(x, '/requests?show=confirmed')).split(`id="r${a.id}"`)[1].split('</li>')[0], /sms:|data-share/);
});

test('a shop that takes no payment here still sends a link, and whoever ordered in Telegram gets no SMS', async (t) => {
  const x = await bot(t, ENV); await two(x); await x.on('order'); const o = await buy(x); await move(x, o, 'confirmed'); assert.ok(sms(await page(x, '/requests?show=confirmed')).text.includes(`/r/${get(x, o.id).token}`)); assert.match(sms(await page(x, '/requests?show=confirmed')).text, /To pay: 900 birr/); assert.doesNotMatch(said(x, o).at(-1), /\/r\//, 'the chat says no more than before');
  await x.write(5, ow('en').order); await x.press(5, `c:add:${x.kind('Clay pot, small').id}`); await x.press(5, 'c:go'); await x.write(5, 'Abel'); await x.write(5, '0922334455'); await x.write(5, 'Bole'); await x.press(5, 'c:send'); const tg = last(x); await move(x, tg, 'confirmed'); await x.s.app.bots.idle(); await x.s.app.bots.send();
  assert.doesNotMatch((await page(x, '/requests?show=confirmed')).split(`id="r${tg.id}"`)[1].split('id="r')[0], /sms:|data-share/);
  // The message about it has the button, and it asks the shop.
  const m = x.g.sent.findLast((y) => String(y.chat_id) === '5'); assert.deepEqual(keys(m), [`c:ask:${tg.id}`]); assert.equal(m.reply_markup.inline_keyboard[0][0].text, 'Ask to cancel');
  const [r] = await x.press(5, `c:ask:${tg.id}`); assert.match(r.text, /asked the shop to cancel request/); assert.ok(get(x, tg.id).wish_at); assert.equal(get(x, tg.id).status, 'confirmed'); await x.press(6, `c:ask:${o.id}`); assert.equal(get(x, o.id).wish_at, null, 'not somebody else’s');
});

test('the share button opens the phone’s sheet, and copies where there is none', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); await move(x, await buy(x), 'confirmed'); const html = await page(x, '/requests?show=confirmed'), js = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  for (const has of [true, false]) {
    const { window } = new JSDOM(html, { url: 'https://shop.example/', runScripts: 'outside-only' }), got = []; if (has) window.navigator.share = async (v) => { got.push(['share', v.text]); }; Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: async (s) => { got.push(['copy', s]); } } });
    t.after(() => window.close()); window.eval(js); const b = window.document.querySelector('[data-share]'); assert.equal(b.hidden, false); assert.equal(b.textContent, has ? 'Share' : 'Copy the text'); b.click(); await new Promise((r) => { setTimeout(r, 10); }); assert.equal(got.length, 1); assert.equal(got[0][0], has ? 'share' : 'copy'); assert.match(got[0][1], /confirmed your request 101/);
  }
});

test('a customer takes a new request back, asks the shop about a confirmed one, and the owner cancels or keeps it', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); await setPay(x); const own = () => x.o.shop(), send = (o, more) => x.s.widget(own(), 'take-back', { chat: o.chat, id: o.id, lang: 'en', ...more });
  const a = await buy(x); let mine = (await x.s.widget(own(), 'requests', { chat: a.chat, lang: 'en' })).data.requests[0]; assert.deepEqual([mine.can, mine.act], ['back', 'Take it back']); await send(a); assert.deepEqual([get(x, a.id).status, get(x, a.id).by_customer], ['cancelled', 1]);
  const o = await buy(x); await move(x, o, 'confirmed'); await x.s.mails(); const before = (await x.s.mails()).length; await send(o); assert.deepEqual([get(x, o.id).status, get(x, o.id).wish_at], ['confirmed', null], 'the old button changes nothing');
  mine = (await send(o, { ask: true })).data.requests[0]; assert.ok(get(x, o.id).wish_at); assert.equal(mine.can, ''); assert.match(mine.note, /asked the shop to cancel request 102/); assert.equal(get(x, o.id).status, 'confirmed'); assert.match(said(x, o).at(-1), /It still counts until the shop answers/);
  await send(o, { ask: true }); const mails = (await x.s.mails()).slice(before); assert.equal(mails.length, 1, 'once'); assert.match(mails[0].subject, /asks to cancel request 102/); assert.doesNotMatch(mails[0].text, /0911|Sara/);
  // It waits for an answer like a new one: in the menu, on Home and in the list.
  assert.equal(x.s.app.orders.waiting(x.o.shopId), 1); let h = await page(x, '/requests'); assert.match(h, /The customer asks to cancel this/); assert.match(h, /Keep it/); assert.match(h, /<details class="cancels" open>/);
  assert.match(to(await act(x, o, 'keep')), /keepseen/); assert.equal(get(x, o.id).wish_at, null); assert.match(said(x, o).at(-1), /keeps it for now/); assert.equal(x.s.app.orders.waiting(x.o.shopId), 0); assert.match(to(await act(x, o, 'keep')), /moved/, 'a second press');
  await send(o, { ask: true }); await move(x, o, 'cancelled'); assert.match(said(x, o).at(-1), /Your request 102 is cancelled, as you asked/); assert.doesNotMatch(said(x, o).at(-1), /can't take/); assert.match(await page(x, '/requests?show=finished'), /The customer asked for it/); assert.match(sms(await page(x, '/requests?show=finished')).text, /as you asked/);
  // Many times a day fill no mailbox, and nobody else's chat can do it.
  const p = await buy(x); await move(x, p, 'confirmed'); await x.s.widget(own(), 'take-back', { chat: a.chat, id: p.id, ask: true }); assert.equal(get(x, p.id).wish_at, null); const n = (await x.s.mails()).length; for (let i = 0; i < 6; i++) { await send(p, { ask: true }); await act(x, p, 'keep'); } assert.equal((await x.s.mails()).length - n, 3);
  // Another shop's owner can press nothing.
  const other = await x.s.owner('rival@example.com', { shop: 'Rival', website: 'rival.example' }); await send(p, { ask: true }); for (const what of ['keep', 'missed', 'back']) assert.equal((await other.post(other.at(`/requests/${p.id}/pay`), { act: what })).status, 404); assert.ok(get(x, p.id).wish_at);
});

test('a booking that confirmed itself is cancelled at once until its time, and the place is free again', async (t) => {
  const x = await salon(t, { auto: 'yes' }), o = await booked(x); assert.equal(o.status, 'confirmed'); assert.equal((await book(x)).status, 409); x.s.app.orders.mail(); await x.s.mails(); const before = (await x.s.mails()).length;
  const mine = (await x.s.widget(x.o.shop(), 'requests', { chat: o.chat, lang: 'en' })).data.requests[0]; assert.deepEqual([mine.can, mine.act, mine.sure], ['back', 'Cancel it', 'Really cancel? Press again']);
  await x.s.widget(x.o.shop(), 'take-back', { chat: o.chat, id: o.id, lang: 'en' }); assert.deepEqual([get(x, o.id).status, get(x, o.id).by_customer], ['cancelled', 1]); assert.equal((await book(x)).status, 200, 'somebody else can have it'); assert.match((await x.s.mails()).slice(before).at(-1).subject, /a customer cancelled request 101/);
  // From its time on it is too late.
  const q = await booked(x, { time: '10:00' }); later(x, 22 * HOUR + 60000); assert.equal(x.s.app.orders.can(get(x, q.id)), ''); await x.s.widget(x.o.shop(), 'take-back', { chat: q.chat, id: q.id, ask: true }); assert.equal(get(x, q.id).status, 'confirmed'); assert.equal(get(x, q.id).wish_at, null);
});

test('the summary page: cancel or ask, the phone and the way back to the shop, and nothing of it for a paused shop', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); const o = await buy(x); await move(x, o, 'confirmed'); const at = `/r/${get(x, o.id).token}`, v = x.s.browser(); let h = (await v.get(at)).html;
  assert.match(h, /Do you want to cancel\?/); assert.match(h, /name="do" value="ask"/); assert.ok(h.includes(`href="/c/${x.o.shop().key}"`)); assert.doesNotMatch(h, /Phone of the shop/, 'no page, so no number');
  x.db.run("INSERT INTO pages(shop_id,is_on,phone,shown,changed_at) VALUES(?,1,'0911 00 11 22','products,phone',1)", x.o.shopId); assert.match((await v.get(at)).html, /Phone of the shop: <a href="tel:0911001122" dir="ltr">0911 00 11 22<\/a>/); x.db.run("UPDATE pages SET shown='products'"); assert.doesNotMatch((await v.get(at)).html, /0911 00 11 22/, 'the owner does not show it');
  assert.equal((await v.raw(at, { do: 'back' })).status, 303); assert.equal(get(x, o.id).status, 'confirmed'); assert.equal(get(x, o.id).wish_at, null, 'taking back is over'); await v.raw(at, { do: 'ask' }); assert.ok(get(x, o.id).wish_at); h = (await v.get(at)).html; assert.match(h, /You asked the shop to cancel request 101/); assert.doesNotMatch(h, /Do you want to cancel/);
  for (const l of Object.keys(PAY)) assert.equal((await v.get(`${at}?lang=${l}`)).status, 200);
  await act(x, o, 'keep'); x.db.run("UPDATE accounts SET paused_at=1, paused_reason='x' WHERE email='owner@example.com'"); h = (await v.get(at)).html; assert.doesNotMatch(h, /Do you want to cancel|Go to the shop/); await v.raw(at, { do: 'ask' }); assert.equal(get(x, o.id).wish_at, null);
});

test('the chat box: cancelling a confirmed booking takes two presses, and an ask says what happens now', async (t) => {
  const x = await salon(t, { auto: 'yes' }), o = await booked(x), p = await openOrders(x.s, x.o.shop(), { store: JSON.stringify({ chat: o.chat }) }); t.after(() => p.window.close()); await p.until(() => p.$$('button').some((b) => /Your requests/.test(b.textContent)), 'the list of requests'); p.press('Your requests');
  await p.until(() => p.$('.req'), 'the booking'); p.press('Cancel it'); assert.equal(get(x, o.id).status, 'confirmed', 'one press cancels nothing'); p.press('Really cancel? Press again'); await p.until(() => /Cancelled/.test(p.$('.told')?.textContent || ''), 'it is cancelled'); assert.equal(get(x, o.id).status, 'cancelled'); assert.ok(!p.$$('.req button').length);
  const q = await booked(x, { day: WED }); x.db.run('UPDATE orders SET auto=0 WHERE id=?', q.id); const w = await openOrders(x.s, x.o.shop(), { store: JSON.stringify({ chat: q.chat }) }); t.after(() => w.window.close()); await w.until(() => w.$$('button').some((b) => /Your requests/.test(b.textContent)), 'the list of requests'); w.press('Your requests'); await w.until(() => w.$('.req'), 'the booking'); w.press('Ask to cancel'); w.press('Really cancel? Press again'); await w.until(() => /asked the shop to cancel request/.test(w.$('.told')?.textContent || ''), 'what happens now'); assert.ok(get(x, q.id).wish_at); assert.equal(get(x, q.id).status, 'confirmed');
});

test('money given back: its own message, the day it was paid stays, and it counts as nothing', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); await setPay(x); const o = await buy(x), now = () => x.s.app.worth.money(x.o.shopId, 0, x.s.clock.t + 1); await move(x, o, 'confirmed'); await act(x, o, 'paid'); await move(x, o, 'done'); const { paid_at: paid } = get(x, o.id); assert.equal(now().paidCount, 1);
  // Done, and then it came back broken: cancelled at once, with words that fit.
  later(x, DAY); await move(x, o, 'cancelled'); assert.equal(get(x, o.id).status, 'cancelled'); assert.match(said(x, o).at(-1), /The shop has cancelled your request 101\./); assert.doesNotMatch(said(x, o).at(-1), /can't take/); let h = await page(x, '/requests?show=finished'); assert.match(h, /Did you give the money back\?<\/p>/); assert.match(h, /Money given back<\/button>/);
  assert.match(to(await act(x, o, 'back')), /backseen/); assert.match(said(x, o).at(-1), /gave your money back for request 101/); const v = get(x, o.id); assert.equal(v.paid_at, paid); assert.equal(v.back_at, x.s.clock.t); assert.match(to(await act(x, o, 'back')), /moved/); assert.equal(said(x, o).filter((y) => /gave your money back/.test(y)).length, 1);
  h = await page(x, '/requests?show=finished'); assert.doesNotMatch(h, /Did you give the money back\?<\/p>/); assert.match(h, /You gave the money back on/); assert.equal(now().paidCount, 0); const slip = (await x.s.browser().get(`/r/${v.token}`)).html; assert.match(slip, /Money given back/); assert.doesNotMatch(slip, /ask the shop for your money back/); assert.match(to(await act(x, o, 'unpaid')), /moved/, 'what was paid that day stays');
  // Taken after all: it is to be paid anew.
  await move(x, o, 'confirmed'); assert.deepEqual([get(x, o.id).paid_at, get(x, o.id).back_at], [null, null]); assert.match(said(x, o).at(-1), /To pay: 900 birr/);
  // Nobody paid, so there is nothing to give back.
  await move(x, o, 'cancelled'); assert.match(to(await act(x, o, 'back')), /moved/); assert.doesNotMatch(await page(x, '/requests?show=finished'), /Money given back<\/button>/);
});

test('nobody came: no message, the place is free, the report says it, and a mistake is taken back as quietly', async (t) => {
  const x = await salon(t), o = await booked(x); await move(x, o, 'confirmed'); assert.doesNotMatch(await page(x, '/requests?show=confirmed'), /Did not come/, 'it is still to come'); assert.match(to(await act(x, o, 'missed')), /moved/); await act(x, o, 'x');
  later(x, 23 * HOUR); assert.match(await page(x, '/requests?show=confirmed'), /Did not come/); const n = said(x, o).length; assert.match(to(await act(x, o, 'missed')), /missedquiet/); const v = get(x, o.id); assert.equal(v.status, 'cancelled', 'an older version of the app knows this state'); assert.ok(v.missed_at); assert.equal(said(x, o).length, n);
  const mine = (await x.s.widget(x.o.shop(), 'requests', { chat: o.chat, lang: 'en' })).data.requests[0]; assert.equal(mine.says, 'Closed'); const r = x.s.app.orders.numbers(x.o.shopId, 0, x.s.clock.t); assert.deepEqual([r.missed, r.cancelled], [1, 0]); assert.match(await page(x, '/report'), /did not come/); assert.match(await page(x, '/requests?show=finished'), /Did not come/); assert.doesNotMatch(await page(x, '/requests?show=finished'), /sms:/);
  assert.match(to(await move(x, o, 'confirmed')), /quietconfirmed/); assert.equal(said(x, o).length, n); assert.equal(get(x, o.id).missed_at, null);
  // A past booking that is cancelled does not say that the shop can't take it.
  await move(x, o, 'cancelled'); assert.match(said(x, o).at(-1), /The shop has cancelled your request 101/);
  // An order that is picked up, after a day. One that is delivered has no such button.
  await two(x); await x.on('order'); await x.o.post(x.o.at('/delivery'), { id: '', name: 'Bole', fee: '100', from: '', pickup: 'yes' }); const a = await buy(x, { goes: 'pickup', place: '' }), b = await buy(x, { goes: String(x.db.get('SELECT id FROM areas').id), total: 100000 }); await move(x, a, 'confirmed'); await move(x, b, 'confirmed'); assert.match(to(await act(x, a, 'missed')), /moved/); later(x, DAY + HOUR); assert.match(to(await act(x, b, 'missed')), /moved/); assert.match(to(await act(x, a, 'missed')), /missedquiet/);
});

test('one line in the shop’s own words goes with the answer: plain text, short, no card, and gone with the details', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); const o = await buy(x), LINE = 'Come to the <b>back</b> door https://maps.example/x'; await move(x, o, 'confirmed', { line: LINE });
  assert.ok(said(x, o).at(-1).includes(`The shop writes: ${LINE}`)); const h = (await x.s.browser().get(`/r/${get(x, o.id).token}`)).html; assert.match(h, /The shop writes:<\/b> <span dir="auto">Come to the &lt;b&gt;back&lt;\/b&gt; door https:\/\/maps\.example\/x<\/span>/); assert.doesNotMatch(h, /href="https:\/\/maps/); assert.ok(!sms(await page(x, '/requests?show=confirmed')).text.includes('back door'));
  const n = said(x, o).length, bad = await move(x, o, 'cancelled', { line: 'pay to 4111 1111 1111 1111' }); assert.match(to(bad), /linecard/); assert.doesNotMatch(to(bad), /4111/); assert.equal(said(x, o).length, n); assert.equal(get(x, o.id).status, 'confirmed'); assert.match((await x.o.get(to(bad).split('#')[0])).html, /looks like the number of a bank card/);
  await move(x, o, 'cancelled', { line: `${'በጣም ይቅርታ '.repeat(60)}` }); assert.equal(get(x, o.id).said.length, 200); await move(x, o, 'confirmed'); assert.equal(get(x, o.id).said, '', 'the old line does not stay');
  // A wrong amount keeps the line that was typed.
  await setPay(x); await x.o.post(x.o.at('/delivery'), { id: '', name: 'Adama', fee: '', from: '' }); const p = await buy(x, { goes: String(x.db.get('SELECT id FROM areas').id) }), r = await move(x, p, 'confirmed', { line: 'See you', amount: '5' }); assert.match(to(r), /lowamount/); assert.match((await x.o.get(to(r).split('#')[0])).html, /value="See you"/);
  await move(x, p, 'confirmed', { line: 'See you, Sara' }); const key = /undo=([\w-]+)/.exec(to(await x.o.post(x.o.at(`/requests/${p.id}/forget`))))[1]; assert.equal(get(x, p.id).said, ''); await x.o.post('/app/undo', { key, at: '/app' }); assert.equal(get(x, p.id).said, 'See you, Sara');
});

test('another time: only what is free, the old place opens, the customer reads it and can say no, and nobody gets the last place twice', async (t) => {
  const x = await salon(t), o = await booked(x), q = await booked(x, { time: '10:00' }), at = (y) => x.o.at(`/requests/${y.id}/time`), save = (y, v) => x.o.post(at(y), v);
  let h = (await x.o.get(at(o))).html; assert.match(h, /Show the free times/); h = (await x.o.get(`${at(o)}?day=${TUE}`)).html; assert.match(h, /value="09:00"/, 'its own place is free for it'); assert.doesNotMatch(h, /value="10:00"/); assert.match(h, /value="11:00"/);
  for (const [v, says] of [[{ day: TUE, time: '10:00' }, /Somebody has it already/], [{ day: TUE, time: '09:00' }, /time it has already/], [{ day: '2026-12-20', time: '09:00' }, /from today on/], [{ day: WED, time: '' }, /pick a time/], [{ day: '2026-12-27', time: '09:00' }, /Somebody has it already/], [{ day: '2027-09-09', time: '09:00' }, /next 80 days/], [{ day: WED, time: '09:00', line: '4111 1111 1111 1111' }, /number of a bank card/]]) { const r = await save(o, v); assert.equal(r.status, 422, JSON.stringify(v)); assert.match(r.html, says); }
  assert.match(to(await save(o, { day: WED, time: '10:00', line: 'My daughter is ill' })), /timeseen/); const v = get(x, o.id); assert.deepEqual([v.day, v.time, v.status], [WED, '10:00', 'confirmed']); assert.match(said(x, o).at(-1), /changed the time of your request 101[^]*Day: Wed, December 23, 2026\nTime: 10:00 AM[^]*The shop writes: My daughter is ill[^]*cancel it or talk to the shop[^]*\/r\//); assert.match(sms(await page(x, '/requests?show=confirmed')).text, /Wed, December 23, 2026, 10:00 AM/);
  assert.equal((await book(x)).status, 200, 'the old place is free'); assert.equal((await book(x, { day: WED, time: '10:00' })).status, 409);
  // The shop moved it, so the customer can cancel it at once.
  assert.equal(x.s.app.orders.can(v), 'back');
  // Two owners' devices and a customer want the same last place.
  const r = await booked(x, { day: WED, time: '09:00' }), all = await Promise.all([save(q, { day: WED, time: '11:00' }), save(r, { day: WED, time: '11:00' }), book(x, { day: WED, time: '11:00' })]); assert.equal(x.db.get("SELECT count(*) n FROM orders WHERE day=? AND time='11:00' AND status!='cancelled'", WED).n, 1); assert.equal(all.filter((y) => y.status === 200 || y.status === 303).length, 1);
  // Not for an order, one that is over, or another shop.
  const other = await x.s.owner('rival2@example.com', { shop: 'Rival', website: 'rival.example' }); assert.equal((await other.post(other.at(`/requests/${o.id}/time`), { day: WED, time: '09:00' })).status, 404); await move(x, o, 'cancelled'); assert.equal((await save(o, { day: '2026-12-24', time: '09:00' })).status, 404);
});

test('another time: the reminder speaks of the new day, a room moves by nights, and a shop without hours picks any time', async (t) => {
  const x = await salon(t), o = await booked(x, { email: 'sara@example.com' }); await move(x, o, 'confirmed'); later(x, HOUR); x.db.run('UPDATE orders SET reminded_at=1 WHERE id=?', o.id); await x.o.post(x.o.at(`/requests/${o.id}/time`), { day: '2026-12-24', time: '09:00' }); assert.equal(get(x, o.id).reminded_at, null);
  later(x, DAY); x.s.app.bookings.remind(); assert.equal(get(x, o.id).reminded_at, null, 'not for the old day'); later(x, DAY); x.s.app.bookings.remind(); const m = (await x.s.mails()).filter((y) => y.to[0] === 'sara@example.com'); assert.equal(m.length, 1); assert.match(m[0].text, /December 24/);
  const y = await shop(t, ENV); await y.add({ name: 'Double room', kprice: '900' }); const room = y.kind('Double room').id; await y.o.post(y.o.at('/bookings/setup'), { [`q${room}`]: '1', minutes: '60', places: '1' }); const stay = (day, nights) => booked(y, { kind: 'stay', time: undefined, day, nights, lines: [{ kind: room, count: 1 }] }), a = await stay('2026-12-22', 2), b = await stay('2026-12-26', 2); await move(y, a, 'confirmed');
  assert.equal((await y.o.post(y.o.at(`/requests/${a.id}/time`), { day: '2026-12-25', nights: '2' })).status, 422, 'one of the nights is taken'); assert.match(to(await y.o.post(y.o.at(`/requests/${a.id}/time`), { day: '2026-12-23', nights: '3' })), /timeseen/, 'its own nights count as free'); assert.deepEqual([get(y, a.id).day, get(y, a.id).nights], ['2026-12-23', 3]); void b;
  const z = await shop(t, ENV); await z.on('visit'); const c = await booked(z, { time: '15:00' }); assert.match((await z.o.get(z.o.at(`/requests/${c.id}/time`))).html, /type="time"/); assert.match(to(await z.o.post(z.o.at(`/requests/${c.id}/time`), { day: WED, time: '16:30' })), /timeseen/); assert.equal(get(z, c.id).time, '16:30');
});

test('an order that came by phone: today’s prices, delivery in the sum, no message to anybody, and it counts', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); await setPay(x); await x.o.post(x.o.at('/delivery'), { id: '', name: 'Bole', fee: '100', from: '', pickup: 'yes' }); const area = String(x.db.get('SELECT id FROM areas').id), small = x.kind('Clay pot, small').id, coffee = x.kind('Coffee').id, write = (v) => x.o.post(x.o.at('/requests/write'), { name: 'Hana', phone: '0911 55 66 77', goes: area, [`k${small}`]: '2', ...v });
  assert.match(await page(x, '/requests/write'), /Clay pot, small[^]*450 birr/); assert.match(await page(x, '/requests/write'), /What is sold out is not in this list|Clay pot, large/);
  for (const [v, says] of [[{ [`k${small}`]: '' }, /at least one product/], [{ [`k${small}`]: '0' }, /at least one product/], [{ [`k${small}`]: '100' }, /between 1 and 99/], [{ [`k${small}`]: '-1' }, /between 1 and 99/], [{ name: '' }, /write the name/], [{ phone: '12' }, /check the phone/], [{ goes: '' }, /where it goes/], [{ note: '4111 1111 1111 1111' }, /number of a bank card/], [{ k999999: '1' }, /no longer in your list/]]) { const r = await write(v); assert.equal(r.status, 422, JSON.stringify(v)); assert.match(r.html, says); assert.match(r.html, /value="0911 55 66 77"|value="12"/, 'what was typed stays'); } assert.equal(last(x), undefined);
  const calls = (await x.s.mails()).length, r = await write({ [`k${coffee}`]: '1', place: 'near the church', note: 'my own note' }); assert.match(to(r), /ok=orderwritten/); const o = last(x); assert.deepEqual([o.status, o.total, o.fee, o.area, o.chat_id, o.due], ['confirmed', 180050, 10000, 'Bole', null, 180050]); x.s.app.orders.mail(); assert.equal((await x.s.mails()).length, calls); assert.equal(x.db.get('SELECT count(*) n FROM messages').n, 0);
  const h = await page(x, '/requests?show=confirmed'); assert.match(h, /Written down by you/); const s = sms(h); assert.equal(s.to, '0911556677'); assert.match(s.text, /To pay: 1,800\.50 birr/); assert.doesNotMatch(s.text, /my own note|Hana/); const slip = (await x.s.browser().get(new URL(s.text.match(/https?:\S+/)[0]).pathname)).html; assert.match(slip, /telebirr/); assert.match(slip, /name="do" value="ask"/);
  assert.deepEqual([x.s.app.orders.numbers(x.o.shopId, 0, x.s.clock.t).worthConfirmed[0].total, x.s.app.worth.money(x.o.shopId, 0, x.s.clock.t).requests, x.s.app.worth.money(x.o.shopId, 0, x.s.clock.t, true).requests], [180050, 1, 0]); await act(x, o, 'paid'); assert.equal(x.s.app.worth.money(x.o.shopId, 0, x.s.clock.t).paidCount, 1);
  await x.o.post(x.o.at(`/products/stock/${small}`), { stock: 'no' }); assert.doesNotMatch(await page(x, '/requests/write'), /Clay pot, small/); assert.match((await write({})).html, /sold out now/); assert.equal((await x.order({ idem: `written-${'a'.repeat(12)}`, lines: [{ kind: coffee, count: 1 }], total: 80050, goes: area })).status, 422, 'no customer can look like the owner');
});

test('a question of a customer who has a request says so, with the way to it', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); const o = await buy(x), p = await buy(x); await move(x, o, 'confirmed'); const chat = (y) => get(x, y.id).chat_id, ask = (body, ...who) => { const id = Number(x.db.run("INSERT INTO questions(shop_id,chat_id,body,norm,reason,times,created_at) VALUES(?,?,?,?,'unknown',1,1)", x.o.shopId, who[0], body, body).lastInsertRowid); for (const c of who) x.db.run('INSERT INTO askers(question_id,chat_id) VALUES(?,?)', id, c); return id; }, card = (h, id) => h.split(`id="q${id}"`)[1].split('</details>')[0];
  const a = ask('I want to cancel my order 101', chat(o)), b = ask('where is my order', chat(o), chat(p)), c = ask('Do you have red pots?', chat(o)), stranger = Number(x.db.run("INSERT INTO chats(shop_id,token_hash,created_at,last_at) VALUES(?,'zz',1,1)", x.o.shopId).lastInsertRowid), d = ask('Cancel my order 101', stranger), h = await page(x, '/questions');
  assert.match(card(h, a), /This customer has request 101, confirmed\./); assert.ok(card(h, a).includes(`did=${o.id}#r${o.id}`)); assert.match(card(h, b), /request 101, confirmed[^]*request 102, new/); assert.match(card(h, c), /request 101/); assert.doesNotMatch(card(h, d), /This customer has/, 'a number alone shows nobody’s request');
  // The answer to one customer about their own order is no fact for everybody.
  assert.doesNotMatch(card(h, a), /name="learn" value="yes" checked/); assert.match(card(h, c), /name="learn" value="yes" checked/);
});

test('the owner’s Telegram: a wish to cancel with both answers, nobody came, and money given back', async (t) => {
  const x = await bot(t, ENV), { s, o, g } = x; await two(x); await x.on('order'); await setPay(x); const code = (await o.get(o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`); const a = await buy(x); await s.app.bots.idle(); await x.press(999, `o:c:${a.id}`); assert.match(g.edits.at(-1).text, /send it by SMS too: http\S+\/requests\?show=confirmed#r/, 'nobody claims that a customer on the website has read it');
  const k = g.sent.length; await s.widget(o.shop(), 'take-back', { chat: a.chat, id: a.id, ask: true }); await s.app.bots.idle(); const m = g.sent.slice(k).find((y) => String(y.chat_id) === '999'); assert.match(m.text, /asks to cancel request 101/); assert.ok([`o:y:${a.id}`, `o:k:${a.id}`].every((y) => keys(m).includes(y)));
  await x.press(5, `o:k:${a.id}`); assert.ok(get(x, a.id).wish_at, 'only the owner'); await x.press(999, `o:k:${a.id}`); assert.equal(get(x, a.id).wish_at, null); await x.press(999, `o:p:${a.id}`); await x.press(999, `o:q:${a.id}`); assert.equal(get(x, a.id).status, 'cancelled'); assert.ok(keys(g.edits.at(-1)).includes(`o:b:${a.id}`)); await x.press(999, `o:b:${a.id}`); assert.ok(get(x, a.id).back_at); assert.match(g.edits.at(-1).text, /Money given back/); assert.deepEqual(keys(g.edits.at(-1)), []);
});

test('nobody reads that only the shop can see their details, in any language', () => {
  const old = { en: /Only this shop/, am: /ሱቅ ብቻ/, om: /qofatu arga/, es: /Solo esta tienda ve/, fr: /Seule cette/, pt: /Só esta loja/, de: /Nur dieser Shop/, ar: /وحده/ };
  for (const l of Object.keys(ORDER)) for (const kind of ['order', 'visit']) { assert.doesNotMatch(ow(l, kind).keep, old[l]); assert.match(ow(l, kind).keep, /30/, 'when it is deleted still stands there'); } assert.match(ow('en').keep, /to handle your request\. Nobody gets them for advertising/);
  for (const l of Object.keys(PAY)) assert.deepEqual(Object.keys(PAY[l]).sort(), Object.keys(PAY.en).sort(), l); assert.doesNotMatch(Object.values(pw('am', 'visit')).join(), /ትዕዛዝ/);
});

test('older data opens with nothing changed, and an older version of the app works with the new one', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shop-app-')), 'a.db'); let db = openDb(file, 23); db.run("INSERT INTO accounts(id,email,pass_hash,external_id,trial_ends_at,created_at) VALUES(1,'a@b.c','x','e',1,1)"); db.run("INSERT INTO shops(id,account_id,key,name,created_at) VALUES(1,1,'k','Old',1)"); const add = (n) => db.run("INSERT INTO orders(shop_id,number,idem,kind,name,phone,created_at,changed_at) VALUES(1,?,?,'order','Sara','0911',1,1)", n, `idem-${n}`); add(101); db.close();
  db = openDb(file); assert.deepEqual({ ...db.get('SELECT name, said, wish_at, back_at, moved_at, missed_at FROM orders') }, { name: 'Sara', said: '', wish_at: null, back_at: null, moved_at: null, missed_at: null }); db.close(); db = openDb(file, 23); add(102); assert.equal(db.get('SELECT count(*) n FROM orders').n, 2); db.close();
});
