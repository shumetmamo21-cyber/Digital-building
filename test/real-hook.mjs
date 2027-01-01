// Loaded before server.js in a test of the real process (see real.js). It changes nothing in the app itself. It moves the clock, makes the rounds of each
// minute come sooner, and can stop the process dead (SIGKILL) at one exact write or right after one exact call to the outside.
import { DatabaseSync, StatementSync } from 'node:sqlite';

const RealDate = Date, real = Date.now; let shift = Number(process.env.T_AT || 0) - real(); if (!process.env.T_AT) shift = 0;
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(real() + shift); } static now() { return real() + shift; } };
const fast = Number(process.env.T_FAST || 1), every = globalThis.setInterval; const rounds = []; globalThis.setInterval = (fn, ms, ...a) => { const i = rounds.push(0) - 1; return every(async () => { await fn(...a); rounds[i]++; }, Math.max(20, ms / fast)); };

// kill: { write: 3 } stops before the third write, { write: 3, after: true } right behind it, { call: '/sendMessage' } when the other side has got the call.
let kill = null, writes = 0; const die = () => { process.kill(process.pid, 'SIGKILL'); for (;;); };
const counted = (fn) => function (...a) { writes++; if (kill?.write === writes && !kill.after) die(); const r = fn.apply(this, a); if (kill?.write === writes && kill.after) die(); return r; };
StatementSync.prototype.run = counted(StatementSync.prototype.run);
const exec = DatabaseSync.prototype.exec, marked = counted(exec); DatabaseSync.prototype.exec = function (sql) { return /^(?:BEGIN|COMMIT|CREATE|ALTER|INSERT|UPDATE|PRAGMA user_version=)/.test(sql.trim()) ? marked.call(this, sql) : exec.call(this, sql); };
const out = globalThis.fetch; globalThis.fetch = async (url, o) => { const r = await out(url, o); if (kill?.call && String(url?.url || url).includes(kill.call)) die(); return r; };
if (process.env.T_KILL) kill = JSON.parse(process.env.T_KILL);

process.on('message', (m) => {
  if ('at' in m) shift = m.at - real(); if ('by' in m) shift += m.by;
  if ('kill' in m) { kill = m.kill; writes = 0; }
  process.send({ re: m.id, rounds: Math.min(...rounds), writes, now: Date.now(), rss: process.memoryUsage().rss });
});
