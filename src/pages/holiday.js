// Closed for a holiday, told once: the chat gets a fact, the shop's page shows it, and nobody can book on these days.
import { html } from '../html.js';
import { AWAY, awayFact } from '../truth.js';
import { addFact, changeFact } from '../facts.js';
import { MOST_OFF } from '../bookings.js';
import { localDay } from '../orders.js';
import { isDate } from '../shop-page.js';
import { localParts } from '../time.js';
import { N, T, later, pageLang, withLang } from '../i18n.js';
import { csrf, note } from './layout.js';

const lang = () => pageLang(), LANGUAGES = ['en', 'am', 'om'];
export function holidays(app) {
  const { db } = app, today = (shop) => localParts(app.now(), shop.timezone).date;
  // The fact with this subject in any of the three languages. It may be older than this page, because the check of the shop's page writes the same one.
  const factOf = (shop) => { const names = LANGUAGES.map((l) => withLang(l, () => T(AWAY))); return db.get('SELECT * FROM facts WHERE shop_id=? AND kind_id IS NULL AND topic IN (?,?,?) ORDER BY id DESC LIMIT 1', shop.id, ...names); };
  const kept = (shop) => { const x = db.get('SELECT day_from f, day_to t FROM holidays WHERE shop_id=?', shop.id); return x && x.t >= today(shop) ? { from: x.f, to: x.t } : null; };
  const forget = (shop, x) => {
    const p = app.pages.get(shop.id), b = app.bookings.get(shop.id);
    // Only what this page wrote is taken away. Days that the owner wrote somewhere else stay.
    if (p && x && p.closed_from === x.from && (p.closed_to || p.closed_from) === x.to) app.pages.save(shop.id, { ...p, closed_from: '', closed_to: '' }, app.now());
    if (b && x) keepOff(shop, b, b.off.filter((o) => !(o.from === x.from && (o.to || o.from) === x.to)));
    db.run('DELETE FROM holidays WHERE shop_id=?', shop.id);
  };
  const keepOff = (shop, b, off) => { const rest = { ...b, off }; delete rest.away; app.bookings.save(shop.id, rest, []); };
  return {
    today, kept, factOf,
    set(shop, v) {
      db.tx(() => {
        const before = db.get('SELECT day_from "from", day_to "to" FROM holidays WHERE shop_id=?', shop.id); if (before) forget(shop, before);
        const f = awayFact(shop, v.from, v.to), old = factOf(shop), p = app.pages.get(shop.id), b = app.bookings.get(shop.id);
        if (old) changeFact(db, shop, old, f.topic, f.body, app.now()); else addFact(db, shop, f.topic, f.body, app.now());
        if (p) app.pages.save(shop.id, { ...p, closed_from: v.from, closed_to: v.to === v.from ? '' : v.to }, app.now());
        if (b) keepOff(shop, b, [...b.off.filter((o) => (o.to || o.from) >= today(shop)), { from: v.from, to: v.to === v.from ? '' : v.to }].slice(-MOST_OFF));
        db.run('INSERT INTO holidays(shop_id,day_from,day_to) VALUES(?,?,?)', shop.id, v.from, v.to);
      });
    },
    over(shop) { db.tx(() => { const x = db.get('SELECT day_from "from", day_to "to" FROM holidays WHERE shop_id=?', shop.id), f = factOf(shop); if (!x) return; forget(shop, x); if (f) db.run('DELETE FROM facts WHERE id=?', f.id); }); },
  };
}
const WRONG = later({ from: 'Please pick the first day, from today on.', to: 'The last closed day has to come after the first one.', long: 'That is longer than a year. Please check the days.' });
export function holidayRoutes(app, router, { own, show, back, text, roomFor, tooLong, inTurn }) {
  const h = app.holidays, span = (x) => (x.from === x.to ? localDay(x.from, lang()) : T`${localDay(x.from, lang())} to ${localDay(x.to, lang())}`);
  const view = (ctx, shop, v = {}, error = '', status) => {
    const now = h.kept(shop), at = `/app/s/${shop.id}/closed`, on = now ? app.bookings.between(shop.id, now.from, now.to).filter((o) => ['new', 'confirmed'].includes(o.status)) : [];
    return show(ctx, { title: T('Closed for a holiday'), shop, tab: 'more', body: html`<h1>Closed for a holiday</h1><p class="lead">Say it once. The chat tells customers, your page shows it, and nobody can book on these days.</p>${note('bad', error)}
${now && html`<div class="note good"><p><b>${T`You are closed: ${span(now)}.`}</b> ${T('The chat knows it, and so do your page and your bookings if you use them.')}</p><form method="post" action="${at}/over" data-confirm="Take these closed days away everywhere?">${csrf(ctx)}<button>We are open after all</button></form></div>`}
${on.length > 0 && html`<div class="note warn"><p><b>${N(on.length, '{1} booking is on these days.', '{1} bookings are on these days.')}</b> They still count. Please call these customers, or pick another time with them: ${on.slice(0, 8).map((o, i) => html`${i > 0 && ', '}<a href="/app/s/${shop.id}/requests?show=${o.status === 'new' ? 'new' : 'confirmed'}&did=${o.id}#r${o.id}">${T`Request ${o.number}`}</a>`)}</p></div>`}
<form class="mid card" method="post" action="${at}">${csrf(ctx)}<h2>${now ? T('Other days') : T('Which days?')}</h2><div class="pair"><div class="field"><label for="from">First closed day</label><input id="from" name="from" type="date" required min="${h.today(shop)}" value="${v.from || ''}"></div><div class="field"><label for="to">Last closed day <span class="hint">Leave it empty for one day</span></label><input id="to" name="to" type="date" min="${h.today(shop)}" value="${v.to || ''}"></div></div><button class="go">Tell everybody</button></form><p><a href="/app/s/${shop.id}">Back to Home</a></p>` }, status);
  };
  router.get('/app/s/:shop/closed', (ctx) => view(ctx, own(ctx)));
  router.post('/app/s/:shop/closed', inTurn(async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), v = { from: text(f, 'from', 10), to: text(f, 'to', 10) }, last = v.to || v.from, no = (k) => view(ctx, shop, v, T(WRONG[k]), 422);
    if (!isDate(v.from) || (v.from < h.today(shop) && !(isDate(v.to) && v.to >= h.today(shop)))) return no('from');
    if (!isDate(last) || last < v.from) return no('to');
    if (Date.parse(last) - Date.parse(v.from) > 366 * 86400000 || Date.parse(last) - app.now() > 800 * 86400000) return no('long');
    const next = awayFact(shop, v.from, last), old = h.factOf(shop), full = roomFor(ctx, shop, next.topic, next.body, old) || await tooLong(shop, [[next.topic, next.body]], old?.id || 0);
    if (full) return view(ctx, shop, v, full, 422);
    h.set(shop, { from: v.from, to: last });
    return back(shop, 'closed', 'saved');
  }));
  router.post('/app/s/:shop/closed/over', inTurn(async (ctx) => { const shop = own(ctx); await ctx.form(); h.over(shop); return back(shop, 'closed', 'saved'); }));
}
