// Backups that a person can really use: one file holds the data and the key it is locked with,
// and a new, empty app takes that file on its Setup page.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { randomToken } from './crypto.js';
import { VERSION } from './db.js';

const at = (dir) => path.join(dir, 'restore.db');
const NAME = 'backup_secret';

// A fresh copy of everything except the photos, with the key inside.
export function fullBackup(app) {
  const file = path.join(app.config.dataDir, `download-${randomToken(8)}.db`);
  try {
    app.db.raw.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    const copy = new DatabaseSync(file);
    try { copy.prepare('INSERT OR REPLACE INTO settings(name,value) VALUES(?,?)').run(NAME, app.config.secret); } finally { copy.close(); }
    return fs.readFileSync(file);
  } finally { for (const end of ['', '-journal']) fs.rmSync(file + end, { force: true }); }
}

// Saves an uploaded backup, and checks it. Returns the problem in plain words, or ''.
export async function takeBackup(app, req, max = 2e9) {
  const part = path.join(app.config.dataDir, `upload-${randomToken(8)}.db`), out = fs.createWriteStream(part, { mode: 0o600 });
  try {
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > max) return 'That file is too large to be a backup of this app.';
      if (!out.write(c)) await new Promise((ok, bad) => { out.once('drain', ok); out.once('error', bad); });
    }
    await new Promise((ok, bad) => { out.once('error', bad); out.end(ok); });
    let db;
    try {
      db = new DatabaseSync(part, { readOnly: true });
      const { user_version: v } = db.prepare('PRAGMA user_version').get(), secret = db.prepare('SELECT value FROM settings WHERE name=?').get(NAME)?.value;
      if (db.prepare('PRAGMA quick_check').get().quick_check !== 'ok') return 'This backup is damaged. Try another one.';
      if (v > VERSION) return 'This backup comes from a newer version of the app. Update the app first.';
      if (!secret || !v) return 'This file is not a backup that was downloaded from the Setup page.';
      if (app.config.fromEnv.has('APP_SECRET') && app.config.secret !== secret) return 'Your server has its own APP_SECRET, and this backup was made with another one. Remove APP_SECRET from your server\'s settings, then try again.';
    } catch { return 'This file is not a backup of this app.'; } finally { db?.close(); }
    fs.renameSync(part, at(app.config.dataDir));
    return '';
  } finally { out.destroy(); fs.rmSync(part, { force: true }); }
}

// Runs before the database is opened. Each step can be done again, so a stop halfway loses nothing.
export function applyRestore(dir) {
  // Copies that a sudden stop left behind.
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (/^(?:upload|download)-[\w-]{8,20}\.db(?:-journal)?$/.test(f)) fs.rmSync(path.join(dir, f), { force: true });
  if (!fs.existsSync(at(dir))) return false;
  const db = new DatabaseSync(at(dir), { readOnly: true }), secret = db.prepare('SELECT value FROM settings WHERE name=?').get(NAME).value;
  db.close();
  // What was here before is kept, in case the wrong file was chosen.
  const old = path.join(dir, 'before-restore');
  fs.mkdirSync(old, { recursive: true });
  for (const f of ['app.db', 'app.db-wal', 'app.db-shm']) if (fs.existsSync(path.join(dir, f))) fs.renameSync(path.join(dir, f), path.join(old, f));
  fs.writeFileSync(path.join(dir, 'secret.key.new'), secret, { mode: 0o600, flush: true });
  fs.renameSync(path.join(dir, 'secret.key.new'), path.join(dir, 'secret.key'));
  fs.renameSync(at(dir), path.join(dir, 'app.db'));
  return true;
}
// The copy of the key inside the file isn't needed once the app runs with it.
export const forgetKey = (db) => db.run('DELETE FROM settings WHERE name=?', NAME);
