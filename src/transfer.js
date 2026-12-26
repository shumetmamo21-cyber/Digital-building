// Paying for this app by telebirr or bank transfer. The app's owner writes on Admin where the money goes and what each plan costs in birr.
// A customer sends the number of their payment. The app can't look into any account, so no plan starts before the app's owner says that the money came.
import { PAID, PLANS } from './plans.js';
import { MOST, percent } from './sale.js';
import { onAccount, readRef } from './getpaid.js';
import { T, withLang } from './i18n.js';
import { showPrice } from './products.js';
import { showDay } from './time.js';

const DAY = 24 * 3600000;
export const TERMS = [1, 3, 6, 12];
export const CURRENCY = 'ETB';
const EMPTY = { on: false, ways: null, price: {}, rate: 0 };
export function transfers(app) {
  const { db, config } = app;
  const row = (id) => (/^\d{1,15}$/.test(String(id)) ? db.get('SELECT t.*, a.email FROM transfers t LEFT JOIN accounts a ON a.id=t.account_id WHERE t.id=?', Number(id)) : null);
  const self = {
    get: () => { try { return { ...EMPTY, ...JSON.parse(db.get("SELECT value FROM settings WHERE name='transfer'")?.value) }; } catch { return { ...EMPTY }; } },
    save: (v) => db.run("INSERT INTO settings(name,value) VALUES('transfer',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", JSON.stringify({ on: !!v.on, ways: v.ways, price: v.price, rate: v.rate })),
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
    // How far ahead somebody may pay.
    tooFar: (a) => app.hands.paidUntil(a.id) - app.now() > 366 * DAY,
    waiting: (id) => db.get("SELECT * FROM transfers WHERE account_id=? AND status='waiting'", id),
    last: (id) => db.get('SELECT * FROM transfers WHERE account_id=? ORDER BY id DESC', id),
    data: (id) => db.all('SELECT * FROM transfers WHERE account_id=? ORDER BY id', id).map((r) => ({ plan: r.plan, months: r.months, amount: r.amount / 100, currency: r.currency, number: r.ref, state: r.status, sent: r.made_at })),
    count: () => db.get("SELECT count(*) n FROM transfers WHERE status='waiting'").n,
    list: (status) => db.all(`SELECT t.*, a.email FROM transfers t LEFT JOIN accounts a ON a.id=t.account_id WHERE t.status${status === 'waiting' ? "='waiting' ORDER BY t.id" : "!='waiting' ORDER BY t.done_at DESC, t.id DESC"} LIMIT 60`),
    row,
    // The other payments that were sent with the same number. A payment counts once.
    same: (t) => (t.ref_key ? db.all('SELECT t.*, a.email FROM transfers t LEFT JOIN accounts a ON a.id=t.account_id WHERE t.ref_key=? AND t.id!=? ORDER BY t.id', t.ref_key, t.id) : []),
    // `seen` is the amount that stood on the page. Returns the new row, or { error }.
    send(a, { plan, months, ref, seen }) {
      const v = self.get(), no = self.closed(a); if (no) return { error: no };
      if (!self.plans(v).includes(plan) || !TERMS.includes(months)) return { error: 'pick' };
      const sum = v.price[plan] * months; if (Number(seen) !== sum) return { error: 'price' };
      const r = readRef(ref); if (r.error) return { error: r.error };
      return db.tx(() => {
        if (self.waiting(a.id)) return { error: 'waits' };
        if (self.tooFar(a)) return { error: 'far' };
        const id = db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,ref,ref_key,status,made_at) VALUES(?,?,?,?,?,?,?,'waiting',?)", a.id, plan, months, sum, CURRENCY, r.ref, self.key(r.ref), app.now()).lastInsertRowid;
        self.tell(row(Number(id)));
        return row(Number(id));
      });
    },
    // Two people write the same number in different ways: small letters, spaces, lines.
    key: (ref) => ref.toUpperCase().replace(/[^\p{L}\d]/gu, ''),
    // A number with a mistake in it can be put right while the payment waits.
    correct(a, ref) {
      const t = self.waiting(a.id), r = readRef(ref); if (!t) return { error: 'gone' };
      if (r.error) return { error: r.error };
      if (r.ref !== t.ref) db.tx(() => { db.run("UPDATE transfers SET ref=?, ref_key=? WHERE id=? AND status='waiting'", r.ref, self.key(r.ref), t.id); self.tell(row(t.id), true); });
      return row(t.id);
    },
    back: (a) => db.run("UPDATE transfers SET status='back', done_at=? WHERE account_id=? AND status='waiting'", app.now(), a.id).changes > 0,
    // The app's owner hears of each one, by email and in their own Telegram. Not more than a few times a day for one account.
    tell(t, changed) {
      if (!app.limiter.ok(`transfer:${t.account_id}`, 6, DAY)) return;
      const title = changed ? `${t.email} corrected the number of a payment` : `${t.email} says they paid ${showPrice(t.amount, t.currency)}`, link = `${config.baseUrl}/admin/transfers`;
      const text = `${PLANS[t.plan].name}, ${t.months} ${t.months === 1 ? 'month' : 'months'}, ${showPrice(t.amount, t.currency)}.\nThe number of the payment: ${t.ref}\n\nLook into your telebirr or bank account first. When the money is there, press "Received". The plan starts then, and not before.`;
      for (const to of config.adminEmails) app.mail({ to, subject: `${config.appName}: ${title}`, body: `${text}\n\n${link}` });
      const bot = app.setup.get().alertBot; if (bot?.chat && !app.held()) app.alerts.send(bot, `${title}\n\n${text}\n\n${link}`);
    },
    // "Received". The plan starts, and what was paid is written down like every plan that is paid another way.
    async received(id) {
      let t = row(id); if (!t || t.status !== 'waiting') return { error: 'gone' };
      let a = t.account_id && db.get('SELECT * FROM accounts WHERE id=?', t.account_id); if (!a) return { error: 'left' };
      // A payment by card may be on its way here right now.
      a = await app.billing.catchUp(a);
      if (a.plan_status !== 'none') return { error: 'card' };
      if (a.free) return { error: 'free' };
      return db.tx(() => {
        t = row(id); if (t.status !== 'waiting') return { error: 'gone' };
        app.hands.give(a, { plan: t.plan, months: t.months, amount: t.amount, currency: t.currency, note: `Payment ${t.ref}`, once: `transfer-${t.id}` });
        db.run("UPDATE transfers SET status='received', done_at=? WHERE id=?", app.now(), t.id);
        return row(id);
      });
    },
    // "Not there". The customer gets an email, and can send the right number.
    refuse(id) {
      const t = row(id); if (!t || t.status !== 'waiting') return { error: 'gone' };
      db.tx(() => {
        db.run("UPDATE transfers SET status='refused', done_at=? WHERE id=?", app.now(), t.id);
        const a = t.account_id && db.get('SELECT * FROM accounts WHERE id=?', t.account_id);
        if (a) withLang(a.lang, () => app.mail({ to: a.email, replyTo: config.supportEmail || null, subject: T('We could not find your payment'), body: [T`You sent us the number ${t.ref} for a payment of ${showPrice(t.amount, t.currency, a.lang)}. We looked, and we could not find it.`, T('Please compare the number with the message from telebirr or your bank, and send it again:'), `${config.baseUrl}/app/billing/transfer`, config.supportEmail ? T`If the money left your account, write to ${config.supportEmail}, and we look together.` : ''].filter(Boolean).join('\n\n') }));
      });
      return row(id);
    },
    // Once a minute: a payment that waits for more than a day is told again, once.
    work() {
      const now = app.now(), old = db.all("SELECT * FROM transfers WHERE status='waiting' AND nudged_at IS NULL AND made_at<?", now - DAY);
      if (old.length) { for (const t of old) db.run('UPDATE transfers SET nudged_at=? WHERE id=?', now, t.id); app.alerts.raise('transfer', `${self.count()} waiting, the oldest since ${showDay(Math.min(...old.map((t) => t.made_at)), 'UTC')}`); }
      if (!db.get("SELECT 1 FROM transfers WHERE status='waiting' AND nudged_at IS NOT NULL")) app.alerts.close('transfer');
    },
    // What the page of an account says: the state of the payment that was sent last, if it still matters.
    state(a) { const t = self.last(a.id); return !t ? null : t.status === 'waiting' ? t : t.status === 'refused' && app.now() - t.done_at < 30 * DAY ? t : null; },
  };
  return self;
}
