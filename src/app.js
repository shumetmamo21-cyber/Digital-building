// Puts the parts together. Tests make an app with a made-up clock, AI and outside services.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { HttpError, Router, cookies, page, readBody, redirect, serve } from './http.js';
import { html } from './html.js';
import { T, isUi, pickUi, setLang } from './i18n.js';
import { Limiter } from './limits.js';
import { createAi } from './ai/index.js';
import { auth } from './auth.js';
import { mailer } from './email.js';
import { telegram } from './telegram.js';
import { planner } from './posts.js';
import { billing } from './billing.js';
import { jobs } from './jobs.js';
import { pages } from './shop-page.js';
import { widgetRoutes } from './widget-api.js';
import { langCookie, siteRoutes } from './pages/site.js';
import { ownerRoutes } from './pages/owner.js';
import { adminRoutes } from './pages/admin.js';
import { adminDoor } from './pages/admin-tools.js';
import { sitePage } from './pages/layout.js';
import { GUIDES } from './pages/guides.js';
import { KINDS } from './pages/kinds.js';
import { seedDemo } from './demo.js';
import { setup } from './setup.js';
import { push } from './push.js';
import { undo } from './undo.js';
import { afterRestore, forgetKey, isHeld } from './restore.js';
import { bots } from './bot.js';
import { getPaid } from './getpaid.js';
import { bookings } from './bookings.js';
import { holidays } from './pages/holiday.js';
import { orders } from './orders.js';
import { waits } from './waits.js';
import { customers } from './customers.js';
import { alerts } from './alerts.js';
import { support } from './support.js';
import { today } from './today.js';
import { places } from './answer.js';
import { given } from './given.js';
import { payers } from './payers.js';
import { rhythm } from './ai/cache.js';
import { runs } from './runs.js';
import { fresh } from './fresh.js';
import { sale } from './sale.js';
import { testers } from './testers.js';
import { rehearsal } from './rehearsal.js';
import { check } from './check.js';
import { letters } from './letters.js';
import { tips } from './tips.js';
import { hands } from './hand.js';
import { transfers } from './transfer.js';
import { worth } from './worth.js';
import { paying } from './paying.js';
import { prepared } from './prepared.js';
import { photoLists } from './photo-list.js';
import { firstShops } from './first-shops.js';
import { readyRoutes } from './pages/ready.js';
import { leafletRoutes } from './pages/leaflet.js';
import { waitRoutes } from './pages/wait.js';
import { numbers } from './numbers.js';
import { invites } from './invites.js';
import { twoStep } from './totp.js';
import { outside } from './outside.js';
import { ownSecret } from './config.js';
import { masked, safeEqual, sha256, unmasked } from './crypto.js';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

