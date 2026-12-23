// Which plans can be bought, and what each one can cost in AI. No plan goes on sale before its AI cost at full use is known,
// and is at most 40% of its price.
import { measurePrices, monthOf } from './ai/price.js';
import { PAID, PLANS, monthKey } from './plans.js';

export const MOST = 0.4;
export const percent = (x) => `${Math.round(x * 100)}%`;

export function sale(app) {
  const { db, config } = app;
  const get = (n) => { try { return JSON.parse(db.get('SELECT value FROM settings WHERE name=?', n)?.value); } catch { return null; } };
  const put = (n, v) => db.run('INSERT INTO settings(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value', n, JSON.stringify(v));
  const model = () => `${app.ai.name}/${config.ai.model}`;
  const self = {
    // Growth and Pro start switched off.
    list: () => { const v = get('on_sale') || ['starter']; return PAID.filter((k) => v.includes(k)); },
    on: (k) => self.list().includes(k),
    set: (k, on) => put('on_sale', PAID.filter((x) => (x === k ? on : self.on(x)))),
    // What one account may buy. Testers try every plan, since practice payments move no money.
    offered: (account) => (account?.tester === 1 && app.billing.status().scope === 'sandbox' ? PAID : self.list()),

    // The last cost test, if it was made with the AI and the prices in use now.
    test: () => { const t = get('cost_test'); return t && t.model === model() && t.priceIn === config.ai.priceIn && t.priceOut === config.ai.priceOut ? t : null; },
    lastTest: () => get('cost_test'),
    month: (k) => { const t = self.test(), size = t?.sizes?.[k]; return size ? monthOf(PLANS[k], size) : null; },
    share: (k) => { const m = self.month(k); return m ? m.full / 1e6 / PLANS[k].price : null; },
    // Why a plan can't be on sale, in plain words, or ''.
    problem(k) {
      if (['standin', 'none'].includes(app.ai.name)) return `Connect the AI and run the cost test, to see what ${PLANS[k].name} costs you.`;
      const s = self.share(k);
      if (s === null) return `Run the cost test with the AI you use now, to see what ${PLANS[k].name} costs you.`;
      return s > MOST ? `${PLANS[k].name} costs too much: at full use, its AI takes ${percent(s)} of its price. It has to be ${percent(MOST)} or less.` : '';
    },
    running: false,
    async run() {
      if (self.running) return;
      self.running = true;
      const which = { model: model(), priceIn: config.ai.priceIn, priceOut: config.ai.priceOut };
      try {
        const { sizes, cost } = await measurePrices(app.ai, config.ai);
        if (!app.closed) put('cost_test', { at: app.now(), ...which, sizes, cost });
        return cost;
      } catch (e) {
        if (!app.closed) put('cost_test', { at: app.now(), ...which, error: String(e.message).slice(0, 200), cost: e.spent || 0 });
        return e.spent || 0;
      } finally { self.running = false; }
    },

    // Looked at every minute: an account whose AI cost in this month passed 40% of what it pays. Told once a month for each account.
    check() {
      const month = monthKey(app.now());
      const all = db.all("SELECT a.id, a.email, a.plan, a.cost_told, u.cost_micro cost FROM accounts a JOIN usage u ON u.account_id=a.id AND u.month=? WHERE a.is_system=0 AND a.free=0 AND a.plan_status!='none' AND coalesce(a.polar_scope,'live')='live'", month)
        .filter((a) => PLANS[a.plan]?.price && a.cost > PLANS[a.plan].price * 1e6 * MOST);
      const fresh = all.filter((a) => a.cost_told !== month);
      if (!fresh.length) return;
      for (const a of fresh) db.run('UPDATE accounts SET cost_told=? WHERE id=?', month, a.id);
      // The new ones come first, since the others were told before.
      const names = [...fresh, ...all.filter((a) => a.cost_told === month)];
      app.alerts.raise('costly', names.slice(0, 5).map((a) => `${a.email} (${PLANS[a.plan].name}): $${(a.cost / 1e6).toFixed(2)} of the $${PLANS[a.plan].price} it pays`).join('; ') + (all.length > 5 ? `; and ${all.length - 5} more` : ''));
    },
  };
  return self;
}
