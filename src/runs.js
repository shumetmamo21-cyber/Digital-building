// The results of the tests of the AI. The last ten of each kind stay, with their version and switches, and an older one with wrong answers stays until its
// owner has opened all results once. A test that is under way is saved as far as it got, so that a restart loses nothing.
import { fingerprint, questionsCode, switches } from './fingerprint.js';

export const KEEP = 10, MOST = 40;
// An older version of the app looks for the last result here.
const PLACE = { accuracy: 'accuracy_test', second: 'second_check', cost: 'cost_test', fresh: 'fresh_test', hard: 'hard_test' };
export const KINDS = Object.keys(PLACE);
const read = (s) => { try { return JSON.parse(s); } catch { return null; } };

export function runs(app) {
  const { db, config } = app;
  const put = (name, v) => db.run('INSERT INTO settings(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value', name, JSON.stringify(v));
  // The app stopped while a test ran. What it had is kept, and it says so.
  for (const r of db.all("SELECT * FROM runs WHERE state='running'")) {
    const d = { ...read(r.data), error: 'The app restarted while the test ran. Run it again. What it had until then is below', cut: true };
    db.run("UPDATE runs SET state='cut', data=? WHERE id=?", JSON.stringify(d), r.id); put(PLACE[r.kind], d);
  }
  const prune = (kind) => {
    const old = db.all("SELECT id, seen, data FROM runs WHERE kind=? AND state!='running' ORDER BY id DESC LIMIT -1 OFFSET ?", kind, KEEP);
    old.forEach((r, i) => { const d = read(r.data), bad = d?.unsafe > 0 || d?.missed?.length > 0; if (!bad || r.seen || i >= MOST - KEEP) db.run('DELETE FROM runs WHERE id=?', r.id); });
  };
  // The AI or a switch was changed while a test ran, even if it was changed back: then part of it was made in another way.
  let moves = 0;
  const MOVED = 'The AI or a switch was changed while the test ran, so it counts for nothing. Run it again. What it had until then is below';
  const self = {
    moved: () => { moves++; },
    print: () => fingerprint(app.ai.name, config.ai),
    // Everything a result has to say about how it was made.
    stamp: () => ({ at: app.now(), version: config.version, model: app.ai.name === 'standin' ? '' : `${app.ai.name}/${config.ai.model}`, third: config.ai.thirdLook, exact: config.ai.exact, switches: switches(config.ai), print: self.print(), questions: questionsCode() }),
    start(kind) {
      const from = moves, stamp = self.stamp(), id = Number(db.run("INSERT INTO runs(kind,at,state,print,data) VALUES(?,?,'running',?,?)", kind, stamp.at, stamp.print, JSON.stringify(stamp)).lastInsertRowid);
      const end = (state, d) => { if (app.closed) return; db.tx(() => { db.run('UPDATE runs SET state=?, data=? WHERE id=?', state, JSON.stringify(d), id); put(PLACE[kind], d); prune(kind); }); };
      return {
        progress: (d) => { if (!app.closed) db.run('UPDATE runs SET data=? WHERE id=?', JSON.stringify({ ...stamp, ...d }), id); },
        done: (d) => (moves !== from || self.print() !== stamp.print ? end('failed', { ...stamp, ...d, error: MOVED, cut: true }) : end('done', { ...stamp, ...d })),
        // Somebody changed the AI or a switch while it ran: then what was measured is not what is used now, and the result keeps the code it began with.
        failed: (e, d = {}) => end('failed', { ...read(db.get('SELECT data FROM runs WHERE id=?', id)?.data), ...stamp, ...d, error: String(e?.message || e).slice(0, 200) }),
      };
    },
    running: (kind) => { const r = db.get("SELECT data FROM runs WHERE kind=? AND state='running' ORDER BY id DESC", kind); return r ? read(r.data) : null; },
    list: (kind) => db.all("SELECT * FROM runs WHERE kind=? AND state!='running' ORDER BY id DESC", kind).map((r) => ({ id: r.id, state: r.state, ...read(r.data) })),
    last: (kind) => read(db.get('SELECT value FROM settings WHERE name=?', PLACE[kind])?.value),
    // Whether a result belongs to the answers as they are made now.
    fresh: (d) => !!d && d.print === self.print(),
    seenAll: () => db.run("UPDATE runs SET seen=1 WHERE state!='running'"),
    // The questions that were ever wrong or needed a second try. They are kept for good, by what they are known by.
    hard: () => read(db.get("SELECT value FROM settings WHERE name='hard_ones'")?.value) || [],
    addHard(keys) { if (keys?.length) put('hard_ones', [...new Set([...self.hard(), ...keys])].slice(-400)); },
  };
  return self;
}
