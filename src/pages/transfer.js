// The page where a shop owner pays for this app by telebirr or bank transfer.
import { html, raw } from '../html.js';
import { redirect } from '../http.js';
import { PLANS } from '../plans.js';
import { TERMS } from '../transfer.js';
import { wayLines } from '../getpaid.js';
import { showPrice } from '../products.js';
import { showDay } from '../time.js';
import { N, T, later } from '../i18n.js';
import { csrf, note } from './layout.js';

const BAD = later({
  secret: 'This looks like a secret code or the number of a card. Never send that to anybody. We need only the number of the payment.',
  badRef: 'Please check the number. It stands in the message from telebirr or your bank, and is 6 to 40 letters and digits long.',
  price: 'The price has changed since you opened this page. Please look at the new amount before you pay.', far: 'You have paid for more than a year ahead already. Please come back later.', pick: 'Please pick a plan and how long you want to pay for.',
});
export function transferRoutes(app, router, { show, tooSmall }) {
  const at = '/app/billing/transfer', months = (m) => N(m, '{1} month', '{1} months'), back = html`<p><a href="/app/billing">${T('Back to your plan')}</a></p>`;
  const refField = (v, label = T('The number of your payment')) => html`<div class="field"><label for="ref">${label} <span class="hint">${T('It stands in the message from telebirr or your bank. Never send a PIN or a code')}</span></label><input id="ref" name="ref" required maxlength="60" autocomplete="off" dir="ltr" value="${v}"></div>`;
  const waits = (ctx, t, v = '', error = '', status) => show(ctx, { title: T('Pay by telebirr or bank'), body: html`<h1>We are looking for your payment</h1>${note('bad', error)}
<div class="card mid"><p><b>${PLANS[t.plan].name}, ${months(t.months)}: ${showPrice(t.amount, t.currency, ctx.account.lang)}</b></p><p>${T('The number you sent:')} <b dir="ltr">${t.ref}</b></p><p>A person looks into the account and checks that the money came. Your plan starts right after that, and you get an email.</p></div>
<details class="mid"${v ? raw(' open') : ''}><summary>Is the number wrong?</summary><form class="narrow" method="post" action="${at}/number">${csrf(ctx)}${refField(v || t.ref)}<button>Send the right number</button></form><form method="post" action="${at}/back">${csrf(ctx)}<button class="plain danger" data-confirm="${T('Take this back? Do this only if you did not pay.')}">I did not pay, take it back</button></form></details>${back}` }, status);
  const payPage = (ctx, { plan, m, ref = '', error = '' }, status) => {
    const a = ctx.account, v = app.transfers.get(), list = app.transfers.plans(v), k = list.includes(plan) ? plan : list.includes(a.hand_plan) ? a.hand_plan : list[0], n = TERMS.includes(m) ? m : 1, sum = v.price[k] * n, last = app.transfers.state(a), money = (x) => showPrice(x, 'ETB', a.lang);
    const p = app.hands.running(a.id), until = p ? app.hands.all(a.id).filter((r) => !r.ended_at && !r.removed_at).reduce((x, r) => Math.max(x, r.ends_at), 0) : 0, small = tooSmall(a, k);
    return show(ctx, { title: T('Pay by telebirr or bank'), body: html`<h1>${T('Pay by telebirr or bank')}</h1>${note('bad', error)}${!error && last?.status === 'refused' && note('warn', T`We could not find the payment with the number ${last.ref}. Please compare it with the message from telebirr or your bank, and send it again.`)}
<form class="mid" method="get" action="${at}"><div class="card"><h2>1. ${T('What do you want to pay for?')}</h2><div class="pair"><div class="field"><label for="plan">${T('Plan')}</label><select id="plan" name="plan">${list.map((x) => html`<option value="${x}"${x === k ? raw(' selected') : ''}>${T`${PLANS[x].name}, ${money(v.price[x])} a month`}</option>`)}</select></div><div class="field"><label for="months">${T('For how long')}</label><select id="months" name="months">${TERMS.map((x) => html`<option value="${x}"${x === n ? raw(' selected') : ''}>${months(x)}</option>`)}</select></div></div><button>${T('Show the amount')}</button></div></form>
${small ? note('bad', small) : html`<div class="card mid"><h2>2. ${T('Pay this amount')}</h2><p class="price">${money(sum)}</p><p>${PLANS[k].name}, ${months(n)}. ${until ? T`You have a plan until ${showDay(until, 'UTC')}. This time is added after it, so you lose nothing.` : T('It ends by itself. Nothing is ever taken from your account.')}</p><ul class="lines">${wayLines({ ...v.ways, cash: false }, a.lang).map((l) => html`<li><b dir="auto">${l}</b></li>`)}</ul></div>
<form class="card mid" method="post" action="${at}">${csrf(ctx)}<h2>3. ${T('Send us the number of the payment')}</h2><input type="hidden" name="plan" value="${k}"><input type="hidden" name="months" value="${n}"><input type="hidden" name="seen" value="${sum}">${refField(ref)}<button class="go">${T('I have paid')}</button><p class="soft small">A person checks that the money came. Your plan starts after that, not at once.</p></form>`}${back}` }, status);
  };
  const may = (ctx) => { ctx.need(); return !app.transfers.closed(ctx.account); };
  router.get(at, (ctx) => {
    ctx.need(); const t = app.transfers.waiting(ctx.account.id); if (t) return waits(ctx, t);
    return may(ctx) ? payPage(ctx, { plan: ctx.query.get('plan'), m: Number(ctx.query.get('months')) }) : redirect('/app/billing');
  });
  const slow = (ctx) => { if (app.limiter.ok(`transfer-try:${ctx.account.id}`, 20, 3600000)) return ''; return T('That was a lot of tries. Please wait an hour, then try again.'); };
  router.post(at, async (ctx) => {
    ctx.need(); const f = await ctx.form(), v = { plan: String(f.get('plan') || ''), m: Number(f.get('months')), ref: String(f.get('ref') || '').slice(0, 60) };
    // A second press shows what already waits.
    if (app.transfers.waiting(ctx.account.id)) return redirect(at); if (!may(ctx)) return redirect('/app/billing');
    const no = slow(ctx) || (PLANS[v.plan] && app.transfers.plans().includes(v.plan) ? tooSmall(ctx.account, v.plan) : ''); if (no) return payPage(ctx, { ...v, error: no }, 422);
    const r = app.transfers.send(ctx.account, { plan: v.plan, months: v.m, ref: v.ref, seen: f.get('seen') });
    if (!r.error || r.error === 'waits') return redirect(at);
    // A secret is not written back on the page.
    return payPage(ctx, { ...v, ref: r.error === 'secret' ? '' : v.ref, error: T(BAD[r.error] || BAD.pick) }, 422);
  });
  router.post(`${at}/number`, async (ctx) => {
    ctx.need(); const ref = String((await ctx.form()).get('ref') || '').slice(0, 60), t = app.transfers.waiting(ctx.account.id); if (!t) return redirect(at);
    const no = slow(ctx), r = no ? { error: no } : app.transfers.correct(ctx.account, ref);
    return r.error && r.error !== 'gone' ? waits(ctx, t, r.error === 'secret' ? t.ref : ref || t.ref, no || T(BAD[r.error]), 422) : redirect(`${at}?ok=saved`);
  });
  router.post(`${at}/back`, async (ctx) => { ctx.need(); await ctx.form(); app.transfers.back(ctx.account); return redirect('/app/billing'); });
}
// What stands about this on the page of the plan.
export const transferBox = (app, a, main) => {
  const t = app.transfers.state(a);
  if (t?.status === 'waiting') return html`<div class="note"><p><b>We are looking for your payment.</b> Your plan starts as soon as we see the money. <a href="/app/billing/transfer">${T('See what you sent')}</a></p></div>`;
  if (app.transfers.closed(a)) return '';
  return html`${t && note('warn', T`We could not find the payment with the number ${t.ref}. Please compare it with the message from telebirr or your bank, and send it again.`)}<div class="card"><h2>${T('Pay by telebirr or bank')}</h2><p>No card is needed. You pay in birr, send us the number of the payment, and your plan starts when we have seen the money.</p><a class="btn ${main ? 'go' : ''}" href="/app/billing/transfer">${T('Pay by telebirr or bank')}</a></div>`;
};
