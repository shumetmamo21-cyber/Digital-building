// The upgrade of 1 January 2027, business side: known faults that were repaired, each shown here the way somebody would meet it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bot, keys, shop, two } from './shop.js';
import { costTest, startApp } from './helpers.js';
import { ORDER, fill, ow } from '../src/order-words.js';
import { KINDS } from '../src/pages/kinds.js';
import { PAY, pw } from '../src/pay-words.js';
import { likeRef } from '../src/getpaid.js';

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

test('the private note of a customer who is deleted never turns up at somebody with the same address', async (t) => {
  const x = await shop(t), { o, db } = x; await two(x); await x.on('order', 'visit'); const a = await visit(x, { name: 'Hana', phone: '0911000001', email: 'h@example.org' }); await o.post(o.at(`/customers/r${a.id}/note`), { note: 'Owes me a pot' }); const b = await visit(x, { name: 'Other', phone: '0922000002', email: 'h@example.org', time: '16:00' });
  await o.post(o.at(`/customers/r${b.id}/note`), { note: 'of the other one' }); assert.equal(people(x).find((g) => g.names[0] === 'Hana').note, 'Owes me a pot'); await o.post(o.at(`/customers/r${a.id}/delete`)); assert.deepEqual(people(x).map((g) => g.note), ['of the other one']); assert.ok(!JSON.stringify(db.all('SELECT * FROM customer_notes')).includes('Owes'));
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

// ---- d. The number of a payment, typed in Telegram
const PW = 'correct horse battery', REF = 'CHQ0FJ403O';
const inBot = async (x, who, tel = '+251911234567') => { await x.write(who, W.order); await x.press(who, `c:add:${x.kind('Clay pot, small').id}`); await x.press(who, 'c:go'); await x.write(who, 'Sara'); await x.write(who, tel); await x.write(who, 'Bole'); await x.press(who, 'c:send'); return x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1'); };
const yes = async (x, o) => { await x.o.post(x.o.at(`/requests/${o.id}`), { from: 'new', to: 'confirmed' }); await x.s.app.bots.send(); await x.s.app.bots.idle(); };
const row = (x, o) => x.db.get('SELECT * FROM orders WHERE id=?', o.id);
async function paying(t) { const x = await bot(t); await two(x); await x.on('order'); assert.equal((await x.o.post(x.o.at('/pay'), { password: PW, telebirr: '0911 22 33 44', telebirrName: 'Weyra', bank0: 'CBE', number0: '1000 1234 5678 9', name0: 'Weyra', cash: 'yes' })).status, 303); return x; }

test('what looks like the number of a payment, and what does not', () => {
  for (const s of [REF, 'chq0fj403o', 'Chq0fj403o', 'FT26350ABCDE', 'FT24278XXX1', '123456789012', '1000123456789']) assert.ok(likeRef(s), s);
  for (const s of ['', '450', '45000', '0911234567', '251911234567', '00251911234567', '911234567', 'iPhone15', 'iphone15pro', 'IPHONE15PRO', 'REDMI13C', 'S24ULTRA256GB', 'A55128GB', 'NOTE13PRO', 'delivery', 'DELIVERY', 'CHQ0FJ403O?', 'is it CHQ0FJ403O', 'How much is coffee', 'ጀበና', '01/01/2027', '12345678', '9'.repeat(21), 'SM-A155F', '/order']) assert.equal(likeRef(s), '', s);
  assert.equal(likeRef('GALAXY2024', 'A Galaxy phone is 20,000 birr'), '', 'a thing of the shop'); assert.equal(likeRef('A155F128GB', 'Samsung A155F128GB'), '');
});

test('the number of a payment in Telegram: asked once, and taken only after the press', async (t) => {
  const x = await paying(t), { g, db } = x, calls = () => db.get('SELECT count(*) n FROM messages').n + db.get('SELECT count(*) n FROM questions').n;
  const o = await inBot(x, 71); let [m] = await x.write(71, REF); assert.equal(m.reply_markup?.inline_keyboard, undefined, 'nothing to pay yet: a message like any other'); await yes(x, o); const before = calls();
  [m] = await x.write(71, REF); assert.ok(m.text.startsWith(`Is this the number of your payment for request ${o.number}? ${REF}`)); assert.deepEqual(keys(m), [`c:ref:${o.id}:${REF}`]); assert.equal(row(x, o).ref, '', 'nothing is taken before the press'); assert.equal(calls(), before, 'and it is no question for the shop or the AI');
  // Nobody else can press it, and a button that was made up changes nothing.
  for (const [who, data] of [[72, keys(m)[0]], [71, `c:ref:${o.id}:0911234567`], [71, `c:ref:${o.id}:123456`], [71, `c:ref:999:${REF}`], [71, `c:ref:${o.id}:<b>x</b>1234`], [71, `c:ref:${o.id}:4111111111111111`], [71, 'c:ref']]) { await x.press(who, data); assert.equal(row(x, o).ref, '', data); }
  const mails = (await x.s.mails()).length; await Promise.all([x.press(71, keys(m)[0]), x.press(71, keys(m)[0])]); assert.equal(row(x, o).ref, REF); assert.equal(g.edits.at(-1).text, fill(PAY.en.sent, REF)); const told = (await x.s.mails()).slice(mails).filter((q) => /is paid/.test(q.subject)); assert.equal(told.length, 1, 'two presses are one'); assert.ok(told[0].text.includes(REF)); assert.equal(row(x, o).paid_at, null, 'only the shop says that it is paid');
  // The same again is no question, and an old button does not change the number.
  [m] = await x.write(71, REF); assert.equal(m.text, fill(PAY.en.sent, REF)); await x.press(71, `c:ref:${o.id}:OTHER12345`); assert.equal(row(x, o).ref, REF); assert.match(g.edits.at(-1).text, /\/r\//);
  assert.ok((await x.write(71, 'How much is delivery?'))[0].text.includes('150 birr'));
});

test('never for a question, a phone number, a card, cash only, or somebody else', async (t) => {
  const x = await paying(t), { db } = x, o = await inBot(x, 71); await yes(x, o);
  for (const s of ['Is CHQ0FJ403O right?', 'I paid, CHQ0FJ403O', '0911234567', 'How much is delivery?', '450']) { const m = (await x.write(71, s)).at(-1); assert.ok(!(m.reply_markup?.inline_keyboard || []).flat().some((b) => b.callback_data.startsWith('c:ref')), s); }
  const q = db.get('SELECT count(*) n FROM questions').n; let [m] = await x.write(71, '4111111111111111'); assert.equal(m.text, PAY.en.secret); assert.equal(db.get('SELECT count(*) n FROM questions').n, q); assert.ok(!JSON.stringify(db.all('SELECT body FROM messages')).includes('41111111'));
  [m] = await x.write(72, REF); assert.ok(!m.reply_markup?.inline_keyboard, 'somebody without a request'); await x.press(72, `c:ref:${o.id}:${REF}`); assert.equal(row(x, o).ref, '');
  db.run('UPDATE orders SET pay=? WHERE id=?', JSON.stringify({ telebirr: null, banks: [], cash: true }), o.id); [m] = await x.write(71, REF); assert.ok(!m.reply_markup?.inline_keyboard, 'cash has no number');
});

test('two requests that wait: the customer says which one, in every language', async (t) => {
  const x = await paying(t), { g } = x, a = await inBot(x, 71), b = await inBot(x, 71); await yes(x, a); await yes(x, b); const [m] = await x.write(71, REF); assert.match(m.text, /Press the request that you paid for/); assert.deepEqual(keys(m), [`c:ref:${b.id}:${REF}`, `c:ref:${a.id}:${REF}`]); assert.equal(m.reply_markup.inline_keyboard[0][0].text, `Request ${b.number}: 450 birr`);
  await x.press(71, keys(m)[1]); assert.equal(row(x, a).ref, REF); assert.equal(row(x, b).ref, ''); await x.press(71, keys(m)[0]);
  for (const l of Object.keys(ORDER)) for (const kind of ['order', 'visit']) { const P = pw(l, kind); for (const k of ['refAsk', 'refMany', 'refYes', 'refFor', 'refElse']) assert.ok(P[k], `${l} ${k}`); assert.ok(P.refAsk.includes('{1}') && P.refAsk.includes('{2}') && P.refMany.includes('{1}') && P.refFor.includes('{1}')); }
  const c = await inBot(x, 73); await yes(x, c); const [am] = await x.write(73, REF, { lang: 'am' }); assert.ok(am.text.startsWith(fill(PAY.am.refAsk, c.number, REF)));
});

// ---- f. The price in Afaan Oromo
test('a price in Afaan Oromo fits on one line on a tablet and on a phone', () => {
  // How wide each letter of the page's own font is at the weight of a price, as a part of its size. Made from public/fonts with fontTools.
  const css = fs.readFileSync(new URL('../public/app.css', import.meta.url), 'utf8'), rem = (re) => Number(re.exec(css)[1]) * 16, text = 'qarshii 88,888', wide = (px) => 6.64 * px - text.length * 0.04 * px;
  assert.ok(wide(33.6) > 175, 'with the size for the other languages it takes two lines'); const inside = (view, n) => (view - 40 - (n - 1) * 16) / n - 54;
  assert.ok(wide(rem(/max-width:1099px\)\{[^}]*\}\.plans:not\(\.few\) \.price:lang\(om\)\{font-size:([\d.]+)rem\}/)) <= inside(760, 3)); assert.ok(wide(rem(/\n\.plan \.price:lang\(om\)\{font-size:([\d.]+)rem\}/)) <= inside(360, 1)); assert.ok(wide(40) <= inside(1100, 3));
});

// ---- The walk of a shop owner: signing up, paying, paying late, paying again
const DAY = 86400000;
async function sells(t) {
  const s = await startApp({ plans: 'new' }); t.after(s.stop); s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s, 0.1); for (const k of ['starter', 'growth', 'pro']) s.app.sale.set(k, true); s.app.setup.canSignUp = () => true; s.config.supportEmail = 'help@shop.example';
  const boss = await s.owner('boss@example.com', { shop: null }); assert.equal((await boss.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Example', bank0: 'CBE', number0: '1000123456789', name0: 'Example', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '14900', password: PW })).status, 303);
  const o = await s.owner('new@example.com', { shop: 'Almaz <i>Shop', website: '' }), home = async () => (await o.get(o.at(''))).html.replace(/data-words="[^"]*"/, '');
  const send = async (ref, plan = 'growth') => { const q = (await o.get(`/app/billing/transfer?plan=${plan}`)).html.match(/name="quote" value="([^"]+)"/)[1]; assert.equal((await o.post('/app/billing/transfer', { quote: q, ref })).status, 303); return s.db.get('SELECT * FROM transfers ORDER BY id DESC LIMIT 1'); };
  return { s, boss, o, home, send, decide: async (r, what) => { const x = await (what === 'received' ? s.app.transfers.received(r.id, r.ref) : s.app.transfers.close(r.id, r.ref, what)); assert.ok(!x.error, x.error); } };
}
const SOON = /Your free trial ends on|plan ends on/, AGAIN = /\/app\/billing\/transfer\?plan=growth&(?:amp;)?months=1/;

test('Home says in the last days that the trial or the plan ends, and who has paid is never sent to pay again', async (t) => {
  const { s, o, home, send, decide } = await sells(t); assert.doesNotMatch(await home(), SOON); s.clock.t = o.account().trial_ends_at - 4 * DAY; assert.doesNotMatch(await home(), SOON); s.clock.t += 2 * DAY; let h = await home(); assert.match(h, /Your free trial ends on/); assert.match(h, /href="\/app\/billing">Pick a plan/);
  // A payment that waits, before the end and after it.
  const one = await send('CHQ0FJ403O'); h = await home(); assert.match(h, /We are looking for your payment/); assert.doesNotMatch(h, SOON); s.clock.t += 3 * DAY; h = await home(); assert.match(h, /Your free trial has ended/); assert.match(h, /Please pay nothing more until then/); assert.doesNotMatch(h, />Pick a plan</); assert.equal(((await o.get('/app/billing')).html.match(/We are looking for your payment/g) || []).length, 1, 'said once on the page of the plan');
  assert.match((await o.get('/app/billing/transfer')).html, /hear nothing for a whole day\? Write to help@shop\.example/);
  // The number was wrong. Then that is what to do, and not another payment.
  await decide(one, 'refused'); h = await home(); assert.match(h, /could not find the payment with the number CHQ0FJ403O/); assert.match(h, />Send the right number</); assert.doesNotMatch(h, />Pick a plan</);
  await decide(await send('CHQ0FJ403P'), 'received'); h = await home(); assert.doesNotMatch(h, /has ended|looking for|could not find|ends on/);
  const end = o.account().hand_until; s.clock.t = end - 8 * DAY; assert.doesNotMatch(await home(), SOON); s.clock.t = end - 2 * DAY; h = await home(); assert.match(h, /Your Growth plan ends on/); assert.match(h, AGAIN); assert.match((await o.get(o.at('/questions'))).html, /^(?![\s\S]*plan ends on)/, 'on Home alone');
  for (const lang of ['am', 'om']) { await o.post('/language', { lang, back: '/app' }); h = await home(); assert.match(h, AGAIN); assert.doesNotMatch(h, /plan ends on|Pay for more time|undefined|\{\d\}/); } await o.post('/language', { lang: 'en', back: '/app' });
  // Late: one press leads to the same plan. Paid again before the end: nothing more is said.
  s.clock.t = end + 2 * DAY; h = await home(); assert.match(h, /Your plan has ended/); assert.match(h, AGAIN); assert.match((await o.get('/app/billing/transfer?plan=growth&months=1')).html, /5,900 birr/); await decide(await send('CHQ0FJ403Q'), 'received'); s.clock.t = o.account().hand_until - 2 * DAY; assert.match(await home(), SOON); await decide(await send('CHQ0FJ403R'), 'received'); assert.doesNotMatch(await home(), SOON);
});

test('nobody reads about the end where nobody can pay, or with a plan for nothing', async (t) => {
  const { s, o, home, boss } = await sells(t); s.clock.t = o.account().trial_ends_at - DAY; assert.match(await home(), SOON); s.db.run('UPDATE accounts SET free=1 WHERE id=?', o.account().id); assert.doesNotMatch(await home(), SOON); s.db.run('UPDATE accounts SET free=0 WHERE id=?', o.account().id);
  const v = s.app.transfers.get(); s.app.transfers.save({ ...v, on: false }); assert.equal(s.app.paying.open(), false); assert.doesNotMatch(await home(), SOON); assert.ok(boss);
});

test('the one who confirms payments sees the shop, since when it waits, and how many wait', async (t) => {
  const { s, boss, send } = await sells(t), a = await send('CHQ0FJ403O'); const m = (await s.mails()).filter((q) => q.to[0] === 'boss@example.com').at(-1); assert.match(m.text, /Shop: Almaz <i>Shop/); s.clock.t += 5 * 3600000; let h = (await boss.get('/admin/transfers')).html; assert.match(h, /Shop: <b dir="auto">Almaz &lt;i&gt;Shop<\/b>/); assert.match(h, /Sent 5 hours ago/); assert.doesNotMatch(h, /payments wait, the oldest first/);
  const two = await s.owner('b@example.com', { shop: 'Second' }), q = (await two.get('/app/billing/transfer?plan=starter')).html.match(/name="quote" value="([^"]+)"/)[1]; await two.post('/app/billing/transfer', { quote: q, ref: 'CHQ0FJ403X' }); h = (await boss.get('/admin/transfers')).html; assert.match(h, /2 payments wait, the oldest first/); assert.ok(h.indexOf('Almaz') < h.indexOf('Second')); assert.notEqual((await two.get('/admin/transfers')).status, 200, 'only the owner of the app'); assert.equal(a.status, 'waiting');
  const bad = await s.owner('c@example.com', { shop: 'Sign in at evil.example/login' }), q3 = (await bad.get('/app/billing/transfer?plan=starter')).html.match(/name="quote" value="([^"]+)"/)[1]; await bad.post('/app/billing/transfer', { quote: q3, ref: 'CHQ0FJ403Z' }); assert.doesNotMatch((await s.mails()).at(-1).text, /evil\.example/, 'a name is no link for the owner of the app');
});

test('the first steps: what is free stands at the sign-up, a shop without a website begins with its own words, and the link goes to Telegram', async (t) => {
  const { s, o } = await sells(t), v = s.browser(); const h = (await v.get('/signup')).html; assert.match(h, /14 days free, with 100 AI answers\. No card needed\./); for (const l of ['am', 'om']) { await v.post('/language', { lang: l, back: '/signup' }); assert.doesNotMatch((await v.get('/signup')).html.replace(/data-words="[^"]*"/, ''), /No card needed|\{\d\}/); }
  const at = (p) => p.indexOf('/facts/start"'), web = (p) => p.indexOf('name="url"'); let p = (await o.get(o.at('/start?at=facts'))).html; assert.ok(at(p) > 0 && at(p) < web(p)); assert.equal(p.split('/facts/start"').length, 2, 'once'); const b = await s.owner('site@example.com', { shop: 'Site' }); p = (await b.get(b.at('/start?at=facts'))).html; assert.ok(at(p) > web(p)); assert.equal(p.split('/facts/start"').length, 2);
  p = (await o.get(o.at('/start?at=share'))).html; const link = p.match(/href="(https:\/\/t\.me\/share\/url\?[^"]+)"/)[1].replaceAll('&amp;', '&'), u = new URL(link); assert.equal(u.searchParams.get('url'), `${s.base}/c/${o.shop().key}`); assert.equal(u.searchParams.get('text'), 'Almaz <i>Shop');
});

test('with the way to pay, a customer in Telegram reads that the number can be written there, and nobody else does', async (t) => {
  const x = await paying(t), o = await inBot(x, 71), k = x.g.sent.length; await yes(x, o); assert.ok(x.g.sent.slice(k).some((m) => m.text.includes(PAY.en.refHere))); const web = await order(x, { total: 90000 }); await yes(x, web); assert.ok(!JSON.stringify(x.db.all('SELECT body FROM messages WHERE chat_id=?', row(x, web).chat_id)).includes(PAY.en.refHere), 'the chat box has its own page for it');
});
