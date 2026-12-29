// Phase 2, Part A of PLAN.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { costTest, fakeWorld, startApp } from './helpers.js';
import { costOf, createAi } from '../src/ai/index.js';
import { hourIsCheaper, rhythm } from '../src/ai/cache.js';
import { SIZES, monthOf } from '../src/ai/price.js';
import { PLANS, monthKey } from '../src/plans.js';
import { AT_ONCE } from '../src/answer.js';
import { removeAccount } from '../src/remove.js';

const MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR, PW = 'correct horse battery';
const withBoss = async (t, o) => { const s = await startApp({ plans: 'new', ...o }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }); return { s, boss, close: () => { s.config.signupsOpen = false; s.config.production = true; } }; };
// Two small Polars, one for practice and one for real money. Each knows only its own things.
function twoPolars(s) {
  const make = () => ({ products: {}, subs: [], calls: [] }), p = { sandbox: make(), live: make() }, real = s.app.fetch; s.config.fromEnv.delete('POLAR_API_URL');
  s.app.fetch = async (u, o = {}) => {
    const m = /^https:\/\/(sandbox-)?api\.polar\.sh(.*)$/.exec(String(u)); if (!m) return real(u, o);
    const w = p[m[1] ? 'sandbox' : 'live'], path = m[2], body = o.body ? JSON.parse(o.body) : null, send = (b, status = 200) => new Response(JSON.stringify(b), { status }); w.calls.push(`${o.method} ${path}`); if (w.wait) await w.wait;
    if (w.down) return send({}, 503);
    if (path === '/v1/products/') { const id = `${m[1] ? 's' : 'l'}_${body.metadata.plan}`; w.products[id] = body; return send({ id }, 201); }
    if (path.startsWith('/v1/products/')) { const x = w.products[path.slice(13)]; if (!x) return send({}, 404); Object.assign(x, body); return send(x); }
    if (path === '/v1/webhooks/endpoints') return send({ id: 'w', secret: 'whsec_dGVzdA==' }, 201);
    if (path === '/v1/checkouts/') { w.bought = body; return send({ url: 'https://polar.sh/pay' }, 201); }
    if (path.endsWith('/state')) { const all = w.subs.filter((x) => path.includes(x.who)); return all.length ? send({ active_subscriptions: all }) : send({}, 404); }
    const sub = w.subs.find((x) => path.endsWith(x.id)); if (sub && o.method === 'PATCH') sub.product_id = body.product_id; if (sub && o.method === 'DELETE') w.subs = w.subs.filter((x) => x !== sub); return sub ? send(sub) : send({}, 404);
  };
  return p;
}
const connect = (boss, sandbox) => boss.post('/admin/payments', { polarToken: 'polar_oat_long_enough', ...(sandbox ? { sandbox: 'yes' } : {}) });

