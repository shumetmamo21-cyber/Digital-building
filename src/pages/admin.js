// The app owner's own page: is everything connected, how many customers, and what the AI costs.
import { html, raw } from '../html.js';
import { HttpError, json, page, redirect } from '../http.js';
import { fullBackup, takeBackup } from '../restore.js';
import { createAi } from '../ai/index.js';
import { validEmail, passwordProblem } from '../auth.js';
import { sitePage } from './layout.js';
import { cleanDomain } from '../webpage.js';
import { PAID, PLANS, dayKey, entitlement, monthKey, pays } from '../plans.js';
import { REASONS } from '../answer.js';
import { showTime } from '../time.js';
import { adminTests } from './admin-tests.js';
import { csrf, note, ownerPage } from './layout.js';
import { adminTools } from './admin-tools.js';
import { designPage } from './design.js';
import { menu, named } from './parts.js';
import { adminPlans } from './admin-plans.js';
import { adminTransfer } from './admin-transfer.js';
import { adminReady } from './admin-ready.js';
import { adminFirst } from './admin-first.js';
import { adminCheck, checkButton, nextBox } from './admin-check.js';
import { adminSupport, unconfirmed } from './admin-support.js';
import { adminNumbers, incomeText } from './admin-numbers.js';
import { MOST, percent } from '../sale.js';
import { GOAL } from '../first-shops.js';
import { measure, measured } from '../ai/measure.js';
import { LINE, hasLine } from '../ai/index.js';
import { PHOTO_ANSWERS, mostCost } from '../photo-list.js';
import { MADE_UP } from '../rehearsal.js';

const n = (x) => Number(x || 0).toLocaleString('en-US');
// The steps of the setup, as the next step and the lines of "Check everything" name them.
const KEYS = ['details', 'ai', 'accuracy', 'second', 'fresh', 'email', 'address', 'plans', 'payments', 'legal', 'open'];
const usd = (micro) => `$${((micro || 0) / 1e6).toFixed(2)}`;

