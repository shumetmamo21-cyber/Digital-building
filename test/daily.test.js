// The owner's daily work: undo after a delete, searching, table files, reports for 7, 30 and 90 days, and one open reply.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { bot, shop, two } from './shop.js';
import { startApp, START } from './helpers.js';
import { fold, has, isPhone, wordsOf } from '../src/find.js';
import { tableFile } from '../src/table-file.js';
import { readSheet } from '../src/sheet.js';

const DAY = 86400000, TABLES = ['facts', 'pairs', 'products', 'kinds', 'orders', 'order_lines', 'chats', 'messages', 'questions', 'askers', 'carts', 'posts', 'targets'];
const all = (db) => Object.fromEntries(TABLES.map((t) => [t, db.all(t === 'askers' || t === 'pairs' ? `SELECT * FROM ${t} ORDER BY 1, 2` : `SELECT rowid AS _r, * FROM ${t} ORDER BY 1`).map((r) => ({ ...r }))]));
const keyOf = (r) => new URL(r.headers.get('location'), 'http://x').searchParams.get('undo');
const undo = async (who, r) => { const u = await who.post('/app/undo', { key: typeof r === 'string' ? r : keyOf(r), at: typeof r === 'string' ? '//evil.example' : new URL(r.headers.get('location'), 'http://x').pathname }); return u.headers.get('location'); };
const ask = async (x, q, more) => (await x.s.widget(x.o.shop(), 'ask', { question: q, ...more })).data;
const file = async (x, at) => { const r = await fetch(x.s.base + at, { headers: { cookie: [...x.o.jar].map(([k, v]) => `${k}=${v}`).join('; ') } }); return { r, rows: readSheet(Buffer.from(await r.arrayBuffer())) }; };

test('undo brings back exactly what was deleted: a fact, a product, a chat, a post, a question and the details in a request', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x); await x.on('order');
  await o.post(o.at('/facts'), { topic: 'Courier', body: 'We deliver in the city in 2 days for 150 birr.' }); await o.post(o.at('/facts'), { topic: 'Shipping', body: 'We deliver in the city in 3 days for 200 birr.' });
  await o.post(o.at('/posts/new'), { body: 'New pots are here', date: '2026-12-28', time: '10:00', do: 'draft' });
  const a = await ask(x, 'Do you repair broken violins?'); assert.equal(a.status, 'passed'); await ask(x, 'Do you sell elephants?', { chat: a.chat, token: a.token });
  assert.equal((await x.order({ total: 160100, lines: [{ kind: x.kind('Coffee').id, count: 2 }], chat: a.chat, token: a.token })).status, 200); const other = await ask(x, 'Do you repair broken violins?', { chat: undefined }); assert.ok(other);
  const id = (sql) => db.get(sql).id, before = all(db), same = (what) => assert.deepEqual(all(db), before, what);
  for (const [what, url, left] of [
    ['fact', `/facts/${id("SELECT id FROM facts WHERE topic='Courier'")}/delete`, () => !db.get("SELECT 1 FROM facts WHERE topic='Courier'")],
    ['product', `/products/${id("SELECT id FROM products WHERE name='Coffee'")}/delete`, () => !x.fact('Coffee') && db.get('SELECT kind_id k FROM order_lines').k === null],
    ['chat', `/chats/${id('SELECT id FROM chats ORDER BY id LIMIT 1')}/delete`, () => db.get('SELECT name n FROM orders').n === '' && !db.get("SELECT 1 FROM questions WHERE body LIKE '%elephants%'") && db.get("SELECT 1 FROM questions WHERE body LIKE '%violins%'")],
    ['post', `/posts/${id('SELECT id FROM posts')}/delete`, () => !db.get('SELECT 1 FROM posts')],
    ['question', `/questions/${id("SELECT id FROM questions WHERE body LIKE '%violins%'")}/dismiss`, () => db.get("SELECT 1 FROM questions WHERE status='dismissed'")],
    ['details', `/requests/${id('SELECT id FROM orders')}/forget`, () => db.get('SELECT phone p FROM orders').p === ''],
  ]) {
    const r = await o.post(o.at(url)); assert.ok(left(), `${what} is gone at once`); assert.ok(keyOf(r), what);
    const page = await o.get(r.headers.get('location')); assert.match(page.html, /action="\/app\/undo"/); assert.match(page.html, /<button>Undo<\/button>/);
    s.clock.t += 20000; const to = await undo(o, r); assert.match(to, /ok=undone/, `${what} ${to}`); same(what); assert.match((await o.get(to)).html, /It is back\./);
    assert.match(await undo(o, r), /ok=undolate/, 'only once'); same(what); assert.doesNotMatch((await o.get(r.headers.get('location'))).html, /action="\/app\/undo"/, 'no button that does nothing');
  }
  assert.equal(s.app.undo.size(), 0);
});

