// What a strict review of products and requests found, and what no test had held in place until then.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fakeS3 } from './fake-s3.js';
import { scriptedAi } from './helpers.js';
import { IDEM, bot, keys, shop, two } from './shop.js';
import { fill, ow } from '../src/order-words.js';
import { hasCard } from '../src/orders.js';
import { grouped, readList, readPrice } from '../src/products.js';
import { readCsv, readSheet, readXlsx } from '../src/sheet.js';
import { zipOf } from './zip.js';

const HOUR = 3600000, DAY = 24 * HOUR, W = ow('en');
const list = (s, cur = 'ETB') => readList(s, readCsv, cur);
const quick = (what, ms, fn) => { const at = performance.now(); fn(); const took = performance.now() - at; assert.ok(took < ms, `${what} took ${Math.round(took)} ms`); };
const orders = (x) => x.db.get('SELECT count(*) n FROM orders').n;

test('a file or a list that was made to do harm is turned away quickly', () => {
  const book = (parts) => zipOf({ 'xl/workbook.xml': '<workbook><sheets><sheet name="A" sheetId="1" r:id="rId3"/></sheets></workbook>', 'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId3" Type="x" Target="worksheets/sheet1.xml"/></Relationships>', 'xl/worksheets/sheet1.xml': '<sheetData><row><c><v>1</v></c></row></sheetData>', ...parts });
  assert.deepEqual(readXlsx(book({})), [['1']]);
  for (const [what, parts] of Object.entries({
    'open <si>': { 'xl/sharedStrings.xml': '<si>'.repeat(900000) }, 'open <t>': { 'xl/sharedStrings.xml': `<si>${'<t>'.repeat(900000)}</si>` }, 'open <rPh>': { 'xl/sharedStrings.xml': `<si>${'<rPh>'.repeat(900000)}</si>` },
    'open <row>': { 'xl/worksheets/sheet1.xml': '<row>'.repeat(900000) }, 'open <c>': { 'xl/worksheets/sheet1.xml': `<row>${'<c>'.repeat(900000)}</row>` }, 'open <v>': { 'xl/worksheets/sheet1.xml': `<row><c>${'<v>'.repeat(900000)}</c></row>` },
    'tags without an end': { 'xl/worksheets/sheet1.xml': '<row '.repeat(900000) }, 'open <sheet': { 'xl/workbook.xml': '<sheet '.repeat(900000) }, 'open <Relationship': { 'xl/_rels/workbook.xml.rels': '<Relationship '.repeat(400000) },
    'a million cells': { 'xl/worksheets/sheet1.xml': `<row>${'<c/>'.repeat(1000000)}</row>` },
  })) { const b = book(parts); quick(what, 700, () => { try { readSheet(b); } catch (e) { assert.match(e.message, /^(?:big|damaged|empty)$/, what); } }); }
  quick('a cell full of quotes', 700, () => { try { readSheet(Buffer.from('a"'.repeat(900000))); } catch { /* turned away */ } }); quick('a cell full of spaces and quotes', 700, () => { try { readSheet(Buffer.from(`${' '.repeat(900000)}${'"" '.repeat(300000)}`)); } catch { /* turned away */ } });
  for (const c of ['-', '=', '.', '( ', '1 ', '1,', '$']) quick(`a line of ${c}`, 700, () => list(c.repeat(60000 / c.length)));
  quick('thirty thousand lines', 1500, () => list('5\n'.repeat(30000)));
});

