// Plans by the month and by the year through Polar. Polar takes the card and the tax; this app only ever learns which plan is active.
import crypto from 'node:crypto';
import { decrypt, encrypt } from './crypto.js';
import { ITEMS, PAID, PLANS, itemOf, partsOf, priceOf } from './plans.js';
import { HttpError } from './http.js';

const VERSION = '2026-10';
const EVENTS = ['customer.state_changed', 'subscription.created', 'subscription.updated', 'subscription.active', 'subscription.canceled', 'subscription.uncanceled', 'subscription.cycled', 'subscription.past_due', 'subscription.revoked', 'subscription.paused', 'subscription.resumed'];
const WAITS = [1, 2, 5, 15, 60, 180, 360, 720].map((m) => m * 60000);

// Standard Webhooks signing. Secrets made before September 2026 sign with the plain text of the secret, so both are tried.
export function verifyWebhook(body, headers, secret, now) {
  const id = headers['webhook-id'], ts = headers['webhook-timestamp'], sig = headers['webhook-signature'];
  if (!secret || !id || !ts || !sig || !/^\d+$/.test(ts) || Math.abs(now / 1000 - Number(ts)) > 300) return false;
  const keys = [Buffer.from(secret, 'utf8')];
  const b64 = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  if (b64.length) keys.push(b64);
  const want = keys.map((k) => crypto.createHmac('sha256', k).update(`${id}.${ts}.`).update(body).digest());
  return String(sig).split(' ').some((part) => {
    const [v, s] = part.split(',', 2);
    if (v !== 'v1' || !s) return false;
    const got = Buffer.from(s, 'base64');
    return want.some((w) => w.length === got.length && crypto.timingSafeEqual(w, got));
  });
}

