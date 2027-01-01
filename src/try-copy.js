// A backup that is made only to see that backups work: a copy of the data, opened again and looked through. It runs on a thread of its own with a connection
// that can only read, so that nobody waits for it and nothing in the live data can change. The copy is deleted in any case.
import fs from 'node:fs';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { DatabaseSync } from 'node:sqlite';
import { randomToken } from './crypto.js';

// What is counted in the copy, and compared with the live data.
export const TABLES = ['accounts', 'shops', 'facts', 'products', 'orders', 'hand_plans', 'transfers'];
// This much stays free beside the copy, or a question or an order of that moment could find no room.
const SPARE = 20 * 1048576;

if (!isMainThread && workerData?.tryCopy) {
  const { live, file, left } = workerData.tryCopy;
  const say = (v) => parentPort.postMessage(v);
  const from = new DatabaseSync(live, { readOnly: true });
  try {
    from.exec('PRAGMA busy_timeout=5000');
    const size = Number(from.prepare('SELECT page_count*page_size n FROM pragma_page_count(), pragma_page_size()').get().n), need = Math.ceil(size * 1.1) + SPARE;
    if (left !== null && left < need) say({ room: need });
    else {
      from.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
      const copy = new DatabaseSync(file, { readOnly: true });
      try {
        say({
          size, sound: copy.prepare('PRAGMA quick_check').get().quick_check === 'ok', version: copy.prepare('PRAGMA user_version').get().user_version,
          counts: Object.fromEntries(workerData.tryCopy.tables.map((t) => [t, copy.prepare(`SELECT count(*) n FROM ${t}`).get().n])), setup: copy.prepare("SELECT value FROM settings WHERE name='setup'").get()?.value ?? null,
        });
      } finally { copy.close(); }
    }
  } finally { from.close(); }
}

// Returns what the copy holds, { room } when it would not fit, or throws. `left` is the free space in bytes, or null when nobody knows.
export async function tryCopy(dir, left, ms = 60000) {
  // The same kind of name as a backup that somebody downloads: what a sudden stop leaves behind is deleted at the next start (restore.js).
  const file = path.join(dir, `download-${randomToken(8)}.db`);
  const w = new Worker(new URL(import.meta.url), { workerData: { tryCopy: { live: path.join(dir, 'app.db'), file, left, tables: TABLES } }, resourceLimits: { maxOldGenerationSizeMb: 64 } });
  let timer;
  try {
    return await new Promise((ok, bad) => {
      w.once('message', ok); w.once('error', bad); w.once('exit', () => bad(new Error('It stopped early')));
      timer = setTimeout(() => bad(new Error('It took too long')), ms);
    });
  } finally {
    clearTimeout(timer); await w.terminate();
    for (const end of ['', '-journal']) fs.rmSync(file + end, { force: true });
  }
}
