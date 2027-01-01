// The page of a shop without a website: what customers see, and the form in which its owner fills it in and turns it on.
import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { isDemo, isPaused } from '../answer.js';
import { cleanPhone, localTime } from '../orders.js';
import { entitlement } from '../plans.js';
import { currencyOf, nameOf, showPrice, withUnit } from '../products.js';
import { shelf } from '../shelf.js';
import { coverage } from '../ready.js';
import { PARTS, EMPTY, card, hasHours, isDate, isTime, hasBreak, openNow, readTime, week } from '../shop-page.js';
import { localParts, shortDay } from '../time.js';
import { inkFor, rimFor } from '../widget-api.js';
import { N, T, UI, isUi, later, pageLang, setLang, wasChosen } from '../i18n.js';
import { csrf, note, tongues } from './layout.js';
import { truth } from '../truth.js';
import { truthBox } from './truth.js';
import { head, icon, tongue, wrong } from './parts.js';
import { reportLink } from './write.js';

const STEP = 24, SEARCH_FROM = 12, SHOWN_KINDS = 4, PHOTO_MAX = 1.2e6;
// What the button for asking the shop for something says. It opens the same part of the chat box as there.
const WANT = later({ order: 'Order', visit: 'Ask for a day and time', stay: 'Ask for a stay' });
const at = (shop) => `/c/${shop.key}`;
// The language of the shop counts, unless this visitor picked one.
const tune = (ctx, shop) => { if (!wasChosen() && !isUi(ctx.query.get('lang')) && isUi(shop.language)) setLang(shop.language); };
const WEEK = later(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']), dayName = (d) => T(WEEK[d]), longDay = (date) => dayName(new Date(`${date}T00:00:00Z`).getUTCDay());
// "+49 (0)151 …" is dialed without that 0.
const dial = (s) => (/^(?:\+|00)/.test(s) ? s.replace(/\(0\)/g, '') : s).replace(/[^\d+]/g, '');
const clock = (shop, t) => localTime(t, shop.timezone === 'Africa/Addis_Ababa' ? pageLang() : 'en');

const state = (shop, now) => {
  if (!now) return '';
  const u = now.until, t = u && clock(shop, u.time);
  const more = !u ? '' : now.open ? (u.days ? T`until ${longDay(u.date)}, ${t}` : T`until ${t}`) : !u.days ? T`opens at ${t}` : u.days === 1 ? T`opens tomorrow at ${t}` : u.days < 7 ? T`opens on ${longDay(u.date)} at ${t}` : T`opens again on ${shortDay(u.date)}`;
  return html`<p class="state${now.open ? ' on' : ''}"><i aria-hidden="true"></i><b>${now.open ? T('Open now') : T('Closed now')}</b>${more && html`<span>${more}</span>`}</p>`;
};
const hoursList = (shop, p, today) => html`<dl class="hours">${week(p).map(([a, b, h]) => {
  const day = dayName, now = a <= b ? today >= a && today <= b : today >= a || today <= b;
  return html`<div${now && raw(' class="now" aria-current="date"')}><dt>${a === b ? day(a) : T`${day(a)} to ${day(b)}`}</dt><dd>${!h ? T('Closed') : h[0] === h[1] ? T('Open day and night') : html`<span>${clock(shop, h[0])}</span> – <span>${clock(shop, h[1])}</span>`}</dd></div>`;
})}</dl>${p.break_from && html`<p class="soft">${T`Break: ${clock(shop, p.break_from)} – ${clock(shop, p.break_to)}`}</p>`}`;

const kindLine = (shop, p, k, tell) => html`<li${!k.stock && raw(' class="none"')}>${k.name && html`<span dir="auto"${tongue(k.name)}>${k.name}</span> `}${k.price === null ? (k.stock ? html`<span class="soft">${T('Ask for the price')}</span>` : '') : html`<b>${withUnit(showPrice(k.price, currencyOf(shop), pageLang()), p.unit)}</b>`}${!k.stock && html` <em>Sold out</em>`}${!k.stock && tell && html` <a class="tellme" href="${at(shop)}/back/${k.id}?lang=${pageLang()}" aria-label="${T`${nameOf(p, k)}: tell me when it is back`}">${T('Tell me when it is back')}</a>`}</li>`;
const product = (shop, p, pic, order, low, tell) => {
  const long = p.kinds.length > SHOWN_KINDS, most = long ? SHOWN_KINDS - 1 : p.kinds.length;
  // Of a long list, what somebody searched for and what is there comes first. The rest opens with a press.
  const rank = (k) => (low && k.name.toLowerCase().includes(low) ? 0 : k.stock ? 1 : 2), kinds = long ? p.kinds.map((k, i) => [k, rank(k), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([k]) => k) : p.kinds;
  return html`<li id="p${p.id}">${p.photo && html`<img src="${pic(p.photo)}" alt="" loading="lazy" decoding="async" width="400" height="400">`}<div><h3 dir="auto"${tongue(p.name)}>${p.name}</h3>${p.about && html`<p class="soft" dir="auto"${tongue(p.about)}>${p.about}</p>`}<ul class="kinds">${kinds.slice(0, most).map((k) => kindLine(shop, p, k, tell))}</ul>${long && html`<details class="rest"><summary>${N(kinds.length - most, 'and 1 more', 'and {1} more')}</summary><ul class="kinds">${kinds.slice(most).map((k) => kindLine(shop, p, k, tell))}</ul></details>`}</div>${order && p.kinds.some((k) => k.stock) && html`<a class="btn" href="${at(shop)}/chat" data-open-chat="order" data-product="${p.id}" aria-label="${T`Order: ${p.name}`}">${T('Order')}</a>`}</li>`;
};

// The whole page. In the preview the pictures come from the owner's own address, because the public one is still closed.
export function shopPage(app, ctx, shop, p, { preview = false } = {}) {
  // What the facts tell otherwise is left out until the owner has said which one is right.
  const { db, config } = app, me = at(shop), { hide } = truth(db, shop, p, app.now()), shows = (part) => p.shown.includes(part) && !hide.has(part), asks = shop.chat_on ? app.orders.open(shop) : [], now = openNow(hide.has('hours') ? { ...p, hours: EMPTY.hours } : p, app.now(), shop.timezone);
  const pic = (name) => (preview ? `/app/s/${shop.id}/photos/${name}` : `${me}/pic/${name}`), goodsPic = (name) => (preview ? pic(name) : `/w/v1/${shop.key}/photo/${name}`);
  const goods = shows('products') ? shelf(db, shop.id).filter((x) => x.on_page) : [], q = String(ctx.query.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 60), low = q.toLowerCase();
  const fits = (low ? goods.filter((x) => `${x.name}\n${x.about}\n${x.kinds.map((k) => k.name).join('\n')}`.toLowerCase().includes(low)) : goods).map((x) => [x, x.kinds.some((k) => k.stock) ? 0 : 1]).sort((a, b) => a[1] - b[1]).map(([x]) => x);
  // Somebody who finds it sold out can ask to hear once when it is back.
  const tell = !preview && app.waits.can(shop);
  const away = p.shown.includes('hours') && p.closed_from && (p.closed_to || p.closed_from) >= localParts(app.now(), shop.timezone).date;
  const n = Math.min(Math.max(STEP, Number(/^\d{1,5}$/.exec(ctx.query.get('n') || '')?.[0] || 0)), 1000), list = fits.slice(0, n).map((x) => (x.photo && !app.posts.hasPhoto(shop.id, x.photo) ? { ...x, photo: null } : x)), more = fits.length - list.length, here = preview ? `/app/s/${shop.id}/page/preview` : me, find = (o) => `${here}?${new URLSearchParams({ ...(q ? { q } : {}), ...o })}`;
  const phone = shows('phone') && p.phone, place = shows('place') && p.place, hours = shows('hours') && hasHours(p), plan = entitlement(db.get('SELECT * FROM accounts WHERE id=?', shop.account_id), app.now()), badge = !(plan.hideBadge && !shop.show_badge);
  const day = localParts(app.now(), shop.timezone).date, first = asks.find((m) => m !== 'order' || goods.some((x) => x.kinds.some((k) => k.stock))), says = p.line || (goods.length && shop.chat_on ? T`Products, prices and answers from ${shop.name}` : shop.name);
  // After a backup without photos, a picture can be gone. Then the page does without it.
  p = { ...p, logo: p.logo && app.posts.hasPhoto(shop.id, p.logo) ? p.logo : '', cover: p.cover && app.posts.hasPhoto(shop.id, p.cover) ? p.cover : '' };
  const shared = p.cover || p.logo || null, own = shared ? `${config.baseUrl}${me}/pic/${shared}` : list.find((x) => x.photo) ? `${config.baseUrl}/w/v1/${shop.key}/photo/${list.find((x) => x.photo).photo}` : `${config.baseUrl}${me}/card.png?c=${shop.color.slice(1)}`;
  const chat = (label, cls = '') => shop.chat_on && html`<a class="btn ${cls}" href="${me}/chat" data-open-chat="">${icon('questions')}${label}</a>`;
  const wanted = wasChosen() || isUi(ctx.query.get('lang')) || pageLang() !== 'en' ? pageLang() : String(ctx.req.headers['accept-language'] || 'en').split(/[,;]/)[0].slice(0, 12);
  const body = html`${preview && html`<div class="mine"><p><b>${p.is_on ? T('This is your page. Customers see it like this.') : T('Only you see this. Your page is not on yet.')}</b></p><div><form method="post" action="/app/s/${shop.id}/page/turn">${csrf(ctx)}<input type="hidden" name="on" value="${p.is_on ? 'no' : 'yes'}"><button${!p.is_on && raw(' class="go"')}>${p.is_on ? T('Turn the page off') : T('Turn the page on')}</button></form><a class="btn" href="/app/s/${shop.id}/page">Change it</a></div>${hide.size > 0 && html`<p>Something is left out here, because your facts say it differently. <a href="/app/s/${shop.id}/page">Choose what is right</a></p>`}</div>`}
${!preview && pageLang() === 'en' && !wasChosen() && !isUi(ctx.query.get('lang')) && shop.timezone === 'Africa/Addis_Ababa' && html`<nav class="wrap" aria-label="${T('Pick a language')}"><p class="langs"><a href="?lang=am" lang="am" hreflang="am">${UI.am}</a><a href="?lang=om" lang="om" hreflang="om">${UI.om}</a></p></nav>`}<header class="hero">${p.cover ? html`<img class="cover" src="${pic(p.cover)}" alt="" width="1200" height="514" fetchpriority="high">` : raw('<div class="weave"></div>')}<div class="wrap">${p.logo ? html`<img class="logo" src="${pic(p.logo)}" alt="" width="96" height="96">` : html`<span class="logo" aria-hidden="true">${[...shop.name.trim()][0].toUpperCase()}</span>`}
<h1 dir="auto"${tongue(shop.name)}>${shop.name}</h1>${p.line && html`<p class="line" dir="auto"${tongue(p.line)}>${p.line}</p>`}${(hours || away) && state(shop, now)}
<div class="acts">${first && html`<a class="btn go" href="${me}/chat" data-open-chat="${first}">${T(WANT[first])}</a>`}${chat(T('Ask a question'), first ? 'wide' : 'go wide')}${phone && html`<a class="btn" href="tel:${dial(phone)}">${icon('phone')}<span>${T('Call')}</span></a>`}</div></div></header>
<main id="main" class="wrap">${goods.length > 0 && html`<section aria-labelledby="goods"><h2 id="goods">What we offer</h2>
${(goods.length > SEARCH_FROM || q) && html`<form class="find" role="search" method="get" action="${here}"><label class="sr" for="q">Search the products</label><input id="q" name="q" type="search" maxlength="60" value="${q}" placeholder="${T('Search the products')}"><button aria-label="${T('Search')}">${icon('search')}</button></form>`}${q && html`<p class="soft" role="status">${N(fits.length, '{1} product fits', '{1} products fit')} <a href="${here}">${T('Show all')}</a></p>`}
<ul class="goods${list.some((x) => x.photo) ? '' : ' words'}">${list.map((x) => product(shop, x, goodsPic, asks.includes('order'), low, tell))}</ul>${more > 0 && html`<p class="more"><a class="btn" href="${find({ n: n + STEP })}#p${fits[n].id}">${T('Show more')}</a> <span class="soft">${T`${list.length} of ${fits.length}`}</span></p>`}</section>`}
${(hours || away || place || phone) && html`<div class="facts">${(hours || away) && html`<section aria-labelledby="hours"><h2 id="hours">${icon('clock')}<span>${T('Opening hours')}</span></h2>${away && html`<p class="shut">${(p.closed_to || p.closed_from) === p.closed_from ? T`Closed on ${shortDay(p.closed_from)}` : T`Closed from ${shortDay(p.closed_from)} to ${shortDay(p.closed_to)}`}</p>`}${hours && hoursList(shop, p, new Date(`${day}T00:00:00Z`).getUTCDay())}</section>`}
${(place || phone) && html`<section aria-labelledby="where"><h2 id="where">${icon('pin')}<span>${place ? T('Where to find us') : T('Reach us')}</span></h2>${place && html`<p class="place" dir="auto"${tongue(place)}>${place}</p><p><a class="btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}" target="_blank" rel="noopener noreferrer">Look for it on the map</a></p>`}${phone && html`<p>${T('Phone')}: <a class="tel" dir="ltr" href="tel:${dial(phone)}">${phone}</a></p>`}</section>`}</div>`}</main>
<footer><div class="wrap">${tongues(ctx)}${badge && html`<a href="${config.baseUrl}/">${T`Made with ${config.appName}`}</a>`}${!preview && html`<span class="tell">${reportLink(shop, pageLang(), T('Report this shop'))}</span>`}</div></footer>
${!preview && shop.chat_on && html`<div class="askbar"><div class="wrap">${chat(T('Ask a question'), first ? '' : 'go')}</div></div><script src="/widget.js" data-shop="${shop.key}" data-bar data-lang="${wanted}" data-config="${JSON.stringify(app.chatConfig(shop, wanted))}" async></script>`}`;
  const index = !preview && p.listed && !q && !ctx.query.has('n'), me2 = config.baseUrl + me;
  return html`<!doctype html>
<html lang="${pageLang()}" data-look="${shop.look}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${shop.name}</title>${!index && raw('<meta name="robots" content="noindex">')}<meta name="description" content="${says}">
<link rel="canonical" href="${me2}"><meta property="og:type" content="website"><meta property="og:title" content="${shop.name}"><meta property="og:description" content="${says}"><meta property="og:url" content="${me2}"><meta property="og:image" content="${own}"><meta name="twitter:card" content="${p.cover || !shared ? 'summary_large_image' : 'summary'}">
<link rel="stylesheet" href="/shop.css?v=${app.shopCss}"><link rel="stylesheet" href="${me}/look.css?c=${shop.color.slice(1)}">${p.logo ? html`<link rel="icon" href="${pic(p.logo)}">` : raw('<link rel="icon" href="/icon.svg" type="image/svg+xml">')}<meta name="theme-color" content="${shop.color}"></head><body${!preview && shop.chat_on && raw(' class="bar"')}><a class="skip" href="#main">Skip to the page</a>${body}</body></html>`;
}

export function shopPageRoutes(app, router, { own, show, back, text }) {
  const { db, posts } = app;
  const byKey = (ctx) => db.get('SELECT * FROM shops WHERE key=?', ctx.params.key);
  // The page counts only while it is on. A paused account has none, and its link opens the chat, which says that it is closed.
  const live = (shop) => { const p = shop && app.pages.get(shop.id); return p?.is_on && !isPaused(db, shop) && !isDemo(db, shop) ? p : null; };
  // Whether a product that is meant for the page stands on it right now.
  app.pages.shows = (shop, meant) => !!meant && !!live(shop)?.shown.includes('products');
  app.publicPage = (ctx, shop, slow = () => {}) => { const p = live(shop); if (!p) return null; slow(); tune(ctx, shop); return page(shopPage(app, ctx, shop, p)); };
  router.get('/c/:key/look.css', (ctx) => {
    const shop = byKey(ctx); if (!shop) throw new HttpError(404, 'There is no page at this address.');
    const [light, dark] = rimFor(shop.color);
    return { status: 200, headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'public, max-age=86400' }, body: `:root{--c:${shop.color};--i:${inkFor(shop.color)};--rl:${light};--rd:${dark}}` };
  });
  router.get('/c/:key/card.png', (ctx) => {
    const shop = byKey(ctx); if (!live(shop)) throw new HttpError(404, 'That photo is not here.');
    return { status: 200, headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' }, body: card(shop.color) };
  });
  router.get('/c/:key/pic/:name', (ctx) => {
    const shop = byKey(ctx), p = live(shop), name = ctx.params.name, file = p && [p.logo, p.cover].includes(name) && posts.readPhoto(shop.id, name);
    if (!file) throw new HttpError(404, 'That photo is not here.');
    return { status: 200, headers: { 'content-type': file.type, 'cache-control': 'public, max-age=3600', 'cross-origin-resource-policy': 'cross-origin' }, body: file.data };
  });

  // ---- The owner's form
  const DAYS = [1, 2, 3, 4, 5, 6, 0];
  const upload = (ctx, shop, id, label, hint, name, most) => html`<div class="field"><label for="${id}-file">${label} <span class="hint">${hint}</span></label><input type="hidden" id="${id}-name" name="${id}" value="${name || ''}"><img class="photo" id="${id}-view" alt="${label}"${name ? raw(` src="/app/s/${shop.id}/photos/${name}"`) : raw(' hidden')}><input type="file" id="${id}-file" accept="image/jpeg,image/png,image/webp" data-most="${most}" data-to="/app/s/${shop.id}/photos" data-csrf="${ctx.csrf}"><div class="row"><button type="button" class="plain danger" id="${id}-drop"${name ? '' : raw(' hidden')}>Remove the picture</button><span class="soft small" id="${id}-note" role="status"></span></div></div>`;
  const tick = (name, value, on, label, hint = '') => html`<label class="check"><input type="checkbox" name="${name}" value="${value}"${on && raw(' checked')}><span>${label}${hint && html`<br><span class="soft small">${hint}</span>`}</span></label>`;
  const form = (ctx, shop, v, errors = [], status) => {
    const base = `/app/s/${shop.id}`, link = `${app.config.baseUrl}/c/${shop.key}`, saved = app.pages.get(shop.id), have = coverage(db, shop).have, said = (key) => { const f = have.find((q) => q.key === key)?.fact; return f && html`<p class="soft small">${T('Your facts say:')} <span dir="auto"${tongue(f.body)}>${f.body.slice(0, 200)}</span></p>`; };
    const goods = db.get('SELECT count(*) n, coalesce(sum(on_page),0) shown FROM products WHERE shop_id=?', shop.id), asks = shop.chat_on ? app.orders.open(shop) : [], clocks = (d, i) => html`<input type="time" name="${i ? 'to' : 'from'}${d}" value="${v.hours[d]?.[i] || ''}" aria-label="${i ? T`${dayName(d)}: closes at` : T`${dayName(d)}: opens at`}"${wrong(errors.length > 0 && v.hours[d] && !isTime(v.hours[d][i]))}>`;
    return show(ctx, { title: T('Your page'), shop, tab: 'page', body: html`${head('Your page', 'For shops without a website. Your products, your hours and your place on one page, with the chat on it.')}${errors.map((e) => note('bad', e))}${!errors.length && truthBox(app, ctx, shop, 'page')}
${v.is_on && !isPaused(db, shop) ? html`<div class="note good"><p><b>Your page is on.</b> What you save here is on it at once.</p><pre id="link">${link}</pre><div class="row"><button type="button" class="go" data-copy="#link">Copy the link</button><a class="btn" href="/c/${shop.key}" target="_blank">Open it</a><form class="inline" method="post" action="${base}/page/turn">${csrf(ctx)}<input type="hidden" name="on" value="no"><button>Turn the page off</button></form></div></div>` : isPaused(db, shop) ? html`<div class="note"><p>${v.is_on ? T('Your page is closed while your account is paused. It opens again by itself after that.') : T('Your page is off, and it can\'t be turned on while your account is paused.')}</p></div>` : html`<div class="note"><p><b>Your page is not on yet.</b> Fill in what you like, look at it, and then turn it on. Until then, your link opens only the chat.</p>${saved && html`<p><a class="btn" href="${base}/page/preview">See how it looks</a></p>`}</div>`}
<form class="mid" data-cols method="post" action="${base}/page">${csrf(ctx)}<button class="sr" name="do" value="save" tabindex="-1" aria-hidden="true">Save</button>${v.same && note('warn', T('The hours are filled in, but not saved yet. Look at them, then press the button at the end of this page.'))}<div class="card"><h2>${icon('photo')} The top of the page</h2>
${upload(ctx, shop, 'logo', T('Logo or small picture'), T('Optional. Best when it is as wide as it is high'), v.logo, 400)}${upload(ctx, shop, 'cover', T('Large picture'), T('Optional. A wide photo of your shop or of what you sell'), v.cover, 1400)}
<div class="field"><label for="line">One line about your shop <span class="hint">Optional. Such as: Handmade baskets and coffee pots, since 1998</span></label><input id="line" name="line" maxlength="120" value="${v.line}"></div><p class="soft small">Your shop's name and color come from <a href="${base}/settings">Settings</a>.</p></div>
<div class="card"><h2>${icon('bag')} Products</h2>${tick('shown', 'products', v.shown.includes('products'), T('Show my products with their prices'), T('A product can be left out: open it and take away its tick.'))}<p class="soft small">${goods.n ? T`${goods.shown} of ${goods.n} are on the page.` : T('You have no products yet.')} <a href="${base}/products">Open products</a></p>${asks.length ? '' : html`<p class="soft small">Customers can also order here, or ask for a day. Turn that on under <a href="${base}/products">Products</a>.</p>`}</div>
<div class="card"><h2>${icon('clock')} Opening hours</h2>${tick('shown', 'hours', v.shown.includes('hours'), T('Show my opening hours, and whether I am open now'))}${said('q0')}<p class="soft small">Leave a day empty when you are closed. The chat goes by your facts. When the two say different hours, you are asked which one is right.</p>
<div class="openings" id="openings"><div aria-hidden="true"><span></span><small>${T('Opens')}</small><small>${T('Closes')}</small></div>${DAYS.map((d) => html`<div role="group" aria-label="${dayName(d)}"><span>${dayName(d)}</span>${clocks(d, 0)}${clocks(d, 1)}</div>`)}</div><p><button name="do" value="same" formnovalidate>Use Monday's hours from Tuesday to Saturday</button></p>
<div class="pair"><div class="field"><label for="bf">Break from <span class="hint">Optional. On every open day</span></label><input id="bf" name="break_from" type="time" value="${v.break_from}"></div><div class="field"><label for="bt">Break until <span class="hint">When you open again</span></label><input id="bt" name="break_to" type="time" value="${v.break_to}"></div></div>
<div class="pair"><div class="field"><label for="cf">Closed from <span class="hint">Optional. For a holiday</span></label><input id="cf" name="closed_from" type="date" value="${v.closed_from}"></div><div class="field"><label for="ct">Closed until <span class="hint">The last closed day</span></label><input id="ct" name="closed_to" type="date" value="${v.closed_to}"></div></div></div>
<div class="card"><h2>${icon('pin')} Place and phone</h2><div class="field"><label for="place">Where you are <span class="hint">So that somebody can find you</span></label><textarea id="place" name="place" rows="2" maxlength="200">${v.place}</textarea>${said('q4')}</div>${tick('shown', 'place', v.shown.includes('place'), T('Show my place on the page'))}
<div class="field after"><label for="phone">Phone number for customers <span class="hint">Everybody who opens the page can see it</span></label><input id="phone" name="phone" type="tel" maxlength="25" dir="ltr" value="${v.phone}"${wrong(errors.phone)}>${said('q5')}</div>${tick('shown', 'phone', v.shown.includes('phone'), T('Show my phone number, with a button to call'))}</div>
<div class="card"><h2>${icon('web')} Search engines</h2>${tick('listed', 'yes', v.listed, T('Search engines such as Google may list my page'), T('Without this tick, only people with your link or your poster find it. With it, being found can take weeks, and nobody can promise it.'))}</div>
<div class="row"><button class="go big" name="do" value="save">${v.is_on ? T('Save') : T('Save and see how it looks')}</button></div></form>` }, status);
  };
  router.get('/app/s/:shop/page', (ctx) => { const shop = own(ctx); const x = app.holidays.kept(shop); return form(ctx, shop, app.pages.get(shop.id) || { ...EMPTY, ...(x && { closed_from: x.from, closed_to: x.to }) }); });
  router.post('/app/s/:shop/page', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), old = app.pages.get(shop.id), errors = [], say = (k, max) => text(f, k, max).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ''), time = (k) => readTime(say(k, 20)), pic = (k) => /^[\w-]+\.\w+$/.exec(say(k, 70))?.[0] || null;
    const typed = Array.from({ length: 7 }, (_, d) => [time(`from${d}`), time(`to${d}`)]), v = { is_on: old?.is_on || 0, listed: f.get('listed') === 'yes', line: say('line', 120).replace(/\s+/g, ' '), place: say('place', 200), phone: say('phone', 40), hours: typed.map((h) => (h[0] || h[1] ? h : null)), break_from: time('break_from'), break_to: time('break_to'), closed_from: say('closed_from', 10), closed_to: say('closed_to', 10), logo: pic('logo'), cover: pic('cover'), shown: PARTS.filter((x) => f.getAll('shown').includes(x)) };
    if (f.get('do') === 'same') { if (v.hours[1]) for (const d of [2, 3, 4, 5, 6]) v.hours[d] = [...v.hours[1]]; return form(ctx, shop, { ...v, same: !!v.hours[1] }, v.hours[1] ? [] : [T('Fill in Monday first.')]); }
    for (const d of DAYS) if (v.hours[d] && !v.hours[d].every(isTime)) errors.push(v.hours[d].every(Boolean) ? T`${dayName(d)}: this time could not be read. Write it like 08:30 or 18:00.` : T`${dayName(d)} needs both times: when you open and when you close.`);
    if (!!v.break_from !== !!v.break_to || (v.break_from && !(isTime(v.break_from) && isTime(v.break_to) && v.break_to !== v.break_from))) errors.push(T('The break needs a beginning and a later end.'));
    else if (v.break_from && !errors.length && !hasBreak(v)) errors.push(T('The break has to be inside your opening hours.'));
    if (v.closed_to && !v.closed_from) v.closed_from = localParts(app.now(), shop.timezone).date;
    if ((v.closed_from && !isDate(v.closed_from)) || (v.closed_to && !isDate(v.closed_to)) || (v.closed_to && v.closed_to < v.closed_from)) errors.push(T('The last closed day has to come after the first one.'));
    if (v.phone) { const ok = cleanPhone(v.phone, shop.timezone); if (ok) v.phone = ok; else { errors.push(T('Please check the phone number.')); errors.phone = true; } }
    for (const k of ['logo', 'cover']) if ((v[k] && posts.readPhoto(shop.id, v[k]))?.data.length > PHOTO_MAX) errors.push(T('This photo is too large for customers with a slow connection. Pick a smaller one, or use a newer browser, which makes it smaller by itself.'));
    for (const k of ['logo', 'cover']) if (v[k] && !posts.readPhoto(shop.id, v[k])) { v[k] = null; errors.push(T('Your photo is no longer here, because the page was open for a long time. Please add it again.')); }
    if (errors.length) return form(ctx, shop, v, errors, 422);
    db.tx(() => { app.pages.save(shop.id, v, app.now()); app.holidays.follow(shop, old, v); });
    for (const k of ['logo', 'cover']) if (old?.[k] && old[k] !== v[k]) posts.dropPhoto(shop.id, old[k]);
    return v.is_on ? back(shop, 'page', 'saved') : redirect(`/app/s/${shop.id}/page/preview`);
  });
  router.get('/app/s/:shop/page/preview', (ctx) => {
    const shop = own(ctx), p = app.pages.get(shop.id);
    if (!p) return redirect(`/app/s/${shop.id}/page`);
    return page(shopPage(app, ctx, shop, p, { preview: true }));
  });
  router.post('/app/s/:shop/page/turn', async (ctx) => {
    const shop = own(ctx), on = (await ctx.form()).get('on') === 'yes';
    if (!app.pages.turn(shop.id, on, app.now())) return redirect(`/app/s/${shop.id}/page`);
    return back(shop, 'page', on ? 'pageon' : 'pageoff');
  });
}
