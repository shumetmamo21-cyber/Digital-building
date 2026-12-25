import { html, raw } from '../html.js';
import { icon, mark } from './parts.js';
import { T, UI, lang, later, pageLang } from '../i18n.js';

// The look that the owner picked for their own pages. Without one, the pages follow the phone or computer.
export const lookOf = (ctx) => /(?:^|;\s*)look=(light|dark)(?:;|$)/.exec(ctx?.req?.headers.cookie || '')?.[1] || '';
const doc = (app, { title, body, head = '', solo = false, index = true, own = null, look = null, site = false, tongue = pageLang(), words = '' }) => html`<!doctype html>
<html lang="${tongue}"${(own || look) && html` class="own"${(look || lookOf(own)) && look !== 'auto' && html` data-look="${look || lookOf(own)}"`}`}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>${index ? '' : raw('<meta name="robots" content="noindex">')}
<link rel="preload" href="/fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/app.css?v=${app.assetVersion}"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/app.webmanifest"><meta name="theme-color" content="#f7f4ee">${head}</head>
<body${solo ? raw(' class="solo"') : site ? raw(' class="site"') : ''}${words && html` data-words="${words}"`}>${body}</body></html>`;
const brand = (app, href) => html`<a class="brand" href="${href}">${mark()}<span>${app.config.appName}</span></a>`;

// The words that public/app.js puts on a page. In English, they stand there already.
const SCRIPT = later(['Copied', 'Selected. Now copy it', '{1} characters left', '{1} characters too long for Telegram', 'Uploading the photo…', 'That photo is over 8 MB. Please pick a smaller one.', 'Photo added.', 'The photo did not upload. Please try again.', 'Photo removed.', 'Reading the file…', 'The file is in the box below. Now press the button to check it.', 'That did not work. Please try again.', 'This browser said no to notifications. Allow them in its settings for this page, and try again.', 'This browser did not give an address for notifications. Try Chrome, and check your connection.', 'Turning it on…']);
const forScript = () => (lang() === 'en' ? '' : JSON.stringify(Object.fromEntries(SCRIPT.map((s) => [s, T(s)]))));
// Picks the language. It works without JavaScript, and it is a form, so that no link from elsewhere can change what somebody picked.
const here = (ctx) => (ctx.req?.method === 'POST' && ctx.path !== '/emails/off' ? ctx.path : ctx.path + (ctx.url?.search || '').replace(/([?&])(?:lang|ok)=[^&]*/g, '$1').replace(/[?&]+$/, '')).slice(0, 400);
export const tongues = (ctx) => html`<details class="tongues"><summary aria-label="${UI[pageLang()]}. ${T('Pick a language')}">${icon('web')}<span>${UI[pageLang()]}</span></summary><form method="post" action="/language"><input type="hidden" name="back" value="${here(ctx)}">${Object.entries(UI).map(([l, name]) => html`<button name="lang" value="${l}" lang="${l}"${l === pageLang() ? raw(' aria-current="true"') : ''}>${name}</button>`)}</form></details>`;
// Under a page in Amharic or Afaan Oromo: readers know these languages better than we do.
const better = (ctx) => lang() !== 'en' && html`<p class="better"><a href="/wording?at=${encodeURIComponent(ctx.path)}">Is this wording wrong?</a></p>`;

export const foot = (app) => html`<footer class="foot"><div class="hem"></div><div class="wrap">${brand(app, '/')}
<a href="/pricing">Prices</a><a href="/for">Kinds of shops</a><a href="/guides">Help</a><a href="/how">How answers are checked</a><a href="/safety">${app.config.supportEmail ? T('Safety and contact') : T('Safety')}</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a>${app.config.supportEmail && html`<a href="mailto:${app.config.supportEmail}">Email us</a>`}</div></footer>`;

export function sitePage(app, ctx, { title, body, description, index = true, script = false, bare = false }) {
  const inside = !!ctx.account, at = app.config.baseUrl + ctx.path, name = title ? `${T(title)} | ${app.config.appName}` : T`${app.config.appName}: answers and posts for small shops`;
  return doc(app, {
    title: name, index, site: true, words: script && forScript(),
    head: html`${index && html`<link rel="canonical" href="${at}${pageLang() === 'en' ? '' : `?lang=${pageLang()}`}"><link rel="alternate" hreflang="x-default" href="${at}">${Object.keys(UI).map((l) => html`<link rel="alternate" hreflang="${l}" href="${at}?lang=${l}">`)}`}${description && html`<meta name="description" content="${description}"><meta property="og:title" content="${name}"><meta property="og:description" content="${description}"><meta property="og:image" content="${app.config.baseUrl}/share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`}`,
    body: html`<a class="skip" href="#main">Skip to the page</a><header class="top"><div class="wrap">${brand(app, '/')}
${!bare && html`<nav aria-label="Main"><a class="wide" href="/guides">Help</a><a${inside && raw(' class="wide"')} href="/pricing">Prices</a>${inside ? html`<a class="btn go" href="/app">My shop</a>` : html`<a href="/login">Sign in</a><a class="btn go new" href="/signup">Start free</a>`}${tongues(ctx)}</nav>`}</div><div class="hem"></div></header>
<main id="main">${body}${better(ctx)}</main>${bare ? '' : foot(app)}${script && html`${live}<script src="/app.js?v=${app.assetVersion}" defer></script>`}`,
  });
}

