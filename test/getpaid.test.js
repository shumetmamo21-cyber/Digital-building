// Orders that get paid: how the shop is paid, what the delivery costs, the summary, and what each side may do.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bot, keys, shop, two } from './shop.js';
import { openOrders } from './page.js';
import { STRINGS } from '../src/lang.js';
import { pw } from '../src/pay-words.js';
import { readRef, readWays } from '../src/getpaid.js';

const PW = 'correct horse battery', WAYS = { telebirr: '0911 22 33 44', telebirrName: 'Weyra Home', bank0: 'Commercial Bank of Ethiopia', number0: '1000 1234 5678 9', name0: 'Weyra Home PLC', cash: 'yes' };
const setWays = (x, more = {}) => x.o.post(x.o.at('/pay'), { ...WAYS, password: PW, ...more });
const areas = (x, rows, more = {}) => x.o.post(x.o.at('/delivery'), { id: rows.map((r) => r.id || ''), name: rows.map((r) => r.name), fee: rows.map((r) => r.fee ?? ''), from: rows.map((r) => r.from ?? ''), no: rows.map((r, i) => (r.no ? String(i) : null)).filter((v) => v !== null), ...more });
const last = (x) => x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1'), said = (x, o = last(x)) => x.db.all("SELECT body FROM messages WHERE chat_id=? AND role='order' ORDER BY id", o.chat_id).map((m) => m.body);
const one = async (x, v = {}) => { const k = x.kind('Clay pot, small'); const r = await x.order({ lines: [{ kind: k.id, count: 2 }], total: 90000, ...v }); assert.equal(r.status, 200, JSON.stringify(r.data)); return last(x); };
const move = (x, o, to, more = {}) => x.o.post(x.o.at(`/requests/${o.id}`), { from: o.status, to, ...more });

test('the customer reads how to pay only after the shop confirmed, with the exact amount, the number of the request and the details of that moment', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await setWays(x);
  const o = await one(x); assert.ok(!said(x).join('\n').includes('1000 1234'), 'nothing before the shop confirmed'); assert.equal(o.token, null);
  const menu = await x.s.widget(x.o.shop(), 'menu?lang=en'); assert.ok(!JSON.stringify(menu.data).includes('1234'), 'the list of products does not hold it either');
  await move(x, o, 'confirmed'); const text = said(x).at(-1), now = last(x);
  assert.match(text, /900 birr/); assert.ok(text.includes(String(o.number))); assert.match(text, /telebirr: \+?251911223344|telebirr: .*0?911/); assert.match(text, /Commercial Bank of Ethiopia: .*1000 1234 5678 9 \(Weyra Home PLC\)/); assert.ok(text.includes(`${x.s.base}/r/${now.token}`)); assert.equal(now.due, 90000); assert.ok(now.token.length >= 20);
  // A later change of the shop's details changes nothing for somebody who already got them.
  await setWays(x, { number0: '1000999988887' }); const page = await x.s.browser().get(`/r/${now.token}`); assert.equal(page.status, 200); assert.match(page.html, /1000 1234 5678 9/); assert.doesNotMatch(page.html, /1000999988887/);
  const p = await one(x, { lines: [{ kind: x.kind('Clay pot, small').id, count: 1 }], total: 45000 }); await move(x, p, 'confirmed'); assert.match(said(x).at(-1), /1000999988887/);
  // The AI never sees any of it.
  assert.ok(!x.db.all('SELECT topic, body FROM facts').some((f) => /1000 ?1234|1000999988887/.test(f.topic + f.body)));
});