// ---- A1. The same facts are paid for once
test('each kind of cache is counted at its own price', () => {
  const cfg = { model: 'claude-haiku-5-5', priceIn: 0.1, priceOut: 0.5 }, M = 1000;
  assert.equal(costOf({ input_tokens: 0, cache_creation_input_tokens: 80 * M, cache_creation: { ephemeral_5m_input_tokens: 80 * M, ephemeral_1h_input_tokens: 0 } }, cfg), 10000);
  assert.equal(costOf({ input_tokens: 0, cache_creation_input_tokens: 80 * M, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 80 * M } }, cfg), 16000);
  assert.equal(costOf({ input_tokens: 0, cache_creation_input_tokens: 80 * M, cache_creation: { ephemeral_5m_input_tokens: 40 * M, ephemeral_1h_input_tokens: 40 * M } }, cfg), 13000);
  assert.equal(costOf({ cache_read_input_tokens: 80 * M }, cfg), 800); assert.equal(costOf({ cache_creation_input_tokens: 80 * M }, cfg), 10000, 'without the details, it is the five-minute one');
});
test('the one-hour cache is used only when the shop’s own rhythm makes it cheaper', () => {
  const every = (m, n = 10) => Array(n).fill(m * MINUTE);
  assert.equal(hourIsCheaper(every(1)), false, 'very busy: five minutes never run out'); assert.equal(hourIsCheaper(every(6)), true); assert.equal(hourIsCheaper(every(50)), true); assert.equal(hourIsCheaper(every(61)), false, 'quiet: an hour runs out too, and costs more'); assert.equal(hourIsCheaper(every(20, 3)), false, 'too little to go by');
  // It costs 0.75 more for each pause over an hour, and saves 1.15 for each pause between five minutes and an hour.
  assert.equal(hourIsCheaper([...every(20, 2), ...every(200, 3)]), true); assert.equal(hourIsCheaper([...every(20, 2), ...every(200, 4)]), false);
  const r = rhythm(2), t0 = 1e12; let last; for (let i = 0; i < 6; i++) last = r.next(1, t0 + i * 20 * MINUTE); assert.equal(last, true); assert.equal(r.next(2, t0), false, 'each shop by itself'); r.next(3, t0); assert.equal(r.next(1, t0 + 7 * 20 * MINUTE), false, 'only so many shops are remembered');
  const q = rhythm(); for (let i = 0; i < 6; i++) q.next(1, t0 + i * 20 * MINUTE); assert.equal(q.next(1, t0 + 72 * HOUR), false, 'and nothing older than two days');
});
test('the chosen cache is what is asked for, in both calls, and one-off work asks for none', async (t) => {
  const w = await fakeWorld(); t.after(w.close); const ai = createAi({ provider: 'anthropic', model: 'claude-haiku-5-5', anthropicKey: 'k', timeoutMs: 1500, priceIn: 0.1, priceOut: 0.5 }, { anthropicOptions: { baseURL: `${w.url}/ai` } });
  let data; w.ai = () => ({ body: { id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(data) }], usage: { input_tokens: 10, output_tokens: 1, cache_creation_input_tokens: 500, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 500 } } } }); const last = () => w.of('ai').at(-1).body.system.at(-1).cache_control, input = { shop: { name: 'S' }, facts: [{ id: 1, topic: 'a', body: 'b' }], question: 'q', history: [], now: 'x', answer: 'b' };
  for (const [hour, want] of [[true, { type: 'ephemeral', ttl: '1h' }], [false, { type: 'ephemeral' }]]) { data = { result: { kind: 'unknown', fact_ids: [], answer: '', missing: '', language: 'en' } }; const r = await ai.answer({ ...input, hour }); assert.deepEqual(last(), want); assert.equal(r.tokens.write60, 500); data = { result: { supported: false, reason: 'no' } }; await ai.check({ ...input, hour }); assert.deepEqual(last(), want); }
  data = { post: 'x' }; await ai.post({ shop: input.shop, fact: input.facts[0], language: 'English' }); assert.equal(last(), undefined); await ai.write({ ...input, idea: 'x', language: 'English' }); assert.equal(last(), undefined); data = { facts: [] }; await ai.facts({ text: 'x' }); assert.equal(last(), undefined);
});

