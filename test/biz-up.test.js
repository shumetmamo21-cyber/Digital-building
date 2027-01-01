// The upgrade of 1 January 2027, business side: known faults that were repaired, each shown here the way somebody would meet it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bot, keys, shop, two } from './shop.js';
import { startApp } from './helpers.js';
import { ORDER, fill, ow } from '../src/order-words.js';
import { KINDS } from '../src/pages/kinds.js';

const MIN = 60000, W = ow('en');
const order = async (x, v = {}) => { const r = await x.order({ lines: [{ kind: x.kind('Clay pot, small').id, count: 2 }], total: 90000, ...v }); assert.equal(r.status, 200, JSON.stringify(r.data)); return { chat: r.data.chat, ...x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1') }; };
const visit = async (x, v) => { const r = await x.order({ kind: 'visit', day: '2026-12-29', time: '15:00', lines: [], ...v }); assert.equal(r.status, 200, JSON.stringify(r.data)); return { chat: r.data.chat, ...x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1') }; };
const people = (x) => x.s.app.customers.all(x.o.shop());
const gone = async (x, name = 'Coffee', on = 'no') => x.o.post(x.o.at(`/products/stock/${x.kind(name).id}`), { stock: on });
const waits = (x) => x.db.all('SELECT * FROM waits ORDER BY id');
const tick = async (x, ms = 3 * MIN) => { x.s.app.waits.work(); x.s.clock.t += ms; x.s.app.waits.work(); await x.s.app.bots.send(); await x.s.app.bots.idle(); return x.s.mails(); };
const ask = (x, email, v = {}, sh = x.o.shop(), more) => x.s.widget(sh, 'tell', { kind: x.kind(v.name || 'Coffee').id, email, lang: v.lang || 'en' }, more);
const linkOf = (all, who, what) => { const u = new URL(all.filter((m) => m.to[0] === who).at(-1).text.match(new RegExp(`https?://\\S+/wait/${what}\\?\\S+`))[0]); return u.pathname + u.search; };

// ---- a. The list of customers
test('the address of somebody else, typed beside another phone number, joins nobody, and deletes nobody', async (t) => {
  const x = await shop(t), { o, s, db } = x; await two(x); await x.on('order', 'visit'); await gone(x);
  const victim = await visit(x, { name: 'Hana', phone: '0911 00 00 01', email: 'hana@example.org' }); await ask(x, 'hana@example.org'); await o.post(o.at(`/customers/r${victim.id}/note`), { note: 'A good customer' });
  const bad = await visit(x, { name: 'Somebody', phone: '0922 00 00 02', email: 'Hana@Example.org', time: '16:00' });
  const all = people(x); assert.equal(all.length, 2, 'two numbers are not one person'); const a = all.find((g) => g.refs.includes(`r${victim.id}`)), b = all.find((g) => g.refs.includes(`r${bad.id}`)); assert.equal(a.note, 'A good customer'); assert.equal(b.note, '', 'the private note stays where it belongs');
  const page = (await o.get(o.at(`/customers/${b.id}/delete`))).html; assert.match(page, new RegExp(`Request ${bad.number}<`)); assert.doesNotMatch(page, new RegExp(`Request ${victim.number}<`)); assert.match(page, /stands at another customer too/); assert.match(page, new RegExp(`/customers/${a.id}`)); assert.ok(page.includes('0922 00 00 02') || page.includes('+251922000002'));
  assert.equal((await o.post(o.at(`/customers/${b.id}/delete`), { seen: page.match(/name="seen" value="([^"]+)"/)[1] })).status, 303);
  const left = people(x); assert.deepEqual(left.map((g) => [g.names[0], g.emails[0], g.note]), [['Hana', 'hana@example.org', 'A good customer']]); assert.equal(waits(x).length, 1, 'what she waits for stays'); assert.ok((await s.mails()).length > 0);
  s.app.customers.clean(); assert.equal(people(x)[0].note, 'A good customer');
  // Once only she has that address, deleting her deletes all of it.
  await o.post(o.at(`/customers/${left[0].id}/delete`)); assert.equal(waits(x).length, 0); assert.equal(people(x).length, 0); assert.equal(db.get('SELECT count(*) n FROM customer_notes').n, 0);
});

test('an address that is not certain goes with the order of the same chat, and otherwise stands alone', async (t) => {
  const x = await shop(t), { o, s } = x; await two(x); await x.on('order', 'visit'); const mine = await order(x, { name: 'Hana', phone: '0911000001' }); await s.widget(o.shop(), 'contact', { chat: mine.chat, email: 'hana@example.org' });
  await visit(x, { name: 'Hana', phone: '0911000001', email: 'hana@example.org' }); const c = await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' }); await s.widget(o.shop(), 'contact', { chat: c.data.chat, email: 'hana@example.org' });
  assert.equal(people(x).length, 1, 'one number with this address: one person'); await visit(x, { name: 'Other', phone: '0922000002', email: 'hana@example.org', time: '16:00' });
  const all = people(x); assert.equal(all.length, 3); assert.ok(all.find((g) => g.phones[0]?.includes('911000001')).chats.includes(mine.chat ? x.db.get('SELECT chat_id c FROM orders WHERE id=?', mine.id).c : 0)); const alone = all.find((g) => !g.orders.length); assert.equal(alone.chats.length, 1);
  await o.post(o.at(`/customers/${all.find((g) => g.names[0] === 'Other').id}/delete`)); assert.equal(people(x).length, 1, 'and together again once nothing speaks against it'); assert.equal(people(x)[0].chats.length, 3);
});

test('what came in after the page was opened is not deleted unseen, in each language', async (t) => {
  const x = await shop(t), { o } = x; await two(x); await x.on('order'); await order(x, { name: 'Sara', phone: '0911000001' }); const g = people(x)[0], at = o.at(`/customers/${g.id}/delete`), seen = (h) => h.match(/name="seen" value="([^"]+)"/)[1], old = seen((await o.get(at)).html);
  const more = await order(x, { name: 'Not Sara', phone: '0911 000 001' }); const r = await o.post(at, { seen: old }); assert.equal(r.status, 409); assert.match(r.html, /nothing was deleted/); assert.match(r.html, new RegExp(`Request ${more.number}<`)); assert.match(r.html, /Not Sara/); assert.equal(people(x)[0].orders.length, 2);
  for (const lang of ['am', 'om']) { await o.post('/language', { lang, back: '/app' }); const h = await o.post(at, { seen: old }); assert.equal(h.status, 409); assert.doesNotMatch(h.html.replace(/data-words="[^"]*"/, ''), /nothing was deleted|This is deleted|undefined|\{1\}/); } await o.post('/language', { lang: 'en', back: '/app' });
  assert.equal((await o.post(at, { seen: seen(r.html) })).status, 303); assert.equal(people(x).length, 0); assert.equal((await o.post(at, { seen: seen(r.html) })).status, 404, 'a second press');
});

// ---- b. "Undo", and who pressed stop in between
test('"Undo" brings nobody back to a list they left in between: in Telegram, by email, or without the bot', async (t) => {
  const x = await bot(t), { o, s, g } = x; await two(x); await gone(x); const id = x.kind('Coffee').id, p = x.kind('Coffee').product_id, v = s.browser();
  const [m] = await x.press(71, `c:wait:${id}`), stop = keys(m)[0]; await x.press(72, `c:wait:${id}`); for (const e of ['a@example.org', 'b@example.org']) { await ask(x, e); await v.raw(linkOf(await s.mails(), e, 'yes'), {}); } assert.equal(waits(x).length, 4);
  const away = async () => /undo=([\w-]+)/.exec((await o.post(o.at(`/products/${p}/delete`))).headers.get('location'))[1], off = linkOf(await s.mails(), 'a@example.org', 'off');
  const key = await away(); assert.equal(waits(x).length, 0); await x.press(71, stop); assert.equal(g.edits.at(-1).text, W.tellOff); await x.press(73, keys(m)[0]); await v.raw(off, { do: 'here' }); await o.post('/app/undo', { key });
  assert.deepEqual(waits(x).map((w) => w.chat || w.email).sort(), ['72', 'b@example.org'], 'only those who did not stop it'); const n = g.sent.length; await gone(x, 'Coffee', 'yes'); const mails = await tick(x); assert.deepEqual(g.sent.slice(n).map((q) => String(q.chat_id)), ['72']); assert.equal(mails.filter((q) => q.to[0] === 'a@example.org' && /is there again/.test(q.subject)).length, 0); assert.equal(mails.filter((q) => q.to[0] === 'b@example.org' && /is there again/.test(q.subject)).length, 1);
  await gone(x); await x.press(74, `c:wait:${id}`); const again = await away(); await o.post(o.at('/telegram/stop')); await o.post('/app/undo', { key: again }); assert.ok(x.kind('Coffee')); assert.equal(waits(x).length, 0, 'a bot that was taken away writes to nobody');
});

// ---- e. "Stop these emails": what it stops
test('"Stop these emails" says what it stops, for every shop or only for the one that wrote, in every language', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x); await gone(x); const b = await s.owner('two@example.com', { shop: 'Second <b>Shop', website: 'two.example' }); await b.post(b.at('/products/new'), { kid: '', kname: '', kprice: '5', kstock: '1', do: 'save', name: 'Tea' }); const tea = db.get("SELECT k.id FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.name='Tea'").id, v = s.browser();
  const askTea = (email) => s.widget(b.shop(), 'tell', { kind: tea, email, lang: 'en' }, { origin: 'https://two.example' });
  await ask(x, 'a@example.org'); const all = await s.mails(), off = linkOf(all, 'a@example.org', 'off'); s.clock.t += MIN; await askTea('a@example.org'); assert.equal(waits(x).length, 2); const offTea = linkOf(await s.mails(), 'a@example.org', 'off');
  const h = (await v.get(off)).html; assert.ok(h.includes('not only for Weyra Home')); assert.match(h, /Only stop those of Weyra Home/); const only = /href="([^"]+only=1)"/.exec(h)[1].replaceAll('&amp;', '&'), q = (await v.get(only)).html; assert.match(q, /Stop the emails from Weyra Home about things that are back\?/); assert.match(q, /Other shops stay as they are/); assert.equal(waits(x).length, 2, 'looking stops nothing');
  const done = await v.raw(/action="([^"]+)"/.exec(q)[1].replaceAll('&amp;', '&'), { do: 'here' }); assert.match(done.html, /No such email from Weyra Home comes to you any more/); assert.deepEqual(waits(x).map((w) => w.shop_id), [b.shopId]); assert.ok(!JSON.stringify(db.all('SELECT * FROM waits_off')).includes('example.org'));
  // That shop writes no more, and the other one still does.
  const n = (await s.mails()).length; s.clock.t += MIN; assert.equal((await ask(x, 'A+x@example.org'.replace('+x', ''))).data.said, W.tellCheck); assert.equal((await s.mails()).length, n); await v.raw(linkOf(await s.mails(), 'a@example.org', 'yes'), {}); assert.ok(waits(x)[0].yes_at);
  // The same link allows them again. A mail program's own button stops every shop.
  assert.match((await v.get(off)).html, /Allow them again/); await v.raw(off, { do: 'allow' }); await ask(x, 'a@example.org'); assert.equal((await s.mails()).length, n + 1); assert.equal(waits(x).length, 2);
  await fetch(s.base + offTea, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' }); assert.equal(waits(x).length, 0); assert.match((await v.get(off)).html, /No such email comes to you any more/); await v.raw(off, { do: 'allow' }); assert.equal(db.get('SELECT count(*) n FROM waits_off').n, 0);
  // A link that was changed by hand names no other shop, and stops nothing for one shop.
  for (const bad of [off.replace(/s=\d+/, `s=${b.shopId}`), off.replace(/&c=[^&]+/, ''), off.replace(/&c=[^&]+/, '&c=x')]) { const r = (await v.get(`${bad}&only=1`)).html; assert.doesNotMatch(r, /Second|Weyra/); await v.raw(bad, { do: 'here' }); assert.equal(db.get('SELECT count(*) n FROM waits_off').n, 0); assert.equal((await v.get(bad)).status, 200); }
  for (const l of Object.keys(ORDER)) for (const more of ['', '&only=1']) { const r = (await v.get(offTea.replace('lang=en', `lang=${l}`) + more)).html; assert.ok(r.includes('Second &lt;b&gt;Shop'), l); assert.doesNotMatch(r, /undefined|\{1\}|Second <b>/); assert.ok(r.replaceAll('&#39;', "'").includes((more ? ORDER[l].tellHereAsk : ORDER[l].tellHere).split('{1}')[0]), l); }
});

// ---- c. The pages for each kind of shop
test('the examples for each kind of shop are in birr, and in the money of whoever is signed in', async (t) => {
  const s = await startApp(); t.after(s.stop); const b = s.browser(); for (const k of Object.keys(KINDS)) { const h = (await b.get(`/for/${k}`)).html; assert.doesNotMatch(h, /\$\d/, k); assert.match(h, /In the city in 1 to 2 days for 150 birr\. Other cities in 3 to 5 days for 300 birr\./); } assert.match((await b.get('/for/phone-shops')).html, /A new screen is from 1,250 birr on/);
  const o = await s.owner('far@example.com', { zone: 'America/New_York', facts: [] }); assert.match((await o.get('/for/salons')).html, /from \$40 on/); const a = await s.owner('near@example.com', { facts: [] }); assert.match((await a.get('/for/salons')).html, /from 2,000 birr on/); assert.match((await a.get(a.at('/facts/start'))).html, /150 birr/); assert.match((await o.get(o.at('/facts/start'))).html, /for \$3\./);
  s.config.legalCountry = 'Germany'; assert.match((await b.get('/for/salons')).html, /from \$40 on/); s.config.legalCountry = 'Ethiopia'; assert.match((await b.get('/for/salons')).html, /from 2,000 birr on/);
});

// ---- f. The price in Afaan Oromo
test('a price in Afaan Oromo fits on one line on a tablet and on a phone', () => {
  // How wide each letter of the page's own font is at the weight of a price, as a part of its size. Made from public/fonts with fontTools.
  const css = fs.readFileSync(new URL('../public/app.css', import.meta.url), 'utf8'), rem = (re) => Number(re.exec(css)[1]) * 16, text = 'qarshii 88,888', wide = (px) => 6.64 * px - text.length * 0.04 * px;
  assert.ok(wide(33.6) > 175, 'with the size for the other languages it takes two lines'); const inside = (view, n) => (view - 40 - (n - 1) * 16) / n - 54;
  assert.ok(wide(rem(/max-width:1099px\)\{[^}]*\}\.plans:not\(\.few\) \.price:lang\(om\)\{font-size:([\d.]+)rem\}/)) <= inside(760, 3)); assert.ok(wide(rem(/\n\.plan \.price:lang\(om\)\{font-size:([\d.]+)rem\}/)) <= inside(360, 1)); assert.ok(wide(40) <= inside(1100, 3)); void fill;
});
