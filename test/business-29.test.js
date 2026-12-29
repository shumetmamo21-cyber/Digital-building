// A new price list on top of an old one, a reply for one person only, people who help in Telegram, a holiday told once, and what stands on Home.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bot, keys, shop } from './shop.js';
import { openDb } from '../src/db.js';
import { joinList } from '../src/price-list.js';
import { ownMatter } from '../src/own-matter.js';

const DAY = 86400000, WEEK = Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((d) => [[`from${d}`, '09:00'], [`to${d}`, '12:00']]));
const topic = (x, t) => x.db.get('SELECT * FROM facts WHERE topic=?', t), own = async (x) => { const code = (await x.o.get(x.o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`); };
const page = async (x, p) => (await x.o.get(x.o.at(p))).html, to = (r) => r.headers.get('location');
const prices = (x) => x.db.all('SELECT p.name, k.name kind, k.price, k.stock, p.unit FROM kinds k JOIN products p ON p.id=k.product_id ORDER BY p.id, k.place, k.id').map((k) => `${k.name}${k.kind && `, ${k.kind}`}${k.unit && ` (${k.unit})`}: ${k.price === null ? '-' : k.price / 100}${k.stock ? '' : ' gone'}`);
const save = (x, rows, extra = {}) => x.o.post(x.o.at('/products/save'), { on: rows.map((_, i) => String(i)), n: rows.map((r) => r[0]), k: rows.map((r) => r[1] || ''), p: rows.map((r) => r[2] ?? ''), u: rows.map((r) => r[3] || ''), a: rows.map(() => ''), s: rows.map((_, i) => String(i)), ...extra });

test('a new price list changes the products that are there, and never adds one twice', async (t) => {
  const x = await shop(t); await save(x, [['Clay pot', 'small', '450'], ['Clay pot', 'large', '700'], ['Coffee', '', '800', 'kg'], ['Cup', '', '60'], ['Mat', '', '900']]);
  const ids = x.db.all('SELECT id FROM kinds ORDER BY id').map((k) => k.id), facts = () => x.db.get('SELECT count(*) n FROM facts WHERE kind_id IS NOT NULL').n; assert.equal(facts(), 5); x.db.run("UPDATE kinds SET stock=0 WHERE product_id=(SELECT id FROM products WHERE name='Mat')");
  // The page says what each line does before anything is saved.
  let r = await x.o.post(x.o.at('/products/many'), { list: 'clay  pot (Small) - 500 birr\nCoffee - 800 birr\nMat - 950 birr\nClay pot (medium) - 600 birr\nSpoon - 30 birr' });
  assert.match(r.html, /Changes your price from 450 birr to 500 birr/); assert.match(r.html, /You have this already, with the same price/); assert.match(r.html, /Changes your price from 900 birr to 950 birr/); assert.match(r.html, /A new size or kind of a product that you have/); assert.equal(r.html.split('small does').length, 5, 'nothing is said about a new one'); assert.equal(prices(x)[0], 'Clay pot, small: 450');
  assert.doesNotMatch(r.html, /name="s" value="2" checked/, 'what is sold out stays sold out');
  assert.equal(to(await save(x, [['clay  pot', 'Small', '500'], ['Coffee', '', '800'], ['Mat', '', '950'], ['Clay pot', 'medium', '600'], ['Spoon', '', '30']], { s: ['0', '1', '3', '4'] })), x.o.at('/products?ok=saved'));
  assert.deepEqual(prices(x), ['Clay pot, small: 500', 'Clay pot, large: 700', 'Clay pot, medium: 600', 'Coffee (kg): 800', 'Cup: 60', 'Mat: 950 gone', 'Spoon: 30']);
  assert.deepEqual(x.db.all('SELECT id FROM kinds ORDER BY id').map((k) => k.id).slice(0, 5), ids, 'each keeps its number, and so its requests and its fact'); assert.equal(facts(), 7); assert.match(x.fact('Clay pot, small').body, /500 birr/);
  // The same list again changes nothing.
  const before = prices(x); await save(x, [['Clay pot', 'small', '500'], ['Spoon', '', '30']]); assert.deepEqual(prices(x), before);
  // Without a price, the old one stays.
  r = await x.o.post(x.o.at('/products/many'), { list: 'Cup\nSpoon - 35 birr' }); assert.match(r.html, /The price stays 60 birr/); await save(x, [['Cup', '', '']]); assert.ok(prices(x).includes('Cup: 60'));
  // One price for a thing with several sizes can't be placed, so the owner is asked.
  r = await save(x, [['Clay pot', '', '550']]); assert.equal(r.status, 422); assert.match(r.html, /has several sizes or kinds/); assert.match(r.html, /small, large, medium/); assert.deepEqual(prices(x), before);
  // A thing without sizes that gets some.
  await save(x, [['Mat', 'round', '950'], ['Mat', 'square', '990']]); assert.deepEqual(prices(x).filter((p) => /^Mat/.test(p)), ['Mat, round: 950', 'Mat, square: 990']);
  // Per kg and per cup are two things.
  await save(x, [['Coffee', '', '25', 'cup']]); assert.deepEqual(prices(x).filter((p) => /^Coffee/.test(p)), ['Coffee (kg): 800', 'Coffee (cup): 25']);
  // One by one it is the same: no second product with another price.
  r = await x.o.post(x.o.at('/products/new'), { name: 'SPOON', kid: '', kprice: '40', kstock: '0', do: 'save' }); assert.equal(r.status, 422); assert.match(r.html, /“SPOON” already/); assert.equal(x.db.get("SELECT count(*) n FROM products WHERE name='SPOON'").n, 0);
});
test('a price list with two products that already stand there twice sets both, and Amharic and Oromo names are found', () => {
  const have = [{ id: 1, name: 'ጀበና', unit: '', about: '', kinds: [{ id: 1, name: '', price: 100, stock: 1 }] }, { id: 2, name: 'ጀበና', unit: '', about: '', kinds: [{ id: 2, name: '', price: 200, stock: 1 }] }, { id: 3, name: "Bu’aa", unit: '', about: 'x', kinds: [{ id: 3, name: '', price: 5, stock: 1 }] }];
  const line = (name, price, kind = '') => ({ name, kind, price, unit: '', about: '', stock: 1 });
  const j = joinList(have, [line('ጀበና', 300), line("bu'aa", 6)]); assert.deepEqual(j.changed.map((p) => [p.id, p.kinds[0].price, p.about]), [[1, 300, ''], [2, 300, ''], [3, 6, 'x']]); assert.deepEqual(j.fresh, []); assert.equal(have[0].kinds[0].price, 100, 'the ones that came in stay untouched');
  // The same line twice in one list stays a second product, as before.
  assert.equal(joinList(have, [line("bu'aa", 6), line("bu'aa", 7)]).fresh.length, 1); assert.deepEqual(joinList([], [line('A', 1), line('A', 2)]).fresh.length, 2);
});
test('a list for an existing product counts once against the room of the plan', async (t) => {
  const x = await shop(t), names = Array.from({ length: 100 }, (_, i) => [`Thing ${i}`, '', '10']); await save(x, names); const all = x.db.get('SELECT count(*) n FROM facts').n; const r = await save(x, names.map(([a]) => [a, '', '11'])); assert.equal(r.status, 303); assert.equal(x.db.get('SELECT count(*) n FROM facts').n, all); assert.match(x.fact('Thing 7').body, /11 birr/);
});

test('a reply about one customer’s own matter is not made a fact by itself', async (t) => {
  for (const s of ['Where is my order?', 'I paid yesterday but got nothing', 'Can I get my money back?', 'please call me', 'order 104 did not come', 'Has my booking been moved?', 'ትዕዛዜ የት ደረሰ?', 'ከፍያለሁ ግን አልደረሰኝም', 'Ajajni koo eessa jira? ajaja koo', 'qarshii koo naaf deebisaa', 'أين طلبي؟', '¿Dónde está mi pedido?', 'Où est ma commande ?', 'Onde está meu pedido?', 'Wo ist meine Bestellung?', 'I’ve already paid']) assert.equal(ownMatter(s), true, s);
  for (const s of ['Do you deliver to Adama?', 'How much is a clay pot?', 'Can I pay by card?', 'Do you have a money back guarantee?', 'Do you open on Sunday?', 'በቴሌብር መክፈል ይቻላል?', 'ዋጋው ስንት ነው?', 'Gatiin isaa meeqa?', 'هل تفتحون يوم الأحد؟', '¿Cuánto cuesta?', 'My child is 3, is it safe?', 'Can I order by phone?', '']) assert.equal(ownMatter(s), false, s);
  const x = await shop(t), put = (body) => x.db.run("INSERT INTO questions(shop_id,body,norm,reason,created_at) VALUES(?,?,?,'unknown',?)", x.o.shop().id, body, body.toLowerCase(), x.s.clock.t); put('Where is my parcel?'); put('Do you sell mats?');
  const h = await page(x, '/questions'), box = (q) => h.split(`>${q}</h3>`)[1].split('</li>')[0]; assert.match(box('Do you sell mats?'), /name="learn" value="yes" checked/); assert.match(box('Where is my parcel?'), /name="learn" value="yes">/); assert.match(h, /every customer who asks/);
});

test('up to three people help in Telegram: they get questions and requests, answer them, and can’t make facts', async (t) => {
  const x = await bot(t), { g, s, db, o } = x, id = o.shop().id; await own(x); const link = async () => /start=(helper_[\w-]+)/.exec((await o.post(o.at('/telegram/helper'))).html)?.[1];
  const code = await link(); assert.ok(code); let r = await x.write(501, `/start ${code}`); assert.match(r[0].text, /You now help/); assert.ok(r.some((m) => String(m.chat_id) === '999'), 'the owner hears of it');
  assert.match((await x.write(502, `/start ${code}`))[0].text, /already used/, 'a link lets one person in'); assert.match((await x.write(999, `/start ${await link()}`))[0].text, /already/);
  const old = await link(), fresh = await link(); assert.match((await x.write(502, `/start ${old}`))[0].text, /out of date/, 'a newer link makes the older one useless'); await x.write(502, `/start ${fresh}`); await x.write(503, `/start ${await link()}`);
  assert.equal(s.app.bots.helpers(id).length, 3); r = await o.post(o.at('/telegram/helper')); assert.equal(r.status, 422); assert.match(r.html, /Three people help you already/); assert.match(await page(x, '/telegram'), /P501/);
  // A question goes to all four. The first answer counts, and nobody else's.
  r = await x.write(7, 'Do you sell purple umbrellas?'); await s.app.bots.idle(); const asked = g.sent.filter((m) => /New question/.test(m.text)); assert.deepEqual(asked.map((m) => String(m.chat_id)).sort(), ['501', '502', '503', '999']);
  const notes = db.all('SELECT message_id id FROM bot_notes ORDER BY message_id').map((n) => n.id); assert.equal(notes.length, 4);
  r = await x.write(501, 'Yes, from 300 birr.', { reply_to_message: { message_id: notes[0] } }); const sent = r.find((m) => String(m.chat_id) === '501'); assert.match(sent.text, /^Sent\./); assert.equal(sent.reply_markup, undefined, 'a helper is not asked to save it as a fact'); assert.equal(db.get('SELECT reply FROM questions').reply, 'Yes, from 300 birr.');
  assert.match((await x.write(502, 'No.', { reply_to_message: { message_id: notes[1] } }))[0].text, /already answered/);
  const facts = db.get('SELECT count(*) n FROM facts').n, q = db.get('SELECT id FROM questions').id; await x.press(501, `learn:${q}`); assert.equal(db.get('SELECT count(*) n FROM facts').n, facts); await x.press(7, `learn:${q}`); assert.equal(db.get('SELECT count(*) n FROM facts').n, facts);
  // Somebody who stops, or is taken away, gets nothing more and can answer nothing.
  assert.match((await x.write(503, '/stop'))[0].text, /no longer get/); assert.equal(to(await o.post(o.at('/telegram/helper/drop'), { chat: '502' })), o.at('/telegram?ok=saved')); assert.deepEqual(s.app.bots.helpers(id).map((h) => h.chat), ['501']);
  g.sent.length = 0; await x.write(7, 'Do you repair antique clocks?'); await s.app.bots.idle(); assert.deepEqual(g.sent.filter((m) => /New question/.test(m.text)).map((m) => String(m.chat_id)).sort(), ['501', '999']);
  await x.write(502, 'I say no', { reply_to_message: { message_id: db.get('SELECT max(message_id) id FROM bot_notes').id } }); assert.equal(db.get('SELECT count(*) n FROM questions WHERE reply=?', 'I say no').n, 0);
  // The owner's own data file has the names, and the code is in no page but the one it was made for.
  const data = (await o.get('/app/account/data')).html; assert.match(data, /telegram_helpers/); assert.doesNotMatch(await page(x, '/telegram'), /helper_/);
});
test('a request in Telegram is answered by whoever is first, on their own message', async (t) => {
  const x = await bot(t), { g, s, db, o } = x; await own(x); await x.add({ name: 'Pot', kprice: '100' }); await x.on('order'); const code = /start=(helper_[\w-]+)/.exec((await o.post(o.at('/telegram/helper'))).html)[1]; await x.write(501, `/start ${code}`); g.sent.length = 0;
  await x.order({ lines: [{ kind: x.kind('Pot').id, count: 1 }], total: 10000 }); await s.app.bots.idle(); const note = g.sent.filter((m) => /New request/.test(m.text)); assert.deepEqual(note.map((m) => String(m.chat_id)).sort(), ['501', '999']);
  const id = db.get('SELECT id FROM orders').id; assert.ok(keys(note[0]).includes(`o:c:${id}`)); await x.press(7, `o:c:${id}`); assert.equal(db.get('SELECT status s FROM orders').s, 'new', 'a customer can’t press it'); await x.press(501, `o:c:${id}`); assert.equal(db.get('SELECT status s FROM orders').s, 'confirmed');
  const edit = s.world.of('telegram').filter((c) => c.path.endsWith('/editMessageText')).at(-1).body; assert.equal(String(edit.chat_id), '501');
  await x.press(999, `o:x:${id}`); assert.equal(db.get('SELECT status s FROM orders').s, 'confirmed', 'an older button changes nothing');
});

test('a holiday is told once: the chat, the page and the bookings know it, and one press takes it back everywhere', async (t) => {
  const x = await shop(t), { o, db, s } = x, id = o.shop().id; await x.add({ name: 'Haircut', kprice: '300' }); await o.post(o.at('/bookings/setup'), { ...WEEK, minutes: '60', places: '1', off_from: ['2026-12-30'], off_to: [''] });
  await o.post(o.at('/page'), { listed: 'no', line: 'Hi', phone: '', place: 'Bole', shown: ['hours', 'place'], from1: '09:00', to1: '18:00' });
  await x.order({ kind: 'visit', currency: undefined, day: '2026-12-24', time: '09:00', lines: [], place: '' });
  for (const v of [{ from: '', to: '' }, { from: '2026-12-01', to: '' }, { from: '2026-12-25', to: '2026-12-24' }, { from: '2026-12-25', to: '2029-12-24' }, { from: '2026-02-31', to: '' }]) assert.equal((await o.post(o.at('/closed'), v)).status, 422, JSON.stringify(v));
  assert.equal(db.get('SELECT count(*) n FROM holidays').n, 0);
  assert.equal(to(await o.post(o.at('/closed'), { from: '2026-12-24', to: '2026-12-26' })), o.at('/closed?ok=saved'));
  assert.equal(topic(x, 'Days when we are closed').body, 'We are closed from December 24, 2026 to December 26, 2026.'); let p = s.app.pages.get(id), b = s.app.bookings.get(id); assert.deepEqual([p.closed_from, p.closed_to, p.place], ['2026-12-24', '2026-12-26', 'Bole']); assert.deepEqual(b.off, [{ from: '2026-12-30', to: '' }, { from: '2026-12-24', to: '2026-12-26' }]); assert.deepEqual(s.app.bookings.times(o.shop(), b, '2026-12-25', 60), []); assert.equal(b.minutes, 60);
  let h = await page(x, '/closed'); assert.match(h, /1 booking is on these days/); assert.match(h, /Request 101/); assert.match(await page(x, ''), /You are closed until/); assert.doesNotMatch(await page(x, '/page'), /say the same/);
  // Other days take the place of these, and no old ones stay behind.
  await o.post(o.at('/closed'), { from: '2026-12-31', to: '' }); assert.equal(topic(x, 'Days when we are closed').body, 'We are closed on December 31, 2026.'); assert.equal(db.get("SELECT count(*) n FROM facts WHERE topic='Days when we are closed'").n, 1); assert.deepEqual(s.app.bookings.get(id).off, [{ from: '2026-12-30', to: '' }, { from: '2026-12-31', to: '' }]); assert.equal(s.app.bookings.times(o.shop(), s.app.bookings.get(id), '2026-12-25', 60).length > 0, true);
  await o.post(o.at('/closed/over')); p = s.app.pages.get(id); assert.deepEqual([p.closed_from, p.closed_to], ['', '']); assert.deepEqual(s.app.bookings.get(id).off, [{ from: '2026-12-30', to: '' }], 'a day off that was written elsewhere stays'); assert.equal(topic(x, 'Days when we are closed'), undefined); await o.post(o.at('/closed/over'));
  // A shop in Amharic gets the fact in Amharic, and it is found again.
  db.run("UPDATE shops SET language='am' WHERE id=?", id); await o.post(o.at('/closed'), { from: '2026-12-29', to: '' }); await o.post(o.at('/closed'), { from: '2027-01-07', to: '' }); const f = db.all("SELECT * FROM facts WHERE shop_id=? AND topic LIKE '%ዝግ%'", id); assert.equal(f.length, 1); assert.match(f[0].body, /ዝግ ነን።$/);
  s.clock.t += 40 * DAY; db.run('UPDATE sessions SET expires_at=?', s.clock.t + 1e10); assert.doesNotMatch(await page(x, '/closed'), /You are closed:/);
});

test('Home shows today’s bookings, payments to look for, and what was never marked as done', async (t) => {
  const x = await shop(t), { o, db, s } = x; await x.add({ name: 'Haircut', kprice: '300' }); await x.on('order', 'visit');
  await x.order({ kind: 'visit', currency: undefined, day: '2026-12-22', time: '10:00', lines: [], place: '', name: '<b>Sara</b>' }); let h = await page(x, ''); assert.doesNotMatch(h, /Today&#39;s bookings|Today's bookings/);
  s.clock.t += DAY; h = await page(x, ''); assert.match(h, /Today(&#39;|')s bookings/); assert.match(h, /&lt;b&gt;Sara/); assert.match(h, /10:00/);
  await x.order({ lines: [{ kind: x.kind('Haircut').id, count: 1 }], total: 30000 }, { ip: '10.1.1.1' }); db.run("UPDATE orders SET status='confirmed', ref='FT123' WHERE kind='order'"); assert.match(await page(x, ''), /One customer says that they paid/);
  s.clock.t += 5 * DAY; db.run('UPDATE sessions SET expires_at=?', s.clock.t + 1e10); db.run("UPDATE orders SET status='confirmed'"); assert.match(await page(x, ''), /2 confirmed requests should be over by now/);
  db.run("UPDATE orders SET status='cancelled', paid_at=1 WHERE kind='order'"); assert.match(await page(x, ''), /One cancelled request was paid/); db.run("UPDATE orders SET back_at=2 WHERE kind='order'"); h = await page(x, ''); assert.doesNotMatch(h, /cancelled request was paid/); assert.match(h, /One confirmed request should be over/);
});

test('an older database takes the helpers and holidays, and keeps its bot', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shop-app-')), 'a.db'); let db = openDb(file, 26);
  db.run("INSERT INTO accounts(id,email,pass_hash,external_id,trial_ends_at,created_at) VALUES(1,'a@example.com','x','e',1,1)"); db.run("INSERT INTO shops(id,account_id,key,name,created_at) VALUES(1,1,'k','S',1)"); db.run("INSERT INTO bots(shop_id,bot_id,username,token_enc,secret_hash,hook_url,link_code,owner_chat,created_at) VALUES(1,'1','b','t','s','u','c','999',1)"); db.close();
  db = openDb(file); assert.deepEqual({ ...db.get('SELECT owner_chat, helper_code FROM bots') }, { owner_chat: '999', helper_code: '' }); assert.equal(db.get('SELECT count(*) n FROM bot_helpers').n, 0); assert.equal(db.get('SELECT count(*) n FROM holidays').n, 0); db.close();
});
