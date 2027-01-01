// "Check everything" and the rehearsal, for the app's owner. In English, like all of Admin. What is tried stands in src/check.js, and the account of the
// rehearsal in src/rehearsal.js.
import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { LASTS, STEPS } from '../rehearsal.js';
import { ZONE } from '../today.js';
import { showTime } from '../time.js';
import { csrf, note, ownerPage } from './layout.js';
import { qrOf } from './admin-tools.js';

// How long a press waits for the result. What takes longer goes on by itself, and the page says so.
const PATIENCE = 25000;
const clock = (ms) => `${showTime(ms, ZONE)} in Addis Ababa`;
// A button that leads to where something is done. Another website opens beside this one.
const go = (to, label, main) => html`<a class="btn${main ? ' go' : ''}" href="${to}"${/^https:/.test(to) ? raw(' target="_blank" rel="noopener"') : ''}>${label}</a>`;
// The one next step. It stands at the top of each of these pages, and it is the same everywhere. `here` is the page that it stands on. `press` is the
// button for "Check everything", so that nobody has to go to another page for it first.
export const nextBox = (app, here = '', press = '') => {
  const n = app.check.next(); if (!n) return '';
  return html`<div class="note" id="next"><p><b>Your next step:</b> ${n.say}</p>${press && n.key === 'check' ? press : n.to !== here && html`<p>${go(n.to, n.button, !(here === '/admin' && /^\/admin\?do=/.test(n.to)))}</p>`}</div>`;
};
export const checkButton = (ctx, app, main = false) => (app.check.running ? html`<p class="soft">Everything is being checked right now. Refresh this page in half a minute.</p>` : html`<form class="inline" method="post" action="/admin/check" data-wait="Trying everything…">${csrf(ctx)}<button class="${main ? 'go' : ''}">Check everything</button></form>`);