export const note = (kind, text, said = kind === 'bad') => text && html`<div class="note ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}"${said && raw(' data-said id="said"')}><p>${T(text)}</p></div>`;
// What app.js tells a screen reader while something works goes here.
const live = html`<p class="sr" id="live" role="status"></p>`;
// These stand on Admin, which is in English.
const ADMIN_NOTES = {
  hand: 'The plan is added, and the customer got an email.', handend: 'That plan is ended.', paused: 'The account is paused, and the customer was told by email.', resumed: 'The pause is over, and the customer was told by email.', alerton: 'Alerts reach you in Telegram from now on.', alerttest: 'A test is on its way to your Telegram.', stepoff: 'Two-step sign-in is off.', live: 'This is your real app now. The bots move here within a minute.', polar: 'Your plans now exist in Polar, and payments are connected.', accuracy: 'The accuracy test has started. Refresh this page in a minute or two.', second: 'The test of the second check has started. Refresh this page in a minute or two.', setup: 'Welcome. Your app is running, and only you can see this page. Go through the steps from top to bottom.', opened: 'Your app is open. New customers can sign up now.', shut: 'New sign-ups are closed. Everyone who has an account can still use it.', freeon: 'That account now has everything in the largest plan for free.', freeoff: 'That account no longer has a free plan.', mailtest: 'Test email queued. Check your inbox in a minute.',
};
const NOTES = later({
    quick: 'Saved. Your chat can answer these now. Try it, or add more facts.', written: 'Written from your idea and your facts. Read it, change what you like, then plan it.', notwritten: 'The AI could not write it just now, so your own words are here instead.', unchecked: "The AI wrote a detail that isn't in your facts, so your own words are here instead.",
  ideas: 'Here are your ideas. Read each one, then press "Plan it for then", or open it to change it.', full: 'You have 500 drafts and planned posts. Delete some first.', nofacts: 'Write a few facts first. The ideas come from them.', bot: 'Your bot is connected, and it answers from now on. Open it and ask something.', botoff: 'Your bot no longer answers.',
  clear: 'Saved. The chat tells customers this now, and reads your other facts in the same way.', notclear: 'That fact was changed in the meantime. Please look at it again.', saved: 'Saved.', savedone: 'Saved. The other fact is deleted.', deleted: 'Deleted.', welcome: 'Your email address is confirmed. Start by telling the chat about your shop.', replied: 'Reply sent.', held: "Your reply is in the chat. Some emails did not go out, because today's limit for reply emails is reached.", sendingnow: 'A post is going out to that channel right now. Please try again in a minute.', nearly: 'Your shop is saved. Add at least three facts, so that your chat has something to answer with.', ready: 'Your chat is ready. This page shows what it does, and what needs you.', learnedoff: 'Reply sent, and saved as a fact. The chat uses it as soon as it can answer again.', learned: 'Reply sent, and saved as a fact. The chat can answer this next time.',
  seenconfirmed: 'Confirmed. The customer reads it in the chat box when they open it again. For something urgent, call them.', seendone: 'Marked as done. It stands in the customer\'s chat.', seencancelled: 'Cancelled. The customer reads it in the chat box when they open it again. For something urgent, call them.', going: 'It goes out now. Refresh in a moment to see how it went.', toldconfirmed: 'Confirmed. The customer was told.', tolddone: 'Marked as done. The customer was told.', toldcancelled: 'Cancelled. The customer was told.', moved: 'That request changed in the meantime. This is how it stands now.', alone: 'Saved. The customer\'s chat is no longer here, so please tell them yourself.',
  undone: 'It is back.', undolate: 'It is too late to undo that. It can be undone for one minute.', undofull: 'It could not come back, because your plan has no room for it now. Delete something else first, then press "Undo" again.',
  dismissed: 'Question removed.', planned: 'Your post is planned.', plannedif: 'Saved. On that day you have no plan yet, and it only goes out if you have one then.', plain: 'The AI could not write just now. Here are your facts as drafts, in your own words.', gone: 'The list is gone. Nothing of it was saved.', soldout: 'Marked as sold out. The chat says so from now on.', instock: 'In stock again. The chat says so from now on.', draft: 'Draft saved.', again: 'Draft saved. A photo that is no longer kept has to be added again.', retry: 'Trying again now. Refresh in a moment to see how it went.', connected: 'Channel connected. You can post to it now.', reminder: 'Added. We will email you the text when it is time to post.',
  phoneon: 'Notifications are on for this phone.', phoneoff: 'Notifications are off for that phone.', phonetest: 'A test is on its way to this phone.',
  pageon: 'Your page is on. Its link and your poster open it from now on.', pageoff: 'Your page is off. Its link opens only the chat.',
  password: 'Your password is changed, and other devices are signed out.', plan: 'Your plan is changed.', closed: 'Your account and everything in it is deleted.', nopost: 'That post has already started going out, so it can no longer be changed.',
});
const paused = (app, ctx) => ctx.account?.paused_at && html`<div class="note bad" role="alert"><p><b>Your account is paused.</b> The reason: ${ctx.account.paused_reason}</p><p>Your chat tells customers that it is closed, and your planned posts wait. You can still <a href="/app/account">download your data or delete your account</a>, and <a href="/app/billing">cancel your plan</a>.${app.config.supportEmail && html` Questions? Write to <a href="mailto:${app.config.supportEmail}">${app.config.supportEmail}</a>.`}</p></div>`;
const BAD = new Set(['undolate', 'undofull']);
// After a delete, one press takes it back for a minute.
const flash = (app, ctx) => {
  const ok = ctx.query.get('ok'), said = { ...ADMIN_NOTES, ...NOTES }[ok], key = ctx.query.get('undo'), left = said && key && ctx.account ? app.undo.left(key, ctx.account.id) : 0;
  return left ? html`<div class="note ${BAD.has(ok) ? 'bad' : 'good'} undo" role="${BAD.has(ok) ? 'alert' : 'status'}" data-said data-left="${left}"><p>${T(said)}</p><form method="post" action="/app/undo">${csrf(ctx)}<input type="hidden" name="key" value="${key}"><input type="hidden" name="at" value="${ctx.path}"><button>Undo</button></form></div>` : note(BAD.has(ok) ? 'bad' : 'good', said, true);
};
// On the pages for sharing: a link to a chat that is off leads nowhere.
export const closed = (shop, paged = false) => !shop.chat_on && html`<div class="note bad" role="alert"><p>${paged ? html`<b>Your chat is switched off.</b> Your page still opens, but nobody can ask anything on it until you turn the chat on. <a href="/app/s/${shop.id}/settings">Open settings</a>` : html`<b>Your chat is switched off.</b> Its link and its poster open nothing until you turn it on. <a href="/app/s/${shop.id}/settings">Open settings</a>`}</p></div>`;
export const csrf = (ctx) => html`<input type="hidden" name="_csrf" value="${ctx.csrf}">`;

