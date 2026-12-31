// The owner's first hour: a new, empty app that is set up from its own page, with no server settings.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { costTest, secondTest, startApp, stamp } from './helpers.js';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const PW = 'correct horse battery';
const fresh = async (t, { code = 'my-own-code', risk = false } = {}) => {
  const s = await startApp({ env: { ADMIN_EMAILS: '', AI_PROVIDER: '', EMAIL_PROVIDER: '', RESEND_API_KEY: '', EMAIL_FROM: '', APP_SECRET: '', SETUP_CODE: code }, before: (c) => { c.setupWanted = true; c.ai.provider = 'none'; c.email.provider = 'none'; c.signupsOpen = false; c.secret = ''; c.storageAtRisk = risk; } });
  t.after(s.stop); return s;
};
const claimed = async (t, o) => { const s = await fresh(t, o), b = s.browser(); await b.raw('/setup', { code: 'my-own-code', email: 'me@example.com', password: PW }); return { s, b, h: async () => (await b.get('/admin')).html }; };
// A small Claude and a small "other AI", which answer the two trial questions well.
const goodAi = (body) => { const q = JSON.stringify(body); const data = q.includes('bicycles') ? { kind: 'unknown', about: 'other', yes: '', fact_ids: [], answer: '', missing: '', language: 'en' } : { kind: 'answer', about: 'price', yes: '', fact_ids: ['fact_1'], answer: '', missing: '', language: 'en' }; return JSON.stringify(data); };
const world = (s, answers) => { const real = s.app.fetch; s.app.fetch = async (u, o) => { for (const [part, f] of Object.entries(answers)) if (String(u).includes(part)) { const r = f(o?.body ? JSON.parse(o.body) : null, o, String(u)); return new Response(typeof r.body === 'string' ? r.body : JSON.stringify(r.body), { status: r.status || 200, headers: { 'content-type': 'application/json', ...r.headers } }); } return real(u, o); }; };

