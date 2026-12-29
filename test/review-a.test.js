// What a strict look at orders, bookings, holidays, pasted price lists and helpers in Telegram found. Each of these was wrong once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bot, keys, shop, two } from './shop.js';
import { BOOK } from '../src/book-words.js';
import { ow } from '../src/order-words.js';
import { ownMatter } from '../src/own-matter.js';
import { joinList } from '../src/price-list.js';

const ENV = { app: { env: { TRUST_PROXY_HOPS: '1' } } }, MON = '2026-12-28', TUE = '2026-12-22', WED = '2026-12-23', THU = '2026-12-24', WEEK = Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((d) => [[`from${d}`, '09:00'], [`to${d}`, '12:00']]));
const last = (x) => x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1'), page = async (x, p) => (await x.o.get(x.o.at(p))).html, setup = (x, more) => x.o.post(x.o.at('/bookings/setup'), { ...WEEK, minutes: '60', places: '1', ...more });
let ip = 0; const book = (x, v = {}) => x.order({ kind: 'visit', currency: undefined, day: TUE, time: '09:00', lines: [], phone: `09110${String(++ip).padStart(5, '0')}`, place: '', ...v }, { ip: `10.7.0.${ip}` });
const save = (x, rows) => x.o.post(x.o.at('/products/save'), { on: rows.map((_, i) => String(i)), n: rows.map((r) => r[0]), k: rows.map((r) => r[1] || ''), p: rows.map((r) => r[2] ?? ''), u: rows.map((r) => r[3] || ''), a: rows.map(() => ''), s: rows.map((_, i) => String(i)) });
const prices = (x) => x.db.all('SELECT p.name, k.name kind, k.price, p.unit FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? ORDER BY p.id, k.place, k.id', x.o.shopId).map((k) => `${k.name}${k.kind && `, ${k.kind}`}${k.unit && ` (${k.unit})`}: ${k.price / 100}`);
const away = (x) => x.db.all("SELECT body FROM facts WHERE topic='Days when we are closed' ORDER BY id").map((f) => f.body), PAGE = { listed: 'no', line: 'Hi', phone: '', place: 'Bole', shown: ['hours', 'place'], from1: '09:00', to1: '18:00' };
const own = async (x) => x.write(999, `/start ${/start=(owner_[\w-]+)/.exec(await page(x, '/telegram'))[1]}`), help = async (x, id) => x.write(id, `/start ${/start=(helper_[\w-]+)/.exec((await x.o.post(x.o.at('/telegram/helper'))).html)[1]}`);

