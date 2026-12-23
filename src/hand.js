// Plans that are paid another way, such as by bank transfer or mobile money. The app's owner writes down what was paid and for
// how many months. The plan counts at once, ends by itself, and never touches Polar.
import { HttpError } from './http.js';
import { PAID, PLANS } from './plans.js';
import { showDay } from './time.js';
import { T, withLang } from './i18n.js';

const DAY = 24 * 3600000, SOON = 7;
// The same day some months later. The 31st becomes the last day of a shorter month.
export function addMonths(at, months) {
  const d = new Date(at), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.getTime();
}
export function hands(app) {
  const { db, config } = app;
  const rows = (id) => db.all('SELECT * FROM hand_plans WHERE account_id=? AND removed_at IS NULL ORDER BY starts_at, id', id);
  const open = (id, now) => rows(id).filter((r) => !r.ended_at && r.ends_at > now);
  const self = {
    all: (id) => db.all('SELECT * FROM hand_plans WHERE account_id=? ORDER BY id DESC', id),
    get: (accountId, id) => (/^\d{1,15}$/.test(String(id)) ? db.get('SELECT * FROM hand_plans WHERE id=? AND account_id=?', Number(id), accountId) : null),
    // Puts the times one after the other, and writes on the account what counts now. Safe to call at any time.
    settle(id) {
      const now = app.now(), list = open(id, now), a = db.get('SELECT hand_plan, hand_until FROM accounts WHERE id=?', id);
      if (!a) return;
      let at = now;
      for (const r of list) {
        if (r.starts_at > now) { r.starts_at = at; r.ends_at = addMonths(at, r.months); db.run('UPDATE hand_plans SET starts_at=?, ends_at=? WHERE id=?', r.starts_at, r.ends_at, r.id); }
        at = r.ends_at;
      }
      const first = list[0];
      // Nothing runs any more. What it was stays on the account, so that its pages can say that it ended.
      if (!first) { if (a.hand_until > now) db.run('UPDATE accounts SET hand_until=?, hand_next=NULL, hand_next_until=NULL, hand_told=3 WHERE id=?', now, id); return; }
      let until = first.ends_at;
      for (const r of list.slice(1)) { if (r.plan !== first.plan) break; until = r.ends_at; }
      const next = self.then(id);
      // The one after it stands there too, so that nobody is without a plan for a moment between two of them.
      db.run('UPDATE accounts SET hand_next=?, hand_next_until=? WHERE id=?', next?.plan || null, next?.ends_at || null, id);
      if (a.hand_plan !== first.plan || a.hand_until !== until) db.run('UPDATE accounts SET hand_plan=?, hand_until=?, hand_told=0 WHERE id=?', first.plan, until, id);
    },
    // What begins after the plan that runs now, or nothing.
    then: (id) => { const list = open(id, app.now()), i = list.findIndex((r) => r.plan !== list[0].plan); return i > 0 ? list[i] : null; },
    // `once` comes from the form, so that a double press gives one plan and not two.
    give(a, { plan, months, amount, currency, note = '', once, reason = 'paid' }) {
      if (!PAID.includes(plan) || !Number.isInteger(months) || months < 1 || months > 12) throw new HttpError(422, 'Pick a plan and 1 to 12 months.');
      const now = app.now(), made = db.tx(() => {
        if (db.get('SELECT 1 FROM hand_plans WHERE once=?', once)) return false;
        const start = Math.max(now, ...open(a.id, now).map((r) => r.ends_at));
        db.run('INSERT INTO hand_plans(account_id,once,plan,months,amount,currency,note,reason,starts_at,ends_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)', a.id, once, plan, months, amount, currency, note, reason, start, addMonths(start, months), now);
        self.settle(a.id);
        return true;
      });
      if (!made) return false;
      if (amount > 0) app.payers.paid(a.id);
      const fresh = db.get('SELECT * FROM accounts WHERE id=?', a.id), last = open(a.id, now).at(-1);
      withLang(a.lang, () => app.mail({ to: a.email, subject: T`Your ${PLANS[plan].name} plan is active`, replyTo: config.supportEmail || null,
        body: [reason === 'invite' ? T('Thank you for bringing another shop. You get one free month.') : T('Thank you. We have your payment.'), T`Your ${PLANS[last.plan].name} plan works until ${showDay(last.ends_at, 'UTC')}. It ends by itself, and nothing is charged.`, `${T('See your plan:')} ${config.baseUrl}/app/billing`].join('\n\n') }));
      return fresh;
    },
    // Ends one now. `mistake` takes it out of the numbers as well, as if it had never been written down.
    end(a, row, mistake) {
      const now = app.now();
      db.tx(() => { db.run(mistake ? 'UPDATE hand_plans SET removed_at=? WHERE id=? AND removed_at IS NULL' : 'UPDATE hand_plans SET ended_at=? WHERE id=? AND ended_at IS NULL AND removed_at IS NULL', now, row.id); self.settle(a.id); });
      if (mistake) app.payers.undo(a.id);
    },
    // Once a minute: the next plan begins, and people hear in time that theirs ends. Somebody who pays by card as well needs no reminder.
    work() {
      const now = app.now();
      for (const { id } of db.all('SELECT id FROM accounts WHERE hand_plan IS NOT NULL AND hand_told<3 AND hand_until<=?', now + SOON * DAY)) {
        self.settle(id);
        const a = db.get('SELECT * FROM accounts WHERE id=?', id), left = a.hand_until - now, level = left <= 0 ? 3 : left <= DAY ? 2 : left <= SOON * DAY ? 1 : 0;
        if (!level || a.hand_told >= level || self.then(id)) continue;
        db.run('UPDATE accounts SET hand_told=? WHERE id=?', level, id);
        if (a.plan_status !== 'none' || a.free || a.is_system || now - a.hand_until > SOON * DAY) continue;
        const day = showDay(a.hand_until, 'UTC'), name = PLANS[a.hand_plan].name;
        withLang(a.lang, () => app.mail({ to: a.email, replyTo: config.supportEmail || null, subject: level === 3 ? T`Your ${name} plan has ended` : T`Your ${name} plan ends on ${showDay(a.hand_until, 'UTC')}`,
          body: [level === 3 ? T('Your chat still takes questions, but it passes each one to you instead of answering.') : T('After that, your chat still takes questions, but it passes each one to you instead of answering.'),
            config.supportEmail ? T`To go on, pay the same way as before and write to ${config.supportEmail}. You can also pay by card:` : T('To go on, pay the same way as before. You can also pay by card:'), `${config.baseUrl}/app/billing`].join('\n\n') }));
        if (level === 1) for (const to of config.adminEmails) app.mail({ to, subject: `${a.email}: the plan ends on ${day}`, body: `${a.email} has ${name}, paid another way, until ${day}. They got a reminder. When they have paid again, add it here:\n\n${config.baseUrl}/admin/account/${a.id}` });
      }
    },
  };
  return self;
}