test('changing how customers pay needs the password, tells the owner by email, and takes no card', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await x.s.mails(); x.s.world.calls.length = 0;
  for (const password of ['', 'wrong password here']) { const r = await setWays(x, { password }); assert.equal(r.status, 422); assert.match(r.html, /Nothing was changed/); assert.match(r.html, /1000 1234 5678 9/, 'what was typed stays'); assert.doesNotMatch(r.html, /wrong password here/); }
  assert.equal(x.db.get('SELECT count(*) n FROM pay').n, 0); assert.equal((await x.s.mails()).length, 0);
  assert.equal((await setWays(x)).status, 303); const m = (await x.s.mails()).at(-1); assert.equal(m.to[0], 'owner@example.com'); assert.match(m.subject, /how customers pay you was changed/); assert.match(m.text, /…6789|…5678|…\d{4}/); assert.ok(!m.text.includes('1000 1234') && !m.text.includes('911223344'), 'the email holds no whole number');
  const n = (await x.s.mails()).length; await setWays(x); assert.equal((await x.s.mails()).length, n, 'the same once more is no change');
  for (const bad of [{ number0: '4111 1111 1111 1111' }, { number0: '4111 1111 1111 1111 1227' }, { name0: 'Card 5500 0000 0000 0004' }, { telebirr: '4111111111111111' }]) { const r = await setWays(x, bad); assert.equal(r.status, 422, JSON.stringify(bad)); assert.match(r.html, /number of a bank card/); }
  for (const [bad, says] of [[{ telebirr: '12' }, /check the telebirr number/], [{ telebirrName: '' }, /name that telebirr shows/], [{ bank0: '' }, /name of the bank/], [{ number0: 'soon' }, /check the account number/], [{ name0: '' }, /name on the bank account/]]) { const r = await setWays(x, bad); assert.equal(r.status, 422); assert.match(r.html, says); }
  assert.match(x.db.get('SELECT data FROM pay').data, /1000 1234 5678 9/);
  // Someone who guesses the password is stopped.
  for (let i = 0; i < 12; i++) await setWays(x, { password: `guess ${i}`, number0: '1000000000001' }); assert.equal((await setWays(x, { number0: '1000000000001' })).status, 429); assert.match(x.db.get('SELECT data FROM pay').data, /1000 1234 5678 9/);
  // Emptied, nothing is told any more.
  x.s.clock.t += 16 * 60000; assert.equal((await x.o.post(x.o.at('/pay'), { password: PW })).status, 303); assert.equal(x.db.get('SELECT count(*) n FROM pay').n, 0); assert.match((await x.s.mails()).at(-1).text, /nothing about how to pay/); assert.match((await x.o.get(x.o.at('/pay?ok=paynone'))).html, /nothing about how to pay/);
  // An account number of 13 digits can look like an old card by chance. It is not one.
  assert.deepEqual(readWays({ telebirr: '', telebirrName: '', banks: [{ bank: 'B', number: '4222222222222', name: 'N' }] }, 'Africa/Addis_Ababa').bad, []);
});

test('the delivery is in the total before the customer sends it, free from an amount, and a changed fee is shown first', async (t) => {
  const x = await shop(t); await two(x); await x.on('order');
  assert.equal((await areas(x, [{ name: 'Bole', fee: '150', from: '1000' }, { name: 'Megenagna', fee: '0' }, { name: 'Adama', fee: '' }, { name: 'Mekelle', no: true }], { pickup: 'yes' })).status, 303);
  const [bole, meg, adama, mek] = x.db.all('SELECT * FROM areas ORDER BY id'), menu = (await x.s.widget(x.o.shop(), 'menu?lang=en')).data, small = x.kind('Clay pot, small').id;
  assert.deepEqual(menu.areas.map((a) => [a.name, a.fee, a.from, a.no]), [['Bole', 15000, 100000, false], ['Megenagna', 0, null, false], ['Adama', null, null, false], ['Mekelle', null, null, true]]); assert.equal(menu.pickup, true);
  const send = (v) => x.order({ lines: [{ kind: small, count: 2 }], ...v });
  assert.equal((await send({ total: 90000 })).data.error !== undefined, true, 'a place has to be picked'); assert.equal((await send({ total: 90000, goes: '999' })).status, 422); assert.equal((await send({ total: 90000, goes: String(mek.id) })).status, 422); assert.equal(last(x), undefined);
  // An amount that leaves the fee out, or that the customer made up, is not taken.
  for (const total of [90000, 100, 90001]) { const r = await send({ total, goes: String(bole.id) }); assert.equal(r.status, 409, String(total)); assert.equal(last(x), undefined); }
  assert.equal((await send({ total: 105000, goes: String(bole.id) })).status, 200); let o = last(x); assert.equal(o.total, 105000); assert.equal(o.fee, 15000); assert.equal(o.area, 'Bole'); assert.match(said(x).at(-1), /Delivery.*Bole.*150 birr/);
  assert.equal((await x.order({ lines: [{ kind: small, count: 3 }], total: 135000, goes: String(bole.id) })).status, 200); assert.equal(last(x).fee, 0); assert.match(said(x).at(-1), /Bole: free/i);
  assert.equal((await send({ total: 90000, goes: String(meg.id) })).status, 200); assert.equal(last(x).fee, 0);
  // Told later: the total stays open, and the shop names the amount when it confirms.
  x.s.clock.t += 25 * 3600000; x.db.run('UPDATE sessions SET expires_at=?', x.s.clock.t + 1e10); await setWays(x);
  assert.equal((await send({ total: 90000, goes: String(adama.id) })).status, 200); o = last(x); assert.equal(o.fee, null); assert.equal(o.open_price, 1);
  await move(x, o, 'confirmed'); assert.doesNotMatch(said(x).at(-1), /1000 1234/, 'no amount, so nothing to pay yet'); o = last(x); assert.equal(o.due, null);
  assert.match((await x.o.get(x.o.at('/requests?show=confirmed'))).html, /Send how to pay/); assert.match((await x.o.post(x.o.at(`/requests/${o.id}/pay`), { act: 'ask', amount: 'some' })).headers.get('location'), /badamount/);
  await x.o.post(x.o.at(`/requests/${o.id}/pay`), { act: 'ask', amount: '1,250' }); assert.equal(last(x).due, 125000); assert.match(said(x).at(-1), /1,250 birr/); assert.match(said(x).at(-1), /1000 1234/);
  // Picked up: no fee and no address.
  assert.equal((await send({ total: 90000, goes: 'pickup', place: '' })).status, 200); assert.equal(last(x).goes, 'pickup'); assert.equal(last(x).fee, null);
  // The fee changed while the customer typed: they see the new total first.
  await areas(x, [{ id: bole.id, name: 'Bole', fee: '200', from: '1000' }]); const r = await send({ total: 105000, goes: String(bole.id) }); assert.equal(r.status, 409); assert.equal(r.data.total ?? 110000, 110000);
  assert.equal((await send({ total: 90000, goes: 'pickup', place: '' })).status, 422, 'picking up was switched off'); assert.equal((await send({ total: 90000, goes: String(meg.id) })).status, 422, 'a place that was taken off the list');
});