test('a booking that the shop moved before its first email went out: the owner hears that the customer cancels it', async (t) => {
  const x = await shop(t, ENV); await x.add({ name: 'Haircut', kprice: '300' }); await setup(x); const r = await book(x); await x.o.post(x.o.at(`/requests/${last(x).id}/time`), { day: WED, time: '09:00' }); assert.equal(last(x).mailed_at, null); const n = (await x.s.mails()).length;
  await x.s.widget(x.o.shop(), 'take-back', { chat: r.data.chat, id: last(x).id, lang: 'en' }); assert.equal(last(x).status, 'cancelled'); assert.match((await x.s.mails()).slice(n).map((m) => m.subject).join(), /a customer cancelled request 101/);
});
test('an emoji at the end of a shortened shop name does not break the page of requests', async (t) => {
  const x = await shop(t, ENV); await two(x); await x.on('order'); x.db.run('UPDATE shops SET name=? WHERE id=?', `${'A'.repeat(58)}😀 shop`, x.o.shopId); await x.order({ lines: [{ kind: x.kind('Coffee').id, count: 1 }], total: 80050 }); await x.o.post(x.o.at(`/requests/${last(x).id}`), { from: 'new', to: 'confirmed' });
  const r = await x.o.get(x.o.at('/requests?show=confirmed')); assert.equal(r.status, 200); assert.match(r.html, /href="sms:/);
});
test('Home does not ask to give money back to somebody who did not come', async (t) => {
  const x = await shop(t, ENV); await x.on('visit'); await book(x); x.db.run("UPDATE orders SET status='cancelled', paid_at=4, due=30000"); assert.match(await page(x, ''), /One cancelled request was paid/); x.db.run('UPDATE orders SET missed_at=5'); assert.doesNotMatch(await page(x, ''), /cancelled request was paid/);
});

test('a holiday closes the days also for a shop that takes any time, and for times that are set up later', async (t) => {
  const x = await shop(t, ENV); await x.add({ name: 'Room', kprice: '900' }); await x.on('visit', 'stay'); await x.o.post(x.o.at('/closed'), { from: TUE, to: WED }); let r = await book(x); assert.equal(r.status, 422); assert.equal(r.data.error, BOOK.en.shutDay); assert.equal((await book(x, { lang: 'am' })).data.error, BOOK.am.shutDay);
  assert.equal((await book(x, { kind: 'stay', time: undefined, day: '2026-12-21', nights: 2 })).status, 422, 'one of the nights'); assert.equal((await book(x, { kind: 'stay', time: undefined, day: '2026-12-21', nights: 1 })).status, 200); assert.equal((await book(x, { day: THU })).status, 200);
  // The owner can't move somebody there by mistake either, and reads why.
  r = await x.o.post(x.o.at(`/requests/${last(x).id}/time`), { day: WED, time: '10:00' }); assert.equal(r.status, 422); assert.match(r.html, /You are closed for a holiday then/);
  await setup(x); assert.deepEqual(x.s.app.bookings.times(x.o.shop(), x.s.app.bookings.get(x.o.shopId), WED, 60), []); assert.equal((await book(x, { day: WED })).status, 422);
  await x.o.post(x.o.at('/closed/over')); assert.equal((await book(x, { day: WED })).status, 200);
  for (const w of Object.values(BOOK)) assert.ok(w.shutDay);
});
test('Telegram offers no day of the holiday', async (t) => {
  const x = await bot(t, ENV); await x.on('visit'); await x.o.post(x.o.at('/closed'), { from: TUE, to: '2027-01-10' });
  const r = await x.write(5, ow('en').visit), days = keys(r.at(-1)).filter((k) => /^c:day:/.test(k)); assert.equal(days.length, 14); assert.equal(days[0], 'c:day:2026-12-21'); assert.equal(days[1], 'c:day:2027-01-11');
});
test('a full list of days off loses none of them to a holiday', async (t) => {
  const x = await shop(t, ENV); await setup(x, { off_from: Array.from({ length: 20 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`), off_to: Array(20).fill('') }); await x.o.post(x.o.at('/closed'), { from: TUE, to: '' });
  const b = x.s.app.bookings.get(x.o.shopId); assert.equal(b.off.length, 20); assert.equal(b.off[0].from, '2027-01-01'); assert.deepEqual(x.s.app.bookings.times(x.o.shop(), b, TUE, 60), []); await x.o.post(x.o.at('/closed/over')); assert.equal(x.s.app.bookings.get(x.o.shopId).off.length, 20);
});
test('what the owner wrote about closed days stays, also inside the fact of the app', async (t) => {
  const x = await shop(t, ENV), OWN = 'We are closed on Sundays and on Meskel.'; await x.o.post(x.o.at('/facts'), { topic: 'Days when we are closed', body: OWN }); assert.deepEqual(away(x), [OWN]);
  await x.o.post(x.o.at('/closed'), { from: TUE, to: WED }); assert.deepEqual(away(x), [OWN, 'We are closed from December 22, 2026 to December 23, 2026.']);
  x.db.run("UPDATE facts SET body=body||' Call 0911 for a repair.' WHERE body LIKE '%December 22%'"); await x.o.post(x.o.at('/closed'), { from: THU, to: '' }); assert.deepEqual(away(x), [OWN, 'We are closed on December 24, 2026. Call 0911 for a repair.']); await x.o.post(x.o.at('/closed/over')); assert.deepEqual(away(x), [OWN, 'Call 0911 for a repair.']);
  // Under another subject the sentence is still the one of the app.
  await x.o.post(x.o.at('/closed'), { from: TUE, to: '' }); x.db.run("UPDATE facts SET topic='Christmas' WHERE body='We are closed on December 22, 2026.'"); await x.o.post(x.o.at('/closed/over')); assert.equal(x.db.get("SELECT count(*) n FROM facts WHERE topic='Christmas'").n, 0);
});
test('closed days that are changed on the page are changed everywhere, and "We are open after all" leaves no old fact', async (t) => {
  const x = await shop(t, ENV); await setup(x); await x.o.post(x.o.at('/closed'), { from: TUE, to: WED }); assert.match(await page(x, '/page'), /name="closed_from" type="date" value="2026-12-22"/, 'a new page begins with them'); await x.o.post(x.o.at('/page'), { ...PAGE, closed_from: TUE, closed_to: WED });
  await x.o.post(x.o.at('/page'), { ...PAGE, closed_from: TUE, closed_to: '2026-12-26' }); assert.deepEqual(away(x), ['We are closed from December 22, 2026 to December 26, 2026.']); assert.equal(x.s.app.holidays.kept(x.o.shop()).to, '2026-12-26'); assert.equal((await book(x, { day: THU })).status, 422);
  await x.o.post(x.o.at('/page'), PAGE); assert.deepEqual(away(x), []); assert.equal(x.s.app.holidays.kept(x.o.shop()), null); assert.equal((await book(x, { day: THU })).status, 200);
  // Two facts from the check of the page go together.
  await x.o.post(x.o.at('/closed'), { from: MON, to: '' }); x.db.run("INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,'Days when we are closed','We are closed from December 28, 2026 to December 30, 2026.',1,1)", x.o.shopId); await x.o.post(x.o.at('/closed/over')); assert.deepEqual(away(x), []);
  // Other days that stand on the page already are not replaced without a word.
  await x.o.post(x.o.at('/page'), { ...PAGE, closed_from: '2027-01-05', closed_to: '' }); assert.match(await page(x, '/closed'), /already says that you are closed: Tue, January 5, 2027/); await x.o.post(x.o.at('/closed'), { from: MON, to: '' }); assert.doesNotMatch(await page(x, '/closed'), /already says that you are closed/);
});

test('a price list finds a size that is written in one piece with the name, and the other way round', async (t) => {
  const x = await shop(t); await save(x, [['Clay pot', 'small', '450'], ['Clay pot', 'large', '700'], ['Tea cup, blue', '', '60']]); await save(x, [['Clay pot, small', '', '500'], ['Tea cup', 'blue', '70'], ['Tea cup', 'red', '80']]);
  assert.deepEqual(prices(x), ['Clay pot, small: 500', 'Clay pot, large: 700', 'Tea cup, blue: 70', 'Tea cup, red: 80']);
});
test('a price list gives the same in any order, and a new size takes no name from a plain product that the list still has', async (t) => {
  for (const rows of [[['Haircut', '', '350'], ['Haircut', 'women', '500']], [['Haircut', 'women', '500'], ['Haircut', '', '350']]]) { const x = await shop(t); await save(x, [['Haircut', '', '300']]); assert.equal((await save(x, rows)).status, 303); assert.deepEqual(prices(x), ['Haircut: 350', 'Haircut, women: 500']); }
  const x = await shop(t); await save(x, [['Mat', '', '900']]); const h = (await x.o.post(x.o.at('/products/many'), { list: 'Mat (round) - 950 birr' })).html; assert.match(h, /Changes your price from 900 birr to 950 birr\. Your “Mat” becomes “Mat, round”\./);
});
test('units in a price list: kilo is kg, one size does not change the others, and the same line twice adds nothing', () => {
  const p = (name, unit, ...kinds) => ({ id: 1, name, unit, about: '', kinds: kinds.map(([k, price], i) => ({ id: i + 1, name: k, price, stock: 1 })) }), line = (name, price, unit = '', kind = '') => ({ name, kind, price, unit, about: '', stock: 1 });
  for (const [a, b] of [['kg', 'kilo'], ['ኪሎ', 'በኪሎ'], ['kiiloo', 'Kg'], ['litre', 'L'], ['each', 'piece']]) { const j = joinList([p('Coffee', a, ['', 800])], [line('Coffee', 900, b)]); assert.deepEqual(j.fresh, [], `${a} and ${b}`); assert.deepEqual([j.changed[0].kinds[0].price, j.changed[0].unit], [900, a]); }
  assert.equal(joinList([p('Coffee', 'kg', ['', 800])], [line('Coffee', 25, 'cup')]).fresh.length, 1); assert.equal(joinList([p('Coffee', 'kg', ['', 800])], [line('Coffee', 25, 'each')]).fresh.length, 1);
  const two = p('Coffee', '', ['whole', 800], ['ground', 900]); assert.equal(joinList([two], [line('Coffee', 1000, 'kg', 'ground')]).changed[0].unit, ''); assert.equal(joinList([two], [line('Coffee', 1000, 'kg', 'ground'), line('Coffee', 800, 'kg', 'whole')]).changed[0].unit, 'kg');
  const j = joinList([p('Mat', '', ['', 900])], [line('Mat', 950), line('Mat', 950), line('Mat', null)]); assert.deepEqual(j.fresh, []); assert.equal(j.changed[0].kinds[0].price, 950);
});

test('somebody who helps in Telegram gets no links into the app, and still reaches their own order', async (t) => {
  const x = await bot(t, ENV); await two(x); await x.on('order'); await own(x); await x.write(5, ow('en').order); await x.press(5, `c:add:${x.kind('Clay pot, small').id}`); await x.press(5, 'c:go'); for (const w of ['Abel', '0922334455', 'Bole']) await x.write(5, w); await x.press(5, 'c:send'); const mine = last(x); await help(x, 5);
  await x.o.post(x.o.at(`/requests/${mine.id}`), { from: 'new', to: 'confirmed' }); await x.s.app.bots.send(); const r = await x.press(5, `c:ask:${mine.id}`); assert.match(r[0].text, /You asked the shop to cancel request 101/); assert.ok(last(x).wish_at); await x.press(6, `c:ask:${mine.id}`);
  await x.order({ lines: [{ kind: x.kind('Coffee').id, count: 1 }], total: 80050 }); await x.s.app.bots.idle(); const web = last(x); await x.press(5, `o:c:${web.id}`); assert.match(x.g.edits.at(-1).text, /^Confirmed\. The customer reads it in the chat box when they open it again\.\n/); assert.doesNotMatch(x.g.edits.at(-1).text, /\/app\/s\//); await x.press(999, `o:c:${web.id}`); assert.match(x.g.edits.at(-1).text, /send it by SMS too: http\S+\/requests\?show=confirmed/);
});
test('the guide says how to take a helper away from Telegram', async (t) => {
  const x = await shop(t); for (const g of Object.keys((await import('../src/pages/guides.js')).GUIDES)) { const h = (await x.o.get(`/guides/${g}`)).html; if (/A helper should not get in/.test(h)) { assert.match(h, /press <b>Remove<\/b> beside their name/); return; } } assert.fail('no such guide');
});
test('a question about ordering five of something is a question of everybody', () => {
  for (const s of ['Can I order 5 cups for tomorrow?', 'How long does an order of 20 chairs take?', 'Do I pay when I order 2 kg?']) assert.equal(ownMatter(s), false, s); for (const s of ['order 104 did not come', 'Where is booking #212?']) assert.equal(ownMatter(s), true, s);
});
