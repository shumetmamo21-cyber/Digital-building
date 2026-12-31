// Starts the whole app on a free port with a made-up clock and made-up outside services.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { fingerprint, questionsCode } from '../src/fingerprint.js';
import { PLANS } from '../src/plans.js';

export const START = Date.parse('2026-12-21T09:00:00Z'); // a Monday

// Stands in for Telegram, Polar and Resend. Each test can decide what they answer.
export async function fakeWorld() {
  const w = { calls: [], telegram: null, polar: null, email: null };
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const raw = Buffer.concat(chunks), call = { method: req.method, path: req.url, headers: req.headers, raw, body: null };
      try { call.body = JSON.parse(raw.toString()); } catch { /* a file upload */ }
      w.calls.push(call);
      const kind = req.url.startsWith('/tg/') ? 'telegram' : req.url.startsWith('/polar/') ? 'polar' : req.url.startsWith('/mail/') ? 'email' : 'ai';
      call.kind = kind;
      call.path = req.url.replace(/^\/(tg|polar|mail|ai)/, '');
      const out = (await w[kind]?.(call)) ?? { status: 200, body: kind === 'email' ? { id: 'm1' } : {} };
      if (out.hang) return;
      if (out.cut) return req.socket.destroy();
      res.writeHead(out.status || 200, { 'content-type': 'application/json' });
      res.end(typeof out.body === 'string' ? out.body : JSON.stringify(out.body));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  w.url = `http://127.0.0.1:${server.address().port}`;
  w.of = (kind) => w.calls.filter((c) => c.kind === kind);
  w.close = () => new Promise((r) => { server.closeAllConnections(); server.close(r); });
  return w;
}

