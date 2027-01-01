import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { PLANS, TRIAL_DAYS, priceOf } from '../plans.js';
import { csrf, note, sitePage, soloPage } from './layout.js';
import { icon, menu, wrong } from './parts.js';
import { passwordProblem, validEmail } from '../auth.js';
import { GUIDES, searchGuides, withPlaces } from './guides.js';
import { KINDS, kindPage } from './kinds.js';
import { TRADES } from '../ready.js';
import { WAIT_DAYS } from '../invites.js';
import { MADE_UP } from '../rehearsal.js';
import { privacy, terms } from './legal.js';
import { checks, howPage, safetyPage } from './trust.js';
import { reportLang, reportLink, writeCard, writeRoutes } from './write.js';
import { isDemo } from '../answer.js';
import { currencyOf } from '../products.js';
import { N, T, isUi, lang, pageLang } from '../i18n.js';

const n = (x) => x.toLocaleString('en-US');
// For whom each plan is. The words come from what the plan allows, so they can't say something else.
const forWhom = (k) => (PLANS[k].shops === 1 ? T('For one shop') : k === 'growth' ? T`For one busy shop, or up to ${PLANS[k].shops}` : T`For up to ${PLANS[k].shops} shops`);
const ROWS = [[() => T('AI answers a month'), (p) => n(p.answers)], [() => T('That is about, each day'), (p) => n(Math.round(p.answers / 30))], [() => T('Shops'), (p) => n(p.shops)], [() => T('Most facts for each shop'), (p) => n(p.facts)], [() => T('Letters in all facts of a shop'), (p) => n(p.factChars)], [() => T('Posts a month'), (p) => n(p.posts)], [() => T('Post channels for each shop'), (p) => n(p.channels)], [() => T('Hide our name in the chat box'), (p) => (p.hideBadge ? T('Yes') : T('No'))]];
// The price of a plan: in birr when it has a price in birr that can be paid now, and in dollars otherwise. `birr` holds those prices.
const priceTag = (k, birr = {}) => (birr[k] ? html`<p class="price">${birr[k]} <small>${T('for a month')}</small></p>` : html`<p class="price">$${PLANS[k].price} <small>a month</small></p>`);
const planTable = (which, birr = {}) => html`<h2 class="after">The plans side by side</h2><table class="compare n${which.length}" role="table" aria-label="The plans side by side"><thead role="rowgroup"><tr role="row"><td role="cell"></td>${which.map((k) => html`<th scope="col" role="columnheader">${T(PLANS[k].name)}<br>${birr[k] ? html`<span>${T`${birr[k]} for a month`}</span>` : html`<span>$${PLANS[k].price} a month</span>`}</th>`)}</tr></thead><tbody role="rowgroup">${ROWS.map(([label, of]) => html`<tr role="row"><th scope="row" role="rowheader">${label()}</th>${which.map((k) => html`<td role="cell">${of(PLANS[k])}</td>`)}</tr>`)}</tbody></table><p class="soft">The same in every plan: checked answers, orders in the chat, a page for your shop, a Telegram bot, and notifications on your phone.</p>`;
const planCards = (which, button, { now = '', years = [], birr = {}, card = true } = {}) => (!which.length ? html`<p>No plan can be bought right now. Please come back soon.</p>` : html`<div class="plans${which.length < 3 ? ' few' : ''}">${which.map((k) => {
  const p = PLANS[k], line = (text) => html`<li>${icon('check')}${text}</li>`;
  return html`<section class="plan${now === k ? ' on' : ''}"><h3>${T(p.name)}</h3><p class="who">${forWhom(k)}</p>${priceTag(k, birr)}${card && birr[k] && html`<p class="soft small">${T`Or $${p.price} a month, by card`}</p>`}${card && Object.keys(birr).length > 0 && !birr[k] && html`<p class="soft small">${T('Only by card')}</p>`}${(card || !birr[k]) && years.includes(k) && html`<p class="soft small">${T`Or $${priceOf(k, 'year')} for a year, so 2 months are free`}</p>`}<ul>
${line(T`${n(p.answers)} AI answers a month`)}${line(N(p.shops, '{1} shop, with a website chat and a Telegram bot', '{1} shops, each with a website chat and a Telegram bot'))}${which.length < 2 && html`${line(T`Up to ${n(p.facts)} facts for each shop`)}${line(T`${n(p.posts)} posts a month`)}${line(T`${p.channels} post channels for each shop`)}`}${p.hideBadge && line(T('Hide our name in the chat box'))}</ul>${button(k)}</section>`;
})}</div>${which.length > 1 && planTable(which, birr)}`);
export { planCards };

