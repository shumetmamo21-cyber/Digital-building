// Backups that a person can really use: one file holds the data and the key it is locked with,
// and a new, empty app takes that file on its Setup page.
import { later } from './i18n.js';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { randomToken } from './crypto.js';
import { VERSION } from './db.js';

const at = (dir) => path.join(dir, 'restore.db');
const NAME = 'backup_secret', MADE = 'backup_made', BASE = 'restored_at_address';

// A fresh copy of everything except the photos, with the key inside.
export function fullBackup(app) {
  const file = path.join(app.config.dataDir, `download-${randomToken(8)}.db`);
  try {
    app.db.raw.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    const copy = new DatabaseSync(file);
    try { copy.prepare('INSERT OR REPLACE INTO settings(name,value) VALUES(?,?)').run(NAME, app.config.secret); copy.prepare('INSERT OR REPLACE INTO settings(name,value) VALUES(?,?)').run(MADE, String(app.now())); } finally { copy.close(); }
    return fs.readFileSync(file);
  } finally { for (const end of ['', '-journal']) fs.rmSync(file + end, { force: true }); }
}

// Saves an uploaded backup, and checks it. Returns the problem in plain words, or ''.
export async function takeBackup(app, req, base, max = 2e9) {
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
      db = new DatabaseSync(part);
      const { user_version: v } = db.prepare('PRAGMA user_version').get(), secret = db.prepare('SELECT value FROM settings WHERE name=?').get(NAME)?.value;
      if (db.prepare('PRAGMA quick_check').get().quick_check !== 'ok') return 'This backup is damaged. Try another one.';
      if (v > VERSION) return 'This backup comes from a newer version of the app. Update the app first.';
      if (!secret || !v) return 'This file is not a backup that was downloaded from the Setup page.';
      if (app.config.fromEnv.has('APP_SECRET') && app.config.secret !== secret) return 'Your server has its own APP_SECRET, and this backup was made with another one. Remove APP_SECRET from your server\'s settings, then try again.';
      // The new server has its own address. The old one may be gone.
      db.prepare('INSERT OR REPLACE INTO settings(name,value) VALUES(?,?)').run(BASE, base);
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

// The first start after a restore. Between the backup and now, the old server may have sent things that this data still calls waiting.
// So nothing of that time goes out by itself again. Anything planned for later goes out as usual.
// After that, everything that reaches people outside waits until the owner says that this is the real app.
// Somebody who only tries out a copy must not take the bots, the payments and the emails away from the app that customers use.
const HELD = 'held';
export const isHeld = (db) => !!db.get('SELECT 1 FROM settings WHERE name=?', HELD);
export function letGo(app) {
  if (!isHeld(app.db)) return;
  app.db.run('DELETE FROM settings WHERE name=?', HELD);
  app.alerts.close('held');
  app.outside.go();
  app.billing.moved();
}
export function afterRestore(app) {
  const { db } = app, value = (n) => db.get('SELECT value FROM settings WHERE name=?', n)?.value, base = value(BASE), now = app.now();
  // The mark is only in downloaded files, so this also holds when someone put the file in place by hand.
  if (!value(MADE)) return;
  if (base && !app.setup.locked('baseUrl')) app.setup.save({ baseUrl: base });
  db.tx(() => {
    const late = db.all("SELECT t.id, t.post_id FROM targets t JOIN posts p ON p.id=t.post_id WHERE p.status='planned' AND (t.status IN ('sending','mailing') OR (t.status='waiting' AND t.next_at<=?))", now);
    for (const t of late) db.run("UPDATE targets SET status='unsure', error=?, done_at=? WHERE id=?", later('A backup was put back, and this may have gone out after it was made. Look there first. If it is missing, press Try again.'), now, t.id);
    for (const id of new Set(late.map((t) => t.post_id))) app.posts.settle(id);
    // News that was on its way stops, because some people may already have it.
    db.run('UPDATE letters SET stopped_at=? WHERE confirmed_at IS NOT NULL AND stopped_at IS NULL AND (EXISTS(SELECT 1 FROM letter_to WHERE letter_id=letters.id AND queued_at IS NULL) OR EXISTS(SELECT 1 FROM outbox WHERE letter_id=letters.id AND status=\'waiting\'))', now);
    db.run("DELETE FROM outbox WHERE status='waiting'");
    db.run('DELETE FROM bot_out');
    // What was broken there says nothing about this server.
    db.run('DELETE FROM alerts');
    // The old server, or its copies, may still be needed. So this app never writes into the same folder, and waits until the owner says it is the real one.
    const { outside } = app.setup.get();
    if (outside) { app.setup.save({ outside: { ...outside, wait: true } }); db.run("DELETE FROM settings WHERE name IN ('outside_day','outside_at')"); app.alerts.raise('copy_wait'); }
    db.run('INSERT OR REPLACE INTO settings(name,value) VALUES(?,?)', HELD, String(now));
    app.alerts.raise('held');
    db.run('UPDATE bot_seen SET body=NULL');
    // Each bot is connected again within a minute after that, since its secret may have changed.
    db.run("UPDATE bots SET hook_url=''");
    db.run('DELETE FROM settings WHERE name IN (?,?)', BASE, MADE);
  });
}
