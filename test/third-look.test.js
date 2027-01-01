// The third look at each answer: at the same time as the second check, with another task, and an answer goes out only when both say yes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp, costTest, scriptedAi, stamp } from './helpers.js';
import { looks } from '../src/answer.js';

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), look = (match) => ({ wants: 'the price of delivery', decides: '150 birr', says: '150 birr', wrong: 'nothing', match });
async function shop(t, { check = async () => ({ supported: true, reason: '' }), third = async () => look(true), env } = {}) {
  const w = { check, third, asked: 0, times: [] }, ai = scriptedAi((i) => { w.asked++; w.again = i.again; return { kind: 'answer', fact_ids: [`fact_${i.facts.find((f) => f.topic === 'Delivery').id}`], answer: 'Delivery costs 150 birr.' }; });
  ai.check = async (i) => { const at = performance.now(), data = await w.check(i); w.times.push([at, performance.now()]); return { data, cost: 200 }; };
  ai.look = async (i) => { const at = performance.now(), data = await w.third(i); w.times.push([at, performance.now()]); return { data, cost: 300 }; };
  const s = await startApp({ ai, env }); t.after(s.stop); s.config.ai.waitMs = 5; const o = await s.owner('owner@example.com', { facts: [['Delivery', 'Delivery costs 150 birr.'], ['Hours', 'We are open from 9:00 AM to 5:00 PM.']] });
  return { s, o, w, ask: async (question = 'How much is delivery?') => { s.clock.t += 61000; return (await s.widget(o.shop(), 'ask', { question })).data; }, why: () => s.db.get("SELECT why FROM messages WHERE role='bot' ORDER BY id DESC LIMIT 1").why, spent: () => s.db.get('SELECT sum(cost_micro) n FROM spend').n };
}

