// A shop's own page, for shops without a website.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { shop, two } from './shop.js';
import { openOrders } from './page.js';
import { EMPTY, card, hasBreak, openNow, readTime, week } from '../src/shop-page.js';
import { openDb } from '../src/db.js';

const ZONE = 'Africa/Addis_Ababa', at = (s) => Date.parse(`${s}:00+03:00`), H = (h, more = {}) => ({ ...EMPTY, hours: h, ...more });
const EVERY = (from, to) => Array(7).fill([from, to]), WEEK = [null, ...Array(5).fill(['08:30', '18:00']), ['09:00', '13:00']];
const now = (p, when) => { const r = openNow(p, at(when), ZONE); return r && [r.open, r.until && `${r.until.date} ${r.until.time}`, r.until?.days]; };

test('open or closed goes by the clock of the shop, also after midnight, with a break and over a holiday', () => {
  // 21 December 2026 is a Monday.
  assert.equal(openNow(EMPTY, at('2026-12-21T10:00'), ZONE), null);
  assert.deepEqual(now(H(WEEK), '2026-12-21T08:29'), [false, '2026-12-21 08:30', 0]); assert.deepEqual(now(H(WEEK), '2026-12-21T08:30'), [true, '2026-12-21 18:00', 0]); assert.deepEqual(now(H(WEEK), '2026-12-21T17:59'), [true, '2026-12-21 18:00', 0]);
  assert.deepEqual(now(H(WEEK), '2026-12-21T18:00'), [false, '2026-12-22 08:30', 1]); assert.deepEqual(now(H(WEEK), '2026-12-26T13:00'), [false, '2026-12-28 08:30', 2]); assert.deepEqual(now(H(WEEK), '2026-12-27T10:00'), [false, '2026-12-28 08:30', 1]);
  const brk = H(WEEK, { break_from: '12:30', break_to: '14:00' }); assert.deepEqual(now(brk, '2026-12-21T12:29'), [true, '2026-12-21 12:30', 0]); assert.deepEqual(now(brk, '2026-12-21T13:00'), [false, '2026-12-21 14:00', 0]); assert.deepEqual(now(brk, '2026-12-26T12:45'), [true, '2026-12-26 13:00', 0], 'a break past closing time is no break on that day');
  const late = H([null, ['18:00', '04:00'], null, null, null, null, null], { break_from: '00:30', break_to: '01:30' }); assert.deepEqual(now(late, '2026-12-22T00:10'), [true, '2026-12-22 00:30', 0]); assert.deepEqual(now(late, '2026-12-22T01:00'), [false, '2026-12-22 01:30', 0]); assert.deepEqual(now(late, '2026-12-22T02:00'), [true, '2026-12-22 04:00', 0]); assert.ok(hasBreak(late)); assert.ok(!hasBreak(H(WEEK, { break_from: '20:00', break_to: '21:00' })));
  const bar = H([null, null, null, null, null, ['18:00', '02:00'], ['18:00', '02:00']]); assert.deepEqual(now(bar, '2026-12-26T01:30'), [true, '2026-12-26 02:00', 0]); assert.deepEqual(now(bar, '2026-12-26T02:00'), [false, '2026-12-26 18:00', 0]); assert.deepEqual(now(bar, '2026-12-25T23:00'), [true, '2026-12-26 02:00', 1]); assert.deepEqual(now(bar, '2026-12-27T01:59'), [true, '2026-12-27 02:00', 0]);
  assert.deepEqual(now(H(EVERY('00:00', '00:00')), '2026-12-21T03:00'), [true, null, undefined], 'day and night'); assert.deepEqual(now(H(EVERY('08:00', '00:00')), '2026-12-21T23:00'), [true, '2026-12-22 00:00', 1]);
  const away = H(WEEK, { closed_from: '2026-12-22', closed_to: '2027-01-07' }); assert.deepEqual(now(away, '2026-12-21T10:00'), [true, '2026-12-21 18:00', 0]); assert.deepEqual(now(away, '2026-12-23T10:00'), [false, '2027-01-08 08:30', 16]); assert.deepEqual(now(away, '2027-01-08T10:00'), [true, '2027-01-08 18:00', 0]);
  assert.deepEqual(now(H(WEEK, { closed_from: '2026-12-21' }), '2026-12-21T10:00'), [false, '2026-12-22 08:30', 1], 'one closed day'); assert.deepEqual(now(H([null, ['08:00', '09:00'], null, null, null, null, null], { closed_from: '2026-12-21', closed_to: '2026-12-29' }), '2026-12-21T08:30'), [false, '2027-01-04 08:00', 14]);
  assert.deepEqual(week(H(WEEK)), [[1, 5, ['08:30', '18:00']], [6, 6, ['09:00', '13:00']], [0, 0, null]]);
});
const FORM = { line: 'Handmade pots & baskets', phone: '0911 23 45 67', place: 'Bole Road <2nd floor>', shown: ['products', 'hours', 'place', 'phone'], from1: '08:30', to1: '18:00', from6: '09:00', to6: '13:00', do: 'save' };
// The facts of this shop say nothing about its hours, so that nothing stands against the form. What happens when they do is in truth.test.js.
const setup = async (t, o) => { const x = await shop(t, o); x.db.run("DELETE FROM facts WHERE topic='Opening hours' AND shop_id=?", x.o.shop().id); const send = (v = {}) => x.o.post(x.o.at('/page'), { ...FORM, ...v }), turn = (on) => x.o.post(x.o.at('/page/turn'), { on: on ? 'yes' : 'no' }), url = `/c/${x.o.shop().key}`; return { ...x, send, turn, url, view: async (q = '', b = x.s.browser()) => (await b.get(url + q)) }; };

