// Two forms: "Write to us", for shop owners and for everybody else, and "Report this shop", for a shop's customers. Both lead to src/support.js.
import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { validEmail } from '../auth.js';
import { isDemo } from '../answer.js';
import { MOST_TEXT } from '../support.js';
import { REPORT_LANGS, rw } from '../report-words.js';
import { T, lang } from '../i18n.js';
import { csrf, note, slipPage } from './layout.js';
import { icon, wrong } from './parts.js';

const long = (f, k, max) => String(f.get(k) ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
const mailOf = (f) => String(f.get('email') || '').trim().toLowerCase().slice(0, 300);
// People don't see this field, and a screen reader passes it by. A program that fills in every field gives itself away.
const trap = (label) => html`<div class="sr" aria-hidden="true"><label for="more-about">${label}</label><input id="more-about" name="more_about" tabindex="-1" autocomplete="off"></div>`;
const trapped = (f) => !!String(f.get('more_about') || '').trim();
// The page somebody came from, without a secret link and without what stood behind the "?".
const pathOf = (v) => (/^\/[^/\\]/.test(v) ? v : '').replace(/[?#].*/, '').replace(/^\/(ready|r)\/.*/, '/$1/…').slice(0, 120);
export const cameFrom = (ctx) => { try { const u = new URL(ctx.req.headers.referer); if (u.origin === new URL(ctx.base).origin && u.pathname !== ctx.path) return pathOf(u.pathname); } catch { /* no address, so it is this page */ } return pathOf(ctx.path); };

// The form as a card. It stands on the contact page and in Help, and on a page of its own when something in it has to be put right.
export const writeCard = (app, ctx, { title = html`<h2>${icon('mail')} Write to us</h2>`, from = cameFrom(ctx), email = '', body = '', bad = '' } = {}) => {
  const to = app.config.supportEmail, me = ctx.account;
  return html`<div class="card" id="write">${title}<p>Say what you wanted to do, and what you saw instead.</p><form class="mid" method="post" action="/write">${me && csrf(ctx)}<input type="hidden" name="from" value="${from}">${!me && html`<div class="field"><label for="w-email">Your email address <span class="hint">We answer there</span></label><input id="w-email" name="email" type="email" autocomplete="email" required maxlength="200" value="${email}"${wrong(bad === 'email')}></div>`}
<div class="field"><label for="w-text">Your message</label><textarea id="w-text" name="text" rows="5" required maxlength="${MOST_TEXT}"${wrong(bad === 'text')}>${body}</textarea></div>${trap(T('Leave this empty'))}${me && html`<p class="soft small">We answer to ${me.email}.</p>`}<button class="go">Send</button></form>${to && html`<p class="soft small after">Do you want to send a picture of the screen too? Then <a href="mailto:${to}?subject=${encodeURIComponent(T`Help with ${app.config.appName}`)}">write an email</a> to ${to}.</p>`}</div>`;
};
export function writeRoutes(app, router, { send }) {
  const { config, db } = app;
  // Without a support address nobody has said who answers. Then only people with an account can write, and it stands on Admin.
  const open = (ctx) => { if (!config.supportEmail && !ctx.account) throw new HttpError(404, 'There is no page at this address.'); };
  const form = (ctx, v = {}, error = '', status) => send(ctx, { title: T('Write to us'), index: false, body: html`<div class="wrap prose"><h1>Write to us</h1>${note('bad', error)}${writeCard(app, ctx, { title: '', ...v })}</div>` }, status);
  router.get('/write', (ctx) => {
    open(ctx);
    if (ctx.query.get('ok')) return send(ctx, { title: T('Write to us'), index: false, body: html`<div class="wrap prose"><h1>Thank you</h1><p class="lead">Your message is on its way. A person reads it, and answers by email.</p><p><a class="btn go" href="${ctx.account ? '/app' : '/'}">${ctx.account ? T('Back to my shop') : T('Go to the front page')}</a></p></div>` });
    return form(ctx);
  });
  router.post('/write', async (ctx) => {
    open(ctx);
    const f = await ctx.form(), body = long(f, 'text', MOST_TEXT), email = mailOf(f), from = pathOf(String(f.get('from') || '')), v = { from, email, body };
    if (trapped(f)) return redirect('/write?ok=1');
    if (!ctx.account && !validEmail(email)) return form(ctx, { ...v, bad: 'email' }, T('Please check the email address.'), 422);
    if (!body) return form(ctx, { ...v, bad: 'text' }, T('Please write your message.'), 422);
    const said = app.support.add({ kind: ctx.account ? 'owner' : 'visitor', account: ctx.account, email, body, page: from, lang: lang(), ip: ctx.ip });
    if (said === 'often') return form(ctx, v, config.supportEmail ? T`Too many messages came in today. Please write an email to ${config.supportEmail} instead, or try again tomorrow.` : T('Too many messages came in today. Please try again tomorrow.'), 429);
    return redirect('/write?ok=1');
  });

  // ---- Report a shop, in the eight languages of the chat. It is there for each shop, also when its chat is closed, since that is when somebody may need it.
  const shopOf = (ctx) => { const s = db.get('SELECT * FROM shops WHERE key=?', ctx.params.key); if (!s || isDemo(db, s) || app.prepared.is(s.id)) throw new HttpError(404, 'There is no page at this address.'); return s; };
  const reportPage = (ctx, shop, { done = false, body = '', email = '', bad = '' } = {}, status) => {
    const l = reportLang(ctx), W = rw(l), at = `/c/${shop.key}`, ok = shop.chat_on || app.pages.isOn(shop.id), hint = (id, text) => html`<span class="hint" id="${id}">${text}</span>`;
    return page(slipPage(app, { title: `${W.link}: ${shop.name}`, tongue: l, look: shop.look, body: html`<main class="slip"${l === 'ar' && raw(' dir="rtl"')}><p class="by" dir="auto">${shop.name}</p>${done ? html`<h1>${W.thanks}</h1><p>${W.next}</p><p class="note">${W.paid}</p>` : html`<h1>${W.link}</h1><p>${W.lead} ${W.order}</p>
${bad && html`<p class="note bad" role="alert" id="said" data-said>${W[bad]}</p>`}<form method="post" action="${at}/report?lang=${l}">${ctx.account && csrf(ctx)}<div class="field"><label for="what">${W.what}</label><textarea id="what" name="text" rows="6" required maxlength="${MOST_TEXT}"${wrong(bad === 'empty')}>${body}</textarea></div>
<div class="field"><label for="email">${W.email}</label>${hint('email-h', W.free)}<input id="email" name="email" type="email" maxlength="200" autocomplete="email" dir="ltr" value="${email}" aria-describedby="email-h${bad === 'badEmail' ? ' said' : ''}"${bad === 'badEmail' && raw(' aria-invalid="true"')}></div>${trap(W.trap)}<p class="soft small">${W.quiet}</p><button class="go">${W.send}</button></form><p class="note">${W.paid}</p>`}${ok && html`<p><a class="btn" href="${at}">${W.back}</a></p>`}</main>` }), status, { 'x-robots-tag': 'noindex, nofollow' });
  };
  router.get('/c/:key/report', (ctx) => reportPage(ctx, shopOf(ctx), { done: !!ctx.query.get('ok') }));
  router.post('/c/:key/report', async (ctx) => {
    const shop = shopOf(ctx), f = await ctx.form(), body = long(f, 'text', MOST_TEXT), email = mailOf(f), l = reportLang(ctx), v = { body, email }, done = redirect(`/c/${shop.key}/report?lang=${l}&ok=1`);
    if (trapped(f)) return done;
    if (!body) return reportPage(ctx, shop, { ...v, bad: 'empty' }, 422);
    if (email && !validEmail(email)) return reportPage(ctx, shop, { ...v, bad: 'badEmail' }, 422);
    return app.support.add({ kind: 'report', shop, email, body, lang: l, ip: ctx.ip }) === 'often' ? reportPage(ctx, shop, { ...v, bad: 'often' }, 429) : done;
  });
}
// The language of the link that was pressed, or else the first one of the browser that the chat has.
export const reportLang = (ctx) => { const q = ctx.query.get('lang'); return REPORT_LANGS.includes(q) ? q : String(ctx.req.headers['accept-language'] || '').toLowerCase().split(',').map((x) => x.trim().split(/[-;]/)[0]).find((x) => REPORT_LANGS.includes(x)) || 'en'; };
export const reportLink = (shop, l, words = rw(l).link) => html`<a href="/c/${shop.key}/report?lang=${l}" rel="nofollow">${words}</a>`;
