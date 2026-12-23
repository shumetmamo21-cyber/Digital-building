// Counts the customers who really paid, so that the app's owner hears when it is time for people to review it.
// By card or another way. Test accounts, free plans, free months and practice payments don't count. Someone who leaves later still counts.
export const REVIEW_AT = 5;
export function payers(app) {
  const { db } = app;
  const get = () => Number(db.get("SELECT value FROM settings WHERE name='real_payers'")?.value || 0);
  return {
    count: get,
    // Called each time a payment with real money is seen. Each account counts once.
    paid(id) {
      const a = db.get('SELECT * FROM accounts WHERE id=? AND paid_at IS NULL AND is_system=0 AND tester!=1', id);
      if (!a || app.config.adminEmails.includes(a.email)) return;
      const n = db.tx(() => {
        db.run('UPDATE accounts SET paid_at=? WHERE id=?', app.now(), id);
        app.numbers.paid(a);
        db.run("INSERT INTO settings(name,value) VALUES('real_payers','1') ON CONFLICT(name) DO UPDATE SET value=CAST(value AS INTEGER)+1");
        return get();
      });
      if (n === REVIEW_AT) app.alerts?.raise('review');
    },
    // A payment was written down by mistake, and there never was another one.
    undo(id) {
      const a = db.get("SELECT * FROM accounts WHERE id=? AND paid_at IS NOT NULL AND coalesce(polar_scope,'')!='live' AND NOT EXISTS(SELECT 1 FROM hand_plans WHERE account_id=accounts.id AND removed_at IS NULL AND amount>0)", id);
      if (!a) return;
      db.tx(() => {
        db.run('UPDATE accounts SET paid_at=NULL, pays_now=0, paid_since=NULL WHERE id=?', id);
        db.run("UPDATE settings SET value=max(0,CAST(value AS INTEGER)-1) WHERE name='real_payers'");
        app.numbers.unpaid(a);
      });
    },
  };
}