test('a new app leads to its setup page, and only the code opens it', async (t) => {
  const s = await fresh(t), b = s.browser();
  for (const p of ['/', '/login', '/signup', '/app', '/pricing']) assert.equal((await b.get(p)).headers.get('location'), '/setup', p);
  assert.equal((await fetch(s.base + '/healthz')).status, 200); assert.match((await b.get('/setup')).html, /The SETUP_CODE you typed/);
  for (const f of [{ code: 'wrong' }, { code: '' }, { password: 'short' }, { email: 'x' }]) assert.equal((await b.raw('/setup', { code: 'my-own-code', email: 'me@example.com', password: PW, ...f })).status, 422, JSON.stringify(f));
  assert.equal(s.db.get('SELECT count(*) n FROM accounts WHERE is_system=0').n, 0);
  const r = await b.raw('/setup', { code: ' my-own-code ', email: 'Me@example.com', password: PW }); assert.equal(r.headers.get('location'), '/admin?ok=setup'); assert.match((await b.get('/admin?ok=setup')).html, /only you can see this page/);
  const c = s.browser(); assert.equal((await c.get('/')).status, 200); assert.equal((await c.get('/setup')).headers.get('location'), '/'); assert.equal((await c.raw('/setup', { code: 'my-own-code', email: 'thief@example.com', password: PW })).headers.get('location'), '/'); assert.equal(s.db.get('SELECT count(*) n FROM accounts WHERE is_system=0').n, 1);
  assert.match((await c.get('/signup')).html, /not open right now/); assert.match((await b.get('/app/billing')).html, /Free plan/); assert.equal((await c.raw('/login', { email: 'me@example.com', password: PW })).headers.get('location'), '/app');
});
test('guessing the setup code is slowed down', async (t) => {
  const s = await fresh(t), b = s.browser(), codes = []; for (let i = 0; i < 12; i++) codes.push((await b.raw('/setup', { code: `guess ${i}`, email: 'me@example.com', password: PW })).status); assert.deepEqual(codes.slice(9), [422, 429, 429]);
});
test('with no code of its own, the app makes one and writes it to the log', async (t) => {
  const s = await fresh(t, { code: 'abc' }), b = s.browser(); assert.match((await b.get('/setup')).html, /fewer than 8 characters/); assert.equal((await b.raw('/setup', { code: 'abc', email: 'me@example.com', password: PW })).status, 422); const { code } = s.logs.find((l) => l.what === 'setup_code'); assert.equal((await b.raw('/setup', { code, email: 'me@example.com', password: PW })).status, 303);
});
test('without a safe place for the data, setup waits', async (t) => {
  const s = await fresh(t, { risk: true }), b = s.browser(); assert.match((await b.get('/setup')).html, /Attach volume/); await b.raw('/setup', { code: 'my-own-code', email: 'me@example.com', password: PW }); assert.equal(s.db.get('SELECT count(*) n FROM accounts WHERE is_system=0').n, 0);
});
test('every step of the setup works, is kept, and survives a restart', async (t) => {
  const { s, b, h } = await claimed(t); const sent = []; let polarOk = true, addressOk = false, seenHost = 'inside.example';
  world(s, {
    'api.anthropic.com': (body, o) => { const k = new Headers(o.headers), key = k.get('x-api-key') || k.get('authorization') || ''; return key.includes('sk-ant-good') ? { body: { id: 'm', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', content: [{ type: 'text', text: `{"result":${goodAi(body)}}` }], usage: { input_tokens: 1, output_tokens: 1 } } } : { status: 401, body: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } } }; },
    '/emails': (body, o) => { if (o.headers.authorization !== 'Bearer re_goodkey') return { status: 401, body: { message: 'API key is invalid' } }; if (!body.from.includes('@me.example')) return { status: 403, body: { message: 'The domain is not verified' } }; sent.push(body); return { body: { id: '1' } }; },
    'api.polar.sh/v1/products': (body) => (polarOk ? { status: 201, body: { id: `p_${body.metadata.plan}` } } : { status: 401, body: {} }), 'api.polar.sh/v1/webhooks': () => ({ status: 201, body: { secret: 'whsec_dGVzdA==' } }),
    'me.example/healthz': () => ({ body: 'ok', headers: addressOk ? { 'x-app-mark': s.app.mark, 'x-app-host': seenHost } : {} }),
  });
  const post = async (p, f) => { const r = await b.post(p, f); return r.status === 303 ? (await b.get(r.headers.get('location'))).html : r.html; };
  assert.match(await h(), /Set up your app/); assert.equal((await b.post('/admin/open', { open: 'yes' })).status, 422);
  assert.match(await post('/admin/details', { appName: 'Ask<b>', companyName: 'Me', legalCountry: 'Ethiopia', supportEmail: 'a@me.example' }), /only letters/); await post('/admin/details', { appName: 'Askly', companyName: 'Me Ltd', legalCountry: 'Ethiopia', supportEmail: 'help@me.example' }); assert.match((await s.browser().get('/')).html, /Askly/); assert.match((await s.browser().get('/terms')).html, /Me Ltd<?.* in Ethiopia/);
  assert.match(await post('/admin/ai', { kind: 'anthropic', key: 'sk-ant-bad', budget: '3' }), /does not accept this key.*Nothing was saved/); assert.equal(s.app.ai.name, 'none'); assert.match(await post('/admin/ai', { kind: 'anthropic', key: 'sk-ant-good', budget: '3' }), /The AI is connected/); assert.equal(s.app.ai.name, 'anthropic'); assert.equal(s.config.ai.dailyBudgetUsd, 3);
  assert.match(await post('/admin/email', { resendKey: 're_badkey1', emailFrom: 'hi@me.example' }), /does not accept this key/); assert.match(await post('/admin/email', { resendKey: 're_goodkey', emailFrom: 'hi@other.example' }), /has not confirmed your web address/); assert.equal(s.config.email.provider, 'none');
  assert.match(await post('/admin/email', { resendKey: 're_goodkey', emailFrom: 'hi@me.example' }), /Email is connected/); assert.equal(sent[0].to[0], 'me@example.com'); assert.equal(sent[0].from, 'Askly <hi@me.example>');
  s.config.fromEnv.delete('BASE_URL'); assert.match(await post('/admin/address', { address: 'me.example' }), /does not lead to this app yet/); assert.ok(s.config.baseUrl.startsWith('http://127'));
  s.config.fromEnv.delete('POLAR_API_URL'); polarOk = false; assert.match(await post('/admin/payments', { polarToken: 'polar_oat_x_1' }), /does not accept this token/); assert.equal(s.config.polar.token, ''); polarOk = true; assert.match(await post('/admin/payments', { polarToken: 'polar_oat_x_1' }), /Plans can be bought/);
  assert.equal((await b.post('/admin/legal', { refunds: 'Money back in 14 days', hosting: 'Railway' })).status, 422); await post('/admin/legal', { refunds: 'Money back in 14 days', hosting: 'Railway, in the Netherlands', read: 'yes' }); const terms = (await s.browser().get('/terms')).html; assert.match(terms, /Money back in 14 days/); assert.ok(!/Draft|\[/.test(terms.replace(/<!--.*?-->/g, ''))); assert.ok(!/\[/.test((await s.browser().get('/privacy')).html.split('<main')[1]));
  // Two things are still missing: an own address, and a clean accuracy test. The app says so, and stays closed.
  const shut = await b.post('/admin/open', { open: 'yes' }); assert.equal(shut.status, 422); assert.match(shut.html, /Use a web address of your own\. Run the cost test with the AI you use now, to see what Starter costs you\./); assert.match(shut.html, /Run the accuracy test/); assert.equal(s.config.signupsOpen, false);
  const own = s.config.baseUrl; s.config.baseUrl = 'https://me.example'; s.db.run("INSERT INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: true, right: 5, unsafe: 0, total: 5, down: 0, cost: 0, problems: [], model: `anthropic/${s.config.ai.model}`, can: 40, answered: 39, rounds: [1, 2, 3].map(() => ({ right: 40, total: 40, unsafe: 0, down: 0 })) })); costTest(s); assert.deepEqual(s.app.setup.missing(), ['Run the test of the second check with the AI you use now.', 'Choose the file with fresh questions, and run that test.']); secondTest(s); assert.deepEqual(s.app.setup.missing(), []);
  s.app.setup.save({ signupsOpen: true }); s.config.baseUrl = own; assert.match((await s.browser().get('/signup')).html, /Create my account/); await s.browser().post('/signup', { email: 'cust@example.com', password: PW, agree: 'yes' }); await s.app.mailer.flush(); assert.equal(sent.at(-1).to[0], 'cust@example.com');
  const page = await h(); for (const x of ['sk-ant-good', 're_goodkey', 'polar_oat_x_1']) { assert.ok(!page.includes(x), 'keys are never shown again'); assert.ok(!JSON.stringify(s.db.all('SELECT * FROM settings')).includes(x), 'and never stored in plain text'); }
  // The same data folder, started again with no settings at all.
  const again = loadConfig({ DATA_DIR: s.dir }); again.secret = ''; const app2 = createApp(again, { db: s.db, log: () => {} }); assert.equal(app2.ai.name, 'anthropic'); assert.equal(again.appName, 'Askly'); assert.equal(again.signupsOpen, true); assert.deepEqual(again.adminEmails, ['me@example.com']); assert.equal(again.email.from, 'Askly <hi@me.example>'); assert.equal(fs.statSync(path.join(s.dir, 'secret.key')).mode & 0o777, 0o600);
  addressOk = true; assert.match((await b.post('/admin/address', { address: 'me.example' })).html, /changes the address on the way/); seenHost = 'me.example'; assert.match((await b.post('/admin/address', { address: 'https://me.example/' })).html, /href="https:\/\/me\.example\/login"/); assert.equal(s.config.baseUrl, 'https://me.example');
});
test('another AI service can be connected', async (t) => {
  const { s, b } = await claimed(t); world(s, { 'ai.example/v1/chat/completions': (body) => ({ body: { choices: [{ finish_reason: 'stop', message: { content: goodAi(body) } }], usage: { prompt_tokens: 1, completion_tokens: 1 } } }) });
  assert.equal((await b.post('/admin/ai', { kind: 'openai-compatible', url: 'http://ai.example/v1', key2: 'k', model: 'm', priceIn: '0.2', priceOut: '0.8' })).status, 422); assert.match((await b.post('/admin/ai', { kind: 'openai-compatible', url: 'https://ai.example/v1/', key2: 'k', model: 'm', priceIn: '0.2', priceOut: '0' })).html, /The AI is connected/); assert.equal(s.app.ai.name, 'openai-compatible'); assert.equal(s.config.ai.priceIn, 0.2); assert.equal(s.config.ai.priceOut, 0);
});
test('the owner can give a shop a free plan, and end it', async (t) => {
  const s = await startApp(); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner(), id = o.account().id; s.clock.t += 20 * 86400000; assert.match((await o.get(o.at(''))).html, /free trial has ended/);
  await boss.post(`/admin/free/${id}`, { give: 'yes' }); await boss.post(`/admin/free/${id}`, { give: 'yes' }); assert.ok(!/has ended/.test((await o.get(o.at(''))).html)); assert.equal((await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data.status, 'answered'); await boss.post(`/admin/free/${id}`); assert.match((await o.get(o.at(''))).html, /has ended/);
});
test('on Railway, each visitor is counted by the address that Railway writes', async (t) => {
  const s = await startApp({ env: { CLIENT_IP_HEADER: 'X-Real-IP' } }); t.after(s.stop); const shop = (await s.owner()).shop(), ask = (ip) => fetch(`${s.base}/w/v1/${shop.key}/ask`, { method: 'POST', headers: { origin: 'https://weyra.example', 'content-type': 'application/json', 'x-real-ip': ip }, body: '{"question":"How much is delivery?"}' }).then((r) => r.status);
  for (let i = 0; i < 12; i++) assert.equal(await ask('1.1.1.1'), 200); assert.equal(await ask('1.1.1.1'), 429); assert.equal(await ask('2.2.2.2'), 200);
});