export const signOut = (ctx, pic = false) => html`<form class="inline" method="post" action="/logout">${csrf(ctx)}<button>${pic && icon('out')}Sign out</button></form>`;
export const bar = (app, ctx, at = null) => html`<header class="bar${at ? ' inshop' : ''}"><div class="wrap">${at ? html`<a class="brand" href="${at.admin ? '/admin' : '/app'}" aria-label="${at.admin ? 'Admin' : app.config.appName}">${mark()}</a><p class="shopname">${at.name}</p>${at.admin && html`<a class="back" href="/app">My shop</a><span class="back">${signOut(ctx)}</span>`}` : brand(app, '/app')}${!at?.admin && tongues(ctx)}<nav aria-label="Account"><a href="/app/billing">Plan</a><a href="/app/account">Account</a>${ctx.isAdmin && html`<a href="/admin">Admin</a>`}<a href="/guides">Help</a>${signOut(ctx)}</nav></div></header>`;

export function ownerPage(app, ctx, { title, body, shop, tab }) {
  // The plan and the account belong to the whole account. With one shop, they keep its menu, so nobody loses the way back.
  const own = !shop && /^\/app\/(billing|account|phone)\b/.exec(ctx.path)?.[1], shops = own ? app.db.all('SELECT * FROM shops WHERE account_id=? LIMIT 2', ctx.account.id) : [];
  if (shops.length === 1) { shop = shops[0]; tab = own; }
  const open = shop ? app.db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", shop.id).n : 0;
  const link = (slug, label, pic, n) => html`<a href="/app/s/${shop.id}${slug && '/' + slug}"${tab === slug ? raw(' aria-current="page"') : ''}>${icon(pic)}<span>${T(label)}</span>${n ? html`<span class="n">${n > 999 ? '999+' : n}</span>` : ''}</a>`;
  const takes = shop?.asks ? app.orders.waiting(shop.id) : 0, main = ['', 'questions', 'facts', shop?.asks ? 'requests' : 'posts'].includes(tab) ? tab : 'more';
  const dock = (slug, label, pic, n) => html`<a href="/app/s/${shop.id}${slug && '/' + slug}"${main === slug ? raw(' aria-current="page"') : ''}>${icon(pic)}<span>${T(label)}</span>${n ? html`<span class="n" aria-label="${n} waiting">${n > 99 ? '99+' : n}</span>` : ''}</a>`;
  const to = (href, label, pic) => html`<a href="${href}"${ctx.path === href ? raw(' aria-current="page"') : ''}>${icon(pic)}<span>${T(label)}</span></a>`;
  const adm = to, many = shop && app.db.get('SELECT count(*) n FROM shops WHERE account_id=?', shop.account_id).n > 1;
  const whole = html`${many ? to('/app', 'All my shops', 'bag') : ''}${to('/app/new', 'Add a shop', 'plus')}${to('/app/billing', 'Plan', 'plan')}${to('/app/account', 'Account', 'account')}${to('/app/phone', 'On your phone', 'mobile')}`, end = html`${to('/guides', 'Help', 'help')}${signOut(ctx, true)}`, admin = ctx.isAdmin && ctx.path.startsWith('/admin');
  const side = shop ? html`${link('', 'Home', 'home')}${link('questions', 'Questions', 'questions', open)}${link('facts', 'Facts', 'facts')}${link('products', 'Products', 'bag')}${link('requests', 'Requests', 'inbox', takes)}${link('try', 'Try it', 'try')}${link('chats', 'Chats', 'chats')}${link('report', 'Report', 'report')}<hr>${link('posts', 'Posts', 'posts')}${link('install', 'Share the chat', 'share')}${link('page', 'Your page', 'page')}${link('telegram', 'Telegram', 'telegram')}${link('settings', 'Settings', 'settings')}<hr>${whole}${ctx.isAdmin && adm('/admin', 'Admin', 'admin')}${end}`
    : admin && html`${adm('/admin', 'Overview', 'home')}${adm('/admin/numbers', 'Numbers', 'report')}${adm('/admin/plans', 'Plans for sale', 'plan')}${adm('/admin/accounts', 'Accounts', 'account')}${adm('/admin/testers', 'Testers', 'try')}${adm('/admin/news', 'Email everyone', 'mail')}<hr>${adm('/admin/two-step', 'Two-step sign-in', 'lock')}${adm('/admin/alerts', 'Alerts', 'warn')}${adm('/admin/outside', 'Backups', 'box')}${adm('/admin/design', 'Design', 'spark')}<hr>${to('/app', 'My shop', 'bag')}${end}`;
  const content = html`${paused(app, ctx)}${flash(app, ctx)}${body}${better(ctx)}`, name = shop ? shop.name : 'Admin';
  return doc(app, {
    title: `${T(title)} | ${app.config.appName}`, index: false, own: ctx, words: forScript(),
    body: html`<a class="skip" href="#main">Skip to the page</a>${bar(app, ctx, side ? { name, admin } : null)}<div class="shell${shop ? ' docked' : ''}">${side
      ? html`<div class="frame"><div class="side">${brand(app, '/app')}<p class="shopname">${name}</p><nav class="tabs" aria-label="${shop ? T('Shop') : 'Admin'}">${side}</nav></div><main id="main">${content}</main></div>${shop && html`<nav class="dock" aria-label="Main parts">${dock('', 'Home', 'home')}${dock('questions', 'Questions', 'questions', open)}${shop.asks ? dock('requests', 'Requests', 'inbox', takes) : ''}${dock('facts', 'Facts', 'facts')}${shop.asks ? '' : dock('posts', 'Posts', 'posts')}${dock('more', 'More', 'more')}</nav>`}`
      : html`<main id="main" class="prose">${content}</main>`}</div>${live}<script src="/app.js?v=${app.assetVersion}" defer></script>`,
  });
}
export const posterPage = (app, { title, body }) => doc(app, { title, index: false, words: forScript(), head: html`<script src="/app.js?v=${app.assetVersion}" defer></script>`, body });
export const soloPage = (app, { title, body, look, tongue }) => doc(app, { title, body, look, tongue, solo: true, index: false });
