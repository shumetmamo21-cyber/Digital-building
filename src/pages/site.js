import { html } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { PLANS, TRIAL_DAYS, priceOf } from '../plans.js';
import { csrf, note, sitePage, soloPage } from './layout.js';
import { icon, menu, wrong } from './parts.js';
import { passwordProblem, validEmail } from '../auth.js';
import { GUIDES, searchGuides, withPlaces } from './guides.js';
import { KINDS, kindPage } from './kinds.js';
import { TRADES } from '../ready.js';
import { WAIT_DAYS } from '../invites.js';
import { privacy, terms } from './legal.js';
import { N, T, isUi, lang } from '../i18n.js';

const n = (x) => x.toLocaleString('en-US');
const planCards = (which, button, { now = '', years = [] } = {}) => (!which.length ? html`<p>No plan can be bought right now. Please come back soon.</p>` : html`<div class="plans${which.length < 3 ? ' few' : ''}">${which.map((k) => {
  const p = PLANS[k], line = (text) => html`<li>${icon('check')}${text}</li>`;
  return html`<section class="plan${now === k ? ' on' : ''}"><h3>${T(p.name)}</h3><p class="price">$${p.price} <small>a month</small></p>${years.includes(k) && html`<p class="soft small">${T`Or $${priceOf(k, 'year')} for a year, so 2 months are free`}</p>`}<ul>
${line(T`${n(p.answers)} AI answers a month`)}${line(N(p.shops, '{1} shop, with a website chat and a Telegram bot', '{1} shops, each with a website chat and a Telegram bot'))}${line(T`Up to ${n(p.facts)} facts for each shop`)}${line(T`${n(p.posts)} posts a month`)}${line(T`${p.channels} post channels for each shop`)}${p.hideBadge && line(T('Hide our name in the chat box'))}</ul>${button(k)}</section>`;
})}</div>`);
export { planCards };

// Real pictures of the app, made by the browser tests with a made-up shop, then cut by scripts/shots.py.
const SIZES = { phone: [390, 760], pic: [820, 900] };
const shot = (kind, name, alt) => html`<figure class="${kind}"><img src="/shot-${name}.webp" alt="${alt}" width="${SIZES[kind][0]}" height="${SIZES[kind][1]}" loading="lazy" decoding="async"></figure>`;