test('another currency, joined numbers and prices for several are never guessed', () => {
  for (const s of ['$12', '12 USD', '€12.50', '12 dollars', '12 ዶላር', 'KES 300']) assert.ok(Number.isNaN(readPrice(s, 'ETB')), s);
  for (const [s, cur, n] of [['$12', 'USD', 1200], ['$12', 'CAD', 1200], ['12 ብር', 'ETB', 1200], ['qarshii 12', 'ETB', 1200], ['ETB 12', 'ETB', 1200], ['KSh 300', 'KES', 30000], ['₹500', 'INR', 50000], ['R$ 9,90', 'BRL', 990], ['$ 12.000', 'COP', 1200000]]) assert.equal(readPrice(s, cur), n, `${s} in ${cur}`);
  for (const s of ['Lamp $12', 'Lamp 12 USD', 'Lamp €12.50']) { const [x] = list(s); assert.deepEqual([x.price, x.check, x.other], [null, true, true], s); }
  assert.deepEqual(list('Name\tPrice\nLamp\t$12\nPot\t450').map((x) => [x.price, x.check]), [[null, true], [45000, false]]);
  for (const s of ['iPhone 13 450 birr', 'Pizza 4 350 birr', 'Shoes size 40 900 birr', 'T-shirt 3 for 100 birr', 'Eggs 100 birr for 12', 'Rope 80 birr / 5 m']) { const [x] = list(s); assert.deepEqual([x.price, x.check], [null, true], s); }
  for (const s of ['Phone - 45 000 birr', 'Phone: 45 000 birr', 'Phone 45,000 birr', 'Phone 45000 birr']) assert.equal(list(s)[0].price, 4500000, s);
  // Three small digits are a part of the coin in some countries.
  assert.equal(readPrice('1.250', 'KWD'), 125); assert.ok(Number.isNaN(readPrice('1.275', 'KWD'))); assert.equal(readPrice('1,250', 'KWD'), 125000); assert.equal(readPrice('1.250', 'EUR'), 125000);
});

test('a product with very many sizes loses none of them', async (t) => {
  const sizes = Array.from({ length: 25 }, (_, i) => `Shirt (size ${i + 1}) - ${100 + i} birr`).join('\n'), all = grouped(list(sizes)); assert.deepEqual(all.map((p) => p.kinds.length), [20, 5]);
  const x = await shop(t), { o, db } = x; await x.add({ name: 'Shirt', kid: Array(20).fill(''), kname: Array.from({ length: 20 }, (_, i) => `s${i}`), kprice: Array(20).fill('100'), kstock: Array.from({ length: 20 }, (_, i) => String(i)) });
  const p = db.get('SELECT id FROM products').id; for (let i = 20; i < 25; i++) db.run('INSERT INTO kinds(product_id,name,price,stock,place) VALUES(?,?,10000,1,?)', p, `s${i}`, i);
  const ks = db.all('SELECT * FROM kinds ORDER BY place'); await o.post(o.at(`/products/${p}`), { name: 'Shirt', kid: ks.map((k) => String(k.id)), kname: ks.map((k) => k.name), kprice: ks.map(() => '100'), kstock: ks.map((_, i) => String(i)), do: 'save' }); assert.equal(db.get('SELECT count(*) n FROM kinds').n, 25); assert.equal(db.get('SELECT count(*) n FROM facts WHERE kind_id IS NOT NULL').n, 25);
});

test('a product and an older fact with another price: the chat tells neither, and the owner sees both', async (t) => {
  // This AI sees nothing odd and answers from one of the two. Plain code has to notice.
  const x = await shop(t, { app: { ai: scriptedAi(({ facts }) => { const f = facts.find((y) => y.topic === 'Coffee' && /^It/.test(y.body)); return { fact_ids: [`fact_${f.id}`], answer: `Coffee costs ${/\d+/.exec(f.body)[0]} birr per kg.` }; }) }, owner: { facts: [['Coffee', 'It costs 700 birr per kg.']] } }), { s, o, db } = x, ask = async (q) => (await s.widget(o.shop(), 'ask', { question: q })).data;
  await x.add({ name: 'Coffee', about: 'Roasted every week by hand', unit: 'kg', kprice: '800' });
  const r = await ask('How much is coffee?'); assert.equal(r.status, 'passed', r.answer); assert.doesNotMatch(r.answer, /700|800/); assert.match((await o.get(o.at('/facts'))).html, /These two disagree/);
  // The owner says that both are right. A change of the stock doesn't bring the question back, and a new price does.
  const [a, b] = db.all("SELECT id FROM facts WHERE topic='Coffee' ORDER BY id").map((f) => f.id); db.run('INSERT INTO pairs(a,b,ok_at,at) VALUES(?,?,?,?)', a, b, s.clock.t, s.clock.t); assert.notEqual((await ask('How much is coffee?')).status, 'passed');
  s.clock.t += HOUR; await o.post(o.at(`/products/stock/${x.kind('Coffee').id}`), { stock: 'no' }); assert.match((await ask('How much is coffee?')).answer, /[Ss]old out/); s.clock.t += HOUR; db.run('UPDATE facts SET updated_at=? WHERE id=?', s.clock.t, a); s.clock.t += HOUR; await o.post(o.at(`/products/stock/${x.kind('Coffee').id}`), { stock: 'yes' }); assert.equal((await ask('How much is coffee?')).status, 'passed', 'the other fact changed since, so the word of the owner is over');
  // The same price in both is no reason to stop.
  db.run("UPDATE facts SET body='It costs 800 birr per kg.', updated_at=? WHERE id=?", s.clock.t + 1, a); assert.match((await ask('How much is coffee?')).answer, /800 birr/);
});