test('undo is only for the same account, only for a minute, and leaves nothing behind in the database', async (t) => {
  const x = await shop(t), { s, o, db } = x, other = await s.owner('other@example.com', { shop: 'Other', website: 'other.example' });
  await o.post(o.at('/facts'), { topic: 'Secret', body: 'The hidden word is zebra.' }); const del = () => o.post(o.at(`/facts/${db.get("SELECT id FROM facts WHERE topic='Secret'").id}/delete`));
  let r = await del(); assert.equal(await undo(other, r), `${o.at('/facts')}?ok=undolate`); assert.equal(await undo(o, 'made-up'), '/app?ok=undolate'); assert.doesNotMatch((await other.get(`/app?ok=deleted&undo=${keyOf(r)}`)).html, /action="\/app\/undo"/);
  assert.equal((await s.browser().post('/app/undo', { key: keyOf(r) })).status, 401); assert.equal(db.get("SELECT count(*) n FROM facts WHERE topic='Secret'").n, 0);
  for (const { name } of db.all("SELECT name FROM sqlite_master WHERE type='table'")) assert.doesNotMatch(JSON.stringify(db.all(`SELECT * FROM ${name}`)), /zebra/, name);
  assert.match(await undo(o, r), /undone#f\d+$/); r = await del(); s.clock.t += 60001; const to = await undo(o, r); assert.match(to, /undolate/); assert.match((await o.get(to || '/app')).html, /note bad[^>]*>.*too late to undo/s); assert.equal(db.get("SELECT count(*) n FROM facts WHERE topic='Secret'").n, 0);
  // Two presses in the same moment bring it back once.
  await o.post(o.at('/facts'), { topic: 'Secret', body: 'The hidden word is zebra.' }); r = await del(); const both = await Promise.all([undo(o, r), undo(o, r)]); assert.equal(both.filter((u) => /undone/.test(u)).length, 1); assert.equal(db.get("SELECT count(*) n FROM facts WHERE topic='Secret'").n, 1);
  // Of very many deletes, only the last ones are kept, so nobody can fill the memory.
  for (let i = 0; i < 30; i++) { await o.post(o.at('/facts'), { topic: `F${i}`, body: 'Some text.' }); await o.post(o.at(`/facts/${db.get('SELECT max(id) id FROM facts').id}/delete`)); } assert.equal(s.app.undo.size(), 20);
});

test('undo keeps to the plan, a changed currency and what happened in the meantime', async (t) => {
  const x = await shop(t), { o, db } = x; await two(x); const pot = db.get("SELECT id FROM products WHERE name='Clay pot'").id;
  let r = await o.post(o.at(`/products/${pot}/delete`)); await o.post(o.at('/products/settings'), { currency: 'USD', sure: 'USD' }); assert.match(await undo(o, r), /undone/); assert.match(x.fact('Clay pot, large').body, /\$1,200/); await o.post(o.at('/products/settings'), { currency: 'ETB', sure: 'ETB' });
  const many = (n) => { for (let i = 0; i < n; i++) db.run("INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,0,0)", o.shopId, `M${i}`, 'x'); };
  r = await o.post(o.at(`/products/${pot}/delete`)); many(3000); assert.match(await undo(o, r), /undofull/); assert.equal(db.get('SELECT count(*) n FROM products').n, 1, 'no way around the limit of a plan'); db.run("DELETE FROM facts WHERE topic LIKE 'M%'");
  // A shop that was deleted in that minute takes everything with it.
  r = await o.post(o.at(`/products/${db.get('SELECT id FROM products').id}/delete`)); db.run('DELETE FROM shops WHERE id=?', o.shopId); assert.match(await undo(o, r), /undolate/); assert.equal(db.get('SELECT count(*) n FROM products').n, 0);
});

test('a photo is off the disk at once, and comes back with its post or product', async (t) => {
  const x = await shop(t), { s, o, db } = x, png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const up = await o.raw(o.at('/photos'), png, { 'content-type': 'application/octet-stream', 'x-csrf': await o.csrf() }), { name } = JSON.parse(up.html), disk = path.join(s.dir, 'photos', String(o.shopId), name); await x.add({ name: 'Cup', kprice: '90', photo: name }); assert.ok(fs.existsSync(disk));
  const r = await o.post(o.at(`/products/${db.get('SELECT id FROM products').id}/delete`)); assert.ok(!fs.existsSync(disk)); assert.match(await undo(o, r), /undone/); assert.deepEqual(fs.readFileSync(disk), png);
});

test('a person on Telegram who wrote again after the delete keeps their new chat', async (t) => {
  const x = await bot(t), { o, db } = x; await x.write(77, 'Do you sell elephants?'); const old = db.get('SELECT * FROM chats WHERE tg_chat=?', '77');
  const r = await o.post(o.at(`/chats/${old.id}/delete`)); await x.write(77, 'Hello?'); const now = db.get('SELECT * FROM chats WHERE tg_chat=?', '77'); assert.notEqual(now.id, old.id);
  assert.match(await undo(o, r), new RegExp(`/chats/${old.id}\\?ok=undone`)); assert.equal(db.get('SELECT count(*) n FROM chats WHERE tg_chat=?', '77').n, 1); assert.equal(db.get('SELECT tg_chat t FROM chats WHERE id=?', old.id).t, null); assert.equal(db.get('SELECT chat_id c FROM askers').c, now.id, 'the reply goes to the chat that is open'); const k = x.g.sent.length; await o.post(o.at(`/questions/${db.get('SELECT id FROM questions').id}`), { reply: 'No elephants, sorry.' }); await x.s.app.bots.send(); assert.ok(x.g.sent.slice(k).some((m) => /No elephants/.test(m.text)), 'and it arrives'); assert.match((await o.get(o.at(`/chats/${old.id}`))).html, /elephants/);
});

test('searching reads letters the way people write them', () => {
  assert.equal(fold('  ÉCOLE  Crème '), 'ecole creme'); assert.equal(fold('ሐኪም ኀይል ሃሳብ ሠላም ዐይን ፀሐይ'), fold('ሀኪም ሀይል ሀሳብ ሰላም አይን ጸሀይ')); assert.equal(fold("ba’ee ba'ee baʼee"), 'baee baee baee'); assert.equal(fold(null), '');
  assert.ok(has(wordsOf('POT large'), 'Clay pot', 'Large')); assert.ok(!has(wordsOf('pot red'), 'Clay pot')); assert.equal(wordsOf('a b c d e f g h').length, 8); assert.ok(!has(wordsOf("'"), 'anything'), 'a sign alone finds nothing'); assert.ok(has(wordsOf(''), 'x'));
  for (const kept of ['0911 23 00 67', '+251 911 230067', '251911230067', '00251911230067']) for (const p of ['0911230067', '+251 911 23 00 67', '00251911230067', '911-230-067', '0067', '00 67', '0911', '+251911', '+251 911 23']) assert.ok(isPhone(p, kept), `${p} in ${kept}`);
  assert.ok(!isPhone('067', '0911230067')); assert.ok(!isPhone('1234', '0911230067')); assert.ok(!isPhone('Sara', '0911230067'));
});

test('facts, products, chats and requests can be searched and filtered, each shop only its own', async (t) => {
  const x = await shop(t), { s, o, db } = x, h = async (at) => (await o.get(o.at(at))).html; await two(x); for (const n of ['Cup', 'Bowl', 'Plate', 'Jar']) await x.add({ name: n, kprice: n === 'Jar' ? '' : '10' }); await x.on('order');
  db.run('DELETE FROM facts WHERE kind_id IS NULL'); for (const [a, b] of [['Delivery', 'We deliver to Bole for 150 birr.'], ['ዋጋ', 'ሠላም ሱቅ'], ['Returns', '7 days'], ['Parking', 'Behind the shop'], ['Phone', '0911'], ['Payment', 'Cash <b>only</b>']]) await o.post(o.at('/facts'), { topic: a, body: b });
  const names = (html) => [...html.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => m[1]);
  assert.match(await h('/facts'), /role="search"/); let p = await h('/facts?q=bole'); assert.match(p, /1 found\./); assert.match(p, /We deliver to Bole/); assert.doesNotMatch(p, /Behind the shop/); assert.match(await h('/facts?q=ሰላም'), /ሠላም ሱቅ/);
  p = await h(`/facts?q=${encodeURIComponent('"><script>x</script>')}`); assert.match(p, /0 found\./); assert.doesNotMatch(p, /<script>x/); assert.doesNotMatch(p, /No facts yet/);
  const a = await ask(x, 'Do you deliver to Bole?'); assert.equal(a.status, 'answered'); assert.match(await h('/facts?only=used'), /1 found\./); assert.match(await h('/facts?only=unused'), /5 found\./); assert.doesNotMatch(await h('/facts?only=drop'), /found\./);
  assert.deepEqual(names(await h('/products?q=pot')), ['Clay pot']); assert.deepEqual(names(await h('/products?q=LARGE')), ['Clay pot']); assert.deepEqual(names(await h('/products?only=noprice')), ['Jar']);
  await o.post(o.at(`/products/stock/${x.kind('Cup').id}`), { stock: 'no' }); assert.deepEqual(names(await h('/products?only=out')), ['Cup']);
  const back = await o.post(o.at(`/products/stock/${x.kind('Cup').id}`), { stock: 'yes', from: 'q=cu&only=out&ok=paused&x=//evil' }); assert.equal(back.headers.get('location'), `${o.at('/products')}?q=cu&only=out&ok=instock#p${x.kind('Cup').product_id}`);
  await ask(x, 'Do you sell elephants?'); await x.order({ total: 160100, lines: [{ kind: x.kind('Coffee').id, count: 2 }], name: 'Hana <i>', phone: '+251 911 234567', place: 'ሐዋሳ' }); await x.order({ total: 1000, lines: [{ kind: x.kind('Cup').id, count: 1 }], name: 'Bekele', phone: '0922 00 00 01' });
  assert.match(await h('/chats?q=elephants'), /1 found\./); assert.match(await h('/chats?only=passed'), /1 found\./); assert.match(await h('/chats?only=wrong'), /0 found\./); assert.match(await h('/chats?only=request'), /2 found\./); assert.match(await h(`/chats?q=${encodeURIComponent("' OR 1=1 --")}`), /0 found\./);
  const num = db.get('SELECT max(number) n FROM orders').n; for (const [q, n] of [['hana', 1], ['0911234567', 1], ['0911 23', 1], ['ሀዋሳ', 1], ['coffee', 1], [String(num), 1], [`#${num}`, 1], ['zzz', 0], ['091', 0]]) assert.match(await h(`/requests?q=${encodeURIComponent(q)}`), new RegExp(`${n} found\\.`), q);
  await o.post(o.at(`/requests/${db.get("SELECT id FROM orders WHERE name='Bekele'").id}`), { from: 'new', to: 'confirmed' }); assert.match(await h('/requests?q=bekele'), /Bekele/, 'whatever became of it'); s.clock.t += 8 * DAY; assert.match(await h('/requests?only=week'), /0 found\./); assert.match(await h('/requests?only=month'), /2 found\./);
  const other = await s.owner('other@example.com', { shop: 'Other', website: 'other.example' }); for (const at of ['/facts?q=bole', '/products?q=pot', '/chats?q=elephants', '/requests?q=hana']) assert.match((await other.get(other.at(at))).html, /0 found\./, at);
  assert.equal((await other.get(o.at('/requests/table'))).status, 404);
  // Pages of a long search keep the words.
  for (let i = 0; i < 65; i++) { db.run('INSERT INTO chats(shop_id,token_hash,created_at,last_at) VALUES(?,?,?,?)', o.shopId, `n${i}`, i, s.clock.t + i); db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES((SELECT max(id) FROM chats),'visitor',?,?)", `Giraffe ${i}`, i); }
  p = await h('/chats?q=giraffe&page=1'); assert.match(p, /65 found\./); assert.match(p, /q=giraffe&amp;page=2/); assert.equal([...p.matchAll(/Giraffe \d+/g)].length, 30); assert.match(p, /Giraffe 34</); assert.equal([...(await h('/chats?q=giraffe&page=2')).matchAll(/Giraffe \d+/g)].length, 5);
});

test('a table file holds everything as text or a number, never as a formula', async (t) => {
  const x = await shop(t), { s, o } = x; await two(x); await x.on('order'); await x.add({ name: '=HYPERLINK("http://evil.example","x")', about: '@SUM(1+1)*cmd|\' /C calc\'!A0', kprice: '5' });
  await x.order({ total: 160100, lines: [{ kind: x.kind('Coffee').id, count: 2 }], name: '=1+1', phone: '+251 911 234567', place: '-2+3 <b> & "x"', note: '\tcmd _x003D_1' });
  let { r, rows } = await file(x, o.at('/products/table')); assert.match(r.headers.get('content-disposition'), /^attachment; filename="products-2026-12-21\.xlsx"$/); assert.match(r.headers.get('content-type'), /spreadsheetml/); assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.deepEqual(rows[0], ['Name', 'Size or kind', 'Price', 'Currency', 'Unit', 'In stock', 'About']); assert.deepEqual(rows.find((l) => l[0] === 'Coffee').slice(0, 6), ['Coffee', '', '800.5', 'ETB', 'kg', 'Yes']); assert.ok(rows.some((l) => l[0].startsWith('=HYPERLINK')));
  ({ rows } = await file(x, o.at('/requests/table'))); const [head, one] = rows, get = (k) => one[head.indexOf(k)]; assert.equal(get('Total'), '1601'); assert.equal(get('Name'), '=1+1'); assert.equal(get('Phone'), '+251 911 234567'); assert.equal(get('Place'), '-2+3 <b> & "x"'); assert.equal(get('What they asked for'), '2 × Coffee (kg)'); assert.equal(get('Made on'), '2026-12-21 12:00'); assert.equal(get('State'), 'New');
  const raw = tableFile({ name: 'a/b:c', head: ['A'], rows: [['=1+1'], [3], ['_x003D_'], ['\u0000bad\ud800']] }), xml = (await import('node:zlib')).inflateRawSync(raw.subarray(raw.lastIndexOf('xl/worksheets/sheet1.xml', raw.indexOf('PK\u0001\u0002')) + 24)).toString();
  assert.doesNotMatch(xml, /<f\b|t="str"|t="e"/); assert.match(xml, /<c r="A2" s="1" t="inlineStr"><is><t xml:space="preserve">=1\+1</); assert.match(xml, /<c r="A3"><v>3<\/v>/); assert.match(xml, /_x005F_x003D_/); assert.ok(!xml.includes('\u0000'));
  // What was deleted for privacy is not in the file either.
  await o.post(o.at(`/requests/${s.db.get('SELECT id FROM orders').id}/forget`)); ({ rows } = await file(x, o.at('/requests/table'))); assert.doesNotMatch(JSON.stringify(rows), /911|=1\+1|-2\+3/);
  assert.equal((await s.browser().get(o.at('/requests/table'))).status, 303);
});

test('the products in a table file can be read in again, in every language of the app', async (t) => {
  const x = await shop(t), { o } = x; await two(x); await o.post(o.at(`/products/stock/${x.kind('Clay pot, small').id}`), { stock: 'no' });
  for (const lang of ['en', 'am', 'om']) {
    await o.post('/language', { lang }); const { rows } = await file(x, o.at('/products/table')), r = await o.post(o.at('/products/many'), { list: rows.map((l) => l.join('\t')).join('\n') }), html = r.html, vals = (n) => [...html.matchAll(new RegExp(`name="${n}"[^>]*value="([^"]*)"`, 'g'))].map((m) => m[1]);
    assert.deepEqual(vals('n'), ['Clay pot', 'Clay pot', 'Coffee'], lang); assert.deepEqual(vals('k'), ['small', 'large', ''], lang); assert.deepEqual(vals('p'), ['450', '1,200', '800.50'], lang); assert.deepEqual(vals('u'), ['', '', 'kg'], lang); assert.deepEqual([...html.matchAll(/name="s" value="(\d)"( checked)?/g)].map((m) => !!m[2]), [false, true, true], lang);
  }
});

test('the report covers 7, 30 or 90 days, and compares only with days that the app still has', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x); await x.on('order'); db.run('UPDATE shops SET created_at=?', START - 200 * DAY);
  const put = (ago, n) => { for (let i = 0; i < n; i++) { db.run('INSERT INTO chats(shop_id,token_hash,created_at,last_at) VALUES(?,?,?,?)', o.shopId, `r${ago}-${i}`, START - ago * DAY, START - ago * DAY); db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES((SELECT max(id) FROM chats),'visitor','Hi',?)", START - ago * DAY); } };
  put(1, 2); put(10, 3); put(20, 5); put(45, 7); put(80, 11); const get = async (q) => (await o.get(o.at(`/report${q}`))).html, first = (h) => /<b>(\d+)<\/b>questions?(?:<br><span class="soft small">([^<]*))?/.exec(h).slice(1);
  assert.deepEqual(first(await get('')), ['2', '3 the week before']); assert.deepEqual(first(await get('?days=30')), ['10', '7 in the 30 days before']); assert.deepEqual(first(await get('?days=90')), ['28', undefined]); assert.deepEqual(first(await get('?days=9999')), ['2', '3 the week before']);
  assert.match(await get('?days=30'), /days=30" aria-current="page">30 days/); await x.order({ total: 80050, lines: [{ kind: x.kind('Coffee').id, count: 1 }] }); s.clock.t += 20 * DAY; assert.match(await get('?days=30'), /Requests in these 30 days<\/h2><div class="stats">/); assert.match(await get(''), /No requests in these days/);
  // A new shop has nothing to compare with, and an app that keeps chats for a month offers no more than that.
  db.run('UPDATE shops SET created_at=?', s.clock.t - DAY); assert.equal(first(await get(''))[1], undefined); db.run('UPDATE shops SET created_at=?', s.clock.t - 31 * DAY); assert.equal(first(await get('?days=30'))[1], undefined, 'one day is not compared with thirty');
  const short = await startApp({ env: { CHAT_RETENTION_DAYS: '40' } }); t.after(short.stop); const p = await short.owner('a@example.com'), h = (await p.get(p.at('/report?days=90'))).html; assert.match(h, />30 days<\/a>/); assert.doesNotMatch(h, />90 days<\/a>/);
});

test('one reply is open at a time, and what was typed in another stays', async (t) => {
  const x = await shop(t), { o } = x; for (const q of ['Do you sell elephants?', 'Can you repair violins?', 'Is there a swimming pool?']) await ask(x, q);
  const html = (await o.get(o.at('/questions'))).html, tags = [...html.matchAll(/<details class="answer" name="answer"( open)?>/g)].map((m) => !!m[1]); assert.deepEqual(tags, [true, false, false]);
  const id = [...html.matchAll(/id="q(\d+)"/g)].at(-1)[1], r = await o.post(o.at(`/questions/${id}`), { reply: '', topic: 'Pool', learn: 'yes' }), again = r.html; assert.equal(r.status, 422); assert.deepEqual([...again.matchAll(/<details class="answer" name="answer"( open)?>/g)].map((m) => !!m[1]), [false, false, true], 'the one with the mistake');
});

test('what a strict review found: odd orders of deleting, coming back and asking again', async (t) => {
  const x = await shop(t), { s, o, db } = x, facts = () => db.all('SELECT a, b, ok_at FROM pairs').map((r) => ({ ...r })); db.run('DELETE FROM facts');
  // Two facts that belong together, both deleted and both back: the choice between them is still there.
  for (const n of ['one', 'two']) await o.post(o.at('/facts'), { topic: `Fact ${n}`, body: 'Text.' }); const [a, b] = db.all('SELECT id FROM facts ORDER BY id').map((f) => f.id); db.run('INSERT INTO pairs(a,b,ok_at,at) VALUES(?,?,5,5)', a, b); const was = facts();
  const ra = await o.post(o.at(`/facts/${a}/delete`)), rb = await o.post(o.at(`/facts/${b}/delete`)); assert.match(await undo(o, ra), /undone/); assert.deepEqual(facts(), []); assert.match(await undo(o, rb), /undone/); assert.deepEqual(facts(), was);
  // Two customers who asked the same: whichever chat comes back first, both get the reply.
  const c1 = await ask(x, 'Do you repair broken violins?'), c2 = await ask(x, 'Do you repair broken violins?'); assert.ok(c1.chat && c2.chat); const askers = () => db.all('SELECT * FROM askers ORDER BY 2').map((r) => ({ ...r })), both = askers(); assert.equal(both.length, 2);
  const ids = db.all('SELECT id FROM chats ORDER BY id').map((c) => c.id), r1 = await o.post(o.at(`/chats/${ids[0]}/delete`)), r2 = await o.post(o.at(`/chats/${ids[1]}/delete`)); await undo(o, r1); await undo(o, r2); assert.deepEqual(askers(), both); assert.equal(db.get('SELECT count(*) n FROM questions').n, 1);
  // A removed question that somebody asked again stands there once, with everybody who asked.
  const q = db.get('SELECT * FROM questions'), r3 = await o.post(o.at(`/questions/${q.id}/dismiss`)); await ask(x, 'Do you repair broken violins?'); assert.match(await undo(o, r3), /undone/); const open = db.all("SELECT * FROM questions WHERE status='open'"); assert.equal(open.length, 1); assert.equal(open[0].times, 3); assert.equal(askers().length, 3); assert.equal(askers().every((k) => k.question_id === open[0].id), true);
  // Asking what was used most looks past facts that are gone.
  const chat = db.get('SELECT max(id) id FROM chats').id; for (let i = 0; i < 7; i++) { db.run('INSERT INTO facts(id,shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,0,0)', 900 + i, o.shopId, `Top ${i}`, 'x'); for (let j = 0; j < 9 - i; j++) db.run("INSERT INTO messages(chat_id,role,body,status,fact_ids,created_at) VALUES(?,'bot','x','answered',?,?)", chat, `[${900 + i}]`, s.clock.t); }
  db.run('DELETE FROM facts WHERE id BETWEEN 900 AND 905'); assert.match((await o.get(o.at('/report'))).html, /Top 6: 3 times/);
});

test('a post without a place to go comes back as a draft, and one that is on its way by email has no undo', async (t) => {
  const x = await shop(t), { o, db } = x; await o.post(o.at('/channels/reminder'), { network: 'instagram' }); const ch = db.get('SELECT * FROM channels'); assert.ok(ch);
  const plan = async () => { await o.post(o.at('/posts/new'), { body: 'New pots', channel: String(ch.id), date: '2026-12-28', time: '10:00', do: 'plan' }); return db.get('SELECT max(id) id FROM posts').id; };
  let id = await plan(); assert.equal(db.get('SELECT status s FROM posts WHERE id=?', id).s, 'planned'); let r = await o.post(o.at(`/posts/${id}/delete`)); db.run('UPDATE channels SET removed_at=1'); assert.match(await undo(o, r), /undone/); assert.deepEqual({ ...db.get('SELECT status, due_at FROM posts WHERE id=?', id) }, { status: 'draft', due_at: null }); db.run('UPDATE channels SET removed_at=NULL');
  id = await plan(); db.run("UPDATE targets SET status='mailing' WHERE post_id=?", id); r = await o.post(o.at(`/posts/${id}/delete`)); assert.equal(keyOf(r), ''); const page = (await o.get(r.headers.get('location'))).html; assert.match(page, /Deleted\./); assert.doesNotMatch(page, /action="\/app\/undo"/);
});

test('undo keeps to the space for photos, and one shop never takes the undo of another', async (t) => {
  const x = await shop(t), { s, o, db } = x, other = await s.owner('other@example.com', { shop: 'Other', website: 'other.example' }), png = Buffer.concat([fs.readFileSync(new URL('./fixtures/dot.png', import.meta.url)), Buffer.alloc(6e6)]);
  await other.post(other.at('/facts'), { topic: 'Mine', body: 'Text.' }); const theirs = await other.post(other.at(`/facts/${db.get("SELECT id FROM facts WHERE topic='Mine'").id}/delete`)); assert.match((await o.raw(o.at('/photos'), png, { 'content-type': 'application/octet-stream', 'x-csrf': await o.csrf() })).html, /name/);
  const names = [], up = async () => { const { name } = JSON.parse((await o.raw(o.at('/photos'), png, { 'content-type': 'application/octet-stream', 'x-csrf': await o.csrf() })).html); names.push(name); await o.post(o.at('/posts/new'), { body: `P${names.length}`, photo: name, do: 'draft' }); return db.get('SELECT max(id) id FROM posts').id; };
  const gone = []; for (let i = 0; i < 6; i++) gone.push(await o.post(o.at(`/posts/${await up()}/delete`))); assert.match(await undo(o, gone[0]), /undolate/, 'an own older one makes room'); assert.match(await undo(other, theirs), /undone/);
  // While it was away, new photos took its place. The key stays, so that the owner can make room and try again.
  s.app.posts.photoBytes = () => 49e6; const no = await undo(o, gone[5]); assert.match(no, /undofull&undo=/); assert.match((await o.get(no)).html, /note bad undo[\s\S]*Delete something else first/); s.app.posts.photoBytes = () => 0; assert.match(await undo(o, gone[5]), /undone/); assert.ok(fs.statSync(path.join(s.dir, 'photos', String(o.shopId), names[5])).size > 6e6); assert.equal(fs.statSync(path.join(s.dir, 'photos', String(o.shopId), names[5])).mode & 0o777, 0o600);
});

test('searching a very large pile of chats lets everybody else in between', async (t) => {
  const x = await shop(t), { o, db } = x; db.tx(() => { for (let i = 0; i < 6000; i++) { const id = Number(db.run('INSERT INTO chats(shop_id,token_hash,created_at,last_at) VALUES(?,?,?,?)', o.shopId, `b${i}`, i, i).lastInsertRowid); for (let j = 0; j < 4; j++) db.run('INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,?,?,0)', id, j % 2 ? 'bot' : 'visitor', 'የምናደርሰው በከተማ ውስጥ ከ1 እስከ 2 ቀን ባለው ጊዜ ነው። ዋጋው 150 ብር ነው።'); } });
  let longest = 0, last = performance.now(), on = true; const beat = () => { const n = performance.now(); longest = Math.max(longest, n - last); last = n; if (on) setImmediate(beat); }; await o.get(o.at('/chats')); last = performance.now(); beat();
  const r = await o.get(o.at(`/chats?q=${encodeURIComponent('ዝሆን')}`)); on = false; assert.match(r.html, /0 found/); assert.ok(longest < 400, `${Math.round(longest)} ms without a break`); assert.match((await o.get(o.at(`/chats?q=${encodeURIComponent('ዋጋው')}`))).html, /6,?000 found/);
});
