// Private sign-up links, so that a few people can try the app while it is still closed.
import { HttpError } from './http.js';
import { randomToken, sha256 } from './crypto.js';

const DAY = 86400000;
export const MOST_TESTERS = 5, LINK_DAYS = 7;

export function testers(app) {
  const { db, config } = app;
  // The account of a rehearsal is a test account too, but it is made, counted and deleted apart (rehearsal.js).
  const MINE = 'tester=1 AND id NOT IN (SELECT account_id FROM rehearsals WHERE account_id IS NOT NULL)';
  const OPEN = 'used_at IS NULL AND cancelled_at IS NULL AND expires_at>?';
  const self = {
    // tester=1 is a test account. tester=2 was one, and was kept as a normal trial.
    all: () => db.all(`SELECT * FROM accounts WHERE ${MINE} ORDER BY id`),
    count: () => db.get(`SELECT count(*) n FROM accounts WHERE ${MINE}`).n,
    links: () => db.all(`SELECT * FROM invites WHERE ${OPEN} ORDER BY id`, app.now()),
    // Returns the link. Only a one-way form of it is kept, so it is shown once.
    create() {
      if (app.setup.canSignUp()) throw new HttpError(409, 'Your app is open, so nobody needs a private link.');
      if (self.count() + self.links().length >= MOST_TESTERS) throw new HttpError(422, `There can be ${MOST_TESTERS} test accounts at most, and links count too. Delete one, or cancel a link.`);
      const token = randomToken();
      // So that a test account never makes this look like an app that already had customers.
      if (app.setup.get().signupsOpen === undefined && !app.setup.locked('signupsOpen')) app.setup.save({ signupsOpen: false });
      db.run('INSERT INTO invites(hash,created_at,expires_at) VALUES(?,?,?)', sha256(token), app.now(), app.now() + LINK_DAYS * DAY);
      return `${config.baseUrl}/signup?invite=${token}`;
    },
    cancel: (id) => db.run('UPDATE invites SET cancelled_at=? WHERE id=? AND used_at IS NULL', app.now(), id),
    cancelAll: () => db.run('UPDATE invites SET cancelled_at=? WHERE used_at IS NULL AND cancelled_at IS NULL', app.now()),
    find: (token) => (/^[\w-]{20,100}$/.test(token || '') && !app.setup.canSignUp() ? db.get(`SELECT * FROM invites WHERE hash=? AND ${OPEN}`, sha256(token), app.now()) || null : null),
    // Runs in the same step that makes the account, so that one link never makes two.
    use(invite, accountId) {
      if (invite.rehearsal) return void app.rehearsal.use(invite, accountId);
      if (self.count() > MOST_TESTERS - 1 || !db.run(`UPDATE invites SET used_at=? WHERE id=? AND ${OPEN}`, app.now(), invite.id, app.now()).changes) throw new HttpError(403, 'This link was already used, or it has ended. Ask for a new one.');
      db.run('UPDATE accounts SET tester=1 WHERE id=?', accountId);
    },
    // Somebody who already paid with real money counts as a customer from here on.
    keep(id) {
      if (!db.run(`UPDATE accounts SET tester=2 WHERE id=? AND ${MINE}`, id).changes) return;
      if (db.get('SELECT 1 FROM hand_plans WHERE account_id=? AND amount>0 AND removed_at IS NULL', id)) app.payers.paid(id);
    },
  };
  return self;
}
