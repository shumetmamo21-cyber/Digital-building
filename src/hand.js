// Plans that are paid another way, such as by bank transfer or mobile money. The app's owner writes down what was paid and for
// how many months. The plan counts at once, ends by itself, and never touches Polar.
import { HttpError } from './http.js';
import { PAID, PLANS } from './plans.js';
import { showDay } from './time.js';
import { T, withLang } from './i18n.js';
import { receiptLines } from './receipt.js';
import { monthLines } from './report.js';

const DAY = 24 * 3600000, SOON = 7;
// The same day some months later. The 31st becomes the last day of a shorter month. `day` is the day it all began on, so that
// months that are added one by one end on the same days as months that are added together.
export function addMonths(at, months, day = new Date(at).getUTCDate()) {
  const d = new Date(at);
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
      let at = now, day = new Date(now).getUTCDate();
      for (const r of list) {
        if (r.starts_at > now) { r.starts_at = at; r.ends_at = addMonths(at, r.months, day) - r.cut; db.run('UPDATE hand_plans SET day=?, starts_at=?, ends_at=? WHERE id=?', day, r.starts_at, r.ends_at, r.id); } else day = r.day;
        if (r.cut) day = new Date(r.ends_at).getUTCDate();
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
    // Until when the customer has paid, without free months. And whether the time that runs last is a free month.
    paidUntil: (id) => Math.max(0, ...open(id, app.now()).filter((r) => r.reason === 'paid').map((r) => r.ends_at)),
    free(id) { const now = app.now(), r = open(id, now).at(-1) || rows(id).filter((x) => !x.ended_at).at(-1); return r?.reason === 'invite'; },
    // What somebody really paid for a time that is left of a plan, in hundredths. By the day: today still counts whole, and it is never more than was paid.
    worth(r, at) {
      const all = Math.max(1, Math.round((r.ends_at - r.starts_at) / DAY)), left = Math.min(all, Math.max(0, Math.ceil((r.ends_at - Math.max(at, r.starts_at)) / DAY)));
      return { left, worth: Math.floor(((r.amount + r.credit) * left) / all) };
    },
    // The plan that runs at `at`, with the time of the same plan that is paid right after it: how many days are left, what they are worth, and which rows
    // that is. A free month is worth nothing, and one that has not begun stays. `unclear` when it was paid in another money, or nobody wrote down how much.
    // Only what was there at `known` counts.
    left(id, currency, at = app.now(), known = at) {
      const list = open(id, at).filter((r) => r.created_at <= known), first = list[0]; if (!first || first.starts_at > at) return null;
      const end = list.findIndex((r) => r.plan !== first.plan), run = (end < 0 ? list : list.slice(0, end)).filter((r, i) => !i || r.reason === 'paid'), each = run.map((r) => self.worth(r, at)), sum = (k) => each.reduce((n, x) => n + x[k], 0);
      return { plan: first.plan, ids: run.map((r) => r.id), days: sum('left'), worth: sum('worth'), free: first.reason !== 'paid', unclear: run.some((r) => r.reason === 'paid' && (r.currency !== currency || !(r.amount + r.credit > 0))) };
    },
    running: (id) => { const now = app.now(); return open(id, now).find((r) => r.starts_at <= now) || null; },
    // `once` comes from the form, so that a double press gives one plan and not two.
    // `swap` are the times that end now, because this plan takes their place. `credit` is what they were worth, and `less` the part of it that was used up
    // since the amount was worked out: the new plan ends that much earlier.
    give(a, { plan, months, amount, currency, note = '', once, reason = 'paid', swap = [], credit = 0, less = 0 }) {
      if (!PAID.includes(plan) || !Number.isInteger(months) || months < 1 || months > 12) throw new HttpError(422, 'Pick a plan and 1 to 12 months.');
      const now = app.now();
      // The plan and the email about it are saved together, or neither is.
      return db.tx(() => {
        const old = db.get('SELECT * FROM hand_plans WHERE once=?', once);
        if (old && (old.account_id !== a.id || old.plan !== plan || old.months !== months || old.amount !== amount || old.currency !== currency)) throw new HttpError(422, 'This form was used already, so nothing was added. Open the page of the account again, and fill in a new one.');
        if (old) return false;
        // While the payment waited, the time that ran may have ended, and another one may have begun. Two never run at once: a free month of a smaller plan
        // gives way like the first one, and the new plan comes after anything else.
        const runs = swap.length ? self.running(a.id) : null, begun = runs && !swap.includes(runs.id), after = !swap.length || (begun && (runs.reason === 'paid' || PAID.indexOf(runs.plan) >= PAID.indexOf(plan)));
        if (begun && !after) swap = [...swap, runs.id];
        const was = after ? null : runs; for (const x of swap) db.run('UPDATE hand_plans SET ended_at=? WHERE id=? AND account_id=? AND ends_at>? AND ended_at IS NULL AND removed_at IS NULL', now, x, a.id, now);
        const last = after ? open(a.id, now).at(-1) : null, start = last ? last.ends_at : now, day = last ? (last.cut ? new Date(last.ends_at).getUTCDate() : last.day) : new Date(now).getUTCDate(), whole = addMonths(start, months, day), cut = less > 0 ? Math.floor((whole - start) * (less / (amount + credit))) : 0;
        db.run('INSERT INTO hand_plans(account_id,once,plan,months,amount,currency,note,reason,day,starts_at,ends_at,created_at,credit,swap,cut) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', a.id, once, plan, months, amount, currency, note, reason, day, start, whole - cut, now, credit - less, swap.join(), cut);
        self.settle(a.id);
        if (amount > 0) app.payers.paid(a.id);
        const row = db.get('SELECT * FROM hand_plans WHERE once=?', once), paper = reason === 'paid' && amount > 0 && row;
        const fresh = db.get('SELECT * FROM accounts WHERE id=?', a.id), end = open(a.id, now).at(-1), other = last && self.running(a.id)?.plan !== plan;
        withLang(a.lang, () => app.mail({ to: a.email, subject: other ? T`Your ${PLANS[plan].name} plan begins on ${showDay(end.starts_at, 'UTC')}` : T`Your ${PLANS[plan].name} plan is active`, replyTo: config.supportEmail || null,
          body: [reason === 'invite' ? T('Thank you for bringing another shop. You get one free month.') : T('Thank you. We have your payment.'), paper && receiptLines(app, a, paper).map(([k, v]) => `${k}: ${v}`).join('\n'), was && was.plan !== plan ? T`It takes the place of your ${PLANS[was.plan].name} plan, which ended now.` : '', other ? T`Your plan of now runs until ${showDay(end.starts_at, 'UTC')}. After that, your new one begins.` : '', T`Your ${PLANS[end.plan].name} plan works until ${showDay(end.ends_at, 'UTC')}. It ends by itself, and nothing is charged.`, paper ? T('To go on, you pay again before the last day, and the new time is added after the old one.') : '', paper && `${T('This is not a tax receipt. A page to print:')} ${config.baseUrl}/app/billing/paid/${paper.id}`, `${T('See your plan:')} ${config.baseUrl}/app/billing`].filter(Boolean).join('\n\n') }));
        return fresh;
      });
    },
    // Ends one now. `mistake` takes it out of the numbers as well, as if it had never been written down.
    end(a, row, mistake) {
      const now = app.now();
      db.tx(() => {
        // What ended for a plan that was a mistake comes back. Not when that plan has ended itself: a larger one runs in its place, and two would run at once.
        if (mistake && row.swap && !row.ended_at) db.run('UPDATE hand_plans SET ended_at=NULL WHERE account_id=? AND ended_at=? AND id IN (SELECT value FROM json_each(?))', a.id, row.starts_at, `[${row.swap}]`);
        db.run(mistake ? 'UPDATE hand_plans SET removed_at=? WHERE id=? AND removed_at IS NULL' : 'UPDATE hand_plans SET ended_at=? WHERE id=? AND ended_at IS NULL AND removed_at IS NULL', now, row.id); self.settle(a.id); });
      if (mistake) app.payers.undo(a.id);
    },
    // Somebody pays by card although time is left that they paid for another way. In the last days that is how it should be: their card
    // plan gets those days on top. With more time left, the app's owner has to look at it.
    async credit() {
      // One round at a time. Two at once could give the same days twice.
      if (self.crediting) return;
      self.crediting = true;
      try { await self.credits(); } finally { self.crediting = false; }
    },
    async credits() {
      const now = app.now(), most = (SOON + 1) * DAY;
      for (const a of db.all("SELECT * FROM accounts WHERE plan_status='active' AND polar_scope='live' AND polar_subscription_id IS NOT NULL AND hand_until>? AND NOT EXISTS(SELECT 1 FROM credits WHERE sub=accounts.polar_subscription_id)", now)) {
        const left = Math.max(0, self.paidUntil(a.id) - now), add = left <= most ? left : 0;
        db.run('INSERT INTO credits(sub,account_id,add_ms,done,created_at) VALUES(?,?,?,?,?)', a.polar_subscription_id, a.id, add, add ? 0 : 1, now);
        if (left > most) app.alerts?.raise('twice', `${a.email}: ${PLANS[a.plan].name} by card, and paid another way until ${showDay(now + left, 'UTC')}`);
      }
      for (const c of db.all('SELECT * FROM credits WHERE done=0 AND next_at<=?', now)) {
        const a = db.get('SELECT * FROM accounts WHERE id=?', c.account_id), wait = () => db.run('UPDATE credits SET next_at=? WHERE sub=?', now + 3600000, c.sub);
        if (a.polar_subscription_id !== c.sub || a.plan_status === 'none') { db.run('UPDATE credits SET done=1 WHERE sub=?', c.sub); continue; }
        try {
          const until = await app.billing.later(a, { from: c.from_end, until: c.until }, (end) => end + c.add_ms, (from, to) => db.run('UPDATE credits SET from_end=?, until=? WHERE sub=?', from, to, c.sub));
          if (until) db.run('UPDATE credits SET done=1 WHERE sub=?', c.sub); else wait();
        } catch (e) { app.log('polar_failed', { error: e.message }); wait(); }
      }
    },
    // Once a minute: the next plan begins, and people hear in time that theirs ends. Somebody who pays by card as well needs no reminder.
    work() {
      const now = app.now();
      // After the clock of the server jumped, nobody is told that a plan ends. The plan itself goes by the clock, and the news comes when two days have passed.
      if (app.jobs.unsure()) return;
      for (const { id } of db.all('SELECT id FROM accounts WHERE hand_plan IS NOT NULL AND hand_told<3 AND hand_until<=?', now + SOON * DAY)) db.tx(() => {
        self.settle(id);
        const a = db.get('SELECT * FROM accounts WHERE id=?', id), left = a.hand_until - now, level = left <= 0 ? 3 : left <= DAY ? 2 : left <= SOON * DAY ? 1 : 0;
        // Somebody who has sent a payment for more time hears of that one first.
        if (!level || a.hand_told >= level || self.then(id) || app.transfers.waiting(id)) return;
        db.run('UPDATE accounts SET hand_told=? WHERE id=?', level, id);
        if (a.plan_status !== 'none' || a.free || a.is_system || now - a.hand_until > SOON * DAY) return;
        const day = showDay(a.hand_until, 'UTC'), name = PLANS[a.hand_plan].name, free = self.free(id), sold = app.sale.on(a.hand_plan), pay = !free && app.transfers.open && !app.billing.ready() && app.transfers.plans().includes(a.hand_plan);
        withLang(a.lang, () => app.mail({ to: a.email, replyTo: config.supportEmail || null, subject: level === 3 ? T`Your ${name} plan has ended` : T`Your ${name} plan ends on ${showDay(a.hand_until, 'UTC')}`,
          body: [...(level < 3 ? monthLines(app, a) : []), level === 3 ? T('Your chat still takes questions, but it passes each one to you instead of answering. Customers can\'t send orders or ask for a day, and planned posts don\'t go out.') : T('After that, your chat still takes questions, but it passes each one to you instead of answering. Customers can\'t send orders or ask for a day, and planned posts don\'t go out.'),
            // A plan that is not sold any more is not offered again, and a card is named only where one works.
            !sold && T`The ${name} plan is not on sale any more.`, ...(app.paying.open() || free || !sold ? app.paying.lines(a) : [config.supportEmail ? T`To go on, pay the same way as before and write to ${config.supportEmail}.` : T('To go on, pay the same way as before.')]),
            !app.paying.open() ? T('See your plan:') : free || !sold ? T('To go on, pick a plan:') : app.transfers.open && !app.paying.card() ? T('To go on, pay by telebirr or bank on this page:') : app.transfers.open ? T('To go on, pay by telebirr or bank on this page. If you can pay by card, you find that there too:') : config.supportEmail ? T`To go on, pay the same way as before and write to ${config.supportEmail}. You can also pay by card:` : T('To go on, pay the same way as before. You can also pay by card:'), `${config.baseUrl}/app/billing${pay ? `/transfer?plan=${a.hand_plan}&months=1` : ''}`].filter(Boolean).join('\n\n') }));
        if (level === 1 && !free) for (const to of config.adminEmails) app.mail({ to, subject: `${a.email}: the plan ends on ${day}`, body: `${a.email} has ${name}, paid another way, until ${day}. They got a reminder. ${app.transfers.open ? 'When they pay again on their page, you hear of it. If they pay you in another way, add it here:' : 'When they have paid again, add it here:'}\n\n${config.baseUrl}/admin/account/${a.id}` });
      });
    },
  };
  return self;
}
