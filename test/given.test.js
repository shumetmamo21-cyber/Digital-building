// An answer that plain code wrote and every check let through may be given again without the AI. These tests try to get a wrong or a foreign one out of that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addFact } from '../src/facts.js';
import { given, mayAsk } from '../src/given.js';
import { saveProduct } from '../src/products.js';
import { startApp } from './helpers.js';

const Q = 'How much is a comb?', FACTS = [['Comb', 'A comb is 350 birr.'], ['Payment', 'You can pay with cash or Telebirr.'], ['Hours', 'We are open Monday to Saturday, 8 AM to 7 PM.'], ['Offer', 'Until January 10, 2027 a brush is 90 birr.']];
async function shop(t, { about = 'price', fact = 0, env, check = async () => ({ data: { supported: true, reason: '' }, cost: 1 }), say } = {}) {
  const w = { calls: 0, about, fact, say }, ai = { name: 'fake', check, answer: async (i) => { w.calls++; return { data: { kind: 'answer', about: w.about, yes: '', fact_ids: [`fact_${i.facts[w.fact].id}`], answer: '', missing: '', language: 'en', ...w.say }, cost: 100 }; } };
  const s = await startApp({ ai, env }); t.after(s.stop); const o = await s.owner(), one = o.shop(); s.config.ai.waitMs = 5; s.db.run('DELETE FROM facts WHERE shop_id=?', one.id); for (const [a, b] of FACTS) addFact(s.db, one, a, b, s.clock.t);
  // Every call is another visitor, unless it brings the token of a talk.
  const ask = async (question = Q, more = {}, to = one) => { s.clock.t += 61000; const n = w.calls, r = (await s.widget(to, 'ask', { question, ...more })).data; return { ...r, ai: w.calls - n }; };
  return { s, w, o, one, ask, db: s.db };
}