test('the list of places says what is wrong with it, and becomes one fact for the chat', async (t) => {
  const x = await shop(t, { owner: { facts: [] } }); await two(x); await x.on('order');
  for (const [rows, more, says] of [[[{ name: '', fee: '10' }], {}, /needs the name/], [[{ name: 'Bole', fee: '100 or 150' }], {}, /not one clear number/], [[{ name: 'Bole', from: '1000' }], {}, /needs a price for the delivery/], [[{ name: 'Bole', fee: '1' }, { name: 'bole', fee: '2' }], {}, /same name/], [[{ name: 'Bole', no: true }], {}, /nobody could order/]]) { const r = await areas(x, rows, more); assert.equal(r.status, 422); assert.match(r.html, says); }
  assert.equal(x.db.get('SELECT count(*) n FROM areas').n, 0);
  await areas(x, [{ name: 'Bole <b>', fee: '150', from: '2000' }, { name: 'Adama', no: true }], { pickup: 'yes' }); let p = await x.o.get(x.o.at('/delivery')); assert.match(p.html, /This fact is missing/); assert.match(p.html, /Delivery to Bole &lt;b&gt; costs 150 birr\. From 2,000 birr on, it is free\. We don(?:&#39;|')t deliver to Adama\./); assert.doesNotMatch(p.html, /Bole <b>/);
  await x.o.post(x.o.at('/delivery/fact')); const f = () => x.db.all("SELECT * FROM facts WHERE shop_id=2 AND topic LIKE 'Delivery%'"); assert.equal(f().length, 1, JSON.stringify(f())); assert.match((await x.o.get(x.o.at('/delivery'))).html, /The chat knows these places and prices/);
  const id = x.db.get("SELECT id FROM areas WHERE name LIKE 'Bole%'").id; await areas(x, [{ id, name: 'Bole', fee: '180' }]); assert.equal(f().length, 1, 'the fact goes along by itself'); assert.equal(f()[0].body, 'Delivery to Bole costs 180 birr.');
  for (const [lang, has] of [['am', /ማድረስ 180 ብር/], ['om', /geessuun qarshii 180/]]) { x.db.run('UPDATE shops SET language=? WHERE id=?', lang, x.o.shopId); assert.match(x.s.app.getpaid.asFact(x.o.shop()).body, has, lang); }
});

test('the fact about delivery goes along with the places, the currency and the language, and what the owner wrote by hand stays', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); const own = () => x.db.all("SELECT * FROM facts WHERE shop_id=2 AND id=(SELECT area_fact FROM shops WHERE id=2)")[0], page = async () => (await x.o.get(x.o.at('/delivery'))).html;
  await areas(x, [{ name: 'Bole', fee: '200' }]); const p = await page(); assert.match(p, /speak of delivery too/); assert.match(p, /anywhere in Addis Ababa in 1 to 2 days for 150 birr/); await x.o.post(x.o.at('/delivery/fact')); const { id } = own(); assert.equal(own().body, 'Delivery to Bole costs 200 birr.');
  const cur = await x.o.post(x.o.at('/products/settings'), { asks: 'order', currency: 'USD' }); assert.match(cur.html, /same for what your delivery costs/); await x.o.post(x.o.at('/products/settings'), { asks: 'order', currency: 'USD', sure: 'USD' }); assert.equal(own().body, 'Delivery to Bole costs $200.'); assert.equal(own().id, id);
  await x.on('order'); x.s.app.getpaid.along(2, () => x.db.run("UPDATE shops SET language='am' WHERE id=2")); assert.match(own().body, /200 ብር/); assert.equal(own().id, id); x.s.app.getpaid.along(2, () => x.db.run("UPDATE shops SET language='en' WHERE id=2"));
  // By hand: nothing is written over it, and the page says that the two differ.
  await x.o.post(x.o.at(`/facts/${id}`), { topic: 'Delivery', body: 'Bole costs 200 birr, and we call first.' }); await areas(x, [{ id: x.db.get('SELECT id FROM areas').id, name: 'Bole', fee: '250' }]); assert.match(own().body, /we call first/); assert.match(await page(), /says something else/); await x.o.post(x.o.at('/delivery/fact')); assert.equal(own().body, 'Delivery to Bole costs 250 birr.'); assert.equal(own().id, id);
  // Without places, the fact goes too.
  await areas(x, []); assert.equal(own(), undefined); assert.equal(x.db.get('SELECT 1 n FROM facts WHERE id=?', id), undefined); assert.doesNotMatch(await page(), /What the chat says/);
  // A full plan says so and saves nothing.
  await areas(x, [{ name: 'Bole', fee: '200' }]); x.db.tx(() => { for (let i = 0; i < 2000; i++) x.db.run("INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(2,'x','y',1,1)"); }); const r = await x.o.post(x.o.at('/delivery/fact')); assert.equal(r.status, 422); assert.match(r.html, /plan allows/); assert.equal(own(), undefined);
});

