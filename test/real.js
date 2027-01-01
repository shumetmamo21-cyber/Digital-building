// The app as its own process, like on a host, on a copy of a data folder: with little memory, with a clock that can be moved, and with a stop (SIGKILL) at one
// exact moment. The outside services are the made-up ones of helpers.js, and the process reaches them over the network like the real ones.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { browser } from './helpers.js';

export const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const port = () => new Promise((r) => { const s = http.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
// A whole copy of the data of an app from startApp, for one or more processes.
export function copyOf(s, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'real-'))) {
  s.db.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(s.dir)) if (f !== 'backups') fs.cpSync(path.join(s.dir, f), path.join(dir, f), { recursive: true }); return dir;
}
export async function real({ dir, s = null, world = s.world, env = {}, at = s?.clock.t, fast = 60, memory = 400, kill = null, on = null, up = true }) {
  const p = on || await port(), base = `http://127.0.0.1:${p}`, said = [];
  const c = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', `--max-old-space-size=${memory}`, '--import', path.join(import.meta.dirname, 'real-hook.mjs'), 'server.js'], { cwd: path.join(import.meta.dirname, '..'), stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    env: { PATH: process.env.PATH, PORT: String(p), BASE_URL: base, DATA_DIR: dir, APP_SECRET: 'test-secret-test-secret-test-secret', AI_PROVIDER: 'standin', EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_test', EMAIL_FROM: 'App <app@example.com>', RESEND_API_URL: `${world.url}/mail`, TELEGRAM_API_URL: `${world.url}/tg`, POLAR_API_URL: `${world.url}/polar`, ADMIN_EMAILS: 'boss@example.com', T_AT: String(at || ''), T_FAST: String(fast), ...(kill ? { T_KILL: JSON.stringify(kill) } : {}), ...env } });
  for (const x of [c.stdout, c.stderr]) x.on('data', (b) => said.push(...b.toString().split('\n').filter(Boolean)));
  const wants = new Map(); let n = 0; c.on('message', (m) => { wants.get(m.re)?.(m); wants.delete(m.re); });
  const self = {
    c, dir, base, port: p, said,
    tell: (m) => new Promise((r) => { const id = ++n; wants.set(id, r); c.send({ id, ...m }, (e) => e && r(null)); }),
    dead: () => c.exitCode !== null || !!c.signalCode,
    end: () => new Promise((r) => { if (self.dead()) r(c.exitCode ?? c.signalCode); else c.once('exit', (a, b) => r(a ?? b)); }),
    // The same person on the same phone: the cookies of a browser of startApp, or of an earlier process.
    as(b) { const x = browser(base); for (const [k, v] of b.jar) x.jar.set(k, v); return Object.assign(x, { shopId: b.shopId, at: b.at }); },
    // What stands on the disk. Read beside the running app, like somebody who looks with another program.
    db(fn) { const d = new DatabaseSync(path.join(dir, 'app.db')); try { d.exec('PRAGMA busy_timeout=5000'); return fn({ get: (q, ...a) => d.prepare(q).get(...a), all: (q, ...a) => d.prepare(q).all(...a), run: (q, ...a) => d.prepare(q).run(...a), raw: d }); } finally { d.close(); } },
    async until(fn, ms = 8000) { for (const to = Date.now() + ms; Date.now() < to; await wait(25)) { const r = await fn(); if (r) return r; } return null; },
    // Waits until each of the app's own rounds has run so many times more, however busy this computer is.
    async round(times = 2) { const from = (await self.tell({}))?.rounds; if (from !== undefined) await self.until(async () => { const q = await self.tell({}); return !q || q.rounds >= from + times; }, 30000); },
    async stop(signal = 'SIGKILL') { if (!self.dead()) c.kill(signal); return self.end(); },
  };
  if (up) for (let i = 0; i < 400 && !self.dead(); i++) { if (await fetch(`${base}/healthz`).then((r) => r.ok, () => false)) break; await wait(25); }
  return self;
}
