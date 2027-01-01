// B2: the owner runs the shop from Telegram. Each change is said in clear words first, needs one press, and can be taken back. Only people whom the
// owner allowed can do it, and how customers pay the shop is never in reach.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bot, keys, two } from './shop.js';
import { ow } from '../src/order-words.js';
import { pw } from '../src/pay-words.js';
import AM from '../src/words/am.js';
import OM from '../src/words/om.js';

const HOUR = 3600000, DAY = 24 * HOUR;
const last = (g) => g.edits.at(-1);
// The code behind the button of an act, such as "s:yes:".
const key = (m, what) => keys(m).find((k) => k.startsWith(`s:${what}`));
async function start(t, o) {
  const x = await bot(t, o), { o: owner } = x; await two(x);
  x.link = async (id = 999) => { const code = (await owner.get(owner.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]; return x.write(id, `/start ${code}`); };
  x.helper = async (id = 501) => { const code = /start=(helper_[\w-]+)/.exec((await owner.post(owner.at('/telegram/helper'))).html)[1]; return x.write(id, `/start ${code}`); };
  x.price = (n) => x.kind(n).price; x.stock = (n) => x.kind(n).stock;
  // Goes to the question for a new price, and writes it.
  x.ask = async (id, name, text, more) => { await x.press(id, `s:pi:${x.kind(name).id}`); return (await x.write(id, text, more)).at(-1); };
  await x.link(); return x;
}
const buy = async (x, v = {}) => { const r = await x.order({ lines: [{ kind: x.kind('Clay pot, small').id, count: 2 }], total: 90000, ...v }); await x.s.app.bots.idle(); return { chat: r.data?.chat, ...x.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1') }; };

test('the menu shows what waits, and a price is changed with one press after it was said in clear words', async (t) => {
  const x = await start(t), { g, db } = x; const [m] = await x.write(999, '/shop');
  assert.match(m.text, /Weyra Home: what do you want to do\?[\s\S]*counts after you press Yes[\s\S]*pay you can only be changed in the app/); assert.deepEqual(keys(m), ['s:req', 's:pay', 's:ask', 's:p:0', 's:k:0', 's:close']);
  await x.press(999, 's:p:0'); assert.match(JSON.stringify(last(g).reply_markup), /Coffee: 800\.50 birr \/ kg/); const id = x.kind('Coffee').id; await x.press(999, `s:pi:${id}`); assert.match(last(g).text, /^Coffee costs 800\.50 birr \/ kg now\.\n\nWrite the new price/);
  const [ask] = await x.write(999, '950 birr'); assert.match(ask.text, /^Coffee: the price changes from 800\.50 birr \/ kg to 950 birr \/ kg\./); assert.match(ask.text, /You wrote: 950 birr/); assert.equal(x.price('Coffee'), 80050, 'nothing before the press');
  await x.press(999, key(ask, 'yes')); assert.equal(x.price('Coffee'), 95000); assert.match(last(g).text, /^Done\. Coffee: 950 birr \/ kg/); assert.match(x.fact('Coffee').body, /It costs 950 birr per kg/, 'the chat says it with the next question');
  // The same press again, and then the way back.
  db.run('UPDATE kinds SET price=97000 WHERE id=?', id); await x.press(999, key(ask, 'yes')); assert.equal(x.price('Coffee'), 97000, 'a second press does nothing'); await x.press(999, key(last(g), 'undo')); assert.equal(x.price('Coffee'), 97000); assert.match(last(g).text, /changed again since/);
  db.run('UPDATE kinds SET price=95000 WHERE id=?', id); await x.press(999, key(ask, 'yes')); const undo = key(last(g), 'undo'); await x.press(999, undo); assert.equal(x.price('Coffee'), 80050); assert.match(last(g).text, /^Taken back\. Coffee: 800\.50 birr/); assert.match(x.fact('Coffee').body, /800\.50/);
  await x.press(999, undo); assert.equal(x.price('Coffee'), 80050); await x.press(999, key(ask, 'yes')); assert.equal(x.price('Coffee'), 80050, 'what was taken back stays so');
  // The rest of the product is as it was.
  const pot = await x.ask(999, 'Clay pot, small', '500'); await x.press(999, key(pot, 'yes')); assert.equal(x.price('Clay pot, small'), 50000); assert.equal(x.price('Clay pot, large'), 120000); assert.equal(db.get("SELECT about FROM products WHERE name='Clay pot'").about, 'Handmade');
});

test('prices are read carefully: "1.500", "1500 birr", another currency, a question and nonsense', async (t) => {
  const x = await start(t), { g } = x;
  for (const [said, to] of [['1500 birr', 150000], ['1.500', 150000], ['1,500.50', 150050], ['1500 ብር', 150000], ['12.50', 1250], ['ETB 900', 90000]]) { const m = await x.ask(999, 'Coffee', said); assert.ok(key(m, 'yes'), said); assert.match(m.text, new RegExp(`to ${(to / 100).toLocaleString('en-US', to % 100 ? { minimumFractionDigits: 2 } : {}).replace('.', '\\.')} birr`), said); if (said !== '900') assert.ok(m.text.includes(`You wrote: ${said}`)); await x.press(999, key(m, 'no')); assert.match(last(g).text, /Nothing was changed/); }
  for (const [said, why] of [['12 dollars', /in another currency/], ['$12', /in another currency/], ['about 500', /not one clear price/], ['500 or 600', /not one clear price/], ['0', /not one clear price/], ['-5', /not one clear price/], ['free', /not one clear price/], ['1.5k', /not one clear price/], ['9'.repeat(15), /not one clear price/]]) { const m = await x.ask(999, 'Coffee', said); assert.match(m.text, why, said); assert.ok(!key(m, 'yes'), said); }
  assert.equal(x.price('Coffee'), 80050);
  // Far away from the price of now: it can be right, and it is said.
  assert.match((await x.ask(999, 'Coffee', '8')).text, /far from the price of now/); assert.doesNotMatch((await x.ask(999, 'Coffee', '900')).text, /far from/); assert.match((await x.ask(999, 'Coffee', '800.50')).text, /That is the price already/);
  // Stop, a picture, and a price without a question for one.
  await x.press(999, `s:pi:${x.kind('Coffee').id}`); assert.match((await x.write(999, undefined, { voice: {} })).at(-1).text, /not one clear price/); assert.match((await x.write(999, 'stop')).at(-1).text, /Nothing was changed/); assert.ok(!(await x.write(999, '700')).some((m) => m.reply_markup?.inline_keyboard && key(m, 'yes')), 'a number out of nowhere changes nothing');
  // Nobody asked for a product with a price of nothing: one without a price gets its first.
  await x.add({ name: 'Basket' }); const b = await x.ask(999, 'Basket', '300'); assert.match(b.text, /^Basket: the price is 300 birr from now on/); await x.press(999, key(b, 'yes')); assert.equal(x.price('Basket'), 30000); await x.press(999, key(last(g), 'undo')); assert.equal(x.price('Basket'), null);
});

test('sold out and back, with the number of people who wait', async (t) => {
  const x = await start(t), { g, db } = x, id = x.kind('Coffee').id; await x.press(999, 's:k:0'); assert.match(JSON.stringify(last(g).reply_markup), /Coffee: In stock/); await x.press(999, `s:ki:${id}`); assert.match(last(g).text, /^Coffee is in stock now\. Is it sold out\?/); assert.equal(x.stock('Coffee'), 1); const ask = last(g);
  await x.press(999, key(ask, 'yes')); assert.equal(x.stock('Coffee'), 0); assert.match(x.fact('Coffee').body, /sold out/); assert.match(last(g).text, /^Done\. Coffee is sold out\./); const undo = key(last(g), 'undo'); await x.press(999, undo); assert.equal(x.stock('Coffee'), 1); await x.press(999, undo); assert.equal(x.stock('Coffee'), 1);
  await x.press(999, `s:ki:${id}`); await x.press(999, key(last(g), 'yes')); db.run("INSERT INTO waits(shop_id,kind_id,chat,made_at,yes_at) VALUES(?,?,'71',1,1),(?,?,'72',1,1)", x.o.shopId, id, x.o.shopId, id); await x.press(999, `s:ki:${id}`); assert.match(last(g).text, /is sold out now\. Is it back\?[\s\S]*2 customers wait for it/); await x.press(999, key(last(g), 'yes')); assert.equal(x.stock('Coffee'), 1);
});

test('closed for today: the chat, the page and the bookings know it, and it can be taken back', async (t) => {
  const x = await start(t), { g, s, o, db } = x, today = '2026-12-21', kept = () => { const h = db.get('SELECT day_from f, day_to t FROM holidays WHERE shop_id=?', o.shopId); return h && `${h.f} ${h.t}`; }; await o.post(o.at('/page'), { shown: 'hours', from1: '08:00', to1: '18:00' });
  await x.press(999, 's:close'); assert.match(last(g).text, /ends by itself/); assert.equal(kept(), undefined); await x.press(999, key(last(g), 'yes')); assert.equal(kept(), `${today} ${today}`); const undo = key(last(g), 'undo');
  assert.ok(db.get("SELECT 1 FROM facts WHERE shop_id=? AND body LIKE 'We are closed on %'", o.shopId)); assert.equal(s.app.pages.get(o.shopId).closed_from, today); assert.equal((await x.write(999, '/shop')).at(-1).reply_markup.inline_keyboard.at(-1)[0].text, 'We are open after all');
  await x.press(999, 's:close'); assert.match(last(g).text, /hear already that you are closed/); await x.press(999, undo); assert.equal(kept(), undefined); assert.ok(!db.get("SELECT 1 FROM facts WHERE shop_id=? AND body LIKE 'We are closed on %'", o.shopId)); assert.equal(s.app.pages.get(o.shopId).closed_from, '');
  // Open after all, and back again.
  await x.press(999, 's:close'); await x.press(999, key(last(g), 'yes')); await x.press(999, 's:open'); assert.match(last(g).text, /Are you open after all\?/); await x.press(999, key(last(g), 'yes')); assert.equal(kept(), undefined); await x.press(999, key(last(g), 'undo')); assert.equal(kept(), `${today} ${today}`); s.app.holidays.over(o.shop());
  // A holiday that comes later is never pushed out. One that begins tomorrow becomes a day longer.
  s.app.holidays.set(o.shop(), { from: '2027-01-07', to: '2027-01-08' }); await x.press(999, 's:close'); assert.match(last(g).text, /already hear that you will be closed[\s\S]*\/closed/); assert.ok(!key(last(g), 'yes')); assert.equal(kept(), '2027-01-07 2027-01-08');
  s.app.holidays.set(o.shop(), { from: '2026-12-22', to: '2026-12-25' }); await x.press(999, 's:close'); assert.match(last(g).text, /You are closed from tomorrow\. Close from today on/); await x.press(999, key(last(g), 'yes')); assert.equal(kept(), '2026-12-21 2026-12-25'); await x.press(999, key(last(g), 'undo')); assert.equal(kept(), '2026-12-22 2026-12-25'); s.app.holidays.over(o.shop());
  // Asked before midnight and pressed after it: "today" was another day.
  s.clock.t = Date.parse('2026-12-21T20:55:00Z'); await x.press(999, 's:close'); const late = last(g); s.clock.t += 10 * 60000; await x.press(999, key(late, 'yes')); assert.equal(kept(), undefined); assert.match(last(g).text, /no longer so/);
});

test('a request is answered, paid and given back in Telegram, and each of these can be taken back', async (t) => {
  const x = await start(t), { g, db, s } = x; await x.on('order'); const o = await buy(x), id = o.id, now = () => db.get('SELECT * FROM orders WHERE id=?', id), says = async () => (await s.widget(x.o.shop(), 'updates', { chat: o.chat, after: 0 })).data.messages.at(-1).body, fill = (w) => w.replace('{1}', '101'), W = ow('en'), P = pw('en');
  const after = async (b) => { const n = g.sent.length; await x.press(999, `o:${b}:${id}`); return g.sent.slice(n).find((m) => m.chat_id === '999' && key(m, 'undo')); };
  // The request comes again from the menu, with its buttons.
  const list = await x.press(999, 's:req'); assert.equal(list.length, 1); assert.deepEqual(keys(list[0]), [`o:c:${id}`, `o:x:${id}`]); assert.match(list[0].text, /Request 101[\s\S]*Sara/);
  let u = await after('x'); assert.match(u.text, /^Request 101: Cancelled/); assert.equal(now().status, 'cancelled'); await x.press(999, key(u, 'undo')); assert.equal(now().status, 'new'); assert.equal(await says(), fill(W.saidNew)); assert.ok(g.edits.some((e) => /^Taken back\. Request 101: New/.test(e.text))); assert.deepEqual(keys(last(g)), [`o:c:${id}`, `o:x:${id}`], 'and the request stands there with its buttons again');
  u = await after('c'); await x.press(999, key(u, 'undo')); assert.equal(now().status, 'new'); await x.press(999, key(u, 'undo')); assert.equal(now().status, 'new'); u = await after('c'); assert.equal(now().status, 'confirmed');
  // Without a way to pay written down, it is in the list of what is unpaid all the same.
  const unpaid = await x.press(999, 's:pay'); assert.ok(keys(unpaid[0]).includes(`o:p:${id}`)); const paid = await after('p'); assert.ok(now().paid_at); assert.match(paid.text, /^Request 101: Paid/); await x.press(999, key(u, 'undo')); assert.equal(now().status, 'confirmed', 'it was paid since, so the older step stays'); await x.press(999, key(paid, 'undo')); assert.equal(now().paid_at, null); assert.equal(await says(), fill(P.saidUnpaid));
  u = await after('d'); assert.equal(now().status, 'done'); await x.press(999, key(u, 'undo')); assert.equal(now().status, 'confirmed'); await after('p'); await x.press(999, `o:y:${id}`); u = await after('q'); assert.equal(now().status, 'cancelled'); const back = await after('b'); assert.ok(now().back_at); await x.press(999, key(back, 'undo')); assert.equal(now().back_at, null); assert.equal(await says(), fill(P.saidNotBack));
  // The number of a payment stands with the request alone, and not in what is kept for "Undo".
  db.run("UPDATE orders SET ref='DKC7TRACE9' WHERE id=?", id); const held = await after('b'); assert.ok(held); await x.press(999, key(held, 'undo')); assert.equal(now().back_at, null); assert.doesNotMatch(JSON.stringify(db.all('SELECT * FROM bot_acts')), /DKC7TRACE9|Sara|0911/);
  // Too late after a day, and nobody else's press counts.
  const v = await after('b'); await x.press(5, key(v, 'undo')); assert.ok(now().back_at); s.clock.t += DAY + 1; await x.press(999, key(v, 'undo')); assert.ok(now().back_at); assert.ok(g.edits.some((e) => /too late to take this back/.test(e.text)));
  await x.press(999, 's:req'); assert.match(last(g).text, /^No request waits/); await x.press(999, 's:pay'); assert.match(last(g).text, /^Nothing is unpaid/);
});

test('a wish to cancel, a booking whose place is gone, and a question from the menu', async (t) => {
  const x = await start(t), { g, db, s, o } = x; await x.on('order'); const a = await buy(x), now = () => db.get('SELECT * FROM orders WHERE id=?', a.id); await x.press(999, `o:c:${a.id}`); await s.widget(o.shop(), 'take-back', { chat: a.chat, id: a.id, ask: true }); await s.app.bots.idle(); assert.ok(now().wish_at);
  const n = g.sent.length; await x.press(999, `o:k:${a.id}`); assert.equal(now().wish_at, null); const u = g.sent.slice(n).find((m) => m.chat_id === '999'); assert.match(u.text, /You keep it/); await x.press(999, key(u, 'undo')); assert.ok(now().wish_at, 'the wish waits for an answer again');
  // The place of a refused booking went to somebody else.
  db.run("UPDATE orders SET kind='visit', day='2026-12-23', time='10:00', minutes=60, status='new', wish_at=NULL WHERE id=?", a.id); s.app.bookings.save(o.shopId, { hours: Array(7).fill(['08:00', '18:00']), break: null, minutes: 60, places: 1, off: [], auto: false }, []); const k = g.sent.length; await x.press(999, `o:x:${a.id}`); const w = g.sent.slice(k).find((m) => m.chat_id === '999' && key(m, 'undo')); const r = s.app.orders.write(o.shop(), { kind: 'visit', name: 'Hana', day: '2026-12-23', time: '10:00' }); assert.ok(r.order); await x.press(999, key(w, 'undo')); assert.equal(now().status, 'cancelled'); assert.ok(g.edits.some((e) => /Somebody else has this time/.test(e.text)));
  // An open question comes again, and a reply to it reaches the customer. What was saved as a fact can be taken back.
  await x.write(5, 'Do you repair clocks?'); const q = (await x.press(999, 's:ask')).at(-1), noteId = g.n; assert.match(q.text, /Do you repair clocks\?/); await x.press(999, `s:pi:${x.kind('Coffee').id}`); const sent = (await x.write(999, 'Yes, on Mondays.', { reply_to_message: { message_id: noteId } })).find((m) => m.chat_id === '999'); assert.match(sent.text, /^Sent\. Should I remember/, 'a reply to a question is an answer, also while a price is asked for');
  await x.press(999, sent.reply_markup.inline_keyboard[0][0].callback_data); const facts = () => db.get("SELECT count(*) n FROM facts WHERE body='Yes, on Mondays.'").n; assert.equal(facts(), 1); await x.press(999, key(last(g), 'undo')); assert.equal(facts(), 0); assert.match(last(g).text, /not a fact any more/);
});

test('only whom the owner allowed, and only as long as they are allowed', async (t) => {
  const x = await start(t), { g, db, o } = x, id = x.kind('Coffee').id, page = async () => (await o.get(o.at('/telegram'))).html;
  // A stranger, and a customer who knows the command.
  const [m] = await x.write(5, '/shop'); assert.ok(!m.reply_markup?.inline_keyboard); for (const k of ['s:menu', `s:ki:${id}`, `s:pi:${id}`, 's:close', 's:k:0']) await x.press(5, k); assert.match(last(g).text, /can no longer change this shop here/); await x.write(5, '100'); assert.equal(x.price('Coffee'), 80050); assert.equal(db.get('SELECT count(*) n FROM bot_acts').n, 0);
  // A helper answers requests from the first moment, and changes nothing else until the owner says so.
  await x.helper(501); const [h] = await x.write(501, '/shop'); assert.deepEqual(keys(h), ['s:req', 's:pay', 's:ask']); assert.doesNotMatch(h.text, /\/app\/s\//, 'a helper can not open the app'); for (const k of [`s:ki:${id}`, 's:close', 's:p:0']) { await x.press(501, k); assert.match(last(g).text, /You are not allowed to change this here/); }
  assert.match(await page(), /May not change prices/); await o.post(o.at('/telegram/may'), { chat: '501', on: 'yes' }); assert.match(await page(), /May change prices/); await x.press(501, `s:ki:${id}`); const ask = last(g); assert.ok(key(ask, 'yes'));
  // The button of one person is no button for another, not even for the owner.
  await x.press(999, key(ask, 'yes')); assert.equal(x.stock('Coffee'), 1); assert.match(last(g).text, /too old/); await o.post(o.at('/telegram/may'), { chat: '501', on: 'no' }); await x.press(501, key(ask, 'yes')); assert.equal(x.stock('Coffee'), 1, 'taken away between the question and the press');
  await o.post(o.at('/telegram/may'), { chat: '501', on: 'yes' }); await x.press(501, `s:ki:${id}`); await x.press(501, key(last(g), 'yes')); assert.equal(x.stock('Coffee'), 0); const undo = key(last(g), 'undo'); await o.post(o.at('/telegram/helper/drop'), { chat: '501' }); await x.press(501, undo); assert.equal(x.stock('Coffee'), 0, 'somebody who was removed can not even take back'); await x.helper(501); await x.press(501, `s:pi:${id}`); assert.match(last(g).text, /not allowed/, 'whoever comes back begins without it');
  // The owner can switch it off for themselves, and a link that moves the shop to another Telegram takes it from the first one.
  await o.post(o.at('/telegram/may'), { chat: '999', on: 'no' }); assert.deepEqual(keys((await x.write(999, '/shop'))[0]), ['s:req', 's:pay', 's:ask']); await o.post(o.at('/telegram/may'), { chat: '999', on: 'yes' }); await o.post(o.at('/telegram/forget')); await x.press(999, `s:ki:${id}`); assert.match(last(g).text, /can no longer/); await x.link(777); await x.press(777, `s:ki:${id}`); assert.ok(key(last(g), 'yes'));
  // Somebody else's shop, and somebody else's person in the form.
  const r = await x.s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); await r.post(o.at('/telegram/may'), { chat: '501', on: 'yes' }); await r.post(r.at('/telegram/may'), { chat: '501', on: 'yes' }); await o.post(o.at('/telegram/may'), { chat: '12345', on: 'yes' }); assert.equal(db.get('SELECT count(*) n FROM bot_helpers WHERE may=1').n, 0);
});

test('somebody is taken off while their press waits for its turn', async (t) => {
  const x = await start(t), { s, o, db } = x; await x.helper(501); await o.post(o.at('/telegram/may'), { chat: '501', on: 'yes' }); const ask = await x.ask(501, 'Coffee', '777'), was = x.price('Coffee'); let free; const wait = s.app.inTurn(o.shopId, () => new Promise((r) => { free = r; })), press = x.press(501, key(ask, 'yes'));
  await new Promise((r) => setTimeout(r, 150)); db.run('UPDATE bot_helpers SET may=0'); free(); await wait; await press; assert.equal(x.price('Coffee'), was); assert.equal(db.get("SELECT count(*) n FROM bot_acts WHERE state='done'").n, 0);
});

test('forged, old and forwarded: none of them changes anything', async (t) => {
  const x = await start(t), { g, db, s, o } = x, id = x.kind('Coffee').id; const r = await s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); await r.post(r.at('/products/new'), { name: 'Theirs', kid: '', kprice: '5', kstock: '0', do: 'save' }); const theirs = db.get("SELECT k.* FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.name='Theirs'");
  for (const k of [`s:ki:${theirs.id}`, `s:pi:${theirs.id}`]) { await x.press(999, k); assert.match(last(g).text, /no longer in your list/); } await x.write(999, '900'); assert.deepEqual({ ...db.get('SELECT price, stock FROM kinds WHERE id=?', theirs.id) }, { price: 500, stock: 1 });
  // An act of another shop, with its real code.
  db.run("INSERT INTO bot_acts(code,shop_id,chat,what,data,state,at) VALUES('realrealrealreal',?,'999','stock',?,'ask',?)", r.shopId, JSON.stringify({ kind: theirs.id, to: 0 }), s.clock.t); await x.press(999, 's:yes:realrealrealreal'); assert.equal(db.get('SELECT stock FROM kinds WHERE id=?', theirs.id).stock, 1); assert.match(last(g).text, /too old/);
  for (const k of ['s:yes:', 's:yes:x', 's:undo:../../x', 's:pi:99999999999999999999', "s:pi:1'--", 's:pay:telebirr', 's:p:-1', 's:k:999']) await x.press(999, k);
  // A forwarded price is somebody else's word, a group is nobody's private chat, and a press belongs to whoever pressed it.
  await x.press(999, `s:pi:${id}`); for (const f of [{ forward_origin: { type: 'user' } }, { forward_date: 1 }, { via_bot: { id: 1 } }]) assert.match((await x.write(999, '5', f))[0].text, /forwarded message/);
  const m = (await x.write(999, '850')).at(-1), secret = key(m, 'yes'); const send = async (q) => { await fetch(`${s.base}/tg/${o.shop().key}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': s.world.of('telegram').findLast((c) => c.path.endsWith('setWebhook')).body.secret_token }, body: JSON.stringify({ update_id: 9000 + g.u++, callback_query: { id: 'c', data: secret, ...q } }) }); await s.app.bots.idle(); };
  await send({ from: { id: 999 }, message: { message_id: 7, chat: { id: -100, type: 'group' } } }); await send({ from: { id: 999 }, message: { message_id: 7, chat: { id: 999, type: 'supergroup' } } }); await send({ from: { id: 5 }, message: { message_id: 7, chat: { id: 999, type: 'private' } } }); assert.equal(x.price('Coffee'), 80050);
  // Days later.
  s.clock.t += 2 * DAY; await x.press(999, secret); assert.equal(x.price('Coffee'), 80050); assert.match(last(g).text, /from a while ago/); s.clock.t -= DAY; await x.press(999, secret); assert.equal(x.price('Coffee'), 80050);
  await x.press(999, `s:pi:${id}`); s.clock.t += HOUR; assert.match((await x.write(999, '100'))[0].text, /took a while/); assert.equal(x.price('Coffee'), 80050);
  // The price changed in the app in between.
  const y = await x.ask(999, 'Coffee', '900'); db.run('UPDATE kinds SET price=88800 WHERE id=?', id); await x.press(999, key(y, 'yes')); assert.equal(x.price('Coffee'), 88800); assert.match(last(g).text, /changed in the meantime/);
  // Two presses in the same moment.
  const z = await x.ask(999, 'Coffee', '910'); await Promise.all([x.press(999, key(z, 'yes')), x.press(999, key(z, 'yes'))]); assert.equal(x.price('Coffee'), 91000); assert.equal(db.get("SELECT count(*) n FROM bot_acts WHERE what='price' AND state='done'").n, 1);
});

test('how customers pay is out of reach, whatever is pressed or written', async (t) => {
  const x = await start(t), { g, db, o } = x; await o.post(o.at('/pay'), { telebirr: '0911223344', telebirrName: 'Abebe', password: 'correct horse battery' }); const was = JSON.stringify(db.all('SELECT * FROM pay')) + JSON.stringify(db.all('SELECT * FROM areas')); assert.match(was, /0911223344|telebirr/);
  for (const say of ['/pay', '/shop pay', 'change telebirr to 0900000000', 'telebirr 0900000000', '/telebirr 0900000000']) await x.write(999, say); for (const k of ['s:pay', 's:pay:1', 's:bank', 's:telebirr:0900000000']) await x.press(999, k);
  await x.press(999, `s:pi:${x.kind('Coffee').id}`); await x.write(999, 'telebirr 0900000000'); assert.equal(JSON.stringify(db.all('SELECT * FROM pay')) + JSON.stringify(db.all('SELECT * FROM areas')), was); assert.ok(!g.sent.some((m) => m.reply_markup?.inline_keyboard && key(m, 'yes')));
});

test('a long list has pages and a search, and the language is the owner’s', async (t) => {
  const x = await start(t), { g, o, s } = x; for (let i = 0; i < 9; i++) await x.add({ name: `Basket ${i}`, kprice: '100' }); await x.press(999, 's:p:0'); assert.ok(keys(last(g)).includes('s:p:1')); await x.press(999, 's:p:1'); assert.ok(keys(last(g)).includes('s:p:0')); await x.press(999, 's:p:77'); assert.ok(keys(last(g)).includes('s:p:0'));
  let [m] = await x.write(999, 'coff'); assert.match(m.text, /This fits "coff"/); assert.deepEqual(keys(m)[0], `s:pi:${x.kind('Coffee').id}`); [m] = (await x.press(999, 's:k:0'), await x.write(999, 'zebra')); assert.match(m.text, /Nothing in your list fits "zebra"/); await x.press(999, 's:k:0'); [m] = await x.write(999, 'How much is delivery?'); assert.match(m.text, /150 birr/, 'a question is a question');
  await x.add({ name: 'Ω'.repeat(80), kprice: '100' }); await x.press(999, 's:p:1'); assert.ok(last(g).reply_markup.inline_keyboard.flat().every((b) => b.text.length <= 60 && Buffer.byteLength(b.callback_data) <= 64));
  for (const [l, W] of [['am', AM], ['om', OM]]) {
    await o.post('/language', { lang: l, back: '/app' }); [m] = await x.write(999, '/shop'); assert.ok(m.text.startsWith(W['{1}: what do you want to do?'].replace('{1}', 'Weyra Home')), m.text); assert.equal(keys((await x.write(999, W['Run my shop']))[0])[0], 's:req', 'the words on the button open it too');
    const p = await x.ask(999, 'Coffee', '910'); assert.ok(p.text.startsWith(W['{1}: the price changes from {2} to {3}.'].split('{2}')[0].replace('{1}', 'Coffee')), p.text); await x.press(999, key(p, 'yes')); await x.press(999, key(last(g), 'undo')); assert.ok(last(g).text.startsWith(W['Taken back. {1}: {2}'].split('{1}')[0]), last(g).text);
    await x.press(999, 's:close'); await x.press(999, key(last(g), 'yes')); assert.equal(last(g).text, W['Done. Customers now hear that you are closed today.']); await x.press(999, key(last(g), 'undo')); await x.press(999, `s:ki:${x.kind('Coffee').id}`); assert.ok(last(g).text.startsWith(W['{1} is in stock now. Is it sold out?'].replace('{1}', 'Coffee')));
  }
  assert.equal((await x.write(999, '/start'))[0].reply_markup.keyboard[0][0].text, OM['Run my shop']); void s;
});

test('a paused account changes nothing here, and a full plan is not passed by', async (t) => {
  const x = await start(t), { g, db, o } = x, id = x.kind('Coffee').id; await x.press(999, `s:ki:${id}`); const ask = last(g); db.run("UPDATE accounts SET paused_at=1, paused_reason='x' WHERE id=?", o.account().id); await x.press(999, key(ask, 'yes')); assert.equal(x.stock('Coffee'), 1); await x.press(999, `s:ki:${id}`); db.run('UPDATE accounts SET paused_at=NULL WHERE id=?', o.account().id);
  db.run("INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,'Long',?,1,1)", o.shopId, 'x'.repeat(39900)); const have = db.all('SELECT * FROM facts').length; await x.press(999, 's:close'); await x.press(999, key(last(g), 'yes')); assert.match(last(g).text, /facts are full/); assert.equal(db.all('SELECT * FROM facts').length, have); assert.ok(!db.get('SELECT 1 FROM holidays'));
  const p = await x.ask(999, 'Coffee', '7'); await x.press(999, key(p, 'yes')); assert.equal(x.price('Coffee'), 700, 'a shorter one always fits');
});

test('the owner’s data holds what was changed here, and it goes with the shop', async (t) => {
  const x = await start(t), { g, db, o } = x; const p = await x.ask(999, 'Coffee', '900'); await x.press(999, key(p, 'yes')); await x.press(999, `s:pi:${x.kind('Coffee').id}`); const d = JSON.parse((await o.get('/app/account/data')).html).shops[0]; assert.equal(d.you_change_the_shop_in_telegram, true); assert.deepEqual(d.changed_in_telegram.map((c) => [c.what, c.taken_back]), [['price', false]]); assert.match(d.changed_in_telegram[0].said, /900 birr/);
  x.s.clock.t += 8 * DAY; x.s.app.jobs.cleanUp(); assert.equal(db.get('SELECT count(*) n FROM bot_acts').n + db.get('SELECT count(*) n FROM bot_steps').n, 0); await x.press(999, `s:ki:${x.kind('Coffee').id}`); assert.ok(key(last(g), 'yes')); await o.post(o.at('/delete'), { sure: 'Weyra Home' }); assert.equal(db.get('SELECT count(*) n FROM bot_acts').n, 0);
});
