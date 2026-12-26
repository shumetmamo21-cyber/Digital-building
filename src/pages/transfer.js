// The page where a shop owner pays for this app by telebirr or bank transfer.
import { html, raw } from '../html.js';
import { redirect } from '../http.js';
import { PLANS } from '../plans.js';
import { TERMS } from '../transfer.js';
import { wayLines } from '../getpaid.js';
import { showPrice } from '../products.js';
import { showDay } from '../time.js';
import { N, T, dot, later } from '../i18n.js';
import { csrf, note } from './layout.js';
import { wrong } from './parts.js';

const BAD = later({
  secret: 'This looks like a secret code or the number of a card. Never send that to anybody. We need only the number of the payment.',
  phoneRef: 'This is a phone number. We need the number of the payment, from the message that you got after paying.',
  badRef: 'Please check the number. It stands in the message from telebirr or your bank, and is 6 to 40 letters and digits long.',
  old: 'This page was open for too long. Please look at the amount again. If you have paid already, send the number here all the same, and we look at it.', often: 'You sent several payments today that did not work out. Please write to us, or try again tomorrow.',
});
export function transferRoutes(app, router, { show, tooSmall }) {
  const at = '/app/billing/transfer', months = (m) => N(m, '{1} month', '{1} months'), back = () => html`<p><a href="/app/billing">${T('Back to your plan')}</a></p>`;
  const refField = (v, bad, label = T('The number of your payment')) => html`<div class="field"><label for="ref">${label} <span class="hint">${T('It stands in the message from telebirr or your bank. Never send a PIN or a code')}</span></label><input id="ref" name="ref" required maxlength="60" autocomplete="off" dir="ltr" value="${v}"${wrong(bad)}></div>`;
  const waits = (ctx, t, v = '', error = '', status) => show(ctx, { title: T('Pay by telebirr or bank'), body: html`<h1>We are looking for your payment</h1>${note('bad', error)}
<div class="card mid"><p><b>${PLANS[t.plan].name}, ${months(t.months)}: ${showPrice(t.amount, t.currency, ctx.account.lang)}</b></p><p>${T('The number you sent:')} <b dir="ltr">${t.ref}</b></p><p>${app.transfers.begins(ctx.account) ? T`A person looks into the account and checks that the money came. Then this time is added after the plan that you have now, on ${showDay(app.transfers.begins(ctx.account), 'UTC')}, and you get an email.` : T('A person looks into the account and checks that the money came. Your plan starts right after that, and you get an email.')}</p></div>
<details class="mid"${v ? raw(' open') : ''}><summary>Is the number wrong, or did you not pay?</summary><form class="narrow" method="post" action="${at}/number">${csrf(ctx)}${refField(v || t.ref, !!error)}<button>Send the right number</button></form><form method="post" action="${at}/back">${csrf(ctx)}<button class="plain danger" data-confirm="${T('Take this back? Do this only if you did not pay.')}">I did not pay, take it back</button></form></details>${back()}` }, status);
  const payPage = (ctx, { plan, m, ref = '', error = '' }, status) => {
    const a = ctx.account, v = app.transfers.get(), list = app.transfers.plans(v), last = app.transfers.state(a), k = list.includes(plan) ? plan : list.includes(a.hand_plan) ? a.hand_plan : list[0], n = TERMS.includes(m) ? m : 1, sum = v.price[k] * n, sent = last?.status === 'refused' && last.plan === k && last.months === n && last.amount === sum, money = (x) => showPrice(x, 'ETB', a.lang);
    const until = app.transfers.begins(a), trial = !until && a.plan_status === 'none' && a.trial_ends_at > app.now(), small = tooSmall(a, k);
    return show(ctx, { title: T('Pay by telebirr or bank'), body: html`<h1>${T('Pay by telebirr or bank')}</h1>${note('bad', error)}${!error && last?.status === 'refused' && note('warn', T`We could not find the payment with the number ${last.ref}. Please compare it with the message from telebirr or your bank, and send it again.`)}
<form class="mid" method="get" action="${at}" data-pick><div class="card"><h2>1. ${T('What do you want to pay for?')}</h2><div class="pair"><div class="field"><label for="plan">${T('Plan')}</label><select id="plan" name="plan">${list.map((x) => html`<option value="${x}"${x === k ? raw(' selected') : ''}>${T`${PLANS[x].name}, ${money(v.price[x])} a month`}</option>`)}</select></div><div class="field"><label for="months">${T('For how long')}</label><select id="months" name="months">${TERMS.map((x) => html`<option value="${x}"${x === n ? raw(' selected') : ''}>${months(x)}</option>`)}</select></div></div><button>${T('Show the amount')}</button></div></form>
${small ? note('bad', small) : html`<div class="card mid" data-sum><h2>2. ${sent ? T('What you told us you paid') : T('Pay this amount')}</h2><p class="price">${money(sum)}</p>${sent && html`<p><b>${T("Did this money leave your account? Then don't pay again. Send us the right number below.")}</b></p>`}<p>${PLANS[k].name}, ${months(n)}${dot()} ${until ? T`You have a plan until ${showDay(until, 'UTC')}. This time is added after it, so you lose nothing.` : T('It ends by itself. Nothing is ever taken from your account.')}${trial && html` ${T('The rest of your free trial ends when it starts.')}`}</p><ul class="lines">${wayLines({ ...v.ways, cash: false }, a.lang).map((l) => html`<li><b dir="auto">${l}</b></li>`)}</ul></div>
<form class="card mid" method="post" action="${at}" data-sum>${csrf(ctx)}<h2>3. ${T('Send us the number of the payment')}</h2><input type="hidden" name="quote" value="${app.transfers.quote(a, k, n, sum)}">${refField(ref, !!error)}<button class="go">${T('I have paid')}</button><p class="soft small">${until ? T('A person checks that the money came. Until then, nothing changes.') : T('A person checks that the money came. Your plan starts after that, not at once.')}</p></form>`}${back()}` }, status);
  };
  router.get(at, (ctx) => {
    ctx.need(); const a = ctx.account, t = app.transfers.waiting(a.id); if (t) return waits(ctx, t);
    // What was paid stays what was paid, also when the price is another one by now or the plan is no longer sold.
    const last = app.transfers.state(a); if (last && !ctx.query.get('plan') && !a.paused_at && !['card', 'free'].includes(app.transfers.closed(a))) return missed(ctx, last);
    if (app.transfers.closed(a) || a.paused_at) return redirect('/app/billing');
    if (app.transfers.tooFar(a)) return show(ctx, { title: T('Pay by telebirr or bank'), body: html`<h1>${T('Pay by telebirr or bank')}</h1>${note('good', T('You have paid for more than a year ahead already. Please come back later.'))}${back()}` });
    return payPage(ctx, { plan: ctx.query.get('plan'), m: Number(ctx.query.get('months')) });
  });
  const slow = (ctx) => { if (app.limiter.ok(`transfer-try:${ctx.account.id}`, 20, 3600000)) return ''; return T('That was a lot of tries. Please wait an hour, then try again.'); };
  router.post(at, async (ctx) => {
    ctx.need(); const f = await ctx.form(), a = ctx.account, quote = String(f.get('quote') || '').slice(0, 200), ref = String(f.get('ref') || '').slice(0, 60), q = app.transfers.readQuote(a, quote);
    const no = slow(ctx), r = no ? { error: no } : app.transfers.send(a, { quote, ref });
    // A second press shows what already waits.
    if (!r.error || r.error === 'waits') return redirect(at);
    // A secret is not written back on the page.
    const v = { plan: q?.plan, m: q?.months, ref: r.error === 'secret' ? '' : ref, error: no || T(BAD[r.error]) };
    return !app.transfers.closed(a) ? payPage(ctx, v, 422) : q ? again(ctx, quote, q, v) : redirect('/app/billing');
  });
  // This way was switched off after somebody saw what to pay. They can still send their number.
  const again = (ctx, quote, q, v) => show(ctx, { title: T('Pay by telebirr or bank'), body: html`<h1>${T('Send us the number of the payment')}</h1>${note('bad', v.error)}<form class="card mid" method="post" action="${at}">${csrf(ctx)}<input type="hidden" name="quote" value="${quote}"><p><b>${PLANS[q.plan].name}, ${months(q.months)}: ${showPrice(q.sum, 'ETB', ctx.account.lang)}</b></p>${refField(v.ref, true)}<button class="go">${T('I have paid')}</button></form>${back()}` }, 422);
  const missed = (ctx, t) => show(ctx, { title: T('Pay by telebirr or bank'), body: html`<h1>${T('Send us the number of the payment')}</h1>${note('warn', T`We could not find the payment with the number ${t.ref}. Please compare it with the message from telebirr or your bank, and send it again.`)}<form class="card mid" method="post" action="${at}">${csrf(ctx)}<input type="hidden" name="quote" value="${app.transfers.quote(ctx.account, t.plan, t.months, t.amount)}"><h2>${T('What you told us you paid')}</h2><p class="price">${showPrice(t.amount, t.currency, ctx.account.lang)}</p><p>${PLANS[t.plan].name}, ${months(t.months)}</p><p><b>${T("Did this money leave your account? Then don't pay again. Send us the right number below.")}</b></p>${refField('', false)}<button class="go">${T('Send the right number')}</button></form>${!app.transfers.closed(ctx.account) && html`<p><a href="${at}?plan=${app.transfers.plans().includes(t.plan) ? t.plan : app.transfers.plans()[0]}&amp;months=${t.months}">${T('I did not pay yet')}</a></p>`}${back()}` });
  router.post(`${at}/number`, async (ctx) => {
    ctx.need(); const ref = String((await ctx.form()).get('ref') || '').slice(0, 60), t = app.transfers.waiting(ctx.account.id); if (!t) return redirect(app.transfers.state(ctx.account) ? at : '/app/billing');
    const no = slow(ctx), r = no ? { error: no } : app.transfers.correct(ctx.account, ref);
    return r.error && r.error !== 'gone' ? waits(ctx, t, r.error === 'secret' ? t.ref : ref || t.ref, no || T(BAD[r.error]), 422) : redirect(`${at}?ok=saved`);
  });
  router.post(`${at}/back`, async (ctx) => { ctx.need(); await ctx.form(); return redirect(app.transfers.back(ctx.account) ? '/app/billing?ok=takenback' : '/app/billing'); });
}
// What stands about this on the page of the plan.
export const transferBox = (app, a, main) => {
  const t = app.transfers.state(a);
  if (t?.status === 'waiting') return html`<div class="note"><p><b>${T('We are looking for your payment')}</b></p><p>${T`${PLANS[t.plan].name}, ${showPrice(t.amount, t.currency, a.lang)}. You get an email when we have seen the money. Please pay nothing more until then.`} <a href="/app/billing/transfer">${T('See what you sent')}</a></p></div>`;
  if (app.transfers.open && a.plan_status === 'past_due' && !a.free) return html`<div class="note"><p>${T('You can also pay by telebirr or bank. First end the plan that you pay by card, on the page behind "Update your card". Then that way opens here.')}</p></div>`;
  if (t && app.transfers.closed(a) === 'off' && !a.paused_at) return html`<div class="note warn"><p>${T`We could not find the payment with the number ${t.ref}. Please compare it with the message from telebirr or your bank, and send it again.`} <a href="/app/billing/transfer">${T('Send the right number')}</a></p></div>`;
  if (app.transfers.closed(a) || a.paused_at) return '';
  return html`${t && note('warn', T`We could not find the payment with the number ${t.ref}. Please compare it with the message from telebirr or your bank, and send it again.`)}<div class="card"><h2>${T('Pay by telebirr or bank')}</h2><p>No card is needed. You pay in birr, send us the number of the payment, and your plan starts when we have seen the money.</p><a class="btn ${main ? 'go' : ''}" href="/app/billing/transfer">${T('Pay by telebirr or bank')}</a></div>`;
};
