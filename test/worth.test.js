// What owners are shown about their money, what was answered while they were closed, what customers did not get, and the end of the free trial.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { costTest, startApp } from './helpers.js';

const DAY = 24 * 3600000, H = 3600000;
const start = async (t, { facts = [], zone = 'Africa/Addis_Ababa' } = {}) => {
  const s = await startApp({}); t.after(s.stop); const o = await s.owner('o@example.com', { zone, facts }), shop = o.shop();
  s.db.run('DELETE FROM facts WHERE shop_id=?', shop.id); for (const [topic, body] of facts) s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,?)', shop.id, topic, body, s.clock.t, s.clock.t);
  const chat = Number(s.db.run("INSERT INTO chats(shop_id,token_hash,language,created_at,last_at) VALUES(?,'x','en',?,?)", shop.id, s.clock.t, s.clock.t).lastInsertRowid);
  // An answer at this moment, written like the app writes it.
  const said = (at, status = 'answered', facts = [], isTest = 0) => { s.db.run('UPDATE chats SET is_test=? WHERE id=?', isTest, chat); s.db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor','q',?)", chat, at); s.db.run("INSERT INTO messages(chat_id,role,body,status,fact_ids,created_at) VALUES(?,'bot','a',?,?,?)", chat, status, JSON.stringify(facts), at); };
  const order = (v) => { const r = { status: 'done', total: 100000, currency: 'ETB', created_at: s.clock.t, paid_at: null, due: null, ...v }, n = s.db.get('SELECT coalesce(max(number),0)+1 n FROM orders WHERE shop_id=?', shop.id).n; s.db.run("INSERT INTO orders(shop_id,number,kind,status,total,currency,created_at,changed_at,paid_at,due,idem,open_price,name,phone) VALUES(?,?,'order',?,?,?,?,?,?,?,?,?,'A','1')", shop.id, n, r.status, r.total, r.currency, r.created_at, r.created_at, r.paid_at, r.due, `i${n}`, r.open || 0); };
  return { s, o, shop, chat, said, order, W: s.app.worth, fresh: () => o.shop() };
};