test('a wrong amount can be corrected, and a request that was paid and then cancelled says so', async (t) => {
  const x = await shop(t); await two(x); await x.add({ name: 'Gift wrap' }); await x.on('order'); await setWays(x);
  await x.order({ lines: [{ kind: x.kind('Gift wrap').id, count: 1 }], total: null }); let o = last(x); await move(x, o, 'confirmed', { amount: '125' }); assert.equal(last(x).due, 12500); assert.match((await x.o.get(x.o.at('/requests?show=confirmed'))).html, /Change the amount/);
  const pay = (v) => x.o.post(x.o.at(`/requests/${o.id}/pay`), v); await pay({ act: 'ask', amount: '1250' }); assert.equal(last(x).due, 125000); assert.match(said(x).at(-1), /1,250 birr/); assert.match((await x.s.browser().get(`/r/${last(x).token}`)).html, /1,250 birr/);
  await pay({ act: 'paid' }); await move(x, last(x), 'cancelled'); assert.match((await x.o.get(x.o.at('/requests?show=finished'))).html, /was paid, and then cancelled/); o = last(x);
  // Not paid and cancelled: nothing is to be paid any more.
  const p = await one(x); await move(x, p, 'confirmed'); await move(x, last(x), 'cancelled'); const sum = (await x.s.browser().get(`/r/${last(x).token}`)).html; assert.doesNotMatch(sum, /To pay|1000 1234/); assert.match(sum, /900 birr/);
});

test('cash only: no number is asked for. And the owner hears of a number a few times, not a hundred', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await x.o.post(x.o.at('/pay'), { cash: 'yes', password: PW }); const o = await one(x); await move(x, o, 'confirmed'); assert.match(said(x).at(-1), /900 birr/); assert.ok(!said(x).at(-1).includes(pw('en').mark.split('{1}')[0])); assert.doesNotMatch((await x.s.browser().get(`/r/${last(x).token}`)).html, /name="ref"/);
  await setWays(x); const q = await one(x); await move(x, q, 'confirmed'); await x.s.mails(); x.s.world.calls.length = 0; for (let h = 0; h < 6; h++) { for (let i = 0; i < 9; i++) await x.s.browser().raw(`/r/${last(x).token}`, { ref: `FT25361AB${h}${i}` }); x.s.clock.t += 3600001; } assert.equal((await x.s.mails()).filter((m) => /is paid/.test(m.subject)).length, 3); assert.equal(last(x).ref, 'FT25361AB58', 'the newest one still stands in the list');
  const data = JSON.parse((await x.o.get('/app/account/data')).html).shops[0]; assert.equal(data.how_customers_pay.telebirr.name, 'Weyra Home'); assert.deepEqual(data.delivery_places, []);
});