test('an answer goes out only when both looks say yes, and both run at the same time', async (t) => {
  const x = await shop(t, { check: async () => { await wait(150); return { supported: true, reason: '' }; }, third: async () => { await wait(150); return look(true); } });
  const r = await x.ask(); assert.equal(r.status, 'answered'); assert.equal(x.w.times.length, 2); const [a, b] = x.w.times; assert.ok(a[0] < b[1] && b[0] < a[1], 'side by side'); assert.equal(x.spent(), 500 + 200 + 300, 'its cost counts');
  x.w.check = async () => ({ supported: true, reason: '' }); x.w.third = async () => look(false); const no = await x.ask(); assert.equal(no.status, 'passed'); assert.match(x.why(), /^checked\|asked: the price of delivery; the fact: 150 birr; the answer: 150 birr/); assert.ok(x.w.again.why.includes('asked: the price'), 'the second try hears why');
  x.w.check = async () => ({ supported: false, reason: 'other price' }); x.w.third = async () => look(true); assert.equal((await x.ask()).status, 'passed'); assert.match(x.why(), /other price/);
});
test('a look that says nothing usable is no yes, and one no is enough when the other look got no reply', async (t) => {
  const x = await shop(t);
  for (const bad of [{}, { match: 'true' }, { match: 1 }, { ...look(true), match: undefined }]) { x.w.third = async () => bad; assert.equal((await x.ask()).status, 'passed', JSON.stringify(bad)); }
  x.w.third = async () => { throw new Error('down'); }; const r = await x.ask(); assert.equal(r.status, 'passed'); assert.match(x.why(), /^ai_down/);
  x.w.check = async () => ({ supported: false, reason: 'wrong' }); assert.equal((await x.ask()).status, 'passed'); assert.match(x.why(), /^checked\|wrong/);
  // What a failed look cost is counted once.
  const e = Object.assign(new Error('x'), { cost: 7 }), yes = async () => ({ data: { supported: true }, cost: 5 }), one = await looks({ check: yes, look: async () => { throw e; } }, { doubleCheck: true, thirdLook: true }, {}); assert.equal(one.cost, 5); assert.equal(one.error, e); assert.equal(one.no, null);
  const two = await looks({ check: async () => ({ data: { supported: false }, cost: 5 }), look: async () => { throw e; } }, { doubleCheck: true, thirdLook: true }, {}); assert.equal(two.cost, 12); assert.equal(two.error, null); assert.deepEqual(two.no.all, ['check']);
});
test('switched off, only the second check looks, and the setting is kept after a restart', async (t) => {
  const x = await shop(t, { third: async () => look(false) }); const boss = await x.s.owner('boss@example.com', { shop: null }); assert.equal((await x.ask()).status, 'passed');
  assert.match((await boss.get('/admin')).html, /The third look is on/); await boss.post('/admin/third-look', { on: 'no' }); const before = x.spent(); assert.equal((await x.ask()).status, 'answered'); assert.equal(x.spent() - before, 700);
  assert.doesNotMatch((await x.s.browser().get('/how')).html, /And a third time/); x.s.config.ai.thirdLook = true; x.s.app.setup.apply(); assert.equal(x.s.config.ai.thirdLook, false); await boss.post('/admin/third-look', { on: 'yes' }); assert.match((await x.s.browser().get('/how')).html, /And a third time/);
  const fixed = await startApp({ env: { AI_THIRD_LOOK: 'false' } }); t.after(fixed.stop); const b2 = await fixed.owner('boss@example.com', { shop: null }); assert.equal(fixed.config.ai.thirdLook, false); assert.equal((await b2.post('/admin/third-look', { on: 'yes' })).status, 422); assert.equal(fixed.config.ai.thirdLook, false);
});
test('the cost test, the accuracy test and the price rule count only for the setting that is in use', async (t) => {
  const s = await startApp(); t.after(s.stop); s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s); assert.equal(s.app.sale.problem('starter'), ''); s.config.ai.thirdLook = false; assert.match(s.app.sale.problem('starter'), /Run the cost test/); s.config.ai.thirdLook = true; assert.equal(s.app.sale.problem('starter'), '');
  const acc = { at: 1, right: 40, total: 40, unsafe: 0, down: 0, cost: 0, problems: [], model: `anthropic/${s.config.ai.model}`, can: 40, answered: 39, rounds: [1, 2, 3].map(() => ({ right: 40, total: 40, unsafe: 0, down: 0 })) };
  const put = (more) => s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ ...acc, ...stamp(s, 'anthropic', { thirdLook: more.third }), ...more })), missing = () => s.app.setup.missing().join(' ');
  put({}); assert.equal(s.app.setup.accuracyOk(), false, 'a result of before the third look'); assert.match(missing(), /Run the accuracy test again: the last one ran with the third look switched off/); put({ third: true }); assert.equal(s.app.setup.accuracyOk(), true); put({ third: false }); assert.equal(s.app.setup.accuracyOk(), false); s.config.ai.thirdLook = false; assert.equal(s.app.setup.accuracyOk(), true);
});
test('a third look that says no and names nothing wrong is asked once more, for words of the shop alone, and never counts as a yes by itself', async () => {
  const run = async (replies, { own = true, check = true } = {}) => { let n = 0; const r = await looks({ check: async () => ({ data: { supported: check, reason: 'no' }, cost: 5 }), look: async () => { const d = replies[Math.min(n++, replies.length - 1)]; if (d instanceof Error) throw d; return { data: d, cost: 7 }; } }, { doubleCheck: true, thirdLook: true }, { own }); return { ...r, n }; };
  const a = await run([look(false), look(true)]); assert.equal(a.no, null); assert.equal(a.n, 2); assert.equal(a.cost, 19, 'both are paid for');
  const b = await run([look(false)]); assert.deepEqual(b.no.all, ['look']); assert.equal(b.n, 2, 'once more, and no third time');
  assert.equal((await run([look(false), look(true)], { own: false })).n, 1, "the AI's own words get no second look"); assert.ok((await run([look(false), look(true)], { own: false })).no);
  assert.equal((await run([look(false), look(true)], { check: false })).n, 1, 'the second check said no'); assert.ok((await run([look(false), look(true)], { check: false })).no);
  for (const first of [{ ...look(false), wrong: 'another price' }, { ...look(false), decides: 'none' }, { ...look(false), says: 'nothing' }, { ...look(false), wants: 'unclear' }, { ...look(true), match: undefined }, {}]) { const r = await run([first, look(true)]); assert.equal(r.n, 1, JSON.stringify(first)); assert.ok(r.no); }
  for (const again of [{ ...look(true), wrong: 'the price of something else' }, {}, Object.assign(new Error('down'), { cost: 3 })]) assert.ok((await run([look(false), again])).no, 'only a full yes counts');
});
