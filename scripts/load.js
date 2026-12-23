// Many people asking at the same time, on a copy of the app that is made for this and thrown away. The AI is the stand-in, made as slow as a real one.
//   node scripts/load.js               50 people, 3 questions each, an AI that takes about 4 seconds for an answer and 3 for its check
//   node scripts/load.js 100 3 4000    100 people, 3 questions each, 4,000 milliseconds
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { amharic } from '../src/ai/measure.js';
import { loadConfig } from '../src/config.js';

const [PEOPLE, EACH, MS] = [50, 3, 4000].map((d, i) => Number(process.argv[i + 2]) || d);
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const freePort = () => new Promise((r) => { const s = http.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const at = (list, part) => list.length ? list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * part))] : 0;
const sec = (ms) => `${(ms / 1000).toFixed(1)} s`;

export async function load({ people = PEOPLE, each = EACH, ms = MS, print = console.log } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-load-')), port = await freePort(), base = `http://127.0.0.1:${port}`;
  // Only these settings, so nothing of a real app can get in.
  const env = { PATH: process.env.PATH, PORT: String(port), BASE_URL: base, DATA_DIR: dir, APP_SECRET: 'load-test-load-test-load-test-load', AI_PROVIDER: 'standin', AI_STANDIN_MS: String(ms), EMAIL_PROVIDER: 'log', TRUST_PROXY_HOPS: '1' };
  let child;
  try {
    // Five shops on Pro, each with the most facts allowed.
    const app = createApp(loadConfig(env), { log: () => {} }), now = Date.now();
    for (let i = 0; i < 5; i++) {
      const a = app.db.run("INSERT INTO accounts(email,pass_hash,verified_at,plan,plan_status,trial_ends_at,external_id,created_at) VALUES(?,'x',1,'pro','active',0,?,?)", `load${i}@example.com`, `load${i}`, now).lastInsertRowid;
      const s = app.db.run("INSERT INTO shops(account_id,key,name,timezone,created_at) VALUES(?,?,?,'Africa/Addis_Ababa',?)", a, `load${i}`, `Shop ${i}`, now).lastInsertRowid;
      for (const f of [{ topic: 'Delivery', body: 'Delivery costs 150 birr and takes 2 days.' }, ...amharic(799, 39900)]) app.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,?)', s, f.topic, f.body, now, now);
    }
    await app.close();
    child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server.js'], { cwd: path.join(import.meta.dirname, '..'), env, stdio: 'ignore' });
    for (let i = 0; i < 100; i++) { if (await fetch(`${base}/healthz`).then((r) => r.ok, () => false)) break; await wait(100); }
    const memory = (what) => { try { return Math.round(Number(new RegExp(`${what}:\\s+(\\d+)`).exec(fs.readFileSync(`/proc/${child.pid}/status`, 'utf8'))[1]) / 1024); } catch { return 0; } };
    const before = memory('VmRSS'), times = [], got = {}, pages = [];
    let over = false;
    // Meanwhile somebody opens a page every half second, to see whether the rest of the app stays quick.
    const other = (async () => { while (!over) { const t = Date.now(); await fetch(`${base}/pricing`).then((r) => r.text(), () => {}); pages.push(Date.now() - t); await wait(500); } })();
    await Promise.all(Array.from({ length: people }, async (_, i) => {
      let chat;
      for (let k = 0; k < each; k++) {
        const t = Date.now();
        const r = await fetch(`${base}/w/v1/load${i % 5}/ask`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json', 'x-forwarded-for': `10.0.${i >> 8}.${i & 255}` }, body: JSON.stringify({ question: 'How much is delivery?', lang: 'en', ...(chat ? { chat } : {}) }) }).then(async (x) => ({ code: x.status, ...(await x.json()) }), (e) => ({ code: 0, status: e.message }));
        const what = r.code === 200 ? r.status : `error ${r.code}`;
        got[what] = (got[what] || 0) + 1; chat = r.chat;
        if (r.status === 'answered') times.push(Date.now() - t);
      }
    }));
    over = true; await other;
    const r = { people, asked: people * each, got, half: at(times, 0.5), most: at(times, 0.95), longest: at(times, 1), before, peak: memory('VmHWM'), page: at(pages, 0.95) };
    print(`${people} people asked ${each} questions each, all at the same time. The AI took about ${sec(ms)} for an answer and ${sec(ms * 0.75)} for its check.`);
    print(`What they got: ${Object.entries(got).map(([k, n]) => `${n} ${k}`).join(', ')} (of ${r.asked})`);
    print(`Wait for an answer: half within ${sec(r.half)}, 95% within ${sec(r.most)}, the longest ${sec(r.longest)}`);
    print(`Memory: ${before} MB before, ${r.peak} MB at most. Another page of the app meanwhile: 95% within ${sec(r.page)}`);
    return r;
  } finally {
    if (child) { child.kill('SIGTERM'); await new Promise((r) => { child.once('exit', r); setTimeout(() => { child.kill('SIGKILL'); r(); }, 5000).unref(); }); }
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
if (process.argv[1]?.endsWith('scripts/load.js')) { const r = await load(); process.exitCode = Object.keys(r.got).some((k) => k.startsWith('error')) ? 1 : 0; }
