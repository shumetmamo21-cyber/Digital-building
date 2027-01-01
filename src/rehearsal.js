// The rehearsal: the app's owner plays a shop owner and a customer once, from signing up to renewing a plan, with an account made only for that. Each step is
// ticked by what stands in the database, never by a press. The account is a test account (testers.js), so it counts in no number. Its address is made up and
// leads nowhere: what the app writes to it goes to the owner who began the rehearsal, and to nobody else. Afterwards all of it is deleted, after a day by itself.
import { HttpError } from './http.js';
import { hmac, randomToken, safeEqual } from './crypto.js';
import { removeAccount } from './remove.js';

export const LASTS = 24 * 3600000, MADE_UP = '@rehearsal.invalid';
export const STEPS = ['signup', 'shop', 'ask', 'order', 'confirm', 'pay', 'renew'];
export function rehearsal(app) {
  const { db, config } = app;
  const row = () => db.get('SELECT * FROM rehearsals WHERE ended_at IS NULL ORDER BY id DESC'), done = (r) => { try { return JSON.parse(r.done); } catch { return {}; } };
  const token = (r) => hmac(config.secret, 'rehearsal', `${r.id}.${r.email}`);
  const self = {
    now: row,
    link: (r) => `${config.baseUrl}/signup?invite=${token(r)}`,
    // Why it can't begin, in plain words with what to do, or ''.
    problem: () => (app.held() ? 'Say on Admin first that this is your real app, because emails wait until then.' : config.email.provider === 'none' ? 'Connect email first, because signing up needs a link that comes by email.' : ''),
    start(admin) {
      const no = self.problem(); if (no) throw new HttpError(422, no);
      return db.tx(() => row() || (db.run('INSERT INTO rehearsals(admin,email,started_at) VALUES(?,?,?)', admin.email, `rehearsal-${randomToken(6).replace(/[-_]/g, 'x').toLowerCase()}${MADE_UP}`, app.now()), row()));
    },
    // The private link of the one that runs, as long as nobody signed up with it. It works also while the app is open.
    find(t) { const r = row(); return r && !r.account_id && app.now() - r.started_at < LASTS && /^[\w-]{20,100}$/.test(t || '') && safeEqual(t, token(r)) ? { rehearsal: true, id: r.id, email: r.email } : null; },
    // In the same step that makes the account. Two people with one link never make two.
    use(invite, accountId) {
      if (!db.run('UPDATE rehearsals SET account_id=? WHERE id=? AND account_id IS NULL AND ended_at IS NULL AND email=(SELECT email FROM accounts WHERE id=?)', accountId, invite.id, accountId).changes) throw new HttpError(403, 'This link was already used, or it has ended. Ask for a new one.');
      db.run('UPDATE accounts SET tester=1 WHERE id=?', accountId);
    },
    // Whether an account belongs to a rehearsal. Nothing but this one is ever touched here.
    account: (r = row()) => (r?.account_id ? db.get('SELECT * FROM accounts WHERE id=? AND tester=1 AND email=?', r.account_id, r.email) : null),
    // The address that the payment company gets. It takes no made-up one, so it is the one of the owner with a mark in it. Everybody else has their own.
    mailbox: (a) => { if (!a.email.endsWith(MADE_UP)) return a.email; const r = row(), [name, host] = (r?.admin || config.adminEmails[0] || a.email).split('@'); return `${name}+${a.email.slice(0, -MADE_UP.length)}@${host}`; },
    // What its chats added to the sums of the app so far, by day: answers, questions that were passed on, and answers that somebody marked as wrong.
    counted(r = row()) {
      const a = self.account(r); if (!a) return [];
      return db.all("SELECT date(m.created_at/1000,'unixepoch') day, x.what, count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id JOIN shops s ON s.id=c.shop_id JOIN (SELECT 'answered' what UNION SELECT 'passed' UNION SELECT 'wrong') x ON (x.what='answered' AND m.status IN ('answered','partial')) OR (x.what='passed' AND m.status='passed') OR (x.what='wrong' AND m.helpful=0) WHERE s.account_id=? AND c.is_test=0 AND m.role='bot' GROUP BY 1, 2", a.id);
    },
    // Whoever is typed in as the customer of a rehearsal gets nothing. Such an email goes to the owner who began, who plays the customer too.
    guest(shopId, m) {
      if (!shopId && !String(m.replyTo || '').endsWith(MADE_UP)) return m;
      const r = row(), a = self.account(r); if (!a || (shopId && !db.get('SELECT 1 FROM shops WHERE id=? AND account_id=?', shopId, a.id)) || (!shopId && m.replyTo !== a.email)) return m;
      const to = config.adminEmails.includes(r.admin) ? r.admin : app.alerts.admins()[0]; return { ...m, to: to || a.email, replyTo: null };
    },
    // Right before an email leaves: one for the made-up address goes to the owner who began. When that is over, it goes nowhere.
    mail(m) {
      if (!String(m.to_addr).endsWith(MADE_UP)) return m;
      // The owner may have another address by now.
      const r = row(), to = r && (config.adminEmails.includes(r.admin) ? r.admin : app.alerts.admins()[0]); return to && r.email === m.to_addr ? { ...m, to_addr: to, subject: `Rehearsal: ${m.subject}`.slice(0, 200), off_url: null } : null;
    },
    // What has really happened so far. `facts`, `goods` and `asks` say what is still missing in the shop, and `sent` that a payment waits.
    state(r = row()) {
      if (!r) return null;
      const was = done(r), a = self.account(r), n = (sql, ...v) => db.get(sql, ...v).n, id = a?.id || 0, now = app.now(), is = {};
      const shop = id ? db.get('SELECT * FROM shops WHERE account_id=? ORDER BY id', id) : null, shops = 'SELECT id FROM shops WHERE account_id=?';
      const more = {
        shop, made: !!a, facts: n(`SELECT count(*) n FROM facts WHERE kind_id IS NULL AND shop_id IN (${shops})`, id), goods: n(`SELECT count(*) n FROM products WHERE shop_id IN (${shops})`, id), asks: !!db.get(`SELECT 1 FROM shops WHERE account_id=? AND instr(','||asks||',',',order,')>0`, id),
        asked: n(`SELECT count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.is_test=0 AND m.role='visitor' AND c.shop_id IN (${shops})`, id), sent: id ? app.transfers.waiting(id) || null : null,
      };
      is.signup = !!a?.verified_at; is.shop = !!shop && more.facts > 0 && more.goods > 0 && more.asks;
      is.ask = n(`SELECT count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial') AND c.shop_id IN (${shops})`, id) > 0;
      // Only what came through the chat is a request of a customer. One that the owner writes down has no chat.
      is.order = n(`SELECT count(*) n FROM orders WHERE chat_id IS NOT NULL AND shop_id IN (${shops})`, id) > 0; is.confirm = n(`SELECT count(*) n FROM orders WHERE chat_id IS NOT NULL AND status IN ('confirmed','done') AND shop_id IN (${shops})`, id) > 0;
      // By telebirr or bank each payment stands there. With practice money at Polar, the plan goes on by itself, and the day of the next payment shows it.
      const paid = id ? app.hands.all(id).filter((x) => x.reason === 'paid' && x.amount > 0 && !x.removed_at).length : 0, card = !!a && a.plan_status !== 'none' && a.polar_scope === 'sandbox';
      is.pay = paid > 0 || card; is.renew = paid > 1 || (card && a.plan_period_end > now && !a.plan_cancels);
      // What happened once stays ticked, also when a request is deleted again.
      const all = { ...was }; let fresh = false; for (const k of STEPS) if (is[k] && !all[k]) { all[k] = now; fresh = true; }
      if (fresh) db.run('UPDATE rehearsals SET done=? WHERE id=? AND ended_at IS NULL', JSON.stringify(all), r.id);
      return { ...more, account: a, done: all, next: STEPS.find((k) => !all[k]) || '', whole: STEPS.every((k) => all[k]), ends: r.started_at + LASTS };
    },
    // Takes away the account with everything in it, and every trace that an account leaves elsewhere, in one step. What stays is when it was and which steps
    // were done. The plan at Polar ends first: when Polar does not answer, nothing is deleted, and it is tried again.
    end(r = row()) {
      if (!r || self.ending) return self.ending;
      self.ending = (async () => {
        self.state(r); const a = self.account(r), wipe = () => {
          if (a) {
            for (const x of self.counted(r)) { db.run('UPDATE counts SET n=max(0,n-?) WHERE day=? AND what=?', x.n, x.day, x.what); db.run('DELETE FROM counts WHERE day=? AND what=? AND n=0', x.day, x.what); }
            for (const t of ['transfers', 'hand_plans']) db.run(`DELETE FROM ${t} WHERE account_id=?`, a.id);
            db.run('DELETE FROM trials WHERE hash=?', app.auth.mailbox(a.email)); db.run('DELETE FROM events WHERE external_id=?', a.external_id);
            db.run('DELETE FROM settings WHERE name IN (?,?,?,?)', `trial_mail_${a.id}`, `trial_over_${a.id}_1`, `trial_over_${a.id}_2`, `polar_odd_${a.id}`);
          }
          db.run('UPDATE rehearsals SET ended_at=?, account_id=NULL, email=?, admin=\'\' WHERE id=?', app.now(), `ended-${r.id}`, r.id);
        };
        if (a) await removeAccount(app, a, wipe); else db.tx(wipe);
      })().finally(() => { self.ending = null; });
      return self.ending;
    },
    // The last one that is over: one in which every step was done, if there was any.
    last() {
      const all = db.all('SELECT * FROM rehearsals WHERE ended_at IS NOT NULL ORDER BY id DESC LIMIT 50').map((r) => { const d = done(r), n = STEPS.filter((k) => d[k]).length; return { at: r.ended_at, n, whole: n === STEPS.length, minutes: Math.max(1, Math.round((Math.max(r.started_at, ...Object.values(d)) - r.started_at) / 60000)) }; });
      return all.find((x) => x.whole) || all[0] || null;
    },
    // Once a minute: what nobody deleted goes by itself after a day.
    async work() {
      const r = row(), now = app.now(); if (!r || now - r.started_at < LASTS || app.jobs.unsure() || now < (self.later || 0)) return;
      self.later = now + 3600000; await self.end(r); self.later = 0;
    },
  };
  return self;
}