// ---- A2. Plans for sale
test('a new app sells only Starter, and a plan goes on sale only when its AI costs at most 40% of the price', async (t) => {
  const { s, boss } = await withBoss(t), o = await s.owner(), prices = async () => (await s.browser().get('/pricing')).html;
  assert.deepEqual(s.app.sale.list(), ['starter']); for (const p of ['/pricing', '/']) { const h = (await s.browser().get(p)).html; assert.match(h, /<h3>Starter/); assert.doesNotMatch(h, /<h3>(Growth|Pro)</); }
  assert.match((await boss.post('/admin/plans/pro', { on: 'yes' })).html, /Connect the AI and run the cost test/); s.app.ai = { ...s.app.ai, name: 'anthropic' }; assert.equal((await boss.post('/admin/plans/pro', { on: 'yes' })).status, 422); assert.match(s.app.sale.problem('pro'), /^Run the cost test/);
  costTest(s, 0.41); const no = await boss.post('/admin/plans/pro', { on: 'yes' }); assert.equal(no.status, 422); assert.match(no.html, /its AI takes 41% of its price/); assert.ok(s.app.setup.missing().some((m) => /Starter costs too much/.test(m)), 'also Starter');
  costTest(s, 0.4); assert.equal((await boss.post('/admin/plans/pro', { on: 'yes' })).status, 303); assert.match(await prices(), /<h3>Pro/); assert.equal((await boss.post('/admin/plans/trial', { on: 'yes' })).status, 404);
  await boss.post('/admin/plans/pro', { on: 'no' }); await boss.post('/admin/plans/starter', { on: 'no' }); assert.match(await prices(), /No plan can be bought right now/); assert.ok(s.app.setup.missing().includes('Put at least one plan on sale.'));
  s.config.ai.model = 'another'; assert.equal(s.app.sale.test(), null); assert.match((await boss.get('/admin/plans')).html, /another AI or other prices/); assert.equal((await o.get('/admin/plans')).status, 404); assert.equal((await o.post('/admin/plans/starter', { on: 'yes' })).status, 404); assert.equal((await o.post('/admin/plans/test')).status, 404);
});
test('a plan that is off can’t be bought or switched to, in Polar too, and whoever has it keeps it', async (t) => {
  const { s, boss } = await withBoss(t, { plans: ['starter', 'growth', 'pro'] }), p = twoPolars(s), o = await s.owner(), rich = await s.owner('rich@example.com', { shop: 'R', website: 'r.example' }); s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s);
  await connect(boss); assert.equal(Object.keys(p.live.products).length, 3); const sub = { id: 'sub1', who: rich.account().external_id, product_id: 'l_growth', status: 'active', current_period_end: '2027-01-21T09:00:00Z' }; p.live.subs.push(sub); await s.app.billing.refresh(sub.who); assert.equal(rich.account().plan, 'growth');
  await boss.post('/admin/plans/growth', { on: 'no' }); assert.equal(p.live.products.l_growth.is_archived, true, 'put away in Polar'); assert.equal((await o.post('/app/billing/buy/growth')).status, 404); assert.doesNotMatch((await o.get('/app/billing')).html, /<h3>Growth/);
  assert.match((await rich.get('/app/billing')).html, /<h3>Growth.*This is your plan/s); await s.app.billing.refreshAll(); assert.equal(rich.account().plan, 'growth'); assert.equal(rich.account().plan_status, 'active');
  // The one on Starter can't switch to it.
  p.live.subs.push({ id: 'sub2', who: o.account().external_id, product_id: 'l_starter', status: 'active' }); await s.app.billing.refresh(o.account().external_id); await o.post('/app/billing/change/growth'); assert.equal(p.live.subs[1].product_id, 'l_starter'); assert.equal((await o.get('/app/billing/change/growth')).status, 303);
  await boss.post('/admin/plans/growth', { on: 'yes' }); assert.equal(p.live.products.l_growth.is_archived, false); await o.post('/app/billing/change/growth'); assert.equal(p.live.subs[1].product_id, 'l_growth');
  // Polar is down: nothing is put on sale by half, and what was switched off is off here at once and later there.
  p.live.down = true; assert.equal((await boss.post('/admin/plans/pro', { on: 'no' })).status, 502); assert.equal(s.app.sale.on('pro'), false); assert.equal((await boss.post('/admin/plans/pro', { on: 'no' })).status, 502); p.live.down = false; await s.app.billing.refreshAll(); assert.equal(p.live.products.l_pro.is_archived, true);
});
test('with real money only the plans on sale are made, and one that is switched on later is made then', async (t) => {
  const { s, boss } = await withBoss(t), p = twoPolars(s); s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s); await connect(boss); assert.deepEqual(Object.keys(p.live.products), ['l_starter']); assert.equal(s.app.billing.ready(), true); p.live.down = true; assert.equal((await boss.post('/admin/plans/growth', { on: 'yes' })).status, 502); assert.equal(s.app.sale.on('growth'), false); p.live.down = false; await boss.post('/admin/plans/growth', { on: 'yes' }); assert.deepEqual(Object.keys(p.live.products), ['l_starter', 'l_growth']); assert.equal(s.app.billing.ready(), true);
});
test('the owner hears once a month that a customer costs over 40% of what they pay, and the shop goes on', async (t) => {
  const { s } = await withBoss(t), o = await s.owner(), id = o.account().id, cost = (x) => s.db.run('INSERT OR REPLACE INTO usage(account_id,month,cost_micro) VALUES(?,?,?)', id, monthKey(s.clock.t), x * 1e6), mails = async () => (await s.mails()).filter((m) => /costs you a lot of AI/.test(m.subject)).length;
  cost(9); s.app.sale.check(); assert.equal(await mails(), 0, 'a trial pays nothing, and has its own limits'); s.db.run("UPDATE accounts SET plan='starter', plan_status='active', polar_scope='live' WHERE id=?", id); cost(7.6); s.app.sale.check(); assert.equal(await mails(), 0); cost(7.7); s.app.sale.check(); s.clock.t += 8 * HOUR; cost(9); s.app.sale.check(); s.app.alerts.check(); assert.equal(await mails(), 1); assert.match((await s.mails()).at(-1).text, /owner@example\.com \(Starter\): \$7\.70 of the \$19/); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'answered');
  s.clock.t = Date.parse('2027-01-10T09:00:00Z'); cost(8); s.app.sale.check(); assert.equal(await mails(), 2, 'again in the next month'); s.db.run('UPDATE accounts SET cost_told=NULL, polar_scope=\'sandbox\' WHERE id=?', id); s.app.sale.check(); assert.equal(s.db.get('SELECT cost_told FROM accounts WHERE id=?', id).cost_told, null, 'practice money doesn’t count');
});
test('the cost test measures each size with the real calls, and works out a month', async (t) => {
  const { s, boss } = await withBoss(t), cfg = s.config.ai, seen = new Set(), size = (f) => f.reduce((n, x) => n + x.topic.length + x.body.length, 0), calls = [];
  const go = (kind) => async ({ shop, facts, few }) => { const T = size(facts) * 2, known = seen.has(shop.name); seen.add(shop.name); calls.push([kind, facts.length, !!few, T]); const tokens = few ? { plain: 1000 + T, write5: 0, write60: 0, read: 2000, out: 300 } : { plain: 1000, write5: known ? 0 : T, write60: 0, read: known ? T : 0, out: 300 }; return { data: { kind: 'answer', supported: true, match: true }, tokens, cost: Math.ceil((tokens.plain + tokens.write5 * 1.25 + tokens.read * 0.1) * cfg.priceIn + 300 * cfg.priceOut) }; };
  s.app.ai = { ...s.app.ai, name: 'anthropic', answer: go('a'), check: go('c'), look: go('l'), fits: async ({ facts }) => size(facts) * 2 < 70000 }; await boss.post('/admin/plans/test'); await s.app.costTest; const r = s.app.sale.test(); assert.equal(r.error, undefined); assert.equal(calls.length, Object.keys(SIZES).length * 12, 'three questions and one second try for each size, each with both looks'); assert.ok(r.sizes.starter.again > 0 && r.sizes.starter.again <= r.sizes.starter.later + 3);
  assert.ok(r.sizes.starter.chars > 19500 && r.sizes.starter.chars <= 20000); assert.equal(r.sizes.starter.facts, 300); assert.ok(r.sizes.pro.chars < 35000, 'the most that fits is measured'); assert.ok(r.sizes.pro.checkReads && r.sizes.pro.laterReads);
  const T = r.sizes.starter.tokens; const few = calls.filter((x) => x[2]), some = few.find((x) => x[0] === 'l'); assert.ok(few.length && few.every((x) => x[0] === 'l' && x[1] < 40), 'an answer is written and checked with all facts, and the third look gets the few that matter'); assert.ok(calls.filter((x) => x[1] <= 75).every((x) => !x[2] || x[1] < 40)); assert.ok(Math.abs(r.sizes.starter.later - 2 * ((1000 + T * 0.1) * 0.1 + 150) - ((1000 + some[3] + 200) * 0.1 + 150)) <= 60, `${r.sizes.starter.later}`); assert.ok(Math.abs(r.sizes.starter.first - r.sizes.starter.later - r.sizes.starter.again5) <= 4); assert.ok(s.db.get('SELECT cost_micro n FROM spend').n >= r.cost - 1, 'its own cost is counted'); const h = (await boss.get('/admin/plans')).html; assert.match(h, /At full use, its AI costs about/); assert.match(h, /The most on Pro/);
  // An AI that forgets everything pays the full price each time, and a broken test says so.
  const fresh = monthOf(PLANS.starter, { first: 100, later: 90, laterReads: false }); assert.deepEqual([fresh.full, fresh.worst], [100000, 100000]); s.app.ai.answer = async () => { throw Object.assign(new Error('no credit'), { cost: 5 }); }; await boss.post('/admin/plans/test'); await s.app.costTest; assert.match((await boss.get('/admin/plans')).html, /The test stopped: no credit/); assert.match(s.app.sale.problem('starter'), /Run the cost test/);
});
test('a month is worked out by hand: Starter, Growth and Pro', () => {
  const size = { first: 0, later: 1000, laterReads: true, again5: 5000, again60: 8000 }, m = (k) => monthOf(PLANS[k], size);
  // Starter: 1,000 answers, one every 21.6 minutes. The one-hour cache is filled once each morning.
  assert.deepEqual(m('starter'), { full: 1000 * 1000 + 30 * 8000, worst: 1000 * 1000 + 720 * 5000, hour: true });
  // Growth: 3 shops, so each has one every 16.2 minutes, and 90 mornings.
  assert.deepEqual(m('growth'), { full: 4000 * 1000 + 90 * 8000, worst: 4000 * 1000 + 2160 * 5000, hour: true });
  assert.deepEqual(m('pro'), { full: 15000 * 1000 + 300 * 8000, worst: 15000 * 1000 + 7200 * 5000, hour: true });
});

