// Paying for this app by telebirr or bank transfer. The app's owner writes on Admin where the money goes and what each plan costs in birr.
// A customer sends the number of their payment. The app can't look into any account, so no plan starts before the app's owner says that the money came.
import { PAID, PLANS } from './plans.js';
import { MOST, percent } from './sale.js';
import { onAccount, readRef } from './getpaid.js';
import { T, withLang } from './i18n.js';
import { showPrice } from './products.js';
import { showDay } from './time.js';
import { hmac, safeEqual } from './crypto.js';
import { withoutLinks } from './guard.js';

const DAY = 24 * 3600000, QUOTE_DAYS = 30, MOST_A_DAY = 5;
export const TERMS = [1, 3, 6, 12];
export const CURRENCY = 'ETB';
const EMPTY = { on: false, ways: null, price: {}, rate: 0, tax: '' };
export function transfers(app) {
  const { db, config } = app;
  const row = (id) => (/^\d{1,15}$/.test(String(id)) ? db.get('SELECT t.*, a.email FROM transfers t LEFT JOIN accounts a ON a.id=t.account_id WHERE t.id=?', Number(id)) : null);
  const rank = (k) => PAID.indexOf(k);
  // The days that are left of a smaller plan at a moment, or nothing. What was paid after `known`, when the amount was shown, was not taken off it, so it is left alone.
  const smaller = (id, plan, at, known) => { const l = app.hands.left(id, CURRENCY, at, known); return l && rank(l.plan) < rank(plan) ? l : null; };
  const self = {
    get: () => { try { return { ...EMPTY, ...JSON.parse(db.get("SELECT value FROM settings WHERE name='transfer'")?.value) }; } catch { return { ...EMPTY }; } },
    save: (v) => db.run("INSERT INTO settings(name,value) VALUES('transfer',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", JSON.stringify({ on: !!v.on, ways: v.ways, price: v.price, rate: v.rate, tax: v.tax || '' })),
    // What part of the price in birr the AI of a plan costs at full use, with the dollar as the app's owner wrote it. Null when it is not known.
    share(k, v = self.get()) { const m = app.sale.month(k); return m && v.rate > 0 && v.price[k] > 0 ? ((m.full / 1e6) * v.rate) / (v.price[k] / 100) : null; },
    // Why a plan can't be paid this way, in plain words, or ''.
    problem(k, v = self.get()) {
      if (!v.price[k]) return 'It has no price in birr.';
      if (!app.sale.on(k)) return `${PLANS[k].name} is not on sale. Switch it on under "Plans for sale" first.`;
      const no = app.sale.problem(k); if (no) return no;
      const s = self.share(k, v); if (s === null) return 'Write what one US dollar costs in birr, so that the app can compare the price with what the AI costs.';
      return s > MOST ? `This price is too low: at full use, the AI takes ${percent(s)} of it. It has to be ${percent(MOST)} or less.` : '';
    },
    // The plans that can be paid this way now.
    plans: (v = self.get()) => (v.on && onAccount(v.ways) ? PAID.filter((k) => !self.problem(k, v)) : []),
    // Why this account can't pay this way now: 'off', 'card' or 'free'.
    closed: (a) => (a.is_system || a.free ? 'free' : a.plan_status !== 'none' ? 'card' : !self.plans().length ? 'off' : ''),
    get open() { return self.plans().length > 0; },
    // A larger plan can take the place of the one that runs now. What is left of that one is taken off the price. Null when there is no smaller plan to
    // change from. `no` says why it can't be: 'unclear' (what was paid is not known in birr) or 'much' (more is left than the new time costs).
    // The amount is a whole number of birr, rounded for the customer. A smaller plan always comes after the larger one, so nobody gains by going up and down.
    change(a, plan, months, v = self.get()) {
      const l = app.hands.left(a.id, CURRENCY); if (!l || a.plan_status !== 'none' || !v.price[plan] || rank(l.plan) >= rank(plan)) return null;
      const total = v.price[plan] * months, pay = Math.floor((total - l.worth) / 100) * 100;
      return { from: l.plan, days: l.days, worth: l.worth, free: l.free, total, pay, no: l.unclear ? 'unclear' : pay < 100 ? 'much' : '' };
    },
    // The next larger plan that this account can change to now, or nothing.
    larger: (a) => (self.closed(a) ? null : self.plans().find((k) => self.change(a, k, 1)) || null),
    // How far ahead somebody may pay.
    tooFar: (a) => app.hands.paidUntil(a.id) - app.now() > 366 * DAY,
    waiting: (id) => db.get("SELECT * FROM transfers WHERE account_id=? AND status='waiting'", id),
    last: (id) => db.get('SELECT * FROM transfers WHERE account_id=? ORDER BY id DESC', id),
    data: (id) => db.all('SELECT * FROM transfers WHERE account_id=? ORDER BY id', id).map((r) => ({ plan: r.plan, months: r.months, amount: r.amount / 100, currency: r.currency, number: r.ref, state: r.status, sent: r.made_at })),
    count: () => db.get("SELECT count(*) n FROM transfers WHERE status='waiting'").n,
    list: (status) => db.all(`SELECT t.*, a.email, a.tester, a.plan_status, a.free FROM transfers t LEFT JOIN accounts a ON a.id=t.account_id WHERE t.status${status === 'waiting' ? "='waiting' ORDER BY t.id" : "!='waiting' ORDER BY t.done_at DESC, t.id DESC"} LIMIT 60`),
    row,
    // The other payments that were sent with the same number, or with one that holds it. A payment counts once.
    same: (t) => (t.ref_key ? db.all("SELECT t.*, a.email FROM transfers t LEFT JOIN accounts a ON a.id=t.account_id WHERE t.id!=? AND (t.ref_mark=? OR (t.ref_key!='' AND (instr(t.ref_key,?)>0 OR instr(?,t.ref_key)>0))) ORDER BY t.id", t.id, t.ref_mark, t.ref_key, t.ref_key) : []),
    // What stood on the page when somebody paid: the plan, the months and the amount. It holds for a month, also when the price has changed or
    // this way was switched off meanwhile. Nobody who paid what they were told is turned away.
    // `credit` stands in it when a larger plan takes the place of the one that runs: what the days that were left were worth.
    quote(a, plan, months, sum, credit = null) { const v = `${plan}.${months}.${sum}.${app.now().toString(36)}${credit === null ? '' : `.n${credit}`}`; return `${v}.${hmac(config.secret, 'transfer', `${a.id}.${v}`)}`; },
    readQuote(a, text) {
      const m = /^(([a-z]+)\.(\d{1,2})\.(\d{1,15})\.([a-z\d]{1,12})(?:\.n(\d{1,15}))?)\.([\w-]{20,80})$/.exec(String(text || '')); if (!m || !safeEqual(m[7], hmac(config.secret, 'transfer', `${a.id}.${m[1]}`)) || !PAID.includes(m[2])) return null;
      const at = parseInt(m[5], 36), now = app.now(); return at > now - QUOTE_DAYS * DAY && at <= now + 60000 ? { plan: m[2], months: Number(m[3]), sum: Number(m[4]), at, credit: m[6] === undefined ? null : Number(m[6]) } : null;
    },
    // Does the page of now still show the amount of this quote?
    stands(a, q) { const v = self.get(); return (q.credit === null ? (v.price[q.plan] || 0) * q.months : self.change(a, q.plan, q.months, v)?.pay) === q.sum; },
    // The number as telebirr and the banks write it: letters a to z and digits.
    readRef(v) { const r = readRef(v, [self.get().ways?.telebirr?.number]); return r.error || /^[a-z\d][a-z\d /_-]*$/i.test(r.ref) ? r : { error: 'badRef' }; },
    // Returns the new row, or { error }.
    send(a, { quote, ref }) {
      const q = self.readQuote(a, quote); if (!q) return { error: 'old' };
      const r = self.readRef(ref); if (r.error) return { error: r.error };
      return db.tx(() => {
        if (self.waiting(a.id)) return { error: 'waits' };
        // Said out loud, so that no payment gets lost in silence.
        if (db.get("SELECT count(*) n FROM transfers WHERE account_id=? AND status IN ('back','refused') AND made_at>?", a.id, app.now() - DAY).n >= MOST_A_DAY) return { error: 'often' };
        // The amount that was shown holds here too. But whoever sends the number more than a day later has used up some of the days that were taken off the
        // price, so the new plan ends earlier by what they were worth. Without that, a page from the first day would give a month away on the last one.
        const now = app.now(), l = q.credit === null ? null : smaller(a.id, q.plan, now, q.at), swap = l ? l.ids.join() : '', then = smaller(a.id, q.plan, now - q.at < DAY ? q.at : now, q.at), less = Math.max(0, (q.credit || 0) - (then && !then.unclear ? then.worth : 0));
        const k = self.key(r.ref), id = Number(db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,ref,ref_key,ref_mark,status,made_at,credit,less,swap) VALUES(?,?,?,?,?,?,?,?,'waiting',?,?,?,?)", a.id, q.plan, q.months, q.sum, CURRENCY, r.ref, k, self.mark(k), now, q.credit || 0, less, swap).lastInsertRowid);
        self.tell(row(id));
        return row(id);
      });
    },
    mark: (key) => hmac(config.secret, 'transfer-ref', key),
    // Two people write the same number in different ways: small letters, spaces, lines.
    key: (ref) => ref.toUpperCase().replace(/[^A-Z\d]/g, ''),
    // A number with a mistake in it can be put right while the payment waits.
    correct(a, ref) {
      const t = self.waiting(a.id), r = self.readRef(ref); if (!t) return { error: 'gone' };
      if (r.error) return { error: r.error };
      if (r.ref !== t.ref) db.tx(() => { db.run("UPDATE transfers SET ref=?, ref_key=?, ref_mark=? WHERE id=? AND status='waiting'", r.ref, self.key(r.ref), self.mark(self.key(r.ref)), t.id); self.tell(row(t.id), true); });
      return row(t.id);
    },
    back: (a) => db.run("UPDATE transfers SET status='back', done_at=? WHERE account_id=? AND status='waiting'", app.now(), a.id).changes > 0,
    // The app's owner hears of each payment, by email and in their own Telegram, and of a few corrections a day. The page always shows the newest number.
    tell(t, changed) {
      if (changed && !app.limiter.ok(`transfer:${t.account_id}`, MOST_A_DAY, DAY)) return;
      const title = (db.get('SELECT tester FROM accounts WHERE id=?', t.account_id)?.tester === 1 ? 'Test account: ' : '') + (changed ? `${t.email} corrected the number of a payment` : `${t.email} says they paid ${showPrice(t.amount, t.currency)}`), link = `${config.baseUrl}/admin/transfers`;
      // A shop can be called anything, so no name becomes a link in this email.
      const shops = db.all('SELECT name FROM shops WHERE account_id=? ORDER BY id LIMIT 3', t.account_id).map((s) => withoutLinks(s.name.replace(/\s+/g, ' '), '…')).join(', ');
      const text = `${PLANS[t.plan].name}, ${t.months} ${t.months === 1 ? 'month' : 'months'}, ${showPrice(t.amount, t.currency)}.${t.swap ? ` It takes the place of the plan that they have now, and ${showPrice(t.credit, t.currency)} of that one were taken off the price.` : ''}${shops ? `\nShop: ${shops}` : ''}\nThe number of the payment: ${t.ref}\n\nLook into your telebirr or bank account first. When the money is there, press "Received". The plan starts then, and not before.`;
      for (const to of config.adminEmails) app.mail({ to, subject: `${config.appName}: ${title}`, body: `${text}\n\n${link}` });
      const bot = app.setup.get().alertBot; if (bot?.chat && !app.held()) db.after(() => { if (!app.closed) app.alerts.send(bot, `${title}\n\n${text}\n\n${link}`); });
    },
    // "Received". The plan starts, and what was paid is written down like every plan that is paid another way.
    // `ref` is the number that stood on the page. When the customer has corrected it since, nothing is decided about the new one.
    async received(id, ref) {
      let t = row(id); if (!t || t.status !== 'waiting') return { error: 'gone' };
      if (t.ref !== ref) return { error: 'changed' };
      let a = t.account_id && db.get('SELECT * FROM accounts WHERE id=?', t.account_id); if (!a) return { error: 'left' };
      // A payment by card may be on its way here right now.
      await app.billing.catchUp(a);
      a = db.get('SELECT * FROM accounts WHERE id=?', t.account_id); if (!a) return { error: 'left' };
      if (a.plan_status !== 'none') return { error: 'card' };
      if (a.free) return { error: 'free' };
      return db.tx(() => {
        t = row(id); if (t.status !== 'waiting') return { error: 'gone' };
        if (t.ref !== ref) return { error: 'changed' };
        // A plan that was taken away as a mistake since then, or ended by hand, is worth nothing any more.
        const swap = t.swap ? t.swap.split(',').map(Number) : [], gone = swap.map((x) => app.hands.get(a.id, x)).filter((r) => r && (r.removed_at || r.ended_at)).reduce((n, r) => n + app.hands.worth(r, t.made_at).worth, 0);
        app.hands.give(a, { plan: t.plan, months: t.months, amount: t.amount, currency: t.currency, note: `Payment ${t.ref}`, once: `transfer-${t.id}`, swap, credit: t.credit, less: Math.min(t.credit, t.less + gone) });
        db.run("UPDATE transfers SET status='received', done_at=? WHERE id=?", app.now(), t.id);
        return row(id);
      });
    },
    // "Not there": the customer gets an email, and can send the right number. "No plan": the money came, but the customer has a plan already.
    close(id, ref, status) {
      const t = row(id); if (!t || t.status !== 'waiting') return { error: 'gone' };
      if (t.ref !== ref) return { error: 'changed' };
      db.tx(() => {
        db.run('UPDATE transfers SET status=?, done_at=? WHERE id=?', status, app.now(), t.id);
        const a = t.account_id && db.get('SELECT * FROM accounts WHERE id=?', t.account_id), help = config.supportEmail;
        if (a) withLang(a.lang, () => app.mail({ to: a.email, replyTo: help || null, subject: status === 'refused' ? T('We could not find your payment') : T('We have your payment'), body: (status === 'refused'
          ? [T`You sent us the number ${t.ref} for a payment of ${showPrice(t.amount, t.currency, a.lang)}. We looked, and we could not find it.`, T('Please compare the number with the message from telebirr or your bank, and send it again:'), `${config.baseUrl}/app/billing/transfer`, help ? T`If the money left your account, write to ${help}, and we look together.` : '']
          : [T`We have your payment of ${showPrice(t.amount, t.currency, a.lang)} with the number ${t.ref}. No plan was added for it, because you have another plan already.`, help ? T`Write to ${help}, and we settle it together.` : T('We will write to you about it.')]).filter(Boolean).join('\n\n') }));
      });
      return row(id);
    },
    // Once a minute: a payment that waits for more than a day is told again, once.
    work() {
      const now = app.now(), old = db.all("SELECT * FROM transfers WHERE status='waiting' AND nudged_at IS NULL AND made_at<?", now - DAY);
      if (old.length) { for (const t of old) db.run('UPDATE transfers SET nudged_at=? WHERE id=?', now, t.id); app.alerts.raise('transfer', `${self.count()} waiting, the oldest since ${showDay(Math.min(...old.map((t) => t.made_at)), 'UTC')}`); }
      if (!db.get("SELECT 1 FROM transfers WHERE status='waiting' AND nudged_at IS NOT NULL")) app.alerts.close('transfer');
    },
    // What the page of an account says: the state of the payment that was sent last, as long as it matters.
    state(a) {
      const t = self.last(a.id); if (!t || t.status === 'waiting') return t || null;
      return t.status === 'refused' && app.now() - t.done_at < 30 * DAY && !db.get('SELECT 1 FROM hand_plans WHERE account_id=? AND created_at>? AND removed_at IS NULL', a.id, t.done_at) ? t : null;
    },
    // When a payment of now would begin to count: at once, or after the plan that runs.
    begins: (a) => Math.max(0, ...app.hands.all(a.id).filter((r) => !r.ended_at && !r.removed_at && r.ends_at > app.now()).map((r) => r.ends_at)),
  };
  return self;
}