test('in Telegram and in the chat box, a place that is taken off the list in the last moment asks for the place again, and nothing else is lost', async (t) => {
  const x = await bot(t); await two(x); await x.on('order'); await areas(x, [{ name: 'Bole', fee: '150' }, { name: 'Adama', fee: '300' }], { pickup: 'yes' }); const id = (n) => x.db.get('SELECT id FROM areas WHERE name=?', n).id, pot = x.kind('Clay pot, small').id;
  const start = async (u, goes, place) => { await x.write(u, 'See products and order'); await x.press(u, `c:add:${pot}`); await x.press(u, 'c:go'); await x.press(u, `c:goes:${goes}`); await x.write(u, 'Sara'); const r = await x.write(u, `09112345${u}`); return place ? x.write(u, place) : r; };
  await start(61, id('Bole'), 'Blue door'); await areas(x, [{ id: id('Bole'), name: 'Bole', no: true }, { id: id('Adama'), name: 'Adama', fee: '300' }], { pickup: 'yes' }); let [m] = await x.press(61, 'c:send'); assert.ok(keys(m).includes(`c:goes:${id('Adama')}`), m.text); [m] = await x.press(61, `c:goes:${id('Adama')}`); assert.match(m.text, /Blue door/); assert.match(m.text, /750 birr/); await x.press(61, 'c:send'); assert.equal(last(x).area, 'Adama');
  // Picked up, and then the shop has no places and no picking up any more: the address is asked for, and it stays in the order.
  await start(62, 'pickup'); await areas(x, []); [m] = await x.press(62, 'c:send'); assert.match(m.text, /Where should it go/); const n = x.db.get("SELECT count(*) n FROM messages WHERE role='visitor'").n; [m] = await x.write(62, 'Behind the stadium'); assert.match(m.text, /Behind the stadium/); assert.equal(x.db.get("SELECT count(*) n FROM messages WHERE role='visitor'").n, n, 'an address is no question'); await x.press(62, 'c:send'); assert.equal(last(x).place, 'Behind the stadium');
  // The chat box
  await areas(x, [{ name: 'Bole', fee: '150' }]); const p = await openOrders(x.s, x.o.shop()); t.after(() => p.window.close()); p.press('See products and order'); await p.until(() => p.$('.pan h2'), 'the list'); p.click(p.$$('.step button').find((b) => b.textContent === '+' && b.getAttribute('aria-label').includes('small'))); p.click(p.$('.sum .go')); await p.until(() => p.$('#f-goes'), 'the form');
  const pick = (i) => { const g = p.$('#f-goes'); g.selectedIndex = i; g.dispatchEvent(new p.window.Event('input', { bubbles: true })); }; pick(1); p.type('name', 'Hana'); p.type('phone', '0911234599'); p.type('place', 'Red gate'); await areas(x, []); await areas(x, [{ name: 'Bole', fee: '170' }]); p.submit(p.$('.pan form')); await p.until(() => p.$('.pan .err') && !p.$('.pan .err').hidden && /170/.test(p.$('#f-goes').textContent), 'the new list'); assert.equal(p.$('#f-place').value, 'Red gate'); pick(1); p.submit(p.$('.pan form')); await p.until(() => p.$('.m.order'), 'sent'); assert.equal(last(x).fee, 17000);
});

test('only the shop marks a request as paid, once, and it can be taken back', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await setWays(x); const o = await one(x), pay = (act, v = {}) => x.o.post(x.o.at(`/requests/${o.id}/pay`), { act, ...v });
  assert.match((await pay('paid')).headers.get('location'), /moved/, 'not before it is confirmed'); assert.equal(last(x).paid_at, null);
  await move(x, o, 'confirmed'); const n = said(x).length; await Promise.all([pay('paid'), pay('paid'), pay('paid')]); assert.equal(said(x).length, n + 1, 'the customer is told once'); assert.ok(last(x).paid_at); assert.match(said(x).at(-1), /has got your payment/);
  const list = (await x.o.get(x.o.at('/requests?show=confirmed'))).html; assert.match(list, /Not paid after all/); assert.doesNotMatch(list, />It is paid</);
  await pay('ask', { amount: '1' }); assert.equal(last(x).due, 90000, 'nothing is asked for once it is paid'); await pay('unpaid'); assert.equal(last(x).paid_at, null); await pay('other'); assert.equal(last(x).paid_at, null);
  // Another shop can do none of it.
  const b = await x.s.owner('b@example.com', { shop: 'B', website: 'b.example' }); for (const at of [b.at(`/requests/${o.id}/pay`), x.o.at(`/requests/${o.id}/pay`)]) assert.equal((await b.post(at, { act: 'paid' })).status, 404); assert.equal(last(x).paid_at, null);
  // The table for Excel tells it too.
  await pay('paid'); assert.equal((await x.o.get(x.o.at('/requests/table'))).status, 200);
});