// Real pictures of the app, made by the browser tests with a made-up shop, then cut by scripts/shots.py.
const SIZES = { phone: [390, 760], pic: [820, 900] };
const shot = (kind, name, alt, now = false) => html`<figure class="${kind}"><img src="/shot-${name}.webp" alt="${alt}" width="${SIZES[kind][0]}" height="${SIZES[kind][1]}"${now ? '' : raw(' loading="lazy"')}${now && raw(' fetchpriority="low"')} decoding="async"></figure>`;

export const langCookie = (config, l) => `lang=${l}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${config.baseUrl.startsWith('https') ? '; Secure' : ''}`;
export function siteRoutes(app, router) {
  const { config, auth, limiter } = app;
  const send = (ctx, o, status) => { const r = page(sitePage(app, ctx, status >= 400 && status !== 403 ? { ...o, title: T`Error: ${T(o.title)}` } : o), status); r.body = app.invites.keep(ctx, r.body); return r; };
  const open = (ctx, o) => { app.numbers.visit(ctx); return send(ctx, o); };
  const fromOf = (v) => { const c = String(v || '').slice(0, 40); return app.invites.whose(c) ? c : ''; };

  router.get('/', (ctx) => { const birr = app.paying.birr(pageLang()), plans = app.paying.shown(birr); return open(ctx, {
    description: T('A chat box for your website that answers customers from your own facts, on your website and in Telegram, passes on what it does not know, and helps you plan your posts.'),
    body: html`<div class="hero"><div class="wrap"><div class="copy"><h1>Your shop answers customers, <em>even while you sleep</em></h1>
<p class="lead">Write down what customers keep asking. The chat answers from your facts, in English, Amharic, Afaan Oromo and five more languages. What it doesn't know comes to you.</p>
<div class="row"><a class="btn go big" href="/signup">Start free</a></div><p class="fine">${TRIAL_DAYS} days free. No card needed.</p></div>
<div class="stage"><div class="shop"><span class="tile">${icon('bag')}</span><div><b>Try it: ask this shop something</b><span>Weyra Home is a made-up shop. The chat is the real one.</span></div></div><div class="chat" id="demo-chat"><noscript><p>The live demo needs JavaScript.</p></noscript></div></div></div></div>
<section class="band tint"><div class="wrap"><h2>What you and your customers see</h2></div><ul class="looks wrap" role="list" tabindex="0" aria-label="Pictures of the app">
<li>${shot('phone', 'chat', T('A chat on a phone: a customer asks what delivery costs, and the chat answers with the price'), true)}<b>It answers from your facts</b><p>The price and the time come from what you wrote.</p></li>
<li>${shot('phone', 'order', T('The same chat with a list of products: two pots and coffee are picked, with the total below'), true)}<b>Customers order in the chat</b><p>You confirm each request. No payment is taken here.</p></li>
<li>${shot('phone', 'page', T('The page of a shop on a phone, with its name, its opening hours and its products'))}<b>A page of your own</b><p>For a shop without a website: your products, your hours and your chat on one link.</p></li>
<li>${shot('phone', 'questions', T('The page with questions for the owner on a phone: a customer asked something, with a box to reply'))}<b>What it doesn't know comes to you</b><p>You reply once, and your reply can become a fact.</p></li></ul><p class="soft small example wrap">Real screens of the app, with a made-up shop and example answers.</p></section>
<section class="band"><div class="wrap"><h2>Ready in one sitting</h2><ol class="steps">
<li><b>Tell it what you know</b>It reads your website or your price list, and you check what it found.</li>
<li><b>Share your chat</b>On your website, in your own Telegram bot, with a link, or on a poster.</li>
<li><b>Reply once</b>When it doesn't know, you answer. The chat can learn it from you.</li></ol></div></section>
<section class="band tint"><div class="wrap"><p class="kicker">Careful answers</p><h2>It would rather ask you than guess</h2>${checks()}<p><a class="btn" href="/how">${icon('check')}How answers are checked</a></p></div></section>
<section class="band"><div class="wrap split"><div><h2>Also in every plan</h2><ul class="lines"><li><b>Your own Telegram bot</b>It gives the same checked answers, and brings questions and orders to you.</li><li><b>Posts, planned ahead</b>They go to Telegram by themselves. For Facebook, Instagram and others, we email you the text at the right time, and you post it by hand.</li><li><b>Salons and guesthouses too</b>Customers ask for a day and time, or for nights to stay. You say yes or no.</li><li><b>It reads Ethiopian time</b>And the Ethiopian calendar, beside the usual ones.</li></ul></div><div class="big-only">${shot('pic', 'posts', T('The page with planned posts: a week with its days, and posts with their time and where they go'))}<p class="soft small example">An example shop, with example posts.</p></div></div></section>
<section class="band tint"><div class="wrap"><h2>For your kind of shop</h2><ul class="trades">${Object.entries(KINDS).map(([k, v]) => html`<li><a href="/for/${k}">${T(TRADES[v.trade])}</a></li>`)}</ul></div></section>
<section class="band"><div class="wrap"><h2>Prices</h2><p class="lead">${plans.length ? T`Try it free for ${TRIAL_DAYS} days, with ${PLANS.trial.answers} AI answers. Then pick a plan, or stop.` : T`Try it free for ${TRIAL_DAYS} days, with ${PLANS.trial.answers} AI answers.`}</p>${plans.length ? html`<ul class="tiers">${plans.map((k) => html`<li><div><h3>${T(PLANS[k].name)}</h3><span>${forWhom(k)}</span><span>${T`${n(PLANS[k].answers)} AI answers a month`}</span></div>${priceTag(k, birr)}</li>`)}</ul><p><a class="btn" href="/pricing">${plans.length > 1 ? T('Compare the plans') : T('See the plan')}</a></p>` : html`<p>No plan can be bought right now. Please come back soon.</p>`}</div></section>
<section class="band last"><div class="wrap"><h2>Your next customer may ask tonight</h2><p>Give it your website or a price list, or answer a few questions.</p><a class="btn big" href="/signup">Start free</a></div></section>
<script src="/widget.js" data-shop="${app.demoKey}" data-inline="demo-chat" async></script>`,
  }); });

  // ---- How answers are checked, and safety
  router.get('/how', (ctx) => open(ctx, { title: T('How answers are checked'), description: T('What happens between a question and its answer, and what can still go wrong.'), body: howPage({ start: ctx.account ? '/app' : '/signup', twice: config.ai.doubleCheck, third: config.ai.thirdLook }) }));
  router.get('/safety', (ctx) => open(ctx, { title: config.supportEmail ? T('Safety and contact') : T('Safety'), description: T('What the app does to keep your shop and your customers safe.'), body: safetyPage({ config, cards: app.paying.card(), card: config.supportEmail && writeCard(app, ctx) }) }));

  // ---- For each kind of shop
  // The sums in the examples: in the money of the reader's own shop, and otherwise in birr, as the made-up shop on the front page has them. Only where the app is
  // run from another country, and nobody pays it in birr, they stay in dollars.
  const moneyFor = (ctx) => { const s = ctx.account && app.db.get('SELECT currency, timezone FROM shops WHERE account_id=? ORDER BY id LIMIT 1', ctx.account.id); return s ? currencyOf(s) : app.transfers.open || !config.legalCountry || /ethiopia|ኢትዮጵያ/i.test(config.legalCountry) ? 'ETB' : 'USD'; };
  const kinds = () => Object.entries(KINDS).map(([k, v]) => [`/for/${k}`, TRADES[v.trade], v.about, 'bag']);
  router.get('/for', (ctx) => open(ctx, { title: 'For your kind of shop', description: T('What the chat does for shops that sell handmade things, clothes, food or phones, and for salons, guesthouses and pharmacies.'), body: html`<div class="wrap prose"><h1>For your kind of shop</h1><p class="lead">What people ask is different in each shop. Pick the one that is closest to yours.</p>${menu(kinds())}<p>Yours is not here? The chat works for any shop that can write down its answers. <a href="/guides/start">See how to begin</a>.</p></div>` }));
  router.get('/for/:kind', (ctx) => {
    const k = ctx.params.kind;
    if (!Object.hasOwn(KINDS, k)) throw new HttpError(404, 'There is no page at this address.');
    return open(ctx, { title: KINDS[k].title, description: T(KINDS[k].about), body: kindPage(k, { start: ctx.account ? '/app' : '/signup', inside: !!ctx.account, currency: moneyFor(ctx) }) });
  });
  // The price in birr comes first wherever it can be paid. What stands about a way to pay stands there only while that way is on.
  router.get('/pricing', (ctx) => {
    const P = app.paying, birr = P.birr(pageLang()), plans = P.shown(birr), card = P.card(), some = Object.keys(birr).length > 0, ask = P.ask(), change = T('You can change to a larger one at any time, and what is left of the first one is taken off the price.');
    return open(ctx, {
      title: T('Prices'), description: some ? T('What each plan costs in birr, and how to pay by telebirr or bank.') : plans.length && card ? T`Plans from $${Math.min(...plans.map((k) => PLANS[k].price))} a month, with a free trial.` : T('What each plan costs, and what is in it.'),
      body: html`<div class="wrap band"><h1>Prices</h1><p class="lead">Start with ${TRIAL_DAYS} free days and ${PLANS.trial.answers} AI answers. No card needed.</p>${plans.length > 0 && (some ? html`<div class="note"><p><b>${T('You pay in birr, by telebirr or bank transfer.')}</b> ${card ? T('You find it in the app, under Plan. You can also pay by card there, and then tax may be added, depending on your country.') : T('You find it in the app, under Plan. Paying by card, or from abroad, is not possible yet.')}</p></div>` : html`${card && html`<p>${T('You pay by card. Tax may be added then, depending on your country.')}</p>`}${ask ? html`<div class="note">${ask}</div>` : !card && html`<div class="note"><p>${T('Nobody can pay for a plan here yet. You can use the free trial.')}</p></div>`}`)}<h2 class="sr">Plans</h2>${planCards(plans, (k) => html`<a class="btn${k === plans[0] ? ' go' : ''}" href="${ctx.account ? '/app/billing' : '/signup'}">${ctx.account ? T('See my plan') : T('Start free')}</a>`, { years: app.sale.years(), card, birr })}
<div class="split top-in"><div><h2>What counts as an answer</h2><p>Each question the AI works on counts as one, also when it then passes the question to you. Finding facts in a text, or writing a post for you, counts as one too. A question that fails because the AI is down does not count.</p></div><div><h2>If you run out</h2><p>The chat stays open and passes every question to you. Nothing extra is charged. The count starts again on the first day of each month. To keep the service fair, there is also a limit for one day: a fifth of the month's answers, or ${PLANS.trial.day} answers during the trial. It is for your whole account, also when you have several shops.</p></div>${plans.length > 0 && html`${P.box()}${(card || (some && plans.length > 1)) && html`<div><h2>${T('Changing your plan')}</h2><p>${card ? T('You can change your plan at any time, on the page Plan of your account.') : change}</p></div>`}`}</div></div>`,
    });
  });

  // ---- Help: every guide, a search through them, and one place to write to
  const reach = (ctx) => config.supportEmail && writeCard(app, ctx, { title: html`<h2>${icon('mail')} Still stuck? Write to us</h2>` });
  router.get('/guides', (ctx) => {
    const q = String(ctx.query.get('q') || '').trim().slice(0, 100), hits = q ? searchGuides(app, q) : null;
    return open(ctx, { title: q ? T`Help with "${q}"` : T('Help'), index: !q, body: html`<div class="wrap prose"><h1>${q ? T`Help with "${q}"` : T('Help')}</h1>${!q && html`<p class="lead">Short guides, written for people who run a shop.</p>`}
<form class="find" role="search" method="get" action="/guides"><label class="sr" for="q">Search the guides</label><input id="q" name="q" type="search" maxlength="100" value="${q}" placeholder="Search, such as price, poster or cancel"><button>${icon('search')}<span>Search</span></button></form>
${hits?.length > 0 && html`<p class="soft small" role="status">${N(hits.length, '{1} place fits', '{1} places fit')}</p><h2>${T('Results')}</h2><ul class="items">${hits.map((h) => html`<li><a class="whole" href="/guides/${h.guide}${h.at && `#${h.at}`}"><span><b>${h.title}</b><br><span class="soft small">${h.name}</span><br><span>${h.start}${h.hit && html`<mark>${h.hit}</mark>`}${h.end}</span></span></a></li>`)}</ul>`}
${hits?.length === 0 && html`<div class="note"><p><b>No guide says anything about that.</b> Try another word, or look through the list.</p></div>${reach(ctx)}`}
${q && html`<h2>All guides</h2>`}${menu(Object.entries(GUIDES).map(([k, g]) => [`/guides/${k}`, g.title, g.about, 'facts']))}${hits?.length !== 0 && reach(ctx)}</div>` });
  });
  router.get('/help', () => redirect('/guides'));
  router.get('/guides/:name', (ctx) => {
    const g = Object.hasOwn(GUIDES, ctx.params.name) && GUIDES[ctx.params.name];
    if (!g) throw new HttpError(404, 'There is no guide at this address.');
    return open(ctx, { title: g.title, description: T(g.about), body: html`<div class="wrap prose"><p><a href="/guides">All of Help</a></p><h1>${T(g.title)}</h1>${withPlaces(g.body(app))}${ctx.account ? reach(ctx) : html`<p class="row"><a class="btn go" href="/signup">Start free</a></p>`}</div>` });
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

  // Many phones can share one address in a mobile network, so there is plenty of room.
  // A page that is only the chat, for shops without a website.
  // Once the owner has turned their page on, the same link opens that. The page's buttons lead to the chat alone where a phone runs no scripts.
  router.get('/c/:key', (ctx) => {
    const shop = app.db.get('SELECT * FROM shops WHERE key=?', ctx.params.key);
    return (shop && app.publicPage(ctx, shop, () => { if (!app.limiter.ok(`page:${ctx.ip}`, 240, 60000) || (Number(ctx.query.get('n')) > 100 && !app.limiter.ok(`pagelong:${ctx.ip}`, 30, 60000))) throw new HttpError(429, 'Please wait a minute, then try again.'); })) || onlyChat(ctx, shop);
  });
  router.get('/c/:key/chat', (ctx) => onlyChat(ctx, app.db.get('SELECT * FROM shops WHERE key=?', ctx.params.key)));
  const onlyChat = (ctx, shop) => {
    if (!shop || !shop.chat_on) throw new HttpError(404, 'This chat is not open.');
    const wanted = String(ctx.req.headers['accept-language'] || 'en').split(/[,;]/)[0].slice(0, 12);
    return page(soloPage(app, { title: shop.name, look: shop.look, body: html`<main id="solo-chat"><p class="wait" dir="auto">${shop.name}</p><noscript><p>This chat needs JavaScript.</p></noscript></main><script src="/widget.js" data-shop="${shop.key}" data-inline="solo-chat" data-lang="${wanted}" data-config="${JSON.stringify(app.chatConfig(shop, wanted))}" async></script>${!isDemo(app.db, shop) && html`<p class="report">${reportLink(shop, reportLang(ctx))}</p>`}` }));
  };

  writeRoutes(app, router, { send });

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
    app.db.run('INSERT INTO wordings(lang,page,wrong,better,at) VALUES(?,?,?,?,?)', lang(), at.replace(/\/(ready|r)\/[\w-]+/, '/$1/…').replace(/\/\d+/g, '/…').replace(/[?#].*/, ''), v.wrong, v.better, app.now());
    app.db.run('DELETE FROM wordings WHERE id<=(SELECT max(id) FROM wordings)-2000');
    return send(ctx, sheet('Thank you', html`<p>Your words are on their way.</p><p><a class="btn" href="${local(ctx, at)}">Back</a></p>`));
  });

  // Accounts
  const sheet = (title, body) => ({ title, index: false, script: true, body: html`<div class="sheet"><h1>${T(title)}</h1><div class="card">${body}</div></div>` });
  const HOUR = 3600000;
  const slow = (ctx, what, max, ms = HOUR, extra = '') => { if (!limiter.ok(`${what}:${ctx.ip}:${extra}`, max, ms)) throw new HttpError(429, 'Too many tries. Please wait a while and try again.'); };
  const emailOf = (f) => String(f.get('email') || '').trim().toLowerCase();

  const signupForm = (ctx, v, status, head) => { const r = signupPage(ctx, v, status); if (head) Object.assign(r.headers, head); return r; };
  const inviteOf = (token) => app.rehearsal.find(token) || (app.setup.canSignUp() ? null : app.testers.find(token));
  const signupPage = (ctx, { email = '', error = '', bad = '', invite = '', from = '', ready = '' } = {}, status) => send(ctx, sheet(ready ? 'Make this shop yours' : 'Start free', app.setup.canSignUp() || inviteOf(invite) ? html`${note('bad', error)}${app.rehearsal.find(invite) ? html`<div class="note"><p><b>${T('This is the rehearsal.')}</b> ${T('The address below is made up and stays as it is. Emails to it come to you, the owner of the app.')}</p></div>` : invite && !app.setup.canSignUp() && html`<p>You were invited to try ${config.appName} before it opens. This link works once.</p>`}${from && html`<div class="note" role="status"><p>You come with the link of another shop. It gets a free month when you have had a paid plan for ${WAIT_DAYS} days. For you, the price stays the same.</p></div>`}${!invite && !ready && html`<p>${T`${TRIAL_DAYS} days free, with ${PLANS.trial.answers} AI answers. No card needed. After that, nothing is charged by itself: you pick a plan, or you stop.`}</p>`}<form method="post" action="/signup">${invite && html`<input type="hidden" name="invite" value="${invite}">`}${from && html`<input type="hidden" name="from" value="${from}">`}${ready && html`<input type="hidden" name="ready" value="${ready}">`}<div class="field"><label for="email">Your email address</label><input id="email" name="email" type="email" autocomplete="email" required maxlength="200" value="${app.rehearsal.find(invite)?.email || email}"${app.rehearsal.find(invite) ? raw(' readonly') : ''}${wrong(bad === 'email')}></div>
<div class="field"><label for="password">Choose a password <span class="hint">At least 10 characters</span></label><input id="password" name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="200"${wrong(bad === 'password')}></div>
<label class="check"><input type="checkbox" name="agree" value="yes" required${wrong(bad === 'agree')}><span>I agree to the <a href="/terms" target="_blank">terms</a> and have read the <a href="/privacy" target="_blank">privacy page</a>.</span></label>
<button class="go">Create my account</button></form><p class="small">Already have an account? <a href="/login">Sign in</a></p>` : html`<p>${invite ? T('This private link was already used, or it has ended. Ask for a new one.') : T('New accounts are not open right now. Please come back soon.')}</p><p class="row">${config.supportEmail && html`<a class="btn" href="/write">${T('Write to us')}</a>`}<a class="btn plain" href="/how">${T('How answers are checked')}</a></p>`), status);
  // Somebody comes from the page of a shop that was prepared for them. The shop is theirs when they have confirmed their address.
  const readyOf = (v) => (app.setup.canSignUp() && app.prepared.find(String(v || ''))?.shop ? String(v) : '');
  router.get('/signup', (ctx) => (ctx.account ? redirect('/app') : (!inviteOf(String(ctx.query.get('invite') || '')) && app.numbers.visit(ctx)) || signupForm(ctx, { invite: String(ctx.query.get('invite') || '').slice(0, 100), from: fromOf(ctx.query.get('from')), ready: readyOf(ctx.query.get('ready')) }, undefined, ctx.query.get('ready') && isUi(ctx.query.get('lang')) ? { 'set-cookie': langCookie(config, ctx.query.get('lang')) } : null)));
  router.post('/signup', async (ctx) => {
    slow(ctx, 'signup-try', 60);
    const f = await ctx.form(), email = emailOf(f), password = f.get('password') || '', token = String(f.get('invite') || '').slice(0, 100), open = app.setup.canSignUp(), invite = inviteOf(token);
    if (!open && !invite) throw new HttpError(403, token ? 'This private link was already used, or it has ended. Ask for a new one.' : 'New accounts are not open right now.');
    const ready = readyOf(f.get('ready')), mine = ready ? app.prepared.find(ready).p : null;
    if (f.get('ready') && !ready) throw new HttpError(410, 'This link is over. Ask the person who sent it to you.');
    const error = invite?.rehearsal && email !== invite.email ? T('Please leave the address as it is. It belongs to the rehearsal.') : email.endsWith(MADE_UP) && !invite?.rehearsal ? T('Please check the email address.') : mine && validEmail(email) && !app.prepared.may(mine, email) ? T('This shop was prepared for another email address. Use the address that you gave us.') : !validEmail(email) ? T('Please check the email address.') : passwordProblem(password, email) || (f.get('agree') !== 'yes' ? T('Please tick the box to agree to the terms.') : '');
    if (error) return signupForm(ctx, { email, error, bad: !validEmail(email) ? 'email' : passwordProblem(password, email) ? 'password' : 'agree', invite: open && !invite ? '' : token, from: fromOf(f.get('from')), ready }, 422);
    // Many people can share one address on the internet, such as a whole mobile network. Only filled-in forms count here.
    slow(ctx, 'signup', 30);
    slow(ctx, 'signup-to', 4, HOUR, email);
    // Mail to one address is limited from everywhere together, so this form can't be used to flood a stranger.
    if (!limiter.ok(`signup-mail:${email}`, 10, 24 * HOUR)) throw new HttpError(429, 'Too many tries. Please wait a while and try again.');
    const mark = await auth.signUp(email, password, invite, String(f.get('from') || ''), mine);
    const r = send(ctx, sheet('Check your email', html`<p>We sent a link to <b>${email}</b>. Open it to finish. It can take a few minutes, and it may be in your spam folder.</p><p class="small">Nothing there? <a href="/signup${ready && `?ready=${ready}`}">Try again</a> and check the address.</p>${ready && html`<p class="small">${T('The shop is yours as soon as you confirm. If you had an account already, sign in and open the private link again.')}</p>`}`));
    // The sign-in cookie, which signs nobody in yet. It spares typing the password again when the link is opened in this browser.
    if (!ctx.account) Object.assign(r.headers, { 'set-cookie': auth.cookie(mark, 4 * 86400) });
    return r;
  });

  const confirmForm = (ctx, token, error, status) => send(ctx, sheet('Confirm your email', !error && auth.isMine(token, ctx.sessionToken) ? html`<p>Your email address works. One press, and your account is ready.</p><form method="post" action="/confirm"><input type="hidden" name="token" value="${token}"><button class="go">Confirm and sign in</button></form><p class="small">Did somebody else use your address here? Then don't press it. <a href="/signup">Sign up again</a> with the same address, and choose a new password.</p>` : html`${note('bad', error)}<form method="post" action="/confirm"><input type="hidden" name="token" value="${token}"><div class="field"><label for="password">The password you chose</label><input id="password" name="password" type="password" autocomplete="current-password" required${wrong(error)}></div><button class="go">Confirm and sign in</button></form><p class="small">Forgot it? <a href="/signup">Sign up again</a> with the same address, and choose a new one.</p>`), status);
  // A link that is over says so before somebody types their password.
  router.get('/confirm', (ctx) => {
    const token = ctx.query.get('token') || '';
    if (!auth.canConfirm(token)) throw new HttpError(410, 'This link has expired or was already used. Sign in to get a new one.', '/login');
    return confirmForm(ctx, token);
  });
  router.post('/confirm', async (ctx) => {
    slow(ctx, 'confirm', 20);
    const f = await ctx.form(), token = f.get('token') || '';
    const session = await auth.confirm(token, f.get('password') || '', ctx.sessionToken);
    if (!session) return confirmForm(ctx, token, T('That is not the password you chose when you signed up.'), 422);
    const id = auth.read(session)?.id, late = app.prepared.late.delete(id), given = app.prepared.given.delete(id);
    return redirect(`/app?ok=${late ? 'readygone' : given ? 'mine' : 'welcome'}`, { 'set-cookie': auth.cookie(session) });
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
  // The link that makes another address the one of an account. Somebody who is signed in to it presses one button, and anybody else needs the password.
  const moveForm = (ctx, token, a, error = '', status) => { const own = ctx.account?.id === a.id; return send(ctx, sheet('Your new email address', html`${note('bad', error)}<p>${T`From now on, you sign in with ${a.to_email}, and all emails go there. ${a.email} is then no longer used.`}</p><form method="post" action="/email">${ctx.account && csrf(ctx)}<input type="hidden" name="token" value="${token}">${!own && html`<div class="field"><label for="password">Your password for this account</label><input id="password" name="password" type="password" autocomplete="current-password" required${wrong(error)}></div>`}<button class="go">Use this address</button></form>`), status); };
  const movingOf = (token) => { const a = auth.moving(token); if (!a) throw new HttpError(410, 'This link has expired or was already used. Ask for a new one on your Account page.', '/login'); return a; };
  router.get('/email', (ctx) => { slow(ctx, 'move', 60); const token = ctx.query.get('token') || ''; return moveForm(ctx, token, movingOf(token)); });
  router.post('/email', async (ctx) => {
    slow(ctx, 'move', 60); const f = await ctx.form(), token = f.get('token') || '', a = movingOf(token), own = ctx.account?.id === a.id;
    if (!own && !limiter.ok(`pw:${a.id}`, 10, HOUR / 4)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
    const r = await auth.finishMove(token, { signedIn: ctx.account, password: f.get('password') || '', phone: own ? app.push.mine(ctx, a.id)?.id : 0 });
    if (r.error === 'password') return moveForm(ctx, token, a, own ? '' : f.get('password') ? T('That password is not right.') : '', 422);
    if (r.error) throw new HttpError(409, 'This address can no longer be used for your account. Pick another one on your Account page.');
    return r.second ? codeForm(ctx, { token: r.second, good: T('Your email address is changed.') }) : redirect('/app/account?ok=newmail', { 'set-cookie': auth.cookie(r.token) });
  });
  router.post('/logout', async (ctx) => {
    ctx.need();
    await ctx.form();
    auth.end(ctx.sessionToken);
    app.push.signedOut(ctx);
    return redirect('/login', { 'set-cookie': auth.cookie('', 0) });
  });
}
