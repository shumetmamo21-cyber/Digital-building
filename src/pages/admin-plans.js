// Two pages for the app's owner: what each plan costs in AI and which are for sale, and private links for testers.
import { html } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { MOST, percent } from '../sale.js';
import { AGAIN, SIZES } from '../ai/price.js';
import { PAID, PLANS, entitlement, itemOf, priceOf } from '../plans.js';
import { YEAR_TERMS } from './legal.js';
import { INVITE_PRIVACY, INVITE_TERMS, MOST_YEAR, SIGNS, WAIT_DAYS } from '../invites.js';
import { removeAccount } from '../remove.js';
import { LINK_DAYS, MOST_TESTERS } from '../testers.js';
import { showTime } from '../time.js';
import { addCost } from '../usage.js';
import { PARTS, STEPS, headOf } from '../results.js';
import { PHOTO_ANSWERS, mostCost } from '../photo-list.js';
import { csrf, note, ownerPage } from './layout.js';
import { nextBox } from './admin-check.js';

const n = (x) => Number(x || 0).toLocaleString('en-US');
const usd = (micro, digits = 2) => `$${(micro / 1e6).toFixed(digits)}`;
const day = (ms) => showTime(ms, 'UTC').replace(/, \d\d:\d\d$/, '');

export function adminPlans(app, router, { admin }) {
  const { db, config, sale, testers, billing } = app;
  const show = (ctx, title, body, status) => page(ownerPage(app, ctx, { title: status >= 400 ? `Error: ${title}` : title, body: html`<p><a href="/admin">Back to Admin</a></p><h1>${title}</h1>${body}` }), status);

  // ---- Plans for sale
  const pressed = {};
  const NAMES = { small: 'Few facts', middle: 'Some facts', ...Object.fromEntries(PAID.map((k) => [k, `The most on ${PLANS[k].name}`])) };
  const yearBox = (ctx, k) => {
    const on = sale.years().includes(k), bad = sale.problem(k, 'year'), s = sale.share(k, 'year');
    return html`<p><b>For a year: $${priceOf(k, 'year')}</b>, so 2 months are free. <span class="tag ${on ? 'sent' : ''}">${on ? 'On sale' : 'Off'}</span>${s !== null && html` At full use, its AI costs ${percent(s)} of what a year brings in.`}</p>${bad && html`<p class="soft small">${bad}</p>`}${(on || !bad) && html`${!on && html`<p class="soft small">This sentence is then added to your terms by itself: "${YEAR_TERMS}"</p>`}<form method="post" action="/admin/plans/${k}/year">${csrf(ctx)}<button name="on" value="${on ? 'no' : 'yes'}">${on ? 'Stop selling it for a year' : 'Sell it for a year too'}</button></form>`}`;
  };
  const STATE = { waiting: 'Waiting', check: 'Please look', earned: 'Free month comes', given: 'Free month given', refused: 'No free month' };
  const REFUSED = { by: 'The shop that invited gets no free months.', most: `More than ${MOST_YEAR} in a year.` };
  const inviteBox = (ctx) => {
    const v = app.invites, on = v.on(), bad = v.problem(), list = v.list();
    return html`<h2 class="after" id="invites">Invitations</h2><p>A shop that brings a new shop gets one free month. The new shop must have paid for ${WAIT_DAYS} days first, and a shop gets at most ${MOST_YEAR} free months in a year. When anything looks like one person with two accounts, you decide. <span class="tag ${on ? 'sent' : ''}">${on ? 'On' : 'Off'}</span></p>${!on && bad && html`<p class="soft small">${bad}</p>`}${!on && !bad && html`<p class="soft small">This is then added to your terms by itself: "${INVITE_TERMS}" And this to your privacy page: "${INVITE_PRIVACY}"</p>`}${(on || !bad) && html`<form class="row gap" method="post" action="/admin/invites">${csrf(ctx)}<button name="on" value="${on ? 'no' : 'yes'}">${on ? 'Switch invitations off' : 'Switch invitations on'}</button></form>`}
${list.length > 0 && html`<ul class="items">${list.map((i) => html`<li><b>${i.by_email}</b> brought <b>${i.invited || 'an account that is deleted now'}</b><p><span class="tag ${i.status === 'given' ? 'sent' : ''}">${STATE[i.status]}</span> Signed up on ${day(i.created_at)}. ${i.paid_at ? `First paid on ${day(i.paid_at)}.` : 'Has not paid yet.'} ${i.status === 'waiting' && i.paid_at && !i.pays_now ? 'It does not pay now.' : ''} ${i.status === 'refused' ? REFUSED[i.why] || 'You said no.' : ''}</p>${i.status === 'check' && html`<ul>${i.why.split(',').map((w) => html`<li>${SIGNS[w]}</li>`)}</ul>`}${['waiting', 'check', 'earned'].includes(i.status) && html`<form method="post" action="/admin/invites/${i.id}" class="row">${csrf(ctx)}${i.status === 'check' && html`<button class="go" name="do" value="yes">Give the free month</button>`}<button name="do" value="no">No free month</button></form>`}</li>`)}</ul>`}`;
  };
  const plansPage = (ctx, error = '', status) => {
    admin(ctx);
    const t = sale.test(), old = !t && sale.lastTest(), real = !['standin', 'none'].includes(app.ai.name);
    return show(ctx, 'Plans for sale', html`${note('bad', error)}${ctx.query.get('ok') && nextBox(app, '/admin/plans')}<p>A plan can go on sale when its AI costs you at most ${percent(MOST)} of its price, also for a shop that uses everything. A plan that is off is not shown to new customers. People who already have it keep it.</p>
<ul class="items">${PAID.map((k) => { const on = sale.on(k), m = sale.month(k), bad = sale.problem(k); return html`<li><b>${PLANS[k].name}, $${PLANS[k].price} a month</b><p><span class="tag ${on ? 'sent' : ''}">${on ? 'On sale' : 'Off'}</span>${m && html` At full use, its AI costs about ${usd(m.full)} a month, which is ${percent(m.full / 1e6 / PLANS[k].price)} of its price.`}</p>${bad && html`<p class="soft small">${bad}</p>`}${on || !bad ? html`<form method="post" action="/admin/plans/${k}">${csrf(ctx)}<button class="${!on && !sale.list().length && k === PAID.find((x) => !sale.problem(x)) ? 'go' : ''}" name="on" value="${on ? 'no' : 'yes'}" aria-label="${on ? 'Take it off sale' : 'Put it on sale'}: ${PLANS[k].name}">${on ? 'Take it off sale' : 'Put it on sale'}</button></form>` : ''}${on && yearBox(ctx, k)}</li>`; })}</ul>
${inviteBox(ctx)}<h2 class="after">Cost test</h2><p>This asks the real AI ${Object.keys(SIZES).length * 4} questions about made-up shops, from few facts to the most each plan allows, all in Amharic. It costs you about 15 cents.</p>
${sale.running ? note('warn', 'The test is running. Refresh this page in a minute or two.') : real ? html`<form method="post" action="/admin/plans/test">${csrf(ctx)}<button class="${t && !t.error ? '' : 'go'}">Run the cost test</button></form>` : html`<p class="soft">Connect the AI first.</p>`}
${old?.at && note('warn', app.runs.fresh(old) ? 'The last test was made with another AI or other prices. Please run it again.' : old.model === `${app.ai.name}/${config.ai.model}` ? 'This result is of an older version. Run it again.' : 'This result is of an older version. Run it again. It was made with another AI or other prices.')}${t?.error && note('bad', `The test stopped: ${t.error}`)}
${t?.sizes && html`<p><b>${headOf('Cost test', { ...t, cost: t.cost / 1e6 })}</b></p><p>The test cost ${usd(t.cost, 3)}.</p>${PAID.concat('small', 'middle').some((k) => !t.sizes[k].checkReads) && note('warn', 'The second check did not always reuse the facts of the first one, so answers cost more than they should. Please tell the person who builds your app.')}
<div class="scroll" role="region" aria-label="Cost of one answer" tabindex="0"><table><thead><tr><th>One answer</th><th>Letters</th><th>Tokens</th><th>Quiet shop</th><th>Busy shop</th></tr></thead><tbody>${Object.keys(NAMES).map((k) => { const s = t.sizes[k]; return html`<tr><td>${NAMES[k]}</td><td>${n(s.chars)}</td><td>${n(s.tokens)}</td><td>${usd(s.first, 4)}</td><td>${usd(s.later, 4)}</td></tr>`; })}</tbody></table></div>
<p class="soft small">Quiet: nobody asked in the last minutes, so the AI reads all facts again. Busy: it still has them ready.</p>
<div class="scroll" role="region" aria-label="Cost of a plan in one month" tabindex="0"><table><thead><tr><th>Plan at full use</th><th>AI cost</th><th>Part of the price</th><th>At the very worst</th></tr></thead><tbody>${PAID.map((k) => { const m = sale.month(k); return html`<tr><td>${PLANS[k].name}: ${n(PLANS[k].answers)} answers</td><td>${usd(m.full)}</td><td>${percent(m.full / 1e6 / PLANS[k].price)}</td><td>${usd(m.worst)}, ${percent(m.worst / 1e6 / PLANS[k].price)}</td></tr>`; })}</tbody></table></div>
${PAID.every((k) => t.sizes[k].steps) && html`<h3>Where the money goes</h3><p class="small soft">One answer in a busy shop with the most facts of its plan, in thousandths of a cent. "From memory" is what the AI still had ready.</p><div class="scroll" role="region" aria-label="Cost of each step" tabindex="0"><table><thead><tr><th>Plan and step</th>${Object.values(PARTS).map((x) => html`<th>${x[0].toUpperCase() + x.slice(1)}</th>`)}<th>In all</th></tr></thead><tbody>${PAID.flatMap((k) => Object.entries(t.sizes[k].steps).map(([step, x]) => html`<tr><td>${PLANS[k].name}, ${STEPS[step].toLowerCase()}</td>${Object.keys(PARTS).map((p) => html`<td>${n(Math.round(x[p] / 10))}</td>`)}<td>${n(Math.round(x.cost / 10))}</td></tr>`))}</tbody></table></div>`}
<p class="soft small">Some answers fail a check and get one more try. The plans above count this for ${Math.round(sale.again() * 100)} of 100 answers, ${app.setup.accuracy()?.again && sale.again() !== AGAIN ? 'as in your last accuracy test' : 'until your accuracy test shows the real number'}, and at the very worst for all of them.</p>
<p class="soft small">Full use: every answer of the month, spread over 12 hours a day, and every shop of the plan has the most facts allowed. The very worst: the questions come so that the AI has to read all facts again as often as possible, day and night.</p>`}
<h2 class="after">Photo of a price list</h2><p>A photo of a price list counts as ${PHOTO_ANSWERS} answers, and costs at most about ${usd(mostCost(config.ai), 4)}. Photos of a price list are ${app.lists.on() ? 'on' : 'off'}. You switch them in the AI step of the setup.</p>`, status);
  };
  router.get('/admin/plans', (ctx) => plansPage(ctx));
  router.post('/admin/plans/test', async (ctx) => {
    const a = admin(ctx); await ctx.form();
    if (['standin', 'none'].includes(app.ai.name)) return plansPage(ctx, 'Connect the AI first.', 422);
    if (!sale.running) app.costTest = sale.run().then((cost) => { if (cost && !app.closed) addCost(db, a.id, cost, app.now()); });
    return redirect('/admin/plans');
  });
  router.post('/admin/plans/:plan', async (ctx) => {
    admin(ctx);
    const k = ctx.params.plan, on = (await ctx.form()).get('on') === 'yes';
    if (!PAID.includes(k)) throw new HttpError(404, 'There is no such plan.');
    const bad = on && sale.problem(k);
    if (bad) return plansPage(ctx, bad, 422);
    // In Polar the plan is made or brought back first, and is on sale here after that. So the other plans can be bought all the time.
    // A plan that goes off is off here at once. If Polar fails then, nothing is sold that shouldn't be: this app is asked for each sale.
    const mine = (pressed[k] = {});
    if (!on) sale.set(k, false);
    if (config.polar.token) try {
      await (on ? billing.setUp(k) : billing.shelve());
      // Somebody may have pressed again in the meantime. The last press counts.
      if (on && pressed[k] === mine) { sale.set(k, true); await billing.shelve(); }
    } catch (e) {
      app.log('polar_failed', { error: e.message });
      return plansPage(ctx, on ? 'Polar did not answer as expected, so the plan is still off. Please try again in a few minutes.' : 'The plan is off here. Polar did not answer, so the app tries again there tomorrow.', 502);
    }
    else if (on) sale.set(k, true);
    return redirect('/admin/plans?ok=saved');
  });

  router.post('/admin/plans/:plan/year', async (ctx) => {
    admin(ctx);
    const k = ctx.params.plan, item = itemOf(k, 'year'), on = (await ctx.form()).get('on') === 'yes';
    if (!PAID.includes(k)) throw new HttpError(404, 'There is no such plan.');
    const bad = on && (sale.on(k) ? sale.problem(k, 'year') : `Put ${PLANS[k].name} on sale first.`);
    if (bad) return plansPage(ctx, bad, 422);
    // The same order as above: in Polar first when it goes on, here first when it goes off.
    const mine = (pressed[item] = {});
    if (!on) sale.setYear(k, false);
    if (config.polar.token) try {
      await (on ? billing.setUp(item) : billing.shelve());
      if (on && pressed[item] === mine) { sale.setYear(k, true); await billing.shelve(); }
    } catch (e) {
      app.log('polar_failed', { error: e.message });
      return plansPage(ctx, on ? 'Polar did not answer as expected, so the yearly plan is still off. Please try again in a few minutes.' : 'The yearly plan is off here. Polar did not answer, so the app tries again there tomorrow.', 502);
    }
    else if (on) sale.setYear(k, true);
    return redirect('/admin/plans?ok=saved');
  });

  router.post('/admin/invites', async (ctx) => {
    admin(ctx);
    const on = (await ctx.form()).get('on') === 'yes', bad = on && app.invites.problem();
    if (bad) return plansPage(ctx, bad, 422);
    app.invites.set(on);
    return redirect('/admin/plans?ok=saved#invites');
  });
  router.post('/admin/invites/:id', async (ctx) => {
    admin(ctx);
    const yes = (await ctx.form()).get('do') === 'yes';
    if (/^\d{1,15}$/.test(ctx.params.id)) app.invites.decide(Number(ctx.params.id), yes);
    return redirect('/admin/plans?ok=saved#invites');
  });

  // ---- Private links for testers
  const testersPage = (ctx, error = '', link = '', status) => {
    admin(ctx);
    const all = testers.all(), links = testers.links(), open = app.setup.canSignUp(), full = all.length + links.length >= MOST_TESTERS;
    return show(ctx, 'Testers', html`${note('bad', error)}${link && html`<div class="note good"><p><b>Send this link to one person.</b> It works once, and ends after ${LINK_DAYS} days. It is shown only now.</p></div><pre id="link">${link}</pre><div class="row"><button type="button" class="go" data-copy="#link">Copy the link</button></div>`}
${open ? html`<p>Your app is open, so people sign up by themselves. Nobody needs a private link.</p>` : html`<p>While your app is closed, a private link lets one person make an account and try it. There can be ${MOST_TESTERS} test accounts at most. Testers can pay by card only while Polar is connected for practice.</p>${full ? html`<p class="soft">You have ${MOST_TESTERS}, counting links that wait. Delete one, or cancel a link, to make room.</p>` : html`<form method="post" action="/admin/testers">${csrf(ctx)}<button class="${link ? '' : 'go'}">Make a private link</button></form>`}`}
${links.length > 0 && html`<h2 class="after">Links that wait</h2><ul class="items">${links.map((l) => html`<li><p>Made on ${day(l.created_at)}, ends on ${day(l.expires_at)}.</p><form method="post" action="/admin/testers/cancel">${csrf(ctx)}<button name="id" value="${l.id}">Cancel this link</button></form></li>`)}</ul>`}
${all.length > 0 && html`<h2 class="after">Test accounts</h2><p>Before you open your app, decide about each one.</p><ul class="items">${all.map((a) => html`<li><p><a href="/admin/account/${a.id}"><b>${a.email}</b></a><br>${a.verified_at ? entitlement(a, app.now()).name : 'Email not confirmed yet'}</p><div class="row"><form method="post" action="/admin/testers/keep">${csrf(ctx)}<button name="id" value="${a.id}">Keep as a normal trial</button></form><form method="post" action="/admin/testers/delete" data-confirm="Delete ${a.email} and everything in it for good?">${csrf(ctx)}<button class="danger" name="id" value="${a.id}">Delete</button></form></div></li>`)}</ul>`}`, status);
  };
  const id = async (ctx) => { admin(ctx); const v = (await ctx.form()).get('id'); return /^\d{1,15}$/.test(v || '') ? Number(v) : 0; };
  router.get('/admin/testers', (ctx) => testersPage(ctx));
  router.post('/admin/testers', async (ctx) => { admin(ctx); await ctx.form(); try { return testersPage(ctx, '', testers.create()); } catch (e) { if (e instanceof HttpError) return testersPage(ctx, e.message, '', e.status); throw e; } });
  router.post('/admin/testers/cancel', async (ctx) => { testers.cancel(await id(ctx)); return redirect('/admin/testers?ok=saved'); });
  router.post('/admin/testers/keep', async (ctx) => { testers.keep(await id(ctx)); return redirect('/admin/testers?ok=saved'); });
  router.post('/admin/testers/delete', async (ctx) => { const a = ((n) => testers.all().find((x) => x.id === n))(await id(ctx)); if (a) await removeAccount(app, a); return redirect('/admin/testers?ok=deleted'); });
}
