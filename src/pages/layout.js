import { html, raw } from '../html.js';

const doc = (app, { title, body, head = '', solo = false, index = true }) => html`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>${index ? '' : raw('<meta name="robots" content="noindex">')}
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/app.webmanifest"><meta name="theme-color" content="#0a5cff"><link rel="stylesheet" href="/app.css?v=${app.assetVersion}">${head}</head>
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
  paused: 'The account is paused, and the customer was told by email.', resumed: 'The pause is over, and the customer was told by email.', alerton: 'Alerts reach you in Telegram from now on.', alerttest: 'A test is on its way to your Telegram.', stepoff: 'Two-step sign-in is off.',
  quick: 'Saved. Your chat can answer these now. Try it, or add more facts.', written: 'Written from your idea and your facts. Read it, change what you like, then plan it.', notwritten: 'The AI could not write it just now, so your own words are here instead.', unchecked: "The AI wrote a detail that isn't in your facts, so your own words are here instead.",
  ideas: 'Here are your ideas. Read each one, then press "Plan it for then", or open it to change it.', full: 'You have 500 drafts and planned posts. Delete some first.', nofacts: 'Write a few facts first. The ideas come from them.', bot: 'Your bot is connected, and it answers from now on. Open it and ask something.', botoff: 'Your bot no longer answers.',
  clear: 'Saved. The chat tells customers this now, and reads your other facts in the same way.', notclear: 'That fact was changed in the meantime. Please look at it again.', saved: 'Saved.', deleted: 'Deleted.', welcome: 'Your email address is confirmed. Start by telling the chat about your shop.', replied: 'Reply sent.', held: "Your reply is in the chat. Some emails did not go out, because today's limit for reply emails is reached.", sendingnow: 'A post is going out to that channel right now. Please try again in a minute.', learned: 'Reply sent, and saved as a fact. The chat can answer this next time.',
  dismissed: 'Question removed.', planned: 'Your post is planned.', draft: 'Draft saved.', again: 'Draft saved. A photo that is no longer kept has to be added again.', retry: 'Trying again now. Refresh in a moment to see how it went.', connected: 'Channel connected. You can post to it now.', reminder: 'Added. We will email you the text when it is time to post.',
  password: 'Your password is changed, and other devices are signed out.', plan: 'Your plan is changed.', polar: 'Your plans now exist in Polar, and payments are connected.', accuracy: 'The accuracy test has started. Refresh this page in a minute or two.', setup: 'Welcome. Your app is running, and only you can see this page. Go through the steps from top to bottom.', opened: 'Your app is open. New customers can sign up now.', shut: 'New sign-ups are closed. Everyone who has an account can still use it.', freeon: 'That account now has everything in the largest plan for free.', freeoff: 'That account no longer has a free plan.', mailtest: 'Test email queued. Check your inbox in a minute.', closed: 'Your account and everything in it is deleted.', nopost: 'That post has already started going out, so it can no longer be changed.',
};
const paused = (app, ctx) => ctx.account?.paused_at && html`<div class="note bad" role="alert"><p><b>Your account is paused.</b> The reason: ${ctx.account.paused_reason}</p><p>Your chat tells customers that it is closed, and your planned posts wait. You can still <a href="/app/account">download your data or delete your account</a>, and <a href="/app/billing">cancel your plan</a>.${app.config.supportEmail && html` Questions? Write to <a href="mailto:${app.config.supportEmail}">${app.config.supportEmail}</a>.`}</p></div>`;
export const flash = (ctx) => note('good', NOTES[ctx.query.get('ok')]);
export const csrf = (ctx) => html`<input type="hidden" name="_csrf" value="${ctx.csrf}">`;

// Small drawings for the menu at the bottom of a phone's screen.
const ICON = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', questions: 'M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z', facts: 'M5 4h14v16H5zM8.5 9h7M8.5 13h7', posts: 'M4 12l16-8-6 16-3-6z', more: 'M5 12h.01M12 12h.01M19 12h.01',
};
const icon = (k) => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === 'more' ? 4 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
export const signOut = (ctx) => html`<form class="inline" method="post" action="/logout">${csrf(ctx)}<button>Sign out</button></form>`;
export const bar = (app, ctx, inShop = false) => html`<header class="bar${inShop ? ' inshop' : ''}"><div class="wrap"><a class="brand" href="/app">${app.config.appName}</a><nav aria-label="Account"><a href="/app/billing">Plan</a><a href="/app/account">Account</a>${ctx.isAdmin && html`<a href="/admin">Admin</a>`}<a href="/guides">Help</a>${signOut(ctx)}</nav></div></header>`;

export function ownerPage(app, ctx, { title, body, shop, tab }) {
  const open = shop ? app.db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", shop.id).n : 0;
  const link = (slug, label, n) => html`<a href="/app/s/${shop.id}${slug && '/' + slug}"${tab === slug ? raw(' aria-current="page"') : ''}>${label}${n ? html` <span class="n">${n}</span>` : ''}</a>`;
  const main = ['', 'questions', 'facts', 'posts'].includes(tab) ? tab : 'more';
  const dock = (slug, label, pic, n) => html`<a href="/app/s/${shop.id}${slug && '/' + slug}"${main === slug ? raw(' aria-current="page"') : ''}>${icon(pic)}<span>${label}</span>${n ? html`<span class="n" aria-label="${n} waiting">${n > 99 ? '99+' : n}</span>` : ''}</a>`;
  return doc(app, {
    title: `${title} | ${app.config.appName}`, index: false,
    body: html`<a class="skip" href="#main">Skip to the page</a>${bar(app, ctx, !!shop)}<div class="shell${shop ? ' docked' : ''}">${shop
      ? html`<div class="frame"><div><p class="shopname">${shop.name}</p><nav class="tabs" aria-label="Shop">${link('', 'Overview')}${link('questions', 'Questions', open)}${link('facts', 'Facts')}${link('try', 'Try it')}${link('posts', 'Posts')}${link('chats', 'Chats')}${link('report', 'Report')}${link('install', 'Share the chat')}${link('telegram', 'Telegram')}${link('settings', 'Settings')}</nav></div><main id="main">${paused(app, ctx)}${flash(ctx)}${body}</main></div><nav class="dock" aria-label="Main parts">${dock('', 'Home', 'home')}${dock('questions', 'Questions', 'questions', open)}${dock('facts', 'Facts', 'facts')}${dock('posts', 'Posts', 'posts')}${dock('more', 'More', 'more')}</nav>`
      : html`<main id="main" class="prose">${paused(app, ctx)}${flash(ctx)}${body}</main>`}</div><script src="/app.js?v=${app.assetVersion}" defer></script>`,
  });
}
export const posterPage = (app, { title, body }) => doc(app, { title, index: false, head: html`<script src="/app.js?v=${app.assetVersion}" defer></script>`, body });
export const soloPage = (app, { title, body }) => doc(app, { title, body, solo: true, index: false });
