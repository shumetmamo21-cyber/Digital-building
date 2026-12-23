import { html, raw } from '../html.js';

const doc = (app, { title, body, head = '', solo = false, index = true }) => html`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>${index ? '' : raw('<meta name="robots" content="noindex">')}
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/app.css?v=${app.assetVersion}">${head}</head>
<body${solo ? raw(' class="solo"') : ''}>${body}</body></html>`;

export const foot = (app) => html`<footer class="foot"><div class="wrap"><span>${app.config.companyName || app.config.appName}</span>
<a href="/pricing">Prices</a><a href="/guides">Guides</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>${app.config.supportEmail && html`<a href="mailto:${app.config.supportEmail}">Email us</a>`}</div></footer>`;

export function sitePage(app, ctx, { title, body, description, index = true, script = false, bare = false }) {
  const inside = !!ctx.account;
  return doc(app, {
    title: title ? `${title} | ${app.config.appName}` : `${app.config.appName}: answers and posts for small shops`, index,
    head: description && html`<meta name="description" content="${description}">`,
    body: html`<a class="skip" href="#main">Skip to the page</a><header class="top"><div class="wrap"><a class="brand" href="/">${app.config.appName}</a>
${!bare && html`<nav aria-label="Main"><a href="/pricing">Prices</a><a href="/guides">Guides</a>${inside ? html`<a class="btn sun" href="/app">Open my shop</a>` : html`<a href="/login">Sign in</a><a class="btn sun" href="/signup">Start free</a>`}</nav>`}</div></header>
<main id="main">${body}</main>${bare ? '' : foot(app)}${script && html`<script src="/app.js?v=${app.assetVersion}" defer></script>`}`,
  });
}

export const note = (kind, text) => text && html`<div class="note ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}"><p>${text}</p></div>`;
const NOTES = {
  saved: 'Saved.', deleted: 'Deleted.', welcome: 'Your email address is confirmed. Start by telling the chat about your shop.', replied: 'Reply sent.', held: "Your reply is in the chat. Some emails did not go out, because today's limit for reply emails is reached.", sendingnow: 'A post is going out to that channel right now. Please try again in a minute.', learned: 'Reply sent, and saved as a fact. The chat can answer this next time.',
  dismissed: 'Question removed.', planned: 'Your post is planned.', draft: 'Draft saved.', again: 'Draft saved. A photo that is no longer kept has to be added again.', retry: 'Trying again now. Refresh in a moment to see how it went.', connected: 'Channel connected. You can post to it now.', reminder: 'Added. We will email you the text when it is time to post.',
  password: 'Your password is changed, and other devices are signed out.', plan: 'Your plan is changed.', polar: 'Your plans now exist in Polar, and payments are connected.', accuracy: 'The accuracy test has started. Refresh this page in a minute or two.', setup: 'Welcome. Your app is running, and only you can see this page. Go through the steps from top to bottom.', opened: 'Your app is open. New customers can sign up now.', shut: 'New sign-ups are closed. Everyone who has an account can still use it.', freeon: 'That account now has everything in the largest plan for free.', freeoff: 'That account no longer has a free plan.', mailtest: 'Test email queued. Check your inbox in a minute.', closed: 'Your account and everything in it is deleted.', nopost: 'That post has already started going out, so it can no longer be changed.',
};
export const flash = (ctx) => note('good', NOTES[ctx.query.get('ok')]);
export const csrf = (ctx) => html`<input type="hidden" name="_csrf" value="${ctx.csrf}">`;

export const bar = (app, ctx) => html`<header class="bar"><div class="wrap"><a class="brand" href="/app">${app.config.appName}</a><a href="/app/billing">Plan</a><a href="/app/account">Account</a>${ctx.isAdmin && html`<a href="/admin">Admin</a>`}<a href="/guides">Help</a><form class="inline" method="post" action="/logout">${csrf(ctx)}<button>Sign out</button></form></div></header>`;

export function ownerPage(app, ctx, { title, body, shop, tab }) {
  const open = shop ? app.db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", shop.id).n : 0;
  const link = (slug, label, n) => html`<a href="/app/s/${shop.id}${slug && '/' + slug}"${tab === slug ? raw(' aria-current="page"') : ''}>${label}${n ? html` <span class="n">${n}</span>` : ''}</a>`;
  return doc(app, {
    title: `${title} | ${app.config.appName}`, index: false,
    body: html`<a class="skip" href="#main">Skip to the page</a>${bar(app, ctx)}<div class="shell">${shop
      ? html`<div class="frame"><div><p class="shopname">${shop.name}</p><nav class="tabs" aria-label="Shop">${link('', 'Overview')}${link('questions', 'Questions', open)}${link('facts', 'Facts')}${link('try', 'Try it')}${link('posts', 'Posts')}${link('chats', 'Chats')}${link('report', 'Report')}${link('install', 'Add to website')}${link('settings', 'Settings')}</nav></div><main id="main">${flash(ctx)}${body}</main></div>`
      : html`<main id="main" class="prose">${flash(ctx)}${body}</main>`}</div><script src="/app.js?v=${app.assetVersion}" defer></script>`,
  });
}
export const soloPage = (app, { title, body }) => doc(app, { title, body, solo: true, index: false });
