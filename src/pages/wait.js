// What a customer opens for "Tell me when it is back": the page for one thing that is sold out, and the two pages behind the links in the emails.
import { html, raw } from '../html.js';
import { HttpError, page } from '../http.js';
import { LANGS, STRINGS } from '../lang.js';
import { fill, ow } from '../order-words.js';
import { pageLang } from '../i18n.js';
import { csrf, slipPage } from './layout.js';
import { tongue } from './parts.js';

const HEAD = { 'referrer-policy': 'same-origin', 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'no-store' };
export function waitRoutes(app, router) {
  const { db, limiter } = app;
  const langOf = (ctx) => { const l = ctx.query.get('lang'); return LANGS.includes(l) ? l : pageLang(); };
  const sheet = (lang, title, body, { look, status = 200 } = {}) => page(slipPage(app, { title, tongue: lang, look, body: html`<main class="slip"${lang === 'ar' && raw(' dir="rtl"')}>${body}</main>` }), status, HEAD);
  const slow = (ctx, what, most, ms = 60000) => { if (!limiter.ok(`${what}:${ctx.ip}`, most, ms)) throw new HttpError(429, 'Please wait a minute, then try again.'); };
  // ---- One thing that is sold out. Opened from the shop's page, and it needs no scripts.
  const thing = (ctx, shop, k, { error = '', good = '', typed = '' } = {}, status = 200) => {
    const lang = langOf(ctx), W = ow(lang), ways = app.waits.ways(shop), self = `/c/${shop.key}/back/${k.id}?lang=${lang}`, can = app.waits.can(shop);
    return sheet(lang, W.tellMe, html`<p class="by" dir="auto">${shop.name}</p><h1>${W.tellMe}</h1><p class="lead"><b dir="auto"${tongue(k.full)}>${k.full}</b></p>
${good ? html`<p class="note good" role="status" data-said>${good}</p>` : k.stock ? html`<p class="note good">${W.tellThere}</p>` : !can ? html`<p class="note">${STRINGS[lang].off}</p>` : html`<p>${W.tellHow}</p>${ways.tg && html`<p><a class="btn go" href="${ways.tg}${k.id}" target="_blank" rel="noopener noreferrer">${W.tellTg}</a></p>`}${ways.mail && html`<form method="post" action="${self}">${csrf(ctx)}${ways.tg && html`<h2>${W.tellOr}</h2>`}${error && html`<p class="note bad" role="alert" id="bad" data-said>${error}</p>`}<div class="field"><label for="email">${W.tellMail}</label><input id="email" name="email" type="email" autocomplete="email" maxlength="200" required dir="ltr" value="${typed}"${error && raw(' aria-invalid="true" aria-describedby="bad"')}></div><button class="${ways.tg ? '' : 'go'}">${W.tellGo}</button></form>`}`}<p><a href="/c/${shop.key}">${shop.name}</a></p>`, { look: shop.look, status });
  };
  const found = (ctx) => { slow(ctx, 'waitpage', 120); const shop = db.get('SELECT * FROM shops WHERE key=?', ctx.params.key), k = shop && /^\d{1,15}$/.test(ctx.params.kind) && app.waits.kind(shop, ctx.params.kind); if (!k) throw new HttpError(404, 'That is not here any more.'); return { shop, k }; };
  router.get('/c/:key/back/:kind', (ctx) => { const { shop, k } = found(ctx); return thing(ctx, shop, k); });
  router.post('/c/:key/back/:kind', async (ctx) => {
    const { shop, k } = found(ctx), lang = langOf(ctx), W = ow(lang), typed = String((await ctx.form()).get('email') || '').slice(0, 200);
    if (!app.waits.mayAsk(shop, ctx.ip)) return thing(ctx, shop, k, { error: STRINGS[lang].slow, typed }, 429);
    const r = app.waits.byMail(shop, typed, k.id, lang);
    return r.say ? thing(ctx, shop, k, { good: W[r.say] }) : thing(ctx, shop, app.waits.kind(shop, k.id) || k, { error: W[r.error] || STRINGS[lang].slow, typed }, r.error === 'slow' ? 429 : 422);
  });

  // ---- The links in the emails. Each one opens a page with one button, because some mail programs open every link by themselves.
  const over = (lang, W) => sheet(lang, W.tellMe, html`<h1>${W.tellMe}</h1><p>${W.tellOver}</p>`, { status: 404 });
  const asked = (ctx) => { slow(ctx, 'waitlink', 60); return app.waits.asked(ctx.query.get('id'), ctx.query.get('k')); };
  router.get('/wait/yes', (ctx) => {
    const w = asked(ctx), lang = langOf(ctx), W = ow(lang); if (!w) return over(lang, W);
    const shop = db.get('SELECT * FROM shops WHERE id=?', w.shop_id), k = app.waits.kind(shop, w.kind_id), off = app.waits.offLink(shop.id, w.mark, lang);
    return sheet(lang, W.tellMe, w.yes_at ? html`<p class="by" dir="auto">${shop.name}</p><h1>${W.tellMe}</h1><p class="note good" role="status">${W.tellDone}</p><p><a href="${off}">${W.tellNever}</a></p>` : html`<p class="by" dir="auto">${shop.name}</p><h1>${W.tellMe}</h1><p>${fill(W.tellSure, k.full)}</p><form method="post" action="/wait/yes?id=${w.id}&k=${ctx.query.get('k')}&lang=${lang}">${csrf(ctx)}<button class="go">${W.tellYes}</button></form><p class="soft">${W.tellHow}</p><p><a href="${off}">${W.tellNever}</a></p>`, { look: shop.look });
  });
  router.post('/wait/yes', async (ctx) => {
    const w = asked(ctx), lang = langOf(ctx), W = ow(lang); await ctx.form(); if (!w) return over(lang, W);
    app.waits.yes(w);
    const shop = db.get('SELECT * FROM shops WHERE id=?', w.shop_id);
    return sheet(lang, W.tellMe, html`<p class="by" dir="auto">${shop.name}</p><h1>${W.tellMe}</h1><p class="note good" role="status" data-said>${W.tellDone}</p><p><a href="/c/${shop.key}">${shop.name}</a></p>`, { look: shop.look });
  });
  const mark = (ctx) => { slow(ctx, 'waitlink', 60); const m = ctx.query.get('m'), k = ctx.query.get('k'); return app.waits.isOff(m, k) ? m : ''; };
  const offPage = (ctx, m, said = '') => {
    const lang = langOf(ctx), W = ow(lang), never = app.waits.never(m), self = `/wait/off?s=0&m=${m}&k=${ctx.query.get('k')}&lang=${lang}`;
    return sheet(lang, W.tellNever, html`<h1>${W.tellNever}</h1>${said || never ? html`<p class="note good" role="status" data-said>${said || W.tellNeverDid}</p>` : html`<p>${W.tellNeverAsk}</p>`}${!said && html`<form method="post" action="${self}">${csrf(ctx)}${never && html`<input type="hidden" name="do" value="allow">`}<button class="${never ? '' : 'go'}">${never ? W.tellAgain : W.tellNever}</button></form>`}`);
  };
  router.get('/wait/off', (ctx) => { const m = mark(ctx), lang = langOf(ctx); return m ? offPage(ctx, m) : over(lang, ow(lang)); });
  // The button of a mail program sends "List-Unsubscribe=One-Click" without a page of ours. Its link carries its own proof.
  router.post('/wait/off', async (ctx) => {
    const m = mark(ctx), lang = langOf(ctx), W = ow(lang); if (!m) return over(lang, W);
    const allow = /^application\/x-www-form-urlencoded/i.test(ctx.req.headers['content-type'] || '') && (await ctx.form()).get('do') === 'allow';
    if (allow) { app.waits.allow(m); return offPage(ctx, m, W.tellAgainDid); }
    app.waits.off(m);
    return offPage(ctx, m);
  });
}