test('what was answered while the shop was closed is counted on its own clock, from the page, the bookings or a clear fact', async (t) => {
  const { s, o, W, said, fresh } = await start(t, { facts: [['Opening hours', 'Monday to Saturday, 8:30 AM to 7 PM. Closed on Sunday.']] }), now = s.clock.t = Date.parse('2026-12-28T09:00:00Z'), n = () => W.whileClosed(fresh(), now - 7 * DAY, now);
  // Addis Ababa is three hours ahead. Friday 08:15 there is closed, 08:45 is open, 18:45 is open and 19:15 is closed. Sunday is closed all day.
  for (const at of ['2026-12-25T05:15:00Z', '2026-12-25T05:45:00Z', '2026-12-25T15:45:00Z', '2026-12-25T16:15:00Z', '2026-12-27T09:00:00Z']) said(Date.parse(at)); assert.equal(n(), 3); said(Date.parse('2026-12-27T10:00:00Z'), 'passed'); assert.equal(n(), 3, 'a question that went to the owner is no answer'); said(Date.parse('2026-12-01T01:00:00Z')); assert.equal(n(), 3, 'not from before these days');
  const page = (await o.get(o.at('/report'))).html; assert.match(page, /3 of the answers came while you were closed/);
  // Not said, not clear, or said about something else: then nothing is claimed.
  const fact = (b, topic = 'Opening hours') => { s.db.run('UPDATE facts SET topic=?, body=?, updated_at=updated_at+1', topic, b); return n(); };
  assert.equal(fact('Monday to Friday, 8:30 AM to 7 PM.'), 2, 'nobody spoke of Sunday, so Sunday does not count'); assert.equal(fact('Every day, 24 hours.'), 0); assert.equal(fact('Open at 9.'), null); assert.equal(fact('Ask us.'), null); assert.equal(fact('Monday to Saturday, 8 AM to 6 PM', 'Kitchen hours'), null); s.db.run('DELETE FROM facts'); assert.equal(n(), null); assert.match((await o.get(o.at('/report'))).html, /Write your opening hours/);
  // The hours for bookings count when nothing else is known.
  s.db.run('INSERT INTO books(shop_id,data,changed_at) VALUES(?,?,1)', fresh().id, JSON.stringify({ hours: [null, ...Array(6).fill(['09:00', '17:00'])] })); assert.equal(n(), 5);
});
test('worth and paid count only what is real', async (t) => {
  const { s, o, shop, W, order } = await start(t), now = s.clock.t, m = () => JSON.parse(JSON.stringify(W.money(shop.id, now - 7 * DAY, now)));
  assert.deepEqual(m(), { requests: 0, asked: [], priced: 0, paidCount: 0, paid: [], paidOpen: 0 });
  order({ status: 'new' }); order({ status: 'cancelled', total: 999999 }); order({ total: null }); order({ total: 5000, currency: 'USD' }); order({ paid_at: now, due: 120000 }); order({ paid_at: now - 1, total: null, due: null }); order({ created_at: now - 20 * DAY, paid_at: now - DAY, total: 70000 }); order({ created_at: now - 20 * DAY, paid_at: now - 19 * DAY, total: 1 });
  assert.deepEqual(m(), { requests: 5, asked: [{ currency: 'ETB', total: 220000 }, { currency: 'USD', total: 5000 }], priced: 3, paidCount: 3, paid: [{ currency: 'ETB', total: 190000 }], paidOpen: 1 });
  // An open price is no worth yet, what was agreed counts, and a booking that the owner wrote down is no request of a customer.
  order({ status: 'new', total: 30000, open: 1 }); order({ total: 40000, open: 1, due: 60000 }); s.db.run("UPDATE orders SET idem='by-hand-x' WHERE id=(SELECT max(id) FROM orders)"); assert.deepEqual([m().requests, m().asked[0].total], [6, 220000]);
  const page = (await o.get(o.at('/report'))).html; assert.match(page, /worth 2,200 birr \+ \$50/); assert.match(page, /1,900 birr/); assert.match(page, /can&#39;t see your account\. One of them has no amount/); assert.match(page, /counts only requests with a price/);
});
test('what customers wanted and did not get, each with one press', async (t) => {
  const { s, o, shop, W, said, fresh } = await start(t, { facts: [['Delivery', 'We deliver in the city.']] }); for (const [name, price] of [['Honey', '500'], ['Coffee pot', '900']]) await o.post(o.at('/products/new'), { name, kid: '', kprice: price, kstock: '0', do: 'save' });
  const kind = (name) => s.db.get('SELECT k.id, f.id fact FROM kinds k JOIN products p ON p.id=k.product_id JOIN facts f ON f.kind_id=k.id WHERE p.name=?', name), honey = kind('Honey'), pot = kind('Coffee pot'), miss = () => W.missed(fresh(), s.clock.t - 7 * DAY, s.clock.t);
  said(s.clock.t, 'answered', [honey.fact]); said(s.clock.t, 'answered', [honey.fact]); assert.deepEqual(miss().sold, [], 'it is there, so nobody missed it'); s.clock.t += 1000; await o.post(o.at(`/products/stock/${honey.id}`), { stock: 'no' }); assert.deepEqual(miss().sold, [], 'they could have it when they asked'); s.clock.t += H; said(s.clock.t, 'answered', [honey.fact]); said(s.clock.t, 'partial', [honey.fact]); assert.deepEqual(miss().sold.map((x) => [x.name, x.times]), [['Honey', 2]]);
  said(s.clock.t, 'answered', [honey.fact, pot.fact, 1, 2]); assert.equal(miss().sold[0].times, 2, 'a list of everything is no question about honey'); said(s.clock.t, 'answered', [honey.fact], 1); assert.equal(miss().sold.length, 0, 'the owner\'s own tests don\'t count'); s.db.run('UPDATE chats SET is_test=0');
  const q = (body, reason = 'unknown', times = 1) => Number(s.db.run("INSERT INTO questions(shop_id,body,norm,reason,times,created_at) VALUES(?,?,?,?,?,?)", shop.id, body, body, reason, times, s.clock.t).lastInsertRowid);
  const basket = q('Do you have baskets?', 'unknown', 3), am = q('ምንጣፍ አላችሁ?'), om = q('Kophee qabduu?'), price = q('Can I pay with a card?'), bad = q('Do you have a manager?', 'wrong'), danger = q('Is there poison in it? I ate it', 'danger'), sold = q('How much is the honey?');
  q('How much is the honey, and is it raw?', 'partial'); const used = q('Do you have pots?', 'allowance'), place = q('ሱቁ የት አለ?'), money = q('I want a refund'); s.db.run('UPDATE questions SET created_at=? WHERE id=?', s.clock.t - 30 * DAY, q('Is the honey there?', 'unknown', 50));
  const r = miss(); assert.deepEqual(r.wanted.map((x) => x.id), [basket, om, am]); assert.ok([used, place, money].every((id) => r.open.concat(r.wanted).filter((x) => x.id === id).every((x) => r.open.includes(x)))); assert.equal(r.open.length, 5); assert.equal(r.sold[0].times, 4, 'also one that nobody answered'); assert.ok(!r.wanted.concat(r.open).some((x) => x.id === sold));
  const page = (await o.get(o.at('/report'))).html; for (const re of [/What customers wanted and did not get/, /asked for 4 times/, /Do you have baskets\?/, new RegExp(`questions\\?open=${basket}#q${basket}`), new RegExp(`products/new\\?ask=${basket}`)]) assert.match(page, re);
  void price; void bad; void danger;
  // Another size that is there: the customer could have had that one.
  // One press, and it is put right.
  assert.equal((await o.post(o.at(`/products/stock/${honey.id}`), { stock: 'yes' })).status, 303); assert.equal(miss().sold.length, 0); assert.match((await o.get(o.at(`/products/new?ask=${basket}`))).html, /A customer asked:.*Do you have baskets\?/s); const list = (await o.get(o.at(`/questions?open=${price}`))).html; assert.match(list.slice(list.indexOf(`id="q${price}"`)), /^[^]*?<details class="answer" name="answer" open>/); assert.equal(list.match(/name="answer" open/g).length, 1);
  // Nobody reads the question of another shop.
  const p = await s.owner('p@example.com'); assert.ok(!(await p.get(p.at(`/products/new?ask=${basket}`))).html.includes('baskets')); assert.equal((await p.post(p.at(`/products/stock/${honey.id}`), { stock: 'yes' })).status, 404);
});
test('the page comes first, then the facts, then the bookings, and a page that is off says nothing', async (t) => {
  const { s, W, said, fresh } = await start(t, { facts: [['Opening hours', 'Every day, 8 AM to 8 PM.']] }), now = s.clock.t = Date.parse('2026-12-28T20:00:00Z'), n = () => W.whileClosed(fresh(), now - 7 * DAY, now); said(Date.parse('2026-12-28T15:00:00Z')); assert.equal(n(), 0);
  s.db.run('INSERT INTO books(shop_id,data,changed_at) VALUES(?,?,1)', fresh().id, JSON.stringify({ hours: Array(7).fill(['09:00', '12:00']) })); assert.equal(n(), 0, 'the hours for bookings are not the hours of the shop'); s.db.run('INSERT INTO pages(shop_id,hours,changed_at) VALUES(?,?,1)', fresh().id, JSON.stringify(Array(7).fill(['09:00', '17:00']))); assert.equal(n(), 0); s.db.run('UPDATE pages SET is_on=1'); assert.equal(n(), 1);
});
test('a large shop is counted quickly, and the weekly work leaves room for customers', async (t) => {
  const { s, o, W, chat, fresh } = await start(t), shop = fresh(); s.db.tx(() => {
    for (let i = 0; i < 300; i++) { const p = Number(s.db.run('INSERT INTO products(shop_id,name,created_at,updated_at) VALUES(?,?,1,1)', shop.id, `Basket number ${i} blue`).lastInsertRowid), k = Number(s.db.run('INSERT INTO kinds(product_id,price,stock) VALUES(?,100,?)', p, i % 2).lastInsertRowid); s.db.run('INSERT INTO facts(shop_id,topic,body,kind_id,created_at,updated_at) VALUES(?,?,?,?,1,1)', shop.id, `Basket number ${i} blue`, i % 2 ? 'It costs 1 birr. It is available.' : 'It is sold out right now.', k); }
    for (let i = 0; i < 30000; i++) s.db.run("INSERT INTO messages(chat_id,role,body,status,fact_ids,created_at) VALUES(?,'bot','a','answered',?,?)", chat, `[${i % 300}]`, s.clock.t - i * 1000); for (let i = 0; i < 200; i++) s.db.run("INSERT INTO questions(shop_id,body,norm,reason,created_at) VALUES(?,?,?,'unknown',?)", shop.id, `Do you have basket ${i}?`, `b${i}`, s.clock.t);
  });
  const began = performance.now(), r = W.missed(shop, s.clock.t - 7 * DAY, s.clock.t), took = performance.now() - began; console.log(`a shop with 300 products, 30,000 answers and 200 questions: ${Math.round(took)} ms`); assert.ok(took < 1500, `${took} ms`); assert.equal(r.count, 200); const page = (await o.get(o.at('/report'))).html; assert.match(page, /See all 200 questions/); const last = s.db.get('SELECT min(id) n FROM questions').n; assert.match((await o.get(o.at(`/questions?open=${last}`))).html, new RegExp(`id="q${last}"`));
});
test('the weekly message starts with the money, and says nothing that is not so', async (t) => {
  const { s, o, said, order } = await start(t, { facts: [['Opening hours', 'Monday to Saturday, 8:30 AM to 7 PM. Closed on Sunday.']] }); s.db.run('UPDATE accounts SET trial_ends_at=?', s.clock.t + 60 * DAY); await o.post(o.at('/products/new'), { name: 'Honey', kid: '', kprice: '500', kstock: '0', do: 'save' }); const k = s.db.get('SELECT k.id, f.id fact FROM kinds k JOIN facts f ON f.kind_id=k.id'); await o.post(o.at(`/products/stock/${k.id}`), { stock: 'no' });
  s.clock.t = Date.parse('2026-12-28T05:00:00Z'); said(s.clock.t - 20 * H, 'answered', [k.fact]); said(s.clock.t - 70 * H); order({ created_at: s.clock.t - DAY, paid_at: s.clock.t - H }); s.app.jobs.weeklyReports(); const m = (await s.mails()).at(-1); assert.match(m.subject, /your week in questions/);
  for (const re of [/One of the answers came while you were closed/, /Customers sent one request\. Those with a price are worth 1,000 birr/, /You marked 1,000 birr as paid/, /it is sold out:\n- Honey: 1/]) assert.match(m.text, re); assert.ok(m.text.length < 1200, `${m.text.length} letters`); assert.ok(!/save|saving|only today|hurry/i.test(m.text));
  s.clock.t += 7 * DAY; s.app.jobs.weeklyReports(); const quiet = (await s.mails()).at(-1); assert.ok(!/worth|as paid|sold out|closed/.test(quiet.text), quiet.text);
});
test('at the end of the trial, the owner reads their own numbers and the smallest plan that is large enough', async (t) => {
  const { s, o, said, order, W } = await start(t); const id = o.account().id, mail = async () => { s.db.run("DELETE FROM settings WHERE name LIKE 'trial_mail_%'"); s.app.jobs.trialMail(); return (await s.mails()).filter((m) => /trial ends soon/.test(m.subject)).at(-1).text; };
  s.app.ai.name = 'fake'; costTest(s, 0.1); assert.ok(!(await o.get('/app/billing')).html.includes('in numbers'), 'not before the end'); s.clock.t = o.account().trial_ends_at - 2 * DAY;
  let x = await mail(); assert.ok(!/undefined|NaN/.test(x)); assert.ok(!/answered|sent/.test(x.split('After that')[0]), x); assert.match(x, /Starter is the smallest plan, and large enough for what you have now/);
  for (let i = 0; i < 40; i++) said(s.clock.t - i * H); order({ paid_at: s.clock.t }); s.db.run('INSERT INTO usage(account_id,month,answers) VALUES(?,?,40) ON CONFLICT(account_id,month) DO UPDATE SET answers=40', id, '2027-01'); x = await mail(); assert.match(x, /answered 40 questions of your customers/); assert.match(x, /Customers sent one request\. Those with a price are worth 1,000 birr\. You marked 1,000 birr as paid/); assert.match(x, /you used 40 AI answers in 12 days, and it has 1,000 a month/);
  const page = (await o.get('/app/billing')).html; assert.match(page, /Your free trial in numbers/); assert.match(page, /answered 40 questions/);
  // More answers, more shops or more facts need a larger plan. What is not on sale is never named.
  s.db.run('UPDATE usage SET answers=99'); assert.equal(W.fits(o.account()).key, 'starter'); for (let i = 0; i < 301; i++) s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', o.shop().id, `f${i}`, 'x'); assert.equal(W.fits(o.account()).key, 'growth'); s.app.sale.set('growth', false); assert.equal(W.fits(o.account()).key, 'pro');
  // A trial whose answers were used up doesn't show how many are needed, and neither do two days.
  s.db.run('UPDATE usage SET answers=100'); assert.equal(W.fits(o.account()), null); s.db.run('UPDATE usage SET answers=40'); s.db.run('UPDATE shops SET created_at=?', s.clock.t - 2 * DAY); assert.equal(W.fits(o.account()), null); s.db.run('UPDATE shops SET created_at=?', s.clock.t - 12 * DAY); assert.equal(W.fits(o.account()).key, 'pro'); s.app.sale.set('pro', false); assert.equal(W.fits(o.account()), null); assert.ok(!/smallest plan/.test(await mail()));
  s.clock.t = o.account().trial_ends_at + DAY; assert.match((await o.get('/app/billing')).html, /Your free trial in numbers/); s.db.run('UPDATE accounts SET paid_at=1'); assert.ok(!(await o.get('/app/billing')).html.includes('in numbers'), 'it is long ago for somebody who has paid'); s.db.run('UPDATE accounts SET paid_at=NULL, free=1'); assert.ok(!(await o.get('/app/billing')).html.includes('in numbers'));
});