export const langCookie = (config, l) => `lang=${l}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${config.baseUrl.startsWith('https') ? '; Secure' : ''}`;
export function siteRoutes(app, router) {
  const { config, auth, limiter } = app;
  const send = (ctx, o, status) => { const r = page(sitePage(app, ctx, status >= 400 && status !== 403 ? { ...o, title: T`Error: ${T(o.title)}` } : o), status); r.body = app.invites.keep(ctx, r.body); return r; };
  const open = (ctx, o) => { app.numbers.visit(ctx); return send(ctx, o); };
  const fromOf = (v) => { const c = String(v || '').slice(0, 40); return app.invites.whose(c) ? c : ''; };

  router.get('/', (ctx) => open(ctx, {
    description: T('A chat box for your website that answers customers from your own facts, on your website and in Telegram, passes on what it does not know, and helps you plan your posts.'),
    body: html`<div class="hero"><div class="wrap"><div class="copy"><h1>Your shop answers customers, <em>even while you sleep</em></h1>
<p class="lead">Write down what customers keep asking. The chat answers from your facts, in their language. What it doesn't know comes to you.</p>
<div class="row"><a class="btn go big" href="/signup">Start free</a></div><p class="fine">${TRIAL_DAYS} days free. No card needed.</p></div>
<div class="stage"><div class="shop"><span class="tile">${icon('bag')}</span><div><b>Try it: ask this shop something</b><span>Weyra Home is a made-up shop. The chat is the real one.</span></div></div><div class="chat" id="demo-chat"><noscript><p>The live demo needs JavaScript.</p></noscript></div></div></div></div>
<section class="band tint"><div class="wrap"><h2>Ready in one sitting</h2><ol class="steps">
<li><b>Tell it what you know</b>It reads your website or your price list and makes a list for you to check. Or answer ready questions for your kind of shop.</li>
<li><b>Share your chat</b>Put one line in your website. No website? Use your own Telegram bot, a link, or a poster with a code to scan.</li>
<li><b>Reply once</b>When it doesn't know, you answer. Your reply becomes a fact, so you don't answer that question again.</li></ol></div></section>
<section class="band"><div class="wrap"><h2>For your kind of shop</h2><p class="lead">See what people may ask in a shop like yours, with examples of clear answers.</p><ul class="trades">${Object.entries(KINDS).map(([k, v]) => html`<li><a href="/for/${k}">${T(TRADES[v.trade])}</a></li>`)}</ul></div></section>
<section class="band tint"><div class="wrap"><p class="kicker">Careful answers</p><h2>It would rather ask you than guess</h2><p class="lead">A wrong price costs you more than a slow reply. So each answer is checked before a customer sees it.</p><ul class="mosaic">
<li><span class="tile">${icon('facts')}</span><b>Only your facts</b><p>The AI may use what you wrote down, and nothing it knows from elsewhere.</p></li>
<li><span class="tile">${icon('search')}</span><b>Numbers are checked by plain code</b><p>Every price, time, phone number and link has to stand in the facts it used. If one doesn't, the question goes to you.</p></li>
<li><span class="tile">${icon('check')}</span><b>A second look</b><p>The AI then checks the answer against your facts again.</p></li>
<li><span class="tile">${icon('clock')}</span><b>It reads Ethiopian time</b><p>And the Ethiopian calendar, beside the usual ones. When a time could mean two things, it asks you first.</p></li>
<li><span class="tile">${icon('questions')}</span><b>Customers can say it's wrong</b><p>You see the answer and fix the fact.</p></li>
<li><span class="tile">${icon('warn')}</span><b>It can still make mistakes</b><p>No AI is always right. The chat tells customers so.</p></li></ul></div></section>
<section class="band"><div class="wrap split"><div><p class="kicker">Questions for you</p><h2>What it doesn't know comes to you</h2><ul class="lines"><li><b>Answer with one reply</b>In the app, or in your own Telegram. The customer gets your words.</li><li><b>One press saves it</b>Your reply becomes a fact, and the chat knows it next time.</li><li><b>Your customers are on Telegram?</b>Connect a bot of your own in a few minutes. It gives the same checked answers.</li></ul></div><div>${shot('phone', 'questions', T('The page with questions for the owner on a phone: a customer asked something, with a box to reply'))}<p class="soft small example">An example shop, with example questions.</p></div></div></section>
<section class="band tint"><div class="wrap"><p class="kicker">Orders</p><h2>Customers can order right in the chat</h2><p class="lead">Add your products once. The chat then knows every price, and customers can ask for what they want.</p><ul class="mosaic">
<li><span class="tile">${icon('bag')}</span><b>Exact prices</b><p>Paste your price list or pick a table file. A new price or "sold out" counts with the next question.</p></li>
<li><span class="tile">${icon('inbox')}</span><b>You confirm each request</b><p>It comes to your phone with a name, a number and a place. Plain code adds up the total, not the AI. No payment is taken here.</p></li>
<li><span class="tile">${icon('clock')}</span><b>Salons and guesthouses too</b><p>Customers ask for a day and time, or for nights to stay. You say yes or no.</p></li></ul></div></section>
<section class="band"><div class="wrap split"><div><p class="kicker">Posts</p><h2>Turn a common question into a post</h2><ul class="lines"><li><b>Telegram channels and groups</b>Posts go out by themselves at the time you pick, with or without a photo.</li><li><b>Facebook, Instagram, LinkedIn, TikTok, X and WhatsApp</b>Automatic posting is not available there yet. We email you the text at the right time, and you post it by hand.</li><li><b>Less to write</b>Get three ideas from your facts, or repeat a post every week.</li><li><b>Honest status</b>A post only says "Posted" after Telegram confirms it.</li></ul></div><div>${shot('pic', 'posts', T('The page with planned posts: a week with its days, and posts with their time and where they go'))}<p class="soft small example">An example shop, with example posts.</p></div></div></section>
<section class="band tint"><div class="wrap"><h2>Prices</h2><p class="lead">Try everything free for ${TRIAL_DAYS} days, with ${PLANS.trial.answers} AI answers. Then pick a plan, or stop. You can cancel at any time.</p>${planCards(app.sale.list(), () => html`<a class="btn" href="/signup">Start free</a>`, { years: app.sale.years() })}</div></section>
<section class="band last"><div class="wrap"><h2>Your next customer may ask tonight</h2><p>Give it your website or a price list, or answer a few questions.</p><a class="btn big" href="/signup">Start free</a></div></section>
<script src="/widget.js" data-shop="${app.demoKey}" data-inline="demo-chat" async></script>`,
  }));

  // ---- For each kind of shop
  const kinds = () => Object.entries(KINDS).map(([k, v]) => [`/for/${k}`, TRADES[v.trade], v.about, 'bag']);
  router.get('/for', (ctx) => open(ctx, { title: 'For your kind of shop', description: T('What the chat does for shops that sell handmade things, clothes, food or phones, and for salons, guesthouses and pharmacies.'), body: html`<div class="wrap prose"><h1>For your kind of shop</h1><p class="lead">What people ask is different in each shop. Pick the one that is closest to yours.</p>${menu(kinds())}<p>Yours is not here? The chat works for any shop that can write down its answers. <a href="/guides/start">See how to begin</a>.</p></div>` }));
  router.get('/for/:kind', (ctx) => {
    const k = ctx.params.kind;
    if (!Object.hasOwn(KINDS, k)) throw new HttpError(404, 'There is no page at this address.');
    return open(ctx, { title: KINDS[k].title, description: T(KINDS[k].about), body: kindPage(k, { start: ctx.account ? '/app' : '/signup', inside: !!ctx.account }) });
  });
  router.get('/pricing', (ctx) => open(ctx, {
    title: T('Prices'), description: T`Plans from $${Math.min(...(app.sale.list().length ? app.sale.list() : ['starter']).map((k) => PLANS[k].price))} a month, with a free trial.`,
    body: html`<div class="wrap band"><h1>Prices</h1><p class="lead">Start with ${TRIAL_DAYS} free days and ${PLANS.trial.answers} AI answers. No card needed. Tax may be added at checkout, depending on your country.</p>${config.supportEmail && html`<p>No card that works abroad? You can pay another way. Write to <a href="mailto:${config.supportEmail}">${config.supportEmail}</a>.</p>`}<h2 class="sr">Plans</h2>${planCards(app.sale.list(), () => html`<a class="btn go" href="${ctx.account ? '/app/billing' : '/signup'}">${ctx.account ? T('See my plan') : T('Start free')}</a>`, { years: app.sale.years() })}
<div class="split top-in"><div><h2>What counts as an answer</h2><p>Each question the AI works on counts as one, also when it then passes the question to you. Finding facts in a text, or writing a post for you, counts as one too. A question that fails because the AI is down does not count.</p></div><div><h2>If you run out</h2><p>The chat stays open and passes every question to you. Nothing extra is charged. The count starts again on the first day of each month. To keep the service fair, there is also a limit for one day: a fifth of the month's answers, or ${PLANS.trial.day} answers during the trial. It is for your whole account, also when you have several shops.</p></div><div><h2>Changing or stopping</h2><p>Change your plan or cancel at any time from your account. When you cancel, the plan runs until the end of the time you paid for.</p></div><div><h2>Who takes the payment</h2><p>Polar, a payment company, sells the plan to you and handles cards and tax. We never see your card number.</p></div></div></div>`,
  }));

  // ---- Help: every guide, a search through them, and one place to write to
  const reach = () => config.supportEmail && html`<div class="card" id="write"><h2>${icon('mail')} Still stuck? Write to us</h2><p>Say what you wanted to do, and what you saw instead. A picture of the screen helps.</p><p><a class="btn go" href="mailto:${config.supportEmail}?subject=${encodeURIComponent(T`Help with ${config.appName}`)}">Write an email</a></p><p class="soft small">${config.supportEmail}</p></div>`;
  router.get('/guides', (ctx) => {
    const q = String(ctx.query.get('q') || '').trim().slice(0, 100), hits = q ? searchGuides(app, q) : null;
    return open(ctx, { title: q ? T`Help with "${q}"` : T('Help'), index: !q, body: html`<div class="wrap prose"><h1>${q ? T`Help with "${q}"` : T('Help')}</h1>${!q && html`<p class="lead">Short guides, written for people who run a shop.</p>`}
<form class="find" role="search" method="get" action="/guides"><label class="sr" for="q">Search the guides</label><input id="q" name="q" type="search" maxlength="100" value="${q}" placeholder="Search, such as price, poster or cancel"><button class="go">${icon('search')}Search</button></form>
${hits?.length > 0 && html`<p class="soft small" role="status">${N(hits.length, '{1} place fits', '{1} places fit')}</p><h2>${T('Results')}</h2><ul class="items">${hits.map((h) => html`<li><a class="whole" href="/guides/${h.guide}${h.at && `#${h.at}`}"><span><b>${h.title}</b><br><span class="soft small">${h.name}</span><br><span>${h.start}${h.hit && html`<mark>${h.hit}</mark>`}${h.end}</span></span></a></li>`)}</ul>`}
${hits?.length === 0 && html`<div class="note"><p><b>No guide says anything about that.</b> Try another word, or look through the list.</p></div>${reach()}`}
${q && html`<h2>All guides</h2>`}${menu(Object.entries(GUIDES).map(([k, g]) => [`/guides/${k}`, g.title, g.about, 'facts']))}${hits?.length !== 0 && reach()}</div>` });
  });
  router.get('/help', () => redirect('/guides'));
  router.get('/guides/:name', (ctx) => {
    const g = Object.hasOwn(GUIDES, ctx.params.name) && GUIDES[ctx.params.name];
    if (!g) throw new HttpError(404, 'There is no guide at this address.');
    return open(ctx, { title: g.title, description: T(g.about), body: html`<div class="wrap prose"><p><a href="/guides">All of Help</a></p><h1>${T(g.title)}</h1>${withPlaces(g.body(app))}${ctx.account ? reach() : html`<p class="row"><a class="btn go" href="/signup">Start free</a></p>`}</div>` });
  });
  // ---- Turning the helpful emails off, from the link in each of them
  const offPage = (ctx, a, done) => send(ctx, sheet('Helpful emails', done
    ? html`<p>They are off. You still get the emails that your shop needs, such as a customer's question.</p><p><a class="btn" href="/">To the front page</a></p>`
    : html`<p>Turn off the helpful emails of the free trial? You still get the emails that your shop needs, such as a customer's question.</p><form method="post" action="/emails/off?a=${a.id}&k=${ctx.query.get('k')}">${ctx.account && csrf(ctx)}<button class="go">Turn them off</button></form>`));
  const whose = (ctx) => { slow(ctx, 'tips', 60); const a = app.tips.whose(ctx.query.get('a'), ctx.query.get('k')); if (!a) throw new HttpError(404, 'This link does not work. You can turn these emails off on your Account page.'); return a; };
  router.get('/emails/off', (ctx) => { const a = whose(ctx); return offPage(ctx, a, !!a.tips_off); });
  router.post('/emails/off', async (ctx) => { const a = whose(ctx); if (ctx.account) await ctx.form(); app.db.run('UPDATE accounts SET tips_off=1 WHERE id=?', a.id); app.tips.stop(a); return offPage(ctx, a, true); });
  router.get('/privacy', (ctx) => send(ctx, { title: T('Privacy'), index: false, body: privacy(app) }));
  router.get('/terms', (ctx) => send(ctx, { title: T('Terms'), index: false, body: terms(app) }));

  // A page that is only the chat, for shops without a website.
  // Once the owner has turned their page on, the same link opens that. The page's buttons lead to the chat alone where a phone runs no scripts.
  router.get('/c/:key', (ctx) => {
    const shop = app.db.get('SELECT * FROM shops WHERE key=?', ctx.params.key);
    return (shop && app.publicPage(ctx, shop)) || onlyChat(ctx, shop);
  });
  router.get('/c/:key/chat', (ctx) => onlyChat(ctx, app.db.get('SELECT * FROM shops WHERE key=?', ctx.params.key)));
  const onlyChat = (ctx, shop) => {
    if (!shop || !shop.chat_on) throw new HttpError(404, 'This chat is not open.');
    return page(soloPage(app, { title: shop.name, look: shop.look, body: html`<main id="solo-chat"><noscript><p>This chat needs JavaScript.</p></noscript></main><script src="/widget.js" data-shop="${shop.key}" data-inline="solo-chat" data-lang="${String(ctx.req.headers['accept-language'] || 'en').split(/[,;]/)[0].slice(0, 12)}" async></script>` }));
  };

  // ---- The language of the pages
  const local = (ctx, to) => { try { const u = new URL(to, ctx.base); if (u.origin === new URL(ctx.base).origin && !/^\/(?:language|wording)$/.test(u.pathname) && router.match('GET', u.pathname)) return u.pathname + u.search; } catch { /* no page of ours */ } return ctx.account ? '/app' : '/'; };
  router.post('/language', async (ctx) => {
    const f = await ctx.form(), l = f.get('lang'), to = local(ctx, String(f.get('back') || '').slice(0, 400));
    if (!isUi(l)) return redirect(to);
    if (ctx.account) app.db.run('UPDATE accounts SET lang=? WHERE id=?', l, ctx.account.id);
    return redirect(to, { 'set-cookie': langCookie(config, l) });
  });
  // Readers can send better words for a translation. They go to the app's owner, on Admin.
  const wordingPage = (ctx, at, v = {}, error = '', status) => send(ctx, sheet('A better wording', html`${note('bad', error)}<p>Thank you for helping. Your words go to the person who runs ${config.appName}, and nothing says who sent them.</p><form method="post" action="/wording"><input type="hidden" name="at" value="${at}"><div class="field"><label for="wrong">The words that are not right</label><textarea id="wrong" name="wrong" rows="2" required maxlength="500">${v.wrong || ''}</textarea></div><div class="field"><label for="better">Better words</label><textarea id="better" name="better" rows="2" required maxlength="500">${v.better || ''}</textarea></div><div class="row"><button class="go">Send</button><a class="btn plain" href="${local(ctx, at)}">Back</a></div></form>`), status);
  router.get('/wording', (ctx) => wordingPage(ctx, String(ctx.query.get('at') || '/').slice(0, 200)));
  router.post('/wording', async (ctx) => {
    slow(ctx, 'wording', 20);
    const f = await ctx.form(), say = (k, max) => String(f.get(k) || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max), at = say('at', 200), v = { wrong: say('wrong', 500), better: say('better', 500) };
    if (!v.wrong || !v.better) return wordingPage(ctx, at, v, T('Please fill in both fields.'), 422);
    // The page is kept without its numbers, so that it doesn't tell whose shop it was.
    app.db.run('INSERT INTO wordings(lang,page,wrong,better,at) VALUES(?,?,?,?,?)', lang(), at.replace(/\/\d+/g, '/…').replace(/[?#].*/, ''), v.wrong, v.better, app.now());
    app.db.run('DELETE FROM wordings WHERE id<=(SELECT max(id) FROM wordings)-2000');
    return send(ctx, sheet('Thank you', html`<p>Your words are on their way.</p><p><a class="btn" href="${local(ctx, at)}">Back</a></p>`));
  });

  // Accounts
  const sheet = (title, body) => ({ title, index: false, script: true, body: html`<div class="sheet"><h1>${T(title)}</h1><div class="card">${body}</div></div>` });
  const HOUR = 3600000;
  const slow = (ctx, what, max, ms = HOUR, extra = '') => { if (!limiter.ok(`${what}:${ctx.ip}:${extra}`, max, ms)) throw new HttpError(429, 'Too many tries. Please wait a while and try again.'); };
  const emailOf = (f) => String(f.get('email') || '').trim().toLowerCase();

  const signupForm = (ctx, { email = '', error = '', bad = '', invite = '', from = '' } = {}, status) => send(ctx, sheet('Start free', app.setup.canSignUp() || app.testers.find(invite) ? html`${note('bad', error)}${invite && !app.setup.canSignUp() && html`<p>You were invited to try ${config.appName} before it opens. This link works once.</p>`}${from && html`<div class="note" role="status"><p>You come with the link of another shop. It gets a free month when you have had a paid plan for ${WAIT_DAYS} days. For you, the price stays the same.</p></div>`}<form method="post" action="/signup">${invite && html`<input type="hidden" name="invite" value="${invite}">`}${from && html`<input type="hidden" name="from" value="${from}">`}<div class="field"><label for="email">Your email address</label><input id="email" name="email" type="email" autocomplete="email" required maxlength="200" value="${email}"${wrong(bad === 'email')}></div>
<div class="field"><label for="password">Choose a password <span class="hint">At least 10 characters</span></label><input id="password" name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="200"${wrong(bad === 'password')}></div>
<label class="check"><input type="checkbox" name="agree" value="yes" required${wrong(bad === 'agree')}><span>I agree to the <a href="/terms" target="_blank">terms</a> and have read the <a href="/privacy" target="_blank">privacy page</a>.</span></label>
<button class="go">Create my account</button></form><p class="small">Already have an account? <a href="/login">Sign in</a></p>` : html`<p>${invite ? T('This private link was already used, or it has ended. Ask for a new one.') : T('New accounts are not open right now. Please come back soon.')}</p>`), status);
  router.get('/signup', (ctx) => (ctx.account ? redirect('/app') : app.numbers.visit(ctx) || signupForm(ctx, { invite: String(ctx.query.get('invite') || '').slice(0, 100), from: fromOf(ctx.query.get('from')) })));
  router.post('/signup', async (ctx) => {
    slow(ctx, 'signup-try', 60);
    const f = await ctx.form(), email = emailOf(f), password = f.get('password') || '', token = String(f.get('invite') || '').slice(0, 100), open = app.setup.canSignUp(), invite = open ? null : app.testers.find(token);
    if (!open && !invite) throw new HttpError(403, token ? 'This private link was already used, or it has ended. Ask for a new one.' : 'New accounts are not open right now.');
    const error = !validEmail(email) ? T('Please check the email address.') : passwordProblem(password, email) || (f.get('agree') !== 'yes' ? T('Please tick the box to agree to the terms.') : '');
    if (error) return signupForm(ctx, { email, error, bad: !validEmail(email) ? 'email' : passwordProblem(password, email) ? 'password' : 'agree', invite: open ? '' : token, from: fromOf(f.get('from')) }, 422);
    // Many people can share one address on the internet, such as a whole mobile network. Only filled-in forms count here.
    slow(ctx, 'signup', 30);
    slow(ctx, 'signup-to', 4, HOUR, email);
    // Mail to one address is limited from everywhere together, so this form can't be used to flood a stranger.
    if (!limiter.ok(`signup-mail:${email}`, 10, 24 * HOUR)) throw new HttpError(429, 'Too many tries. Please wait a while and try again.');
    await auth.signUp(email, password, invite, String(f.get('from') || ''));
    return send(ctx, sheet('Check your email', html`<p>We sent a link to <b>${email}</b>. Open it to finish. It can take a few minutes, and it may be in your spam folder.</p><p class="small">Nothing there? <a href="/signup">Try again</a> and check the address.</p>`));
  });

  const confirmForm = (ctx, token, error, status) => send(ctx, sheet('Confirm your email', html`${note('bad', error)}<form method="post" action="/confirm"><input type="hidden" name="token" value="${token}"><div class="field"><label for="password">The password you chose</label><input id="password" name="password" type="password" autocomplete="current-password" required${wrong(error)}></div><button class="go">Confirm and sign in</button></form><p class="small">Forgot it? <a href="/signup">Sign up again</a> with the same address, and choose a new one.</p>`), status);
  // A link that is over says so before somebody types their password.
  router.get('/confirm', (ctx) => {
    const token = ctx.query.get('token') || '';
    if (!auth.canConfirm(token)) throw new HttpError(410, 'This link has expired or was already used. Sign in to get a new one.', '/login');
    return confirmForm(ctx, token);
  });
  router.post('/confirm', async (ctx) => {
    slow(ctx, 'confirm', 20);
    const f = await ctx.form(), token = f.get('token') || '';
    const session = await auth.confirm(token, f.get('password') || '');
    if (!session) return confirmForm(ctx, token, T('That is not the password you chose when you signed up.'), 422);
    return redirect('/app?ok=welcome', { 'set-cookie': auth.cookie(session) });
  });

  // Only our own owner and admin pages, so a link can't send anyone elsewhere.
  const nextOf = (v) => (/^\/(?:app|admin)(?:\/[\w/-]*)?$/.test(v || '') ? v : '');
  const loginForm = (ctx, { email = '', error = '', next = '' } = {}, status) => send(ctx, sheet('Sign in', html`${note('bad', error)}${ctx.query.get('ok') === 'closed' ? note('good', 'Your account and everything in it is deleted.') : ''}<form method="post" action="/login">${next && html`<input type="hidden" name="next" value="${next}">`}<div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" required value="${email}"${wrong(error && !email)}></div><div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required${wrong(error && email)}></div><button class="go">Sign in</button></form><p class="small"><a href="/forgot">Forgot your password?</a></p><p class="small">New here? <a href="/signup">Start free</a></p>`), status);
  router.get('/login', (ctx) => (ctx.account ? redirect(nextOf(ctx.query.get('next')) || '/app') : loginForm(ctx, { next: nextOf(ctx.query.get('next')) })));
  router.post('/login', async (ctx) => {
    const f = await ctx.form(), email = emailOf(f), next = nextOf(f.get('next'));
    slow(ctx, 'login', 30, HOUR / 4);
    if (!limiter.ok(`login-to:${email}`, 10, HOUR / 4)) throw new HttpError(429, 'Too many tries for this address. Please wait 15 minutes, or reset your password.');
    const r = await auth.signIn(email, f.get('password'));
    if (r.second) return codeForm(ctx, { token: r.second, next });
    if (r.unconfirmed) return loginForm(ctx, { email, next, error: T('Please confirm your email address first. We just sent you a new link.') }, 403);
    if (!r.ok) return loginForm(ctx, { email, next, error: T('That email address and password do not match.') }, 401);
    return redirect(next || '/app', { 'set-cookie': auth.cookie(r.token) });
  });
  const codeForm = (ctx, { token, next = '', error = '', good = '' }, status) => send(ctx, sheet('One more step', html`${note('bad', error)}${note('good', good)}<form method="post" action="/login/code"><input type="hidden" name="token" value="${token}">${next && html`<input type="hidden" name="next" value="${next}">`}<div class="field"><label for="code">Code from your authenticator app <span class="hint">Or one of your recovery codes</span></label><input id="code" name="code" required autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="20"${wrong(error)}></div><button class="go">Sign in</button></form><details><summary class="small">I lost my phone and my recovery codes</summary><p class="small">Open the settings of your server, add TWO_STEP_OFF with your email address as its value, and wait until the app has started again. Then remove that setting, wait until the app has started once more, sign in, and turn two-step sign-in on again.</p></details>`), status);
  router.post('/login/code', async (ctx) => {
    const f = await ctx.form(), token = f.get('token') || '', next = nextOf(f.get('next'));
    slow(ctx, 'login', 30, HOUR / 4);
    const session = await auth.secondStep(token, f.get('code'));
    return session ? redirect(next || '/app', { 'set-cookie': auth.cookie(session) }) : codeForm(ctx, { token, next, error: T('That code is not right, or it was used already. Wait for the next one.') }, 401);
  });
  router.get('/forgot', (ctx) => send(ctx, sheet('Reset your password', html`<form method="post" action="/forgot"><div class="field"><label for="email">Your email address</label><input id="email" name="email" type="email" autocomplete="username" required></div><button class="go">Email me a link</button></form>`)));
  router.post('/forgot', async (ctx) => {
    slow(ctx, 'forgot', 10);
    const f = await ctx.form(), email = emailOf(f);
    if (validEmail(email) && limiter.ok(`forgot-to:${email}`, 3, HOUR)) auth.forgot(email);
    return send(ctx, sheet('Check your email', html`<p>If there is an account for that address, a link is on its way. It works for one hour.</p>`));
  });
  const resetForm = (ctx, token, error, status) => send(ctx, sheet('Choose a new password', html`${note('bad', error)}<form method="post" action="/reset"><input type="hidden" name="token" value="${token}"><div class="field"><label for="password">New password <span class="hint">At least 10 characters</span></label><input id="password" name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="200"${wrong(error)}></div><button class="go">Save and sign in</button></form>`), status);
  router.get('/reset', (ctx) => {
    const token = ctx.query.get('token') || '';
    if (!auth.canReset(token)) throw new HttpError(410, 'This link has expired or was already used. Ask for a new one.', '/forgot');
    return resetForm(ctx, token);
  });
  router.post('/reset', async (ctx) => {
    slow(ctx, 'reset', 20);
    const f = await ctx.form(), token = f.get('token') || '', password = f.get('password') || '';
    const error = passwordProblem(password);
    if (error) return resetForm(ctx, token, error, 422);
    const r = await auth.reset(token, password);
    return r.second ? codeForm(ctx, { token: r.second, good: T('Your password is changed.') }) : redirect('/app?ok=password', { 'set-cookie': auth.cookie(r.token) });
  });
  router.post('/logout', async (ctx) => {
    ctx.need();
    await ctx.form();
    auth.end(ctx.sessionToken);
    app.push.signedOut(ctx);
    return redirect('/login', { 'set-cookie': auth.cookie('', 0) });
  });
}
