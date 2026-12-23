// Products, and requests from customers, in the chat box, in Telegram and on the owner's pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { scriptedAi, startApp } from './helpers.js';
import { ORDER, fill, ow } from '../src/order-words.js';
import { cleanPhone, hasCard, localDay, localTime } from '../src/orders.js';
import { currencies, factOf, grouped, readLine, readList, readPrice, showPrice } from '../src/products.js';
import { readCsv, readSheet } from '../src/sheet.js';
import { checkAnswer } from '../src/guard.js';
import OM from '../src/words/om.js';

const HOUR = 3600000, DAY = 24 * HOUR, IDEM = () => Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
const list = (s) => grouped(readList(s, readCsv));
async function shop(t, o = {}) {
  const s = await startApp(o.app); t.after(s.stop); const b = await s.owner('owner@example.com', { zone: 'Africa/Addis_Ababa', ...o.owner });
  const add = (v) => b.post(b.at('/products/new'), { kid: '', kprice: '', kstock: '0', do: 'save', ...v }), kind = (name) => s.db.get("SELECT k.*, p.name product FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.name||CASE WHEN k.name='' THEN '' ELSE ', '||k.name END=?", name);
  const fact = (name) => s.db.get('SELECT * FROM facts WHERE kind_id=?', kind(name)?.id ?? 0), on = (...asks) => b.post(b.at('/products/settings'), { asks, currency: 'ETB' });
  const order = (v, more) => s.widget(b.shop(), 'order', { lang: 'en', idem: IDEM(), kind: 'order', name: 'Sara', phone: '0911 23 45 67', place: 'Bole, near the church', ...v }, more);
  return { s, o: b, db: s.db, add, kind, fact, on, order };
}
const two = async (x) => { await x.add({ name: 'Clay pot', about: 'Handmade', kid: ['', ''], kname: ['small', 'large'], kprice: ['450', '1,200'], kstock: ['0', '1'] }); await x.add({ name: 'Coffee', unit: 'kg', kprice: '800.50' }); };