// ---- A3. Testers
test('a private link lets one person in while the app is closed, once, for 7 days, and can be cancelled', async (t) => {
  const { s, boss, close } = await withBoss(t); close(); const make = async () => /invite=([\w-]+)</.exec((await boss.post('/admin/testers')).html)?.[1], up = (token, email, more = {}) => s.browser().raw('/signup', { email, password: PW, agree: 'yes', invite: token, ...more }), one = (e) => s.db.get('SELECT * FROM accounts WHERE email=?', e);
  assert.equal((await up('', 'x@example.com')).status, 403); assert.equal((await up('a'.repeat(43), 'x@example.com')).status, 403); const token = await make(); assert.ok(!JSON.stringify(s.db.all('SELECT * FROM invites')).includes(token)); assert.match((await s.browser().get(`/signup?invite=${token}`)).html, /invited to try/); assert.match((await s.browser().get('/signup')).html, /not open right now/);
  assert.equal((await up(token, 'bad')).status, 422); assert.equal((await up(token, 't1@example.com', { agree: '' })).status, 422, 'no other check is skipped'); assert.equal((await up(token, 't1@example.com')).status, 200); assert.equal(one('t1@example.com').tester, 1); assert.equal(one('t1@example.com').verified_at, null, 'the email is still confirmed'); assert.equal((await up(token, 't2@example.com')).status, 403); assert.match((await s.browser().get(`/signup?invite=${token}`)).html, /already used/); assert.equal(one('t2@example.com'), undefined);
  // An address that has an account doesn't use up the link.
  const t2 = await make(); await up(t2, 'boss@example.com'); assert.equal(boss.account().tester, 0); assert.equal(s.app.testers.links().length, 1); s.clock.t += 7 * DAY; assert.equal((await up(t2, 't2@example.com')).status, 403, 'ended'); const t3 = await make(); await boss.post('/admin/testers/cancel', { id: String(s.app.testers.links()[0].id) }); assert.equal((await up(t3, 't2@example.com')).status, 403);
  // Five at most, links included, also when two people press at the same time.
  const all = []; for (let i = 0; i < 4; i++) all.push(await make()); assert.equal(await make(), undefined); assert.match((await boss.get('/admin/testers')).html, /counting links that wait/); const two = await Promise.all([up(all[0], 'a1@example.com'), up(all[0], 'a2@example.com')]); assert.deepEqual(two.map((r) => r.status).sort(), [200, 403]); for (let i = 1; i < 4; i++) await up(all[i], `b${i}@example.com`); assert.equal(s.app.testers.count(), 5); assert.equal(await make(), undefined);
  const o = await s.browser(); assert.notEqual((await o.get('/admin/testers')).status, 200); assert.equal((await boss.raw('/admin/testers', {})).status, 403);
});
test('test accounts never open the app, and the gate asks about them first', async (t) => {
  const { s, boss, close } = await withBoss(t); close(); s.config.fromEnv.add('SIGNUPS_OPEN'); s.config.signupsOpen = true; const mk = async (e) => { const l = s.app.testers.create().split('invite=')[1]; await s.browser().raw('/signup', { email: e, password: PW, agree: 'yes', invite: l }); s.db.run('UPDATE accounts SET verified_at=? WHERE email=?', s.clock.t, e); return s.db.get('SELECT * FROM accounts WHERE email=?', e).id; };
  s.db.run('UPDATE accounts SET free=1'); const a = await mk('a@example.com'), b = await mk('b@example.com'); assert.equal(s.app.setup.canSignUp(), false, 'a confirmed test account is no customer'); assert.ok(s.app.setup.missing().includes('Decide about your 2 test accounts: delete them, or keep them as normal trials.'));
  await boss.post('/admin/testers/keep', { id: String(a) }); await boss.post('/admin/testers/delete', { id: String(b) }); assert.equal(s.db.get('SELECT tester FROM accounts WHERE id=?', a).tester, 2); assert.equal(s.db.get('SELECT 1 FROM accounts WHERE id=?', b), undefined); assert.ok(!s.app.setup.missing().some((m) => /test account/.test(m))); assert.equal(s.app.setup.canSignUp(), false, 'and neither is one that was kept');
  await boss.post('/admin/testers/delete', { id: String(boss.account().id) }); assert.ok(boss.account(), 'only test accounts can be deleted there'); const l = s.app.testers.create().split('invite=')[1]; s.app.testers.cancelAll(); assert.equal(s.app.testers.find(l), null);
});
test('testers buy with practice money, and it never counts once the real Polar is connected', async (t) => {
  const { s, boss, close } = await withBoss(t), p = twoPolars(s), o = await s.owner('tester@example.com'), who = o.account().external_id; s.db.run('UPDATE accounts SET tester=1 WHERE id=?', o.account().id); const openNow = await connect(boss, true); assert.equal(openNow.status, 422); assert.match(openNow.html, /Close new sign-ups first/, 'never while strangers can sign up'); s.config.signupsOpen = false; await connect(boss, true); assert.equal(Object.keys(p.sandbox.products).length, 3, 'all plans can be tried'); close(); s.config.production = false;
  assert.match((await o.get('/app/billing')).html, /practice mode.*<h3>Pro/s); assert.equal((await o.post('/app/billing/buy/growth')).headers.get('location'), 'https://polar.sh/pay'); p.sandbox.subs.push({ id: 'x1', who, product_id: 's_growth', status: 'active', current_period_end: '2027-01-21T09:00:00Z' }); await s.app.billing.refresh(who); assert.equal(o.account().plan, 'growth'); assert.equal(o.account().polar_scope, 'sandbox'); await o.post('/app/billing/change/pro'); assert.equal(o.account().plan, 'pro'); assert.match((await boss.get('/admin')).html, /<b>\$0<\/b>a month from plans/);
  // The real one is connected while an answer of the practice one is still on its way.
  let free; p.sandbox.wait = new Promise((r) => { free = r; }); const late = s.app.billing.refresh(who); await connect(boss); assert.equal(o.account().plan_status, 'none'); assert.equal(o.account().plan, 'trial'); free(); p.sandbox.wait = null; await late; assert.equal(o.account().plan_status, 'none', 'a late answer changes nothing');
  await s.app.billing.refresh(who); await s.app.billing.refreshAll(); await o.get('/app/billing?paid=1'); assert.equal(o.account().plan_status, 'none'); assert.equal((await o.post('/app/billing/buy/starter')).status, 403, 'a test account can’t buy for real'); assert.equal((await o.post('/app/billing/buy/pro')).status, 404);
  // Kept as a normal trial, it can.
  s.app.testers.keep(o.account().id); assert.equal((await o.post('/app/billing/buy/starter')).status, 303); p.live.subs.push({ id: 'r1', who, product_id: 'l_starter', status: 'active' }); await s.app.billing.refresh(who); assert.equal(o.account().polar_scope, 'live'); const no = await connect(boss, true); assert.equal(no.status, 422); assert.match(no.html, /pay with real money/); s.config.polar.apiUrl = 'https://sandbox-api.polar.sh'; await s.app.billing.refresh(who); assert.equal(o.account().plan_status, 'active', 'practice mode never touches a real plan');
});
test('practice plans also end when the connection is changed in the server’s settings', async (t) => {
  const s = await startApp({ env: { POLAR_ACCESS_TOKEN: 'x' } }); const o = await s.owner(); s.db.run("UPDATE accounts SET plan='pro', plan_status='active', polar_scope='sandbox' WHERE email='owner@example.com'"); s.app.billing.align(); assert.equal(o.account().plan_status, 'none'); await s.stop();
});