export function createApp(config, { db = openDb(path.join(config.dataDir, 'app.db')), ai, now = Date.now, fetch: fetchFn = fetch, log } = {}) {
  config.secret ||= ownSecret(config.dataDir, !db.get("SELECT 1 FROM settings WHERE name='setup'") && !db.get('SELECT 1 FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL'));
  forgetKey(db);
  const app = { config, db, now, fetch: fetchFn, closed: false, closing: false };
  app.log = log || ((what, data) => console.log(JSON.stringify({ time: new Date().toISOString(), what, ...data })));
  app.limiter = new Limiter(now);
  // One after the other for one shop, for steps that first look whether something fits and then save it.
  const turns = new Map();
  app.inTurn = (id, run) => {
    const mine = (turns.get(id) || Promise.resolve()).then(run), done = mine.then(() => {}, () => {});
    turns.set(id, done); done.then(() => { if (turns.get(id) === done) turns.delete(id); });
    return mine;
  };
  app.makeAi = () => createAi(config.ai, { fetch: (...a) => app.fetch(...a) });
  app.setup = setup(app);
  app.setup.apply();
  app.ai = ai || app.makeAi();
  app.runs = runs(app);
  app.fresh = fresh(app);
  app.mailer = mailer(app);
  app.held = () => isHeld(db);
  app.mail = ({ shopId, ...m }) => app.mailer.queue(app.rehearsal.guest(shopId, m));
  app.auth = auth(app);
  app.sale = sale(app);
  app.testers = testers(app);
  app.rehearsal = rehearsal(app);
  app.telegram = telegram(app);
  app.posts = planner(app);
  app.payers = payers(app);
  app.hands = hands(app);
  app.transfers = transfers(app);
  app.numbers = numbers(app);
  app.invites = invites(app);
  app.billing = billing(app);
  app.paying = paying(app);
  app.getpaid = getPaid(app);
  app.bookings = bookings(app);
  app.holidays = holidays(app);
  app.orders = orders(app);
  app.waits = waits(app);
  app.customers = customers(app);
  app.worth = worth(app);
  app.prepared = prepared(app);
  app.lists = photoLists(app);
  app.first = firstShops(app);
  app.pages = pages(db);
  app.push = push(app);
  app.undo = undo(app);
  app.bots = bots(app);
  app.rhythm = rhythm();
  app.places = places();
  app.given = given();
  app.alerts = alerts(app);
  app.support = support(app);
  app.today = today(app);
  app.letters = letters(app);
  app.tips = tips(app);
  app.twoStep = twoStep(app);
  app.outside = outside(app);
  app.jobs = jobs(app);
  app.check = check(app);
  app.runPosts = () => app.posts.run().catch((e) => app.log('error', { error: String(e) }));
  afterRestore(app);
  app.twoStep.offFromServer();
  app.demoKey = seedDemo(app);
  app.posts.recover();

  // Small public files are read once and kept in memory.
  const files = new Map();
  const add = (dir, at) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      if (f.isDirectory()) add(path.join(dir, f.name), `${at}${f.name}/`);
      else files.set(`${at}${f.name}`, { body: fs.readFileSync(path.join(dir, f.name)), type: TYPES[path.extname(f.name)] || 'application/octet-stream' });
    }
  };
  add(PUBLIC, '/');
  // Older phones can't use the chat box's built-in style, so it is also served as a file.
  files.set('/widget.css', { body: Buffer.from(/const CSS = `([\s\S]*?)`;/.exec(files.get('/widget.js').body.toString())[1]), type: TYPES['.css'] });
  // The page of a shop has a small style of its own, so that it opens fast on a cheap phone.
  app.shopCss = crypto.createHash('sha256').update(files.get('/shop.css').body).digest('hex').slice(0, 10);
  app.assetVersion = crypto.createHash('sha256').update(files.get('/app.css').body).update(files.get('/app.js').body).digest('hex').slice(0, 10);

  const router = (app.router = new Router());
  router.get('/healthz', (ctx) => { db.get('SELECT 1'); return { status: 200, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store', 'x-app-mark': app.mark, 'x-app-host': /^[a-z0-9.:-]{1,200}$/i.test(ctx.req.headers.host || '') ? ctx.req.headers.host : 'none' }, body: 'ok' }; });
  router.get('/robots.txt', () => ({ status: 200, headers: { 'content-type': 'text/plain' }, body: `User-agent: *\nDisallow: /app\nDisallow: /admin\nSitemap: ${config.baseUrl}/sitemap.xml\n` }));
  // Lets people keep the app on their phone's home screen.
  router.get('/app.webmanifest', () => ({ status: 200, headers: { 'content-type': 'application/manifest+json', 'cache-control': 'public, max-age=3600' }, body: JSON.stringify({ name: config.appName, short_name: config.appName.slice(0, 12), id: '/app', start_url: '/app', scope: '/', display: 'standalone', background_color: '#f7f4ee', theme_color: '#f7f4ee', icons: [...[192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any' })), { src: '/icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }) }));
  router.get('/sitemap.xml', () => ({ status: 200, headers: { 'content-type': 'application/xml' }, body: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/pricing', '/how', '/safety', '/for', ...Object.keys(KINDS).map((k) => `/for/${k}`), '/guides', ...Object.keys(GUIDES).map((k) => `/guides/${k}`)].flatMap((p) => ['', '?lang=am', '?lang=om'].map((l) => `<url><loc>${config.baseUrl}${p}${l}</loc></url>`)).join('')}${app.pages.listed().map((s) => `<url><loc>${config.baseUrl}/c/${s.key}</loc></url>`).join('')}</urlset>` }));
  router.post('/webhooks/polar', async (ctx) => {
    app.billing.receive(await readBody(ctx.req, 1e6), ctx.req.headers);
    return { status: 202, headers: {}, body: '' };
  });
  router.post('/tg/:key', async (ctx) => {
    app.bots.receive(ctx.params.key, ctx.req.headers['x-telegram-bot-api-secret-token'], await readBody(ctx.req, 1e6));
    return { status: 200, headers: {}, body: '' };
  });
  widgetRoutes(app, router);
  siteRoutes(app, router);
  readyRoutes(app, router);
  leafletRoutes(app, router);
  waitRoutes(app, router);
  ownerRoutes(app, router);
  adminRoutes(app, router);

  const appMark = crypto.createHash('sha256').update('mark' + config.secret).digest('hex').slice(0, 24);
  app.mark = appMark;
  const open = (p) => p.startsWith('/w/') || p.startsWith('/webhooks/') || p.startsWith('/tg/') || p === '/healthz';
  const before = async (ctx) => {
    const { req, method, path: p } = ctx;
    if (method === 'GET' && files.has(p)) {
      const f = files.get(p), etag = `"${(f.tag ||= crypto.createHash('sha256').update(f.body).digest('hex').slice(0, 20))}"`;
      const age = p.startsWith('/fonts/') || ctx.query.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=300';
      const headers = { 'content-type': f.type, 'cache-control': age, etag, 'cross-origin-resource-policy': 'cross-origin', 'access-control-allow-origin': '*' };
      return req.headers['if-none-match'] === etag ? { status: 304, headers, body: '' } : { status: 200, headers, body: f.body, file: f };
    }
    if (open(p)) return null;
    // With no address set, each visitor is answered at the one they typed. It is only kept once the owner's setup code was right,
    // so a stranger can't choose where the owner is sent.
    ctx.base = config.baseUrl;
    if (!ctx.base) {
      const host = String(req.headers.host || '').toLowerCase();
      if (!/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(host) || !app.setup.needed()) throw new HttpError(503, 'This app has no web address yet. Set BASE_URL in the settings of your server.');
      ctx.base = `https://${host}`;
    }
    // One address for everyone, so the sign-in cookie and the checks below always match.
    if (config.production && method === 'GET' && config.baseUrl && req.headers.host !== new URL(config.baseUrl).host) return redirect(config.baseUrl + p + ctx.url.search);
    ctx.sessionToken = cookies(req)[app.auth.cookieName] || '';
    ctx.account = app.auth.read(ctx.sessionToken);
    if (ctx.account && method === 'GET' && p.startsWith('/app')) app.push.otherAccount(ctx);
    // Somebody who comes back often stays signed in. Only the owner's own pages do this, never a picture that anybody may keep a copy of. Admins sign in again after 30 days, whatever they do.
    if (ctx.account && /^\/app(?:\/|$)/.test(p) && !config.adminEmails.includes(ctx.account.email) && app.auth.longer(ctx.sessionToken)) ctx.extraHeaders = { 'set-cookie': app.auth.cookie(ctx.sessionToken) };
    if (ctx.account && method === 'GET' && /^\/(?:app|admin)(?:\/|$)/.test(p)) app.auth.here(ctx.account);
    // Pages travel packed. The token looks different on each page, so its length after packing tells nobody what it is.
    const mark = ctx.account ? app.auth.csrf(ctx.sessionToken) : '';
    ctx.csrf = mark && masked(mark);
    // Admin and setup are for the app's owner, and stay in English.
    const asked = method === 'GET' && ctx.query.get('lang'), cookie = cookies(req).lang, english = /^\/(?:admin|setup)(?:\/|$)/.test(p);
    ctx.lang = pickUi({ asked, account: ctx.account?.lang, cookie, browser: req.headers['accept-language'] });
    setLang(english ? 'en' : ctx.lang, isUi(cookie));
    // Somebody who comes through a link in a language keeps it on the next pages, and for signing up.
    if (isUi(asked) && !ctx.account) ctx.extraHeaders = { 'set-cookie': langCookie(config, asked) };
    // Accounts from before there were languages get the one they see now, for their emails too.
    if (ctx.account && !ctx.account.lang && !english) { ctx.account.lang = pickUi({ cookie, browser: req.headers['accept-language'] }); db.run('UPDATE accounts SET lang=? WHERE id=? AND lang IS NULL', ctx.account.lang, ctx.account.id); }
    ctx.isAdmin = !!ctx.account && config.adminEmails.includes(ctx.account.email);
    ctx.need = () => {
      if (!ctx.account) throw method === 'GET' ? new SignIn() : new HttpError(401, 'Please sign in again.');
      return ctx.account;
    };
    ctx.checkCsrf = (t) => { if (!ctx.account || !(safeEqual(unmasked(t || ''), mark) || safeEqual(t || '', mark))) throw new HttpError(403, 'This page is out of date. Go back and copy what you typed. Then reload the page, and paste it in again.'); };
    // A form has to come from our own pages. Other websites can't send one for a signed-in owner.
    // A mail program that turns helpful emails off by itself is the one exception. Its link carries its own proof, and it can do nothing else.
    if (method === 'POST' && !((p === '/emails/off' || p === '/wait/off') && !ctx.account)) {
      const from = req.headers.origin, site = req.headers['sec-fetch-site'];
      if (from ? from !== new URL(ctx.base).origin : site !== 'same-origin') throw new HttpError(403, 'This form was not sent from our own page.');
    }
    ctx.form = async () => {
      if (!/^application\/x-www-form-urlencoded/i.test(req.headers['content-type'] || '')) throw new HttpError(415, 'That form could not be read.');
      const f = new URLSearchParams((await readBody(req, mostOf(ctx))).toString('utf8'));
      // These pages also work for people who are not signed in, so they carry no code. The check above still holds.
      if (ctx.account && !['/login', '/login/code', '/setup/outside', '/signup', '/confirm', '/forgot', '/reset', '/language', '/wording'].includes(p) && !p.startsWith('/r/')) ctx.checkCsrf(f.get('_csrf'));
      return f;
    };
    // A paused account can still look, download, cancel and delete. It can change nothing else.
    const paused = method === 'POST' && ctx.account?.paused_at && p.startsWith('/app/') && !/^\/app\/(?:account\/(?:password|delete)|phone\/off\/\d+|billing\/portal|undo|s\/\d+\/(?:delete|telegram\/stop))$/.test(p);
    if (paused) {
      if (/^application\/x-www-form-urlencoded/i.test(req.headers['content-type'] || '')) req.sent = await readBody(req, 400000);
      throw new HttpError(403, T`Your account is paused, so this is not possible right now. The reason: ${ctx.account.paused_reason}`);
    }
    // Until the owner has set the app up, every page leads to the setup page.
    if (method === 'GET' && p !== '/setup' && !p.startsWith('/c/') && app.setup.first()) return redirect('/setup');
    return null;
  };
  // How large a form may be. The file with fresh questions (fresh.js) can be pasted, and a form sends each Amharic letter as nine.
  const mostOf = (ctx) => (ctx.isAdmin && ctx.path === '/admin/fresh' ? 1900000 : 400000);
  // A finger that presses twice sends the same form twice. The second one gets the answer of the first, and nothing happens twice.
  // Each page carries a code of its own inside its forms, so the same words sent again from a fresh page are a new wish.
  const lastForm = new Map(), AGAIN = 120000;
  const once = async (ctx, run) => {
    const outside = /^\/(?:signup|forgot|email)$/.test(ctx.path);
    if (ctx.method !== 'POST' || !(ctx.account || outside) || /^\/(?:login|logout|confirm|reset)/.test(ctx.path) || !/^application\/x-www-form-urlencoded/i.test(ctx.req.headers['content-type'] || '')) return run();
    const sent = ctx.req.sent = await readBody(ctx.req, mostOf(ctx));
    const who = ctx.account ? ctx.sessionToken : `ip:${ctx.ip}`, key = sha256(`${ctx.url.pathname}${ctx.url.search}\n${sent.toString('latin1')}`), t = now(), old = lastForm.get(who);
    if (old && old.key === key && Math.abs(t - old.at) < (ctx.account ? AGAIN : 15000)) return copyOf(await old.out);
    const mine = { key, at: t, out: run() };
    lastForm.delete(who); lastForm.set(who, mine);
    if (lastForm.size > 2000) for (const [k, v] of lastForm) { if (t - v.at < AGAIN && lastForm.size <= 4000) break; lastForm.delete(k); }
    // An answer that says "try again" is not kept, so trying again works.
    const drop = () => { if (lastForm.get(who) === mine) lastForm.delete(who); };
    try { const out = await mine.out; if (out?.status !== 303 && !(outside && out?.status === 200)) drop(); return copyOf(out); } catch (e) { drop(); throw e; }
  };
  const copyOf = (out) => out && { ...out, headers: { ...out.headers } };
  class SignIn extends HttpError { constructor() { super(303, 'Sign in'); } }
  // After signing in, people land on the page they wanted, such as the post in an email.
  // What somebody typed in a form that could not be saved stands on the page that says so, to be copied. Passwords and keys never do.
  const typedIn = (ctx) => {
    if (!ctx?.account || !ctx.req?.sent || !/^\/app\/s\//.test(ctx.path)) return [];
    return [...new URLSearchParams(ctx.req.sent.toString('utf8'))].filter(([k, v]) => !/^_|token|password|key|code|photo|logo|cover|^(?:do|on|at|id|from|to|only|q|sure|timezone|language|look|side|color|shown|asks|kid|kstock|s|stock|onpage|learn|pick|again|other|trade|step|currency|channel|network|confirm)$/i.test(k) && v.trim()).map(([, v]) => v.trim()).slice(0, 1500);
  };
  const errorPage = (status, message, ctx, to = null, typed = status === 303 ? [] : typedIn(ctx)) => (status === 303 ? redirect(ctx.path === '/app' ? '/login' : `/login?next=${encodeURIComponent(ctx.path)}`) : page(sitePage(app, ctx || {}, { title: status === 404 ? T('Not found') : T('Error: something is wrong'), index: false, body: html`<div class="lost"><div class="hem"></div><h1>${status === 404 ? T('Not found') : status === 429 ? T('Please wait') : status >= 500 ? T('Something went wrong') : T("That didn't work")}</h1><p class="lead">${T(message)}</p><p>${status === 401 && !to ? html`<a class="btn go" href="/login">Sign in</a>` : to ? html`<a class="btn go" href="${to}">${to === '/forgot' ? T('Ask for a new link') : T('Sign in')}</a>` : html`<a class="btn go" href="${ctx?.account ? '/app' : '/'}">${ctx?.account ? T('Back to my shop') : T('Go to the front page')}</a>`}</p>${status === 404 && !ctx?.account && /^\/admin(?:\/|$)/.test(ctx?.path || '') && adminDoor(ctx)}${typed.length > 0 && html`<h2>What you typed</h2><p class="soft">It was not saved. Copy what you need.</p>${typed.map((v) => html`<pre class="typed" dir="auto">${v}</pre>`)}`}</div>` }), status));

  app.server = serve({ config, router, before, once, errorPage, log: app.log });
  app.close = async () => {
    if (app.closed) return;
    app.stopJobs?.();
    app.closing = true;
    app.places.close();
    app.undo.stop();
    // Browsers can hold a connection open without using it. Running requests get five seconds, then everything is closed.
    const force = setTimeout(() => app.server.closeAllConnections(), 5000);
    await new Promise((r) => { app.server.close(r); app.server.closeIdleConnections(); });
    clearTimeout(force);
    // A post that is being sent right now gets a few seconds, so its result is saved.
    let wait;
    await Promise.race([Promise.all([Promise.resolve(app.posts.running).catch(() => {}), app.bots.idle(), app.alerts.idle(), app.push.idle(), app.check.running]), new Promise((r) => { wait = setTimeout(r, 8000); })]);
    clearTimeout(wait);
    app.closed = true;
    await app.mailer.flush().catch(() => {});
    db.close();
  };
  return app;
}