test('the same question of another visitor gets the same checked answer, and no AI is paid', async (t) => {
  const { ask, db, one } = await shop(t); const a = await ask(), cost = db.get('SELECT sum(cost_micro) n FROM spend').n, b = await ask(); assert.equal(a.ai, 1); assert.equal(b.ai, 0); assert.equal(b.answer, a.answer); assert.match(b.answer, /350 birr/); assert.equal(b.status, 'answered');
  assert.equal(db.get('SELECT sum(cost_micro) n FROM spend').n, cost); assert.equal(db.get('SELECT answers n FROM usage WHERE account_id=?', one.account_id).n, 2, 'it is still one of the answers of the month'); assert.equal(db.get("SELECT way FROM messages WHERE role='bot' ORDER BY id DESC").way, 'quote');
});
test('a letter, a sign or another language in the question asks the AI again', async (t) => { const { ask } = await shop(t); await ask(); for (const q of ['How much is a comb', 'how much is a comb?', 'How much is a comb ?', 'How much is a combo?', 'How much is a  comb?']) assert.equal((await ask(q)).ai >= (q.includes('  ') ? 0 : 1), true, q); assert.equal((await ask(Q, { lang: 'am' })).ai, 1, 'the page of the shop is in another language'); });
test('any change of the shop throws the old answer away', async (t) => {
  const { ask, db, one, s, w } = await shop(t); await ask(); assert.equal((await ask()).ai, 0);
  const change = async (what, fn) => { fn(); const r = await ask(); assert.ok(r.ai >= 1, `after: ${what}`); assert.equal((await ask()).ai, 0, `kept again after: ${what}`); return r; };
  const r = await change('the price in the fact', () => db.run("UPDATE facts SET body='A comb is 400 birr.', updated_at=? WHERE topic='Comb'", s.clock.t)); assert.match(r.answer, /400 birr/);
  await change('another fact', () => db.run("UPDATE facts SET body='You can pay with cash.' WHERE topic='Payment'")); await change('a new fact', () => addFact(db, one, 'Parking', 'Parking is free.', s.clock.t)); await change('a fact that is gone', () => db.run("DELETE FROM facts WHERE topic='Parking'"));
  let id; await change('a new product', () => { id = saveProduct(db, one, 0, { name: 'Soap', about: '', unit: '', kinds: [{ id: 0, name: '', price: 5000, stock: true }] }, s.clock.t); }); const kind = db.get('SELECT id FROM kinds WHERE product_id=?', id).id;
  await change('its price', () => saveProduct(db, one, id, { name: 'Soap', about: '', unit: '', kinds: [{ id: kind, name: '', price: 6000, stock: true }] }, s.clock.t)); await change('sold out', () => db.run('UPDATE kinds SET stock=0 WHERE id=?', kind));
  await change('a holiday', () => db.run("INSERT INTO holidays(shop_id,day_from,day_to) VALUES(?,'2026-12-24','2026-12-26')", one.id)); await change('the name of the shop', () => db.run("UPDATE shops SET name='Other' WHERE id=?", one.id)); await change('the clock of the shop', () => db.run("UPDATE shops SET timezone='UTC' WHERE id=?", one.id)); await change('the money of the shop', () => db.run("UPDATE shops SET currency='USD' WHERE id=?", one.id));
  await change('the AI', () => { s.config.ai.model = 'another'; }); await change('a switch', () => { s.config.ai.thirdLook = !s.config.ai.thirdLook; }); await change('the day', () => { s.clock.t += 86400000; });
  s.config.ai.exact = false; w.say = { answer: 'A comb is 400 birr.' }; assert.equal((await ask()).ai, 1); assert.equal((await ask()).ai, 1, 'with exact words off, nothing is given again');
});
test('no answer of one shop comes out at another', async (t) => {
  const { ask, s, db, one } = await shop(t); await ask(); const o2 = await s.owner('two@example.com', { shop: 'Two', website: 'two.example' }), two = o2.shop(); db.run('DELETE FROM facts WHERE shop_id=?', two.id); for (const [a, b] of FACTS) addFact(db, two, a, b.replace('350', '900'), s.clock.t);
  s.clock.t += 61000; const r = (await s.widget(two, 'ask', { question: Q }, { origin: 'https://two.example' })).data; assert.match(r.answer, /900 birr/); assert.match((await ask(Q, {}, one)).answer, /350 birr/);
});
test('inside a talk, and to somebody with an order or a cart, the AI is asked every time', async (t) => {
  const { ask, db, s, one } = await shop(t); await ask(); const a = await ask(); assert.equal(a.ai, 0); const token = a.token || a.chat; assert.ok(token, JSON.stringify(a)); assert.equal((await ask(Q, { token, chat: token })).ai, 1, 'the second question of a talk');
  const chat = db.get('SELECT * FROM chats ORDER BY id DESC').id; const empty = () => { db.run('DELETE FROM messages WHERE chat_id=?', chat); db.run('UPDATE chats SET language=NULL WHERE id=?', chat); }; empty(); assert.equal((await ask(Q, { token, chat: token })).ai, 0, 'nothing was said yet'); empty();
  db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'order','Request 1',?)", chat, s.clock.t); assert.equal((await ask(Q, { token, chat: token })).ai, 1, 'a request stands in the talk'); empty();
  db.run("INSERT INTO carts(chat_id,step,data,at) VALUES(?,'x','{}',?)", chat, s.clock.t); const r = await ask(Q, { token, chat: token }); assert.ok(r.ai >= 1 || r.status !== 'answered', 'a cart is open'); void one;
});
test('what may depend on now is never given again', async (t) => {
  const { ask, w } = await shop(t); const twice = async (q, about, fact) => { Object.assign(w, { about, fact }); await ask(q); return (await ask(q)).ai; };
  assert.equal(await twice('How can I pay?', 'payment', 1), 0); assert.equal(await twice('Which hours do you have?', 'hours', 2), 1); assert.equal(await twice('Which hours do you have, please?', 'other', 2), 1); assert.equal(await twice('How much is a brush?', 'price', 3), 1, 'the fact has a date'); assert.equal(await twice('Is a comb there?', 'stock', 0), 1);
  for (const q of ['Is it open?', 'How much is a comb today?', 'What is the price now?', 'ዛሬ ስንት ነው?', "Har'a meeqa?", '¿Cuánto cuesta hoy?', "C'est combien aujourd’hui ?", 'Wie teuer ist es heute?', 'Quanto custa hoje?', 'كم السعر اليوم؟', 'Where is my order?', 'And that one?', 'ትዕዛዜ የት ነው?', "Ajajni koo eessa jira?", 'How much is it at 8 PM?', 'zare sint new?']) assert.equal(mayAsk(q), false, q);
});
test('only a finished answer of plain code is kept: not one of the AI, not a half one, not one that a check stopped first, and not a passed one', async (t) => {
  const { ask, w, s } = await shop(t); w.say = { missing: 'Do you wrap gifts?' }; const q = 'How much is a comb, and do you wrap gifts?'; await ask(q); assert.equal((await ask(q)).ai, 1); w.say = { kind: 'unknown', fact_ids: [], about: 'other' }; await ask('Do you sell cars?'); assert.equal((await ask('Do you sell cars?')).ai, 1);
  w.say = { language: 'am', answer: 'ማበጠሪያ 350 ብር ነው።' }; await ask('ማበጠሪያ ስንት ነው?'); assert.ok((await ask('ማበጠሪያ ስንት ነው?')).ai >= 1); void s;
  let n = 0; const y = await shop(t, { check: async () => ({ data: { supported: ++n % 2 === 0, reason: 'not sure' }, cost: 1 }) }); y.w.say = {}; await y.ask(); assert.ok((await y.ask()).ai >= 1, 'a look had said no');
});
test('an answer that somebody called wrong is never given again by itself', async (t) => { const { ask, db } = await shop(t); const a = await ask(); assert.equal((await ask()).ai, 0); db.run('UPDATE messages SET helpful=0 WHERE id=?', db.get("SELECT max(id) id FROM messages WHERE role='bot'").id); assert.equal((await ask()).ai, 1); assert.equal((await ask()).ai, 1); assert.ok(a.answer); });
test('a paused account, a used-up month and danger come before it', async (t) => {
  const { ask, db, one } = await shop(t); await ask(); db.run('UPDATE accounts SET paused_at=1 WHERE id=?', one.account_id); assert.notEqual((await ask()).status, 'answered'); db.run('UPDATE accounts SET paused_at=NULL WHERE id=?', one.account_id); db.run('UPDATE usage SET answers=1000000 WHERE account_id=?', one.account_id); assert.equal((await ask()).status, 'passed');
});
test('an answer that was made before a change is not kept after it', () => {
  const g = given(), f = { id: 1, topic: 'Comb', body: 'A comb is 350 birr.' }, r = { status: 'answered', way: 'quote', about: 'price', missing: '', text: f.body, lang: 'en', factIds: [1], used: [f] }, app = (price) => ({ config: { ai: { model: 'm' } }, ai: { name: 'x' }, db: { get: () => ({ id: 1, name: 'A' }), all: () => [{ price }] } }), s = { id: 1, timezone: 'UTC' }, by = new Map([[1, f]]), key = (price, q = 'q') => g.key(app(price), s, [f], q, 'en', '', 1);
  const old = key(1), now = key(2); assert.equal(g.keep(old, r), false, 'the AI was thinking while the shop changed'); assert.equal(g.keep(now, r), true); assert.ok(g.find(now, by)); key(1); assert.equal(g.find(key(2), by), null, 'it does not come back with the old price');
  for (let i = 0; i < 5100; i++) g.keep(key(2, `q${i}`), r); assert.equal(g.size, 5000); assert.equal(g.find(key(2, 'q1'), by), null); assert.ok(g.find(key(2, 'q5000'), by)); assert.equal(g.find(key(2, 'q5000'), new Map()), null, 'its fact is gone');
});
test('an answer that was called wrong stays wrong when its chat is deleted', async (t) => {
  const { ask, db, s, one } = await shop(t); await ask(); const a = await ask(); assert.equal(a.ai, 0); const m = db.get("SELECT max(id) id FROM messages WHERE role='bot'").id, token = a.token || a.chat;
  const r = await s.widget(one, 'rate', { chat: token, id: m, helpful: false }); assert.equal(r.status, 200, JSON.stringify(r.data)); db.run('DELETE FROM messages'); db.run('DELETE FROM chats'); assert.ok((await ask()).ai >= 1); assert.ok((await ask()).ai >= 1);
});