// plans: which plans are on sale. Most tests try all three. 'new' leaves it as a new app has it.
export async function startApp({ env = {}, ai, world, before: self0, plans = ['starter', 'growth', 'pro'] } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-app-'));
  const w = world || (await fakeWorld());
  const clock = { t: START };
  const logs = [];
  const port = await new Promise((r) => { const s = http.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const config = loadConfig({
    PORT: String(port), BASE_URL: `http://127.0.0.1:${port}`, DATA_DIR: dir, APP_SECRET: 'test-secret-test-secret-test-secret', AI_PROVIDER: 'standin', EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_test', EMAIL_FROM: 'App <app@example.com>',
    RESEND_API_URL: `${w.url}/mail`, TELEGRAM_API_URL: `${w.url}/tg`, POLAR_API_URL: `${w.url}/polar`, ADMIN_EMAILS: 'boss@example.com', ...env,
  });
  self0?.(config);
  // A fake AI that says nothing about the third look says yes to it. The tests of that look have their own.
  if (ai && ai.check && !ai.look) ai.look = yesLook;
  const app = createApp(config, { now: () => clock.t, ai, log: (what, data) => logs.push({ what, ...data }) });
  if (plans !== 'new') for (const k of ['starter', 'growth', 'pro']) app.sale.set(k, plans.includes(k));
  // On a busy computer, a connection of another test can hold the free port for a moment. Then it is tried again, instead of failing the test.
  for (let i = 0; ; i++) {
    const e = await new Promise((r) => { const bad = (x) => r(x); app.server.once('error', bad); app.server.listen(port, '127.0.0.1', () => { app.server.off('error', bad); r(null); }); });
    if (!e) break;
    if (e.code !== 'EADDRINUSE' || i >= 40) throw e;
    await new Promise((r) => { setTimeout(r, 100); });
  }
  const base = config.baseUrl;
  const self = {
    app, db: app.db, config, base, clock, logs, world: w, dir,
    browser: () => browser(base),
    mails: async () => { await app.mailer.flush(); return w.of('email').map((c) => c.body); },
    // A confirmed account with one shop, signed in.
    async owner(email = 'owner@example.com', { shop = 'Weyra Home', website = 'weyra.example', zone = 'Africa/Addis_Ababa', facts = FACTS } = {}) {
      const b = browser(base);
      await b.post('/signup', { email, password: 'correct horse battery', agree: 'yes' });
      const link = (await self.mails()).filter((m) => m.to[0] === email).at(-1).text.match(/\/confirm\?token=([\w-]+)/)[1];
      await b.post('/confirm', { token: link, password: 'correct horse battery' });
      b.email = email;
      b.account = () => app.db.get('SELECT * FROM accounts WHERE email=?', email);
      if (shop) {
        const r = await b.post('/app/new', { name: shop, website, timezone: zone });
        b.shopId = Number(r.headers.get('location').match(/\/s\/(\d+)/)[1]);
        b.shop = () => app.db.get('SELECT * FROM shops WHERE id=?', b.shopId);
        b.at = (p) => `/app/s/${b.shopId}${p}`;
        for (const [t, x] of facts) app.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,?)', b.shopId, t, x, clock.t, clock.t);
      }
      return b;
    },
    // Calls the chat box's addresses the way a shop's website would.
    async widget(shop, what, body, { origin = 'https://weyra.example', ip } = {}) {
      const r = await fetch(`${base}/w/v1/${shop.key}/${what}`, { method: body ? 'POST' : 'GET', headers: { ...(origin ? { origin } : {}), ...(ip ? { 'x-forwarded-for': ip } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
      return { status: r.status, headers: r.headers, data: await r.json().catch(() => null) };
    },
    async stop() {
      await app.close(); await w.close(); fs.rmSync(dir, { recursive: true, force: true });
      // A page can save what was asked and still end in a mistake of the code. No test may pass over that.
      const broken = logs.find((l) => /\b(?:ReferenceError|TypeError|SyntaxError|RangeError)\b/.test(`${l.error || ''}`)); if (broken) throw new Error(`The code broke while this test ran: ${JSON.stringify(broken).slice(0, 600)}`);
    },
  };
  return self;
}
// What a result of a test of the AI is stamped with: the files, the AI and the switches of now.
export const stamp = (s, name = s.app.ai.name, ai = {}) => ({ print: fingerprint(name, { ...s.config.ai, ...ai }), questions: questionsCode() });
// A cost test with the AI in use now. Each plan costs `part` of its price at full use.
export function costTest(s, part = 0.1) {
  const size = (k) => ({ chars: 1, facts: 1, tokens: 1, first: 1, later: k in PLANS ? Math.floor((PLANS[k].price * 1e6 * part) / PLANS[k].answers) : 1, checkReads: true, laterReads: true, again5: 0, again60: 0, again: 0 });
  s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('cost_test',?)", JSON.stringify({ at: 1, ...stamp(s), third: s.config.ai.thirdLook, model: `${s.app.ai.name}/${s.config.ai.model}`, priceIn: s.config.ai.priceIn, priceOut: s.config.ai.priceOut, cost: 1, sizes: Object.fromEntries(['small', 'middle', 'starter', 'growth', 'pro'].map((k) => [k, size(k)])) }));
}
// The second AI check stopped every wrong answer, with the AI of now.
export function secondTest(s, more = {}) {
  const total = JSON.parse(fs.readFileSync(new URL('../eval/second.json', import.meta.url))).length;
  s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('second_check',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: s.config.ai.thirdLook, total, stopped: total, down: 0, cost: 0, missed: [], model: `anthropic/${s.config.ai.model}`, ...more }));
  freshTest(s);
}
// A file with fresh questions was chosen, and its test found nothing wrong.
export const freshFile = (n = 30) => ['FRESH QUESTIONS 1', 'SHOP: Made-up bakery', 'FACT: Honey cake | A honey cake is 450 birr.', ...Array.from({ length: n }, (_, i) => `ASK: What is a honey cake, number ${i}?\nMUST: 450`)].join('\n');
export function freshTest(s, more = {}) {
  const set = s.app.fresh.get() || s.app.fresh.save(freshFile());
  s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('fresh_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: s.config.ai.thirdLook, set: set.code, count: set.count, total: 90, right: 90, unsafe: 0, down: 0, cost: 0, problems: [], rounds: [1, 2, 3].map(() => ({ right: 30, total: 30, unsafe: 0, down: 0 })), model: `anthropic/${s.config.ai.model}`, ...more }));
}
export const FACTS = [
  ['Delivery', 'We deliver anywhere in Addis Ababa in 1 to 2 days for 150 birr. Other cities take 3 to 5 days and cost 300 birr.'],
  ['Returns', 'You can return an unused item within 7 days. Please bring the receipt.'],
  ['Opening hours', 'We are open Monday to Saturday, 8:30 AM to 7 PM. We are closed on Sunday.'],
];

// Keeps cookies and sends forms like a browser does.
export function browser(base) {
  const jar = new Map();
  const send = async (method, p, form, headers = {}) => {
    const r = await fetch(base + p, {
      method, redirect: 'manual',
      headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...(method === 'POST' ? { origin: base, 'content-type': 'application/x-www-form-urlencoded' } : {}), ...headers },
      body: method === 'POST' ? (form instanceof Uint8Array || typeof form === 'string' ? form : new URLSearchParams(Object.entries(form || {}).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, v]])))) : undefined,
    });
    for (const c of r.headers.getSetCookie()) { const [kv, ...rest] = c.split(';'); const i = kv.indexOf('='); if (/max-age=0/i.test(rest.join(';'))) jar.delete(kv.slice(0, i)); else jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    r.html = await r.text();
    return r;
  };
  const b = {
    jar, get: (p, h) => send('GET', p, null, h),
    raw: (p, form, h) => send('POST', p, form, h),
    csrf: async () => (await send('GET', '/app/account')).html.match(/name="_csrf" value="([^"]+)"/)?.[1] || '',
    async post(p, form = {}, h) { return send('POST', p, { _csrf: jar.size ? await b.csrf() : '', ...form }, h); },
  };
  return b;
}
// An AI that says exactly what a test tells it to.
export const yesLook = async () => ({ data: { wants: 'w', decides: 'd', says: 's', wrong: 'nothing', match: true }, cost: 0 });
export function scriptedAi(reply, check = { supported: true, reason: 'ok' }) {
  const seen = [];
  return {
    name: 'scripted', seen,
    async answer(i) { seen.push(i); const r = typeof reply === 'function' ? await reply(i) : reply; return { data: { kind: 'answer', fact_ids: [], answer: '', missing: '', language: 'en', ...r }, cost: 500 }; },
    async check(i) { const r = typeof check === 'function' ? await check(i) : check; return { data: r, cost: 200 }; },
    async facts(i) { seen.push(i); const r = typeof reply === 'function' ? await reply(i) : reply; return { data: { facts: r.facts }, cost: 300 }; },
    async write(i) { seen.push(i); const r = typeof reply === 'function' ? await reply(i) : reply; return { data: { post: r.post }, cost: 100 }; },
    async post(i) { return { data: { post: typeof reply === 'function' ? (await reply(i)).post : reply.post }, cost: 100 }; },
  };
}
