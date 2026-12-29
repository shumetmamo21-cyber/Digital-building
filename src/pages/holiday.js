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
  // The facts that the app wrote about closed days, in any of the three languages: here, or in the check of the shop's page. What the owner wrote under
  // the same subject, such as "We are closed on Sundays", is theirs. `line` is the app's own sentence in a fact, also when the owner added something to it.
  const names = LANGUAGES.map((l) => withLang(l, () => T(AWAY))), DAY = '[A-Z][a-z]+ \\d{1,2}, \\d{4}', LINE = new RegExp(LANGUAGES.flatMap((l) => withLang(l, () => [T`We are closed from ${'@'} to ${'@'}`, T`We are closed on ${'@'}`])).map((x) => `${x.replaceAll('@', DAY)}[.።]`).join('|'), 'u');
  // `x`: with these days, it is found under another subject too.
  const written = (shop, x) => { const says = x ? LANGUAGES.map((language) => awayFact({ language }, x.from, x.to).body) : []; return db.all('SELECT * FROM facts WHERE shop_id=? AND kind_id IS NULL ORDER BY id DESC', shop.id).map((f) => ({ ...f, line: LINE.exec(f.body)?.[0] })).filter((f) => f.line && (names.includes(f.topic) || says.includes(f.line))); };
  // The newest one, and how it reads with these days.
  const factOf = (shop) => written(shop, kept(shop))[0] || null, factWith = (shop, v) => { const f = awayFact(shop, v.from, v.to), old = factOf(shop); return { old, topic: old && !names.includes(old.topic) ? old.topic : f.topic, body: old ? old.body.replace(old.line, () => f.body) : f.body }; };
  const kept = (shop) => { const x = db.get('SELECT day_from f, day_to t FROM holidays WHERE shop_id=?', shop.id); return x && x.t >= today(shop) ? { from: x.f, to: x.t } : null; };
  const forget = (shop, x) => {
    const p = app.pages.get(shop.id), b = app.bookings.get(shop.id);
    // Only what this page wrote is taken away. Days that the owner wrote somewhere else stay.
    if (p && x && p.closed_from === x.from && (p.closed_to || p.closed_from) === x.to) app.pages.save(shop.id, { ...p, closed_from: '', closed_to: '' }, app.now());
    if (b && x) keepOff(shop, b, b.off.filter((o) => !(o.from === x.from && (o.to || o.from) === x.to)));
    db.run('DELETE FROM holidays WHERE shop_id=?', shop.id);
  };
  // Only the sentence of the app goes. What the owner added to it stays.
  const drop = (f) => { const rest = f.body.replace(f.line, '').trim(); if (rest) changeFact(db, { id: f.shop_id }, f, f.topic, rest, app.now()); else db.run('DELETE FROM facts WHERE id=?', f.id); };
  const keepOff = (shop, b, off) => { const rest = { ...b, off }; delete rest.away; delete rest.shut; app.bookings.save(shop.id, rest, []); };
  return {
    today, kept, factWith,
    set(shop, v) {
      db.tx(() => {
        const before = db.get('SELECT day_from "from", day_to "to" FROM holidays WHERE shop_id=?', shop.id), f = factWith(shop, v), more = written(shop, before).filter((x) => x.id !== f.old?.id); if (before) forget(shop, before);
        const p = app.pages.get(shop.id), b = app.bookings.get(shop.id);
        for (const x of more) drop(x);
        if (f.old) changeFact(db, shop, f.old, f.topic, f.body, app.now()); else addFact(db, shop, f.topic, f.body, app.now());
        if (p) app.pages.save(shop.id, { ...p, closed_from: v.from, closed_to: v.to === v.from ? '' : v.to }, app.now());
        // When the list is full, no day off of the owner's own goes for it. The bookings look at the holiday itself too.
        if (b) { const off = b.off.filter((o) => (o.to || o.from) >= today(shop)); keepOff(shop, b, off.length < MOST_OFF ? [...off, { from: v.from, to: v.to === v.from ? '' : v.to }] : off); }
        db.run('INSERT INTO holidays(shop_id,day_from,day_to) VALUES(?,?,?)', shop.id, v.from, v.to);
      });
    },
    over(shop) { db.tx(() => { const x = kept(shop); if (!x) return; forget(shop, x); for (const f of written(shop, x)) drop(f); }); },
    // The owner changed the closed days on the form of the shop's page. Then the chat and the bookings follow, or they would say something else.
    follow(shop, old, v) {
      const x = kept(shop), same = (p) => p.closed_from === x.from && (p.closed_to || p.closed_from) === x.to; if (!x || (old && !same(old)) || same(v)) return;
      const to = v.closed_to || v.closed_from; if (to && to >= today(shop)) this.set(shop, { from: v.closed_from, to }); else this.over(shop);
    },
  };
}
const WRONG = later({ from: 'Please pick the first day, from today on.', to: 'The last closed day has to come after the first one.', long: 'That is longer than a year. Please check the days.' });
export function holidayRoutes(app, router, { own, show, back, text, roomFor, tooLong, inTurn }) {
  const h = app.holidays, span = (x) => (x.from === x.to ? localDay(x.from, lang()) : T`${localDay(x.from, lang())} to ${localDay(x.to, lang())}`);
  const view = (ctx, shop, v = {}, error = '', status) => {
    const now = h.kept(shop), at = `/app/s/${shop.id}/closed`, on = now ? app.bookings.between(shop.id, now.from, now.to).filter((o) => ['new', 'confirmed'].includes(o.status)) : [];
    // The page has one place for closed days. What stands there already is said before it is replaced.
    const p = app.pages.get(shop.id), shut = p?.closed_from && { from: p.closed_from, to: p.closed_to || p.closed_from }, other = shut && shut.to >= h.today(shop) && !(now && shut.from === now.from && shut.to === now.to);
    return show(ctx, { title: T('Closed for a holiday'), shop, tab: 'more', body: html`<h1>Closed for a holiday</h1><p class="lead">Say it once. The chat tells customers, your page shows it, and nobody can book on these days.</p>${note('bad', error)}
${now && html`<div class="note good"><p><b>${T`Closed days: ${span(now)}.`}</b> ${T('The chat knows it, and so do your page and your bookings if you use them.')}</p><form method="post" action="${at}/over" data-confirm="Take these closed days away everywhere?">${csrf(ctx)}<button>We are open after all</button></form></div>`}
${on.length > 0 && html`<div class="note warn"><p><b>${N(on.length, '{1} booking is on these days.', '{1} bookings are on these days.')}</b> They still count. Please call these customers, or pick another time with them: ${on.slice(0, 8).map((o, i) => html`${i > 0 && ', '}<a href="/app/s/${shop.id}/requests?show=${o.status === 'new' ? 'new' : 'confirmed'}&did=${o.id}#r${o.id}">${T`Request ${o.number}`}</a>`)}</p></div>`}
${other && note('warn', T`Your page already says that you are closed: ${span(shut)}. The days you pick here take their place.`)}<form class="mid card" method="post" action="${at}">${csrf(ctx)}<h2>${now ? T('Other days') : T('Which days?')}</h2><div class="pair"><div class="field"><label for="from">First closed day</label><input id="from" name="from" type="date" required min="${h.today(shop)}" value="${v.from || ''}"></div><div class="field"><label for="to">Last closed day <span class="hint">Leave it empty for one day</span></label><input id="to" name="to" type="date" min="${h.today(shop)}" value="${v.to || ''}"></div></div><button class="go">Tell everybody</button></form><p><a href="/app/s/${shop.id}">Back to Home</a></p>` }, status);
  };
  router.get('/app/s/:shop/closed', (ctx) => view(ctx, own(ctx)));
  router.post('/app/s/:shop/closed', inTurn(async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), v = { from: text(f, 'from', 10), to: text(f, 'to', 10) }, last = v.to || v.from, no = (k) => view(ctx, shop, v, T(WRONG[k]), 422);
    if (!isDate(v.from) || (v.from < h.today(shop) && !(isDate(v.to) && v.to >= h.today(shop)))) return no('from');
    if (!isDate(last) || last < v.from) return no('to');
    if (Date.parse(last) - Date.parse(v.from) > 366 * 86400000 || Date.parse(last) - app.now() > 800 * 86400000) return no('long');
    const next = h.factWith(shop, { from: v.from, to: last }), full = roomFor(ctx, shop, next.topic, next.body, next.old) || await tooLong(shop, [[next.topic, next.body]], next.old?.id || 0);
    if (full) return view(ctx, shop, v, full, 422);
    h.set(shop, { from: v.from, to: last });
    return back(shop, 'closed', 'saved');
  }));
  router.post('/app/s/:shop/closed/over', inTurn(async (ctx) => { const shop = own(ctx); await ctx.form(); h.over(shop); return back(shop, 'closed', 'saved'); }));
}
