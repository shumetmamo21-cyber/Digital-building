// The numbers that matter for the app's owner. Only sums for each day are kept: no address, no cookie, no list of who came.
// A visit is a page that somebody opens from outside, so the next pages they look at don't count again.
import { PAID, dayKey, entitlement, monthlyOf } from './plans.js';

const DAY = 24 * 3600000;
export const ROBOT = /(?<!cu)bot\b|(?<!cu)bot[/;_-]|crawl|spider|slurp|preview|externalhit|curl|wget|python|java\/|go-http|headless|lighthouse|monitor|uptime|scan|fetch|axios|okhttp/i;
export const GROUPS = { front: 'Front page', kinds: 'Pages for each kind of shop', prices: 'Prices', help: 'Help', other: 'Other pages' };
const groupOf = (p) => (p === '/' ? 'front' : p.startsWith('/for') ? 'kinds' : p === '/pricing' ? 'prices' : p.startsWith('/guides') ? 'help' : 'other');
export function numbers(app) {
  const { db, config } = app;
  const today = () => dayKey(app.now());
  // Real customers only: no test accounts, no practice money, not the app's owner.
  const real = (a) => !a.is_system && !a.free && a.tester !== 1 && !config.adminEmails.includes(a.email);
  const handNow = (id, now) => db.all("SELECT plan, months, amount+credit amount, currency FROM hand_plans WHERE account_id=? AND removed_at IS NULL AND ended_at IS NULL AND reason='paid' AND amount>0 AND starts_at<=? AND ends_at>?", id, now, now);
  const pays = (a, now) => (a.plan_status !== 'none' && PAID.includes(a.plan) && a.polar_scope !== 'sandbox') || handNow(a.id, now).length > 0;
  const self = {
    add(what, n = 1, day = today()) { db.run('INSERT INTO counts(day,what,n) VALUES(?,?,?) ON CONFLICT(day,what) DO UPDATE SET n=n+excluded.n', day, what, n); },
    set(what, n, day = today()) { db.run('INSERT INTO counts(day,what,n) VALUES(?,?,?) ON CONFLICT(day,what) DO UPDATE SET n=excluded.n', day, what, n); },
    // Called for each page of the website.
    visit(ctx) {
      const h = ctx.req.headers;
      if (ctx.req.method !== 'GET' || ctx.account || !h['user-agent'] || ROBOT.test(h['user-agent']) || /prefetch|prerender/.test(`${h['sec-purpose']} ${h.purpose}`)) return;
      if (h['sec-fetch-dest'] && h['sec-fetch-dest'] !== 'document') return;
      try { if (h.referer && new URL(h.referer).origin === new URL(ctx.base).origin) return; } catch { /* not an address, so not ours */ }
      // The database may be busy or full. A page is never lost because of a count.
      try { self.add('visit'); self.add(`visit:${groupOf(ctx.path)}`); } catch (e) { app.log('count_failed', { error: e.message }); }
    },
    // What comes in for one month now: by card in dollars, and paid another way in each currency, spread over the months it is for.
    income() {
      const now = app.now(), sums = { USD: 0 }, plans = {}; let customers = 0;
      for (const a of db.all("SELECT * FROM accounts WHERE is_system=0 AND (plan_status!='none' OR hand_until>?)", now)) {
        if (!real(a) || !pays(a, now)) continue;
        customers++;
        // Somebody whose card failed for more than a week has no plan that runs, and still counts as a customer of it, as long as Polar tries again.
        const key = entitlement(a, now).key, k = PAID.includes(key) ? key : a.plan; plans[k] = (plans[k] || 0) + 1;
        if (a.plan_status !== 'none' && PAID.includes(a.plan) && a.polar_scope !== 'sandbox') sums.USD += monthlyOf(a.plan, a.plan_every) * 100;
        for (const r of handNow(a.id, now)) sums[r.currency] = (sums[r.currency] || 0) + r.amount / r.months;
      }
      const list = Object.entries(sums).map(([currency, v]) => ({ currency, n: Math.round(v) })).filter((r) => r.n > 0);
      return { customers, list, plans };
    },
    // Somebody who is not the owner wrote to this shop for the first time.
    live(shop) {
      if (!db.run('UPDATE shops SET live_at=? WHERE id=? AND live_at IS NULL', app.now(), shop.id).changes) return;
      const a = db.get('SELECT * FROM accounts WHERE id=?', shop.account_id);
      if (a && real(a)) self.add('live');
    },
    // The first payment of a customer. It also counts for the day they signed up, to see how many trials lead to one.
    paid(a) { db.run('UPDATE accounts SET pays_now=1, paid_since=? WHERE id=?', app.now(), a.id); self.add('paid'); self.add('converted', 1, dayKey(a.verified_at || a.created_at)); },
    unpaid(a) { self.add('paid', -1, dayKey(a.paid_at)); self.add('converted', -1, dayKey(a.verified_at || a.created_at)); },
    // An account that is deleted while it pays is a loss too.
    gone(a) { if (db.get('SELECT pays_now FROM accounts WHERE id=?', a.id)?.pays_now) self.add('lost'); },
    // Who stopped paying, who came back, and today's income. Safe to run as often as one likes.
    work() {
      const now = app.now();
      db.tx(() => {
        // After the clock of the server jumped, it may only look as if a plan had ended.
        if (!app.jobs?.unsure()) for (const a of db.all('SELECT * FROM accounts WHERE paid_at IS NOT NULL')) {
          const p = pays(a, now) ? 1 : 0;
          if (p === a.pays_now || !real(a)) continue;
          db.run('UPDATE accounts SET pays_now=?, paid_since=? WHERE id=?', p, p ? now : null, a.id);
          self.add(p ? 'back' : 'lost');
        }
        const { customers, list } = self.income();
        self.set('customers', customers);
        db.run("UPDATE counts SET n=0 WHERE day=? AND what LIKE 'income:%'", today());
        for (const r of list) self.set(`income:${r.currency}`, r.n);
      });
    },
    // What was counted for days that have not come yet, because the clock was ahead, happened today. Who pays now is looked up anew.
    unstick() {
      const day = today();
      db.run("DELETE FROM counts WHERE day>? AND (what='customers' OR what LIKE 'income:%')", day);
      for (const r of db.all('SELECT what, sum(n) n FROM counts WHERE day>? GROUP BY what', day)) self.add(r.what, r.n, day);
      db.run('DELETE FROM counts WHERE day>?', day);
      const s = db.get('SELECT count(*) k, sum(cost_micro) c, sum(calls) n, sum(failures) f, sum(free_micro) u FROM spend WHERE day>?', day);
      if (s.k) db.run('INSERT INTO spend(day,cost_micro,calls,failures,free_micro) VALUES(?,?,?,?,?) ON CONFLICT(day) DO UPDATE SET cost_micro=cost_micro+excluded.cost_micro, calls=calls+excluded.calls, failures=failures+excluded.failures, free_micro=free_micro+excluded.free_micro', day, s.c, s.n, s.f, s.u);
      db.run('DELETE FROM spend WHERE day>?', day);
    },
    // The sums for some days, both ends included.
    sum(from, to) {
      const o = Object.fromEntries(db.all('SELECT what, sum(n) n FROM counts WHERE day>=? AND day<=? GROUP BY what', from, to).map((r) => [r.what, r.n]));
      // The answers of a rehearsal were added up like all others. They are taken off here, and for good when it ends.
      for (const r of app.rehearsal?.counted() || []) if (r.day >= from && r.day <= to && o[r.what]) { o[r.what] -= r.n; if (o[r.what] <= 0) delete o[r.what]; }
      o.ai = db.get('SELECT coalesce(sum(cost_micro),0) n FROM spend WHERE day>=? AND day<=?', from, to).n;
      return o;
    },
    last: (days, back = 0) => self.sum(dayKey(app.now() - (days * (back + 1) - 1) * DAY), dayKey(app.now() - days * back * DAY)),
    // Each month with its sums, the newest first. Income and customers are the ones of its last day.
    months(most = 12) {
      const list = db.all('SELECT DISTINCT substr(day,1,7) m FROM (SELECT day FROM counts UNION SELECT day FROM spend) ORDER BY m DESC LIMIT ?', most).map((r) => r.m);
      return list.map((m) => {
        const end = db.get("SELECT max(day) d FROM counts WHERE what='customers' AND day LIKE ?", `${m}-%`)?.d;
        return { month: m, ...self.sum(`${m}-01`, `${m}-31`), customers: end ? db.get("SELECT n FROM counts WHERE what='customers' AND day=?", end).n : null, income: end ? db.all("SELECT substr(what,8) currency, n FROM counts WHERE what LIKE 'income:%' AND day=? AND n>0 ORDER BY what", end) : [] };
      });
    },
  };
  return self;
}