// ---- A4. Terms, privacy and prices
test('the pages say the limit for one day, and name outside copies only when they are on', async (t) => {
  const { s } = await withBoss(t), h = async (p) => (await s.browser().get(p)).html; assert.match(await h('/terms'), /30 AI answers in the trial, and a fifth of the month's answers on a paid plan \(200 on Starter\)\. It counts for your whole account/); assert.match(await h('/pricing'), /for your whole account, also when you have several shops/); assert.doesNotMatch(await h('/pricing'), /one shop can use/);
  assert.doesNotMatch(await h('/privacy'), /outside storage/); s.app.setup.save({ outside: { folder: 'x' } }); assert.match(await h('/privacy'), /An outside storage company<\/b> may keep copies.*locked/); s.app.setup.save({ outside: null }); assert.doesNotMatch(await h('/privacy'), /outside storage/);
});

// ---- What the strict check of Part A found
const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
const until = async (f) => { for (let i = 0; i < 300 && !f(); i++) await pause(10); assert.ok(f()); };
const limits = (t, x) => { const was = { ...AT_ONCE }; t.after(() => Object.assign(AT_ONCE, was)); Object.assign(AT_ONCE, x); };
// An AI that answers only when the test says so.
const slowAi = (s, cost = 0) => { const open = []; s.app.ai.answer = (i) => new Promise((r) => { open.push(Object.assign(() => r({ data: { kind: 'greeting', fact_ids: [], answer: '', missing: '', language: 'en' }, cost }), { shop: i.shop.name })); }); return open; };
const hello = (s, o) => s.widget(o.shop(), 'ask', { question: 'Hello there' });

test('an account that is deleted while its questions wait takes no place along', async (t) => {
  limits(t, { all: 2, shop: 2, wait: 5000 }); const { s } = await withBoss(t, { plans: ['starter'] }), a = await s.owner(), b = await s.owner('b@example.com', { shop: 'B' }), open = slowAi(s);
  const asked = [1, 2, 3, 4].map(() => hello(s, a)); await until(() => open.length === 2); await pause(100); await removeAccount(s.app, a.account()); for (const f of [...open]) f(); await Promise.all(asked); assert.equal(open.length, 2, 'nobody asks the AI for an account that is gone');
  const more = [hello(s, b), hello(s, b)]; await until(() => open.length === 4); open[2](); open[3](); for (const x of await Promise.all(more)) assert.equal(x.data.status, 'greeting');
});
test('a free place goes to the shop with the fewest, and the app passes everyone on when it stops', async (t) => {
  limits(t, { all: 2, shop: 2, wait: 20000 }); const s = await startApp(), a = await s.owner(), b = await s.owner('b@example.com', { shop: 'B' }), open = slowAi(s), asked = [1, 2, 3, 4].map(() => hello(s, a));
  await until(() => open.length === 2); await pause(100); asked.push(hello(s, b)); await pause(100); open[0](); await until(() => open.length === 3); assert.equal(open[2].shop, 'B', 'B came last, but had none');
  const file = s.config.dataDir, stop = s.app.close(); await until(() => s.db.get("SELECT count(*) n FROM questions WHERE reason='busy'").n >= 1); assert.equal(open.length, 3); for (const f of open) f(); await stop; const r = (await Promise.all(asked)).map((x) => x.data?.status); assert.equal(r.filter((x) => x === 'passed').length, 2, r.join()); assert.ok(file); await s.stop();
});
test('what runs right now counts for the day’s money, so many at once can’t pass the limit by far', async (t) => {
  const { s } = await withBoss(t, { plans: ['starter'] }), o = await s.owner(); s.db.run("UPDATE accounts SET plan='pro', plan_status='active' WHERE id=?", o.account().id); s.config.ai.dailyBudgetUsd = 0.1; const open = slowAi(s, 15000);
  const first = hello(s, o); await until(() => open.length === 1); open[0](); await first; const n = 12, all = Array.from({ length: n }, () => hello(s, o)); await pause(300); const now = open.length - 1; assert.ok(now >= 3 && now <= 6, `${now} started`); for (const f of open) f(); await Promise.all(all); assert.ok(s.db.get('SELECT cost_micro n FROM spend').n <= 115000); assert.ok(s.app.places.held.all === 0 && s.app.places.held.free === 0);
});
test('a question that makes the AI reply wrongly counts, and is no fault of the AI', async (t) => {
  const { s } = await withBoss(t, { plans: ['starter'] }), o = await s.owner(), used = () => s.db.get('SELECT answers n FROM days WHERE account_id=?', o.account().id)?.n || 0, bad = (result, stop = 'end_turn') => new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: stop, content: [{ type: 'text', text: JSON.stringify({ result }) }], usage: { input_tokens: 100, output_tokens: 20 } }), { headers: { 'content-type': 'application/json' } }); let reply;
  s.app.ai = createAi({ ...s.config.ai, provider: 'anthropic', anthropicKey: 'k' }, { fetch: async () => reply() });
  for (const f of [() => bad({ reason: 'x', supported: true }), () => bad({}, 'refusal')]) for (let i = 0; i < 6; i++) { reply = f; const r = await hello(s, o); assert.equal(r.data.status, 'passed'); s.clock.t += MINUTE; }
  assert.equal(used(), 12); s.app.alerts.check(); assert.deepEqual(s.app.alerts.open().map((a) => a.kind), []); assert.equal(s.db.get('SELECT reason FROM questions ORDER BY id DESC').reason, 'checked');
  reply = () => bad({ kind: 'answer' }); await hello(s, o); assert.equal(used(), 12, 'a broken reply is the AI’s own fault, so it is given back');
});
test('a service that does not say what it used is counted high, never as free', async () => {
  const cfg = { provider: 'openai-compatible', compatibleUrl: 'https://ai.example', compatibleKey: 'k', model: 'm', priceIn: 1, priceOut: 1, timeoutMs: 1000 }, ai = createAi(cfg, { fetch: async () => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: '{"post":"Hi"}' } }] })) });
  const r = await ai.post({ shop: { name: 'A' }, fact: { id: 1, topic: 'a', body: 'b'.repeat(5000) }, language: 'English' }); assert.ok(r.cost > 5000);
});
test('a wrong Polar token that is being tried changes nobody’s plan', async (t) => {
  const { s, boss } = await withBoss(t, { plans: ['starter'] }), p = twoPolars(s), o = await s.owner(), who = o.account().external_id; await connect(boss); p.live.subs.push({ id: 'r1', who, product_id: 'l_starter', status: 'active' }); await s.app.billing.refresh(who); assert.equal(o.account().plan_status, 'active');
  // The other account knows neither the plans nor the customer, and is slow.
  const real = s.app.fetch; let free; const wait = new Promise((r) => { free = r; }); s.app.fetch = async (u, x) => { if (!String(x?.headers?.authorization).includes('other')) return real(u, x); await wait; return new Response('{}', { status: 404 }); };
  const asking = boss.post('/admin/payments', { polarToken: 'polar_oat_other_account' }); await until(() => s.config.polar.token.includes('other')); const look = s.app.billing.refresh(who); await pause(50); free(); assert.equal((await asking).status, 422); await look; assert.equal(o.account().plan_status, 'active'); assert.match(s.config.polar.token, /long_enough/);
  // The other way round: the answer of the old one comes while the new one is tried.
  let go; p.live.wait = new Promise((r) => { go = r; }); const old = s.app.billing.refresh(who); p.live.wait = null; s.app.fetch = async (u, x) => (String(x?.headers?.authorization).includes('other') ? new Response('{}', { status: 404 }) : real(u, x)); const again = boss.post('/admin/payments', { polarToken: 'polar_oat_other_account' }); go(); await again; await old; assert.equal(o.account().plan_status, 'active');
});
test('while one plan is put on sale the others can be bought, and the last press counts', async (t) => {
  const { s, boss } = await withBoss(t, { plans: ['starter'] }), p = twoPolars(s), o = await s.owner(); s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s); await connect(boss); const real = s.app.fetch; let free, wait = new Promise((r) => { free = r; }); s.app.fetch = async (u, x) => { if (/\/v1\/products\/?/.test(String(u)) && x.method !== 'GET') await wait; return real(u, x); };
  const on = boss.post('/admin/plans/growth', { on: 'yes' }); await pause(100); assert.equal(s.app.sale.on('growth'), false, 'not shown before it exists'); assert.equal((await o.post('/app/billing/buy/starter')).status, 303); const off = boss.post('/admin/plans/growth', { on: 'no' }); await pause(50); free(); await on; await off; assert.equal(s.app.sale.on('growth'), false); assert.equal(p.live.products.l_growth.is_archived, true);
  await Promise.all([boss.post('/admin/plans/growth', { on: 'no' }), boss.post('/admin/plans/growth', { on: 'yes' })]); assert.equal(!!p.live.products.l_growth.is_archived, !s.app.sale.on('growth'), 'both sides agree');
});
test('after a move to another Polar account, a plan that is off is put away there too', async (t) => {
  const { s, boss } = await withBoss(t, { plans: ['starter', 'growth'] }), p = twoPolars(s); s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s); await connect(boss); await boss.post('/admin/plans/growth', { on: 'no' }); assert.equal(p.live.products.l_growth.is_archived, true);
  p.live.products = {}; await connect(boss); assert.deepEqual(Object.keys(p.live.products).sort(), ['l_growth', 'l_starter']); assert.equal(p.live.products.l_growth.is_archived, true); assert.ok(!p.live.products.l_starter.is_archived);
});
test('the cost alert names the new customer first', async (t) => {
  const { s } = await withBoss(t), add = (i) => { const id = s.db.run("INSERT INTO accounts(email,pass_hash,verified_at,plan,plan_status,trial_ends_at,external_id,created_at,polar_scope) VALUES(?,'x',1,'starter','active',0,?,?,'live')", `c${i}@example.com`, `c${i}`, s.clock.t).lastInsertRowid; s.db.run('INSERT INTO usage(account_id,month,cost_micro) VALUES(?,?,9000000)', id, monthKey(s.clock.t)); };
  for (let i = 1; i <= 5; i++) add(i); s.app.sale.check(); add(6); s.app.sale.check(); assert.match(s.db.get("SELECT detail FROM alerts WHERE kind='costly'").detail, /^c6@example\.com/);
});
