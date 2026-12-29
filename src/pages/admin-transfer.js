// The page where the app's owner says how shops can pay by telebirr or bank, and presses "Received" when the money is there. In English, like all of Admin.
import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { MOST_BANKS, onAccount, readWays } from '../getpaid.js';
import { PAID, PLANS } from '../plans.js';
import { amount, readPrice, showPrice } from '../products.js';
import { percent } from '../sale.js';
import { showTime } from '../time.js';
import { csrf, note, ownerPage } from './layout.js';
import { wrong } from './parts.js';

const WHY = { changed: 'The customer has corrected the number since you opened this page. Look for the new number below, and then decide. Nothing was changed.', gone: 'This payment is no longer waiting. Nothing was changed.', left: 'The account is deleted, so there is nobody to give a plan to. Send the money back if it came.', card: 'This customer pays by card now, so no plan was added. If the money came, press "The money came, but no plan", and settle it with them.', free: 'This account has a free plan. End it first on the page of the account, or the paid time would run unseen. Or press "The money came, but no plan".' };
const FIELDS = { card: 'This looks like the number of a bank card. Write the number of your account.', telebirr: 'Please check the telebirr number.', telebirrName: 'Write the name that telebirr shows for this number.', bank: 'Write the name of the bank.', number: 'Please check the account number.', name: 'Write the name on the bank account.' };
const STATE = { received: 'Received', refused: 'Not there', back: 'Taken back by the customer', noplan: 'Money came, no plan' };
export function adminTransfer(app, router, { admin }) {
  const X = app.transfers, at = (ms) => `${showTime(ms, 'UTC')} UTC`, months = (m) => `${m} ${m === 1 ? 'month' : 'months'}`;
  const typedOf = (v) => ({ on: v.on, tax: v.tax, telebirr: v.ways?.telebirr?.number || '', telebirrName: v.ways?.telebirr?.name || '', banks: v.ways?.banks || [], rate: v.rate ? String(v.rate) : '', price: Object.fromEntries(PAID.map((k) => [k, v.price[k] ? amount(v.price[k]) : ''])) });
  const who = (t) => (t.account_id ? html`<a href="/admin/account/${t.account_id}">${t.email}</a>` : 'an account that is deleted now');
  const view = (ctx, { typed, bad = [], error = '' } = {}, status) => {
    admin(ctx);
    const v = X.get(), f = typed || typedOf(v), waiting = X.list('waiting'), done = X.list('done'), rows = [...f.banks]; while (rows.length < Math.min(MOST_BANKS, Math.max(1, f.banks.length + 1))) rows.push({ bank: '', number: '', name: '' });
    const field = (id, label, value, hint = '', more = '') => html`<div class="field"><label for="${id}">${label}${hint && html` <span class="hint">${hint}</span>`}</label><input id="${id}" name="${id}" value="${value}" maxlength="60" autocomplete="off"${raw(more)}${wrong(bad.includes(id))}></div>`;
    return page(ownerPage(app, ctx, { title: status >= 400 ? 'Error: Paid by transfer' : 'Paid by transfer', body: html`<p><a href="/admin">Back to Admin</a></p><h1>Paid by transfer</h1>${note('bad', error)}<p>Shop owners pay you by telebirr or bank, and send you the number of the payment. The app can't look into your account. So look there first, and press "Received" only when the money is there.</p>
<h2>Waiting for you</h2>${waiting.length ? html`<ul class="items">${waiting.map((t, i) => { const same = X.same(t); return html`<li><b>${showPrice(t.amount, t.currency)}</b> from ${who(t)}${t.tester === 1 && html` <span class="tag wait">Test account</span>`}<p>${PLANS[t.plan].name}, ${months(t.months)}. Sent on ${at(t.made_at)}.</p>${t.swap && html`<p>It takes the place of the plan that they have now: ${showPrice(t.credit, t.currency)} for the days that were left of it were taken off the price. "Received" starts the new plan and ends the old one.</p>`}<p>${t.ref ? html`The number of the payment: <b dir="ltr">${t.ref}</b>` : 'The number was deleted together with the account.'}</p>${same.length > 0 && note('bad', `The same number was sent before: ${same.slice(0, 3).map((s) => `${s.email || 'a deleted account'}, ${showPrice(s.amount, s.currency)}, ${(STATE[s.status] || 'Waiting').toLowerCase()}`).join('; ')}. One payment counts only once. If an account was deleted, only exactly the same number is found again, so compare it in your own account too.`)}
<form class="row" method="post" action="/admin/transfers/${t.id}">${csrf(ctx)}<input type="hidden" name="ref" value="${t.ref}">${t.account_id && html`<button class="${i ? '' : 'go'}" name="do" value="received" data-confirm="${`Did ${showPrice(t.amount, t.currency)} arrive in your account? The plan starts now.`}">Received</button>`}<button name="do" value="refused" data-confirm="${t.account_id ? 'You looked, and the money is not there? The customer gets an email and can send the right number.' : 'Put this away?'}">${t.account_id ? 'Not there' : 'Put it away'}</button>${(t.plan_status !== 'none' || t.free === 1) && t.account_id && html`<button name="do" value="noplan" data-confirm="The money came, and they get no plan for it? They get an email that says so.">The money came, but no plan</button>`}</form></li>`; })}</ul>` : html`<p class="soft">No payment waits.</p>`}
<h2 class="after">Where the money goes, and what it costs</h2><p><span class="tag ${X.open ? 'sent' : ''}">${X.open ? 'On' : v.on ? 'On, but no plan can be paid this way yet' : 'Off'}</span> While it is off, shop owners see nothing of this.</p>
<form class="mid" method="post" action="/admin/transfers">${csrf(ctx)}<div class="card"><h3>telebirr</h3>${field('telebirr', 'Your telebirr number', f.telebirr, '', ' inputmode="tel" dir="ltr"')}${field('telebirrName', 'The name on it', f.telebirrName, 'As telebirr shows it')}</div>
<div class="card"><h3>Bank transfer</h3>${rows.map((b, i) => html`<fieldset class="bankrow"><legend class="${rows.length > 1 ? '' : 'sr'}">Bank ${i + 1}</legend>${field(`bank${i}`, 'Bank', b.bank)}${field(`number${i}`, 'Account number', b.number, 'Never the number of a card', ' inputmode="numeric" dir="ltr"')}${field(`name${i}`, 'The name on the account', b.name)}</fieldset>`)}</div>
<div class="card"><h3>Prices for one month, in birr</h3>${PAID.map((k) => { const s = X.share(k, v), no = v.price[k] ? X.problem(k, v) : ''; return html`${field(`price_${k}`, `${PLANS[k].name}`, f.price[k], `By card it is $${PLANS[k].price}. Empty means that it can't be paid this way`, ' inputmode="decimal"')}${!typed && s !== null && html`<p class="soft small">At full use, its AI costs about ${percent(s)} of this price.</p>`}${!typed && no && note('warn', no)}`; })}
${field('rate', 'How many birr one US dollar costs', f.rate, 'Only to compare the price with what the AI costs. Customers never see it', ' inputmode="decimal"')}</div>
<div class="card"><h3>On the paper about a payment</h3><p>Shop owners get an email about each payment, and can print a page. Both name ${app.config.companyName ? html`<b>${[app.config.companyName, app.config.legalCountry].filter(Boolean).join(', ')}</b>` : 'your company, once you have filled in your name and details on Admin'} as the seller. They say that they are not a tax receipt.</p>${field('tax', 'Tax number', f.tax, 'Leave it empty if you have none. It is then left out')}</div>
<div class="card"><label class="check"><input type="checkbox" name="on" value="yes"${f.on ? raw(' checked') : ''}><span>Shop owners can pay by telebirr or bank</span></label><p>Nobody but you may change where the money goes. So your password is asked each time, and you get an email about the change.</p><div class="field"><label for="pw">Your password for this app</label><input id="pw" name="password" type="password" autocomplete="current-password" required></div><button class="${waiting.length ? '' : 'go'}">Save</button></div></form>
${done.length > 0 && html`<h2 class="after">Before</h2><ul class="items">${done.slice(0, 30).map((t) => html`<li><b>${showPrice(t.amount, t.currency)}</b> from ${who(t)} <span class="tag ${t.status === 'received' ? 'sent' : ''}">${STATE[t.status]}</span><p>${PLANS[t.plan].name}, ${months(t.months)}, on ${at(t.done_at || t.made_at)}.${t.ref && html` <span class="soft" dir="ltr">${t.ref}</span>`}</p></li>`)}</ul><p class="soft small">Was "Received" a mistake? Open the page of the account, and press "It was a mistake" at that plan.</p>`}` }), status);
  };
  router.get('/admin/transfers', (ctx) => view(ctx));
  router.post('/admin/transfers', async (ctx) => {
    const a = admin(ctx), f = await ctx.form(), get = (k) => String(f.get(k) || '').slice(0, 80);
    const typed = { on: f.get('on') === 'yes', tax: get('tax').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 40), telebirr: get('telebirr'), telebirrName: get('telebirrName'), banks: Array.from({ length: MOST_BANKS }, (_, i) => ({ bank: get(`bank${i}`), number: get(`number${i}`), name: get(`name${i}`) })).filter((b) => b.bank.trim() || b.number.trim() || b.name.trim()), rate: get('rate').trim(), price: Object.fromEntries(PAID.map((k) => [k, get(`price_${k}`).trim()])) };
    const { ways, bad } = readWays({ ...typed, cash: false }, 'Africa/Addis_Ababa'), price = {}, errors = [...new Set(bad.map((b) => FIELDS[b.replace(/\d$/, '')]))];
    for (const k of PAID) { const x = typed.price[k] ? readPrice(typed.price[k], 'ETB') : 0; if (typed.price[k] && !(x > 0)) { bad.push(`price_${k}`); errors.push(`Write the price of ${PLANS[k].name} as a number, such as 2900.`); } else if (x) price[k] = x; }
    const rate = typed.rate ? Number(typed.rate.replace(',', '.')) : 0; if (typed.rate && !(rate >= 10 && rate < 100000)) { bad.push('rate'); errors.push('Write how many birr one US dollar costs, such as 150.'); }
    if (typed.on && !bad.length && !onAccount(ways)) errors.push('Write your telebirr number or a bank account before you switch this on.');
    if (typed.on && !bad.length && !Object.keys(price).length) errors.push('Write the price of at least one plan before you switch this on.');
    if (errors.length) return view(ctx, { typed, bad, error: errors.join(' ') }, 422);
    if (!app.limiter.ok(`pw:${a.id}`, 10, 900000)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
    if (!(await app.auth.checkPassword(a, get('password')))) return view(ctx, { typed, error: 'That password is not right. Nothing was changed.' }, 422);
    const old = X.get(), v = { on: typed.on, ways: onAccount(ways) ? ways : null, price, rate, tax: typed.tax };
    // On means that somebody can pay with it. A plan that costs too much AI for its price holds that back.
    const no = v.on && !PAID.some((k) => !X.problem(k, v)) ? Object.keys(price).map((k) => X.problem(k, v))[0] : ''; if (no) return view(ctx, { typed, error: `It can't be switched on yet. ${no}` }, 422);
    X.save(v);
    if (JSON.stringify(old.ways) !== JSON.stringify(v.ways) || JSON.stringify(old.price) !== JSON.stringify(price) || old.on !== v.on) {
      const tail = (n) => `…${n.replace(/\D/g, '').slice(-4)}`, lines = [`It is ${v.on ? 'on' : 'off'} now.`, v.ways?.telebirr && `telebirr ${tail(v.ways.telebirr.number)} (${v.ways.telebirr.name})`, ...(v.ways?.banks || []).map((b) => `${b.bank} ${tail(b.number)} (${b.name})`), ...Object.entries(price).map(([k, x]) => `${PLANS[k].name}: ${showPrice(x, 'ETB')} a month`)].filter(Boolean);
      for (const to of app.config.adminEmails) app.mail({ to, subject: `${app.config.appName}: how shops pay you was changed`, body: `${lines.map((l) => `- ${l}`).join('\n')}\n\nWas it not you? Then somebody knows your password. Change it at once, and look at this page:\n${app.config.baseUrl}/app/account\n${app.config.baseUrl}/admin/transfers` });
      app.log('transfer_changed', {});
    }
    return redirect('/admin/transfers?ok=saved');
  });
  router.post('/admin/transfers/:id', async (ctx) => {
    admin(ctx); const f = await ctx.form(), what = f.get('do'), ref = String(f.get('ref') ?? ''); if (!X.row(ctx.params.id) || !['received', 'refused', 'noplan'].includes(what)) throw new HttpError(404, 'That is not here.');
    const r = await app.inTurn(`transfer-${ctx.params.id}`, () => (what === 'received' ? X.received(ctx.params.id, ref) : X.close(ctx.params.id, ref, what)));
    return r.error ? view(ctx, { error: WHY[r.error] }, 422) : redirect(`/admin/transfers?ok=${what === 'received' ? 'hand' : 'notthere'}`);
  });
}