export function billing(app) {
  const { db, config } = app;
  const setting = (name) => db.get('SELECT value FROM settings WHERE name=?', name)?.value;
  const put = (name, value) => db.run('INSERT INTO settings(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value', name, value);
  // Test and live products are kept apart, so moving from one to the other needs no clean-up.
  const scope = () => (config.polar.apiUrl.includes('sandbox') ? 'sandbox' : 'live');
  const products = () => Object.fromEntries(ITEMS.map((k) => [k, config.polar.products[k] || setting(`polar_${scope()}_${k}`) || '']).filter(([k, id]) => id || PAID.includes(k)));
  const secret = () => { if (config.polar.webhookSecret) return config.polar.webhookSecret; const s = setting(`polar_${scope()}_webhook`); return s ? decrypt(config.secret, s) : ''; };
  // Every product that was ever sold stays known, so a new price never cuts off the people who pay the old one.
  const sold = () => { try { return JSON.parse(setting(`polar_${scope()}_sold`) || '{}'); } catch { return {}; } };
  const remember = () => {
    const all = sold(), before = Object.keys(all).length;
    for (const [k, id] of Object.entries(products())) if (id) all[id] ||= k;
    if (Object.keys(all).length !== before) put(`polar_${scope()}_sold`, JSON.stringify(all));
  };
  remember();
  // Where the plans of today were bought was not kept before. The connection that exists says it.
  db.run("UPDATE accounts SET polar_scope=? WHERE polar_scope IS NULL AND plan_status!='none'", setting('polar_sandbox_webhook') || setting('polar_live_webhook') ? (setting('polar_live_webhook') ? 'live' : 'sandbox') : scope());
  // In practice mode every plan is made, so that testers can try them all. With real money, only those that are on sale.
  const wanted = () => (scope() === 'sandbox' ? [...PAID, ...app.sale.years().map((k) => itemOf(k, 'year'))] : app.sale.items());
  // What a product is here: a plan, or a plan by the year.
  const itemFor = (productId) => ITEMS.find((k) => products()[k] === productId) || sold()[productId];
  const planOf = (productId) => { const i = itemFor(productId); return i && partsOf(i).plan; };

  const api = async (method, path, body, okMissing = false) => {
    // A copy that is only tried out may read what Polar says, and changes nothing there.
    if (method !== 'GET' && app.held()) throw new HttpError(503, 'This app was brought back from a backup, and payments wait until its owner says that it is the real one.');
    let res;
    try {
      res = await app.fetch(`${config.polar.apiUrl}${path}`, {
        method, headers: { authorization: `Bearer ${config.polar.token}`, 'content-type': 'application/json', 'polar-version': VERSION },
        ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000),
      });
    } catch (e) { throw new Error(`Polar did not answer (${e.name})`); }
    if (okMissing && res.status === 404) return null;
    if (!res.ok) throw new Error(`Polar answered ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`);
    return res.status === 204 ? {} : res.json();
  };
  const friendly = async (fn) => {
    try { return await fn(); } catch (e) {
      app.log('polar_failed', { error: e.message });
      throw new HttpError(502, 'The payment service did not answer as expected. Nothing was charged. Please try again in a few minutes.');
    }
  };

  // Work on the plans in Polar is done one after the other, so that two quick presses can't leave them the wrong way round.
  let before = Promise.resolve(), connecting = null;
  const inTurn = (fn) => { const r = before.then(fn); before = r.catch(() => {}); return r; };
  // While a new connection is being tried, nobody else asks Polar anything: the new one may belong to another account.
  const settled = async () => { while (connecting) await connecting; };

  const make = async (adding) => {
    if (!config.polar.token) throw new HttpError(422, 'Connect Polar first.');
    // Each plan that should exist is looked up with this token. That also proves the token works, and that it is the same Polar account.
    const gone = [];
    for (const k of ITEMS) if (products()[k] && !(await api('GET', `/v1/products/${encodeURIComponent(products()[k])}`, undefined, true))) {
      if (config.polar.products[k]) throw new Error(`This Polar account has no product ${products()[k]}, which your server's settings name for ${PLANS[partsOf(k).plan].name}.`);
      gone.push(k);
    }
    // Another Polar account. The plans of people who pay through the old one would end here, while it still charges them.
    if (gone.length && db.get("SELECT 1 FROM accounts WHERE plan_status!='none' AND coalesce(polar_scope,?)=?", scope(), scope())) throw new HttpError(422, 'This token belongs to another Polar account, and you have customers who pay through the one you use now. Keep using that one, or end their plans in Polar first.');
    const product = async (item) => { const { plan: k, every } = partsOf(item); return (await api('POST', '/v1/products/', {
      name: `${config.appName} ${PLANS[k].name}${every === 'year' ? ', one year' : ''}`, recurring_interval: every,
      description: `${PLANS[k].answers.toLocaleString('en-US')} AI answers and ${PLANS[k].posts.toLocaleString('en-US')} posts a month, for ${PLANS[k].shops} shop${PLANS[k].shops > 1 ? 's' : ''}.`,
      prices: [{ amount_type: 'fixed', price_amount: priceOf(k, every) * 100, price_currency: 'usd' }], metadata: { plan: item },
    })).id; };
    const listen = async () => {
      const w = await api('POST', '/v1/webhooks/endpoints', { url: `${config.baseUrl}/webhooks/polar`, name: config.appName, format: 'raw', events: EVENTS, api_version: VERSION });
      if (!w.secret) throw new Error('Polar returned no webhook secret');
      return () => { put(`polar_${scope()}_webhook`, encrypt(config.secret, w.secret)); if (w.id) put(`polar_${scope()}_webhook_id`, w.id); };
    };
    if (gone.length) {
      // The old connection stays as it is until everything in the new account is made.
      const ids = {};
      for (const k of gone) ids[k] = await product(k);
      const save = await listen();
      db.tx(() => { for (const k of gone) { put(`polar_${scope()}_${k}`, ids[k]); put(`polar_${scope()}_${k}_off`, '0'); } save(); });
    }
    // The first time, each part is kept as soon as it is made, so pressing again after a problem makes nothing twice.
    for (const k of new Set([...wanted(), ...(adding ? [adding] : [])])) if (!products()[k]) { put(`polar_${scope()}_${k}`, await product(k)); put(`polar_${scope()}_${k}_off`, '0'); }
    if (!secret()) (await listen())();
    remember();
    await putAway(adding);
  };
  const putAway = async (adding) => {
    if (scope() !== 'live' || !config.polar.token) return;
    for (const k of ITEMS) {
      const id = products()[k], off = !app.sale.items().includes(k) && k !== adding, now = setting(`polar_live_${k}_off`) === '1';
      if (!id || off === now) continue;
      await api('PATCH', `/v1/products/${encodeURIComponent(id)}`, { is_archived: off });
      put(`polar_live_${k}_off`, off ? '1' : '0');
    }
  };

  const changing = new Map();
  const self = {
    ready: () => !!config.polar.token && wanted().every((k) => products()[k]) && !!secret(),
    status: () => ({ token: !!config.polar.token, products: products(), webhook: !!secret(), scope: scope() }),

    // Tries another token, or another kind of payments. If anything is wrong with it, the one from before stays.
    async connect(token, apiUrl) {
      await settled();
      const old = { token: config.polar.token, apiUrl: config.polar.apiUrl };
      let free;
      connecting = new Promise((r) => { free = r; });
      // Work that began with the old connection ends with it first.
      try { await inTurn(() => { Object.assign(config.polar, { token, apiUrl }); return make(); }); } catch (e) { Object.assign(config.polar, old); throw e; } finally { connecting = null; free(); }
    },
    // Creates the plans and the webhook in the owner's Polar account. Safe to press twice. `adding` is a plan that goes on sale right after this.
    async setUp(adding) { await settled(); return inTurn(() => make(adding)); },
    // A plan that is off is put away in Polar too, so nobody can switch to it on Polar's own pages. People who have it keep it, and it keeps renewing.
    async shelve() { await settled(); return inTurn(() => putAway()); },
    // After practice, nothing that was bought with practice money counts any more. Real plans are never touched by practice mode.
    align() {
      if (scope() !== 'live') return;
      const n = db.run("UPDATE accounts SET plan='trial', plan_status='none', plan_cancels=0, plan_period_end=NULL, past_due_at=NULL, polar_subscription_id=NULL, checkout_at=NULL, polar_scope=NULL WHERE polar_scope='sandbox'").changes;
      if (n) app.log('practice_plans_ended', { accounts: n });
    },
    // After the app moves to a new web address, Polar sends its messages there. The old address keeps working for as long as it leads here.
    async moved() {
      const id = setting(`polar_${scope()}_webhook_id`);
      if (!id || !config.polar.token) return;
      await api('PATCH', `/v1/webhooks/endpoints/${encodeURIComponent(id)}`, { url: `${config.baseUrl}/webhooks/polar` }).catch((e) => app.log('polar_failed', { error: e.message }));
    },

    async checkout(account, plan, every = 'month') {
      const item = itemOf(plan, every);
      if (!app.sale.canBuy(account, plan, every)) throw new HttpError(404, 'This plan is not on sale.');
      if (account.tester === 1 && scope() !== 'sandbox') throw new HttpError(403, 'This is a test account, so it can only buy with practice payments. Real payments are connected now.');
      await settled();
      if (app.held() || !config.polar.token || !products()[item] || !secret()) throw new HttpError(503, 'Paid plans are not open yet.');
      const c = await friendly(() => api('POST', '/v1/checkouts/', {
        products: [products()[item]], customer_email: app.rehearsal.mailbox(account), external_customer_id: account.external_id,
        success_url: `${config.baseUrl}/app/billing?paid=1`, return_url: `${config.baseUrl}/app/billing`, metadata: { plan: item },
      }));
      db.run('UPDATE accounts SET checkout_at=? WHERE id=?', app.now(), account.id);
      return safeUrl(c.url);
    },
    async change(account, plan, every = 'month') {
      await settled();
      if (!app.sale.canBuy(account, plan, every) || !products()[itemOf(plan, every)] || !account.polar_subscription_id) throw new HttpError(404, 'There is no plan to change.');
      // Two presses, one after the other: the second one finds the plan already changed.
      while (changing.has(account.id)) await changing.get(account.id).catch(() => {});
      const now = db.get('SELECT * FROM accounts WHERE id=?', account.id);
      if (!now || (now.plan === plan && now.plan_every === every)) return;
      const work = (async () => {
        await friendly(() => api('PATCH', `/v1/subscriptions/${encodeURIComponent(account.polar_subscription_id)}`, { product_id: products()[itemOf(plan, every)], proration_behavior: 'invoice' }));
        await self.refresh(account.external_id).catch((e) => app.log('polar_failed', { error: e.message }));
      })();
      changing.set(account.id, work);
      try { await work; } finally { changing.delete(account.id); }
    },
    // Whether Polar still has every plan that is on sale here. It only reads, and costs nothing. Returns true when something is wrong, and throws when Polar does
    // not answer.
    async probe() {
      await settled();
      for (const k of wanted()) { const id = products()[k], p = id && await api('GET', `/v1/products/${encodeURIComponent(id)}`, undefined, true).catch((e) => { if (/answered 40[13]/.test(e.message)) return null; throw e; }); if (!p || p.is_archived) return true; }
      return !secret();
    },
    // What Polar says about one subscription now, with its times as numbers.
    async subscription(account) {
      const s = await api('GET', `/v1/subscriptions/${encodeURIComponent(account.polar_subscription_id)}`);
      return { active: s.status === 'active' && !s.cancel_at_period_end, start: Date.parse(s.current_period_start || '') || 0, end: Date.parse(s.current_period_end || '') || 0 };
    },
    // Gives an account more time before its next payment, exactly once. `now` is what was written down before the last try, or empty.
    // `keep` writes down the old and the new end before Polar is asked. After a sudden stop, or an answer that got lost, the same end is asked for again.
    // If the plan was renewed in the meantime, that try never arrived, so the time is added to the new end.
    async later(account, now, add, keep) {
      await settled();
      const s = await self.subscription(account);
      if (!s.active || !s.end) return 0;
      let { from, until } = now;
      if (!until || s.start >= from) { from = s.end; until = add(s.end); keep(from, until); }
      if (s.end < until) await self.extend(account, until);
      else await self.refresh(account.external_id);
      return until;
    },
    // Did a payment of this account go back? Null when Polar does not say, for example because the token may not read orders.
    async refunded(account) {
      try {
        const r = await api('GET', `/v1/orders/?external_customer_id=${encodeURIComponent(account.external_id)}&limit=100`);
        return r.items.some((o) => o.refunded_amount > 0 || ['refunded', 'partially_refunded', 'void'].includes(o.status));
      } catch (e) { app.log('polar_failed', { error: e.message }); return null; }
    },
    // Moves the next payment of a plan to a later day. Polar only takes a day after the one it has.
    async extend(account, until) {
      await settled();
      await api('PATCH', `/v1/subscriptions/${encodeURIComponent(account.polar_subscription_id)}`, { current_billing_period_end: new Date(until).toISOString() });
      await self.refresh(account.external_id).catch((e) => app.log('polar_failed', { error: e.message }));
    },
    // Polar writes its invoices to the address it knows. The plan doesn't hang on that, so a problem is only written down.
    async renamed(account) {
      if (!config.polar.token || app.held() || (!account.checkout_at && !account.polar_subscription_id)) return;
      await settled();
      // One after the other, and each time with the address of that moment. Two quick changes could arrive the wrong way round.
      await inTurn(async () => {
        const email = app.closed ? '' : db.get('SELECT email FROM accounts WHERE id=?', account.id)?.email; if (!email) return;
        // Polar repeats the address in its answer, and no address goes in the log.
        await api('PATCH', `/v1/customers/external/${encodeURIComponent(account.external_id)}`, { email }, true).catch((e) => app.log('polar_failed', { error: e.message.replaceAll(email, '…') }));
      });
    },
    async portal(account) {
      await settled();
      if (!config.polar.token) throw new HttpError(503, 'Paid plans are not open yet.');
      const s = await friendly(() => api('POST', '/v1/customer-sessions/', { external_customer_id: account.external_id, return_url: `${config.baseUrl}/app/billing` }));
      return safeUrl(s.customer_portal_url);
    },
    // Ends the plan at once, used only when someone deletes their account.
    async endNow(account) {
      await settled();
      if (!config.polar.token || (!account.checkout_at && !account.polar_subscription_id)) return;
      // Polar is asked first. A payment made a minute ago may not have reached this app yet, and must not go on after the account is gone.
      await friendly(async () => {
        const state = await api('GET', `/v1/customers/external/${encodeURIComponent(account.external_id)}/state`, undefined, true);
        const ids = new Set((state?.active_subscriptions || []).map((s) => s.id));
        if (account.polar_subscription_id && account.plan_status !== 'none') ids.add(account.polar_subscription_id);
        for (const id of ids) await api('DELETE', `/v1/subscriptions/${encodeURIComponent(id)}`, undefined, true);
      });
    },

    // Asks Polar what is true now, rather than trusting the order in which its messages arrive.
    async refresh(externalId) {
      await settled();
      const account = db.get('SELECT * FROM accounts WHERE external_id=?', externalId);
      if (!account) return null;
      // Practice mode says nothing about a plan that was bought with real money.
      const where = scope(), token = config.polar.token;
      if (where === 'sandbox' && account.polar_scope === 'live' && account.plan_status !== 'none') return account;
      const state = await api('GET', `/v1/customers/external/${encodeURIComponent(externalId)}/state`, undefined, true);
      const rank = (s) => PAID.indexOf(planOf(s.product_id));
      const live = (state?.active_subscriptions || []).filter((s) => rank(s) >= 0).sort((a, b) => rank(b) - rank(a));
      // Someone who pays for a product this app doesn't know must not be forgotten. The admin page shows it.
      const odd = (state?.active_subscriptions || []).some((s) => !planOf(s.product_id)) && !live.length;
      if (odd) { put(`polar_odd_${account.id}`, String(app.now())); app.log('polar_unknown_product', { account: account.id }); app.alerts?.keep('payment_odd'); } else db.run('DELETE FROM settings WHERE name=?', `polar_odd_${account.id}`);
      let sub = live[0], status = 'active', pastDue = null;
      if (!sub && account.polar_subscription_id) {
        const old = await api('GET', `/v1/subscriptions/${encodeURIComponent(account.polar_subscription_id)}`, undefined, true);
        if (old?.status === 'past_due' && planOf(old.product_id)) {
          sub = old; status = 'past_due';
          pastDue = Date.parse(old.past_due_at || '') || account.past_due_at || app.now();
        }
      }
      // The owner changed the connection while Polar was answering. What it said counts for nothing now, so the new one is asked.
      if (connecting || scope() !== where || config.polar.token !== token) return self.refresh(externalId);
      if (sub) {
        db.run('UPDATE accounts SET polar_scope=?, plan=?, plan_every=?, plan_status=?, plan_period_end=?, plan_cancels=?, past_due_at=?, polar_subscription_id=? WHERE id=?',
          where, planOf(sub.product_id), partsOf(itemFor(sub.product_id)).every, status, Date.parse(sub.current_period_end || '') || null, sub.cancel_at_period_end ? 1 : 0, pastDue, sub.id, account.id);
        if (where === 'live') app.payers.paid(account.id);
      } else if (account.plan_status !== 'none') {
        db.run("UPDATE accounts SET plan_status='none', plan_cancels=0, past_due_at=NULL WHERE id=?", account.id);
      }
      return db.get('SELECT * FROM accounts WHERE id=?', account.id);
    },

    // Saves the message and answers at once. The work happens afterwards, and is tried again if Polar is slow.
    receive(body, headers) {
      if (!verifyWebhook(body, headers, secret(), app.now())) throw new HttpError(403, 'Invalid signature');
      let e;
      try { e = JSON.parse(body.toString('utf8')); } catch { throw new HttpError(400, 'Invalid payload'); }
      const external = e?.type === 'customer.state_changed' ? e.data?.external_id : e?.data?.customer?.external_id;
      const known = EVENTS.includes(e?.type) && typeof external === 'string';
      // A subscription with no account number at all, for example from a payment link made in Polar itself.
      const lost = ['subscription.created', 'subscription.active'].includes(e?.type) && typeof external !== 'string';
      const isNew = db.run('INSERT OR IGNORE INTO events(id,type,external_id,status,next_at,created_at) VALUES(?,?,?,?,?,?)', String(headers['webhook-id']).slice(0, 200), String(e?.type).slice(0, 100), known ? external : null, known ? 'waiting' : lost ? 'lost' : 'ignored', app.now(), app.now()).changes;
      if (isNew && lost) app.alerts?.raise('payment_lost');
      if (isNew && known) setImmediate(() => { if (!app.closed) self.work().catch((err) => app.log('error', { error: String(err) })); });
    },
    async work() {
      if (self.busy) { self.again = true; return self.busy; }
      self.busy = (async () => {
        do {
          self.again = false;
          for (const e of db.all("SELECT * FROM events WHERE status='waiting' AND next_at<=? ORDER BY created_at LIMIT 100", app.now())) {
            if (app.closed) return;
            try {
              const found = await self.refresh(e.external_id);
              // Someone who pays for an account that no longer exists needs the owner's help. The admin page shows it.
              const lost = !found && ['subscription.created', 'subscription.active'].includes(e.type);
              db.run('UPDATE events SET status=? WHERE id=?', lost ? 'lost' : 'done', e.id);
              if (lost) { app.log('payment_without_account', { event: e.id, external_id: e.external_id }); app.alerts?.raise('payment_lost'); }
            } catch (err) {
              const wait = WAITS[e.attempts];
              app.log('polar_failed', { event: e.id, error: err.message });
              db.run('UPDATE events SET attempts=attempts+1, status=?, next_at=? WHERE id=?', wait ? 'waiting' : 'failed', app.now() + (wait || 0), e.id);
              if (!wait) app.alerts?.raise('payment', err.message);
            }
          }
        } while (self.again);
      })().finally(() => { self.busy = null; });
      return self.busy;
    },
    // Used when someone comes back from paying, so a late message from Polar doesn't keep them waiting.
    async catchUp(account) {
      if (!config.polar.token || !account.checkout_at || !app.limiter.ok(`catch-up:${account.id}`, 6, 60000)) return account;
      return (await self.refresh(account.external_id).catch((e) => { app.log('polar_failed', { error: e.message }); return null; })) || account;
    },
    // A daily look at every paid account and every recent checkout, in case a message never arrived.
    async refreshAll() {
      if (!config.polar.token) return;
      await self.shelve().catch((e) => app.log('polar_failed', { error: e.message }));
      for (const a of db.all("SELECT external_id FROM accounts WHERE plan_status!='none' OR checkout_at>?", app.now() - 30 * 86400000)) {
        await self.refresh(a.external_id).catch((e) => app.log('polar_failed', { error: e.message }));
      }
    },
  };
  // Only ever send people to Polar's own pages.
  const safeUrl = (u) => {
    const url = new URL(u), test = !config.production && url.hostname === '127.0.0.1';
    if (test || (url.protocol === 'https:' && (url.hostname === 'polar.sh' || url.hostname.endsWith('.polar.sh')))) return url.href;
    throw new HttpError(502, 'The payment service gave an address this app does not trust.');
  };
  self.align();
  return self;
}