test('an ordinary menu gives no false alarm', async (t) => {
  const x = await shop(t, { owner: { facts: [] } }), { o } = x; for (const [name, kprice] of [['Coffee', '40'], ['Coffee with milk', '50'], ['Burger', '200'], ['Cheese burger', '250'], ['Double cheese burger', '320'], ['Tea', '20'], ['Tea with lemon', '25'], ['Juice', '80'], ['Avocado juice', '90']]) await x.add({ name, kprice });
  assert.doesNotMatch((await o.get(o.at('/facts'))).html, /disagree/); await x.add({ name: 'Tea', kprice: '30' }); assert.match((await o.get(o.at('/facts'))).html, /disagree/, 'the very same name twice is one');
});

test('what is sold out is always said, also by an older fact and beside another "not available"', async (t) => {
  let say = { answer: '', fact_ids: [] }; const x = await shop(t, { app: { ai: scriptedAi(() => say) } }), { s, o, db } = x, ask = async () => (await s.widget(o.shop(), 'ask', { question: 'Do you have clay pots?' })).data.answer;
  await x.add({ name: 'Clay pot', kprice: '450', kstock: [] }); const fact = `fact_${x.fact('Clay pot').id}`; say = { answer: 'Yes, the clay pot costs 450 birr. Delivery is not available on Sunday.', fact_ids: [fact] };
  // The second half needs a fact of its own to pass the checks.
  await o.post(o.at('/facts'), { topic: 'Sunday', body: 'Delivery is not available on Sunday.' }); say.fact_ids.push(`fact_${db.get("SELECT id FROM facts WHERE topic='Sunday'").id}`); assert.match(await ask(), /Sold out right now: Clay pot/);
  say = { answer: 'The clay pot is sold out right now. Its price is 450 birr.', fact_ids: [fact] }; assert.doesNotMatch(await ask(), /Sold out right now:/);
  await o.post(o.at('/facts'), { topic: 'Clay pot', body: 'It costs 450 birr.' }); say = { answer: 'The clay pot costs 450 birr.', fact_ids: [`fact_${db.get("SELECT id FROM facts WHERE topic='Clay pot' AND kind_id IS NULL").id}`] }; assert.match(await ask(), /Sold out right now: Clay pot/, 'the older fact names the same thing');
});

test('a customer never orders at a price, in a currency or in a number they did not see', async (t) => {
  const x = await shop(t), { s, o, db } = x; await x.add({ name: 'Pot', kprice: '450' }); await x.on('order'); const pot = x.kind('Pot').id, one = { total: 45000, lines: [{ kind: pot, count: 1 }] };
  assert.equal((await x.order({ ...one, currency: 'USD' })).data.what, 'changed'); assert.equal((await x.order({ ...one, currency: undefined })).data.what, 'changed'); await o.post(o.at('/products/settings'), { asks: 'order', currency: 'USD', sure: 'USD' }); assert.equal((await x.order(one)).data.what, 'changed'); assert.equal((await x.order({ ...one, currency: 'USD' })).status, 200); await x.on('order');
  for (let i = 0; i < 31; i++) db.run('INSERT INTO kinds(product_id,name,price,stock,place) VALUES(?,?,?,1,?)', x.kind('Pot').product_id, `n${i}`, i < 5 ? null : 1000, i + 1); const many = db.all("SELECT id FROM kinds WHERE name!=''").map((k) => ({ kind: k.id, count: 1 }));
  assert.equal((await x.order({ total: 26000, lines: many })).data.what, 'tooMany'); assert.equal((await x.order({ total: 25000, lines: many.slice(0, 30) })).status, 200); assert.equal((await x.order({ ...one, lines: [{ kind: pot, count: 100 }] })).data.what, 'badNumber'); assert.equal((await x.order({ ...one, lines: [{ kind: pot, count: 60 }, { kind: pot, count: 60 }] })).data.what, 'badNumber'); assert.equal(orders(x), 2); assert.ok(s);
});

