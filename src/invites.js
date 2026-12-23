// A fair invitation: a shop that brings a new shop, which then really pays, gets one free month. It is off until the app's owner
// switches it on. A free month is given by itself only when nothing looks like one person with two accounts. All else waits for the owner.
import { randomToken } from './crypto.js';
import { MOST } from './sale.js';
import { PAID, PLANS, handOf } from './plans.js';
import { addMonths } from './hand.js';
import { isShared } from './webpage.js';
import { showDay } from './time.js';
import { T, later, withLang } from './i18n.js';

const DAY = 24 * 3600000;
// After 35 days, somebody who pays by the month has paid twice, and most refunds are over.
export const WAIT_DAYS = 35, MOST_YEAR = 12, REAL_QUESTIONS = 5;
// Added to the terms by itself while invitations are on. Admin shows it before that.
export const INVITE_TERMS = later('If another shop signs up with your link and has a paid plan for 35 days, you get one free month of your plan, or of the smallest plan if you have none. It must be a real shop that belongs to somebody else, and new here. We look at each case that is not clear, and can say no. You can get at most 12 free months in a year.');
// Why a case waits for the app's owner. Only Admin shows these.
export const SIGNS = {
  site: 'Both shops name the same website.', telegram: 'Both shops use the same Telegram.', name: 'Both shops have the same name.',
  quiet: `Fewer than ${REAL_QUESTIONS} questions came from real visitors of the new shop.`, cost: 'The free month would cost more in AI than your 40% rule allows, because the new shop has a smaller plan.',
};
export function invites(app) {
  const { db, config } = app;
  const get = (name) => db.get('SELECT value FROM settings WHERE name=?', name)?.value;
  const account = (id) => db.get('SELECT * FROM accounts WHERE id=?', id);
  const set = (id, status, why = '') => db.run('UPDATE brought SET status=?, why=?, decided_at=? WHERE id=?', status, why, app.now(), id).changes;
  const allowed = (a) => !!a && !a.is_system && !a.free && !a.tester && !config.adminEmails.includes(a.email);
  // Real money, and still a customer: by card, or paid another way. A free month is no payment.
  const paysNow = (a) => (a.plan_status === 'active' && a.polar_scope !== 'sandbox' ? a.plan : db.get("SELECT plan FROM hand_plans WHERE account_id=? AND removed_at IS NULL AND ended_at IS NULL AND amount>0 AND reason='paid' AND starts_at<=? AND ends_at>?", a.id, app.now(), app.now())?.plan);
  const own = (a) => { const now = app.now(), h = handOf(a, now); return a.plan_status !== 'none' && PAID.includes(a.plan) ? a.plan : h ? a.hand_next || h.key : app.sale.list()[0] || PAID[0]; };
  // The AI of the free month, and of the two months the new shop paid for, against what those two months brought in.
  const share = (theirs, mine) => { const s = [app.sale.share(theirs), app.sale.share(mine)]; return s.includes(null) ? null : (2 * s[0] * PLANS[theirs].price + s[1] * PLANS[mine].price) / (2 * PLANS[theirs].price); };
  const flat = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const traces = (id) => ({
    sites: db.all('SELECT domains, seen_origin FROM shops WHERE account_id=?', id).flatMap((s) => [...JSON.parse(s.domains), String(s.seen_origin || '').replace(/^https?:\/\//, '')]).map((d) => d.toLowerCase().replace(/^www\.|:\d+$/g, '')).filter((d) => d && !isShared(d)),
    telegram: [...db.all("SELECT c.chat_id x FROM channels c JOIN shops s ON s.id=c.shop_id WHERE s.account_id=? AND c.chat_id IS NOT NULL", id), ...db.all('SELECT b.owner_chat x FROM bots b JOIN shops s ON s.id=b.shop_id WHERE s.account_id=? AND b.owner_chat IS NOT NULL', id)].map((r) => String(r.x)),
    names: db.all('SELECT name FROM shops WHERE account_id=?', id).map((s) => flat(s.name)).filter(Boolean),
  });
  const signs = (by, a) => {
    const x = traces(by.id), y = traces(a.id), both = (k) => x[k].some((v) => y[k].includes(v)), plan = paysNow(a), cost = plan && share(plan, own(by));
    const asked = db.get("SELECT count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id JOIN shops s ON s.id=c.shop_id WHERE s.account_id=? AND c.is_test=0 AND m.role='visitor'", a.id).n;
    return [both('sites') && 'site', both('telegram') && 'telegram', both('names') && 'name', asked < REAL_QUESTIONS && 'quiet', (cost === null || cost > MOST + 1e-9) && 'cost'].filter(Boolean);
  };
  let busy = false;
  const self = {
    on: () => get('invites_on') === '1',
    set: (on) => db.run("INSERT INTO settings(name,value) VALUES('invites_on',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", on ? '1' : '0'),
    // Why it can't be switched on, or nothing. A free month may not push the AI cost over the limit.
    problem() {
      const list = app.sale.list();
      if (!list.length) return 'Put a plan on sale first.';
      for (const k of list) { const bad = app.sale.problem(k); if (bad) return bad; if (share(k, k) > MOST + 1e-9) return `A free month of ${PLANS[k].name} would cost too much: together with the two months the new shop paid for, its AI could take ${Math.round(share(k, k) * 100)}% of what came in.`; }
      return '';
    },
    can: (a) => self.on() && allowed(a),
    code(a) {
      if (!a.invite_code) db.run('UPDATE accounts SET invite_code=? WHERE id=? AND invite_code IS NULL', randomToken(8), a.id);
      return account(a.id).invite_code;
    },
    link: (a) => `${config.baseUrl}/?from=${self.code(a)}`,
    // Whose link this is, or nothing. The code never says who it was.
    whose(code) {
      if (!self.on() || !/^[\w-]{6,40}$/.test(code || '')) return null;
      const by = db.get('SELECT * FROM accounts WHERE invite_code=? AND verified_at IS NOT NULL', code);
      return allowed(by) ? by : null;
    },
    // An invitation stays in the links of the website's pages, so it needs no cookie.
    keep(ctx, path) { const c = String(ctx.query.get('from') || '').slice(0, 40); return self.whose(c) ? `${path}?from=${c}` : path; },
    // A new account came with a link. Another address of the same mailbox counts as the same person.
    joined(id, code) {
      const by = self.whose(code), a = by && account(id);
      if (!a || by.id === id || app.auth.mailbox(by.email) === app.auth.mailbox(a.email)) return;
      db.run('INSERT OR IGNORE INTO brought(invited_id,by_id,created_at) VALUES(?,?,?)', id, by.id, app.now());
    },
    // This mailbox had an account before, so it is not a new shop.
    notNew: (id) => db.run('DELETE FROM brought WHERE invited_id=?', id),
    counts: (a) => { const r = db.get("SELECT count(*) joined, coalesce(sum(i.status IN ('waiting','check','earned') AND a.paid_at IS NOT NULL),0) soon, coalesce(sum(i.status='given'),0) given FROM brought i LEFT JOIN accounts a ON a.id=i.invited_id WHERE i.by_id=? AND (i.status!='waiting' OR a.verified_at IS NOT NULL)", a.id); return r; },
    list: () => db.all("SELECT i.*, x.email invited, x.paid_at, b.email by_email FROM brought i LEFT JOIN accounts x ON x.id=i.invited_id JOIN accounts b ON b.id=i.by_id WHERE x.verified_at IS NOT NULL OR i.status!='waiting' ORDER BY (i.status='check') DESC, i.id DESC LIMIT 100"),
    // The app's owner decides a case. A free month that was given stays given.
    decide(id, yes) { return db.run("UPDATE brought SET status=?, decided_at=? WHERE id=? AND status IN ('waiting','check','earned')", yes ? 'earned' : 'refused', app.now(), id).changes; },
    async work() {
      if (busy) return;
      busy = true;
      try {
        const now = app.now();
        // Switched off, nothing new is counted. What somebody earned before that is still given.
        if (self.on()) for (const i of db.all("SELECT i.* FROM brought i JOIN accounts a ON a.id=i.invited_id WHERE i.status='waiting' AND a.paid_at<=?", now - WAIT_DAYS * DAY)) {
          const a = account(i.invited_id), by = account(i.by_id);
          // A card that failed has some days to be put right.
          if (a.plan_status === 'past_due') continue;
          // Somebody who pays another way may be a few weeks late with the next payment.
          if (!paysNow(a)) { if (a.paid_at <= now - 2 * WAIT_DAYS * DAY) set(i.id, 'refused', 'left'); continue; }
          if (!allowed(by)) { set(i.id, 'refused', 'by'); continue; }
          if (db.get("SELECT count(*) n FROM brought WHERE by_id=? AND status IN ('earned','given') AND decided_at>?", by.id, now - 365 * DAY).n >= MOST_YEAR) { set(i.id, 'refused', 'most'); continue; }
          const why = signs(by, a);
          set(i.id, why.length ? 'check' : 'earned', why.join(','));
          if (why.length) for (const to of config.adminEmails) app.mail({ to, subject: 'An invitation waits for you', body: `${by.email} brought ${a.email}, who has paid for ${WAIT_DAYS} days. Please look at it before ${by.email} gets a free month:\n\n${why.map((w) => `- ${SIGNS[w]}`).join('\n')}\n\n${config.baseUrl}/admin/plans#invites` });
        }
        for (const i of db.all("SELECT * FROM brought WHERE status='earned' AND next_at<=? ORDER BY id", now)) {
          try { await self.give(i); } catch (e) {
            app.log('invite_failed', { invite: i.id, error: e.message });
            db.run('UPDATE brought SET next_at=? WHERE id=?', now + 3600000, i.id);
          }
        }
      } finally { busy = false; }
    },
    async give(i) {
      const later = () => db.run('UPDATE brought SET next_at=? WHERE id=?', app.now() + 6 * 3600000, i.id);
      let by = account(i.by_id);
      if (!allowed(by)) return set(i.id, 'refused', 'by');
      if (by.plan_status !== 'none') {
        if (by.polar_scope === 'sandbox') return later();
        by = await app.billing.refresh(by.external_id);
        // Someone who has cancelled, or whose card failed, gets it when that is over.
        if (by.plan_status === 'past_due' || (by.plan_status === 'active' && (by.plan_cancels || !by.plan_period_end))) return later();
      }
      if (by.plan_status === 'active') {
        // The new date is written down first. After a sudden stop, the same date is asked for again, so nobody gets two months.
        let until = i.until;
        if (!until || until < by.plan_period_end) { until = addMonths(by.plan_period_end, 1); db.run('UPDATE brought SET until=? WHERE id=?', until, i.id); }
        if (by.plan_period_end !== until) await app.billing.extend(by, until);
        if (!set(i.id, 'given', i.why)) return;
        withLang(by.lang, () => app.mail({ to: by.email, replyTo: config.supportEmail || null, subject: T('You get one free month'), body: [T('Thank you for bringing another shop. You get one free month.'), T`Your next payment is on ${showDay(until, 'UTC')}, one month later than before.`, `${T('See your plan:')} ${config.baseUrl}/app/billing`].join('\n\n') }));
        return;
      }
      app.hands.give(by, { plan: own(by), months: 1, amount: 0, currency: 'USD', once: `invite-${i.id}`, reason: 'invite' });
      set(i.id, 'given', i.why);
    },
  };
  return self;
}
