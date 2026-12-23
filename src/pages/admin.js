// The app owner's own page: is everything connected, how many customers, and what the AI costs.
import fs from 'node:fs';
import { html } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { PAID, PLANS, dayKey, monthKey } from '../plans.js';
import { REASONS } from '../answer.js';
import { QUESTIONS } from '../../eval/questions.js';
import { showTime } from '../time.js';
import { addCost } from '../usage.js';
import { csrf, note, ownerPage } from './layout.js';

const n = (x) => Number(x || 0).toLocaleString('en-US');
const usd = (micro) => `$${((micro || 0) / 1e6).toFixed(2)}`;

export function adminRoutes(app, router) {
  const { db, config, billing } = app;
  // Everyone else gets the same answer as for a page that doesn't exist.
  const admin = (ctx) => { if (!ctx.isAdmin) throw new HttpError(404, 'There is no page at this address.'); return ctx.account; };
  // The big accuracy test: every test question through the real checks, on a made-up shop. It runs in the background, since it takes a minute or more.
  let testing = false;
  const lastTest = () => { try { return JSON.parse(db.get("SELECT value FROM settings WHERE name='accuracy_test'")?.value); } catch { return null; } };
  const testBox = (ctx) => {
    const r = lastTest();
    return html`<h2>Accuracy test</h2><p>This asks a made-up shop ${QUESTIONS.length} questions, in several languages, with many that must be passed on instead of guessed. It costs a few cents. Run it before you open, and again when you change the AI model.</p>
${testing ? note('warn', 'The test is running. Refresh this page in a minute or two.') : html`<form method="post" action="/admin/accuracy">${csrf(ctx)}<button>Run the accuracy test</button></form>`}
${r?.error && note('bad', `The test stopped: ${r.error}`)}${r?.total > 0 && html`<p><b>${r.right} of ${r.total} right.</b> ${r.unsafe} told the visitor something wrong. ${r.total - r.right - r.unsafe} were passed on or missed when they could have been answered. ${r.down ? `${r.down} got no reply from the AI. ` : ''}Run on ${showTime(r.at, 'UTC')} UTC with ${r.model || 'the stand-in, which is not a real AI, so this says nothing about accuracy'}. Cost: $${r.cost.toFixed(3)}.</p>
${r.problems.length > 0 && html`<details><summary>See the ${r.problems.length} that were not right</summary><ul class="items">${r.problems.map((p) => html`<li><b dir="auto">${p.q}</b><p class="body" dir="auto">${p.said}</p><p class="soft small">${p.unsafe ? 'Wrong' : 'Careful miss'}: ${p.why}</p></li>`)}</ul></details>`}`}`;
  };
  const view = (ctx, extra = '') => {
    admin(ctx);
    const now = app.now(), month = monthKey(now), c = (sql, ...a) => db.get(sql, ...a).n, paying = db.all("SELECT plan, count(*) n FROM accounts WHERE plan_status!='none' GROUP BY plan");
    const income = paying.reduce((s, p) => s + PLANS[p.plan].price * p.n, 0), today = db.get('SELECT * FROM spend WHERE day=?', dayKey(now));
    const spent = db.get('SELECT sum(cost_micro) n FROM spend WHERE day LIKE ?', month + '%').n, polar = billing.status(), backup = db.get("SELECT value FROM settings WHERE name='last_backup'")?.value;
    const failedMail = c("SELECT count(*) n FROM outbox WHERE status='failed' AND created_at>?", now - 7 * 86400000), lastMailError = db.get("SELECT error FROM outbox WHERE error IS NOT NULL ORDER BY id DESC LIMIT 1")?.error;
    const step = (ok, label, body) => html`<li class="${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '✓' : ''}</i><div><b>${label}</b><br>${body}</div></li>`;
    const act = (path, label) => html`<form method="post" action="${path}">${csrf(ctx)}<button>${label}</button></form>`;
    return page(ownerPage(app, ctx, { title: 'Admin', body: html`<h1>Admin</h1>${extra}
<h2>Ready to launch?</h2><ul class="steplist">
${step(app.ai.name !== 'standin', 'AI', app.ai.name === 'standin' ? 'The stand-in is on. Set ANTHROPIC_API_KEY to use real AI.' : html`Using ${config.ai.model}. ${act('/admin/test-ai', 'Test it now')}`)}
${step(config.email.provider === 'resend', 'Email', config.email.provider === 'resend' ? html`Sending from ${config.email.from}. ${act('/admin/test-mail', 'Send me a test')}${lastMailError && html`<span class="soft small">Last problem: ${lastMailError}</span>`}` : 'Email only goes to the log. Set RESEND_API_KEY and EMAIL_FROM.')}
${step(billing.ready(), 'Payments', !polar.token ? 'Set POLAR_ACCESS_TOKEN, then come back here.' : billing.ready() ? html`Connected to Polar (${polar.scope}). Plans can be bought.` : html`Polar's key is set (${polar.scope}). Now make the three plans and the connection. ${act('/admin/polar', 'Create my plans in Polar')}`)}
${step(config.supportEmail && config.companyName && config.legalCountry, 'Your details', config.supportEmail && config.companyName && config.legalCountry ? `${config.companyName}, ${config.legalCountry}, ${config.supportEmail}` : 'Set COMPANY_NAME, LEGAL_COUNTRY and SUPPORT_EMAIL. They show on the terms and privacy pages.')}
${step(config.legalReviewed, 'Terms and privacy', config.legalReviewed ? 'You marked these as reviewed.' : html`The <a href="/terms">terms</a> and <a href="/privacy">privacy</a> pages say "Draft". Read them, fill in the parts in square brackets, then set LEGAL_REVIEWED=true.`)}
${step(!!backup, 'Backup', backup ? html`Last made ${showTime(Number(backup), 'UTC')} UTC. The last seven are kept on the server. Save one somewhere else each week. Photos in posts are not part of it.` : 'The first one is made within a minute of starting.')}</ul>
<details><summary>Download today's backup</summary><form class="narrow" method="post" action="/admin/backup" data-download>${csrf(ctx)}<p>The file holds every customer's data. Keep it private.</p><div class="field"><label for="pw">Your password</label><input id="pw" name="password" type="password" autocomplete="current-password" required></div><button>Download</button></form></details>
${testBox(ctx)}<h2 class="after">Business</h2><div class="nums"><div><b>$${n(income)}</b>a month from plans, before fees</div><div><b>${n(paying.reduce((s, p) => s + p.n, 0))}</b>paying customers</div><div><b>${n(c("SELECT count(*) n FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL AND plan_status='none' AND trial_ends_at>?", now))}</b>on a trial</div><div><b>${n(c('SELECT count(*) n FROM accounts WHERE is_system=0 AND verified_at>?', now - 7 * 86400000))}</b>new this week</div></div>
<p>${PAID.map((k) => `${PLANS[k].name}: ${paying.find((p) => p.plan === k)?.n || 0}`).join(', ')}.</p>
<h2>AI cost</h2><div class="nums"><div><b>${usd(today?.cost_micro)}</b>today, of a $${config.ai.dailyBudgetUsd} daily limit</div><div><b>${usd(spent)}</b>this month</div><div><b>${n(today?.calls)}</b>questions today</div><div><b>${n(today?.failures)}</b>AI failures today</div></div><p class="soft small">Worked out from the prices in your settings. Your AI account shows the real bill.</p>
<h2>What stops answers</h2><p class="soft small">Open questions by reason, for all shops.</p><ul>${db.all("SELECT reason, count(*) n FROM questions WHERE status='open' GROUP BY reason ORDER BY n DESC").map((r) => html`<li>${REASONS[r.reason] || r.reason}: ${n(r.n)}</li>`)}</ul>
<h2>Customers</h2><div class="scroll" role="region" aria-label="Customers" tabindex="0"><table><thead><tr><th>Email</th><th>Plan</th><th>Shops</th><th>Answers this month</th><th>AI cost</th><th>Joined</th></tr></thead><tbody>${db.all('SELECT a.*, (SELECT count(*) FROM shops WHERE account_id=a.id) shops, u.answers used, u.cost_micro cost FROM accounts a LEFT JOIN usage u ON u.account_id=a.id AND u.month=? WHERE a.is_system=0 AND a.verified_at IS NOT NULL ORDER BY a.id DESC LIMIT 100', month).map((a) => html`<tr><td>${a.email}</td><td>${a.plan_status === 'none' ? (a.trial_ends_at > now ? 'Trial' : 'Ended') : `${PLANS[a.plan].name}${a.plan_status === 'past_due' ? ', payment failed' : a.plan_cancels ? ', cancelling' : ''}`}</td><td>${a.shops}</td><td>${n(a.used)}</td><td>${usd(a.cost)}</td><td>${new Date(a.created_at).toISOString().slice(0, 10)}</td></tr>`)}</tbody></table></div>
<p class="soft small">Failed emails in the last 7 days: ${failedMail}. Payment messages that failed: ${c("SELECT count(*) n FROM events WHERE status='failed'")}.</p>
${c("SELECT count(*) n FROM events WHERE status='lost'") > 0 && note('bad', 'Someone paid for an account that no longer exists. Open Polar, find the newest customers, and refund or cancel the one without an account here.')}
${c("SELECT count(*) n FROM settings WHERE name LIKE 'polar_odd_%'") > 0 && note('bad', `${n(c("SELECT count(*) n FROM settings WHERE name LIKE 'polar_odd_%'"))} customer(s) pay for a product in Polar that this app does not know, so they have no plan here. Put its number in POLAR_PRODUCT_STARTER, POLAR_PRODUCT_GROWTH or POLAR_PRODUCT_PRO, or move them to a known plan in Polar.`)}` }));
  };
  router.get('/admin', (ctx) => view(ctx));
  router.post('/admin/test-ai', async (ctx) => {
    admin(ctx); await ctx.form();
    const shop = { id: 0, name: 'Test shop' }, facts = [{ id: 1, topic: 'Delivery', body: 'Delivery costs 150 birr and takes 2 days.' }];
    try {
      const a = await app.ai.answer({ shop, facts, question: 'How much is delivery?', history: [], now: 'Monday 2026-01-05 10:00 (UTC)' });
      const b = await app.ai.answer({ shop, facts, question: 'Do you sell bicycles?', history: [], now: 'Monday 2026-01-05 10:00 (UTC)' });
      const ok = a.data.kind === 'answer' && a.data.answer.includes('150') && b.data.kind === 'unknown';
      return view(ctx, note(ok ? 'good' : 'bad', ok ? 'The AI works. It answered a known question and refused to guess an unknown one.' : `The AI answered, but not as expected: ${a.data.kind}, "${a.data.answer}", then ${b.data.kind}.`));
    } catch (e) { return view(ctx, note('bad', `The AI did not work: ${String(e.message).slice(0, 300)}`)); }
  });
  router.post('/admin/accuracy', async (ctx) => {
    const a = admin(ctx); await ctx.form();
    if (!testing) {
      testing = true;
      const save = (v) => db.run("INSERT INTO settings(name,value) VALUES('accuracy_test',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", JSON.stringify({ at: app.now(), ...v }));
      app.accuracyTest = import('../../eval/run.js').then((m) => m.run({ ai: app.ai, print: () => {} }))
        .then(({ right, unsafe, total, down, cost, problems, model }) => { if (app.closed) return; addCost(db, a.id, Math.round(cost * 1e6), app.now()); save({ right, unsafe, total, down, cost, problems, model }); })
        .catch((e) => { if (!app.closed) save({ error: String(e.message).slice(0, 200) }); }).finally(() => { testing = false; });
    }
    return redirect('/admin?ok=accuracy');
  });
  router.post('/admin/test-mail', async (ctx) => { const a = admin(ctx); await ctx.form(); app.mail({ to: a.email, subject: `${config.appName} test email`, body: 'Email works.' }); return redirect('/admin?ok=mailtest'); });
  router.post('/admin/polar', async (ctx) => { admin(ctx); await ctx.form(); await billing.setUp(); return redirect('/admin?ok=polar'); });
  router.post('/admin/backup', async (ctx) => {
    const a = admin(ctx), f = await ctx.form();
    if (!app.limiter.ok(`pw:${a.id}`, 10, 900000)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
    if (!(await app.auth.checkPassword(a, f.get('password')))) return view(ctx, note('bad', 'That password is not right.'));
    const file = app.jobs.backup();
    return { status: 200, headers: { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="backup-${dayKey(app.now())}.db"`, 'cache-control': 'no-store' }, body: fs.readFileSync(file) };
  });
}