test('a card number is found in many disguises, and phone numbers from abroad pass', async (t) => {
  for (const v of ['4242 4242 4242 4242 12/27 123', '+251 911 234567 4242 4242 4242 4242', '1 4242 4242 4242 4242', '4242  4242  4242  4242', '4242/4242/4242/4242', '4242_4242_4242_4242', '4242424242424242', 'card:4242-4242-4242-4242.', '3782 822463 10005', '٤٢٤٢ ٤٢٤٢ ٤٢٤٢ ٤٢٤٢', '14242424242424242123']) assert.ok(hasCard(v), v);
  for (const v of ['0911 23 45 67', '+251 911 234567', 'House 12, floor 3', '1234 5678 9012 3456', '2026-12-23 15:00']) assert.ok(!hasCard(v), v);
  const x = await shop(t); await x.add({ name: 'Pot', kprice: '450' }); await x.on('order'); const what = async (v) => { const r = await x.order({ total: 45000, lines: [{ kind: x.kind('Pot').id, count: 1 }], ...v }); return r.data.what || r.status; };
  for (let i = 0; i < 40; i++) assert.equal(hasCard(`+49151${1000000 + i * 7919}`) && (await what({ phone: `+49151${10000000 + i * 7919}` })) === 'noCards', false); assert.equal(await what({ phone: '4242 4242 4242 4242' }), 'noCards'); assert.equal(await what({ phone: '3782 822463 10005' }), 'noCards'); assert.equal(await what({ note: '4242 4242 4242 4242 12/27 123' }), 'noCards');
});

test('the owner deletes what a customer left, and is never told that somebody was told when nobody was', async (t) => {
  const x = await shop(t), { o, db } = x; await x.add({ name: 'Pot', kprice: '450' }); await x.on('order'); const send = (n) => x.order({ phone: `092200001${n}`, total: 45000, lines: [{ kind: x.kind('Pot').id, count: 1 }] }); await send(1); await send(2);
  const [a, b] = db.all('SELECT * FROM orders ORDER BY id'); assert.match((await o.get(o.at('/requests'))).html, /Delete their details/); await o.post(o.at(`/requests/${a.id}/forget`)); let r = db.get('SELECT * FROM orders WHERE id=?', a.id); assert.deepEqual([r.name, r.phone, r.place, r.note, r.total], ['', '', '', '', 45000]); assert.ok(r.wiped_at); assert.equal(db.get('SELECT phone FROM orders WHERE id=?', b.id).phone, '0922000012');
  await o.post(o.at(`/requests/${a.id}`), { from: 'new', to: 'confirmed' }); assert.equal(db.get('SELECT status FROM orders WHERE id=?', a.id).status, 'new', 'without a name and a number there is nothing to confirm');
  await o.post(o.at(`/chats/${b.chat_id}/delete`)); r = db.get('SELECT * FROM orders WHERE id=?', b.id); assert.deepEqual([r.name, r.phone, r.place, r.chat_id], ['', '', '', null]);
  // Another request whose chat is gone, because chats are deleted sooner.
  await send(3); const c = db.get('SELECT max(id) id, max(chat_id) chat FROM orders'); db.run('DELETE FROM chats WHERE id=?', c.chat); const m = await o.post(o.at(`/requests/${c.id}`), { from: 'new', to: 'confirmed' }); assert.match(m.headers.get('location'), /ok=alone/); assert.equal(db.get('SELECT status FROM orders WHERE id=?', c.id).status, 'confirmed'); assert.match((await o.get(m.headers.get('location'))).html, /please tell them yourself/);
});

