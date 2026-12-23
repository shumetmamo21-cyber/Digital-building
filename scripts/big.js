// A large database on a copy of the app that is made for this and thrown away: how quick the pages and the jobs still are.
//   node scripts/big.js                500 shops and 1,000,000 messages
//   node scripts/big.js 100 200000     100 shops and 200,000 messages
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { sha256 } from '../src/crypto.js';

const [SHOPS, MESSAGES] = [500, 1000000].map((d, i) => Number(process.argv[i + 2]) || d), DAY = 24 * 3600000;
const at = (list, part) => list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * part))];
export async function big({ shops = SHOPS, messages = MESSAGES, print = console.log } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-big-')), now = Date.now(), t0 = Date.now();
  const env = { BASE_URL: '', DATA_DIR: dir, APP_SECRET: 'big-test-big-test-big-test-big-test', AI_PROVIDER: 'standin', EMAIL_PROVIDER: 'log', ADMIN_EMAILS: 'boss@example.com' };
  const app = createApp(loadConfig(env), { log: () => {} }), { db } = app, out = { pages: {}, jobs: {} };
  try {
    const put = (sql) => { const s = db.raw.prepare(sql); return (...a) => Number(s.run(...a).lastInsertRowid); };
    const account = put("INSERT INTO accounts(email,pass_hash,verified_at,plan,plan_status,polar_scope,trial_ends_at,external_id,paid_at,created_at) VALUES(?,'x',?,?,?,'live',?,?,?,?)");
    const shop = put("INSERT INTO shops(account_id,key,name,timezone,created_at,seen_at,live_at,reported_week,step,trade) VALUES(?,?,?,'Africa/Addis_Ababa',?,?,?,'2000-W01','done','crafts')");
    const fact = put('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,?)'), chat = put('INSERT INTO chats(shop_id,token_hash,language,created_at,last_at) VALUES(?,?,?,?,?)');
    const said = put("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor',?,?)"), told = put("INSERT INTO messages(chat_id,role,body,status,fact_ids,helpful,created_at) VALUES(?,'bot',?,?,?,?,?)");
    const question = put('INSERT INTO questions(shop_id,body,norm,reason,status,times,created_at,closed_at) VALUES(?1,?2,?2,?3,?4,1,?5,?6)'), day = put('INSERT INTO days(account_id,day,answers,cost_micro) VALUES(?,?,?,?)'), use = put('INSERT INTO usage(account_id,month,answers,cost_micro) VALUES(?,?,?,?)');
    const boss = account('boss@example.com', now - 99 * DAY, 'trial', 'none', 0, 'boss', null, now - 99 * DAY), owners = [];
    const chats = Math.ceil(messages / shops / 6);
    for (let i = 0; i < shops; i++) db.tx(() => {
      const joined = now - (i % 90) * DAY - DAY, a = account(`owner${i}@example.com`, joined, i % 3 ? 'growth' : 'trial', i % 3 ? 'active' : 'none', joined + 14 * DAY, `x${i}`, i % 3 ? joined : null, joined), s = shop(a, `key${i}`, `Shop ${i}`, joined, now, joined), ids = [];
      owners.push({ a, s });
      for (let f = 0; f < 120; f++) ids.push(fact(s, `Subject ${f}`, `Thing number ${f} costs ${f * 7 + 5} birr and is ready in ${(f % 9) + 1} days. Ask for it by its name.`, joined, joined));
      for (let c = 0; c < chats; c++) { const when = now - ((c * 7919) % (89 * 1440)) * 60000, id = chat(s, sha256(`${i}-${c}`), c % 3 ? 'en' : 'am', when, when + 60000); for (let m = 0; m < 3; m++) { said(id, `How much is thing number ${(c + m) % 120}, and when is it ready?`, when + m * 20000); told(id, `Thing number ${(c + m) % 120} costs ${((c + m) % 120) * 7 + 5} birr.`, (c + m) % 9 ? 'answered' : 'passed', JSON.stringify([ids[(c + m) % 120]]), (c + m) % 50 ? null : 0, when + m * 20000 + 5000); } }
      for (let q = 0; q < 60; q++) question(s, `Can I have thing ${q} in blue?`, 'unknown', q % 3 ? 'answered' : 'open', now - q * DAY, q % 3 ? now - q * DAY : null);
      for (let d = 0; d < 60; d++) day(a, new Date(now - d * DAY).toISOString().slice(0, 10), 30, 9000);
      use(a, new Date(now).toISOString().slice(0, 7), 900, 270000);
    });
    db.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    const count = db.get('SELECT count(*) n FROM messages').n; out.file = Math.round(fs.statSync(path.join(dir, 'app.db')).size / 1048576);
    print(`${shops} shops, ${count.toLocaleString('en-US')} messages, a file of ${out.file} MB. Made in ${Math.round((Date.now() - t0) / 1000)} s.`);
    await new Promise((r) => { app.server.listen(0, '127.0.0.1', r); });
    const base = `http://127.0.0.1:${app.server.address().port}`, cookie = (id) => `${app.auth.cookieName}=${app.auth.start(id)}`, me = owners[7], mine = cookie(me.a), root = cookie(boss), one = db.get('SELECT id FROM chats WHERE shop_id=? LIMIT 1', me.s).id;
    const time = async (name, fn, times = 7) => { const l = []; for (let i = 0; i < times; i++) { const t = performance.now(); await fn(); l.push(performance.now() - t); } return Math.round(at(l, 0.5)); };
    const page = async (p, c) => { const r = await fetch(base + p, { headers: { cookie: c }, redirect: 'manual' }); await r.text(); if (r.status !== 200) throw new Error(`${p}: ${r.status}`); };
    const S = `/app/s/${me.s}`;
    for (const p of [S, `${S}/facts`, `${S}/questions`, `${S}/chats`, `${S}/chats/${one}`, `${S}/chats?find=blue`, `${S}/report`, `${S}/posts`, `${S}/requests`, '/app/billing', '/app/account/data']) out.pages[p.replace(/\d+/g, 'N')] = await time(p, () => page(p, mine), p.endsWith('data') ? 2 : 7);
    for (const p of ['/admin', '/admin/numbers', '/admin/accounts', '/admin/accounts?find=owner4', `/admin/account/${me.a}`, '/admin/plans']) out.pages[p.replace(/\d+$/g, 'N')] = await time(p, () => page(p, root));
    out.pages['the chat box: a question'] = await time('ask', async () => { const r = await fetch(`${base}/w/v1/key7/ask`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ question: 'How much is thing number 5?' }) }); await r.text(); });
    // Every job once, as the server runs them. All other work waits while one of these is busy, so they have to be short.
    for (const [name, fn] of [['questionMail', () => app.jobs.questionMail()], ['weeklyReports', () => app.jobs.weeklyReports()], ['allowanceMail', () => app.jobs.allowanceMail()], ['trialMail', () => app.jobs.trialMail()], ['orders', () => app.orders.mail()], ['letters', () => app.letters.work()], ['tips', () => app.tips.work()], ['hands', () => app.hands.work()], ['invites', () => app.invites.work()], ['numbers', () => app.numbers.work()], ['sale', () => app.sale.check()], ['alerts', () => app.alerts.check()], ['posts', () => app.posts.run()], ['cleanUp', () => app.jobs.cleanUp()], ['backup', () => app.jobs.backup()]]) { const t = performance.now(); await fn(); out.jobs[name] = Math.round(performance.now() - t); }
    out.memory = Math.round(process.memoryUsage().rss / 1048576);
    const list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${String(v).padStart(6)} ms  ${k}`).join('\n');
    print(`Pages, half of the times:\n${list(out.pages)}\nJobs, once:\n${list(out.jobs)}\nMemory: ${out.memory} MB`);
    return out;
  } finally { await app.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}
if (process.argv[1]?.endsWith('scripts/big.js')) await big();
