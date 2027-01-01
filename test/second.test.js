// The test of the second AI check on the Setup page, and the rule that the app opens only when it stopped everything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checked, find, mostCost, passed, rightOnes, run, wrongOnes } from '../eval/second.js';
import { ALL } from '../eval/all.js';
import { startApp } from './helpers.js';

test('the list of wrong answers for the second check is the one that plain code really lets through', () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL('../eval/second.json', import.meta.url))), find(), 'run `node eval/second.js`');
  // 787 of before, two names in other letters and one car more, 102 with a question of their own, and 47 that are true and beside the question. No more of the older ones may get through than before.
  const old = passed().filter((x) => !x.question).length; assert.ok(wrongOnes().length === 939 && old <= 125, `${wrongOnes().length} ${old}`); assert.ok(passed().length - old >= 30, 'enough with a question of their own');
});
test('every one goes to the real check of the chat, and each result is counted', async () => {
  const asked = [], ai = { check: async (i) => { asked.push(i); if (asked.length === 3) throw Object.assign(new Error('down'), { cost: 5 }); return { data: { supported: asked.length === 7, reason: 'r' }, cost: 10 }; }, look: async () => ({ data: { wants: 'a', decides: 'b', says: 'c', wrong: 'nothing', match: true }, cost: 0 }) };
  const r = await run({ ai, model: 'anthropic/x' }); assert.equal(r.total, passed().length); assert.equal(r.down, 1); assert.equal(r.missed.length, 1); assert.equal(r.stopped, r.total - 2); assert.equal(Math.round(r.cost * 1e6), (asked.length - 1) * 10 + 5);
  // The right answers go along. Here all were stopped, and that is told apart from the wrong ones.
  assert.equal(asked.length, r.total + rightOnes().length); assert.deepEqual([r.right.total, r.right.through, r.right.held.length], [47, 0, 47]); assert.ok(r.right.held.every((x) => x.asked && x.said));
  assert.ok(asked.every((i) => i.answer && i.question && i.facts.length && i.shop.name)); assert.ok(r.missed[0].said && r.missed[0].facts);
  const most = mostCost({ model: 'claude-haiku-5-5', priceIn: 0.1, priceOut: 0.5 }) / 1e6; assert.ok(most > 0.02 && most < 0.5, `${most}`);
});
// An Ethiopian date reaches the AI in our calendar, so an answer with one is not found again by its words and is left out here.
test('the test needs both looks as real answers do, and says what each one stopped alone', async () => {
  const yes = { supported: true, reason: 'r' }, no = { supported: false, reason: 'n' }, look = (match) => ({ data: { wants: 'a', decides: 'b', says: 'c', wrong: 'nothing', match }, cost: 3 }), list = passed().filter((x) => !/ታኅሣሥ/.test(x.answer)).slice(0, 8), right = rightOnes().slice(0, 4), of = (x) => [...list, ...right].findIndex((y) => y.answer === x.answer && (!y.question || y.question === x.question));
  const ai = { check: async (i) => ({ data: [0, 1, 2, 9].includes(of(i)) ? no : yes, cost: 2 }), look: async (i) => { if (of(i) === 1) throw Object.assign(new Error('x'), { cost: 1 }); if (of(i) === 7) throw new Error('x'); return look(![2, 3, 4, 10].includes(of(i))); } };
  const r = await run({ ai, model: 'a/b', list, right });
  // 0 by the check, 1 by the check while the look had no reply, 2 by both, 3 and 4 by the look. 5 and 6 got through, and 7 has no answer from one of them.
  assert.deepEqual([r.total, r.stopped, r.down, r.missed.length, r.alone], [8, 5, 1, 2, { check: 2, look: 2 }]); assert.deepEqual([r.right.through, r.right.held.map((x) => x.by)], [2, ['check', 'look']]); assert.match(r.right.held[1].why, /asked: a; the fact: b; the answer: c/); assert.equal(Math.round(r.cost * 1e6), 12 * 2 + 10 * 3 + 1);
  const one = await run({ ai, model: 'a/b', third: false, list, right }); assert.deepEqual([one.third, one.stopped, one.down, one.missed.length], [false, 3, 0, 5]);
});
test('answers beside the question: plain code or the second check gets each one, and no right one is stopped by plain code', () => {
  for (const x of rightOnes()) { const r = checked(x); assert.ok(r.ok, `${x.question} ${x.answer}: ${r.why}`); }
  const mine = wrongOnes().slice(892), left = mine.filter((x) => checked(x).ok); assert.equal(mine.length, rightOnes().length); assert.ok(left.length >= 15 && left.length < mine.length); for (const l of ['en', 'am', 'om']) assert.ok(left.filter((x) => x.lang === l).length >= 4 && rightOnes().filter((x) => x.lang === l).length >= 8, l);
  assert.ok(left.filter((x) => x.missing).length >= 4 && rightOnes().filter((x) => x.missing).length >= 4, 'part answers of both kinds');
  // Amharic in Latin letters, right and wrong.
  for (const list of [mine, rightOnes()]) assert.ok(list.filter((x) => x.lang === 'am' && !/[\u1200-\u137f]/.test(x.question)).length >= 12);
  // None of these shops or questions stands in the accuracy test, but for two that the planner wrote.
  const asked = new Set(ALL.flatMap((s) => s.questions).filter((c) => !c.apart).map((c) => c.q.toLowerCase())); for (const x of [...mine, ...rightOnes()]) if (!['How much is delivery?', 'When are you open on Sunday?'].includes(x.question)) assert.ok(!asked.has(x.question.toLowerCase()), x.question);
});
test('the Setup page shows the price first, and the app stays closed until the second check stops them all', async (t) => {
  const s = await startApp({ env: { ADMIN_EMAILS: 'boss@example.com' } }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), html = async () => (await boss.get('/admin')).html, missing = () => s.app.setup.missing().filter((x) => /second/i.test(x)).join(' ');
  assert.match(await html(), /It costs at most about \$0\.\d\d with/); assert.match(missing(), /^Run the test of the second check with the AI you use now\.$/);
  // Not for anyone else, and not without a press.
  const o = await s.owner(); assert.equal((await o.post('/admin/second')).status, 404);
  // The stand-in says yes to everything, and never counts.
  await boss.post('/admin/second'); await s.app.secondTest; assert.match(await html(), /0 of \d+ wrong answers were stopped/); assert.match(await html(), /Not good enough yet/); assert.equal(s.app.setup.secondOk(), false);
  s.app.ai = { ...s.app.ai, name: 'anthropic', check: async () => ({ data: { supported: false, reason: 'no' }, cost: 100 }) }; assert.match(missing(), /^Run the test/);
  await boss.post('/admin/second'); await s.app.secondTest; assert.equal(missing(), ''); assert.equal(s.app.setup.secondOk(), true); assert.match(await html(), /All \d+ wrong answers were stopped/);
  assert.equal(s.db.get('SELECT sum(cost_micro) n FROM spend').n, (passed().length + rightOnes().length) * 100, 'its cost counts for the month');
  let n = 0; s.app.ai.check = async () => ({ data: { supported: n++ === 0, reason: 'fine' }, cost: 0 }); await boss.post('/admin/second'); await s.app.secondTest; assert.match(missing(), /let 1 of \d+ wrong answers through\. Together they have to stop all of them/); assert.match(await html(), /See the 1 that got through/);
  n = 0; s.app.ai.check = async () => { if (n++ === 0) throw new Error('x'); return { data: { supported: false, reason: '' }, cost: 0 }; }; await boss.post('/admin/second'); await s.app.secondTest; assert.match(missing(), /1 answer got no reply/);
  // Another AI, or the check turned off: the result no longer counts.
  n = 1; await boss.post('/admin/second'); await s.app.secondTest; assert.equal(missing(), ''); s.config.ai.doubleCheck = false; assert.match(missing(), /Turn on the second AI check/); s.config.ai.doubleCheck = true;
  // The third look is switched here. Then this result doesn't count, until it is switched back.
  assert.equal((await o.post('/admin/third-look', { on: 'no' })).status, 404); assert.equal((await boss.post('/admin/third-look', { on: 'no' })).status, 303); assert.equal(s.config.ai.thirdLook, false); assert.match(missing(), /the last one ran with the third look switched on/); assert.match(await html(), /The third look is off/); assert.equal(s.app.setup.secondOk(), false);
  await boss.post('/admin/third-look', { on: 'yes' }); assert.equal(missing(), ''); s.config.ai.model = 'other'; assert.match(missing(), /with the AI you use now/);
});
test('the legal pages say what the planner wrote on 24 December 2026, in all three languages', async (t) => {
  const s = await startApp({ env: { ADMIN_EMAILS: 'boss@example.com' } }); t.after(s.stop); const get = async (p) => (await s.browser().get(p)).html;
  const privacy = await get('/privacy'), terms = await get('/terms');
  assert.ok(privacy.includes('We use one cookie to keep you signed in, and two more to remember your language and your light or dark choice. None of them follow you to other websites. The chat box sets no cookies.'));
  assert.ok(privacy.includes('We count how many visits our website gets each day. We keep only the sums, not who came.'));
  assert.ok(terms.includes('Plans paid by card renew every month until you cancel. For these, Polar is the seller and takes the payment.'));
  assert.ok(terms.includes('You can also pay us another way than by card, if we agree on it with you. Then we are the seller, and Polar has no part in it. Such a plan runs for the time you paid for and then ends by itself. The same refund rule applies, and we pay the money back ourselves.'));
  for (const [lang, a, b] of [['am', 'ሁለት ኩኪዎችን', 'Polar ምንም ድርሻ የለውም'], ['om', 'kukiiwwan biraa lamatti', 'qooda hin qabu']]) { assert.ok((await get(`/privacy?lang=${lang}`)).includes(a), lang); assert.ok((await get(`/terms?lang=${lang}`)).includes(b), lang); }
  const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner(); assert.ok((await boss.get(`/admin/account/${o.account().id}`)).html.includes('You are the seller here, so receipts, taxes and refunds are yours to handle.'));
});