test('what a request can become is the same from every place, and only its own shop can change it', async (t) => {
  const x = await shop(t), { s, o, db } = x; await x.add({ name: 'Pot', kprice: '450' }); await x.on('order'); await x.order({ total: 45000, lines: [{ kind: x.kind('Pot').id, count: 1 }] }); const get = () => db.get('SELECT * FROM orders'), set = (to, stale) => s.app.orders.setStatus(o.shop(), stale || get(), to), first = get();
  assert.equal(set('done'), ''); assert.equal(set('confirmed'), 'seen'); assert.equal(set('cancelled', first), '', 'an older look at it changes nothing'); assert.equal(get().status, 'confirmed'); assert.equal(set('done'), 'seen'); assert.equal(set('cancelled'), 'seen', 'one that is done can be cancelled'); assert.equal(set('confirmed'), 'seen', 'the shop can open it again'); assert.equal(set('nonsense'), ''); const other = await s.owner('r@example.com', { shop: 'Rival', website: 'rival.example' });
  assert.equal(s.app.orders.get(other.shopId, get().id), undefined); assert.equal(s.app.orders.setStatus(other.shop(), get(), 'done'), ''); assert.equal((await other.post(other.at(`/requests/${get().id}/forget`))).status, 404); assert.equal(get().name, 'Sara');
  // A cancelled one has no value in the report.
  set('cancelled'); const n = s.app.orders.numbers(o.shopId, 0, s.clock.t + 1); assert.deepEqual([n.all, n.cancelled, n.worthConfirmed, n.worthDone], [1, 1, [], []]);
});

test('one shop gets at most sixty requests in an hour, and junk doesn’t use them up', async (t) => {
  const x = await shop(t), { s, o, db } = x; await x.add({ name: 'Pot', kprice: '450' }); await x.on('order'); const good = { total: 45000, lines: [{ kind: x.kind('Pot').id, count: 1 }] }, chat = (n) => db.get('SELECT * FROM chats WHERE id=?', Number(db.run("INSERT INTO chats(shop_id,token_hash,created_at,last_at) VALUES(?,?,?,?)", o.shopId, `c${n}`, s.clock.t, s.clock.t).lastInsertRowid)), place = (n, v) => s.app.orders.place(o.shop(), chat(n), { ...good, kind: 'order', currency: 'ETB', idem: IDEM(), name: 'A', phone: `0933000${n}`, place: 'B', ...v }, 'en');
  for (let i = 100; i < 230; i++) assert.equal(place(i, { phone: 'x' }).error, 'badPhone'); for (let i = 300; i < 360; i++) assert.ok(place(i).order, String(i)); assert.equal(place(361).error, 'slow'); assert.equal((await x.order(good)).status, 429); s.clock.t += HOUR + 1000; assert.ok(place(362).order);
  // Ten in a day from one person, also when they take each one back.
  const c = chat(999); let last; for (let i = 0; i < 11; i++) { last = s.app.orders.place(o.shop(), c, { ...good, kind: 'order', currency: 'ETB', idem: IDEM(), name: 'A', phone: '0944000000', place: 'B' }, 'en'); if (last.order) s.app.orders.takeBack(c, last.order.id, 'en'); } assert.equal(last.error, 'many');
});

test('new requests come in one email, not one for each', async (t) => {
  const x = await shop(t), { s } = x; await x.add({ name: 'Pot', kprice: '450' }); await x.on('order'); const send = (n) => x.order({ phone: `092200001${n}`, total: 45000, lines: [{ kind: x.kind('Pot').id, count: 1 }] }), mails = async () => (await s.mails()).filter((m) => /new request/.test(m.subject)); await send(1); s.app.orders.mail(); assert.equal((await mails()).length, 1); await send(2); await send(3); s.clock.t += 60000; s.app.orders.mail(); assert.equal((await mails()).length, 1, 'not again within five minutes'); s.clock.t += 5 * 60000; s.app.orders.mail(); assert.equal((await mails()).length, 2); assert.match((await mails()).at(-1).subject, /2 new requests/);
});

