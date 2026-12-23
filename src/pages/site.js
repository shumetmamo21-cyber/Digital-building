import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { PLANS, TRIAL_DAYS } from '../plans.js';
import { note, sitePage, soloPage } from './layout.js';
import { passwordProblem, validEmail } from '../auth.js';
import { GUIDES } from './guides.js';
import { privacy, terms } from './legal.js';

const n = (x) => x.toLocaleString('en-US');
// The demo shop's shelf, drawn for this app.
const SHELF = raw(`<svg viewBox="0 0 400 128" aria-hidden="true"><rect y="92" width="400" height="36" fill="#d98a00"/><rect y="92" width="400" height="5" fill="#ffd061"/><ellipse cx="96" cy="94" rx="46" ry="5" fill="#a96700"/><path d="M84 18h22l-3 24c24 8 34 22 34 32 0 12-14 19-42 19S53 86 53 74c0-10 10-24 34-32z" fill="#3a2320"/><path d="M106 18l-3 24c24 8 34 22 34 32 0 12-14 19-42 19 22-6 26-34 6-49l-4-26z" fill="#22120f"/><path d="M80 14h30v7H80z" fill="#5a3932"/><path d="M57 60C36 52 32 40 26 34l9-3c6 9 14 14 30 17z" fill="#3a2320"/><path d="M106 28c30-4 42 18 28 38" fill="none" stroke="#3a2320" stroke-width="7"/><path d="M168 70h34l-5 22h-24zM212 70h34l-5 22h-24z" fill="#fff"/><path d="M170 77h30l-1 5h-28z" fill="#e6261f"/><path d="M214 77h30l-1 5h-28z" fill="#0a5cff"/><ellipse cx="322" cy="94" rx="40" ry="5" fill="#a96700"/><path d="M280 58h84l-24 17 12 18h-60l12-18z" fill="#c23b22"/><path d="M296 65h52M309 75h26M301 85h42" stroke="#ffd061" stroke-width="3" stroke-dasharray="7 5"/><path d="M272 58c24-6 40-22 46-44h8c6 22 22 38 46 44z" fill="#f4e2b8"/><path d="M291 49h62M307 35h30" stroke="#0a5cff" stroke-width="4" stroke-dasharray="9 6"/><path d="M317 8h10v7h-10z" fill="#c23b22"/></svg>`);

const planCards = (which, button) => (!which.length ? html`<p>No plan can be bought right now. Please come back soon.</p>` : html`<div class="plans">${which.map((k) => {
  const p = PLANS[k];
  return html`<section class="plan"><h3>${p.name}</h3><p class="price">$${p.price} <small>a month</small></p><ul>
<li>${n(p.answers)} AI answers a month</li><li>${p.shops === 1 ? '1 shop, with' : `${p.shops} shops, each with`} a website chat and a Telegram bot</li><li>Up to ${n(p.facts)} facts for each shop</li><li>${n(p.posts)} posts a month</li><li>${p.channels} post channels for each shop</li>${p.hideBadge && html`<li>Hide our name in the chat box</li>`}</ul>${button(k)}</section>`;
})}</div>`);
export { planCards };

