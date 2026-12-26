// More pages for the app's owner: alerts, one account and pausing it, news to everyone, two-step sign-in, and copies away from the server.
import { pausedMail, resumedMail } from '../notices.js';
import qrcode from 'qrcode-generator';
import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { decrypt, encrypt, randomToken, sha256 } from '../crypto.js';
import { KINDS } from '../alerts.js';
import { letGo } from '../restore.js';
import { asHtml } from '../email.js';
import { empty, menu } from './parts.js';
import { UI } from '../i18n.js';
import { readForm } from '../outside.js';
import { PAID, PLANS, dayKey, entitlement, monthKey, pays } from '../plans.js';
import { amount, currencies, readPrice } from '../products.js';
import { hasCard } from '../orders.js';
import { TelegramError } from '../telegram.js';
import { showTime } from '../time.js';
import { csrf, note, ownerPage, sitePage } from './layout.js';

const n = (x) => Number(x || 0).toLocaleString('en-US');
const usd = (micro) => `$${((micro || 0) / 1e6).toFixed(2)}`;
const at = (ms) => `${showTime(ms, 'UTC')} UTC`;
const say = (f, k, max = 200) => String(f.get(k) ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const long = (f, k, max) => String(f.get(k) ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
export const qrOf = (text, label) => {
  const qr = qrcode(0, 'M');
  qr.addData(text); qr.make();
  const size = qr.getModuleCount();
  let d = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return html`<svg viewBox="0 0 ${size + 8} ${size + 8}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path d="M0 0h${size + 8}v${size + 8}H0z" fill="#fff"/><path d="${raw(d)}" fill="#12151c"/></svg>`;
};

export function adminTools(app, router, { admin }) {
  const { db, config, auth } = app;
  const show = (ctx, title, body, status) => page(ownerPage(app, ctx, { title: status >= 400 ? `Error: ${title}` : title, body: html`<p><a href="/admin">Back to Admin</a></p><h1>${title}</h1>${body}` }), status);
  const pw = (ctx) => { if (!app.limiter.ok(`pw:${ctx.account.id}`, 10, 900000)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.'); };
  const password = html`<div class="field"><label for="pw">Your password for this app</label><input id="pw" name="password" type="password" autocomplete="current-password" required></div>`;

  // ---- What is broken, for the top of Admin
  const heldBox = (ctx) => app.held() && html`<div class="note warn"><p><b>This app was brought back from a backup.</b> The chats on its own pages work. Telegram bots, payments, planned posts, copies to outside storage and emails to customers wait, because two apps must never do these at the same time.</p><p>Is this your real app now? First switch the old one off, if it still runs. If you had your own web address, set it again in the step <b>Web address</b>. If you only tried out a copy, don't press this.</p><form method="post" action="/admin/live" data-confirm="Is the old app off? This one now takes over the bots, the payments and the emails.">${csrf(ctx)}<button class="go">This is my real app. Start everything</button></form></div>`;
  router.post('/admin/live', async (ctx) => { admin(ctx); await ctx.form(); letGo(app); app.outside.work(); app.bots.check(); return redirect('/admin?ok=live'); });
  const alertBoxes = (ctx) => html`${heldBox(ctx)}${app.alerts.open().filter((a) => a.kind !== 'held').map((a) => { const k = KINDS[a.kind]; return html`<div class="note bad" role="alert"><p><b>${k.title}.</b> ${k.text}</p><p class="small">${a.times > 1 ? `Seen ${n(a.times)} times, first on ${at(a.first_at)}, last on ${at(a.last_at)}.` : `Seen on ${at(a.first_at)}.`}${a.detail && html` What the app saw: ${a.detail}`}</p>${k.self ? '' : html`<form method="post" action="/admin/alerts/hide">${csrf(ctx)}<button name="kind" value="${a.kind}">I have looked at this</button></form>`}</div>`; })}`;
  router.post('/admin/alerts/hide', async (ctx) => {
    admin(ctx);
    const kind = say(await ctx.form(), 'kind', 30);
    if (Object.hasOwn(KINDS, kind) && !KINDS[kind].self) app.alerts.close(kind);
    return redirect('/admin');
  });

  // ---- Alerts in the owner's own Telegram
  const botPage = (ctx, error = '', status) => {
    const t = app.setup.get().alertBot;
    return show(ctx, 'Alerts in Telegram', html`${note('bad', error || app.alerts.telegramProblem)}<p>When something is broken, the app emails you. If email itself is broken, Telegram still reaches you.</p>${t?.chat ? html`<div class="note good"><p><b>Connected.</b> @${t.username} writes to ${t.name || 'you'}.</p></div><div class="row"><form method="post" action="/admin/alerts/test">${csrf(ctx)}<button>Send me a test</button></form><form method="post" action="/admin/alerts/stop" data-confirm="Stop alerts in Telegram?">${csrf(ctx)}<button class="plain danger">Disconnect</button></form></div>` : t?.token ? html`<ol><li>Open this on the phone with your own Telegram, and press <b>Start</b>.<p></p><a class="btn go" href="https://t.me/${t.username}?start=${t.code}" target="_blank" rel="noopener">Open @${t.username}</a><p></p></li><li>Then come back here and press this.<p></p><form method="post" action="/admin/alerts/finish">${csrf(ctx)}<button>I pressed Start</button></form></li></ol><form method="post" action="/admin/alerts/stop">${csrf(ctx)}<button class="plain">Use another bot</button></form>` : html`<ol><li>In Telegram, open <b>@BotFather</b> and send <code>/newbot</code>. Make a new bot only for this, not the bot of a shop.</li><li>Copy the token it sends you, and paste it here.</li></ol><form class="narrow" method="post" action="/admin/alerts/start">${csrf(ctx)}<div class="field"><label for="token">Bot token</label><input id="token" name="token" required maxlength="100" autocomplete="off" autocapitalize="none" spellcheck="false"></div><button class="go">Continue</button></form>`}`, status);
  };
  const bot = (fn) => async (ctx) => {
    admin(ctx);
    const f = await ctx.form();
    if (!app.limiter.ok('alert-bot', 30, 600000)) throw new HttpError(429, 'Too many tries. Please wait ten minutes.');
    try { return (await fn(f, ctx)) || redirect('/admin/alerts'); } catch (e) {
      if (!(e instanceof TelegramError)) throw e;
      return botPage(ctx, [401, 404].includes(e.code) ? 'Telegram does not accept this bot token. Copy it again from @BotFather.' : e.code === 409 ? 'This bot is already used by another program. Make a new bot for your alerts.' : e.message, 422);
    }
  };
  router.get('/admin/alerts', (ctx) => { admin(ctx); return botPage(ctx); });
  router.post('/admin/alerts/start', bot(async (f, ctx) => { const token = say(f, 'token', 100); if (!/^\d{5,15}:[\w-]{30,60}$/.test(token)) return botPage(ctx, 'That does not look like a bot token. It has numbers, a colon, then letters.', 422); await app.alerts.startBot(token); return null; }));
  router.post('/admin/alerts/finish', bot(async () => { await app.alerts.finishBot(); return redirect('/admin/alerts?ok=alerton'); }));
  router.post('/admin/alerts/stop', bot(async () => { app.alerts.stopBot(); }));
  router.post('/admin/alerts/test', bot(async (f, ctx) => { const t = app.setup.get().alertBot; if (!t?.chat) return null; const bad = await app.alerts.send(t, `A test from ${config.appName}. Alerts reach you here.`); app.alerts.telegramProblem = bad; return bad ? botPage(ctx, '', 422) : redirect('/admin/alerts?ok=alerttest'); }));

  // ---- Who is near their daily limit, and whether the owner's own limit fits what was sold
  const busy = () => {
    const now = app.now(), limit = config.ai.dailyBudgetUsd * 1e6;
    const rows = db.all('SELECT a.*, d.answers used, d.cost_micro cost FROM days d JOIN accounts a ON a.id=d.account_id WHERE d.day=? AND a.is_system=0 ORDER BY d.answers DESC LIMIT 200', dayKey(now)).map((a) => ({ a, plan: entitlement(a, now) })).filter((x) => x.a.used >= x.plan.day * 0.8);
    // What the tests on Admin cost is not in here. They are written down for the admin's own account.
    const s = db.get('SELECT coalesce(sum(d.cost_micro),0) c, coalesce(sum(d.answers),0) k FROM days d JOIN accounts a ON a.id=d.account_id WHERE d.day>=? AND a.email NOT IN (SELECT value FROM json_each(?))', dayKey(now - 30 * 86400000), JSON.stringify(config.adminEmails)), each = s.k >= 100 ? s.c / s.k : 2000;
    const sold = db.all("SELECT * FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL AND (plan_status!='none' OR hand_plan IS NOT NULL)").filter((a) => pays(a, now)).reduce((sum, a) => sum + (PLANS[entitlement(a, now).key]?.sure || 0), 0), need = sold * each;
    return html`<p><a href="/admin/accounts">All accounts</a>. ${rows.length ? 'Close to the most answers for one day, or at it:' : 'No account is close to its limit for one day.'}</p>${rows.length > 0 && html`<ul>${rows.map(({ a, plan }) => html`<li><a href="/admin/account/${a.id}">${a.email}</a>: ${n(a.used)} of ${n(plan.day)} answers today, ${usd(a.cost)}</li>`)}</ul>`}
${need > limit && note('warn', `Your daily AI limit is $${config.ai.dailyBudgetUsd}. On a busy day, the plans you sold can need about $${Math.ceil(need / 1e6)}. Raise the limit in the AI step, so that no paying shop is stopped.`)}`;
  };

  // ---- All accounts, and one account
  router.get('/admin/accounts', (ctx) => {
    admin(ctx);
    const find = String(ctx.query.get('find') || '').trim().toLowerCase().slice(0, 100), rows = db.all("SELECT * FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL AND instr(lower(email),?)>0 ORDER BY paused_at IS NULL, id DESC LIMIT 100", find);
    return show(ctx, 'Accounts', html`<form class="narrow" method="get" action="/admin/accounts"><div class="field"><label for="find">Part of an email address</label><input id="find" name="find" value="${find}" maxlength="100" autocapitalize="none" spellcheck="false"></div><button>Find</button></form><p></p>${rows.length ? html`${menu(rows.map((a) => [`/admin/account/${a.id}`, a.email, `${a.paused_at ? 'Paused' : ((p) => (p.active ? p.name : 'Ended'))(entitlement(a, app.now()))}${a.tester === 1 ? ', tester' : ''}`]))}` : html`<p>No account fits this.</p>`}${rows.length === 100 && html`<p class="soft">Only the first 100 are shown. Type a part of the address to find another one.</p>`}`);
  });
  const one = (ctx) => { admin(ctx); const a = /^\d{1,15}$/.test(ctx.params.id) ? db.get('SELECT * FROM accounts WHERE id=? AND is_system=0', Number(ctx.params.id)) : null; if (!a) throw new HttpError(404, 'There is no such account.'); return a; };
  const accountPage = (ctx, a, error = '', status, typed = {}) => {
    const now = app.now(), p = entitlement(a, now), used = db.get('SELECT answers, posts, cost_micro FROM usage WHERE account_id=? AND month=?', a.id, monthKey(now)), today = db.get('SELECT answers FROM days WHERE account_id=? AND day=?', a.id, dayKey(now));
    return show(ctx, a.email, html`${note('bad', error)}<p><b>${p.name}</b>${p.active ? '' : ', ended'}.${a.tester === 1 ? html` This is a <a href="/admin/testers">test account</a>.` : ''}${a.polar_scope === 'sandbox' ? ' The plan was bought with practice money.' : ''} Joined on ${new Date(a.created_at).toISOString().slice(0, 10)}. ${((k) => `${k} ${k === 1 ? 'shop' : 'shops'}`)(db.get('SELECT count(*) n FROM shops WHERE account_id=?', a.id).n)}.</p><p>This month: ${n(used?.answers)} of ${n(p.answers)} answers and ${n(used?.posts)} posts, for ${usd(used?.cost_micro)} of AI. Today: ${n(today?.answers)} of ${n(p.day)} answers.</p>
${config.adminEmails.includes(a.email) ? '' : html`<h2>Free plan</h2><p>${a.free ? 'This account has everything that Pro has, and pays nothing. It has no end.' : 'For somebody who should have everything that Pro has and pay nothing, such as a friend who helps you test.'}</p><form method="post" action="/admin/free/${a.id}">${csrf(ctx)}<button name="give" value="${a.free ? 'no' : 'yes'}">${a.free ? 'End free plan' : 'Give free plan'}</button></form>`}
${handBox(ctx, a, typed)}${config.adminEmails.includes(a.email) ? html`<p>This is an admin, so it can't be paused.</p>` : a.paused_at ? html`<div class="note warn"><p><b>Paused on ${at(a.paused_at)}.</b> The reason they see: ${a.paused_reason}</p></div><form method="post" action="/admin/account/${a.id}/resume">${csrf(ctx)}<button class="go">End the pause</button></form><p class="soft small">Their chat answers again at once. Planned posts from the last six hours still go out. Older ones are held back, and they can post them by hand.</p>`
      : html`<h2>Pause this account</h2><p>Use this when somebody breaks your terms. Their chat says that it is closed, and their planned posts wait. They can still sign in, download their data, cancel and delete.</p>${a.plan_status !== 'none' && note('warn', 'This customer pays you. A pause does not stop their payments. To pay money back or end the plan, open Polar.')}<form class="narrow" method="post" action="/admin/account/${a.id}/pause" data-confirm="Pause this account now?">${csrf(ctx)}<div class="field"><label for="reason">Reason <span class="hint">The customer sees these words on every page, and gets them by email</span></label><textarea id="reason" name="reason" required minlength="10" maxlength="500"></textarea></div><button class="danger">Pause this account</button></form>`}`, status);
  };
  // ---- A plan that was paid another way
  const until = (ms) => new Date(ms).toISOString().slice(0, 10), paidAs = (r) => (r.reason === 'invite' ? 'a free month for an invitation' : `${amount(r.amount)} ${r.currency}`);
  const handBox = (ctx, a, v = {}) => {
    const now = app.now(), list = app.hands.all(a.id), card = a.plan_status !== 'none', last = Math.max(0, ...list.filter((r) => !r.ended_at && !r.removed_at).map((r) => r.ends_at));
    return html`<h2>Paid another way</h2><p>For somebody who pays by bank transfer, mobile money or cash. The plan starts at once and ends by itself. They get an email now, 7 days and 1 day before the end, and when it has ended.</p><p>You are the seller here, so receipts, taxes and refunds are yours to handle.</p>
${list.length > 0 && html`<ul class="items">${list.slice(0, 12).map((r) => { const live = !r.ended_at && !r.removed_at && r.ends_at > now; return html`<li><b>${PLANS[r.plan]?.name || r.plan}, ${r.months} ${r.months === 1 ? 'month' : 'months'}</b> <span class="tag ${live ? 'yes' : ''}">${r.removed_at ? 'Removed' : r.ended_at ? `Ended early on ${until(r.ended_at)}` : r.starts_at > now ? 'Comes next' : live ? 'Runs now' : 'Over'}</span><p>From ${until(r.starts_at)} to ${until(r.ends_at)}, for ${paidAs(r)}.${r.note && html` <span class="soft">${r.note}</span>`}</p>${live && html`<form class="row" method="post" action="/admin/account/${a.id}/hand/${r.id}">${csrf(ctx)}<button name="do" value="end" data-confirm="End this plan now? They are not told by email.">End it now</button><button class="plain danger" name="do" value="mistake" data-confirm="Take this plan away, as if it had never been there?">It was a mistake</button></form>`}</li>`; })}</ul>`}
${card ? note('warn', 'This customer pays by card through Polar. Add nothing here before that plan has ended, or they pay twice.') : html`<details${v.plan ? raw(' open') : ''}><summary>${last > now ? 'Add more months' : 'Add a plan'}</summary><form class="narrow" method="post" action="/admin/account/${a.id}/hand">${csrf(ctx)}<input type="hidden" name="once" value="${v.once || randomToken(12)}">${last > now && html`<p>It begins when the present one ends, on ${until(last)}.</p>`}
<div class="field"><label for="plan">Plan</label><select id="plan" name="plan" required>${PAID.map((k) => html`<option value="${k}"${k === (v.plan || a.hand_plan) ? raw(' selected') : ''}>${PLANS[k].name}, $${PLANS[k].price} a month by card</option>`)}</select></div>
<div class="pair"><div class="field"><label for="months">Months</label><select id="months" name="months">${Array.from({ length: 12 }, (_, i) => html`<option${String(i + 1) === v.months ? raw(' selected') : ''}>${i + 1}</option>`)}</select></div><div class="field"><label for="amount">What they paid in all</label><input id="amount" name="amount" required inputmode="decimal" maxlength="20" value="${v.amount || ''}"></div><div class="field"><label for="currency">Currency</label><select id="currency" name="currency">${currencies.map((c) => html`<option${c === (v.currency || list[0]?.currency || 'ETB') ? raw(' selected') : ''}>${c}</option>`)}</select></div></div>
<div class="field"><label for="note">Note <span class="hint">Only you see it, such as the number of the transfer. No card or bank account numbers</span></label><input id="note" name="note" maxlength="200" value="${v.note || ''}"></div><button class="go">Add this plan</button></form></details>`}`;
  };
  router.post('/admin/account/:id/hand', async (ctx) => {
    const a = one(ctx), f = await ctx.form(), v = Object.fromEntries(['plan', 'months', 'amount', 'currency', 'note', 'once'].map((k) => [k, say(f, k, 200)])), months = Number(v.months), paid = currencies.includes(v.currency) ? readPrice(v.amount, v.currency) : null;
    const bad = a.free ? 'This account has a free plan. End it first, or the paid time would run unseen.' : a.plan_status !== 'none' ? 'This customer pays by card through Polar, so nothing was added.' : !PAID.includes(v.plan) ? 'Please pick a plan.' : !(Number.isInteger(months) && months >= 1 && months <= 12) ? 'Please pick 1 to 12 months.' : !paid ? 'Please write the amount as a number, such as 4500.' : hasCard(v.note) ? 'The note seems to hold a card number. Please leave it out.' : !/^[\w-]{8,60}$/.test(v.once) ? 'This page is out of date. Reload it, and try again.' : '';
    if (bad) return accountPage(ctx, a, bad, 422, v);
    // A payment by card may be on its way here right now.
    if ((await app.billing.catchUp(a)).plan_status !== 'none') return accountPage(ctx, one(ctx), 'This customer has just paid by card, so nothing was added.', 422, v);
    app.hands.give(a, { plan: v.plan, months, amount: paid, currency: v.currency, note: v.note, once: v.once });
    return redirect(`/admin/account/${a.id}?ok=hand`);
  });
  router.post('/admin/account/:id/hand/:row', async (ctx) => {
    const a = one(ctx), what = (await ctx.form()).get('do'), row = app.hands.get(a.id, ctx.params.row);
    if (!row || !['end', 'mistake'].includes(what)) throw new HttpError(404, 'That is not here.');
    app.hands.end(a, row, what === 'mistake');
    return redirect(`/admin/account/${a.id}?ok=handend`);
  });
  router.get('/admin/account/:id', (ctx) => accountPage(ctx, one(ctx)));
  router.post('/admin/account/:id/pause', async (ctx) => {
    const a = one(ctx), reason = say(await ctx.form(), 'reason', 500);
    if (config.adminEmails.includes(a.email)) return accountPage(ctx, a, 'An admin can\'t be paused.', 422);
    if (reason.length < 10) return accountPage(ctx, a, 'Please write a reason that the customer can understand.', 422);
    if (!a.paused_at) {
      db.tx(() => { if (db.run('UPDATE accounts SET paused_at=?, paused_reason=?, resumed_at=NULL WHERE id=? AND paused_at IS NULL', app.now(), reason, a.id).changes) pausedMail(app, a, reason); });
    }
    return redirect(`/admin/account/${a.id}?ok=paused`);
  });
  router.post('/admin/account/:id/resume', async (ctx) => {
    const a = one(ctx); await ctx.form();
    if (a.paused_at) {
      db.tx(() => { if (db.run('UPDATE accounts SET paused_at=NULL, paused_reason=NULL, resumed_at=? WHERE id=? AND paused_at IS NOT NULL', app.now(), a.id).changes) resumedMail(app, a); });
    }
    return redirect(`/admin/account/${a.id}?ok=resumed`);
  });

  // ---- News to every account holder
  const letter = (ctx) => { admin(ctx); const l = app.letters.get(ctx.params.id); if (!l) throw new HttpError(404, 'That is not here.'); return l; };
  const editor = (action, l = {}) => (ctx) => html`<form class="mid" method="post" action="${action}">${csrf(ctx)}<div class="field"><label for="subject">Subject</label><input id="subject" name="subject" required maxlength="150" value="${l.subject || ''}"></div><div class="field"><label for="body">Text</label><textarea id="body" name="body" rows="10" required maxlength="5000">${l.body || ''}</textarea></div><button class="go">Save and look at it</button></form>`;
  const listPage = (ctx, error = '', v = {}, status) => show(ctx, 'Email all account holders', html`${note('bad', error)}<p>Only for important news about the service itself: a new price, new terms, a long pause, or closing down. Not for advertising. In many countries, that needs their permission first.</p>${editor('/admin/news', v)(ctx)}
<h2 class="after">Emails in one day</h2><form class="narrow" method="post" action="/admin/news/daily">${csrf(ctx)}<div class="field"><label for="daily">The most your email service lets you send in a day <span class="hint">On the free plan of Resend this is 100. News uses at most 70% of it, so that sign-ups and passwords still arrive.</span></label><input id="daily" name="daily" type="number" min="10" max="1000000" required value="${app.letters.daily()}"></div><button>Save</button></form>
${app.letters.all().length > 0 && html`<h2 class="after">Written before</h2>${menu(app.letters.all().map((l) => { const c = app.letters.counts(l.id); return [`/admin/news/${l.id}`, l.subject, !l.confirmed_at ? 'Not sent' : l.stopped_at ? `Stopped. ${n(c.sent)} of ${n(c.total)} sent` : `${n(c.sent)} of ${n(c.total)} sent`, 'mail']; }))}`}`, status);
  const letterPage = (ctx, l, error = '', status) => {
    const c = app.letters.counts(l.id), people = app.letters.people(), days = app.letters.days(people);
    return show(ctx, l.subject, html`${note('bad', error)}<h2>This is how it looks</h2><div class="panel mid"><p class="soft small">From ${config.email.from || 'your app'}</p>${raw(asHtml(app.letters.text(l)).replace(/ style="[^"]*"/g, ''))}</div>
${l.confirmed_at ? html`<h2>Sending</h2><p>Confirmed on ${at(l.confirmed_at)}, for ${n(c.total)} people. <b>${n(c.sent)} sent</b>, ${n(c.going)} on their way, ${n(c.failed)} failed, ${n(c.left + c.stopped)} not sent.</p>${l.stopped_at ? note('warn', `Stopped on ${at(l.stopped_at)}. The people it was not sent to don't get it.`) : c.left + c.going > 0 && html`<p>The rest goes out by itself, a few each minute, as far as the daily limit allows.</p><form method="post" action="/admin/news/${l.id}/stop" data-confirm="Stop sending to the rest?">${csrf(ctx)}<button class="danger">Stop now</button></form>`}`
      : html`<h2>1. Send it to yourself</h2>${l.tested_at ? note('good', `A test went to ${ctx.account.email} on ${at(l.tested_at)}. Read it on your phone too.`) : ''}<form method="post" action="/admin/news/${l.id}/test">${csrf(ctx)}<button class="${l.tested_at ? '' : 'go'}">Send me a test</button></form>
<h2 class="after">2. Send it to everyone</h2>${l.tested_at ? html`<p>It goes to <b>${n(people)} ${people === 1 ? 'person' : 'people'}</b>, and takes about ${days === 1 ? 'one day' : `${n(days)} days`}. It can't be taken back.</p><form class="narrow" method="post" action="/admin/news/${l.id}/confirm">${csrf(ctx)}<div class="field"><label for="count">Type the number of people to confirm</label><input id="count" name="count" required inputmode="numeric" autocomplete="off" maxlength="10"></div><button class="go">Send it to everyone</button></form>` : html`<p>This opens after you have sent yourself a test.</p>`}
<h2 class="after">Change it</h2><details><summary>Change the text</summary>${editor(`/admin/news/${l.id}`, l)(ctx)}</details><p></p><form method="post" action="/admin/news/${l.id}/delete" data-confirm="Delete this?">${csrf(ctx)}<button class="plain danger">Delete it</button></form>`}`, status);
  };
  const typed = async (ctx) => { const f = await ctx.form(), subject = say(f, 'subject', 150), body = long(f, 'body', 5000); return { subject, body, bad: !subject || !body ? 'Please write a subject and a text.' : '' }; };
  router.get('/admin/news', (ctx) => { admin(ctx); return listPage(ctx); });
  router.post('/admin/news', async (ctx) => { admin(ctx); const v = await typed(ctx); return v.bad ? listPage(ctx, v.bad, v, 422) : redirect(`/admin/news/${app.letters.write(v.subject, v.body)}`); });
  router.post('/admin/news/daily', async (ctx) => { admin(ctx); const d = Math.floor(Number(say(await ctx.form(), 'daily', 10))); if (!(d >= 10 && d <= 1000000)) return listPage(ctx, 'Please type a number from 10.', {}, 422); app.setup.save({ mailDaily: d }); return redirect('/admin/news?ok=saved'); });
  router.get('/admin/news/:id', (ctx) => letterPage(ctx, letter(ctx)));
  router.post('/admin/news/:id', async (ctx) => { const l = letter(ctx), v = await typed(ctx); if (v.bad) return letterPage(ctx, l, v.bad, 422); app.letters.change(l, v.subject, v.body); return redirect(`/admin/news/${l.id}`); });
  router.post('/admin/news/:id/test', async (ctx) => { const l = letter(ctx); await ctx.form(); if (l.confirmed_at) return redirect(`/admin/news/${l.id}`); if (config.email.provider === 'none') return letterPage(ctx, l, 'Connect email on the Setup page first.', 422); app.letters.test(l, ctx.account.email); return redirect(`/admin/news/${l.id}`); });
  router.post('/admin/news/:id/confirm', async (ctx) => { const l = letter(ctx), f = await ctx.form(); if (l.confirmed_at) return redirect(`/admin/news/${l.id}`); if (config.email.provider === 'none') return letterPage(ctx, l, 'Connect email on the Setup page first.', 422); return app.letters.confirm(l, say(f, 'count', 10).replace(/[,\s]/g, '')) ? redirect(`/admin/news/${l.id}`) : letterPage(ctx, l, 'That is not the number of people. Nothing was sent.', 422); });
  router.post('/admin/news/:id/stop', async (ctx) => { const l = letter(ctx); await ctx.form(); app.letters.stop(l); return redirect(`/admin/news/${l.id}`); });
  router.post('/admin/news/:id/delete', async (ctx) => { const l = letter(ctx); await ctx.form(); app.letters.remove(l); return redirect('/admin/news'); });

  // ---- Better words for the translations, sent by readers
  router.get('/admin/words', (ctx) => {
    admin(ctx); const all = db.all('SELECT * FROM wordings ORDER BY id DESC LIMIT 200');
    return show(ctx, 'Better words', html`<p class="lead">Readers sent these for the Amharic and Afaan Oromo pages. Show them to somebody who speaks the language well before you change anything.</p>${all.length ? html`<ul class="items">${all.map((w) => html`<li><p class="soft small">${UI[w.lang] || w.lang}, on ${w.page}, ${showTime(w.at, 'UTC')} UTC</p><p class="body" lang="${w.lang}"><b>Now:</b> ${w.wrong}<br><b>Better:</b> ${w.better}</p><form method="post" action="/admin/words/${w.id}/delete">${csrf(ctx)}<button class="plain">Done, remove it</button></form></li>`)}</ul>` : empty('chats', 'Nobody sent any yet.', 'A small link under each page in Amharic or Afaan Oromo lets people send better words.')}`);
  });
  router.post('/admin/words/:id/delete', async (ctx) => { admin(ctx); await ctx.form(); db.run('DELETE FROM wordings WHERE id=?', Number(ctx.params.id) || 0); return redirect('/admin/words'); });

  // ---- Two-step sign-in
  const codesBox = (codes) => html`<div class="note warn"><p><b>Save these ten recovery codes now.</b> They are shown only this once. Each one works one time, when you don't have your phone. Keep them on paper or in a password manager, not on the same phone.</p></div><pre id="codes">${codes.join('\n')}</pre><div class="row"><button type="button" data-copy="#codes">Copy the codes</button><a class="btn go" href="/admin">I saved them</a></div>`;
  const stepPage = (ctx, error = '', status) => {
    const a = db.get('SELECT * FROM accounts WHERE id=?', ctx.account.id);
    return show(ctx, 'Two-step sign-in', html`${note('bad', error)}${config.twoStepOff === a.email && note('bad', 'TWO_STEP_OFF is still in your server\'s settings. Remove it there first. While it stands there, two-step sign-in is turned off at every start.')}${app.twoStep.on(a) ? html`<div class="note good"><p><b>It is on.</b> After your password, the app asks for a code from your phone.</p></div><p>${n(app.twoStep.left(a))} of 10 recovery codes are left.</p>
<h2>New recovery codes</h2><p>The old ones stop working.</p><form class="narrow" method="post" action="/admin/two-step/codes">${csrf(ctx)}<div class="field"><label for="code">Code from your phone</label><input id="code" name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="20"></div><button>Make new codes</button></form>
<h2 class="after">Turn it off</h2><details><summary class="danger">Turn off two-step sign-in</summary><form class="narrow" method="post" action="/admin/two-step/off">${csrf(ctx)}${password}<div class="field"><label for="code2">Code from your phone, or a recovery code</label><input id="code2" name="code" required autocomplete="one-time-code" maxlength="20"></div><button class="danger">Turn it off</button></form></details>` : html`<p>This account can change the whole app. With two-step sign-in, a stolen password is not enough to get in.</p><p>You need an authenticator app on your phone, such as Google Authenticator, which is free.</p><form class="narrow" method="post" action="/admin/two-step/start">${csrf(ctx)}${password}<button class="go">Start</button></form>`}`, status);
  };
  const scanPage = (ctx, secret, error = '', status) => show(ctx, 'Two-step sign-in', html`${note('bad', error)}<ol><li>On this phone, press <b>Open in my authenticator app</b>. Or scan the picture with another phone.<p></p><p><a class="btn go" href="${app.twoStep.link(ctx.account, secret)}">Open in my authenticator app</a></p><div class="qr">${qrOf(app.twoStep.link(ctx.account, secret), 'Code to scan with your authenticator app')}</div><p>If neither works, type this key into the app by hand:</p><pre id="key">${secret.match(/.{4}/g).join(' ')}</pre></li><li>Type the six numbers that the app shows now.<p></p><form class="narrow" method="post" action="/admin/two-step/on">${csrf(ctx)}<input type="hidden" name="sealed" value="${encrypt(config.secret, `${ctx.account.id}:${app.now()}:${secret}`)}"><div class="field"><label for="code">Code from your phone</label><input id="code" name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="10"></div><button class="go">Turn it on</button></form></li></ol>`, status);
  router.get('/admin/two-step', (ctx) => { admin(ctx); return stepPage(ctx); });
  router.post('/admin/two-step/start', async (ctx) => {
    const a = admin(ctx), f = await ctx.form(); pw(ctx);
    if (!(await app.auth.checkPassword(a, f.get('password')))) return stepPage(ctx, 'That password is not right.', 422);
    return app.twoStep.on(a) || config.twoStepOff === a.email ? stepPage(ctx) : scanPage(ctx, app.twoStep.newSecret());
  });
  router.post('/admin/two-step/on', async (ctx) => {
    const a = admin(ctx), f = await ctx.form(); pw(ctx);
    let id, made, secret; try { [id, made, secret] = decrypt(config.secret, f.get('sealed')).split(':'); } catch { return stepPage(ctx, 'Please start again.', 422); }
    if (Number(id) !== a.id || app.now() - Number(made) > 1800000 || app.twoStep.on(a)) return stepPage(ctx, 'That took too long. Please start again.', 422);
    const codes = app.twoStep.start(a, secret, f.get('code'), sha256(ctx.sessionToken), app.push.mine(ctx, a.id)?.id);
    return codes ? show(ctx, 'Two-step sign-in is on', codesBox(codes)) : scanPage(ctx, secret, 'That is not the code the app shows now. Codes change every 30 seconds. If it stays wrong, check that the clock of your phone is set by itself.', 422);
  });
  router.post('/admin/two-step/codes', async (ctx) => { const a = admin(ctx), f = await ctx.form(); pw(ctx); return app.twoStep.check(a.id, f.get('code')) ? show(ctx, 'New recovery codes', codesBox(app.twoStep.newCodes(a))) : stepPage(ctx, 'That code is not right, or it was used already. Wait for the next one.', 422); });
  router.post('/admin/two-step/off', async (ctx) => {
    const a = admin(ctx), f = await ctx.form(); pw(ctx);
    if (!(await app.auth.checkPassword(a, f.get('password'))) || !app.twoStep.check(a.id, f.get('code'))) return stepPage(ctx, 'The password or the code is not right. Nothing was changed.', 422);
    app.twoStep.stop(a.id);
    app.mail({ to: a.email, subject: `${config.appName}: two-step sign-in is off`, body: 'You turned off two-step sign-in for your account. If this wasn\'t you, change your password at once and turn it on again.' });
    return redirect('/admin/two-step?ok=stepoff');
  });

  // ---- Copies away from the server
  const outsideFields = (v = {}) => html`${[['endpoint', 'Address of the storage', 'It is called "endpoint" or "S3 API" there', 'https://abc.r2.cloudflarestorage.com', 200], ['region', 'Region', 'Leave it empty if you are not sure', '', 40], ['bucket', 'Name of the bucket', '', 'my-backups', 63], ['keyId', 'Access key ID', '', '', 200]].map(([id, label, hint, eg, max]) => html`<div class="field"><label for="${id}">${label}${hint && html` <span class="hint">${hint}</span>`}</label><input id="${id}" name="${id}"${id === 'region' ? '' : ' required'} maxlength="${max}" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${eg}" value="${v[id] || ''}"></div>`)}<div class="field"><label for="secretKey">Secret access key</label><input id="secretKey" name="secretKey" type="password" required maxlength="300" autocomplete="off"></div>`;
  const outsideForm = (f) => ({ endpoint: say(f, 'endpoint'), region: say(f, 'region', 40).toLowerCase(), bucket: say(f, 'bucket', 63), keyId: say(f, 'keyId'), secretKey: say(f, 'secretKey', 300) });
  const keyBox = (key) => html`<div class="note warn"><p><b>Save this backup key now.</b> The copies are locked with it. If the server is lost, you can't open them without it, and nobody can make it again. Keep it on paper or in a password manager.</p></div><pre id="bkey">${key}</pre><div class="row"><button type="button" data-copy="#bkey">Copy the key</button><a class="btn go" href="/admin/outside">I saved it</a></div>`;
  const outsidePage = (ctx, error = '', v = {}, status) => {
    const o = app.outside.settings(), last = app.outside.lastAt();
    return show(ctx, 'Backups away from the server', html`${note('bad', error)}<p>The daily backups are on the same disk as your data. If that disk is lost, they are lost too. Here the app puts a locked copy of everything, photos included, in a storage of your own, once a day.</p>${o?.wait ? html`<div class="note warn"><p><b>This app was brought back from a copy, so its copies wait.</b> If this is now your real app, start them again. Bots, payments and emails to customers start with them. They go into a new folder, and the older copies stay where they are. If you only tried out a copy, leave this as it is.</p></div><div class="row"><form method="post" action="/admin/outside/go">${csrf(ctx)}<button class="go">This is my real app. Start the copies</button></form></div><p></p><form method="post" action="/admin/outside/stop">${csrf(ctx)}<button class="plain danger">I don't want copies any more</button></form>` : o ? html`<div class="note ${last && app.now() - last < 7 * 86400000 ? 'good' : 'warn'}"><p><b>${last ? `Last copy: ${at(last)}.` : app.outside.running ? 'The first copy is being made now. Refresh this page in a minute.' : 'No copy was made yet.'}</b> It goes to ${o.bucket} at ${new URL(o.endpoint).host}. The last seven days are kept.</p></div>
<div class="row"><form method="post" action="/admin/outside/now">${csrf(ctx)}<button class="go">Make a copy now</button></form></div>
<h2 class="after">Your backup key</h2><details><summary>Show it again</summary><form class="narrow" method="post" action="/admin/outside/key">${csrf(ctx)}${password}<button>Show the key</button></form></details>
<h2>Change or stop</h2><details><summary>Use other keys or another storage</summary><form class="narrow" method="post" action="/admin/outside">${csrf(ctx)}${outsideFields({ ...o, ...v })}${password}<button>Try it and save</button></form></details><form method="post" action="/admin/outside/stop" data-confirm="Stop the copies? Files that are already there stay there.">${csrf(ctx)}<button class="plain danger">Stop the copies</button></form>` : html`<ol><li>Open an account at a storage service that works with "S3", such as Cloudflare R2 or Backblaze B2. Check its price first, and whether it wants a card.</li><li>Make a bucket. That is a folder for your files. Keep it private.</li><li>Make an access key that may read, write and delete in this bucket only.</li><li>Fill in the boxes. We try it at once.</li></ol><form class="narrow" method="post" action="/admin/outside">${csrf(ctx)}${outsideFields(v)}${password}<button class="go">Try it and save</button></form><p class="soft small">Your customers' data is then stored there too. Name that company in the box "Hosting company" of the step "Terms and privacy", so that your privacy page stays true.</p>`}`, status);
  };
  router.get('/admin/outside', (ctx) => { admin(ctx); return outsidePage(ctx); });
  router.post('/admin/outside', async (ctx) => {
    admin(ctx);
    const f = await ctx.form(), v = outsideForm(f), { cfg, bad } = readForm(v, config.production), had = !!app.outside.settings();
    pw(ctx);
    // Whoever connects a storage can read everything, so an open phone alone is not enough.
    if (!(await auth.checkPassword(ctx.account, f.get('password')))) return outsidePage(ctx, 'That password is not right. Nothing was saved.', v, 422);
    if (bad) return outsidePage(ctx, bad, v, 422);
    if (!app.limiter.ok('outside', 20, 600000)) throw new HttpError(429, 'Too many tries. Please wait ten minutes.');
    const problem = await app.outside.tryOut(cfg);
    if (problem) return outsidePage(ctx, `${problem} Nothing was saved.`, v, 422);
    app.outside.save(cfg);
    app.outside.work();
    return had ? redirect('/admin/outside?ok=saved') : show(ctx, 'The storage works', keyBox(app.outside.settings().key));
  });
  router.post('/admin/outside/now', async (ctx) => { admin(ctx); await ctx.form(); if (app.limiter.ok('outside-now', 10, 3600000)) await Promise.race([app.outside.again(), new Promise((r) => { setTimeout(r, 20000).unref(); })]); const bad = app.alerts.open().find((a) => a.kind === 'copy'); return bad ? outsidePage(ctx, bad.detail, {}, 422) : redirect('/admin/outside'); });
  router.post('/admin/outside/go', async (ctx) => { admin(ctx); await ctx.form(); app.outside.go(); letGo(app); app.outside.work(); app.bots.check(); return redirect('/admin/outside'); });
  router.post('/admin/outside/key', async (ctx) => { const a = admin(ctx), f = await ctx.form(), o = app.outside.settings(); pw(ctx); if (!(await app.auth.checkPassword(a, f.get('password')))) return outsidePage(ctx, 'That password is not right.', {}, 422); return o ? show(ctx, 'Your backup key', keyBox(o.key)) : outsidePage(ctx); });
  router.post('/admin/outside/stop', async (ctx) => { admin(ctx); await ctx.form(); app.outside.stop(); return redirect('/admin/outside?ok=saved'); });

  // A new, empty app takes everything back from the outside copy.
  const restoreForm = html`<details class="after"><summary>I have a copy in outside storage</summary><form method="post" action="/setup/outside"><p>Everything comes back as it was on the last copy, photos included. Bots, payments and emails to customers wait until you say on Admin that this is your real app. You then sign in with your old email address and password.</p><div class="field"><label for="ocode">Setup code</label><input id="ocode" name="code" required autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="200"></div>${outsideFields()}<div class="field"><label for="okey">Backup key</label><input id="okey" name="backupKey" required autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="100"></div><button>Bring everything back</button></form></details>`;
  const restorePage = (ctx) => { const st = app.outside.restoring; return page(sitePage(app, ctx, { title: 'Bringing everything back', index: false, bare: true, body: html`<div class="sheet"><h1>${st.error ? 'That did not work' : 'Bringing everything back'}</h1>${st.error ? html`${note('bad', st.error)}<p><a class="btn go" href="/setup?again=1">Try again</a></p>` : html`<p role="status">${st.text}</p>${st.done ? '' : html`<p><a class="btn" href="/setup">Refresh this page</a></p>`}`}</div>` })); };
  router.post('/setup/outside', async (ctx) => {
    if (!app.setup.first()) throw new HttpError(409, 'This app already has an owner, so a copy can no longer be put in place here.');
    if (config.storageAtRisk) throw new HttpError(422, 'Give the app a place to keep its data first.');
    if (app.limiter.used(`setup:${ctx.ip}`) >= 10) throw new HttpError(429, 'Too many tries. Please wait an hour.');
    const f = await ctx.form();
    if (!app.setup.isCode(say(f, 'code'))) { app.limiter.ok(`setup:${ctx.ip}`, 10, 3600000); throw new HttpError(422, 'That is not the setup code.'); }
    const { cfg, bad } = readForm(outsideForm(f), config.production), key = say(f, 'backupKey', 100);
    if (bad || !key) throw new HttpError(422, bad || 'Please type your backup key.');
    if (app.outside.restoring && !app.outside.restoring.error) return redirect('/setup');
    app.outside.restore(cfg, key, ctx.base);
    return redirect('/setup');
  });
  return { accountPage, alertBoxes, busy, restoreForm, restorePage };
}