test('the summary: products, delivery, total, paid or not, and nothing about the customer', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await setWays(x); await areas(x, [{ name: 'Bole', fee: '150' }]);
  const o = await one(x, { total: 105000, goes: String(x.db.get('SELECT id FROM areas').id), note: 'call me first', name: 'Sara Tadesse' }); await move(x, o, 'confirmed'); const { token } = last(x), who = x.s.browser(), at = `/r/${token}`;
  const r = await who.get(at); assert.equal(r.status, 200); for (const has of [/2 × Clay pot, small/, /900 birr/, /Bole/, /150 birr/, /1,050 birr/, /not a tax receipt/i, /Not paid/i, /data-print/, /data-copy/]) assert.match(r.html, has);
  for (const not of ['Sara', 'Tadesse', '911234567', '234567', 'near the church', 'call me first']) assert.ok(!r.html.includes(not), not); assert.match(r.headers.get('x-robots-tag'), /noindex/); assert.equal(r.headers.get('referrer-policy'), 'same-origin', 'with no-referrer, a browser would send the form without saying where it comes from, and it would be refused'); assert.match(r.html, /noindex/);
  for (const l of Object.keys(STRINGS)) { const p = await who.get(`${at}?lang=${l}`); assert.equal(p.status, 200, l); assert.ok(p.html.includes(pw(l).noTax.split("'")[0].slice(0, 12)), l); assert.match(p.html, new RegExp(`<html lang="${l}"`)); assert.doesNotMatch(p.html, /undefined|\{1\}|\[object/); }
  for (const bad of ['x', 'a'.repeat(24), `${token}x`, token.slice(0, -1), `${token.slice(0, -1)}%00`, '..%2f..%2fapp']) assert.ok([400, 404].includes((await who.get(`/r/${bad}`)).status), bad);
  // The customer types the number of the payment. The shop hears of it, and nothing is paid by it.
  const post = (ref, h) => who.raw(at, { ref }, h); x.s.world.calls.length = 0; assert.equal((await post('FT25361ABCD9')).status, 303); assert.equal(last(x).ref, 'FT25361ABCD9'); assert.equal(last(x).paid_at, null); assert.match((await who.get(at)).html, /FT25361ABCD9/); const m = (await x.s.mails()).at(-1); assert.match(m.subject, /says that request \d+ is paid/); assert.match(m.text, /can't check a payment/);
  assert.match((await x.o.get(x.o.at('/requests?show=confirmed'))).html, /FT25361ABCD9/);
  for (const ref of ['1234', '4111 1111 1111 1111', 'my pin is 4321', 'OTP 88213', 'PIN1234', 'pin_1234', 'የሚስጥር ቁጥር 1234', 'lakkoofsa icciitii 1234', '4111x1111x1111x1111', 'evil.com/login1', '4111 1111 1111 1111 1227', '<script>alert(1)</script>9', '', 'hello']) { const e = await post(ref); assert.equal(e.status, 422, ref); assert.equal(last(x).ref, 'FT25361ABCD9'); assert.doesNotMatch(e.html, /<script>alert/); if (/\d{4}/.test(ref) && !/[<.]/.test(ref)) assert.ok(!e.html.includes(`value="${ref}"`), `${ref} is not shown again`); }
  assert.ok([400, 403].includes((await post('FT25361ZZZZ9', { origin: 'https://evil.example' })).status)); assert.equal(last(x).ref, 'FT25361ABCD9');
  for (let i = 0; i < 12; i++) await post(`FT25361AAAA${i}`); assert.equal((await post('FT25361BBBB1')).status, 429);
  await x.o.post(x.o.at(`/requests/${o.id}/pay`), { act: 'paid' }); const done = (await who.get(at)).html; assert.match(done, />Paid</); assert.doesNotMatch(done, /1000 1234|name="ref"/, 'once paid, the details are gone from it'); const ref = last(x).ref; x.s.clock.t += 2 * 3600000; await post('FT25361CCCC1'); assert.equal(last(x).ref, ref);
  // The customer asks the shop to delete what they left: the number of the payment goes too.
  x.db.run('UPDATE sessions SET expires_at=?', x.s.clock.t + 1e10); await x.o.post(x.o.at(`/requests/${o.id}/forget`)); assert.equal(last(x).ref, ''); assert.ok([200, 404].includes((await who.get(at)).status));
});

test('the numbers of payments that telebirr and the banks write are taken, and secrets are not', () => {
  for (const good of ['BLK4X9ZQ2T', 'FT25361ABCD9', 'FT25361ABCD9\\BNK'.replace('\\', '/'), 'CIL8A1B2C3', '120250361234567', 'TT 2536 1XYZ', '፻'.length ? 'DGB3K5' : '']) assert.deepEqual(readRef(good), { ref: good }, good);
  for (const bad of ['123456', '9876', '4111111111111111', 'PIN 123456', 'ኮድ 123456', 'otp: 778899']) assert.deepEqual(readRef(bad), { error: 'secret' }, bad); for (const bad of ['', 'paid', 'yes I paid it', 'ABCDEF', 'a'.repeat(50)]) assert.equal(readRef(bad).error, 'badRef', bad);
});

test('in the chat box, the delivery is picked, the total counts it, and an address is asked for only when it goes somewhere', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await setWays(x); await areas(x, [{ name: 'Bole', fee: '150', from: '1000' }, { name: 'Adama', no: true }], { pickup: 'yes' });
  const p = await openOrders(x.s, x.o.shop()); t.after(() => p.window.close()); p.press('See products and order'); await p.until(() => p.$('.pan h2'), 'the list');
  const plus = p.$$('.step button').find((b) => b.textContent === '+' && b.getAttribute('aria-label').includes('small')); p.click(plus); p.click(plus); p.click(p.$('.sum .go')); await p.until(() => p.$('#f-goes'), 'the form');
  const go = p.$('#f-goes'), pick = (v) => { go.value = v; go.dispatchEvent(new p.window.Event('input', { bubbles: true })); }; assert.deepEqual([...go.options].map((o) => o.textContent).slice(1).map((s) => s.replace(/\s+/g, ' ')), ['Bole: 150 birr, free from 1,000 birr', p.$$('#f-goes option')[2].textContent, p.$$('#f-goes option')[3].textContent]);
  const bole = String(x.db.get("SELECT id FROM areas WHERE name='Bole'").id); pick(bole); assert.match(p.$('.pan').textContent, /1,050 birr/); pick('pickup'); assert.equal(p.$('#f-place').closest('[hidden]') !== null, true); assert.doesNotMatch(p.$('.pan').textContent, /1,050 birr/); pick(bole);
  p.type('name', 'Sara'); p.type('phone', '0911234567'); p.type('place', 'Bole road'); p.submit(p.$('.pan form')); await p.until(() => p.$('.m.order'), 'sent'); assert.equal(last(x).total, 105000); assert.equal(last(x).goes, 'area');
  await move(x, last(x), 'confirmed'); p.click(p.$$('.acts button').at(-1)); await p.until(() => p.$('.pan .tag.confirmed'), 'my requests'); const link = p.$('.pan a[href*="/r/"]'); assert.ok(link, 'a link to the summary'); assert.match(link.rel, /noopener/);
});