test('a price is read only when it is one clear number', () => {
  for (const [s, n] of [['450', 45000], ['1,250.50', 125050], ['1.250,50', 125050], ['1.250', 125000], ['12.5', 1250], ['450 birr', 45000], ['ETB 450', 45000], ['$5', 500], ['፬፻፶', 45000], ['', null], ['  ', null]]) assert.equal(readPrice(s), n, s);
  for (const s of ['0', '-5', 'abc', '1,2,3', '400-600', '5 or 6', '1e9', '99999999999999']) assert.ok(Number.isNaN(readPrice(s)), s);
  assert.equal(showPrice(45000, 'ETB'), '450 birr'); assert.equal(showPrice(123450, 'ETB', 'am'), '1,234.50 ብር'); assert.equal(showPrice(45000, 'ETB', 'om'), 'qarshii 450'); assert.equal(showPrice(123450, 'EUR', 'de'), '€1.234,50'); assert.equal(showPrice(1250, 'USD'), '$12.50');
});
test('a pasted price list becomes products, and nothing unclear is guessed', () => {
  for (const [s, name, kind, price, unit, stock = 1] of [['Clay pot (small) - 450 birr', 'Clay pot', 'small', 45000, ''], ['Buna 1 kg 800 birr', 'Buna 1 kg', '', 80000, ''], ['Coffee beans 800 birr per kg', 'Coffee beans', '', 80000, 'kg'], ['ጀበና 450 ብር', 'ጀበና', '', 45000, ''], ['Jabanaa qarshii 450', 'Jabanaa', '', 45000, ''], ['3) Salt 30', 'Salt', '', 3000, ''], ['iPhone 13 128GB 45,000 birr', 'iPhone 13 128GB', '', 4500000, ''], ['Charger 20 W 850', 'Charger 20 W', '', 85000, ''], ['Basket sold out', 'Basket', '', null, '', 0], ['Bread', 'Bread', '', null, '']]) {
    const x = readLine(s); assert.deepEqual([x.name, x.kind, x.price, x.unit, x.stock, x.check], [name, kind, price, unit, stock, false], s);
  }
  for (const s of ['Haircut from 300 birr', 'Dress 400-600 birr', 'Shoes was 500 birr, now 400 birr']) { const x = readLine(s); assert.equal(x.price, null, s); assert.equal(x.check, true, s); }
  // A bare number beside lines with "birr" is more likely a name.
  const mixed = readList('Case 200 birr\niPhone 13', readCsv); assert.deepEqual([mixed[1].name, mixed[1].price, mixed[1].check], ['iPhone 13', null, true]);
  assert.deepEqual(list('Clay pot, small 450\nClay pot, large 700\nSalt, pepper 30').map((p) => [p.name, p.kinds.map((k) => k.name)]), [['Clay pot', ['small', 'large']], ['Salt, pepper', ['']]]);
  assert.deepEqual(list('Name;Size;Price;Stock\nPot;S;450;3\nPot;L;700;0').map((p) => p.kinds.map((k) => [k.name, k.price, k.stock])), [[['S', 45000, 1], ['L', 70000, 0]]]);
  assert.deepEqual(list('ስም\tዋጋ\nጀበና\t450\nስኒ\t80').map((p) => [p.name, p.kinds[0].price]), [['ጀበና', 45000], ['ስኒ', 8000]]);
  assert.equal(list('Pot, 450\nPot, 450').length, 2, 'the same line twice stays two, so the owner sees it');
});
// A small .xlsx file, made here the way a spreadsheet app makes it.
function xlsx(files) {
  const parts = [], dir = []; let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), raw = Buffer.from(text), data = zlib.deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, data); dir.push(c, n); at += 30 + n.length + data.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(dir.length / 2, 8); e.writeUInt16LE(dir.length / 2, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, d, e]);
}
const BOOK = { 'xl/workbook.xml': '<workbook><sheets><sheet name="A" sheetId="1" r:id="rId3"/></sheets></workbook>', 'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId3" Type="x" Target="worksheets/sheet1.xml"/></Relationships>', 'xl/sharedStrings.xml': '<sst><si><t>Product</t></si><si><t>Price</t></si><si><r><t>Salt &amp; </t></r><r><t>pepper</t></r></si></sst>', 'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"/><c r="C2"><v>19.899999999999999</v></c></row><row r="3"><c r="A3" t="inlineStr"><is><t>ጀበና</t></is></c><c r="C3"><f>200+250</f><v>450</v></c></row></sheetData></worksheet>' };
test('a table file is read: .csv, .xlsx, and nothing harmful', () => {
  assert.deepEqual(readSheet(xlsx(BOOK)), [['Product', '', 'Price'], ['Salt & pepper', '', '19.9'], ['ጀበና', '', '450']]);
  assert.deepEqual(readSheet(Buffer.from('\ufeffName,Price\r\n"Pot, big","1,200"\r\n"say ""hi""",5\r\n')), [['Name', 'Price'], ['Pot, big', '1,200'], ['say "hi"', '5']]); assert.deepEqual(readSheet(Buffer.from([0x43, 0x61, 0x66, 0xe9, 0x3b, 0x35])), [['Café', '5']]);
  const fails = (b, why) => assert.throws(() => readSheet(b), (e) => e.message === why, why); fails(Buffer.alloc(3e6, 65), 'big'); fails(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 1, 2, 3, 4, 5]), 'old'); fails(Buffer.from('  \n , '), 'empty'); fails(xlsx({ 'a.txt': 'x' }), 'damaged'); fails(xlsx(BOOK).subarray(0, 300), 'damaged'); fails(Buffer.from([0x89, 0x50, 0, 0, 1]), 'damaged');
  // A file that unpacks to a hundred times its limit is stopped, and quickly.
  const at = Date.now(); fails(xlsx({ ...BOOK, 'xl/worksheets/sheet1.xml': 'a'.repeat(60e6) }), 'damaged'); assert.ok(Date.now() - at < 3000);
});
test('the fact from a product passes the checks with the right price, in every currency, and never with another', () => {
  const p = { name: 'Clay pot', about: 'Handmade in Bishoftu', unit: '' }, k = { name: 'small', price: 123450, stock: 1 }, zone = { name: 'S', timezone: 'Africa/Addis_Ababa' };
  const says = (answer, currency = 'ETB', product = p, kind = k, lang = 'en') => checkAnswer({ answer, fact_ids: ['fact_1'], language: lang }, [{ id: 1, ...factOf({ ...zone, currency }, product, kind) }], zone, lang).ok;
  for (const c of currencies) { assert.ok(says(`It costs ${showPrice(123450, c)}.`, c), c); assert.ok(!says(`It costs ${showPrice(123500, c)}.`, c), c); assert.ok(!says(`It costs ${showPrice(123450, c === 'EUR' ? 'GBP' : 'EUR')}.`, c), c); }
  const kg = { ...p, unit: 'kg' }, plain = { ...k, price: 45000 }; assert.ok(says('It costs 450 birr per kg.', 'ETB', kg, plain)); assert.ok(!says('It costs 450 birr.', 'ETB', kg, plain), 'a price per kilo is not the price'); assert.ok(says('በኪሎ 450 ብር ነው።', 'ETB', kg, plain, 'am'));
  assert.deepEqual(factOf({ ...zone, currency: 'ETB' }, p, { ...plain, stock: 0 }), { topic: 'Clay pot, small', body: 'It is sold out right now. The price is 450 birr. Handmade in Bishoftu.' });
});
test('the owner adds, changes and removes products, and the chat follows at once', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x);
  assert.deepEqual([x.fact('Clay pot, small').body, x.fact('Clay pot, large').body, x.fact('Coffee').body], ['It costs 450 birr. It is available. Handmade.', 'It costs 1,200 birr. It is available. Handmade.', 'It costs 800.50 birr per kg. It is available.']); assert.equal(o.shop().currency, 'ETB');
  const said = async (q) => (await s.widget(o.shop(), 'ask', { question: q })).data.answer; assert.match(await said('How much is the coffee?'), /800\.50 birr per kg/);
  // The price changes, and the fact keeps its number.
  const p = db.get("SELECT id FROM products WHERE name='Coffee'").id, f = x.fact('Coffee').id; await o.post(o.at(`/products/${p}`), { name: 'Coffee', unit: 'kg', kid: String(x.kind('Coffee').id), kprice: '900', kstock: '0', do: 'save' }); assert.equal(x.fact('Coffee').id, f); assert.match(await said('How much is the coffee?'), /900 birr per kg/);
  await o.post(o.at(`/products/stock/${x.kind('Coffee').id}`), { stock: 'no' }); assert.match(await said('Do you have coffee?'), /sold out/i); await o.post(o.at(`/products/stock/${x.kind('Coffee').id}`), { stock: 'yes' });
  // One size goes, one comes. Nothing of the old one stays.
  const pot = db.get("SELECT id FROM products WHERE name='Clay pot'").id; await o.post(o.at(`/products/${pot}`), { name: 'Clay pot', kid: [String(x.kind('Clay pot, small').id), String(x.kind('Clay pot, large').id), ''], kname: ['small', '', 'huge'], kprice: ['450', '', '3000'], kstock: ['0'], do: 'save' });
  assert.ok(!x.fact('Clay pot, large')); assert.match(x.fact('Clay pot, huge').body, /sold out right now\. The price is 3,000 birr/); assert.equal(db.get("SELECT count(*) n FROM facts WHERE topic='Clay pot, large'").n, 0);
  await o.post(o.at('/products/settings'), { currency: 'USD' }); assert.match(x.fact('Clay pot, small').body, /\$450/); await o.post(o.at(`/products/${pot}/delete`)); assert.equal(db.get("SELECT count(*) n FROM facts WHERE topic LIKE 'Clay pot%'").n, 0);
  // What is wrong is said in plain words, and nothing is lost from the form.
  for (const [v, re] of [[{ name: '' }, /write a name/], [{ name: 'A', kprice: '400-600' }, /not one clear price/], [{ name: 'A', kid: ['', ''], kname: ['x', ''], kprice: ['1', '2'] }, /needs a name/], [{ name: 'A', kid: ['', ''], kname: ['x', 'X'], kprice: ['1', '2'] }, /same name/]]) { const r = await x.add(v); assert.equal(r.status, 422); assert.match(r.html, re); }
  const more = await x.add({ name: 'Lamp', kprice: '70', do: 'more' }); assert.equal(more.status, 200); assert.match(more.html, /value="Lamp"/); assert.equal(more.html.match(/name="kprice"/g).length, 2); assert.equal(db.get("SELECT count(*) n FROM products WHERE name='Lamp'").n, 0);
});
test('a product and its fact can never say two things', async (t) => {
  const x = await shop(t), { o, db } = x; await two(x); const f = x.fact('Coffee'), p = db.get("SELECT id FROM products WHERE name='Coffee'").id, to = o.at(`/products/${p}`);
  assert.ok(!(await o.get(o.at('/facts'))).html.includes('800.50')); assert.match((await o.get(o.at('/facts'))).html, /knows 3 prices from your products/);
  for (const r of [await o.get(o.at(`/facts/${f.id}`)), await o.post(o.at(`/facts/${f.id}`), { topic: 'Coffee', body: '5 birr' }), await o.post(o.at(`/facts/${f.id}/delete`))]) assert.equal(r.headers.get('location'), to);
  // A fact typed by hand that says another price: the chat tells neither, until the owner has settled it.
  await o.post(o.at('/facts'), { topic: 'Coffee', body: 'It costs 700 birr per kg.' }); const mine = db.get("SELECT id FROM facts WHERE topic='Coffee' AND kind_id IS NULL").id;
  assert.equal((await o.post(o.at(`/facts/${mine}/keep`), { other: String(f.id) })).headers.get('location'), to, 'the product is changed on its own page'); assert.ok(x.fact('Coffee')); await o.post(o.at(`/facts/${f.id}/keep`), { other: String(mine) }); assert.ok(!db.get('SELECT 1 FROM facts WHERE id=?', mine));
});
test('a whole list is checked before it is saved, and the limits of the plan hold', async (t) => {
  const x = await shop(t), { s, o, db } = x; let r = await o.post(o.at('/products/many'), { list: 'Pot (small) - 450 birr\nPot (large) - 700 birr\nDress 400-600 birr' }); assert.match(r.html, /Check these 3 products/); assert.match(r.html, /Please look/); assert.equal(db.get('SELECT count(*) n FROM products').n, 0);
  const v = { on: ['0', '1', '2'], n: ['Pot', 'Pot', 'Dress'], k: ['small', 'large', ''], p: ['450', '700', 'four'], u: ['', '', ''], a: ['', '', ''], s: ['0', '2'] }; r = await o.post(o.at('/products/save'), v); assert.equal(r.status, 422); assert.match(r.html, /&quot;four&quot; is not one clear price/); assert.equal(db.get('SELECT count(*) n FROM products').n, 0);
  await o.post(o.at('/products/save'), { ...v, on: ['0', '1'] }); assert.equal(db.get('SELECT count(*) n FROM products').n, 1); assert.equal(x.kind('Pot, large').stock, 0); assert.match(x.fact('Pot, small').body, /450 birr/);
  const csrf = { 'x-csrf': await o.csrf(), 'content-type': 'application/octet-stream' }; r = await o.raw(o.at('/products/file'), xlsx(BOOK), csrf); assert.deepEqual(JSON.parse(r.html), { list: 'Product\t\tPrice\nSalt & pepper\t\t19.9\nጀበና\t\t450' }); assert.match((await o.post(o.at('/products/many'), JSON.parse(r.html))).html, /value="19.90"/);
  r = await o.raw(o.at('/products/file'), Buffer.from([1, 2, 0, 3]), csrf); assert.equal(r.status, 422); assert.match(r.html, /could not be read/); assert.equal((await o.raw(o.at('/products/file'), 'a,1', { ...csrf, 'x-csrf': 'wrong' })).status, 403);
  // The trial has room for a certain number of facts. All or nothing.
  const many = Array.from({ length: 100 }, (_, i) => i), before = db.get('SELECT count(*) n FROM facts').n; r = await o.post(o.at('/products/save'), { on: many.map(String), n: many.map((i) => `Thing ${i} ${'long '.repeat(14)}`), k: many.map(() => ''), p: many.map((i) => String(i + 1)), u: many.map(() => ''), a: many.map(() => 'x'.repeat(290)), s: many.map(String) }); assert.equal(r.status, 422); assert.match(r.html, /Your facts are full|facts for each shop/); assert.equal(db.get('SELECT count(*) n FROM facts').n, before); assert.ok(s);
});
test('an order: the server adds it up, the shop confirms it, the customer sees it', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x); const small = x.kind('Clay pot, small').id, coffee = x.kind('Coffee').id;
  // Off until the owner turns it on.
  assert.equal((await x.order({ total: 45000, lines: [{ kind: small, count: 1 }] })).status, 403); assert.deepEqual((await s.widget(o.shop(), 'config')).data.asks, []); await x.on('order'); assert.deepEqual((await s.widget(o.shop(), 'config')).data.asks, [['order', ORDER.en.order]]);
  const menu = (await s.widget(o.shop(), 'menu?lang=am')).data; assert.equal(menu.products[0].kinds[0].shown, '450 ብር'); assert.equal(menu.products[1].kinds[0].shown, '800.50 ብር / kg');
  await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' });
  // A total that the phone made up counts for nothing.
  let r = await x.order({ total: 1, lines: [{ kind: small, count: 2 }] }); assert.equal(r.status, 409); assert.equal(r.data.what, 'changed'); assert.equal(db.get('SELECT count(*) n FROM orders').n, 0); assert.equal(db.get('SELECT count(*) n FROM chats').n, 1, 'no empty chat is left behind');
  const lines = [{ kind: small, count: 2 }, { kind: coffee, count: 1 }], idem = IDEM(); r = await x.order({ idem, total: 170050, lines }); assert.equal(r.status, 200); assert.equal(r.data.requests[0].status, 'new'); assert.match(r.data.requests[0].lines, /2 × Clay pot, small: 900 birr\n1 × Coffee: 800\.50 birr\nTotal: 1,700\.50 birr/); const chat = r.data.chat;
  // The same press twice is one order, also when the phone never got the first answer.
  assert.equal((await x.order({ idem, chat, total: 170050, lines })).data.requests.length, 1); const lost = await x.order({ idem, total: 170050, lines }); assert.equal(lost.data.requests.length, 1); assert.notEqual(lost.data.chat, chat); assert.equal(db.get('SELECT count(*) n FROM orders').n, 1);
  const news = async (after = 0) => (await s.widget(o.shop(), 'updates', { chat: lost.data.chat, after })).data; assert.match((await news()).messages[0].body, /Your request 101 is with the shop\. It is not confirmed yet/); assert.equal((await news()).waiting, true);
  // The owner sees who it is, and the email holds it too.
  const page = (await o.get(o.at('/requests'))).html; assert.match(page, /Request 101/); assert.match(page, /href="tel:0911234567"/); assert.match(page, /Bole, near the church/); assert.match((await o.get(o.at(''))).html, /1 request waits for your answer/); s.app.orders.mail(); const mail = (await s.mails()).at(-1); assert.equal(mail.subject, 'Weyra Home: a new request'); assert.match(mail.text, /Total: 1,700\.50 birr[\s\S]*Phone: 0911 23 45 67/); s.app.orders.mail(); assert.equal((await s.mails()).filter((m) => /new request/.test(m.subject)).length, 1);
  const id = db.get('SELECT id FROM orders').id, move = (from, to) => o.post(o.at(`/requests/${id}`), { from, to }); assert.match((await move('new', 'confirmed')).headers.get('location'), /ok=toldconfirmed/); assert.match((await move('new', 'cancelled')).headers.get('location'), /ok=moved/, 'an old page changes nothing'); assert.equal(db.get('SELECT status FROM orders').status, 'confirmed'); await move('confirmed', 'done');
  assert.deepEqual((await news()).messages.slice(1).map((m) => m.body), [fill(ORDER.en.saidConfirmed, 101), fill(ORDER.en.saidDone, 101)]); assert.equal((await news()).waiting, false);
  // A later price changes nothing in an order that was already made.
  db.run('UPDATE kinds SET price=1'); assert.match((await o.get(o.at('/requests?show=finished'))).html, /1,700\.50 birr/); const rep = (await o.get(o.at('/report'))).html; assert.match(rep, /Requests in these 7 days/); assert.match(rep, /1,700\.50 birr/);
  assert.equal((await s.widget(o.shop(), 'history', { chat: lost.data.chat })).data.requests, true); const mine = JSON.parse((await o.get('/app/account/data')).html).shops[0]; assert.equal(mine.requests[0].lines.length, 2); assert.equal(mine.products.length, 2);
});
test('what a customer types is checked, and spam and card numbers are turned away', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x); await x.on('order'); const k = x.kind('Coffee').id, ok = { total: 80050, lines: [{ kind: k, count: 1 }] }, what = async (v) => { const r = await x.order({ ...ok, ...v }); return r.data.what || r.status; };
  assert.equal(await what({ lines: [], total: null }), 'badPick'); assert.equal(await what({ name: ' ' }), 'badName'); assert.equal(await what({ phone: '12' }), 'badPhone'); assert.equal(await what({ phone: 'call me' }), 'badPhone'); assert.equal(await what({ place: '' }), 'badPlace'); assert.equal(await what({ note: 'my card is 4242 4242 4242 4242' }), 'noCards'); assert.equal(await what({ kind: 'stay' }), 'shut'); assert.equal(await what({ idem: 'x' }), 'badNumber');
  for (const lines of [[{ kind: k, count: -1 }], [{ kind: k, count: 1.5 }], [{ kind: k, count: 1000 }], 'x', [null]]) assert.notEqual(await what({ lines }), 200); assert.equal(await what({ lines: [{ kind: 999999, count: 1 }] }), 'changed'); assert.equal(db.get('SELECT count(*) n FROM orders').n, 0);
  assert.equal(await what({ name: 'የሐና <b>', place: '\u202egnp.exe', note: 'a\nb' }), 200); const w = db.get('SELECT * FROM orders'); assert.deepEqual([w.name, w.place, w.note], ['የሐና <b>', 'gnp.exe', 'a b']); assert.ok((await o.get(o.at('/requests'))).html.includes('የሐና &lt;b&gt;'));
  // Another shop's product can't be ordered here.
  const r = await s.owner('r@example.com', { shop: 'Rival', website: 'rival.example' }); await r.post(r.at('/products/new'), { name: 'Theirs', kid: '', kprice: '5', kstock: '0', do: 'save' }); assert.equal(await what({ lines: [{ kind: db.get("SELECT k.id FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.name='Theirs'").id, count: 1 }], total: 500 }), 'changed');
  // Five may wait in one chat. More from one place in an hour are stopped.
  const chat = (await x.order(ok)).data.chat; for (let i = 0; i < 4; i++) assert.equal((await x.order({ ...ok, chat })).status, 200); assert.equal((await x.order({ ...ok, chat })).data.what, 'many'); let last = 0; for (let i = 0; i < 30 && last !== 429; i++) last = (await x.order(ok)).status; assert.equal(last, 429);
  assert.ok(hasCard('5555-5555-5555-4444') && !hasCard('+251 911 234567') && !hasCard('1234 5678 9012 3456')); assert.equal(cleanPhone('+251 (911) 23-45-67'), '+251 (911) 23-45-67'); assert.equal(cleanPhone('٠٩١١٢٣٤٥٦٧'), '0911234567');
  // No requests for a paused shop, a closed chat, a plan that ended, or the made-up shop.
  for (const [q, back] of [['UPDATE shops SET chat_on=0', 'UPDATE shops SET chat_on=1'], ['UPDATE accounts SET paused_at=1', 'UPDATE accounts SET paused_at=NULL'], ['UPDATE accounts SET trial_ends_at=1', 'UPDATE accounts SET trial_ends_at=9e12']]) { db.run(q); assert.deepEqual(s.app.orders.open(o.shop()), [], q); db.run(back); } assert.deepEqual(s.app.orders.open({ ...db.get('SELECT * FROM shops WHERE key=?', s.app.demoKey), asks: 'order' }), []);
});
test('a day and time, or a stay, is asked for and never booked by itself', async (t) => {
  const x = await shop(t), { s, o, db } = x; await x.on('visit', 'stay'); const today = '2026-12-21', ask = async (v) => { const r = await x.order({ kind: 'visit', place: '', day: '2026-12-23', time: '15:00', lines: [], ...v }); return r.data.what || r.data.requests[0].lines; };
  assert.equal(await ask({ day: '2026-12-20' }), 'badDay'); assert.equal(await ask({ day: '2028-01-01' }), 'badDay'); assert.equal(await ask({ day: 'soon' }), 'badDay'); assert.equal(await ask({ time: '25:00' }), 'badTime'); assert.equal(await ask({ day: today, time: '00:30' }), 'badTime', 'that time has passed'); assert.equal(await ask({ kind: 'stay', nights: 0 }), 'badNumber'); assert.equal(await ask({ kind: 'stay', nights: 2, people: 500 }), 'badNumber');
  assert.equal(await ask({ people: 2 }), 'Day: Wed, December 23, 2026\nTime: 3:00 PM\nHow many people? 2'); assert.match(await ask({ kind: 'stay', nights: 3 }), /Day you arrive: .*\nNights: 3/); assert.match(await ask({ lang: 'am' }), /3:00 PM \(ከቀኑ 9:00\)/); assert.match(await ask({ lang: 'am' }), /ታኅሣሥ 14 \(ዲሴምበር 23, 2026\)/); assert.ok(db.all('SELECT status FROM orders').every((r) => r.status === 'new')); assert.equal(localTime('14:30', 'de'), '14:30'); assert.match(localDay('2026-12-23', 'om'), /A\.L\.I \(/); assert.ok(s && o);
});
test('a customer takes a request back, and personal details go after a clear time', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x); await x.on('order'); const ok = { total: 80050, lines: [{ kind: x.kind('Coffee').id, count: 1 }] }, a = (await x.order(ok)).data, id = a.requests[0].id;
  const other = (await x.order(ok)).data; await s.widget(o.shop(), 'take-back', { chat: other.chat, id }); assert.equal(db.get('SELECT status FROM orders WHERE id=?', id).status, 'new', 'not from another chat'); const r = await s.widget(o.shop(), 'take-back', { chat: a.chat, id, lang: 'en' }); assert.equal(r.data.requests[0].status, 'cancelled'); assert.match((await o.get(o.at('/requests?show=finished'))).html, /The customer took it back/);
  assert.match((await o.post(o.at(`/requests/${id}`), { from: 'cancelled', to: 'confirmed' })).headers.get('location'), /moved/); const o2 = other.requests[0].id; await o.post(o.at(`/requests/${o2}`), { from: 'new', to: 'confirmed' }); assert.equal((await s.widget(o.shop(), 'take-back', { chat: other.chat, id: o2 })).data.requests[0].status, 'confirmed', 'the shop already counts on it');
  s.clock.t += 31 * DAY; s.app.jobs.cleanUp(); const one = db.get('SELECT * FROM orders WHERE id=?', id), open = db.get('SELECT * FROM orders WHERE id=?', o2); assert.deepEqual([one.name, one.phone, one.place, one.note], ['', '', '', '']); assert.equal(one.total, 80050); assert.equal(open.name, 'Sara', 'an open one keeps them'); s.clock.t += 60 * DAY; s.app.jobs.cleanUp(); assert.equal(db.get('SELECT phone FROM orders WHERE id=?', o2).phone, ''); assert.equal(db.get("SELECT count(*) n FROM orders WHERE name!='' OR phone!='' OR place!=''").n, 0); await o.post('/login', { email: 'owner@example.com', password: 'correct horse battery' }); assert.match((await o.get(o.at('/requests?show=confirmed'))).html, /were deleted, as the privacy page says/);
});
test('an answer about something that is sold out always says so, and the AI never reads the requests', async (t) => {
  const x = await shop(t, { app: { ai: scriptedAi((i) => { const f = i.facts.find((y) => y.topic === 'Coffee'); return { fact_ids: [`fact_${f.id}`], answer: 'It costs 800.50 birr per kg.' }; }) } }), { s, o, db } = x; await two(x); await x.on('order'); const k = x.kind('Coffee').id, a = (await x.order({ total: 80050, lines: [{ kind: k, count: 1 }], note: 'SECRET' })).data;
  await o.post(o.at(`/products/stock/${k}`), { stock: 'no' }); const said = (await s.widget(o.shop(), 'ask', { question: 'How much is coffee?', chat: a.chat })).data.answer; assert.match(said, /800\.50 birr per kg\.\n\nSold out right now: Coffee\./); assert.ok(!JSON.stringify(s.app.ai.seen).includes('Your request')); assert.ok(!JSON.stringify(s.app.ai.seen).includes('SECRET')); assert.ok(db);
});
test('a product photo is shown only from that shop, and stays as long as the product does', async (t) => {
  const x = await shop(t), { s, o, db } = x, jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40)]), up = async (b) => JSON.parse((await o.raw(o.at('/photos'), b, { 'x-csrf': await o.csrf(), 'content-type': 'application/octet-stream' })).html).name, a = await up(jpg), loose = await up(jpg);
  await x.add({ name: 'Lamp', kprice: '5', photo: a }); const get = (n, shop = o.shop()) => fetch(`${s.base}/w/v1/${shop.key}/photo/${n}`); const r = await get(a); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/jpeg'); assert.equal((await get(loose)).status, 404, 'a photo that is in no product stays private'); const other = await s.owner('r@example.com', { shop: 'R', website: 'r.example' }); assert.equal((await get(a, other.shop())).status, 404);
  s.clock.t = Date.now() + 5 * DAY; s.app.jobs.cleanUp(); assert.equal((await get(a)).status, 200); assert.ok(!s.app.posts.readPhoto(o.shopId, loose)); await x.add({ name: 'Big', kprice: '5', photo: await up(Buffer.concat([jpg, Buffer.alloc(1.3e6)])) }).then((q) => assert.match(q.html, /too large for customers/)); await o.post(o.at(`/products/${db.get("SELECT id FROM products WHERE name='Lamp'").id}/delete`)); assert.ok(!s.app.posts.readPhoto(o.shopId, a));
});