export function adminRoutes(app, router) {
  const { db, config, billing } = app;
  // Everyone else gets the same answer as for a page that doesn't exist.
  const admin = (ctx) => { if (!ctx.isAdmin) throw new HttpError(404, 'There is no page at this address.'); return ctx.account; };
  const lastTest = app.setup.accuracy, tools = adminTools(app, router, { admin });
  adminPlans(app, router, { admin });
  adminTransfer(app, router, { admin });
  adminReady(app, router, { admin });
  adminFirst(app, router, { admin });
  adminCheck(app, router, { admin });
  adminSupport(app, router, { admin });
  adminNumbers(app, router, { admin });
  designPage(app, router, { admin });
  const tests = adminTests(app, router, { admin, fail: (...a) => fail(...a) }), { testBox, secondBox, freshBox } = tests;
  const view = (ctx, extra = '', status = 200, typed = null) => {
    admin(ctx);
    const now = app.now(), month = monthKey(now), c = (sql, ...a) => db.get(sql, ...a).n, planOf = (a) => entitlement(a, now), trials = db.all("SELECT * FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL AND plan_status='none' AND trial_ends_at>?", now).filter((a) => !config.adminEmails.includes(a.email) && a.tester !== 1 && planOf(a).key === 'trial').length;
    const money = app.numbers.income(), today = db.get('SELECT * FROM spend WHERE day=?', dayKey(now));
    const spent = db.get('SELECT sum(cost_micro) n FROM spend WHERE day LIKE ?', month + '%').n, polar = billing.status(), backup = db.get("SELECT value FROM settings WHERE name='last_backup'")?.value;
    const failedMail = c("SELECT count(*) n FROM outbox WHERE status='failed' AND created_at>?", now - 7 * 86400000), lastMailError = db.get("SELECT error FROM outbox WHERE error IS NOT NULL ORDER BY id DESC LIMIT 1")?.error;
    const have = app.setup.get(), field = (id, label, value, more = '', hint = '') => html`<div class="field"><label for="${id}">${label}${hint && html` <span class="hint">${hint}</span>`}</label><input id="${id}" name="${id}" value="${(/key|token/i.test(id) ? '' : typed?.get(id)) ?? (value || '')}"${raw(more)}></div>`;
    const secretField = (id, label, hint) => field(id, label, '', ' required autocomplete="off" spellcheck="false" maxlength="300"', hint);
    const act = (path, label) => html`<form method="post" action="${path}">${csrf(ctx)}<button>${label}</button></form>`;
    // One step of the setup. The first one that isn't done is open.
    let opened = false, undone = 0;
    const next = app.check.next(), asked = String(ctx.query.get('do') || ''), want = KEYS.includes(asked) ? asked : KEYS.includes(next?.key) ? next.key : '', // A broken part comes before every step, so none of them stands open beside it.
      // Opening comes after the check and the rehearsal, so it doesn't stand open beside them.
      before = ['check', 'rehearsal'].includes(next?.key), first = !next || KEYS.includes(next.key);
    const step = (key, ok, label, done, body, always = '') => { if (!ok) undone++; const here = typed && String(body).includes(`action="${ctx.path}"`), show = here || (!typed && (want ? want === key : first && !ok && !opened)); if (show) opened = true; return html`<li class="${ok ? 'ok' : ''}" id="do-${key}"><i aria-hidden="true">${ok ? '✓' : ''}</i><div><h3>${label}<span class="sr">: ${ok ? 'done' : 'not done yet'}</span></h3>${ok ? html`${done}` : ''}${always}<details${show ? raw(' open') : ''}><summary>${ok ? 'Change' : 'Do this step'}<span class="sr">: ${label}</span></summary>${body}</details></div></li>`; };
    const photoBox = () => { const on = config.ai.photoList, bad = app.lists.problem(); return html`<details id="photos"><summary>Photo of a price list: ${on ? 'on' : 'off'}</summary><p>An owner takes a photo of a paper menu or price list. The AI copies the products, sizes and prices, and the owner checks each line beside the photo before anything is saved. The photo is deleted afterwards, and it is in no backup.</p><p><b>Nobody has tried this with the real AI yet.</b> Try it first with a few real lists in your own shop, and compare every price. How often it reads a price wrongly is not known.</p><p class="small">One photo costs you at most about ${(mostCost(config.ai) / 1e4).toFixed(1)} cents with ${config.ai.model}. For the shop it counts as ${PHOTO_ANSWERS} answers of its plan, so it stays under your ${percent(MOST)} rule.</p>${on && bad && note('warn', `It is on, but it can't be used now. ${bad}`)}${app.setup.locked('photoList') ? fixed : !on && bad ? html`<p class="soft">${bad}</p>` : html`<form method="post" action="/admin/photo-list">${csrf(ctx)}<button name="on" value="${on ? 'no' : 'yes'}">Switch photos ${on ? 'off' : 'on'}</button></form>`}</details>`; };
    const fixed = html`<p class="soft">This is set in your server's settings, so it can only be changed there.</p>`;
    const aiOk = !['standin', 'none'].includes(app.ai.name), mailOk = config.email.provider === 'resend', detailsOk = !!(config.supportEmail && config.companyName && config.legalCountry), test = lastTest(), testOk = app.setup.accuracyOk(), missing = app.setup.missing(), size = measured(app);
    // The steps are made first, since the rest of the page goes by whether one of them is open.
    const steps = html`<ul class="steplist">
${step('details', detailsOk, 'Your name and details', `${config.appName}, by ${config.companyName} in ${config.legalCountry}. Customers write to ${config.supportEmail}.`, html`<form class="narrow" method="post" action="/admin/details">${csrf(ctx)}${field('appName', 'Name of your app', config.appName, ' required maxlength="40"')}${field('companyName', 'Your own name, or your company', config.companyName, ' required maxlength="80"')}${field('legalCountry', 'Your country', config.legalCountry, ' required maxlength="60"')}${field('supportEmail', 'Email address for customers', config.supportEmail, ' type="email" required maxlength="200"')}<button class="go">Save</button></form>`)}
${step('ai', aiOk, 'AI', html`Using ${config.ai.model}. It stops for the day at $${config.ai.dailyBudgetUsd}.${size && hasLine(config.ai.model) && html` <span class="soft small">The largest set of facts in Amharic, ${n(size.chars)} letters, takes ${n(size.tokens)} of the ${n(LINE)} tokens the AI reads at the normal price. ${size.tokens > 76000 ? 'That is too much for one question, so the app asks such a shop to shorten its facts.' : 'That fits.'}</span>`}`, app.setup.aiLocked() ? fixed : html`${aiOk && html`<form class="narrow" method="post" action="/admin/budget">${csrf(ctx)}${field('daily', 'Most to spend in one day, in US dollars', config.ai.dailyBudgetUsd, ' type="number" min="0.5" max="1000" step="0.5" required', 'After that, every question goes to the shops until the next day')}<button>Change the limit</button></form><h3>Use another key</h3>`}<p>Open <a href="https://platform.claude.com" target="_blank" rel="noopener">platform.claude.com</a>, make an account, add a little credit, then make an API key and paste it here. We try it at once with two small questions, which cost you less than a cent.</p><form class="narrow" method="post" action="/admin/ai" data-wait="Trying it…">${csrf(ctx)}<input type="hidden" name="kind" value="anthropic">${secretField('key', 'Claude API key', 'It starts with sk-ant-')}${field('budget', 'Most to spend in one day, in US dollars', config.ai.dailyBudgetUsd, ' type="number" min="0.5" max="1000" step="0.5" required')}<button class="go">Connect the AI</button></form>
<details${typed?.get('kind') === 'openai-compatible' && raw(' open')}><summary>Use another AI service</summary><p>Any service that says it is "OpenAI-compatible" and can answer in JSON works.</p><form class="narrow" method="post" action="/admin/ai">${csrf(ctx)}<input type="hidden" name="kind" value="openai-compatible">${field('url', 'Address', config.ai.compatibleUrl, ' type="url" required maxlength="200" placeholder="https://api.example.com/v1"')}${secretField('key2', 'Key')}${field('model', 'Model', config.ai.provider === 'openai-compatible' ? config.ai.model : '', ' required maxlength="100"')}${field('priceIn', 'Price for a million tokens in, in dollars', config.ai.provider === 'openai-compatible' ? config.ai.priceIn : '', ' type="number" min="0" step="0.001" required')}${field('priceOut', 'Price for a million tokens out', config.ai.provider === 'openai-compatible' ? config.ai.priceOut : '', ' type="number" min="0" step="0.001" required', 'Copy both prices from the page of that service. Your spending limit is counted with them')}<button>Connect this one</button></form></details>`, aiOk && html`${act('/admin/test-ai', 'Test it now')}<p class="soft small">It asks two small questions, which cost you less than a cent.</p>${photoBox()}`)}
${step('accuracy', testOk, 'Accuracy test', `${test?.right} of ${test?.total} right, and nothing false was told.`, testBox(ctx), app.setup.accuracy()?.total > 0 && !testOk && html`<p><b class="tag planned">Not good enough yet</b> ${missing.find((m) => /accuracy test/i.test(m)) || ''}</p>`)}
${step('second', app.setup.secondOk(), 'Test of the second check', `All ${app.setup.second()?.total} wrong answers were stopped.`, secondBox(ctx), app.setup.second()?.total > 0 && !app.setup.secondOk() && html`<p><b class="tag planned">Not good enough yet</b> ${missing.find((m) => /second check/i.test(m)) || ''}</p>`)}
${step('fresh', app.setup.freshOk(), 'Fresh questions', 'Nothing false was told, with questions that nobody who builds the app has seen.', freshBox(ctx), app.setup.fresh()?.total > 0 && !app.setup.freshOk() && html`<p><b class="tag planned">Not good enough yet</b> ${missing.find((m) => /fresh questions/i.test(m)) || ''}</p>`)}
${step('email', mailOk, 'Email', html`Sending from ${config.email.from}.${lastMailError && html` <span class="soft small">Last problem: ${lastMailError}</span>`}`, app.setup.locked('resendKey') ? fixed : html`<p>Customers need email to confirm their account. Open <a href="https://resend.com" target="_blank" rel="noopener">resend.com</a>, add your web address under Domains, and copy the records it shows to the place where you bought the address. Then make an API key.</p><form class="narrow" method="post" action="/admin/email" data-wait="Trying it…">${csrf(ctx)}${secretField('resendKey', 'Resend API key', 'It starts with re_')}${field('emailFrom', 'Send from', config.email.from.replace(/.*<|>.*/g, ''), ' type="email" required maxlength="200"', 'An address that ends in your own web address, such as hello@example.com')}<button class="go">Send me a test and connect</button></form>`, mailOk && act('/admin/test-mail', 'Send me a test'))}
${step('address', app.setup.ownAddress() && (have.baseUrl || app.setup.locked('baseUrl')), 'Web address', config.baseUrl, app.setup.locked('baseUrl') ? fixed : html`<p>It is now <b>${config.baseUrl}</b>. To use your own, first add it at your host. On Railway, open Settings, then Networking, then Custom Domain, and copy the records it shows to the place where you bought the address. Keep the old address there too.</p><form class="narrow" method="post" action="/admin/address">${csrf(ctx)}${field('address', 'Your own web address', '', ' required maxlength="120" placeholder="example.com"')}<button class="go">Check and use it</button></form>`)}
${step('plans', app.sale.list().length > 0 && app.sale.list().every((k) => !app.sale.problem(k)), 'Plans for sale', `${app.sale.list().map((k) => PLANS[k].name).join(', ')}. The AI costs at most ${percent(MOST)} of the price.`, html`<p>${app.sale.list().length ? `On sale: ${app.sale.list().map((k) => PLANS[k].name).join(', ')}.` : 'No plan is on sale.'} See what each plan costs you, and choose which ones people can buy.</p><p><a class="btn" href="/admin/plans">Open plans for sale</a></p>`)}
${step('payments', billing.ready() || app.transfers.open, 'Payments', !billing.ready() ? 'Shops can pay you by telebirr or bank. Cards are not connected, so nobody can pay from abroad yet.' : html`Connected to Polar${polar.scope === 'sandbox' ? ', for practice payments only. Before you open, connect your real Polar account here' : '. Plans can be bought'}.`, app.setup.locked('polarToken') ? html`${fixed}${!billing.ready() && polar.token && act('/admin/polar', 'Create my plans in Polar')}` : html`${!billing.ready() && !app.transfers.open && html`<p>There are two ways, and one is enough to open.</p><h3>By telebirr or bank</h3><p>Shops pay straight into your own account, in birr. You write your number and your prices on one page.</p><p><a class="btn go" href="/admin/transfers">Open paid by transfer</a></p>`}${app.transfers.open && html`<p>To change your telebirr number, your bank account or your prices in birr, open <a href="/admin/transfers">Paid by transfer</a>. The rest of this step is for cards.</p>`}<h3>By card, through Polar</h3><p>Open <a href="https://polar.sh" target="_blank" rel="noopener">polar.sh</a>, make an account and an organization, and finish its questions about you and your bank. Then make an access token that may read and write products, checkouts, subscriptions, customers, customer sessions and webhooks, and that may read orders. We make your plans there for you.</p><form class="narrow" method="post" action="/admin/payments" data-wait="Making your plans in Polar…">${csrf(ctx)}${secretField('polarToken', 'Polar access token')}<label class="check"><input type="checkbox" name="sandbox" value="yes"${typed?.get('sandbox') === 'yes' && raw(' checked')}><span>This is from sandbox.polar.sh, for practice payments</span></label><button class="${billing.ready() || app.transfers.open ? 'go' : ''}">Connect and make my plans</button></form>`)}
${step('legal', config.legalReviewed, 'Terms and privacy', 'You read and approved these pages.', html`<p>Read your <a href="/terms" target="_blank">terms</a> and <a href="/privacy" target="_blank">privacy page</a>. They say "Draft" until you approve them. They are a starting point, not legal advice, so let someone who knows the law read them too.</p><form class="narrow" method="post" action="/admin/legal">${csrf(ctx)}<div class="field"><label for="refunds">Your refund rule <span class="hint">One or two sentences. It goes into the terms.</span></label><textarea id="refunds" name="refunds" required maxlength="500" placeholder="You can ask for your money back within 14 days of your first payment.">${typed?.get('refunds') ?? config.refunds}</textarea></div>${field('hosting', 'Hosting company, and the country of the server', config.hosting, ' required maxlength="120" placeholder="Railway, in the Netherlands"')}<label class="check"><input type="checkbox" name="read" value="yes" required><span>I read both pages, and they are right for my business</span></label><button class="go">Approve these pages</button></form>`)}
${step('open', app.setup.canSignUp(), 'Open to customers', 'New customers can sign up.', app.setup.locked('signupsOpen') ? html`${fixed}${missing.length > 0 && html`<p>The app opens by itself when these are done:</p><ul>${missing.map((m) => html`<li>${m}</li>`)}</ul>`}` : config.signupsOpen ? html`<form method="post" action="/admin/open">${csrf(ctx)}<button name="open" value="no">Close new sign-ups</button></form>` : html`${!missing.length ? html`<p>${before ? 'Every step is done. First do what stands at the top of this page: it shows you how the app works for a shop, before the first one comes.' : 'Everything is ready.'}</p><form method="post" action="/admin/open">${csrf(ctx)}<button class="${before ? '' : 'go'}" name="open" value="yes">Open my app</button></form>` : html`<p>This opens when these are done:</p><ul>${missing.map((m) => html`<li>${m}</li>`)}</ul>`}`)}
</ul>`,
      // Closed again by the owner's own hand, while people use the app: that is no setup, and Today stays on top.
      shut = undone === 1 && !config.signupsOpen && !missing.length && db.all('SELECT email FROM accounts WHERE is_system=0 AND free=0 AND tester!=1 AND verified_at IS NOT NULL').some((a) => !config.adminEmails.includes(a.email)), ready = !undone || shut, said = ctx.query.get('ok'), late = unconfirmed(db).length, all = app.today.lines(), lines = ready ? all : all.filter((x) => x.to !== '/admin/transfers');
    // Somebody who has just pressed a button in there, or waits for a test, finds the steps open.
    const inside = ctx.method === 'POST' || typed || KEYS.includes(asked) || tests.running() || /^(?:accuracy|second|third|exact|fresh|hard|polar|mailtest|opened)/.test(said || '');
    const todayBox = (lines.length > 0 || ready) && html`<h2>Today</h2>${ready && tools.alertBoxes(ctx)}${lines.length ? menu(lines.map((x) => [x.to, x.what, x.about, x.pic])) : app.alerts.open().length ? '' : html`<p>Nothing needs you today.</p>`}<p class="soft small">${app.today.on() ? 'When something stands here in the morning, you get it by email too.' : 'You don\'t get this by email.'} <a href="/admin/alerts#morning">Change that</a></p>`;
    const setupBox = ready ? html`<h2>Setup</h2><details${inside && raw(' open')}><summary>${shut ? 'New sign-ups are closed. Open the steps to let people in again, or to change something' : 'Every step is done. Open them to test the AI again, or to change something'}</summary>${steps}</details>` : html`<h2 class="sr">The steps</h2>
${steps}`;
    return page(ownerPage(app, ctx, { title: status >= 400 ? 'Error: Setup' : ready ? 'Admin' : 'Setup', body: html`<h1>${ready || (config.signupsOpen && aiOk && mailOk) ? 'Admin' : 'Set up your app'}</h1>${extra}${nextBox(app, '/admin', checkButton(ctx, app, true))}<div class="row">${next?.key !== 'check' && checkButton(ctx, app)}<a class="btn plain" href="/admin/check">What came out last time</a><a class="btn plain" href="/admin/rehearsal">Rehearsal</a></div>${!ready && tools.alertBoxes(ctx)}
${!ready && app.transfers.count() > 0 && html`<div class="note warn"><p><b>${app.transfers.count() === 1 ? 'A payment waits for you.' : `${app.transfers.count()} payments wait for you.`}</b> The plan starts when you say that the money came. <a href="/admin/transfers">Look at it</a></p></div>`}
${config.storageAtRisk && note('bad', 'Your data is not safe yet. On Railway, add a volume to this service with the mount path /data. Without it, everything is lost at the next update.')}
${ready ? html`${todayBox}${setupBox}` : html`${setupBox}${todayBox}`}
${app.setup.canSignUp() && config.production && missing.length > 0 && html`<div class="note warn"><p><b>Your app is open, but something is no longer right:</b></p><ul>${missing.map((m) => html`<li>${m}</li>`)}</ul></div>`}
<h2>Business</h2><div class="nums"><div><b>${incomeText(money.list)}</b>a month from plans, before fees</div><div><b>${n(money.customers)}</b>paying customers</div><div><b>${n(trials)}</b>on a trial</div><div><b>${n(db.all('SELECT email FROM accounts WHERE is_system=0 AND coalesce(tester,0)!=1 AND verified_at>?', now - 7 * 86400000).filter((a) => !config.adminEmails.includes(a.email)).length)}</b>new this week</div></div>
<p>${PAID.map((k) => `${PLANS[k].name}: ${money.plans[k] || 0}`).join(', ')}.</p>
${menu([...(money.customers < GOAL ? [['/admin/first-shops', 'Your first ten shops', 'Whom you visited, who tried it, who pays, and what to do next', 'pin']] : []), ['/admin/numbers', 'Numbers', 'All of them, month by month', 'report'], ['/admin/transfers', 'Paid by transfer', app.transfers.open ? 'Payments by telebirr or bank, your account, and your prices in birr' : 'Let shops pay you by telebirr or bank', 'inbox'], ['/admin/plans', 'Plans for sale', 'What each plan costs you in AI, and which ones people can buy', 'plan'], ['/admin/prepared', 'Prepared shops', 'Fill a shop for somebody, and give it to them with a link', 'box'], ...(money.customers < GOAL ? [] : [['/admin/first-shops', 'Shops you visited', 'Your notes, and texts to send by hand', 'pin']])])}
<h2>Customers</h2>${menu([['/admin/accounts', 'Accounts', 'Find one, look at it, or pause it', 'account'], ['/admin/support', 'Support', app.support.count().n ? `${n(app.support.count().n)} open` : 'What people write to you, and reports about shops', 'mail'], ...(late ? [['/admin/unconfirmed', `${n(late)} did not confirm yet`, 'They signed up, but did not open the link in the email', 'clock']] : []), ['/admin/news', 'Email all account holders', 'For important news, such as a new price', 'channel'], ['/admin/testers', 'Testers', app.testers.count() ? `${app.testers.count()} test ${app.testers.count() === 1 ? 'account' : 'accounts'}` : 'Let somebody try the app before it opens', 'try'], ['/admin/words', 'Better words', c('SELECT count(*) n FROM wordings') ? `${n(c('SELECT count(*) n FROM wordings'))} sent by readers of the translations` : 'What readers of the translations send you', 'chats']])}
<h2>AI cost</h2><div class="nums"><div><b>${usd(today?.cost_micro)}</b>today, of a $${config.ai.dailyBudgetUsd} daily limit</div><div><b>${usd(spent)}</b>this month</div><div><b>${n(today?.calls)}</b>questions today</div><div><b>${n(today?.failures)}</b>AI failures today</div></div><p class="soft small">Worked out from the prices in your settings. Your AI account shows the real bill.</p>${tools.busy()}
<h2>What stops answers</h2><p class="soft small">Open questions by reason, for all shops.</p>${((l) => (l.length ? html`<ul>${l.map((r) => html`<li>${REASONS[r.reason] || r.reason}: ${n(r.n)}</li>`)}</ul>` : html`<p>No question waits for a shop.</p>`))(db.all("SELECT reason, count(*) n FROM questions WHERE status='open' GROUP BY reason ORDER BY n DESC"))}
<h2>Newest customers</h2><div class="scroll" role="region" aria-label="Customers" tabindex="0"><table><thead><tr><th>Email</th><th>Plan</th><th>Shops</th><th>Answers this month</th><th>AI cost</th><th>Joined</th><th><span class="sr">Free plan</span></th></tr></thead><tbody>${db.all('SELECT a.*, (SELECT count(*) FROM shops WHERE account_id=a.id) shops, u.answers used, u.cost_micro cost FROM accounts a LEFT JOIN usage u ON u.account_id=a.id AND u.month=? WHERE a.is_system=0 AND a.verified_at IS NOT NULL AND a.email NOT LIKE ? ORDER BY a.id DESC LIMIT 100', month, `%${MADE_UP}`).map((a) => html`<tr><td><a href="/admin/account/${a.id}">${a.email}</a></td><td>${a.paused_at ? 'Paused' : a.free ? 'Free' : a.plan_status === 'none' ? (planOf(a).handEnds ? `${PLANS[planOf(a).key].name}, until ${new Date(planOf(a).handEnds).toISOString().slice(0, 10)}` : a.trial_ends_at > now ? 'Trial' : 'Ended') : `${PLANS[a.plan].name}${a.plan_status === 'past_due' ? ', payment failed' : a.plan_cancels ? ', cancelling' : ''}`}</td><td>${a.shops}</td><td>${n(a.used)}</td><td>${usd(a.cost)}</td><td>${new Date(a.created_at).toISOString().slice(0, 10)}</td><td>${config.adminEmails.includes(a.email) ? '' : html`<form method="post" action="/admin/free/${a.id}">${csrf(ctx)}<button class="plain" name="give" value="${a.free ? 'no' : 'yes'}"${named(a.free ? 'End free plan' : 'Give free plan', a.email)}>${a.free ? 'End free plan' : 'Give free plan'}</button></form>`}</td></tr>`)}</tbody></table></div>
<p class="soft small">Failed emails in the last 7 days: ${failedMail}. Payment messages that failed: ${c("SELECT count(*) n FROM events WHERE status='failed'")}.</p>
${c("SELECT count(*) n FROM events WHERE status='lost'") > 0 && note('bad', 'Someone paid for an account that no longer exists. Open Polar, find the newest customers, and refund or cancel the one without an account here.')}
<h2>Keep it safe</h2>${menu([['/admin/two-step', 'Two-step sign-in', app.twoStep.on(ctx.account) ? 'On' : 'Off. A stolen password is enough to get in', 'lock'], ['/admin/alerts', 'Alerts in Telegram', have.alertBot?.chat ? 'On' : 'Off. Alerts come by email only', 'warn'], ['/admin/outside', 'Backups away from the server', have.outside?.wait ? 'Waiting for you to start them again' : have.outside ? (app.outside.lastAt() ? `Last copy ${showTime(app.outside.lastAt(), 'UTC')} UTC` : 'Connected, no copy yet') : 'Off. Everything is on one disk', 'box']])}
<p>${backup ? html`<b>Backup:</b> last made ${showTime(Number(backup), 'UTC')} UTC. The last seven are kept on the server. Download one each week too, and keep it somewhere else. If the server is ever lost, you give that file to a new copy of this app on its setup page. Photos are not part of it. With backups away from the server, they are kept too.` : html`<b>Backup:</b> the first one is made within a minute of starting.`}</p>
<details><summary>Download a backup</summary><form class="narrow" method="post" action="/admin/backup" data-download>${csrf(ctx)}<p>The file holds every customer's data and the keys of this app. Keep it private.</p><div class="field"><label for="pw">Your password</label><input id="pw" name="password" type="password" autocomplete="current-password" required></div><button>Download</button></form></details>
<p class="small"><a href="/admin/design">See every part of the design on one page</a></p>${c("SELECT count(*) n FROM settings WHERE name LIKE 'polar_odd_%'") > 0 && note('bad', `${n(c("SELECT count(*) n FROM settings WHERE name LIKE 'polar_odd_%'"))} customer(s) pay for a product in Polar that this app does not know, so they have no plan here. Put its number in POLAR_PRODUCT_STARTER, POLAR_PRODUCT_GROWTH or POLAR_PRODUCT_PRO, or move them to a known plan in Polar.`)}` }), status);
  };
  router.get('/admin', (ctx) => view(ctx));
  // Asks an AI two small questions: one it knows, and one it must not guess.
  const tryAi = async (ai) => {
    const shop = { id: 0, name: 'Test shop' }, facts = [{ id: 1, topic: 'Delivery', body: 'Delivery costs 150 birr and takes 2 days.' }], now = 'Monday 2026-01-05 10:00 (UTC)';
    try {
      const a = await ai.answer({ shop, facts, question: 'How much is delivery?', history: [], now }), b = await ai.answer({ shop, facts, question: 'Do you sell bicycles?', history: [], now });
      return a.data.kind === 'answer' && (a.data.answer.includes('150') || (config.ai.exact && a.data.fact_ids?.includes('fact_1'))) && b.data.kind === 'unknown' ? '' : `The AI answered, but not as expected: ${a.data.kind}, "${a.data.answer}", then ${b.data.kind}. Try a stronger model.`;
    } catch (e) {
      const m = String(e.message);
      return /\b401\b|authentication|invalid x-api-key/i.test(m) ? 'The AI service does not accept this key. Copy it again, or make a new one.' : /credit|billing|\b402\b/i.test(m) ? 'The key works, but the account has no credit yet. Add some, then try again.' : `The AI did not work: ${m.slice(0, 300)}`;
    }
  };
  router.post('/admin/test-ai', async (ctx) => {
    admin(ctx); await ctx.form();
    const bad = await tryAi(app.ai);
    if (!bad) { app.alerts.ai(); app.alerts.ai(null, 'check'); }
    if (!bad && !measured(app)) measure(app).catch(() => {});
    return view(ctx, note(bad ? 'bad' : 'good', bad || 'The AI works. It answered a known question and refused to guess an unknown one.'));
  });

  // ---- The steps of the setup
  const say = (f, k, max = 200) => String(f.get(k) ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
  // What was typed stays in the boxes, except keys and passwords.
  const fail = (ctx, m) => view(ctx, note('bad', m), 422, new URLSearchParams(ctx.req.sent?.toString('utf8') || ''));
  router.get('/setup', (ctx) => (!app.setup.needed() ? redirect(ctx.isAdmin ? '/admin' : '/') : app.outside.restoring && !(app.outside.restoring.error && ctx.query.has('again')) ? tools.restorePage(ctx) : setupPage(ctx)));
  const setupPage = (ctx, { error = '', email = '' } = {}, status) => {
    app.setup.code();
    return page(sitePage(app, ctx, { title: 'Set up your app', index: false, script: true, bare: true, body: html`<div class="sheet"><h1>Your new app is running</h1>${note('bad', error)}${config.storageAtRisk
      ? html`<p>One thing first: give it a place to keep its data.</p><ol><li>In Railway, press and hold (or right-click) your service, and choose <b>Attach volume</b>.</li><li>Type <b>/data</b> as the mount path.</li><li>Wait for the app to start again, then reload this page.</li></ol>`
      : html`<p>Make your own account. It is the only one that can change the app.</p>${app.setup.codeTooShort() && note('warn', 'Your SETUP_CODE has fewer than 8 characters, so it is not used. Make it longer, or use the code in your server\'s log.')}<form method="post" action="/setup"><div class="field"><label for="code">Setup code <span class="hint">${config.setupCode && !app.setup.codeTooShort() ? 'The SETUP_CODE you typed in your server\'s settings' : 'It is in your server\'s log, on the line with setup_code'}</span></label><input id="code" name="code" required autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="200"></div><div class="field"><label for="email">Your email address</label><input id="email" name="email" type="email" autocomplete="username" required maxlength="200" value="${email}"></div><div class="field"><label for="password">Choose a password <span class="hint">At least 10 characters</span></label><input id="password" name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="200"></div><button class="go">Start</button></form><details class="after"><summary>I have a backup of this app</summary><form data-restore><p>Everything comes back as it was, except photos in posts. Bots, payments and emails to customers wait until you say on Admin that this is your real app. You then sign in with your old email address and password.</p><div class="field"><label for="rcode">Setup code</label><input id="rcode" required autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="200"></div><div class="field"><label for="rfile">Backup file</label><input id="rfile" type="file" required></div><button>Put this backup in place</button><p id="rnote" role="status"></p></form></details>${tools.restoreForm}`}</div>` }), status);
  };
  // A new app can take over everything from a downloaded backup.
  router.post('/setup/restore', async (ctx) => {
    if (!app.setup.first()) throw new HttpError(409, 'This app already has an owner, so a backup can no longer be put in place here.');
    if (config.storageAtRisk) throw new HttpError(422, 'Give the app a place to keep its data first.');
    if (app.limiter.used(`setup:${ctx.ip}`) >= 10) throw new HttpError(429, 'Too many tries. Please wait an hour.');
    let code = ''; try { code = decodeURIComponent(ctx.req.headers['x-setup-code'] || ''); } catch { /* not the code */ }
    if (!app.setup.isCode(code)) { app.limiter.ok(`setup:${ctx.ip}`, 10, 3600000); ctx.req.resume(); throw new HttpError(422, 'That is not the setup code.'); }
    const bad = await takeBackup(app, ctx.req, ctx.base);
    if (bad) throw new HttpError(422, bad);
    app.log('restore', { note: 'A backup was uploaded. The app starts again now.' });
    setTimeout(() => app.restart?.(), 500);
    return json({ ok: true });
  });
  router.post('/setup', async (ctx) => {
    if (!app.setup.needed()) return redirect('/');
    if (config.storageAtRisk) return setupPage(ctx);
    const f = await ctx.form(), email = say(f, 'email').toLowerCase(), password = f.get('password') || '';
    const error = !validEmail(email) ? 'Please check the email address.' : passwordProblem(password, email);
    if (error) return setupPage(ctx, { error, email }, 422);
    // Ten wrong codes an hour from one place. Other people's wrong codes never keep the owner out.
    if (app.limiter.used(`setup:${ctx.ip}`) >= 10) throw new HttpError(429, 'Too many tries. Please wait an hour.');
    const session = await app.setup.claim({ typed: say(f, 'code'), email, password, base: ctx.base });
    if (!session) app.limiter.ok(`setup:${ctx.ip}`, 10, 3600000);
    if (!session) return setupPage(ctx, { error: 'That is not the setup code.', email }, 422);
    return redirect('/admin?ok=setup', { 'set-cookie': app.auth.cookie(session) });
  });
  const fromName = (name, at) => `${name.replace(/[^\p{L}\p{M}\p{N} .&'-]/gu, '') || 'App'} <${at}>`;
  router.post('/admin/details', async (ctx) => {
    admin(ctx);
    const f = await ctx.form(), v = { appName: say(f, 'appName', 40), companyName: say(f, 'companyName', 80), legalCountry: say(f, 'legalCountry', 60), supportEmail: say(f, 'supportEmail').toLowerCase() };
    if (Object.values(v).some((x) => !x)) return fail(ctx, 'Please fill in all four boxes.');
    if (/[<>"]/.test(v.appName)) return fail(ctx, 'Please use only letters, numbers and spaces in the name.');
    if (!validEmail(v.supportEmail)) return fail(ctx, 'Please check the email address for customers.');
    // Emails carry the name of the app too.
    const from = config.email.from.match(/<([^>]+)>/)?.[1], rename = app.setup.get().emailFrom && from && !app.setup.locked('emailFrom');
    app.setup.save({ ...v, ...(rename ? { emailFrom: fromName(v.appName, from) } : {}) });
    return redirect('/admin?ok=saved');
  });
  router.post('/admin/ai', async (ctx) => {
    admin(ctx);
    const f = await ctx.form(), other = f.get('kind') === 'openai-compatible', d = (k, def) => { const x = Number(f.get(k)); return f.get(k) && Number.isFinite(x) && x >= 0 ? x : def; };
    if (app.setup.aiLocked()) return fail(ctx, 'The AI is set in your server\'s settings.');
    const v = other ? { provider: 'openai-compatible', compatibleUrl: say(f, 'url').replace(/\/+$/, ''), compatibleKey: say(f, 'key2', 300), model: config.fromEnv.has('AI_MODEL') ? config.ai.model : say(f, 'model', 100), priceIn: d('priceIn', 0.1), priceOut: d('priceOut', 0.5) } : { provider: 'anthropic', anthropicKey: say(f, 'key', 300), model: config.fromEnv.has('AI_MODEL') ? config.ai.model : 'claude-haiku-5-5', priceIn: config.fromEnv.has('AI_PRICE_IN') ? config.ai.priceIn : 0.1, priceOut: config.fromEnv.has('AI_PRICE_OUT') ? config.ai.priceOut : 0.5 };
    if (other ? !v.compatibleUrl || !v.compatibleKey || !v.model : !v.anthropicKey) return fail(ctx, 'Please paste the key.');
    if (other && !/^https:\/\/[^\s/]+/.test(v.compatibleUrl)) return fail(ctx, 'The address must start with https://');
    const bad = await tryAi(createAi({ ...config.ai, ...v }, { fetch: (...a) => app.fetch(...a) }));
    if (bad) return fail(ctx, `${bad} Nothing was saved.`);
    app.setup.save({ ai: v, ...(other ? {} : { aiBudget: Math.min(1000, Math.max(0.5, d('budget', 5))) }) });
    app.alerts.ai(); app.alerts.ai(null, 'check');
    measure(app).catch((e) => app.log('measure_failed', { error: String(e.message).slice(0, 200) }));
    return view(ctx, note('good', 'The AI is connected. It answered a known question and refused to guess an unknown one.'));
  });
  router.post('/admin/photo-list', async (ctx) => {
    admin(ctx);
    const on = (await ctx.form()).get('on') === 'yes', bad = on && app.lists.problem();
    if (app.setup.locked('photoList')) return fail(ctx, 'Photos of a price list are set in your server\'s settings.');
    if (bad) return fail(ctx, bad);
    app.setup.save({ photoList: on });
    return redirect(`/admin?ok=${on ? 'photoon' : 'photooff'}`);
  });
  router.post('/admin/budget', async (ctx) => {
    admin(ctx);
    const v = Number((await ctx.form()).get('daily'));
    if (app.setup.locked('aiBudget')) return fail(ctx, 'The daily limit is set in your server\'s settings.');
    if (!(v >= 0.5 && v <= 1000)) return fail(ctx, 'Please write a number from 0.5 to 1000.');
    app.setup.save({ aiBudget: v });
    return view(ctx, note('good', `The AI stops for the day at $${v} from now on.`));
  });
  router.post('/admin/email', async (ctx) => {
    const a = admin(ctx), f = await ctx.form(), key = say(f, 'resendKey', 300), from = say(f, 'emailFrom').toLowerCase();
    if (app.setup.locked('resendKey')) return fail(ctx, 'Email is set in your server\'s settings.');
    if (!/^re_\w{6,}$/.test(key)) return fail(ctx, 'That does not look like a Resend key. It starts with re_');
    if (!validEmail(from)) return fail(ctx, 'Please check the address to send from.');
    const emailFrom = fromName(config.appName, from), bad = await app.mailer.tryOut({ provider: 'resend', resendKey: key, from: emailFrom }, a.email);
    if (bad) return fail(ctx, `${bad} Nothing was saved.`);
    app.setup.save({ resendKey: key, emailFrom });
    app.mailer.flush().catch(() => {});
    return view(ctx, note('good', `Email is connected. A test is on its way to ${a.email}.`));
  });
  router.post('/admin/address', async (ctx) => {
    admin(ctx);
    if (app.setup.locked('baseUrl')) return fail(ctx, 'The web address is set in your server\'s settings.');
    const typed = say(await ctx.form(), 'address', 120), host = cleanDomain(typed) && new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`).hostname;
    if (!host) return fail(ctx, 'Please check the address. It should look like example.com.');
    const url = `https://${host}`, bad = await app.setup.checkAddress(url);
    if (bad) return fail(ctx, bad);
    app.setup.save({ baseUrl: url });
    await billing.moved();
    // A normal page with a link, because browsers don't let a form lead straight to another address.
    return page(sitePage(app, { path: '/' }, { title: 'Saved', index: false, bare: true, body: html`<div class="sheet"><h1>Your app has moved</h1><p>It now lives at <b>${url}</b>. The old address leads there too. Sign in once more at the new one.</p><p><a class="btn go" href="${url}/login">Open ${host}</a></p></div>` }));
  });
  router.post('/admin/payments', async (ctx) => {
    admin(ctx);
    const f = await ctx.form(), token = say(f, 'polarToken', 300);
    if (app.setup.locked('polarToken')) return fail(ctx, 'Payments are set in your server\'s settings.');
    if (token.length < 10) return fail(ctx, 'Please paste the token from Polar.');
    if (f.get('sandbox') === 'yes' && db.get("SELECT 1 FROM accounts WHERE plan_status!='none' AND coalesce(polar_scope,'live')='live'")) return fail(ctx, 'You have customers who pay with real money, so practice payments can\'t be connected here. Nothing was changed.');
    if (f.get('sandbox') === 'yes' && app.setup.canSignUp()) return fail(ctx, 'Your app is open, so customers would get a plan with practice money. Close new sign-ups first. Nothing was changed.');
    const url = config.fromEnv.has('POLAR_API_URL') ? config.polar.apiUrl : f.get('sandbox') === 'yes' ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh';
    try { await billing.connect(token, url); } catch (e) {
      if (e instanceof HttpError) return fail(ctx, `${e.message} Nothing was changed.`);
      app.log('polar_failed', { error: e.message });
      return fail(ctx, `${/ 401/.test(e.message) ? 'Polar does not accept this token. Check that you copied all of it, and whether it is for practice (sandbox) or for real.' : / 403/.test(e.message) ? 'This token is not allowed to do everything we need. Make a new one, and switch on all the permissions listed here.' : `Polar did not accept the setup. ${e.message.slice(0, 200)}`} Nothing was saved.`);
    }
    app.setup.save({ polarToken: token, polarSandbox: f.get('sandbox') === 'yes' });
    billing.align();
    return redirect('/admin?ok=polar');
  });
  router.post('/admin/legal', async (ctx) => {
    admin(ctx);
    const f = await ctx.form(), refunds = say(f, 'refunds', 500), hosting = say(f, 'hosting', 120);
    if (!refunds || !hosting) return fail(ctx, 'Please write your refund rule and your hosting company.');
    if (!(config.supportEmail && config.companyName && config.legalCountry)) return fail(ctx, 'Fill in your name and details first. They are part of these pages.');
    if (f.get('read') !== 'yes') return fail(ctx, 'Please tick the box once you have read both pages.');
    app.setup.save({ refunds, hosting: hosting.replace(/\.$/, ''), legalReviewed: true, legalDate: new Date(app.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) });
    return redirect('/admin?ok=saved');
  });
  router.post('/admin/open', async (ctx) => {
    admin(ctx);
    const open = (await ctx.form()).get('open') === 'yes';
    if (app.setup.locked('signupsOpen')) return fail(ctx, 'This is set in your server\'s settings.');
    const missing = open ? app.setup.missing() : [];
    if (missing.length) return fail(ctx, `Your app can't open yet. ${missing.join(' ')}`);
    if (open) app.testers.cancelAll();
    app.setup.save({ signupsOpen: open });
    return redirect(`/admin?ok=${open ? 'opened' : 'shut'}`);
  });
  router.post('/admin/free/:id', async (ctx) => {
    admin(ctx);
    const on = (await ctx.form()).get('give') === 'yes', a = /^\d{1,15}$/.test(ctx.params.id) ? db.get('SELECT * FROM accounts WHERE id=? AND is_system=0', Number(ctx.params.id)) : null;
    if (!a) throw new HttpError(404, 'There is no such account.');
    // Without this, their card is charged each month for something that is free now.
    if (on && pays(a, app.now())) return tools.accountPage(ctx, a, 'This customer pays you. End that plan first. Otherwise they pay for something that is free.', 422);
    db.run('UPDATE accounts SET free=? WHERE id=?', on ? 1 : 0, a.id);
    return redirect(`/admin/account/${a.id}?ok=${on ? 'freeon' : 'freeoff'}`);
  });
  router.post('/admin/test-mail', async (ctx) => { const a = admin(ctx); await ctx.form(); app.mail({ to: a.email, subject: `${config.appName} test email`, body: 'Email works.' }); return redirect('/admin?ok=mailtest'); });
  router.post('/admin/polar', async (ctx) => { admin(ctx); await ctx.form(); try { await billing.setUp(); } catch (e) { if (e instanceof HttpError) throw e; app.log('polar_failed', { error: e.message }); return fail(ctx, `Polar did not accept this. ${e.message.slice(0, 200)}`); } return redirect('/admin?ok=polar'); });
  router.post('/admin/backup', async (ctx) => {
    const a = admin(ctx), f = await ctx.form();
    if (!app.limiter.ok(`pw:${a.id}`, 10, 900000)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
    if (!(await app.auth.checkPassword(a, f.get('password')))) return view(ctx, note('bad', 'That password is not right.'));
    return { status: 200, headers: { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="backup-${dayKey(app.now())}.db"`, 'cache-control': 'no-store' }, body: fullBackup(app) };
  });
}