test('in Telegram: the place, the fee, how to pay, the number of the payment, and "It is paid" for the owner', async (t) => {
  const x = await bot(t); await two(x); await x.on('order'); await setWays(x); await areas(x, [{ name: 'Bole', fee: '150' }], { pickup: 'yes' });
  const code = (await x.o.get(x.o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`);
  await x.write(5, 'See products and order'); await x.press(5, `c:add:${x.kind('Clay pot, small').id}`); let [m] = await x.press(5, 'c:go'); const bole = x.db.get('SELECT id FROM areas').id;
  assert.ok(keys(m).includes(`c:goes:${bole}`), JSON.stringify(keys(m))); assert.ok(keys(m).includes('c:goes:pickup')); assert.match(JSON.stringify(m.reply_markup), /Bole: 150 birr/);
  await x.press(5, `c:goes:${bole}`); await x.write(5, 'Sara'); await x.write(5, '0911 23 45 67'); [m] = await x.write(5, 'Bole, blue door'); assert.match(m.text, /Bole: 150 birr/); assert.match(m.text, /600 birr/);
  const k = x.g.sent.length; await x.press(5, 'c:send'); await x.s.app.bots.idle(); assert.equal(last(x).total, 60000); const note = x.g.sent.slice(k).find((y) => String(y.chat_id) === '999'); assert.match(note.text, /Bole/);
  await x.press(999, `o:c:${last(x).id}`); await x.s.app.bots.idle(); const how = x.g.sent.filter((y) => String(y.chat_id) === '5').at(-1).text; assert.match(how, /600 birr/); assert.match(how, /1000 1234 5678 9/); assert.ok(how.includes(`/r/${last(x).token}`));
  const n = x.g.sent.length; await x.s.browser().raw(`/r/${last(x).token}`, { ref: 'FT25361ABCD9' }); await x.s.app.bots.idle(); const hears = x.g.sent.slice(n).find((y) => String(y.chat_id) === '999'); assert.match(hears.text, /FT25361ABCD9/); assert.match(hears.text, /your own account first/); assert.ok(keys(hears).includes(`o:p:${last(x).id}`));
  // Only the owner's own chat can mark it, and only once.
  await x.press(5, `o:p:${last(x).id}`); assert.equal(last(x).paid_at, null); const told = () => said(x).filter((y) => /has got your payment/.test(y)).length, was = told(); await x.press(999, `o:p:${last(x).id}`); await x.press(999, `o:p:${last(x).id}`); assert.ok(last(x).paid_at); assert.equal(told(), was + 1);
});

test('an older version of the app opens the new data, takes orders in it, and the new one goes on', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await setWays(x); const o = await one(x); await move(x, o, 'confirmed');
  // What the version before this one writes: none of the new columns.
  x.db.run("INSERT INTO orders(shop_id,chat_id,number,idem,kind,name,phone,place,note,day,time,nights,people,total,open_price,currency,lang,asked,created_at,changed_at) SELECT shop_id,chat_id,number+1,'oldversionoldversion','order',name,phone,place,note,day,time,nights,people,total,open_price,currency,lang,asked,created_at,changed_at FROM orders WHERE id=?", o.id);
  const n = last(x); assert.equal(n.goes, ''); assert.equal(n.pay, ''); await move(x, n, 'confirmed'); assert.match(said(x).at(-1), /900 birr/); assert.equal((await x.o.get(x.o.at('/requests?show=confirmed'))).status, 200);
  const sql = fs.readFileSync(new URL('../src/db.js', import.meta.url), 'utf8'); assert.doesNotMatch(sql.slice(sql.indexOf('// 20:')), /DROP|RENAME/);
});

test('the pages say what is true: an emptied line is removed, the state has its color, and a sent number is not asked for again', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); assert.match((await x.o.get(x.o.at('/pay'))).html, /Customers now read nothing about how to pay/); await setWays(x); assert.doesNotMatch((await x.o.get(x.o.at('/pay'))).html, /Customers now read nothing/);
  await areas(x, [{ name: 'Bole', fee: '150', from: '1000' }, { name: 'Megenagna', fee: '200' }]); const [bole, mek] = x.db.all('SELECT * FROM areas ORDER BY id');
  assert.equal((await areas(x, [{ id: bole.id, name: '', fee: '150', from: '1000' }, { id: mek.id, name: 'Megenagna', fee: '200' }])).status, 303); assert.deepEqual(x.db.all('SELECT name FROM areas').map((a) => a.name), ['Megenagna']);
  assert.equal((await areas(x, [{ name: '', fee: '150' }])).status, 422, 'a new line with a price and no name is still a mistake');
  await areas(x, [{ id: mek.id, name: '' }]); const o = await one(x); await move(x, o, 'confirmed'); const at = `/r/${last(x).token}`, v = x.s.browser(); let p = (await v.get(at)).html; assert.match(p, /class="tag planned">[^<]*(Not paid|not paid)/); assert.match(p, /You have paid\?/);
  await v.raw(at, { ref: 'FT25361ABCD9' }); p = (await v.get(at)).html; assert.match(p, /Is the number wrong\? Write the right one/); assert.doesNotMatch(p, /You have paid\?|class="go"/);
  assert.match((await v.get('/r/aaaaaaaaaaaaaaaaaaaaaaaa?lang=ar')).html, /<main class="slip" dir="rtl"/);
});

test('an amount that is less than the goods, or no number at all, is asked for again with what was typed, and nothing goes out', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await setWays(x); await areas(x, [{ name: 'Adama', fee: '' }]); const far = x.db.get('SELECT id FROM areas').id;
  const o = await one(x, { goes: String(far) }); let r = await move(x, o, 'confirmed'); assert.match(r.location || r.headers.get('location'), new RegExp(`ok=needamount#r${o.id}$`));
  let p = (await x.o.get(x.o.at('/requests?show=confirmed'))).html; assert.match(p, /Everything to pay, goods and delivery together, in birr/); assert.match(p, /So far it is/); assert.match(p, /you say the price/); assert.doesNotMatch(p, /The shop tells you the price/i);
  const n = said(x).length, ask = (more) => x.o.post(x.o.at(`/requests/${o.id}/pay`), { act: 'ask', ...more });
  for (const [amount, ok] of [['200', 'lowamount'], ['200 or 300', 'badamount'], ['0', 'badamount']]) { r = await ask({ amount }); const to = r.headers.get('location'); assert.ok(to.includes(`ok=${ok}`), to); p = (await x.o.get(to.split('#')[0])).html; assert.ok(p.includes(`value="${amount}"`), amount); assert.match(p, /Nothing was sent/); assert.match(p, /aria-invalid="true"/); assert.equal(said(x).length, n); assert.equal(last(x).due, null); }
  await ask({ amount: '1100' }); assert.equal(last(x).due, 110000); await ask({ amount: '800', sure: 'yes' }); assert.equal(last(x).due, 80000, 'a discount is the shop\'s to give');
});

test('a request that was cancelled after the customer paid: both sides read what to do', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); await setWays(x); const o = await one(x); await move(x, o, 'confirmed'); const at = `/r/${last(x).token}`, v = x.s.browser(); await v.raw(at, { ref: 'FT25361ABCD9' }); await move(x, last(x), 'cancelled');
  const mine = (await x.o.get(x.o.at('/requests?show=finished'))).html; assert.match(mine, /FT25361ABCD9/); assert.match(mine, /If the money came, give it back/);
  for (const [l, re] of [['en', /ask the shop for your money back/], ['am', /ገንዘብዎን እንዲመልስልዎት/], ['om', /maallaqa keessan akka isinii deebisu/]]) assert.match((await v.get(`${at}?lang=${l}`)).html, re);
});
