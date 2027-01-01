// Look and feel: one main button on each screen, a chat that needs no second answer before it can be used, a sign on every button that works, and what was
// found when all screens were looked at on phones and computers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { startApp } from './helpers.js';
import { shop, two } from './shop.js';

const doc = (h) => new JSDOM(h).window.document, file = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

test('Home has one main button, whatever waits, and what needs the owner stands first', async (t) => {
  const x = await shop(t); await two(x); await x.on('order'); const { s, o, db } = x; db.run("UPDATE shops SET step='facts', tried_at=NULL, seen_at=NULL WHERE id=?", o.shopId);
  await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' }); assert.equal((await x.order({ lines: [{ kind: x.kind('Clay pot, small').id, count: 2 }], total: 90000 })).status, 200); const d = doc((await o.get(o.at(''))).html), heads = [...d.querySelectorAll('main h2')].map((h) => h.textContent);
  assert.equal(d.querySelectorAll('main .go').length, 1, [...d.querySelectorAll('main .go')].map((b) => b.textContent).join()); assert.ok(d.querySelector('.tasks .go')); assert.ok(heads.indexOf('Needs you now') < heads.indexOf('Good next steps') && heads.indexOf('Needs you now') >= 0); assert.ok(d.querySelectorAll('.tasks .task').length >= 2);
  // Nothing waits: then going on with the setup is the main thing.
  db.run("UPDATE questions SET status='done'"); db.run("UPDATE orders SET status='done'"); const e = doc((await o.get(o.at(''))).html); assert.deepEqual([...e.querySelectorAll('main .go')].map((b) => b.textContent), ['Go on where you stopped']);
});
test('the chat behind its link brings its settings along, and asks for no more before it can be used', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner('o@example.com', { shop: 'Weyra "&<b>Home</b>' }), key = o.shop().key, code = file('widget.js');
  const open = async (at, { lang = 'en', store = null } = {}) => {
    const html = await (await fetch(`${s.base}${at}`, { headers: { 'accept-language': lang } })).text(), dom = new JSDOM(html, { url: `${s.base}${at}`, runScripts: 'outside-only', pretendToBeVisual: true }), w = dom.window, sent = []; t.after(() => w.close());
    w.fetch = (u, q = {}) => { sent.push(String(u).replace(/.*\/w\/v1\/[^/]+\//, '')); return fetch(u, { ...q, signal: undefined, headers: { ...q.headers, origin: s.base } }); }; if (store) w.localStorage.setItem(`shop-chat-${key}`, store); w.eval(code);
    for (let i = 0; i < 200 && !w.document.querySelector('[data-shop-chat]'); i++) await new Promise((r) => { setTimeout(r, 10); });
    return { html, d: w.document, sent, root: w.document.querySelector('[data-shop-chat]').shadowRoot };
  };
  const a = await open(`/c/${key}/chat`, { lang: 'am' }); assert.ok(!a.sent.some((u) => /^config/.test(u)), a.sent.join()); assert.equal(a.root.querySelector('.head b').textContent, 'Weyra "&<b>Home</b>'); assert.ok(!a.d.querySelector('b'), 'a name is text, never code'); assert.equal(a.root.querySelector('.root').lang, 'am');
  assert.equal(a.d.querySelector('.wait'), null, 'the name that stood there meanwhile is gone'); assert.match(a.html, /<p class="wait"/); assert.ok(a.html.includes('/shop.css') && !a.html.includes('/app.css') && !/preload[^>]*font/.test(a.html), 'only the small file of styles, and no letters before the words');
  // The same settings as the box gets on a website, so the two can't differ.
  for (const l of ['en', 'am', 'fr']) { const page = doc((await open(`/c/${key}/chat`, { lang: l })).html); assert.deepEqual(JSON.parse(page.querySelector('[data-config]').getAttribute('data-config')), (await s.widget(o.shop(), `config?lang=${l}`)).data); }
  // Somebody wrote Afaan Oromo here before: then the box asks for those words.
  const b = await open(`/c/${key}/chat`, { store: JSON.stringify({ lang: 'om' }) }); assert.ok(b.sent.includes('config?lang=om'), b.sent.join()); assert.equal(b.root.querySelector('.root').lang, 'om');
  // On the page of the shop too.
  await o.post(o.at('/page'), { line: 'x', shown: ['hours'], do: 'save' }); await o.post(o.at('/page/turn'), { on: 'yes' }); const c = await open(`/c/${key}`); assert.ok(!c.sent.some((u) => /^config/.test(u)), c.sent.join()); assert.ok(c.root.querySelector('.fab'));
});
test('a pressed button says that it works, and stands still again after "back"', async (t) => {
  const dom = new JSDOM('<!doctype html><body><form id="f"><button id="a">Save</button><button id="b">Other</button></form><form id="g" data-download><button>Get</button></form></body>', { runScripts: 'outside-only' }), { window: w } = dom; t.after(() => w.close());
  w.eval(file('app.js')); const $ = (q) => w.document.querySelector(q), send = (f, submitter) => f.dispatchEvent(Object.assign(new w.Event('submit', { bubbles: true, cancelable: true }), { submitter })), wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
  send($('#f'), $('#b')); await wait(20); assert.equal($('#b').getAttribute('aria-busy'), 'true'); assert.equal($('#a').getAttribute('aria-busy'), null); assert.ok($('#a').disabled);
  w.dispatchEvent(new w.Event('pageshow')); assert.equal($('#b').getAttribute('aria-busy'), null); assert.ok(!$('#b').disabled); assert.match(file('app.css'), /button\[aria-busy=true\]:after/);
});
test('a price is asked for in birr and not in "ETB", each line of a list says what its tick is for, and a full plan has a button', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), list = async (q) => doc((await o.post(o.at('/products/many'), q)).html), d = await list({ list: 'Clay pot - 450 birr\nDress 400-600 birr' });
  assert.equal(d.querySelectorAll('.checks li').length, 2); assert.match(d.querySelector('.checks').textContent, /Price in birr/); assert.ok(!d.querySelector('.checks').textContent.includes('ETB')); assert.equal(d.querySelector('.checks .use').textContent, 'Use this');
  const full = doc((await o.get('/app/new')).html); assert.equal(full.querySelector('main .go').textContent, 'See the plans'); assert.equal(full.querySelector('main .go').getAttribute('href'), '/app/billing');
});
test('a shop with very many products and facts gets them in parts, and a change comes back to the same one', async (t) => {
  const s = await startApp({ plans: ['pro'] }); t.after(s.stop); const o = await s.owner(), id = o.shopId, ids = [];
  s.db.tx(() => { for (let i = 0; i < 95; i++) { const p = Number(s.db.run('INSERT INTO products(shop_id,name,about,created_at,updated_at) VALUES(?,?,?,1,1)', id, `Thing ${String(i).padStart(3, '0')}`, '').lastInsertRowid); ids.push(p); s.db.run('INSERT INTO kinds(product_id,name,price,stock,place) VALUES(?,?,100,1,0)', p, ''); s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', id, `Topic ${String(i).padStart(3, '0')}`, 'x'); } });
  const get = async (p) => doc((await o.get(o.at(p))).html), count = (d, q) => d.querySelectorAll(q).length;
  let d = await get('/products'); assert.equal(count(d, '.items>.goods'), 30); const more = d.querySelector('a[href*="n=60"]'); assert.equal(more.textContent, 'Show more'); assert.match(d.body.textContent, /30 of 95/); d = doc((await o.get(more.getAttribute('href').split('#')[0])).html); assert.equal(count(d, '.items>.goods'), 60); assert.ok(d.getElementById(more.getAttribute('href').split('#')[1]), 'it goes on where it stopped');
  assert.equal(count(await get('/products?n=9999'), '.items>.goods'), 95); for (const n of ['-5', 'x', '1e9', '']) assert.equal(count(await get(`/products?n=${n}`), '.items>.goods'), 30);
  // One that stands far below: marked as sold out, and the page shows it again.
  const far = (await get('/products?n=9999')).querySelectorAll('.items>.goods')[80].id.slice(1), r = await o.post(o.at(`/products/stock/${s.db.get('SELECT id FROM kinds WHERE product_id=?', far).id}`), { stock: 'no' }), to = r.headers.get('location'); d = doc((await o.get(to.split('#')[0])).html); assert.ok(d.getElementById(to.split('#')[1])); assert.match(d.getElementById(`p${far}`).textContent, /Sold out/);
  assert.equal(count(await get('/products?q=thing+094'), '.items>.goods'), 1, 'a search looks through all of them'); d = await get('/facts'); assert.equal(count(d, '.items>li[id^=f]'), 30); assert.match(d.body.textContent, /30 of 98/); const last = s.db.get('SELECT max(id) n FROM facts WHERE kind_id IS NULL').n; assert.ok((await get(`/facts?p=${last}`)).getElementById(`f${last}`));
});
test('errors stand where they belong: the line of a list, the field of a name, the form of a fact', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(); let d = doc((await o.post(o.at('/products/save'), { n: ['Shiro', 'Tibs'], k: ['', ''], p: ['120', 'about 5'], u: ['', ''], a: ['', ''], on: ['0', '1'], s: ['0', '1'] })).html);
  const go = d.querySelector('[role=alert] a'); assert.equal(go.getAttribute('href'), '#p1'); assert.equal(d.querySelector('#p1').getAttribute('aria-invalid'), 'true'); assert.equal(d.querySelector('#p0').getAttribute('aria-invalid'), null); assert.ok(!d.querySelector('.note.warn'), 'one message at a time');
  d = doc((await o.post(o.at('/products/new'), { name: '', kid: '', kprice: 'about 5', kstock: '0', do: 'save' })).html); assert.equal(d.querySelectorAll('[role=alert]').length, 1); assert.equal(d.querySelector('#name').getAttribute('aria-invalid'), 'true');
  d = doc((await o.post(o.at('/facts'), { topic: 'Parking', body: '' })).html); assert.equal(d.querySelector('[role=alert]').nextElementSibling.querySelector('#topic').value, 'Parking');
});
test('when the plan has ended, picking one is the one main thing on Home', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(); await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' }); s.db.run('UPDATE accounts SET trial_ends_at=1 WHERE id=?', o.account().id); const d = doc((await o.get(o.at(''))).html); assert.deepEqual([...d.querySelectorAll('main .go, main .goto a')].map((b) => b.textContent), ['Pick a plan']);
});