export function adminCheck(app, router, { admin }) {
  const show = (ctx, title, body, status) => page(ownerPage(app, ctx, { title: status >= 400 ? `Error: ${title}` : title, body: html`<p><a href="/admin">Back to Admin</a></p><h1>${title}</h1>${body}` }), status);

  // ---- Check everything
  router.get('/admin/check', (ctx) => {
    admin(ctx);
    const lines = app.check.lines().sort((a, b) => !!a.ok - !!b.ok), last = app.check.last(), done = lines.filter((l) => l.ok).length, next = app.check.next();
    return show(ctx, 'Is the app ready?', html`${next ? nextBox(app, '/admin/check') : html`<div class="note good"><p><b>Nothing is left to do.</b></p></div>`}
<p><b>${done} of ${lines.length} are green.</b> ${last ? `Last tried on ${clock(last.at)}.` : 'Nothing was tried yet.'}</p>${checkButton(ctx, app, !next || ['check', 'clock'].includes(next.key) || next.to === '/admin/check')}
<p class="soft small">It makes a copy of your data, opens it and deletes it again. It sends one email to you and one message to your own Telegram. It asks your AI, your web address and your way of payment whether they answer. None of this costs money.</p>
<h2 class="sr">What was tried</h2><ul class="steplist after">${lines.map((l) => html`<li class="${l.ok ? 'ok' : ''}"><i aria-hidden="true">${l.ok ? '✓' : ''}</i><div><h3>${l.title}<span class="sr">: ${l.ok ? 'green' : l.ok === false ? 'something to do' : 'not tried'}</span>${l.ok === false && l.soft && html` <span class="tag">Good to have</span>`}</h3><p>${l.say}</p>${l.ok === false && l.to && go(l.to, html`${l.button}<span class="sr">: ${l.title}</span>`, false)}</div></li>`)}</ul>`);
  });
  router.post('/admin/check', async (ctx) => {
    const a = admin(ctx); await ctx.form();
    // Each run sends an email and a message, and email services count them.
    if (!app.check.running && !app.limiter.ok('check-all', 20, 3600000)) throw new HttpError(429, 'That was a lot of checks. Please wait an hour, then try again.');
    let timer; await Promise.race([app.check.run(a.email), new Promise((r) => { timer = setTimeout(r, PATIENCE); })]); clearTimeout(timer);
    return redirect(`/admin/check${app.check.running ? '?ok=checking' : '?ok=checked'}`);
  });

  // ---- The rehearsal
  const pre = (id, text) => html`<pre id="${id}">${text}</pre><button type="button" class="btn" data-copy="#${id}">Copy it</button>`;
  // What to do in each step. Everything happens in the other window, where the made-up shop owner is signed in, unless it says "here".
  const HOW = {
    signup: ['Sign up', (r, s) => (!s.made ? html`<p>Open this link in a private window, or on your phone. In this window you stay yourself. Choose a password, and tick the box for the terms.</p>${pre('rlink', app.rehearsal.link(r))}<details><summary>Scan it with a phone</summary><div class="poster-code">${qrOf(app.rehearsal.link(r), 'The link of the rehearsal as a code')}</div></details>` : html`<p>The account is there. Now open the email that came to you, with "Rehearsal" in its title. Open its link in the same window as before, and type the password that you chose.</p>`)],
    shop: ['Fill a small shop', (r, s) => html`<p>${!s.shop ? 'Give the shop any name, and pick what kind of shop it is.' : 'The shop is there. Three things make it ready.'}</p><ul><li>${s.facts ? '✓ It knows a fact.' : html`Under <b>Facts</b>, write one fact, such as "Delivery in the city costs 150 birr and takes 2 days."`}</li><li>${s.goods ? '✓ It has a product.' : html`Under <b>Products</b>, add one product with a price.`}</li><li>${s.asks ? '✓ Customers can order.' : html`On the same page, tick <b>Order products</b> and save.`}</li></ul>`],
    ask: ['Ask as a customer', (r, s) => html`<p>Open the chat of the shop, as a customer sees it, and ask something that its fact answers. One answer of the AI costs you less than a cent.</p>${s.shop && pre('chat', `${app.config.baseUrl}/c/${s.shop.key}`)}${s.asked > 0 && note('warn', 'You asked something, and it was passed on to the shop. Ask exactly what the fact says. If that is passed on too, look at the AI on the page "Check everything".')}`],
    order: ['Order something', (r, s) => html`<p>Order your product in the same chat. Type a made-up name, and your own phone number or a made-up one.</p>${s.shop && pre('chat', `${app.config.baseUrl}/c/${s.shop.key}`)}`],
    confirm: ['Confirm the order', () => html`<p>Now you are the shop owner again. Open <b>Requests</b>, and press <b>Confirm</b>.</p>`],
    pay: ['Pay for a plan', (r, s) => pay(s)],
    renew: ['Renew it', (r, s) => (s.account?.polar_scope === 'sandbox' && s.account.plan_status !== 'none' ? html`<p>A plan that is paid by card goes on by itself. Open <b>Plan</b>, and see on which day it renews.</p>` : html`<p>The plan runs now. Pay once more the same way, as somebody does before the last day. The new time is added after the old one.</p>${pay(s)}`)],
  };
  const pay = (s) => (s.sent ? html`<p>The payment waits. Now you are the owner of the app again: here in this window, look at it and press <b>Received</b>.</p>${go('/admin/transfers', 'Look at the payment')}` : app.transfers.open ? html`<p>Open <b>Plan</b>, press <b>Pay by telebirr or bank</b>, and pick a plan. <b>Send no real money.</b> As the number of the payment, type this:</p>${pre('num', `REHEARSAL${app.transfers.data(s.account?.id || 0).length + 1}`)}`
    : app.billing.ready() && app.billing.status().scope === 'sandbox' ? html`<p>Open <b>Plan</b> and choose one. Polar is in practice mode, so pay with its practice card, 4242 4242 4242 4242. No real money moves.</p>` : html`<p>Shops can't pay you in a way that can be played through. Switch on telebirr and bank first. With real cards, a rehearsal would cost real money.</p>${go('/admin/transfers', 'Open paid by transfer')}`);
  const stage = (ctx, error = '', status) => {
    admin(ctx);
    const r = app.rehearsal.now(), last = app.rehearsal.last(), no = app.rehearsal.problem();
    if (!r) return show(ctx, 'Rehearsal', html`${note('bad', error)}<p>Play through the whole app once, as a shop owner and as a customer: sign up, ask, order, confirm, pay and renew. It takes about ten minutes. Each step gets its tick when it has really happened.</p>
<ul><li>The app makes an account only for this, with a made-up address. All emails to it come to you.</li><li>It counts in none of your numbers, and no other shop is touched.</li><li>You send no real money. One or two answers of the AI cost you less than a cent each.</li><li>At the end, one press deletes all of it. If you forget that, it goes by itself after a day.</li></ul>
${last && html`<div class="note ${last.whole ? 'good' : ''}"><p>${last.whole ? `You did all ${STEPS.length} steps on ${clock(last.at)}, in ${last.minutes} ${last.minutes === 1 ? 'minute' : 'minutes'}. Everything of it is deleted.` : `Last time you did ${last.n} of ${STEPS.length} steps. Everything of it is deleted.`}</p></div>`}
${(last?.whole || no) && nextBox(app, '/admin/rehearsal')}${no ? note('warn', no) : html`<form method="post" action="/admin/rehearsal">${csrf(ctx)}<button class="${last?.whole ? '' : 'go'}" name="do" value="start">${last ? 'Do it again' : 'Begin the rehearsal'}</button></form>`}`, status);
    const s = app.rehearsal.state(r), n = STEPS.filter((k) => s.done[k]).length;
    return show(ctx, 'Rehearsal', html`${note('bad', error)}${s.whole ? html`<div class="note good"><p><b>You did all of it.</b> A shop can sign up, answer, sell, pay and renew. Now delete what you made.</p></div>` : html`<p><b>${n} of ${STEPS.length} steps are done.</b> Do the open one in the other window, then come back here.</p>`}
<h2 class="sr">The steps</h2><ol class="steplist">${STEPS.map((k) => { const ok = !!s.done[k], now = k === s.next; return html`<li class="${ok ? 'ok' : ''}"${now && raw(' id="now"')}><i aria-hidden="true">${ok ? '✓' : ''}</i><div><h3>${HOW[k][0]}<span class="sr">: ${ok ? 'done' : now ? 'the next one' : 'comes later'}</span></h3>${ok ? html`<p class="soft small">Seen on ${clock(s.done[k])}.</p>` : now && html`${HOW[k][1](r, s)}`}</div></li>`; })}</ol>
<div class="row">${!s.whole && html`<a class="btn go" href="/admin/rehearsal?seen=${app.now()}#now">I did it, look again</a>`}<form method="post" action="/admin/rehearsal">${csrf(ctx)}<button class="${s.whole ? 'go' : 'plain danger'}" name="do" value="end" data-confirm="Delete the made-up account and everything in it now?">${s.whole ? 'Delete everything now' : 'Stop, and delete everything'}</button></form></div>
<p class="soft small">It began on ${clock(r.started_at)}. What is left of it is deleted by itself on ${clock(r.started_at + LASTS)}.</p>`, status);
  };
  router.get('/admin/rehearsal', (ctx) => stage(ctx));
  router.post('/admin/rehearsal', async (ctx) => {
    const a = admin(ctx), what = (await ctx.form()).get('do');
    if (what === 'start') { const no = app.rehearsal.problem(); if (no) return stage(ctx, no, 422); app.rehearsal.start(a); return redirect('/admin/rehearsal'); }
    if (what !== 'end') throw new HttpError(400, 'Unknown step');
    await app.rehearsal.end();
    return redirect('/admin/rehearsal?ok=rehearsed');
  });
}