export function siteRoutes(app, router) {
  const { config, auth, limiter } = app;
  const send = (ctx, o, status) => page(sitePage(app, ctx, o), status);

  router.get('/', (ctx) => send(ctx, {
    description: 'A chat box for your website that answers customers from your own facts, on your website and in Telegram, passes on what it does not know, and helps you plan your posts.',
    body: html`<div class="hero"><div class="wrap"><div class="copy"><h1>Your website answers customers, even while you sleep</h1>
<p>Write down what customers keep asking about. The chat answers from your facts, in the customer's own language. What it doesn't know goes to you.</p>
<div class="row"><a class="btn sun" href="/signup">Start free</a></div><p class="fine">${TRIAL_DAYS} days free. No card needed.</p></div>
<div class="stage"><b>Weyra Home, a made-up shop</b>${SHELF}<div class="chat" id="demo-chat"><noscript><p>The live demo needs JavaScript.</p></noscript></div></div></div></div>
<section class="band"><div class="wrap"><h2>Set it up in one sitting</h2><ol class="steps">
<li><b>1. Answer seven quick questions</b>Prices, delivery, returns, opening hours. Or paste a price list, and the AI makes a list of facts for you to check.</li>
<li><b>2. Share your chat</b>Paste one line into WordPress, Shopify or any site where you can add a script. No website? Use your own Telegram bot, a link, or a poster with a code to scan.</li>
<li><b>3. Reply once</b>When it doesn't know, you answer. Your reply becomes a fact, so you don't answer that question again.</li></ol></div></section>
<section class="band"><div class="wrap split"><div><h2>It would rather ask you than guess</h2><p>A wrong price costs you more than a slow reply. So each answer is checked before a customer sees it.</p></div>
<ul class="lines"><li><b>Only your facts</b>The AI is told nothing else about your shop.</li><li><b>Numbers are checked by plain code</b>Every price, time, phone number and link in an answer has to stand in the facts it used. If one doesn't, the question goes to you.</li><li><b>A second look</b>The AI then checks the answer against your facts again.</li><li><b>Customers can say it's wrong</b>You see the answer and fix the fact.</li><li><b>It can still make mistakes</b>No AI is always right. The chat tells customers so.</li></ul></div></section>
<section class="band"><div class="wrap split"><div><h2>Your customers are on Telegram? So is your chat</h2><p>Connect a bot of your own in a few minutes. It gives the same checked answers, day and night.</p></div>
<ul class="lines"><li><b>What it doesn't know comes to you</b>You get the question in your own Telegram.</li><li><b>Answer with a reply</b>The customer gets your words, and one press saves them as a fact.</li></ul></div></section>
<section class="band"><div class="wrap split"><div><h2>Turn a common question into a post</h2><p>See what customers ask about most, make a post from the answer, and plan it for the right time.</p></div>
<ul class="lines"><li><b>Telegram channels and groups</b>Posts go out by themselves at the time you pick, with or without a photo.</li><li><b>Facebook, Instagram, LinkedIn, TikTok, X and WhatsApp</b>Automatic posting is not available there yet. We email you the text at the right time, and you post it by hand.</li><li><b>Less to write</b>Get three ideas from your facts, let the AI write from a few words, or repeat a post every week.</li><li><b>Honest status</b>A post only says "Posted" after Telegram confirms it.</li></ul></div></section>
<section class="band"><div class="wrap"><h2>Prices</h2><p>Try everything free for ${TRIAL_DAYS} days, with ${PLANS.trial.answers} AI answers. Then pick a plan, or stop. You can cancel at any time.</p>${planCards(app.sale.list(), () => html`<a class="btn go" href="/signup">Start free</a>`)}</div></section>
<script src="/widget.js" data-shop="${app.demoKey}" data-inline="demo-chat" async></script>`,
  }));

  router.get('/pricing', (ctx) => send(ctx, {
    title: 'Prices', description: `Plans from $${Math.min(...(app.sale.list().length ? app.sale.list() : ['starter']).map((k) => PLANS[k].price))} a month, with a free trial.`,
    body: html`<div class="wrap band"><h1>Prices</h1><p>Start with ${TRIAL_DAYS} free days and ${PLANS.trial.answers} AI answers. No card needed. Tax may be added at checkout, depending on your country.</p>${planCards(app.sale.list(), () => html`<a class="btn go" href="${ctx.account ? '/app/billing' : '/signup'}">${ctx.account ? 'See my plan' : 'Start free'}</a>`)}
<div class="split"><div><h2>What counts as an answer</h2><p>Each question the AI works on counts as one, also when it then passes the question to you. Finding facts in a text, or writing a post for you, counts as one too. A question that fails because the AI is down does not count.</p></div><div><h2>If you run out</h2><p>The chat stays open and passes every question to you. Nothing extra is charged. The count starts again on the first day of each month. To keep the service fair, there is also a limit for one day: a fifth of the month's answers, or ${PLANS.trial.day} answers during the trial. It is for your whole account, also when you have several shops.</p></div><div><h2>Changing or stopping</h2><p>Change your plan or cancel at any time from your account. When you cancel, the plan runs until the end of the month you paid for.</p></div><div><h2>Who takes the payment</h2><p>Polar, a payment company, sells the plan to you and handles cards and tax. We never see your card number.</p></div></div></div>`,
  }));

  router.get('/guides', (ctx) => send(ctx, { title: 'Guides', body: html`<div class="wrap prose"><h1>Guides</h1><ul class="lines">${Object.entries(GUIDES).map(([k, g]) => html`<li><b><a href="/guides/${k}">${g.title}</a></b>${g.about}</li>`)}</ul></div>` }));
  router.get('/guides/:name', (ctx) => {
    const g = Object.hasOwn(GUIDES, ctx.params.name) && GUIDES[ctx.params.name];
    if (!g) throw new HttpError(404, 'There is no guide at this address.');
    return send(ctx, { title: g.title, description: g.about, body: html`<div class="wrap prose"><p><a href="/guides">All guides</a></p><h1>${g.title}</h1>${g.body(app)}</div>` });
  });
  router.get('/privacy', (ctx) => send(ctx, { title: 'Privacy', index: false, body: privacy(app) }));
  router.get('/terms', (ctx) => send(ctx, { title: 'Terms', index: false, body: terms(app) }));

  // A page that is only the chat, for shops without a website.
  router.get('/c/:key', (ctx) => {
    const shop = app.db.get('SELECT * FROM shops WHERE key=?', ctx.params.key);
    if (!shop || !shop.chat_on) throw new HttpError(404, 'This chat is not open.');
    return page(soloPage(app, { title: shop.name, body: html`<main id="solo-chat"><noscript><p>This chat needs JavaScript.</p></noscript></main><script src="/widget.js" data-shop="${shop.key}" data-inline="solo-chat" data-lang="${String(ctx.req.headers['accept-language'] || 'en').split(/[,;]/)[0].slice(0, 12)}" async></script>` }));
  });

  // Accounts
  const sheet = (title, body) => ({ title, index: false, script: true, body: html`<div class="sheet"><h1>${title}</h1>${body}</div>` });
  const HOUR = 3600000;
  const slow = (ctx, what, max, ms = HOUR, extra = '') => { if (!limiter.ok(`${what}:${ctx.ip}:${extra}`, max, ms)) throw new HttpError(429, 'Too many tries. Please wait a while and try again.'); };
  const emailOf = (f) => String(f.get('email') || '').trim().toLowerCase();

  const signupForm = (ctx, { email = '', error = '', invite = '' } = {}, status) => send(ctx, sheet('Start free', app.setup.canSignUp() || app.testers.find(invite) ? html`${note('bad', error)}${invite && !app.setup.canSignUp() && html`<p>You were invited to try ${config.appName} before it opens. This link works once.</p>`}<form method="post" action="/signup">${invite && html`<input type="hidden" name="invite" value="${invite}">`}<div class="field"><label for="email">Your email address</label><input id="email" name="email" type="email" autocomplete="email" required maxlength="200" value="${email}"></div>
<div class="field"><label for="password">Choose a password <span class="hint">At least 10 characters</span></label><input id="password" name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="200"></div>
<label class="check"><input type="checkbox" name="agree" value="yes" required><span>I agree to the <a href="/terms" target="_blank">terms</a> and have read the <a href="/privacy" target="_blank">privacy page</a>.</span></label>
<button class="go">Create my account</button></form><p class="small">Already have an account? <a href="/login">Sign in</a></p>` : html`<p>${invite ? 'This private link was already used, or it has ended. Ask for a new one.' : 'New accounts are not open right now. Please come back soon.'}</p>`), status);
  router.get('/signup', (ctx) => (ctx.account ? redirect('/app') : signupForm(ctx, { invite: String(ctx.query.get('invite') || '').slice(0, 100) })));
  router.post('/signup', async (ctx) => {
    slow(ctx, 'signup', 10);
    const f = await ctx.form(), email = emailOf(f), password = f.get('password') || '', token = String(f.get('invite') || '').slice(0, 100), open = app.setup.canSignUp(), invite = open ? null : app.testers.find(token);
    if (!open && !invite) throw new HttpError(403, token ? 'This private link was already used, or it has ended. Ask for a new one.' : 'New accounts are not open right now.');
    const error = !validEmail(email) ? 'Please check the email address.' : passwordProblem(password, email) || (f.get('agree') !== 'yes' ? 'Please tick the box to agree to the terms.' : '');
    if (error) return signupForm(ctx, { email, error, invite: open ? '' : token }, 422);
    slow(ctx, 'signup-to', 4, HOUR, email);
    await auth.signUp(email, password, invite);
    return send(ctx, sheet('Check your email', html`<p>We sent a link to <b>${email}</b>. Open it to finish. It can take a few minutes, and it may be in your spam folder.</p><p class="small">Nothing there? <a href="/signup">Try again</a> and check the address.</p>`));
  });

  const confirmForm = (ctx, token, error, status) => send(ctx, sheet('Confirm your email', html`${note('bad', error)}<form method="post" action="/confirm"><input type="hidden" name="token" value="${token}"><div class="field"><label for="password">The password you chose</label><input id="password" name="password" type="password" autocomplete="current-password" required></div><button class="go">Confirm and sign in</button></form>`), status);
  router.get('/confirm', (ctx) => confirmForm(ctx, ctx.query.get('token') || ''));
  router.post('/confirm', async (ctx) => {
    slow(ctx, 'confirm', 20);
    const f = await ctx.form(), token = f.get('token') || '';
    const session = await auth.confirm(token, f.get('password') || '');
    if (!session) return confirmForm(ctx, token, 'That is not the password you chose when you signed up.', 422);
    return redirect('/app?ok=welcome', { 'set-cookie': auth.cookie(session) });
  });

  // Only our own owner and admin pages, so a link can't send anyone elsewhere.
  const nextOf = (v) => (/^\/(?:app|admin)(?:\/[\w/-]*)?$/.test(v || '') ? v : '');
  const loginForm = (ctx, { email = '', error = '', next = '' } = {}, status) => send(ctx, sheet('Sign in', html`${note('bad', error)}${ctx.query.get('ok') === 'closed' ? note('good', 'Your account and everything in it is deleted.') : ''}<form method="post" action="/login">${next && html`<input type="hidden" name="next" value="${next}">`}<div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" required value="${email}"></div><div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required></div><button class="go">Sign in</button></form><p class="small"><a href="/forgot">Forgot your password?</a></p><p class="small">New here? <a href="/signup">Start free</a></p>`), status);
  router.get('/login', (ctx) => (ctx.account ? redirect(nextOf(ctx.query.get('next')) || '/app') : loginForm(ctx, { next: nextOf(ctx.query.get('next')) })));
  router.post('/login', async (ctx) => {
    const f = await ctx.form(), email = emailOf(f), next = nextOf(f.get('next'));
    slow(ctx, 'login', 30, HOUR / 4);
    if (!limiter.ok(`login-to:${email}`, 10, HOUR / 4)) throw new HttpError(429, 'Too many tries for this address. Please wait 15 minutes, or reset your password.');
    const r = await auth.signIn(email, f.get('password'));
    if (r.second) return codeForm(ctx, { token: r.second, next });
    if (r.unconfirmed) return loginForm(ctx, { email, next, error: 'Please confirm your email address first. We just sent you a new link.' }, 403);
    if (!r.ok) return loginForm(ctx, { email, next, error: 'That email address and password do not match.' }, 401);
    return redirect(next || '/app', { 'set-cookie': auth.cookie(r.token) });
  });
  const codeForm = (ctx, { token, next = '', error = '', good = '' }, status) => send(ctx, sheet('One more step', html`${note('bad', error)}${note('good', good)}<form method="post" action="/login/code"><input type="hidden" name="token" value="${token}">${next && html`<input type="hidden" name="next" value="${next}">`}<div class="field"><label for="code">Code from your authenticator app <span class="hint">Or one of your recovery codes</span></label><input id="code" name="code" required autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="20"></div><button class="go">Sign in</button></form><details><summary class="small">I lost my phone and my recovery codes</summary><p class="small">Open the settings of your server, add TWO_STEP_OFF with your email address as its value, and wait until the app has started again. Then sign in, turn two-step sign-in on again, and remove that setting.</p></details>`), status);
  router.post('/login/code', async (ctx) => {
    const f = await ctx.form(), token = f.get('token') || '', next = nextOf(f.get('next'));
    slow(ctx, 'login', 30, HOUR / 4);
    const session = await auth.secondStep(token, f.get('code'));
    return session ? redirect(next || '/app', { 'set-cookie': auth.cookie(session) }) : codeForm(ctx, { token, next, error: 'That code is not right, or it was used already. Wait for the next one.' }, 401);
  });
  router.get('/forgot', (ctx) => send(ctx, sheet('Reset your password', html`<form method="post" action="/forgot"><div class="field"><label for="email">Your email address</label><input id="email" name="email" type="email" autocomplete="username" required></div><button class="go">Email me a link</button></form>`)));
  router.post('/forgot', async (ctx) => {
    slow(ctx, 'forgot', 10);
    const f = await ctx.form(), email = emailOf(f);
    if (validEmail(email) && limiter.ok(`forgot-to:${email}`, 3, HOUR)) auth.forgot(email);
    return send(ctx, sheet('Check your email', html`<p>If there is an account for that address, a link is on its way. It works for one hour.</p>`));
  });
  const resetForm = (ctx, token, error, status) => send(ctx, sheet('Choose a new password', html`${note('bad', error)}<form method="post" action="/reset"><input type="hidden" name="token" value="${token}"><div class="field"><label for="password">New password <span class="hint">At least 10 characters</span></label><input id="password" name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="200"></div><button class="go">Save and sign in</button></form>`), status);
  router.get('/reset', (ctx) => {
    const token = ctx.query.get('token') || '';
    if (!auth.canReset(token)) throw new HttpError(410, 'This link has expired or was already used. Ask for a new one.');
    return resetForm(ctx, token);
  });
  router.post('/reset', async (ctx) => {
    slow(ctx, 'reset', 20);
    const f = await ctx.form(), token = f.get('token') || '', password = f.get('password') || '';
    const error = passwordProblem(password);
    if (error) return resetForm(ctx, token, error, 422);
    const r = await auth.reset(token, password);
    return r.second ? codeForm(ctx, { token: r.second, good: 'Your password is changed.' }) : redirect('/app?ok=password', { 'set-cookie': auth.cookie(r.token) });
  });
  router.post('/logout', async (ctx) => {
    ctx.need();
    await ctx.form();
    auth.end(ctx.sessionToken);
    return redirect('/login', { 'set-cookie': auth.cookie('', 0) });
  });
}
