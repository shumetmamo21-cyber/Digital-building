// The secret link to a shop that was prepared for its owner: look at it, ask it something, and take it over with one press.
import { html, raw } from '../html.js';
import { HttpError, cookies, page, redirect } from '../http.js';
import { currencyOf, showPrice, withUnit } from '../products.js';
import { shelf } from '../shelf.js';
import { MOST_QUESTIONS } from '../prepared.js';
import { readyFor } from '../ready.js';
import { TRIAL_DAYS, entitlement } from '../plans.js';
import { ROBOT } from '../numbers.js';
import { inDanger } from '../answer.js';
import { showDay } from '../time.js';
import { N, T, isUi, pageLang, withLang } from '../i18n.js';
import { csrf, note, sitePage } from './layout.js';
import { tryOnce } from './path.js';

// Not in search engines, and the address of this page is told to no other website.
// Telegram, WhatsApp and others look at a link before anybody presses it.
const crawls = (req) => ROBOT.test(String(req.headers['user-agent'] || 'bot'));
const HEAD = { 'referrer-policy': 'same-origin', 'x-robots-tag': 'noindex, nofollow, noarchive', 'cache-control': 'no-store' };
export function readyRoutes(app, router) {
  const { db, config } = app;
  const show = (ctx, title, body, status = 200) => page(sitePage(app, ctx, { title, index: false, script: true, bare: 'tongues', body: html`<div class="wrap prose ready">${body}</div>` }), status, HEAD);
  // In the language of the shop, until the visitor picks another one.
  const inTongue = (ctx, shop, run) => (ctx.query.get('lang') || ctx.account || isUi(cookies(ctx.req).lang) || !isUi(shop?.language) ? run() : withLang(shop.language, run));
  const lost = (ctx) => show(ctx, T('This link is over'), html`<h1>${T('This link is over')}</h1><p>${T('Nobody took the shop in time, or there is a newer link. Ask the person who sent it to you.')}</p>`, 404);
  const taken = (ctx) => show(ctx, T('This shop has its owner'), html`<h1>${T('This shop has its owner')}</h1><p>${T('Somebody took it over with this link. Is it you? Then sign in.')}</p><p><a class="btn go" href="/login">Sign in</a></p>`);
  const find = (ctx) => { if (!app.limiter.ok(`ready:${ctx.ip}`, 120, 600000)) throw new HttpError(429, 'Please wait a minute, then try again.'); return app.prepared.find(ctx.params.token); };
  const view = (ctx, { p, shop }, { q = '', r = null, error = '' } = {}, status) => {
    const at = `/ready/${ctx.params.token}`, facts = db.all('SELECT topic, body FROM facts WHERE shop_id=? AND kind_id IS NULL ORDER BY id', shop.id), goods = shelf(db, shop.id), cur = currencyOf(shop), kinds = goods.flatMap((g) => g.kinds.map((k) => ({ name: k.name ? `${g.name}, ${k.name}` : g.name, k, unit: g.unit })));
    const asks = readyFor(shop).filter((x) => facts.some((f) => x.re.test(f.topic))).slice(0, 3).map((x) => x.ask), open = app.setup.canSignUp(), mine = ctx.account, sale = kinds[0] && T`What does ${kinds[0].name} cost?`, hints = [...new Set([...(sale ? [sale] : []), ...asks])].slice(0, 3);
    return show(ctx, shop.name, html`<h1 dir="auto">${shop.name}</h1><p class="lead">${T`We prepared a chat for this shop, as you agreed. It answers customers only from what stands below. Try it, and take it over if you like it.`}</p>
<section class="card" aria-labelledby="ask"><h2 id="ask">${T('Ask it what a customer would ask')}</h2>${note('bad', error)}${r && html`<div class="talk" data-said><div class="visitor" dir="auto">${q}</div><div class="${r.status}" dir="auto" lang="${r.lang}">${r.text}</div></div>${r.status === 'passed' && !r.danger && html`<p class="note small">${T('This is only a try, so nobody got this question. Later such a question goes to the owner, who answers it once. Do you want something changed? Write to the person who sent you this link.')}</p>`}`}
<form method="post" action="${at}">${mine && csrf(ctx)}<div class="field"><label for="q">${T('Your question')}</label><input id="q" name="q" required maxlength="500" autocomplete="off" value=""></div><button>${T('Ask')}</button></form>${hints.length > 0 && html`<form class="row gap" method="post" action="${at}">${mine && csrf(ctx)}${hints.map((h) => html`<button class="plain" name="q" value="${h}">${h}</button>`)}</form>`}</section>
<section aria-labelledby="knows"><h2 id="knows">${T('What it knows')}</h2>${facts.length + kinds.length === 0 && html`<p class="soft">${T('Nothing yet. Please come back later.')}</p>`}${facts.length > 0 && html`<ul class="lines">${facts.map((f) => html`<li dir="auto"><b>${f.topic}</b>${f.body}</li>`)}</ul>`}${kinds.length > 0 && html`<details${kinds.length <= 8 ? raw(' open') : ''}><summary>${N(kinds.length, 'One product with its price', '{1} products with their prices')}</summary><ul class="lines">${kinds.map(({ name, k, unit }) => html`<li dir="auto"><b>${name}</b>${k.price === null ? T('No price yet') : withUnit(showPrice(k.price, cur, pageLang()), unit)}${!k.stock && ` · ${T('Sold out')}`}</li>`)}</ul></details>`}<p class="soft small">${T('Is something wrong? You can change all of it as soon as the shop is yours.')}</p></section>
<section class="card" aria-labelledby="take"><h2 id="take">${T('Make this shop yours')}</h2>${mine && shop.account_id === mine.id ? html`<p>${T('You prepared this shop. Its owner sees a button here that makes it theirs.')}</p>` : open ? html`<p>${mine ? T('It goes into your account, with the plan that you have now. Everything above goes along. Before that, no customer can see it.') : T`It is free for ${TRIAL_DAYS} days, and no card is needed. Everything above goes along. Before that, no customer can see it.`}${mine && !entitlement(mine, app.now()).active && html` <b>${T('You have no plan right now, so the chat would pass every question to you.')}</b>`}</p>${mine ? (!app.prepared.may(p, mine.email) ? html`<p>${T('This shop was prepared for another email address. Use the address that you gave us.')}</p>` : app.prepared.room4(mine) ? html`<form method="post" action="${at}/take">${csrf(ctx)}<button class="go">${T('Add it to my account')}</button></form><p class="soft small">${T`You are signed in as ${mine.email}.`}</p>` : html`<p>${T('Your plan has no room for another shop.')} <a href="/app/billing">See the plans</a></p>`) : html`<p><a class="btn go" href="/signup?ready=${ctx.params.token}&amp;lang=${pageLang()}">${T('Make it mine')}</a></p><p class="soft small">${T('Do you have an account already? Sign in first, and then open this link again.')} <a href="/login">${T('Sign in')}</a></p>`}` : html`<p>${T`${config.appName} is not open yet. You can try the chat now, and take the shop over as soon as it opens.`}</p>`}<p class="soft small">${T`If nobody takes it, it is deleted with everything in it on ${showDay(p.ends_at, 'UTC')}.`}</p></section>`, status);
  };
  const run = (what) => (ctx) => { const f = find(ctx); return !f ? lost(ctx) : f.taken ? taken(ctx) : inTongue(ctx, f.shop, () => what(ctx, f)); };
  router.get('/ready/:token', run((ctx, f) => { if (!ctx.isAdmin && !crawls(ctx.req)) app.prepared.opened(f.p); return view(ctx, f); }));
  router.post('/ready/:token', run(async (ctx, f) => {
    const q = String((await ctx.form()).get('q') || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 500); if (!q) return view(ctx, f);
    // Each answer costs the app's owner money, and the link may be in the wrong hands.
    if (!app.limiter.ok(`ready-ip:${ctx.ip}`, 15, 600000) || !app.limiter.ok(`ready-ask:${f.p.id}`, MOST_QUESTIONS, 86400000)) return view(ctx, f, { error: T('That was a lot of questions. Please try again later.') }, 429);
    // Nobody reads what is written here, so somebody in danger is told only whom to call.
    const danger = inDanger(q); if (danger) return view(ctx, f, { q, r: { status: 'passed', danger: true, text: danger.alone, lang: danger.lang } });
    const r = await tryOnce(app, f.shop, q);
    // How many questions came through the link. Not whose, and not which.
    if (!ctx.isAdmin) db.run('UPDATE prepared SET asked=asked+1 WHERE id=?', f.p.id);
    return view(ctx, f, { q, r });
  }));
  router.post('/ready/:token/take', run(async (ctx, f) => {
    ctx.need(); await ctx.form(); const a = ctx.account;
    if (!app.setup.canSignUp()) return view(ctx, f);
    if (!app.prepared.may(f.p, a.email)) return view(ctx, f, { error: T('This shop was prepared for another email address. Use the address that you gave us.') }, 403);
    const id = app.prepared.take(f.p, a); return id ? redirect(`/app/s/${id}?ok=mine`) : view(ctx, f, { error: T('This shop could not be added. Confirm your email address first, or look whether your plan has room.') }, 422);
  }));
}
