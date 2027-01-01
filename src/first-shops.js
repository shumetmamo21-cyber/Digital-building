// The way to the first ten shops, for the app's owner: whom they visited, what they prepared, who tried it, who took it, who pays, and what comes next. The visit is
// the owner's own note. Everything after it is looked up from what the app knows, so nothing has to be kept up by hand. The app writes to nobody here.
import { HAND_TEXTS } from './hand-texts.js';
import { PLANS, entitlement } from './plans.js';
import { KINDS } from './pages/kinds.js';
import { STEPS } from './pages/path.js';
import { isTrade } from './ready.js';
import { showPrice } from './products.js';
import { showDay } from './time.js';
import { isUi, withLang } from './i18n.js';

const DAY = 86400000, SOON = 5;
export const GOAL = 10, KEEP_DAYS = 365, LEAST_FACTS = 3;
// Each place on the way, in the order in which it needs the app's owner. text: which text fits there.
export const PLACES = {
  ends: { tag: 'Trial ends soon', next: 'Ask whether they want to go on', text: 'pay' },
  send: { tag: 'Ready to send', next: 'Send them the private link', text: 'link' },
  like: { tag: 'Opened', next: 'Ask how they like it', text: 'like' },
  agreed: { tag: 'Agreed', next: 'Prepare their shop' },
  fill: { tag: 'Almost empty', next: 'Fill their shop with at least three facts or products' },
  help: { tag: 'Stuck in setup', next: 'Offer to do the rest together', text: 'help' },
  share: { tag: 'No customer yet', next: 'Help them to show it to customers', text: 'share' },
  seen: { tag: 'Visited', next: 'Ask whether you may prepare their shop', text: 'ask' },
  over: { tag: 'Trial over', next: 'Ask once why they stopped', text: 'over' },
  gone: { tag: 'Nobody took it', next: 'Ask in person, prepare it again, or close this one' },
  runs: { tag: 'On a trial', next: 'Nothing now. Customers ask, and the trial runs' },
  free: { tag: 'Free plan', next: 'Nothing now. You gave them a free plan' },
  pays: { tag: 'Pays', next: 'Thank them, and ask what is missing', text: 'thanks' },
  left: { tag: 'Account deleted', next: 'Nothing. They deleted their account' },
  closed: { tag: 'Closed', next: 'Nothing. You closed this one' },
};
const ORDER = Object.keys(PLACES), QUIET = new Set(['runs', 'free', 'pays', 'left', 'closed']);
export function firstShops(app) {
  const { db, config } = app;
  const accountOf = (id) => (id ? db.get('SELECT * FROM accounts WHERE id=?', id) : null);
  const factsIn = (id) => db.get('SELECT count(*) n FROM facts WHERE shop_id=?', id).n;
  // v is the note of a visit, p the prepared shop. One of them may be missing.
  const see = (v, p) => {
    const now = app.now(), a = accountOf(p?.account_id || v?.account_id), shop = p?.shop_id ? db.get('SELECT * FROM shops WHERE id=?', p.shop_id) : a ? db.get('SELECT * FROM shops WHERE account_id=? ORDER BY id', a.id) : null, e = a && entitlement(a, now), here = p && !p.taken_at && !p.gone_at, facts = shop ? factsIn(shop.id) : 0;
    const place = v?.closed_at ? 'closed' : a ? (a.pays_now ? 'pays' : a.free ? 'free' : !e.active ? 'over' : e.key === 'trial' && a.trial_ends_at - now <= SOON * DAY ? 'ends' : !shop || STEPS.includes(shop.step) ? 'help' : !shop.live_at ? 'share' : 'runs')
      : p?.taken_at ? 'left' : here ? (facts < LEAST_FACTS ? 'fill' : p.opened_at ? 'like' : 'send') : p ? 'gone' : v.agreed_at ? 'agreed' : 'seen';
    // The name of a prepared shop that is gone stands nowhere any more, unless the owner wrote it down.
    return { id: v ? String(v.id) : `p${p.id}`, v, p, a, shop, facts, place, ...PLACES[place], name: shop?.name || v?.name || 'A shop that is deleted now', trade: v?.trade || shop?.trade || 'other', lang: isUi(v?.lang) ? v.lang : isUi(shop?.language) ? shop.language : 'en', ends: a ? a.trial_ends_at : p?.ends_at, trial: !!e?.active && e.key === 'trial' };
  };
  const self = {
    // Every visit, and every prepared shop without one. What needs the owner stands first.
    all() {
      const visits = db.all('SELECT * FROM visited ORDER BY id DESC'), mine = new Set(visits.map((v) => v.prepared_id)), rest = db.all('SELECT * FROM prepared WHERE shop_id IS NOT NULL OR account_id IS NOT NULL ORDER BY id DESC LIMIT 200').filter((p) => !mine.has(p.id));
      return [...visits.map((v) => see(v, v.prepared_id ? db.get('SELECT * FROM prepared WHERE id=?', v.prepared_id) : null)), ...rest.map((p) => see(null, p))].sort((x, y) => ORDER.indexOf(x.place) - ORDER.indexOf(y.place));
    },
    get(id) {
      const m = /^(p?)(\d{1,15})$/.exec(String(id)); if (!m) return null;
      if (!m[1]) { const v = db.get('SELECT * FROM visited WHERE id=?', Number(m[2])); return v ? see(v, v.prepared_id ? db.get('SELECT * FROM prepared WHERE id=?', v.prepared_id) : null) : null; }
      const p = db.get('SELECT * FROM prepared WHERE id=? AND (shop_id IS NOT NULL OR account_id IS NOT NULL)', Number(m[2])), v = p && db.get('SELECT * FROM visited WHERE prepared_id=?', p.id); return p ? see(v || null, p) : null;
    },
    next: (all = self.all()) => all.find((x) => !QUIET.has(x.place)) || null,
    quiet: (x) => QUIET.has(x.place),
    sums: (all = self.all()) => ({ visited: all.filter((x) => x.v).length, prepared: all.filter((x) => x.p).length, tried: all.filter((x) => x.p?.opened_at || x.p?.asked > 0).length, took: all.filter((x) => x.a).length, pays: all.filter((x) => x.a?.pays_now).length }),
    // v: name, trade, lang, note, day, agreed. Returns the number of the visit.
    save(x, v) {
      const now = app.now(), trade = isTrade(v.trade) ? v.trade : 'other', lang = isUi(v.lang) ? v.lang : 'am';
      if (x?.v) { db.run('UPDATE visited SET name=?, trade=?, lang=?, note=?, day=?, agreed_at=CASE WHEN ? THEN coalesce(agreed_at,?) END, changed_at=? WHERE id=?', v.name, trade, lang, v.note, v.day, v.agreed ? 1 : 0, now, now, x.v.id); return x.v.id; }
      return Number(db.run('INSERT INTO visited(name,trade,lang,note,day,agreed_at,prepared_id,created_at,changed_at) VALUES(?,?,?,?,?,?,?,?,?)', v.name, trade, lang, v.note, v.day, v.agreed ? now : null, x?.p?.id || null, now, now).lastInsertRowid);
    },
    // Somebody who signed up by themselves after the visit. Only a confirmed account of a customer counts, and each one belongs to one visit.
    join(x, email) {
      const a = db.get('SELECT * FROM accounts WHERE email=? AND is_system=0 AND verified_at IS NOT NULL', email); if (!x?.v || !a || config.adminEmails.includes(a.email)) return false;
      if (db.get('SELECT 1 FROM visited WHERE account_id=? AND id!=?', a.id, x.v.id) || db.get('SELECT 1 FROM prepared WHERE account_id=?', a.id)) return false;
      return db.run('UPDATE visited SET account_id=?, changed_at=? WHERE id=?', a.id, app.now(), x.v.id).changes > 0;
    },
    close: (x, yes) => x?.v && db.run('UPDATE visited SET closed_at=?, changed_at=? WHERE id=?', yes ? app.now() : null, app.now(), x.v.id).changes > 0,
    drop: (x) => x?.v && db.run('DELETE FROM visited WHERE id=?', x.v.id).changes > 0,
    prepared: (visitId, shopId) => /^\d{1,15}$/.test(String(visitId)) && db.run('UPDATE visited SET prepared_id=(SELECT id FROM prepared WHERE shop_id=? ORDER BY id DESC LIMIT 1), agreed_at=coalesce(agreed_at,?), changed_at=? WHERE id=?', shopId, app.now(), app.now(), Number(visitId)).changes > 0,
    // When an account goes, the note about it goes too.
    forget: (accountId) => db.run('DELETE FROM visited WHERE account_id=? OR prepared_id IN (SELECT id FROM prepared WHERE account_id=?)', accountId, accountId),
    data: (accountId) => db.all('SELECT day, note FROM visited WHERE account_id=? OR prepared_id IN (SELECT id FROM prepared WHERE account_id=?)', accountId, accountId),
    clean: () => db.run('DELETE FROM visited WHERE changed_at<?', app.now() - KEEP_DAYS * DAY),
    // The text that fits, in one language. A price stands in it only when that plan can be bought right now.
    text(x, kind, lang) {
      const birr = app.transfers.plans()[0], card = app.billing.ready() && app.sale.list()[0], plan = birr || card || '';
      return withLang(lang, () => HAND_TEXTS[kind]({
        me: config.companyName || config.appName, app: config.appName, shop: x.name, base: config.baseUrl, key: x.shop?.key || '', open: app.setup.canSignUp(), link: x.p && !x.p.taken_at && !x.p.gone_at ? app.prepared.link(x.p) : '',
        day: kind === 'ask' ? showDay(Date.parse(`${x.v?.day || new Date(x.p?.made_at || app.now()).toISOString().slice(0, 10)}T12:00:00Z`), 'UTC') : x.ends ? showDay(x.ends, 'UTC') : '',
        plan: plan && PLANS[plan].name, price: birr ? showPrice(app.transfers.get().price[birr], 'ETB', lang) : card ? `$${PLANS[card].price}` : '',
        kind: Object.keys(KINDS).find((k) => KINDS[k].trade === x.trade) || 'handmade-shops',
      }));
    },
    // Only the texts that can be true for this shop now.
    fitting: (x) => Object.keys(HAND_TEXTS).filter((k) => ({ ask: !!x.v && !x.a && !x.p, link: !!x.p && !x.p.taken_at && !x.p.gone_at, like: !!x.p && !x.p.taken_at && !x.p.gone_at, help: x.place === 'help' && !!x.shop, share: !!x.a && !!x.shop?.chat_on && !x.shop.live_at, pay: x.trial, over: x.place === 'over' && !x.a.paid_at, thanks: x.place === 'pays' })[k]),
  };
  return self;
}