test('today is the day in the shop, not on the server', async (t) => {
  const x = await shop(t), { s } = x; await x.on('visit'); s.clock.t = Date.parse('2026-12-21T22:30:00Z'); const ask = async (day, time) => { const r = await x.order({ kind: 'visit', place: '', lines: [], day, time }); return r.data.what || r.status; };
  assert.equal(await ask('2026-12-21', '23:00'), 'badDay', 'in Addis Ababa it is half past one on the 22nd'); assert.equal(await ask('2026-12-22', '01:00'), 'badTime'); assert.equal(await ask('2026-12-22', '09:00'), 200); assert.equal((await s.widget(x.o.shop(), 'menu?lang=en')).data.today, '2026-12-22');
});

test('requests follow a long chat into its next part, and unfinished picks are forgotten after two days', async (t) => {
  const x = await bot(t), { s, o, db } = x; await two(x); await x.on('order'); const r = await x.order({ total: 45000, lines: [{ kind: x.kind('Clay pot, small').id, count: 1 }] }), id = db.get('SELECT id FROM chats').id; for (let i = 0; i < 400; i++) db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor','x',?)", id, s.clock.t);
  const next = (await s.widget(o.shop(), 'ask', { chat: r.data.chat, question: 'How much is delivery?' })).data.chat; if (next !== r.data.chat) assert.equal((await s.widget(o.shop(), 'requests', { chat: next })).data.requests.length, 1); else assert.fail('the chat did not go on in a new part');
  await x.write(5, W.order); assert.equal(db.get('SELECT count(*) n FROM carts').n, 1); s.clock.t += DAY; s.app.jobs.cleanUp(); assert.equal(db.get('SELECT count(*) n FROM carts').n, 1); s.clock.t += DAY + HOUR; s.app.jobs.cleanUp(); assert.equal(db.get('SELECT count(*) n FROM carts').n, 0);
});

