// Which plans can be bought, and what each one can cost in AI. No plan goes on sale before its AI cost at full use is known,
// and is at most 40% of its price.
import { AGAIN, measurePrices, monthOf } from './ai/price.js';
import { PAID, PLANS, entitlement, itemOf, monthKey, monthlyOf } from './plans.js';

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
    // The year goes off with its plan, and has to be switched on again with the cost of that day.
    set(k, on) { if (!on) self.setYear(k, false); put('on_sale', PAID.filter((x) => (x === k ? on : self.on(x)))); },
    // The same plans by the year. All of them start switched off, and none is on without its monthly plan.
    years: () => { const v = get('on_sale_year') || []; return self.list().filter((k) => v.includes(k)); },
    setYear: (k, on) => put('on_sale_year', PAID.filter((x) => (x === k ? on : (get('on_sale_year') || []).includes(x)))),
    // Everything that can be bought now, as it is named in Polar.
    items: () => [...self.list(), ...self.years().map((k) => itemOf(k, 'year'))],
    canBuy: (account, k, every) => (every === 'year' ? self.years().includes(k) : self.offered(account).includes(k)),
    // What one account may buy. Testers try every plan, since practice payments move no money.
    offered: (account) => (account?.tester === 1 && app.billing.status().scope === 'sandbox' ? PAID : self.list()),

    // The last cost test, if it was made with the AI, the looks at each answer and the prices in use now.
    test: () => { const t = get('cost_test'); return t && t.model === model() && !!t.third === config.ai.thirdLook && t.priceIn === config.ai.priceIn && t.priceOut === config.ai.priceOut ? t : null; },
    lastTest: () => get('cost_test'),
    // How many of 100 answers need a second try: as many as in the last accuracy test with this AI. Before that, it is counted high.
    again: () => { const t = app.setup?.accuracy(); return t?.again && t.total > 0 && t.model === model() && !!t.third === !!config.ai.thirdLook ? t.again.total / t.total : AGAIN; },
    month: (k) => { const t = self.test(), size = t?.sizes?.[k]; return size ? monthOf(PLANS[k], size, self.again()) : null; },
    share: (k, every = 'month') => { const m = self.month(k); return m ? m.full / 1e6 / monthlyOf(k, every) : null; },
    // Why a plan can't be on sale, in plain words, or ''.
    problem(k, every = 'month') {
      if (['standin', 'none'].includes(app.ai.name)) return `Connect the AI and run the cost test, to see what ${PLANS[k].name} costs you.`;
      const s = self.share(k, every);
      if (s === null) return `Run the cost test with the AI you use now, to see what ${PLANS[k].name} costs you.`;
      return s > MOST ? `${PLANS[k].name}${every === 'year' ? ' by the year' : ''} costs too much: at full use, its AI takes ${percent(s)} of ${every === 'year' ? 'what a year brings in' : 'its price'}. It has to be ${percent(MOST)} or less.` : '';
    },
    running: false,
    async run() {
      if (self.running) return;
      self.running = true;
      const which = { model: model(), third: config.ai.thirdLook, priceIn: config.ai.priceIn, priceOut: config.ai.priceOut };
      try {
        const { sizes, cost } = await measurePrices(app.ai, { ...config.ai });
        // Somebody pressed a switch while it ran: then what was measured is not what is used now.
        if (which.model !== model() || !!which.third !== !!config.ai.thirdLook) throw Object.assign(new Error('The model or the third look was changed while the test ran. Run it again.'), { spent: cost });
        if (!app.closed) put('cost_test', { at: app.now(), ...which, sizes, cost });
        return cost;
      } catch (e) {
        if (!app.closed) put('cost_test', { at: app.now(), ...which, error: String(e.message).slice(0, 200), cost: e.spent || 0 });
        return e.spent || 0;
      } finally { self.running = false; }
    },

    // The accounts whose AI cost in this month passed 40% of what they pay.
    costly() {
      return db.all("SELECT a.*, u.cost_micro cost FROM accounts a JOIN usage u ON u.account_id=a.id AND u.month=? WHERE a.is_system=0 AND a.free=0 AND ((a.plan_status!='none' AND coalesce(a.polar_scope,'live')='live') OR a.hand_plan IS NOT NULL)", monthKey(app.now()))
        .map((a) => { const plan = entitlement(a, app.now()).key; return { ...a, plan, pays: PLANS[plan]?.price ? monthlyOf(plan, plan === a.plan && a.plan_status !== 'none' ? a.plan_every : 'month') : 0 }; }).filter((a) => a.pays && a.cost > a.pays * 1e6 * MOST);
    },
    // Looked at every minute. Told once a month for each account.
    check() {
      const month = monthKey(app.now()), all = self.costly();
      const fresh = all.filter((a) => a.cost_told !== month);
      if (!fresh.length) return;
      for (const a of fresh) db.run('UPDATE accounts SET cost_told=? WHERE id=?', month, a.id);
      // The new ones come first, since the others were told before.
      const names = [...fresh, ...all.filter((a) => a.cost_told === month)];
      app.alerts.raise('costly', names.slice(0, 5).map((a) => `${a.email} (${PLANS[a.plan].name}): $${(a.cost / 1e6).toFixed(2)} of the $${a.pays % 1 ? a.pays.toFixed(2) : a.pays} that this plan costs for a month`).join('; ') + (all.length > 5 ? `; and ${all.length - 5} more` : ''));
    },
  };
  return self;
}
