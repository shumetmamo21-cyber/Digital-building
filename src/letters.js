// Important news from the app's owner to every account holder, such as a new price or new terms.
// It is written, looked at, sent to the owner as a test, and only then confirmed. Each person gets it once.
import { HttpError } from './http.js';
import { dayKey } from './plans.js';

const PER_MINUTE = 20;
// The rest of the day's emails is kept for sign-ups, passwords and questions.
const SHARE = 0.7;

export function letters(app) {
  const { db, config } = app;
  const people = () => db.all('SELECT id, email FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL AND email NOT LIKE \'%@rehearsal.invalid\' ORDER BY id');
  const text = (l) => `${l.body}\n\nYou get this because you have an account at ${config.appName}. It is about the service itself, and it is not advertising.\n${config.baseUrl}`;
  const self = {
    people: () => people().length,
    text,
    // How many emails the email service lets the owner send in one day.
    daily: () => app.setup.get().mailDaily || 100,
    get: (id) => (/^\d{1,15}$/.test(String(id)) ? db.get('SELECT * FROM letters WHERE id=?', Number(id)) : null),
    all: () => db.all('SELECT * FROM letters ORDER BY id DESC LIMIT 20'),
    counts: (id) => ({
      total: db.get('SELECT total n FROM letters WHERE id=?', id).n, left: db.get('SELECT count(*) n FROM letter_to WHERE letter_id=? AND queued_at IS NULL', id).n,
      ...db.get("SELECT coalesce(sum(status='sent'),0) sent, coalesce(sum(status='failed'),0) failed, coalesce(sum(status='waiting'),0) going, coalesce(sum(status='stopped'),0) stopped FROM outbox WHERE letter_id=?", id),
    }),
    days: (n) => Math.ceil(n / Math.max(1, Math.floor(self.daily() * SHARE))),
    write: (subject, body) => Number(db.run('INSERT INTO letters(subject,body,created_at) VALUES(?,?,?)', subject, body, app.now()).lastInsertRowid),
    // A changed text has to be tested again.
    change: (l, subject, body) => db.run('UPDATE letters SET subject=?, body=?, tested_at=NULL WHERE id=? AND confirmed_at IS NULL', subject, body, l.id),
    remove: (l) => db.run('DELETE FROM letters WHERE id=? AND confirmed_at IS NULL', l.id),
    test(l, to) {
      app.mail({ to, subject: `Test: ${l.subject}`, body: text(l), replyTo: config.supportEmail || null });
      db.run('UPDATE letters SET tested_at=? WHERE id=?', app.now(), l.id);
    },
    // The number the owner typed has to be the number of people who will get it.
    confirm(l, typed) {
      return db.tx(() => {
        const fresh = self.get(l.id), all = people();
        if (!fresh || fresh.confirmed_at) throw new HttpError(409, 'This was already confirmed.');
        if (!fresh.tested_at) throw new HttpError(422, 'Send yourself a test first.');
        if (Number(typed) !== all.length) return false;
        for (const p of all) db.run('INSERT OR IGNORE INTO letter_to(letter_id,account_id) VALUES(?,?)', l.id, p.id);
        db.run('UPDATE letters SET confirmed_at=?, total=? WHERE id=?', app.now(), all.length, l.id);
        return true;
      });
    },
    // What stands in the email waiting list stops too, unless it is on its way right now or may have arrived.
    stop: (l) => db.tx(() => {
      db.run('UPDATE letters SET stopped_at=? WHERE id=? AND confirmed_at IS NOT NULL AND stopped_at IS NULL', app.now(), l.id);
      db.run("UPDATE outbox SET status='stopped', body=NULL WHERE letter_id=? AND status='waiting' AND tried_at IS NULL", l.id);
    }),
    // Once a minute, a few more go into the email waiting list. What was sent today counts, whatever it was.
    work() {
      // While the email service refuses everything, nobody else is put in the waiting list.
      if (config.email.provider === 'none' || app.alerts.open().some((a) => a.kind === 'mail_stuck')) return;
      const from = Date.parse(`${dayKey(app.now())}T00:00:00Z`);
      let room = Math.min(PER_MINUTE, Math.floor(self.daily() * SHARE) - db.get("SELECT count(*) n FROM outbox WHERE sent_at>=? OR status='waiting'", from).n);
      for (const l of db.all('SELECT * FROM letters WHERE confirmed_at IS NOT NULL AND stopped_at IS NULL ORDER BY id')) {
        if (room <= 0) return;
        for (const p of db.all('SELECT t.account_id id, a.email FROM letter_to t JOIN accounts a ON a.id=t.account_id WHERE t.letter_id=? AND t.queued_at IS NULL ORDER BY t.account_id LIMIT ?', l.id, room)) {
          // Both are saved together, so a stop in between can't send it twice.
          db.tx(() => {
            db.run('UPDATE letter_to SET queued_at=? WHERE letter_id=? AND account_id=?', app.now(), l.id, p.id);
            app.mail({ to: p.email, subject: l.subject, body: text(l), replyTo: config.supportEmail || null, letterId: l.id, idem: `letter-${l.id}-${p.id}-${l.confirmed_at}` });
          });
          room--;
        }
      }
    },
  };
  return self;
}