// ---- Telegram
const TOKEN = `12345678:${'a'.repeat(35)}`;
async function bot(t, o) {
  const x = await shop(t, o), g = { sent: [], edits: [], n: 100, u: 1 }, { s, o: owner } = x; let secret = '';
  s.world.telegram = ({ path, body }) => { const m = path.split('/').at(-1); if (m === 'getMe') return { body: { ok: true, result: { id: 12345678, username: 'weyra_bot' } } }; if (m === 'setWebhook') secret = body.secret_token; if (m === 'sendMessage') { g.sent.push(body); return { body: { ok: true, result: { message_id: ++g.n } } }; } if (m === 'editMessageText') g.edits.push(body); return { body: { ok: true, result: true } }; };
  await owner.post(owner.at('/telegram'), { token: TOKEN });
  const raw = (u) => fetch(`${s.base}/tg/${owner.shop().key}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify({ update_id: g.u++, ...u }) }).then(async (r) => { assert.equal(r.status, 200); await s.app.bots.idle(); });
  const from = (id, lang) => ({ id, first_name: `P${id}`, language_code: lang });
  return { ...x, g, write: async (id, text, { lang = 'en', ...more } = {}) => { const k = g.sent.length; await raw({ message: { message_id: ++g.n, chat: { id, type: 'private' }, from: from(id, lang), text, ...more } }); return g.sent.slice(k); }, press: async (id, data, lang = 'en') => { const k = g.sent.length; await raw({ callback_query: { id: 'c', from: from(id, lang), data, message: { message_id: 7, text: 'before', chat: { id, type: 'private' } } } }); return g.sent.slice(k); } };
}
const keys = (m) => m.reply_markup.inline_keyboard.flat().map((b) => b.callback_data);
test('in Telegram a customer picks, orders, and hears what becomes of it', async (t) => {
  const x = await bot(t), { s, o, db, g } = x, W = ow('en'); await two(x); await x.on('order'); const pot = x.kind('Clay pot, small').id, code = (await o.get(o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`);
  const [hi] = await x.write(5, '/start'); assert.equal(hi.reply_markup.keyboard[0][0].text, W.order); const [first] = await x.write(5, W.order); assert.match(first.text, /Tap what you want/); assert.ok(keys(first).includes(`c:add:${pot}`)); assert.ok(!keys(first).includes('c:go'), 'nothing is picked yet');
  await x.press(5, `c:add:${pot}`); await x.press(5, `c:add:${pot}`); assert.match(g.edits.at(-1).text, /2 × Clay pot, small: 900 birr/); await x.press(5, `c:add:${x.kind('Coffee').id}`); await x.press(5, `c:sub:${x.kind('Coffee').id}`); assert.ok(!g.edits.at(-1).text.includes('Coffee'));
  let [m] = await x.press(5, 'c:go'); assert.equal(m.text, W.askName); const mid = await x.write(5, 'How much is delivery?'); assert.match(mid[0].text, /150 birr/); assert.equal(mid[1].text, W.askName, 'a question in between is answered, and the step waits'); [m] = await x.write(5, 'Sara'); assert.equal(m.text, W.askPhone); assert.equal(m.reply_markup.keyboard[0][0].request_contact, true);
  [m] = await x.write(5, 'later'); assert.match(m.text, /check your phone number/); [m] = await x.write(5, undefined, { contact: { phone_number: '251911234567' } }); assert.match(m.text, /Where should it go/); [m] = await x.write(5, '4242 4242 4242 4242'); assert.match(m.text, /never write card/); [m] = await x.write(5, 'Bole'); assert.match(m.text, /2 × Clay pot, small: 900 birr\nTotal: 900 birr[\s\S]*Sara[\s\S]*251911234567[\s\S]*Bole[\s\S]*counts only after/); assert.equal(db.get('SELECT count(*) n FROM orders').n, 0);
  // The price changes just before the customer sends it.
  db.run('UPDATE kinds SET price=50000 WHERE id=?', pot); const again = await x.press(5, 'c:send'); assert.match(again[0].text, /A price changed[\s\S]*2 × Clay pot, small: 1,000 birr/); await x.press(5, 'c:go'); await x.write(5, 'Sara'); await x.write(5, '0911234567'); await x.write(5, 'Bole'); const sent = await x.press(5, 'c:send'); assert.ok(sent.some((q) => q.chat_id === '5' && q.text === fill(W.sent, 101))); await x.press(5, 'c:send'); assert.equal(db.get('SELECT count(*) n FROM orders').n, 1);
  // The owner gets it with buttons. A stranger's press does nothing.
  const note = g.sent.find((q) => q.chat_id === '999' && /New request/.test(q.text)), id = db.get('SELECT id FROM orders').id; assert.match(note.text, /1,000 birr[\s\S]*Phone: 0911234567/); assert.deepEqual(keys(note), [`o:c:${id}`, `o:x:${id}`]); await x.press(5, `o:c:${id}`); assert.equal(db.get('SELECT status FROM orders').status, 'new'); await x.press(999, `o:c:${id}`); await s.app.bots.send(); assert.equal(db.get('SELECT status FROM orders').status, 'confirmed'); assert.ok(g.sent.some((q) => q.chat_id === '5' && q.text === fill(W.saidConfirmed, 101))); assert.deepEqual(keys(g.edits.at(-1)), [`o:d:${id}`, `o:x:${id}`]);
  await x.press(999, `o:x:${id}`); await s.app.bots.send(); assert.ok(g.sent.some((q) => q.chat_id === '5' && q.text === fill(W.saidCancelled, 101))); await x.press(999, `o:c:${id}`); assert.equal(db.get('SELECT status FROM orders').status, 'cancelled', 'an old button changes nothing');
  await x.write(5, W.order); [m] = await x.write(5, W.stop); assert.equal(m.text, W.stopped); assert.equal(db.get('SELECT count(*) n FROM carts').n, 0); assert.match((await x.write(5, 'How much is delivery?'))[0].text, /150 birr/);
});
test('in Telegram a day and time is picked with buttons that show both clocks, and the owner can try it', async (t) => {
  const x = await bot(t), { s, o, db, g } = x, W = ow('am'); await x.on('visit'); let [m] = await x.write(7, W.visit, { lang: 'am' }); assert.equal(m.text, W.askDay); assert.match(m.reply_markup.inline_keyboard[1][0].text, /ታኅሣሥ 14 \(23\/12\)/); const day = '2026-12-23'; [m] = await x.press(7, `c:day:${day}`, 'am'); assert.equal(m.text, W.askTime); assert.ok(m.reply_markup.inline_keyboard.flat().some((k) => k.text === '3:00 PM (ከቀኑ 9:00)' && k.callback_data === 'c:time:15:00'));
  await x.press(7, 'c:time:15:00', 'am'); await x.write(7, 'ሐና', { lang: 'am' }); [m] = await x.write(7, '0911234567', { lang: 'am' }); assert.match(m.text, /3:00 PM \(ከቀኑ 9:00\)/); const back = await x.press(7, 'c:send', 'am'); const row = db.get('SELECT * FROM orders'); assert.deepEqual([row.kind, row.day, row.time, row.name, row.lang], ['visit', day, '15:00', 'ሐና', 'am']); const take = keys(back.at(-1))[0]; assert.equal(take, `c:back:${row.id}`); await x.press(8, take); assert.equal(db.get('SELECT status FROM orders').status, 'new', 'only the one who asked'); await x.press(7, take, 'am'); assert.equal(db.get('SELECT status FROM orders').status, 'cancelled');
  // The owner tries it. Nothing is saved, and it is said in the owner's language.
  await o.post('/language', { lang: 'om', back: '/app' }); const code = (await o.get(o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; await x.write(999, `/start ${code}`); await x.write(999, ow('en').visit); await x.press(999, `c:day:${day}`); await x.press(999, 'c:time:15:00'); await x.write(999, 'Me'); await x.write(999, '0911234567'); await x.press(999, 'c:send'); assert.equal(db.get('SELECT count(*) n FROM orders').n, 1); assert.equal(g.edits.at(-1).text, OM['This was only a try, so no request was saved. A customer sends it here, and it comes to you.']); assert.ok(s);
});