test('the photo of a product stays in the copy outside, and a made-up photo name goes nowhere', async (t) => {
  const store = await fakeS3(); t.after(store.close); const x = await shop(t, { owner: {} }), { s, o, db } = x, boss = await s.owner('boss@example.com', { shop: null }), jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
  const name = JSON.parse((await o.raw(o.at('/photos'), jpg, { 'x-csrf': (await o.get(o.at('/products/new'))).html.match(/data-csrf="([^"]+)"/)[1] })).html).name; await x.add({ name: 'Lamp', kprice: '5', photo: name }); assert.equal(db.get('SELECT photo FROM products').photo, name);
  await boss.post('/admin/outside', { ...store.form, password: 'correct horse battery' }); await s.app.outside.running; const has = () => [...store.files.keys()].some((k) => k.endsWith(name)); assert.ok(has()); const file = fs.readdirSync(s.dir, { recursive: true }).find((f) => String(f).endsWith(name)); fs.renameSync(path.join(s.dir, file), path.join(s.dir, 'aside')); for (let i = 0; i < 9; i++) { s.clock.t += DAY; await s.app.outside.work(); } assert.ok(has(), 'a file that is missing here is kept there');
  const page = (await o.post(o.at('/products/new'), { name: 'X', photo: 'x" onerror="alert(1)', kid: '', kprice: '5', do: 'more' })).html; assert.doesNotMatch(page, /onerror/);
});

test('the limit of the plan counts each size as a fact', async (t) => {
  const x = await shop(t), { o, db } = x; const max = 100, have = db.get('SELECT count(*) n FROM facts').n; for (let i = have; i < max - 1; i++) db.run("INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,'x',1,1)", o.shopId, `t${i}`);
  const r = await x.add({ name: 'Pot', kid: ['', ''], kname: ['a', 'b'], kprice: ['1', '2'], kstock: ['0', '1'] }), n = db.get('SELECT count(*) n FROM products').n; if (/Your plan allows/.test(r.html || '')) assert.equal(n, 0); else { const p = Number(/allows ([\d,]+) facts/.exec((await o.post(o.at('/products/new'), { name: 'P', kid: Array(20).fill(''), kname: Array.from({ length: 20 }, (_, i) => `k${i}`), kprice: Array(20).fill('1'), do: 'save' })).html || '')?.[1]?.replace(',', '')); assert.ok(!p || p > max); }
});

// ---- Telegram
test('in Telegram, a second tap and an old button never say something untrue', async (t) => {
  const x = await bot(t), { s, o, db, g } = x; await two(x); await x.on('order'); const pot = x.kind('Clay pot, small').id, code = (await o.get(o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`);
  const buy = async () => { await x.write(5, W.order); await x.press(5, `c:add:${pot}`); await x.press(5, 'c:go'); await x.write(5, 'Sara'); await x.write(5, '0911234567'); await x.write(5, 'Bole'); }; await buy(); g.edits.length = g.quiet.length = 0; await x.press(5, 'c:send'); await x.press(5, 'c:send'); await x.press(5, 'c:stop'); await x.press(5, 'c:go'); assert.equal(orders(x), 1); assert.ok(!g.edits.some((e) => e.text === W.stopped), 'the order was sent, so nothing was stopped'); assert.ok(g.quiet.length >= 3); assert.ok(g.quiet.every((e) => e.reply_markup.inline_keyboard.length === 0 && !e.text));
  const id = db.get('SELECT id FROM orders').id, now = () => db.get('SELECT status, by_customer FROM orders WHERE id=?', id), web = (from, to) => o.post(o.at(`/requests/${id}`), { from, to });
  // Confirmed on the web page. The old "I can't" in Telegram changes nothing and shows how it stands.
  await web('new', 'confirmed'); await x.press(999, `o:x:${id}`); assert.equal(now().status, 'confirmed'); assert.match(g.edits.at(-1).text, /^Confirmed/); assert.deepEqual(keys(g.edits.at(-1)), [`o:d:${id}`, `o:y:${id}`]); await web('confirmed', 'done'); await x.press(999, `o:y:${id}`); assert.equal(now().status, 'done');
  // The customer took it back. "It is done" from before counts for nothing, and nobody is told that somebody was told.
  await buy(); await x.press(5, 'c:send'); const two2 = db.get('SELECT max(id) id FROM orders').id; await x.press(5, `c:back:${two2}`); for (const b of ['c', 'x', 'd', 'y']) await x.press(999, `o:${b}:${two2}`); assert.deepEqual({ ...db.get('SELECT status, by_customer FROM orders WHERE id=?', two2) }, { status: 'cancelled', by_customer: 1 }); assert.match(g.edits.at(-1).text, /The customer took back request/); assert.doesNotMatch(g.edits.at(-1).text, /was told/);
  // Another shop's request can't be reached with a made-up button.
  const other = await s.owner('r@example.com', { shop: 'Rival', website: 'rival.example' }); await other.post(other.at('/products/new'), { name: 'Theirs', kid: '', kprice: '5', kstock: '0', do: 'save' }); await other.post(other.at('/products/settings'), { asks: 'order', currency: 'ETB' }); await s.widget(other.shop(), 'order', { idem: IDEM(), kind: 'order', currency: 'ETB', name: 'Z', phone: '0911000000', place: 'Q', total: 500, lines: [{ kind: x.kind('Theirs').id, count: 1 }] }, { origin: 'https://rival.example' }); const theirs = db.get('SELECT max(id) id FROM orders').id; await x.press(999, `o:c:${theirs}`); assert.equal(db.get('SELECT status FROM orders WHERE id=?', theirs).status, 'new'); assert.match(g.edits.at(-1).text, /no longer here/);
});

test('in Telegram, details never go to the AI, a full shop says so, and a lost message reaches the owner by email', async (t) => {
  const x = await bot(t), { s, o, db, g } = x; await two(x); await x.on('order'); const pot = x.kind('Clay pot, small').id; await x.write(5, W.order); assert.match((await x.write(5, 'How much is delivery?'))[0].text, /150 birr/, 'while picking, a question gets its answer'); await x.press(5, `c:add:${pot}`); await x.press(5, 'c:go'); const before = db.get('SELECT count(*) n FROM messages').n;
  await x.write(5, 'Sara'); await x.write(5, '0911234567'); let [m] = await x.write(5, 'Do you know the blue gate in Bole?'); assert.ok(m.text.startsWith(W.finish)); await x.write(5, 'The blue gate in Bole'); [m] = await x.write(5, 'my phone is 0912000000'); assert.ok(m.text.startsWith(W.finish)); assert.match(m.text, /Is this right\?/); assert.equal(db.get('SELECT count(*) n FROM messages').n, before); assert.equal(db.get('SELECT count(*) n FROM questions').n, 0);
  // Sixty others came first. What was picked stays, and it can be sent an hour later.
  for (let i = 0; i < 60; i++) db.run("INSERT INTO orders(shop_id,number,idem,kind,created_at,changed_at) VALUES(?,?,?,'order',?,?)", o.shopId, 1000 + i, `x${i}`, s.clock.t, s.clock.t); [m] = await x.press(5, 'c:send'); assert.match(m.text, /wait|again/i); assert.equal(orders(x), 60); s.clock.t += HOUR + 1000; await x.press(5, 'c:send'); assert.equal(orders(x), 61);
  // The customer blocked the bot. The owner is asked to call them.
  const id = db.get('SELECT max(id) id FROM orders').id; g.fail = true; await o.post(o.at(`/requests/${id}`), { from: 'new', to: 'confirmed' }); await s.app.bots.send(); await s.app.bots.idle(); assert.ok((await s.mails()).some((q) => /a message about a request did not arrive/.test(q.subject)));
});

test('in Telegram, long names keep their price, and thirty long picks still fit into one message', async (t) => {
  const x = await bot(t), { o, db, g } = x; await x.add({ name: 'A very long name for a hand-made coffee pot with a stand and cups', kprice: '450' }); const p = db.get('SELECT id FROM products').id; for (let i = 0; i < 31; i++) db.run('INSERT INTO kinds(product_id,name,price,stock,place) VALUES(?,?,45000,1,?)', p, `another very long kind number ${i}`, i + 1); await x.on('order'); const code = (await o.get(o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`);
  const [m] = await x.write(5, W.order); for (const b of m.reply_markup.inline_keyboard.flat().filter((k) => k.callback_data.startsWith('c:add'))) { assert.ok(b.text.endsWith('450 birr'), b.text); assert.ok(b.text.length <= 60); }
  for (const k of db.all('SELECT id FROM kinds LIMIT 31')) await x.press(5, `c:add:${k.id}`); assert.ok(g.edits.at(-1).text.startsWith(W.tooMany)); assert.ok(g.edits.every((e) => e.text.length < 4096)); await x.press(5, 'c:go'); await x.write(5, 'Sara'); await x.write(5, '0911234567'); const [check] = await x.write(5, 'Bole'); assert.ok(check.text.length < 4000); assert.match(check.text, /Bole/); await x.press(5, 'c:send'); const note = g.sent.find((q) => q.chat_id === '999' && /New request/.test(q.text)); assert.ok(note.text.length < 4000); assert.match(note.text, /Phone: 0911234567/); assert.ok(fill(W.sent, 101));
});

test('a corrected number counts when the first answer was lost', async (t) => {
  const x = await shop(t), { s, db } = x; await x.add({ name: 'Pot', kprice: '450' }); await x.on('order'); const v = { idem: IDEM(), total: 45000, lines: [{ kind: x.kind('Pot').id, count: 1 }] }; await x.order({ ...v, phone: '0911000000' }); s.app.orders.mail(); const r = await x.order({ ...v, phone: '0922000000', place: 'Piassa' }); assert.equal(r.status, 200); assert.equal(orders(x), 1); assert.deepEqual({ ...db.get('SELECT phone, place FROM orders') }, { phone: '0922000000', place: 'Piassa' });
  s.clock.t += 6 * 60000; s.app.orders.mail(); assert.match((await s.mails()).at(-1).text, /0922000000/); assert.equal((await x.order({ ...v, phone: 'x' })).data.what, 'badPhone'); db.run("UPDATE orders SET status='confirmed'"); await x.order({ ...v, phone: '0933000000' }); assert.equal(db.get('SELECT phone FROM orders').phone, '0922000000', 'once the shop has answered, it stays');
});