test('the page is off until its owner has seen it and turned it on, and shows only what they entered', async (t) => {
  const x = await setup(t), { s, o } = x; await two(x); s.clock.t = at('2026-12-21T10:00');
  let h = (await o.get(o.at('/page'))).html; assert.match(h, /Your page is not on yet/); assert.doesNotMatch(h, /See how it looks/); assert.match((await x.view()).html, /id="solo-chat"/);
  let r = await x.send(); assert.equal(r.headers.get('location'), o.at('/page/preview')); h = (await o.get(o.at('/page/preview'))).html; assert.match(h, /Only you see this/); assert.match(h, /noindex/); assert.doesNotMatch(h, /widget\.js/); assert.match((await x.view()).html, /id="solo-chat"/, 'still only the chat');
  assert.equal((await s.browser().get(o.at('/page/preview'))).status, 303); assert.equal((await (await s.owner('other@example.com', { shop: 'Other', website: 'other.example' })).get(o.at('/page/preview'))).status, 404);
  await x.turn(true); h = (await x.view()).html;
  assert.match(h, /<h1 dir="auto"[^>]*>Weyra Home<\/h1>/); assert.match(h, /Handmade pots &amp; baskets/); assert.match(h, /Bole Road &lt;2nd floor&gt;/); assert.match(h, /Open now<\/b><span>until 6:00 PM/); assert.match(h, /href="tel:0911234567"/); assert.match(h, /450 birr/); assert.match(h, /1,200 birr/); assert.match(h, /800\.50 birr \/ kg/);
  assert.match(h, /<dt>Monday<\/dt>/); assert.match(h, /<dt>Tuesday to Friday<\/dt><dd>Closed/); assert.match(h, /widget\.js" data-shop="/); assert.match(h, /data-open-chat=""/); assert.doesNotMatch(h, /data-open-chat="order"/, 'ordering is not on'); assert.doesNotMatch(h, /class="mine"/);
  assert.doesNotMatch(h, new RegExp(o.email)); assert.match(h, /name="robots" content="noindex"/); assert.doesNotMatch((await s.browser().get('/sitemap.xml')).html, new RegExp(o.shop().key));
  await x.on('order', 'visit'); h = (await x.view()).html; assert.match(h, /data-open-chat="order">Order</); assert.match(h, /data-product="\d+" aria-label="Order: Coffee"/);
  // Sold out, left out and deleted products.
  await o.post(o.at(`/products/stock/${x.kind('Coffee').id}`), { stock: 'no' }); h = (await x.view()).html; assert.match(h, /Sold out/); assert.doesNotMatch(h, /Order: Coffee/); assert.ok(h.indexOf('>Clay pot<') < h.indexOf('>Coffee<'), 'sold out comes last');
  const id = x.kind('Coffee').product_id, edit = { name: 'Coffee', unit: 'kg', kid: String(x.kind('Coffee').id), kprice: '800.50', kstock: '0', do: 'save' }; await o.post(o.at(`/products/${id}`), { ...edit, onpage: 'asked' }); h = (await x.view()).html; assert.doesNotMatch(h, />Coffee</); assert.match((await o.get(o.at('/products'))).html, /Not on your page/); assert.ok(x.fact('Coffee'), 'the chat still knows it');
  await o.post(o.at(`/products/${id}`), edit); assert.doesNotMatch((await x.view()).html, />Coffee</, 'a form from before says nothing about it'); await o.post(o.at(`/products/${id}`), { ...edit, onpage: ['asked', 'yes'] }); assert.match((await x.view()).html, />Coffee</);
  // Each part can be left out.
  await x.send({ shown: ['products'] }); h = (await x.view()).html; assert.doesNotMatch(h, /Open now|Opening hours|tel:|Bole Road/); await x.send({ shown: ['hours'] }); assert.doesNotMatch((await x.view()).html, /Clay pot|Bole Road/); await x.send();
  // Listed only when the owner allows it, and never for a search or a longer list.
  await x.send({ listed: 'yes' }); assert.doesNotMatch((await x.view()).html, /noindex/); assert.match((await x.view('?q=pot')).html, /noindex/); assert.match((await s.browser().get('/sitemap.xml')).html, new RegExp(`/c/${o.shop().key}</loc>`)); assert.doesNotMatch((await s.browser().get('/robots.txt')).html, /\/c\//);
  assert.match((await x.view('/chat')).html, /id="solo-chat"/); assert.match((await x.view('/chat')).html, /noindex/);
  await x.turn(false); h = (await x.view()).html; assert.match(h, /id="solo-chat"/); assert.match(h, /noindex/); assert.doesNotMatch((await s.browser().get('/sitemap.xml')).html, new RegExp(o.shop().key));
  assert.equal(JSON.parse((await o.get('/app/account/data')).html).shops[0].page.line, FORM.line);
});
test('what is typed wrong is said, and nothing is lost', async (t) => {
  const x = await setup(t), { o } = x, bad = async (v, re) => { const r = await x.send(v); assert.equal(r.status, 422); assert.match(r.html, re); assert.match(r.html, /Handmade pots &amp; baskets/); assert.equal(x.db.get('SELECT count(*) n FROM pages').n, 0); };
  await bad({ to1: '' }, /Monday needs both times/); await bad({ from2: '25:00', to2: '09:00' }, /Tuesday: this time could not be read/); await bad({ break_from: '13:00' }, /The break needs/); await bad({ break_from: '13:00', break_to: '12:00' }, /inside your opening hours/); await bad({ break_from: '20:00', break_to: '21:00' }, /inside your opening hours/); await bad({ from1: 'half past 8' }, /this time could not be read[\s\S]*value="half past 8"/); await bad({ closed_from: '2026-12-30', closed_to: '2026-12-29' }, /has to come after/); await bad({ closed_from: '2026-02-31' }, /has to come after/); await bad({ phone: '0911' }, /check the phone number/); await bad({ logo: 'abcdefghijkl.jpg' }, /no longer here/);
  const r = await x.send({ do: 'same', from2: '', to2: '' }); assert.equal(r.status, 200); assert.match(r.html, /name="from5" value="08:30"/); assert.match(r.html, /name="from0" value=""/); assert.equal(x.db.get('SELECT count(*) n FROM pages').n, 0);
  assert.equal((await o.post(o.at('/page/turn'), { on: 'yes' })).headers.get('location'), o.at('/page')); assert.equal(x.db.get('SELECT count(*) n FROM pages').n, 0);
});
test('pictures: only those of this page, only while it is on, and none is lost or left behind', async (t) => {
  const x = await setup(t), { s, o } = x, up = () => s.app.posts.savePhoto(o.shopId, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]));
  const logo = await up(), other = await up(); assert.ok(logo); await x.send({ logo }); const pic = (n) => fetch(`${s.base}${x.url}/pic/${n}`).then((r) => r.status);
  assert.equal(await pic(logo), 404); await x.turn(true); assert.equal(await pic(logo), 200); assert.equal(await pic(other), 404); assert.equal(await pic('..%2F..%2Fapp.db'), 404); let h = (await x.view()).html; assert.ok(h.includes(`og:image" content="${s.base}${x.url}/pic/${logo}"`));
  s.app.posts.dropPhoto(o.shopId, logo); assert.equal(await pic(logo), 200, 'the cleaning of unused photos keeps it');
  await x.send({}); assert.equal(await pic(logo), 404); assert.equal(s.app.posts.readPhoto(o.shopId, logo), null); h = (await x.view()).html; assert.match(h, /card\.png\?c=0b5f49/);
  const c = await fetch(`${s.base}${x.url}/card.png`); assert.equal(c.headers.get('content-type'), 'image/png'); assert.equal((await c.arrayBuffer()).byteLength, card('#0b5f49').length); await x.turn(false); assert.equal((await fetch(`${s.base}${x.url}/card.png`)).status, 404);
});
test('it stays quick and clear with 0, 3 and 200 products, and a search finds one', async (t) => {
  const x = await setup(t), { o, db } = x; await x.send(); await x.turn(true); let h = (await x.view()).html; assert.doesNotMatch(h, /What we offer/);
  const put = (n) => { for (let i = 0; i < n; i++) { const p = db.run('INSERT INTO products(shop_id,name,created_at,updated_at) VALUES(?,?,1,1)', o.shopId, `Thing ${String(i).padStart(3, '0')}`).lastInsertRowid; db.run('INSERT INTO kinds(product_id,price) VALUES(?,?)', p, 10000 + i * 100); } }, count = (s) => (s.match(/<li id="p\d+"/g) || []).length;
  put(3); h = (await x.view()).html; assert.equal(count(h), 3); assert.doesNotMatch(h, /type="search"|Show more/); put(197); h = (await x.view()).html; assert.equal(count(h), 24); assert.match(h, /24 of 200/); assert.match(h, /\?n=48#p/); assert.ok(h.length < 30000, String(h.length)); assert.equal(count((await x.view('?n=48')).html), 48); assert.equal(count((await x.view('?n=9999')).html), 200);
  for (const q of ['?n=-5', '?n=abc', '?n=1e400', '?n=']) assert.equal(count((await x.view(q)).html), 24, q); h = (await x.view('?q=thing%20196')).html; assert.equal(count(h), 1); assert.match(h, /1 product fits/); h = (await x.view('?q=%3Cscript%3E')).html; assert.equal(count(h), 0); assert.match(h, /0 products fit/); assert.doesNotMatch(h, /<script>/);
});
test('a paused account, a closed chat and a shop with one language', async (t) => {
  const x = await setup(t), { s, o, db } = x; await x.send(); await x.turn(true); await x.on('visit');
  db.run('UPDATE shops SET chat_on=0 WHERE id=?', o.shopId); let h = (await x.view()).html; assert.doesNotMatch(h, /widget\.js|data-open-chat/); assert.match(h, /tel:0911234567/); assert.equal((await x.view('/chat')).status, 404); db.run('UPDATE shops SET chat_on=1 WHERE id=?', o.shopId);
  db.run("UPDATE shops SET language='am' WHERE id=?", o.shopId); h = (await x.view()).html; assert.match(h, /<html lang="am"/); assert.match(h, /data-lang="am"/); assert.match(h, /ሰኞ/); assert.match((await x.view('?lang=en')).html, /<html lang="en"/);
  db.run('UPDATE accounts SET paused_at=1, paused_reason=?', 'x'); assert.match((await x.view()).html, /id="solo-chat"/); assert.equal(s.app.pages.listed().length, 0);
});
test('a database from before gets the page without losing anything, and goes with the shop', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-')), file = path.join(dir, 'app.db'); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const old = openDb(file, 16); old.run("INSERT INTO accounts(email,pass_hash,trial_ends_at,external_id,created_at) VALUES('a@b.c','x',1,'e',1)"); old.run("INSERT INTO shops(account_id,key,name,created_at) VALUES(1,'k','Old',1)"); old.run("INSERT INTO products(shop_id,name,created_at,updated_at) VALUES(1,'Pot',1,1)"); old.close();
  const db = openDb(file); assert.deepEqual({ ...db.get('SELECT name, on_page FROM products') }, { name: 'Pot', on_page: 1 }); assert.equal(db.get('SELECT count(*) n FROM pages').n, 0); db.close();
  const x = await setup(t); await x.send(); assert.equal(x.db.get('SELECT count(*) n FROM pages').n, 1);
  await x.o.post(x.o.at('/delete'), { sure: x.o.shop().name }); assert.equal(x.db.get('SELECT count(*) n FROM pages').n, 0);
});
test('the buttons of the page open the chat box, and the part for ordering at the right product', async (t) => {
  const x = await setup(t), { s, o } = x; await two(x); await x.add({ name: 'Tea', kprice: '90' }); await x.on('order'); const pot = x.kind('Clay pot (small)') || s.db.get("SELECT product_id FROM kinds WHERE name='small'"), coffee = x.kind('Coffee');
  const p = await openOrders(s, o.shop(), { attrs: '', at: `${s.base}/c/${o.shop().key}`, html: `<a id="talk" href="/c/x/chat" data-open-chat="">Ask</a><a id="one" href="/c/x/chat" data-open-chat="order" data-product="${coffee.product_id}">Order</a><a id="many" href="/c/x/chat" data-open-chat="order" data-product="${pot.product_id}">Order</a><a id="tea" href="/c/x/chat" data-open-chat="order" data-product="${x.kind('Tea').product_id}">Order</a>` });
  const press = (id) => { const e = new p.window.MouseEvent('click', { bubbles: true, cancelable: true }); p.window.document.getElementById(id).dispatchEvent(e); return e.defaultPrevented; };
  assert.equal(p.$('.box').hidden, true); assert.equal(press('talk'), true); assert.equal(p.$('.box').hidden, false); await p.until(() => p.$('#hello'), 'the greeting'); p.click(p.$('.x')); assert.equal(p.$('.box').hidden, true); assert.equal(p.window.document.activeElement.id, 'talk', 'closing leads back to the button');
  press('many'); await p.until(() => p.$('.goods'), 'the list'); assert.match(p.$('.sum b').textContent, /^0/, 'with two sizes, nothing is picked for the customer'); p.click(p.$('.bk'));
  press('one'); await p.until(() => p.$('.sum b')?.textContent.startsWith('800.50'), 'one coffee is picked'); assert.equal(p.$$('.goods li').length, 3);
  press('talk'); assert.equal(p.$('.pan'), null, 'asking leaves the ordering'); assert.equal(p.root.activeElement.id, 'q');
  press('tea'); await p.until(() => p.$('.sum b')?.textContent.startsWith('90 '), 'only the tea is picked'); p.click(p.$$('.step button:last-child').at(-1)); await p.until(() => p.$('.sum b').textContent.startsWith('180 '), 'two teas'); p.click(p.$('.bk'));
  press('one'); await p.until(() => p.$('.sum b')?.textContent.startsWith('980.50'), 'what the customer chose stays');
  const e = new p.window.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }); p.window.document.getElementById('talk').addEventListener('click', (v) => { assert.equal(v.defaultPrevented, false); }); p.window.document.addEventListener('click', (v) => v.preventDefault()); p.window.document.getElementById('talk').dispatchEvent(e);
});
test('what the strict review found stays fixed', async (t) => {
  for (const [typed, is] of [['8:30', '08:30'], ['8.30 AM', '08:30'], ['06:00 PM', '18:00'], ['6 pm', '18:00'], ['12:15 am', '00:15'], ['12 p.m.', '12:00'], ['18:00:00', '18:00'], ['8', '8'], ['25:00', '25:00'], ['13 pm', '13 pm'], ['', '']]) assert.equal(readTime(typed), is, typed);
  const x = await setup(t), { s, o, db } = x; let h = (await o.get(o.at('/page'))).html; assert.match(/<form class="mid"[\s\S]*?<button[^>]*>/.exec(h)[0], /value="save"/, 'Enter saves'); assert.match((await x.send({ do: 'same' })).html, /not saved yet/);
  await x.send({ from1: '8:30 AM', to1: '06:00 PM', phone: '+49 (0)151 2345678' }); assert.deepEqual(s.app.pages.get(o.shopId).hours[1], ['08:30', '18:00']); await x.turn(true); h = (await x.view()).html; assert.match(h, /href="tel:\+491512345678"/); assert.match(h, /name="description" content="Handmade/);
  await x.send({ line: '', shown: ['phone'] }); h = (await x.view()).html; assert.match(h, /name="description" content="Weyra Home"/, 'it promises no products that are not there');
  // Only closed days, and no hours.
  await x.send({ from1: '', to1: '', from6: '', to6: '', closed_from: '2026-12-21', closed_to: '2026-12-24' }); h = (await x.view()).html; assert.match(h, /Closed now/); assert.match(h, /Closed from 21 Dec to 24 Dec/); assert.doesNotMatch(h, /class="hours"/);
  // Ten sizes, the first ones sold out: what is there comes first, and the rest can be opened.
  await x.send(); const p = db.run("INSERT INTO products(shop_id,name,created_at,updated_at) VALUES(?,'Shoes',1,1)", o.shopId).lastInsertRowid; for (let i = 0; i < 10; i++) db.run('INSERT INTO kinds(product_id,name,price,stock,place) VALUES(?,?,?,?,?)', p, `Size ${30 + i}`, 10000, i > 3 ? 1 : 0, i);
  h = (await x.view()).html; assert.ok(h.indexOf('Size 34') < h.indexOf('<details class="rest">')); assert.ok(h.indexOf('Size 30') > h.indexOf('<details class="rest">')); assert.match(h, /and 7 more/); h = (await x.view('?q=size%2030')).html; assert.ok(h.indexOf('Size 30') < h.indexOf('<details class="rest">'));
  // A shop where everything is sold out has no button for ordering.
  await x.on('order'); assert.match((await x.view()).html, /data-open-chat="order">/); db.run('UPDATE kinds SET stock=0'); assert.doesNotMatch((await x.view()).html, /data-open-chat="order"/);
  // Somebody who picked English on a phone in Amharic gets the chat in English too.
  assert.match((await s.browser().get(`${x.url}?lang=en`, { 'accept-language': 'am' })).html, /data-lang="en"/);
  db.run('UPDATE shops SET chat_on=0 WHERE id=?', o.shopId); assert.match((await o.get(o.at('/install'))).html, /Your page still opens/); db.run('UPDATE accounts SET paused_at=1, paused_reason=?', 'x'); assert.match((await o.get(o.at('/page'))).html, /Your page is closed while your account is paused/);
});
test('on a phone, nothing floats over the "Order" buttons: the way to the chat has a bar of its own', async (t) => {
  const x = await setup(t), { s, o } = x; await two(x); await x.on('order'); const css = await (await fetch(`${s.base}/shop.css`)).text(), js = await (await fetch(`${s.base}/widget.js`)).text(); await o.post(o.at('/page'), { shown: ['products'], phone: '0911234567', do: 'save' }); await o.post(o.at('/page/turn'), { on: 'yes' }); const h = (await s.browser().get(`/c/${o.shop().key}`)).html;
  assert.match(h, /<div class="askbar"><div class="wrap"><a class="btn [^"]*" href="\/c\/[^"]+\/chat" data-open-chat="">/); assert.match(h, /<body class="bar">/); assert.match(h, /data-shop="[^"]+" data-bar /);
  // The bar and the button that floats change at the same width, so there is always one of them and never both.
  assert.match(css, /@media\(max-width:1099px\)\{\.bar \.askbar\{display:block;position:fixed/); assert.match(css, /scroll-padding-bottom/); assert.match(js, /@media\(max-width:1099px\)\{\.fab\.wide\{display:none\}\}/); assert.equal((h.match(/class="btn go/g) || []).length, 1, 'one main button');
  // Without a chat there is no bar, and the preview of the owner has none.
  assert.ok(!(await o.get(o.at('/page/preview'))).html.includes('askbar')); s.db.run('UPDATE shops SET chat_on=0'); const off = (await s.browser().get(`/c/${o.shop().key}`)).html; assert.ok(!off.includes('askbar') && !off.includes('<body class="bar">'));
});
