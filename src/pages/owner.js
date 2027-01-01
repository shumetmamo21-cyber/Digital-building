import { html, raw } from '../html.js';
import { HttpError, json, page, readBody, redirect } from '../http.js';
import { decrypt, encrypt, randomToken } from '../crypto.js';
import { PAID, PLANS, entitlement, handOf, priceOf } from '../plans.js';
import { WAIT_DAYS } from '../invites.js';
import { ownMatter } from '../own-matter.js';
import { removeAccount } from '../remove.js';
import { usageOf } from '../usage.js';
import { REASONS, replyToQuestion } from '../answer.js';
import { LANGS, STRINGS } from '../lang.js';
import { ago, localParts, localToUtc, shortWeekday, showClock, showDay, showTime, validZone, zoneName, zones } from '../time.js';
import { NETWORKS, STATUS, photoRoom } from '../posts.js';
import { TelegramError, whatWentWrong } from '../telegram.js';
import { choices, clearFact, factSays } from '../clear.js';
import { addFact, asked, changeFact, chooseReading, lookAt } from '../facts.js';
import { checkPost } from '../guard.js';
import { plainWhy } from '../why.js';
import { addCost, giveBack, stopToday, take, todayOf } from '../usage.js';
import { SPANS, daily, numbersFor, report, trialLines } from '../report.js';
import { closed, csrf, lookOf, note, ownerPage } from './layout.js';
import { bars, empty, finder, firstOf, head, icon, meter, named, queryOf, showMore, sought, stat, task, tongue, wrong } from './parts.js';
import { has, sift, wordsOf } from '../find.js';
import { planCards } from './site.js';
import { passwordProblem } from '../auth.js';
import { extraRoutes } from './extras.js';
import { bookingRoutes } from './bookings.js';
import { holidayRoutes } from './holiday.js';
import { getPaidRoutes } from './getpaid.js';
import { shoppingRoutes } from './shopping.js';
import { customerRoutes } from './customers.js';
import { showPrice } from '../products.js';
import { localDay, localTime, modesOf, stateOf } from '../orders.js';
import { plusDays } from '../bookings.js';
import { TRADES, coverage, isTrade } from '../ready.js';
import { cleanDomain, isShared } from '../webpage.js';
import { phoneRoutes } from './phone.js';
import { shopPageRoutes } from './shop-page.js';
import { truthBox, truthItems, truthRoutes } from './truth.js';
import { pathRoutes, tryOnce, way } from './path.js';
import { sentences } from '../paying.js';
import { paidList, transferBox, transferRoutes } from './transfer.js';
import { N, T, UI, later, listed, pageLang, dot } from '../i18n.js';

// Space for photos in each shop, in bytes.
// A short list needs no search above it.
const FEW = 5, EACH = 30;
const n = (x) => Number(x).toLocaleString('en-US');
const text = (f, name, max) => String(f.get(name) ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);

// The color a new shop starts with. Shops from before keep theirs.
const NEW_COLOR = '#0b5f49';
export function ownerRoutes(app, router) {
  const { db, config, auth, posts, billing } = app;
  const channelsOf = (shop) => db.all('SELECT * FROM channels WHERE shop_id=? AND removed_at IS NULL ORDER BY id', shop.id);
  // Every shop page starts here. A shop that belongs to someone else looks exactly like one that doesn't exist.
  const own = (ctx) => {
    const account = ctx.need();
    const shop = /^\d{1,15}$/.test(ctx.params.shop) ? db.get('SELECT * FROM shops WHERE id=? AND account_id=?', Number(ctx.params.shop), account.id) : null;
    if (!shop) throw new HttpError(404, 'There is no such shop in your account.');
    if (app.prepared.is(shop.id) && !app.prepared.open(ctx.path.slice(`/app/s/${ctx.params.shop}`.length))) throw new HttpError(403, 'This part waits for the owner of the shop. You can fill in the facts and products, and try the chat.', '/admin/prepared');
    return shop;
  };
  const row = (table, id, shopId) => {
    const r = /^\d{1,15}$/.test(id) ? db.get(`SELECT * FROM ${table} WHERE id=? AND shop_id=?`, Number(id), shopId) : null;
    if (!r) throw new HttpError(404, 'That is not here any more.');
    return r;
  };
  const nextMonth = (now) => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };
  const show = (ctx, o, status) => page(ownerPage(app, ctx, status >= 400 ? { ...o, title: T`Error: ${T(o.title)}` } : o), status);
  const back = (shop, slug, ok) => redirect(`/app/s/${shop.id}${slug && '/' + slug}${ok ? (slug.includes('?') ? '&' : '?') + 'ok=' + ok : ''}`);
  const plan = (ctx) => entitlement(ctx.account, app.now());
  const planNote = (ctx, main = false) => {
    const p = plan(ctx), u = usageOf(db, ctx.account.id, app.now());
    // The day of the AI ends at midnight UTC. It is told on the clock of the shop.
    const zone = db.get('SELECT timezone FROM shops WHERE account_id=? ORDER BY id', ctx.account.id)?.timezone || 'UTC';
    if (p.pastDue) return html`<div class="note bad" role="alert"><p>Your last payment did not go through. Your plan works until ${showDay(p.graceEnds, 'UTC')}. <a href="/app/billing">Update your card</a></p></div>`;
    if (p.ended && ctx.account.plan_status === 'past_due') return html`<div class="note bad" role="alert"><p>Your plan is paused, because your payment did not go through. The chat passes every question to you, customers can't send orders or ask for a day, and planned posts don't go out. <a href="/app/billing">Update your card</a></p></div>`;
    // Somebody who has paid already is not sent to pay again. The page for plans says this on its own.
    const a = ctx.account, sent = a.plan_status === 'none' && ctx.path !== '/app/billing' ? app.transfers.state(a) : null, more = PAID.includes(a.hand_plan) && !billing.ready() && !app.transfers.closed(a) && app.transfers.plans().includes(a.hand_plan) ? html`<a href="/app/billing/transfer?plan=${a.hand_plan}&months=1">${T('Pay for more time')}</a>` : '';
    const about = sent?.status === 'waiting' ? html`<b>${T('We are looking for your payment')}${dot()}</b> ${T('You get an email when we have seen the money. Please pay nothing more until then.')} <a href="/app/billing/transfer">${T('See what you sent')}</a>` : sent ? html`${T`We could not find the payment with the number ${sent.ref}. Please compare it with the message from telebirr or your bank, and send it again.`} <a href="/app/billing/transfer">${T('Send the right number')}</a>` : '';
    if (p.ended) {
      const say = PAID.includes(ctx.account.plan) || ctx.account.hand_plan ? T('Your plan has ended, so the chat passes every question to you, customers can\'t send orders or ask for a day, and planned posts don\'t go out.') : T('Your free trial has ended, so the chat passes every question to you, customers can\'t send orders or ask for a day, and planned posts don\'t go out.');
      // The page for plans itself says what can be picked there.
      return ctx.path === '/app/billing' ? html`<div class="note warn"><p>${say}</p></div>` : about ? html`<div class="note warn"><p>${say}</p><p>${about}</p></div>` : main ? html`<div class="note warn"><p>${say}</p><p class="goto">${more || html`<a href="/app/billing">Pick a plan</a>`}</p></div>` : more ? html`<div class="note warn"><p>${say} ${more}</p></div>` : html`<div class="note warn"><p>${say} <a href="/app/billing">Pick a plan</a></p></div>`;
    }
    if (todayOf(db, ctx.account.id, app.now()).answers >= p.day && u.answers < p.answers) return html`<div class="note warn"><p>Today's ${n(p.day)} AI answers are used, so the chat passes every question to you. It answers again at ${showClock(Math.ceil((app.now() + 1) / 86400000) * 86400000, zone)} (${zoneName(zone)}), and your month still has ${n(p.answers - u.answers)}.</p></div>`;
    if (u.answers >= p.answers) return html`<div class="note warn"><p>This month's AI answers are used up, so the chat passes every question to you. They start again on ${showDay(nextMonth(app.now()), 'UTC')}. <a href="/app/billing">See your plan</a></p></div>`;
    // On Home, in the last days, as in the emails: not everybody reads their email. Who has paid for more time, or pays by card, reads nothing.
    if (!main || a.plan_status !== 'none' || a.free || a.is_system) return '';
    if (about) return html`<div class="note${sent.status === 'refused' ? ' warn' : ''}"><p>${about}</p></div>`;
    const ends = p.handEnds || p.trialEnds, left = ends - app.now(); if (!ends || !app.paying.open() || app.hands.then(a.id) || left > (p.handEnds ? 7 : 3) * 86400000) return '';
    const day = showDay(ends, 'UTC'), again = p.handEnds && !app.hands.free(a.id) && more;
    return html`<div class="note warn"><p>${p.handEnds ? T`Your ${PLANS[a.hand_plan]?.name || ''} plan ends on ${day}. After that, the chat passes every question to you.` : T`Your free trial ends on ${day}. After that, the chat passes every question to you. Nothing is charged by itself.`}${again && html` ${T('To go on without a break, pay again now: a person checks each payment first.')}`}</p><p class="goto">${again || html`<a href="/app/billing">Pick a plan</a>`}</p></div>`;
  };

  // ---- Shops
  // Two fields are left for most people: the browser knows the time zone, and then app.js folds away what is filled in already. Without it, all of it stays open.
  const zoneSelect = (value, guess) => html`<select id="timezone" name="timezone"${guess ? raw(' data-guess-zone') : ''}>${zones().map((z) => html`<option value="${z}"${z === value ? raw(' selected') : ''}>${zoneName(z)}</option>`)}</select>`;
  const tradeSelect = (value, need = false) => html`<select id="trade" name="trade"${need ? raw(' required') : ''}>${!value && html`<option value="">Please pick one</option>`}${Object.entries(TRADES).map(([k, label]) => html`<option value="${k}"${k === value ? raw(' selected') : ''}>${T(label)}</option>`)}</select>`;
  const langSelect = (value) => html`<select id="language" name="language"><option value="auto">Follow the visitor's browser</option>${LANGS.map((l) => html`<option value="${l}"${value === l ? raw(' selected') : ''}>${STRINGS[l].name}</option>`)}</select>`;
  // Those that are only prepared for somebody else take no room.
  const shopsOf = (id) => db.get('SELECT count(*) n FROM shops WHERE account_id=? AND id NOT IN (SELECT shop_id FROM prepared WHERE shop_id IS NOT NULL AND taken_at IS NULL)', id).n;
  const newShop = (ctx, v = { language: pageLang() === 'en' ? 'auto' : pageLang() }, error = '', status) => {
    const has = shopsOf(ctx.account.id);
    return show(ctx, { title: T('Add a shop'), body: html`${has < plan(ctx).shops && way('shop')}<h1>${has ? T('Add a shop') : T('Tell us about your shop')}</h1>${note('bad', error)}${has >= plan(ctx).shops ? html`<p>${N(plan(ctx).shops, 'Your plan includes {1} shop.', 'Your plan includes {1} shops.')}</p><p><a class="btn go" href="/app/billing">See the plans</a></p>` : html`<form class="narrow card" method="post" action="/app/new">${csrf(ctx)}
<div class="field"><label for="name">Shop name</label><input id="name" name="name" required maxlength="80" value="${v.name || ''}"></div>
<div class="field"><label for="trade">What kind of shop is it?</label>${tradeSelect(v.trade || '', true)}</div>
<details${v.timezone ? '' : raw(' data-fold')} open><summary>Language, website and time zone</summary><div class="field"><label for="language">Language that your customers write in <span class="hint">The chat answers each customer in their own language. This sets the buttons.</span></label>${langSelect(v.language || 'auto')}</div>
<div class="field"><label for="website">Website <span class="hint">Leave this empty if you don't have one</span></label><input id="website" name="website" maxlength="200" inputmode="url" placeholder="example.com" value="${v.website || ''}"></div>
<div class="field"><label for="timezone">Time zone</label>${zoneSelect(v.timezone || 'UTC', !v.timezone)}</div></details><button class="go">Continue</button></form>`}` }, status);
  };
  router.get('/app', (ctx) => {
    const a = ctx.need(), shops = db.all('SELECT * FROM shops WHERE account_id=? ORDER BY id', a.id), ok = ctx.query.get('ok');
    if (!shops.length) return redirect(`/app/new${ok ? `?ok=${encodeURIComponent(ok)}` : ''}`);
    if (shops.length === 1) return redirect(`/app/s/${shops[0].id}${ok ? `?ok=${encodeURIComponent(ok)}` : ''}`);
    return show(ctx, { title: T('Your shops'), body: html`${head('Your shops', '', html`<a class="btn" href="/app/new">${icon('plus')}Add a shop</a>`)}${planNote(ctx)}<ul class="items">${shops.map((s) => html`<li><a class="whole" href="/app/s/${s.id}"><span><b>${s.name}</b><br><span class="soft">${N(db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", s.id).n, '{1} question waiting for you', '{1} questions waiting for you')}${((k) => k > 0 && html`<br>${N(k, '{1} request waits for your answer.', '{1} requests wait for your answer.')}`)(app.orders.waiting(s.id))}</span></span>${icon('arrow')}</a></li>`)}</ul>` });
  });
  router.get('/app/new', (ctx) => { ctx.need(); return newShop(ctx); });
  router.post('/app/new', async (ctx) => {
    const a = ctx.need(), f = await ctx.form();
    const v = { name: text(f, 'name', 80), website: text(f, 'website', 200), timezone: text(f, 'timezone', 60), trade: isTrade(f.get('trade')) ? f.get('trade') : '', language: LANGS.includes(f.get('language')) ? f.get('language') : 'auto' };
    const domain = v.website ? cleanDomain(v.website) : '';
    const error = !v.name ? T('Please give your shop a name.') : v.website && !domain ? T('Please check the website address. It should look like example.com.') : domain && isShared(domain) ? T('That is a page on a website that many people share, such as Facebook. Leave this empty. You can share your chat with a link, a poster or Telegram.') : !validZone(v.timezone) ? T('Please pick a time zone.') : '';
    if (error) return newShop(ctx, v, error, 422);
    const id = db.tx(() => {
      if (shopsOf(a.id) >= plan(ctx).shops) return 0;
      return Number(db.run("INSERT INTO shops(account_id,key,name,domains,timezone,trade,language,step,color,created_at,notified_at) VALUES(?,?,?,?,?,?,?,'facts',?,?,?)", a.id, randomToken(12), v.name, JSON.stringify(domain ? [domain] : []), v.timezone, v.trade, v.language, NEW_COLOR, app.now(), app.now()).lastInsertRowid);
    });
    if (!id) throw new HttpError(403, 'Your plan has no room for another shop.');
    return redirect(`/app/s/${id}/start`);
  });

  router.get('/app/s/:shop', (ctx) => {
    const shop = own(ctx), now = app.now(), week = numbersFor(db, shop.id, now - 7 * 86400000, now);
    const facts = db.get('SELECT count(*) n FROM facts WHERE shop_id=?', shop.id).n, open = db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", shop.id).n;
    const asked = app.orders.waiting(shop.id), tried = shop.tried_at, u = usageOf(db, ctx.account.id, now), p = plan(ctx);
    const phones = app.push.all(ctx.account.id).length > 0, live = shop.live_at, eye = lookAt(db, shop, now).n, split = app.pages.isOn(shop.id) ? truthItems(app, shop).length : 0;
    const step = (ok, label, to, words) => html`<li class="${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '✓' : ''}</i><div><b>${T(label)}</b>${ok ? html`<span class="soft"> Done</span>` : html`<br><a${to === lead ? raw(' class="btn go"') : ''} href="${to}">${T(words)}</a>`}</div></li>`;
    const shared = shop.seen_at || live || app.bots.get(shop.id), setup = facts >= 3 && tried && shared, at = `/app/s/${shop.id}`;
    const stuck = db.get("SELECT count(DISTINCT p.id) n FROM posts p JOIN targets t ON t.post_id=p.id WHERE p.shop_id=? AND t.status IN ('failed','unsure','missed') AND t.done_at>?", shop.id, now - 14 * 86400000).n;
    // A payment that a customer says they made, and what should be over by now but was never marked.
    const day = localParts(now, shop.timezone).date, count = (sql, ...a) => db.get(`SELECT count(*) n FROM orders WHERE shop_id=? AND status='confirmed' AND ${sql}`, shop.id, ...a).n, claimed = count("ref!='' AND paid_at IS NULL"), owed = db.get("SELECT count(*) n FROM orders WHERE shop_id=? AND status='cancelled' AND back_at IS NULL AND missed_at IS NULL AND paid_at IS NOT NULL", shop.id).n;
    const old = count("wish_at IS NULL AND CASE kind WHEN 'visit' THEN day<? WHEN 'stay' THEN date(day,'+'||nights||' days')<? ELSE changed_at<? END", day, day, now - 3 * 86400000);
    const today = app.bookings.between(shop.id, day, day).filter((o) => o.status !== 'done'), shutNow = app.holidays.kept(shop);
    // What needs the owner now, the most pressing first.
    const plain = planNote(ctx, true), todo = [
      !shop.chat_on && { pic: 'warn', kind: 'bad', title: T('Your chat is switched off.'), about: T('Customers do not see it.'), href: `${at}/settings`, button: T('Open settings') },
      open > 0 && { pic: 'questions', kind: 'first', title: N(open, '{1} question is waiting for you.', '{1} questions are waiting for you.'), about: T('Reply once, and the chat can know it next time.'), href: `${at}/questions`, button: T('Reply') },
      asked > 0 && { pic: 'bag', kind: 'first', title: N(asked, '{1} request waits for your answer.', '{1} requests wait for your answer.'), about: T('The customer waits until you confirm it.'), href: `${at}/requests`, button: T('Open requests') },
      claimed > 0 && { pic: 'bag', kind: 'first', title: N(claimed, 'One customer says that they paid.', '{1} customers say that they paid.'), about: T('Look for the number in your own account, then mark it as paid.'), href: `${at}/requests?show=confirmed`, button: T('Open requests') },
      owed > 0 && { pic: 'bag', kind: 'wait', title: N(owed, 'One cancelled request was paid.', '{1} cancelled requests were paid.'), about: T('Give the money back, and write it down there.'), href: `${at}/requests?show=finished`, button: T('Open requests') },
      old > 0 && { pic: 'bag', kind: 'wait', title: N(old, 'One confirmed request should be over by now.', '{1} confirmed requests should be over by now.'), about: T('Mark it as done, so that your report is right.'), href: `${at}/requests?show=confirmed`, button: T('Open requests') },
      eye > 0 && { pic: 'warn', kind: 'wait', title: N(eye, 'One of your facts needs a look from you.', '{1} of your facts need a look from you.'), about: T('A time that is not clear, two facts that disagree, or a date that has passed.'), href: `${at}/facts`, button: T('Open facts') },
      split > 0 && { pic: 'warn', kind: 'wait', title: T('Your page and your facts say different things.'), about: T('Choose which one is right, and both are changed.'), href: `${at}/page`, button: T('Look at it') },
      stuck > 0 && { pic: 'posts', kind: 'bad', title: N(stuck, '{1} post did not go out everywhere.', '{1} posts did not go out everywhere.'), about: T('See what happened, and try again.'), href: `${at}/posts`, button: T('Open posts') },
    ].filter(Boolean);
    // One good next step for a shop that is already running.
    const days = daily(db, shop, now), busy = days.some((d) => d.answered + d.passed);
    const next = !setup ? null : !phones && !app.bots.get(shop.id)?.owner_chat ? { pic: 'bell', title: T('Hear of new questions on your phone'), about: T('Free notifications, when a customer asks something the chat can\'t answer or sends a request.'), href: '/app/phone', button: T('Turn them on') }
      : !app.bots.get(shop.id) ? { pic: 'telegram', title: T('Answer customers on Telegram too'), about: T('Connect a bot of your own. It takes a few minutes.'), href: `${at}/telegram`, button: T('Connect a bot') }
      : facts < 10 ? { pic: 'facts', title: T('Teach it a few more facts'), about: T`It knows ${n(facts)} now. Customers may ask about prices, delivery, opening hours and how to pay.`, href: `${at}/facts`, button: T('Add facts') }
      : !modesOf(shop).length ? { pic: 'bag', title: T('Let customers order in the chat'), ...(db.get('SELECT 1 FROM products WHERE shop_id=?', shop.id) ? { about: T('Your products are there. Tick "Order products". Customers pick them, and you confirm.'), href: `${at}/products#asks`, button: T('Turn it on') } : { about: T('Add your products once. Customers pick them, and you confirm.'), href: `${at}/products`, button: T('Add products') }) }
      : !shop.seen_at ? { pic: 'print', title: T('Put a poster on your counter'), about: T('Customers scan the code with their phone and ask right away.'), href: `${at}/poster`, button: T('Open the poster') }
      : busy && !week.posts ? { pic: 'posts', title: T('Turn a common question into a post'), about: T('See what customers asked about most, and tell everybody.'), href: `${at}/report`, button: T('See the report') } : null;
    // A customer who waits comes before the steps of a new shop, and only the first thing of all has the main button.
    const first = todo.find((x) => x.kind === 'first'), waiting = todo.length > 0 && html`<h2>Needs you now</h2><ul class="tasks">${todo.map((x) => task(x.kind === 'first' && (x !== first || p.ended) ? { ...x, kind: 'wait' } : x))}</ul>`;
    const lead = first || shop.step || !p.active ? '' : facts < 3 ? `${at}/start?at=facts` : !tried ? `${at}/try` : !shared ? `${at}/install` : '/app/phone';
    return show(ctx, { title: T('Home'), shop, tab: '', body: html`<h1>${setup ? T('Home') : T('Welcome')}</h1>${plain}
${!setup && html`${waiting}<h2>Good next steps</h2><ul class="steplist">${step(facts >= 3, 'Write at least three facts', `${at}/start?at=facts`, 'From your website, a text, or ready questions')}${step(tried, 'Ask it a few questions yourself', `${at}/try`, 'Try it')}${step(shared, 'Put the chat on your website, on Telegram, or share its link', `${at}/install`, 'Share the chat')}${step(phones, 'Hear of new questions on your phone', '/app/phone', 'On your phone')}</ul>${shop.step && html`<p><a class="btn${first || !p.active ? '' : ' go'}" href="${at}/start">Go on where you stopped</a></p>`}`}
${todo.length > 0 ? setup && waiting : setup && !plain && !ctx.account.paused_at && html`<div class="calm"><span class="tile">${icon('check')}</span><p><b>Nothing needs you right now.</b> The chat is looking after your customers.</p></div>`}
${today.length > 0 && html`<h2>Today's bookings</h2><ul class="items booked">${today.slice(0, 8).map((o) => html`<li class="${o.status}"><p><b>${o.kind === 'visit' && o.time ? html`<span class="when">${localTime(o.time, pageLang())}</span>` : o.kind === 'visit' ? T('Any time') : o.day === day ? T('Arrives') : plusDays(o.day, o.nights) === day ? T('Leaves') : T('Stays')}</b> <span dir="auto">${[o.name, o.what].filter(Boolean).join(', ') || T`Request ${o.number}`}</span>${o.status === 'new' && html` <span class="tag planned">Waits for your answer</span>`}</p></li>`)}</ul><p><a href="${at}/bookings">${today.length > 8 ? T`See all ${today.length} of today` : T('Open the calendar')}</a></p>`}
<h2>What the chat did in the last 7 days</h2><div class="stats">${stat(week.asked, N(week.asked, 'question asked', 'questions asked'))}${stat(week.answered, 'answered by the chat')}${stat(week.passed, 'passed to you')}${stat(week.posts, N(week.posts, 'post sent', 'posts sent'))}</div>
${busy ? html`<div class="card"><h3>Questions in the last two weeks</h3>${bars(days)}</div>` : html`<div class="card"><h3>Questions in the last two weeks</h3><p class="soft">Nobody asked anything in these two weeks. Each day gets a bar here as soon as customers write.</p></div>`}
${next && html`<h2>A good next step</h2><ul class="tasks">${task(next)}</ul>`}
<div class="card">${meter(u.answers, p.answers, 'AI answers used this month')}<p class="soft small">Across all your shops. ${shop.seen_at ? T`The chat was last opened on ${shop.seen_origin}, ${ago(shop.seen_at, now)}.` : ''}</p></div>${(setup || shutNow) && html`<p class="small">${shutNow ? (shutNow.from > day ? T`You will be closed from ${localDay(shutNow.from, pageLang())}.` : T`You are closed until ${localDay(shutNow.to, pageLang())}.`) : T('Closed for a holiday?')} <a href="${at}/closed">${shutNow ? T('Change it') : T('Tell it once, for the chat, your page and your bookings')}</a></p>`}` });
  });

  // Somebody who came from a search goes back to it.
  const stay = (ctx) => queryOf({ q: String(ctx.query.get('q') || '').slice(0, 80), only: /^[a-z]{1,10}$/.exec(ctx.query.get('only') || '')?.[0] });

  // ---- Facts
  const factForm = (ctx, shop, f, action, button, error = '', main = 'go') => html`<form method="post" action="${action}">${csrf(ctx)}<div class="field"><label for="topic">Subject</label><input id="topic" name="topic" required maxlength="120" placeholder="Delivery" value="${f.topic || ''}"${wrong(error && !f.topic)}></div><div class="field"><label for="body">Fact <span class="hint">Write it the way you would tell a customer, with the numbers</span></label><textarea id="body" name="body" required maxlength="1500"${wrong(error && f.topic)}>${f.body || ''}</textarea></div><button class="${main}">${button}</button></form>`;
  const roomFor = (ctx, shop, topic, body, old = null) => {
    const p = app.prepared.room(shop, plan(ctx)), s = db.get('SELECT count(*) n, coalesce(sum(length(topic)+length(body)),0) c FROM facts WHERE shop_id=? AND id!=?', shop.id, old?.id || 0);
    // On a smaller plan, a fact can always be corrected or made shorter.
    if (old && topic.length + body.length <= Math.max(200, old.topic.length + old.body.length)) return '';
    if (!old && s.n + 1 > p.facts) return T`Your plan allows ${n(p.facts)} facts for each shop.`;
    if (s.c + topic.length + body.length > p.factChars) return T`Your facts are full. Your plan allows ${n(p.factChars)} characters for each shop, and you have used ${n(s.c)}. Shorten or delete a few.`;
    return '';
  };
  // The AI has to be able to read all facts in one go. Amharic takes far more of its room than English.
  const tooLong = async (shop, adds, oldId = 0, productId = 0) => {
    const facts = [...db.all(`SELECT id, topic, body FROM facts WHERE shop_id=? AND id!=? AND (kind_id IS NULL OR kind_id NOT IN (SELECT id FROM kinds WHERE product_id IN (${[productId].flat().map(Number).join(',') || '0'}))) ORDER BY id`, shop.id, oldId), ...adds.map(([topic, body], i) => ({ id: 1e9 + i, topic, body }))];
    // When it can't be counted just now, it is saved. The check before each answer still holds, and tells the owner.
    let slow; const ok = await Promise.race([Promise.resolve(app.ai.fits ? app.ai.fits({ shop, facts }) : true).catch(() => true), new Promise((r) => { slow = setTimeout(r, 8000, true); })]).finally(() => clearTimeout(slow));
    return ok ? '' : T('The AI can\'t read this many facts in one go. Amharic takes more of its room than English. Shorten or delete a few facts first.');
  };
  // A fact that was written from a product is changed there, or the two would no longer say the same.
  const productOf = (f) => (f.kind_id ? db.get('SELECT product_id p FROM kinds WHERE id=?', f.kind_id)?.p : 0), toProduct = (shop, f) => redirect(`/app/s/${shop.id}/products/${productOf(f)}`);
  // What the chat makes of the times and dates in a fact.
  const reads = (shop, f) => { const s = factSays(f, shop); return s && html`<p class="soft small">${T`The chat says: ${s}.`} <a href="/app/s/${shop.id}/facts/${f.id}/clear">Not right?</a></p>`; };
  const pickForm = (ctx, shop, f, list, again = false) => html`<form method="post" action="/app/s/${shop.id}/facts/${f.id}/clear">${csrf(ctx)}${again && html`<input type="hidden" name="again" value="yes">`}<div class="picks">${list.map((x) => html`<button name="pick" value="${JSON.stringify([x.minutes, x.days])}">${x.says}</button>`)}</div></form><p class="small">None of these? <a href="/app/s/${shop.id}/facts/${f.id}">Change the fact</a>. For a time, write AM or PM after it. For a day, write the month and the year.</p>`;
  // The few facts that need the owner's eye, each with one press that settles it.
  const lookBox = (ctx, shop, look) => look.n > 0 && html`<section class="look" aria-labelledby="look"><h2 id="look">${N(look.n, 'Please look at this', 'Please look at these {1}')}</h2><ul class="items">
${look.unclear.map(({ fact: f, choices: list }) => html`<li><h3>${f.topic}: which one do you mean?</h3><p class="body">${f.body}</p><p>A customer could read this in more than one way. Pick what the chat should tell them. Until then, it leaves this part out.</p>${pickForm(ctx, shop, f, list)}</li>`)}
${look.pairs.map((two) => { const [a, b] = two, sure = two.how === 'sure', both = html`<form method="post" action="/app/s/${shop.id}/facts/${a.id}/both">${csrf(ctx)}<input type="hidden" name="other" value="${b.id}"><button${raw(sure ? ' class="plain"' : '')}${named('Both are right', a.topic)}>Both are right</button></form>`; return html`<li><h3>${sure ? T('These two disagree. Which one is right?') : T('Do these two disagree?')}</h3>${sure && html`<p>Until you choose, questions about this come to you.</p>`}${two.map((f, i) => html`<div class="pick2"><p class="body"><b>${f.topic}</b><br>${f.body}</p>${two.how === 'ai' ? html`<a class="btn plain" href="/app/s/${shop.id}/facts/${f.id}"${named('Change it', f.topic)}>Change it</a>` : two[1 - i].kind_id ? html`<a class="btn plain" href="/app/s/${shop.id}/products#p${productOf(two[1 - i])}">Open the other one in Products</a>` : html`<form method="post" action="/app/s/${shop.id}/facts/${f.id}/keep" data-confirm="${T`Keep "${f.body.slice(0, 80)}" and delete "${two[1 - i].body.slice(0, 80)}"?`}">${csrf(ctx)}<input type="hidden" name="other" value="${two[1 - i].id}"><button${raw(sure ? '' : ' class="plain"')}${named('Keep this, delete the other', f.body)}>Keep this, delete the other</button></form>`}</div>`)}${both}</li>`; })}
${look.old.map(({ fact: f, why }) => html`<li><h3>${why === 'date' ? T('The date in this fact has passed') : T('Is this still right?')}</h3><p class="body"><b>${f.topic}</b><br>${f.body}</p><div class="row"><form class="inline" method="post" action="/app/s/${shop.id}/facts/${f.id}/delete">${csrf(ctx)}<button${named('Delete it', f.topic)}>Delete it</button></form><a class="btn" href="/app/s/${shop.id}/facts/${f.id}"${named('Change it', f.topic)}>Change it</a><form class="inline" method="post" action="/app/s/${shop.id}/facts/${f.id}/still">${csrf(ctx)}<button class="plain"${named('It is still right', f.topic)}>It is still right</button></form></div></li>`)}</ul></section>`;
  const factsPage = (ctx, shop, { error = '', draft = {}, bulk = '' } = {}, status) => {
    const every = db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY topic COLLATE NOCASE, id', shop.id), used = every.reduce((s, f) => s + f.topic.length + f.body.length, 0), mine = every.filter((f) => !f.kind_id), goods = every.length - mine.length;
    const picks = [['used', T('Used by the chat in the last 30 days')], ['unused', T('Not used in the last 30 days')]], s = sought(ctx, picks), words = wordsOf(s.q), at = `/app/s/${shop.id}/facts`, usedNow = s.only && new Set(db.all("SELECT DISTINCT j.value id FROM messages m JOIN chats c ON c.id=m.chat_id, json_each(m.fact_ids) j WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.fact_ids IS NOT NULL AND m.created_at>?", shop.id, app.now() - 30 * 86400000).map((x) => x.id));
    const all = s.on ? mine.filter((f) => has(words, f.topic, f.body) && (!s.only || usedNow.has(f.id) === (s.only === 'used'))) : mine;
    const part = firstOf(ctx, all, EACH), look = lookAt(db, shop, app.now()), { missing } = coverage(db, shop), ideas = missing.slice(0, 7).map((q) => q.topic.toLowerCase());
    return show(ctx, { title: T('Facts'), shop, tab: 'facts', body: html`${head('Facts', 'The chat answers only from these. Anything here can be told to a customer.')}<div class="row gap"><a class="btn" href="/app/s/${shop.id}/facts/start">${icon('spark')}Ready questions${missing.length > 0 && html` <span class="n">${missing.length}</span>`}</a><a class="btn" href="/app/s/${shop.id}/facts/find">${icon('search')}Find facts in my text or website</a></div>${!s.on && truthBox(app, ctx, shop, 'facts')}${!s.on && lookBox(ctx, shop, look)}<div class="two"><div>
${(mine.length > FEW || s.on) && finder(at, s, picks, T('Search your facts'), all.length)}${goods > 0 && !s.on && html`<p class="card small">${N(goods, 'The chat also knows one price from your products.', 'The chat also knows {1} prices from your products.')} <a href="/app/s/${shop.id}/products">Open products</a></p>`}${all.length ? html`<h2 class="sr">Your facts</h2><ul class="items">${part.list.map((f) => html`<li id="f${f.id}"><h3>${f.topic}</h3><p class="body">${f.body}</p>${reads(shop, f)}<div class="row"><a class="btn plain" href="/app/s/${shop.id}/facts/${f.id}"${named('Change', f.topic)}>Change</a><form class="inline" method="post" action="/app/s/${shop.id}/facts/${f.id}/post">${csrf(ctx)}<button class="plain"${named('Make a post', f.topic)}>Make a post</button></form><form class="inline" method="post" action="/app/s/${shop.id}/facts/${f.id}/delete${queryOf({ q: s.q, only: s.only })}" data-confirm="${T`${f.topic}: ${T('Delete this fact? The chat stops using it at once.')}`}">${csrf(ctx)}<button class="plain danger"${named('Delete', f.topic)}>Delete</button></form></div></li>`)}</ul>${showMore(at, { q: s.q, only: s.only }, part, EACH, `f${part.list.at(-1).id}`)}` : !goods && !s.on && html`${empty('facts', 'No facts yet', "So the chat can't answer anything. The ready questions are the easiest way to begin.", html`<a class="btn go" href="/app/s/${shop.id}/facts/start">Answer them now</a>`)}`}
<p class="soft small">${N(mine.length, '{1} fact.', '{1} facts.')}${goods > 0 && html` ${N(goods, 'And one price from your products.', 'And {1} prices from your products.')}`} ${T`${n(used)} of ${n(plan(ctx).factChars)} characters used.`}</p></div>
<div>${note('bad', error)}<div class="panel"><h2>Add a fact</h2>${ideas.length > 0 && html`<p class="small">Customers may ask about: ${listed(ideas)}.</p>`}${factForm(ctx, shop, draft, `/app/s/${shop.id}/facts`, T('Add fact'), bulk ? '' : error, all.length || goods || s.on || error ? 'go' : '')}</div>
<details${bulk ? raw(' open') : ''}><summary>Add many at once</summary><form method="post" action="/app/s/${shop.id}/facts/bulk">${csrf(ctx)}<div class="field"><label for="bulk">One fact on each line <span class="hint">Write the subject, a colon, then the fact</span></label><textarea id="bulk" name="bulk" rows="8"${wrong(error && bulk)} required maxlength="60000" placeholder="${shop.currency === 'ETB' || shop.timezone === 'Africa/Addis_Ababa' ? T('Delivery: We deliver in the city in 1 to 2 days for 150 birr.') : T('Delivery: We deliver in the city in 1 to 2 days for $5.')}&#10;${T('Returns: You can return unused items within 7 days.')}">${bulk}</textarea></div><button>Add all</button></form></details></div></div>` }, status);
  };
  router.get('/app/s/:shop/facts', (ctx) => factsPage(ctx, own(ctx)));
  // Whether there is room is looked at and used up in one go, however many tries come at once.
  const inTurn = (run) => (ctx) => app.inTurn(Number(ctx.params.shop), () => run(ctx));
  router.post('/app/s/:shop/facts', inTurn(async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), draft = { topic: text(f, 'topic', 120), body: text(f, 'body', 1500) };
    const error = !draft.topic || !draft.body ? T('Please write a subject and a fact.') : roomFor(ctx, shop, draft.topic, draft.body) || await tooLong(shop, [[draft.topic, draft.body]]);
    if (error) return factsPage(ctx, shop, { error, draft }, 422);
    addFact(db, shop, draft.topic, draft.body, app.now());
    return back(shop, 'facts', 'saved');
  }));
  router.post('/app/s/:shop/facts/bulk', inTurn(async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), bulk = text(f, 'bulk', 60000);
    const rows = bulk.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      // ፡ only separates words in older Amharic writing, so it counts as a colon only when the line has no other.
      const m = /^([^:：፦፥]{1,120})[:：፦፥]-?\s*(.+)$/u.exec(l) || /^([^፡]{1,120})፡-?\s*(.+)$/u.exec(l);
      return m ? { topic: m[1].trim(), body: m[2].trim() } : { bad: l };
    });
    const bad = rows.findIndex((r) => r.bad || !r.topic || !r.body);
    if (!rows.length || bad >= 0) return factsPage(ctx, shop, { error: rows.length ? T`Line ${bad + 1} needs a subject, a colon, then the fact. Nothing was added.` : T('Please write at least one line.'), bulk }, 422);
    const long = rows.findIndex((r) => r.body.length > 1500);
    if (long >= 0) return factsPage(ctx, shop, { error: T`Line ${long + 1} is too long. A fact can have up to 1,500 characters, so split it into two. Nothing was added.`, bulk }, 422);
    const heavy = await tooLong(shop, rows.map((r) => [r.topic, r.body]));
    if (heavy) return factsPage(ctx, shop, { error: T`${heavy} Nothing was added.`, bulk }, 422);
    // All or nothing, so a half-added list never has to be sorted out by hand.
    let error = '';
    try {
      db.tx(() => {
        for (const r of rows) {
          error = roomFor(ctx, shop, r.topic, r.body);
          if (error) throw new Error('full');
          addFact(db, shop, r.topic, r.body, app.now());
        }
      });
    } catch (e) { if (!error) throw e; }
    return error ? factsPage(ctx, shop, { error: T`${error} Nothing was added.`, bulk }, 422) : back(shop, 'facts', 'saved');
  }));
  const editFact = (ctx, shop, f, error, status) => show(ctx, { title: T('Change a fact'), shop, tab: 'facts', body: html`<h1>Change a fact</h1>${note('bad', error)}<div class="mid card">${factForm(ctx, shop, f, `/app/s/${shop.id}/facts/${f.id}`, T('Save'), error)}<p><a href="/app/s/${shop.id}/facts">Back to facts</a></p></div>` }, status);
  router.get('/app/s/:shop/facts/:id', (ctx) => { const shop = own(ctx), f = row('facts', ctx.params.id, shop.id); return f.kind_id ? toProduct(shop, f) : editFact(ctx, shop, f); });
  router.post('/app/s/:shop/facts/:id', inTurn(async (ctx) => {
    const shop = own(ctx), old = row('facts', ctx.params.id, shop.id), f = await ctx.form(), v = { id: old.id, topic: text(f, 'topic', 120), body: text(f, 'body', 1500) };
    if (old.kind_id) return toProduct(shop, old);
    const error = !v.topic || !v.body ? T('Please write a subject and a fact.') : roomFor(ctx, shop, v.topic, v.body, old) || (Buffer.byteLength(v.topic + v.body) > Buffer.byteLength(old.topic + old.body) ? await tooLong(shop, [[v.topic, v.body]], old.id) : '');
    if (error) return editFact(ctx, shop, v, error, 422);
    changeFact(db, shop, old, v.topic, v.body, app.now());
    return back(shop, 'facts', 'saved');
  }));
  router.get('/app/s/:shop/facts/:id/clear', (ctx) => {
    const shop = own(ctx), f = row('facts', ctx.params.id, shop.id), list = choices(f, shop, true);
    return show(ctx, { title: T('Which time is it?'), shop, tab: 'facts', body: html`<h1>Which time is it?</h1><div class="mid card"><p class="body"><b>${f.topic}</b><br>${f.body}</p><p>Pick what a customer should be told.</p>${list.length ? pickForm(ctx, shop, f, list, true) : html`<p>There is only one way to read it. <a href="/app/s/${shop.id}/facts/${f.id}">Change the fact</a> if it is wrong.</p>`}<p><a href="/app/s/${shop.id}/facts">Back to facts</a></p></div>` });
  });
  router.post('/app/s/:shop/facts/:id/clear', inTurn(async (ctx) => {
    const shop = own(ctx), f = row('facts', ctx.params.id, shop.id), v = await ctx.form();
    return back(shop, 'facts', chooseReading(db, shop, f, v.get('pick'), v.get('again') === 'yes') ? 'clear' : 'notclear');
  }));
  const noFact = (ctx, shop, f) => app.undo.remove(ctx, shop, 'fact', f, () => db.run('DELETE FROM facts WHERE id=?', f.id), { name: f.topic, to: `/app/s/${shop.id}/facts${stay(ctx)}${stay(ctx) ? '&' : '?'}p=${f.id}#f${f.id}`, room: async () => roomFor(ctx, shop, f.topic, f.body) || tooLong(shop, [[f.topic, f.body]]) });
  router.post('/app/s/:shop/facts/:id/keep', inTurn(async (ctx) => {
    const shop = own(ctx), f = row('facts', ctx.params.id, shop.id), other = row('facts', (await ctx.form()).get('other'), shop.id);
    if (other.kind_id && other.id !== f.id) return toProduct(shop, other);
    return back(shop, 'facts', other.id === f.id ? 'saved' : `savedone&undo=${noFact(ctx, shop, other)}`);
  }));
  router.post('/app/s/:shop/facts/:id/both', async (ctx) => {
    const shop = own(ctx), f = row('facts', ctx.params.id, shop.id), other = row('facts', (await ctx.form()).get('other'), shop.id), [a, b] = [f.id, other.id].sort((x, y) => x - y);
    if (a !== b) db.run('INSERT INTO pairs(a,b,ok_at,at) VALUES(?,?,?,?) ON CONFLICT(a,b) DO UPDATE SET ok_at=excluded.ok_at', a, b, app.now(), app.now());
    return back(shop, 'facts', 'saved');
  });
  router.post('/app/s/:shop/facts/:id/still', async (ctx) => {
    const shop = own(ctx), f = row('facts', ctx.params.id, shop.id);
    await ctx.form();
    db.run('UPDATE facts SET checked_at=? WHERE id=?', app.now(), f.id);
    return back(shop, 'facts', 'saved');
  });
  router.post('/app/s/:shop/facts/:id/delete', inTurn(async (ctx) => {
    const shop = own(ctx), f = row('facts', ctx.params.id, shop.id);
    await ctx.form();
    if (f.kind_id) return toProduct(shop, f);
    return back(shop, `facts${stay(ctx)}`, `deleted&undo=${noFact(ctx, shop, f)}`);
  }));
  // Turns a fact into a draft post. The AI's words are checked against the fact, and the fact itself is used if they fail.
  router.post('/app/s/:shop/facts/:id/post', async (ctx) => {
    const shop = own(ctx), fact = row('facts', ctx.params.id, shop.id), now = app.now();
    await ctx.form();
    let body = fact.body;
    if (db.get("SELECT count(*) n FROM posts WHERE shop_id=? AND status IN ('draft','planned')", shop.id).n > 497) throw new HttpError(422, 'You have 500 drafts and planned posts. Delete some first.');
    if (!app.limiter.ok(`helper:${ctx.account.id}`, 20, 3600000)) throw new HttpError(429, 'That is a lot in one hour. Please wait a while, then try again.');
    if (!stopToday(db, config, ctx.account, now) && take(db, ctx.account, 'answers', now)) {
      try {
        const r = await app.ai.post({ shop, fact: clearFact(fact, shop), language: shop.language === 'auto' ? 'the same language as the fact' : STRINGS[shop.language].name, note: '' });
        addCost(db, ctx.account.id, r.cost, now);
        body = checkPost(r.data.post, [fact], shop) || body;
      } catch (e) { addCost(db, ctx.account.id, e.cost || 0, now, true); if (!e.byQuestion) giveBack(db, ctx.account.id, 'answers', now); app.alerts.ai(e); app.log('ai_failed', { shop: shop.id, error: String(e.message).slice(0, 200) }); }
    }
    const id = posts.save(shop, null, { text: body, photo: null, channels: db.all('SELECT id FROM channels WHERE shop_id=? AND removed_at IS NULL', shop.id).map((c) => c.id), due: undefined });
    return back(shop, `posts/${id}`, 'draft');
  });

  extraRoutes(app, router, { own, row, show, back, text, plan, planNote, roomFor, tooLong, inTurn, channelsOf, n });
  router.post('/app/undo', async (ctx) => {
    const account = ctx.need(), f = await ctx.form(), r = await app.undo.back(String(f.get('key') || ''), account.id), at = /^\/app\/s\/\d{1,15}\/[a-z]{1,20}$/.exec(f.get('at') || '')?.[0], [to, part] = (r.to || at || '/app').split('#');
    return redirect(`${to}${to.includes('?') ? '&' : '?'}ok=${r.ok}${part && r.ok === 'undone' ? `#${part}` : ''}`);
  });
  phoneRoutes(app, router, { show, text });
  shopPageRoutes(app, router, { own, show, back, text });
  truthRoutes(app, router, { own });
  bookingRoutes(app, router, { own, show, back });
  holidayRoutes(app, router, { own, show, back, text, roomFor, tooLong, inTurn });
  getPaidRoutes(app, router, { own, show, back, roomFor, tooLong });
  customerRoutes(app, router, { own, show, back, text });
  shoppingRoutes(app, router, { own, row, show, back, text, plan, planNote, tooLong, inTurn, n });

  // ---- Try it
  const tryPage = (ctx, shop, r, q = '') => show(ctx, { title: T('Try it'), shop, tab: 'try', body: html`${head('Try it', "Ask what a customer would ask. Each try uses one of this month's answers. Customers don't see it.")}${planNote(ctx)}${app.ai.name === 'standin' && html`<div class="note warn"><p>No AI is connected. Simple word matching stands in for it, so these answers don't show what the real chat can do.</p></div>`}
<form class="mid card" method="post" action="/app/s/${shop.id}/try" data-wait="Looking for the answer…">${csrf(ctx)}<div class="field"><label for="q">Question</label><input id="q" name="q" required maxlength="500" value="${q}" autocomplete="off"></div><button class="go">Ask</button></form>
${r && answerPart(shop, r, q)}` });
  // An answer with the facts behind it, or in plain words why it went to the owner.
  const answerPart = (shop, r, q) => html`<h2 class="after" data-said>Answer</h2><div class="talk"><div class="visitor" dir="auto"${tongue(q)}>${q}</div><div class="${r.status}" dir="auto" lang="${r.lang}">${r.text}</div></div>
${r.used.length > 0 && html`<h3>${r.reason === 'disagree' ? T('These two disagree') : T('It used')}</h3><ul class="items">${r.used.map((f) => html`<li><b>${f.topic}</b><p class="body">${f.body}</p><a href="/app/s/${shop.id}/facts/${f.id}">Change this fact</a></li>`)}</ul>`}
${r.status === 'passed' && html`<h3>Why it went to you</h3><p>${plainWhy(r.reason, r.why) || `${T(REASONS[r.reason] || r.reason)}${dot()}`}</p><p><a class="btn" href="${NO_FACT.has(r.reason) ? (PLAN.has(r.reason) ? '/app/billing' : `/app/s/${shop.id}/questions`) : `/app/s/${shop.id}/facts`}">${NO_FACT.has(r.reason) ? (PLAN.has(r.reason) ? T('See your plan') : T('Open questions')) : r.reason === 'unknown' ? T('Add a fact') : T('Open facts')}</a></p>`}`;
  router.get('/app/s/:shop/try', (ctx) => tryPage(ctx, own(ctx)));
  router.post('/app/s/:shop/try', async (ctx) => {
    const shop = own(ctx), q = text(await ctx.form(), 'q', 500).replace(/\n/g, ' ');
    if (!q) return back(shop, 'try');
    if (!app.limiter.ok(`try:${shop.id}`, 20, 60000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    return tryPage(ctx, shop, await tryOnce(app, shop, q), q);
  });
  pathRoutes(app, router, { own, show, back, text, planNote, answerPart });

  // ---- Questions
  // Reasons that say nothing about the facts. A fact made of such a question would only stand there twice.
  const PLAN = new Set(['allowance', 'ended']), NO_FACT = new Set([...PLAN, 'day', 'budget', 'kept', 'ai_down', 'busy', 'unverified']);
  router.get('/app/s/:shop/questions', (ctx) => questionsPage(ctx, own(ctx)));
  // What was typed is shown again when something is wrong with it.
  const questionsPage = (ctx, shop, v = {}, error = '', status) => {
    const now = app.now(), opened = Number(ctx.query.get('open')) || 0;
    const open = db.all("SELECT q.*, (SELECT count(*) FROM askers a JOIN chats c ON c.id=a.chat_id WHERE a.question_id=q.id AND c.contact IS NOT NULL) mails FROM questions q WHERE shop_id=? AND status='open' ORDER BY (q.id=?) DESC, times DESC, id DESC LIMIT 100", shop.id, opened);
    const done = db.all("SELECT * FROM questions WHERE shop_id=? AND status='answered' ORDER BY closed_at DESC LIMIT 20", shop.id);
    return show(ctx, { title: T('Questions'), shop, tab: 'questions', body: html`${head('Questions for you', 'Reply once. The customer sees your reply in the chat, and it can become a fact.')}${planNote(ctx)}${note('bad', error)}
${open.length ? html`<h2 class="sr">Waiting</h2><ul class="items">${open.map((q, i) => [q, i, app.orders.askedBy(q)]).map(([q, i, has]) => html`<li id="q${q.id}"><h3 dir="auto"${tongue(q.body)}>${q.body}</h3><p class="soft small">${[`${T(REASONS[q.reason] || q.reason)}${dot()}`, q.times > 1 && T`Asked ${q.times} times.`, T`First asked ${ago(q.created_at, now)}.`, q.mails > 0 && N(q.mails, 'One person wants the reply by email.', '{1} people want the reply by email.')].filter(Boolean).join(' ')}${q.chat_id ? html` <a href="/app/s/${shop.id}/chats/${q.chat_id}"${named('See the chat', q.body)}>See the chat</a>` : ''}</p>
${has.map((o) => html`<p class="note small">${T`This customer has request ${o.number}, ${stateOf(o).toLowerCase()}.`} <a href="/app/s/${shop.id}/requests?show=${{ new: 'new', confirmed: 'confirmed' }[o.status] || 'finished'}&did=${o.id}#r${o.id}"${named('Open it', T`Request ${o.number}`)}>${T('Open it')}</a></p>`)}${q.wrong_answer && html`<div class="note bad"><p><b>The chat said:</b> ${q.wrong_answer}</p><p>If it is wrong, <a href="/app/s/${shop.id}/facts">fix the fact</a> as well.</p></div>`}
<details class="answer" name="answer"${(v.id ? v.id === q.id : opened ? opened === q.id : i === 0) ? raw(' open') : ''}><summary>${icon('edit')}<span>Reply<span class="sr">: ${q.body.slice(0, 120)}</span></span></summary><form class="mid" method="post" action="/app/s/${shop.id}/questions/${q.id}">${csrf(ctx)}<label for="r${q.id}">${T('Your reply')}<span class="sr"> <span${tongue(q.body)}>${q.body.slice(0, 120)}</span></span></label><textarea id="r${q.id}" name="reply" required maxlength="1500"${wrong(error && v.id === q.id && !v.about)}>${v.id === q.id ? v.reply : ''}</textarea>
<div class="field"></div>${q.reason === 'wrong' ? '' : html`<label class="check"><input type="checkbox" name="learn" value="yes"${(v.id === q.id ? v.learn : !NO_FACT.has(q.reason) && !has.some((o) => o.about) && !ownMatter(q.body)) ? raw(' checked') : ''}><span>Save it as a fact. The chat then tells it to every customer who asks</span></label><div class="field"><label for="t${q.id}">${T('Subject of the fact')}<span class="sr"> <span${tongue(q.body)}>${q.body.slice(0, 120)}</span></span></label><input id="t${q.id}" name="topic" maxlength="120"${wrong(error && v.id === q.id && v.about)} value="${v.id === q.id ? v.topic : q.body.slice(0, 120)}"></div>`}
<div class="row"><button class="go"${named('Send reply', q.body)}>Send reply</button></div></form></details><form method="post" action="/app/s/${shop.id}/questions/${q.id}/dismiss" data-confirm="Remove this question? The customer gets no reply.">${csrf(ctx)}<button class="plain"${named('Remove without a reply', q.body)}>Remove without a reply</button></form></li>`)}</ul>` : empty('check', 'Nothing is waiting for you.', 'When the chat does not know something, the question comes here.')}
${done.length > 0 && html`<h2>Answered lately</h2><ul class="items">${done.map((q) => html`<li><b dir="auto"${tongue(q.body)}>${q.body}</b><p class="body" dir="auto"${tongue(q.reply)}>${q.reply}</p></li>`)}</ul>`}` }, status);
  };
  // Somebody answered it on another device, or in Telegram. What was typed isn't lost.
  const tooLate = (ctx, shop, reply) => questionsPage(ctx, shop, {}, T`That question was already answered or removed, so your reply was not sent. You wrote: ${reply}`, 409);
  router.post('/app/s/:shop/questions/:id', inTurn(async (ctx) => {
    const shop = own(ctx), q = row('questions', ctx.params.id, shop.id), f = await ctx.form();
    if (q.status !== 'open') return tooLate(ctx, shop, text(f, 'reply', 1500));
    const reply = text(f, 'reply', 1500), named = text(f, 'topic', 120), theirs = q.body.slice(0, 120), topic = !named || named === theirs.trim() ? asked(theirs) : named, learn = f.get('learn') === 'yes';
    const again = (error, about = false) => questionsPage(ctx, shop, { id: q.id, reply, topic: named, learn, about }, `${error} ${T`The question: ${q.body.slice(0, 120)}`}`, 422);
    if (!reply) return again(T('Please write a reply first.'));
    if (learn) { const error = roomFor(ctx, shop, topic, reply) || await tooLong(shop, [[topic, reply]]); if (error) return again(T`${error} To reply without saving a fact, untick the box.`, true); }
    const { held, late } = replyToQuestion(app, shop, ctx.account, q, reply, { topic, learn });
    if (late) return tooLate(ctx, shop, reply);
    return back(shop, 'questions', held ? 'held' : learn ? (shop.chat_on && plan(ctx).active ? 'learned' : 'learnedoff') : 'replied');
  }));
  router.post('/app/s/:shop/questions/:id/dismiss', async (ctx) => {
    const shop = own(ctx), q = row('questions', ctx.params.id, shop.id);
    await ctx.form();
    const key = app.undo.remove(ctx, shop, 'question', q, () => db.run("UPDATE questions SET status='dismissed', closed_at=? WHERE id=? AND status='open'", app.now(), q.id).changes > 0, { name: q.body, to: `/app/s/${shop.id}/questions#q${q.id}` });
    return back(shop, 'questions', key ? `dismissed&undo=${key}` : 'dismissed');
  });

  // ---- Chats
  const ONLY = { passed: " AND EXISTS(SELECT 1 FROM messages WHERE chat_id=c.id AND status='passed')", wrong: ' AND EXISTS(SELECT 1 FROM messages WHERE chat_id=c.id AND helpful=0)', request: ' AND EXISTS(SELECT 1 FROM orders WHERE chat_id=c.id)', reply: ' AND contact IS NOT NULL' };
  // Goes through the chats in small steps, the newest first, so that everybody else is served in between.
  const looking = new Set();
  const findChats = async (shop, words, only) => {
    if (!words.length) return db.all(`SELECT id FROM chats c WHERE shop_id=? AND is_test=0${ONLY[only] || ''} ORDER BY last_at DESC, id DESC`, shop.id).map((c) => c.id);
    if (looking.has(shop.id)) throw new HttpError(429, 'Please wait a minute, then try again.');
    looking.add(shop.id);
    try {
      const all = db.all(`SELECT id FROM chats c WHERE shop_id=? AND is_test=0${ONLY[only] || ''} ORDER BY last_at DESC, id DESC`, shop.id), hits = [];
      for (let i = 0; i < all.length && !app.closing; i += 100) {
        const said = new Map(); for (const m of db.all(`SELECT chat_id id, body FROM messages WHERE role!='order' AND chat_id IN (${all.slice(i, i + 100).map((c) => c.id).join(',')})`)) said.set(m.id, `${said.get(m.id) || ''} ${m.body}`);
        hits.push(...(await sift(all.slice(i, i + 100), ({ id }) => said.get(id)?.length || 0, ({ id }) => said.has(id) && has(words, said.get(id)), () => app.closing)).map((c) => c.id));
        await new Promise((r) => { setImmediate(r); });
      }
      return hits;
    } finally { looking.delete(shop.id); }
  };
  router.get('/app/s/:shop/chats', async (ctx) => {
    const shop = own(ctx), at = Math.max(0, Math.min(1000, parseInt(ctx.query.get('page'), 10) || 0)), base = `/app/s/${shop.id}/chats`;
    const picks = [['passed', T('With a question that came to you')], ['wrong', T('Marked as wrong')], ['request', T('With a request')], ['reply', T('Wants a reply by email')]], s = sought(ctx, picks), words = wordsOf(s.q);
    if (s.on && !app.limiter.ok(`find:${shop.id}`, 20, 60000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    const hits = s.on ? await findChats(shop, words, s.only) : [], ids = hits.slice(at * 30, at * 30 + 31).join(',');
    const all = db.all(`SELECT c.*, (SELECT body FROM messages WHERE chat_id=c.id AND role='visitor' ORDER BY id LIMIT 1) first, (SELECT count(*) FROM messages WHERE chat_id=c.id AND role='visitor') asked, (SELECT count(*) FROM orders WHERE chat_id=c.id) orders FROM chats c WHERE ${s.on ? `shop_id=? AND id IN (${ids})` : 'shop_id=? AND is_test=0'} ORDER BY last_at DESC, id DESC LIMIT 31 OFFSET ?`, shop.id, s.on ? 0 : at * 30);
    return show(ctx, { title: T('Chats'), shop, tab: 'chats', body: html`${head('Chats', T`Read what customers asked and what the chat said. Chats are deleted ${config.chatRetentionDays} days after their last message.`)}${(all.length > FEW || at > 0 || s.on) && finder(base, s, picks, T('Search the chats'), hits.length)}${all.length ? html`<ul class="items">${all.slice(0, 30).map((c) => html`<li><a class="whole" href="/app/s/${shop.id}/chats/${c.id}${queryOf({ q: s.q, only: s.only })}"><span><b dir="auto"${c.first ? tongue(c.first) : ''}>${c.first || (c.orders ? T('A request, without a question') : T('Empty chat'))}</b><br><span class="soft small">${showTime(c.last_at, shop.timezone)}${(c.asked > 0 || !c.orders) && html`, ${N(c.asked, '{1} question', '{1} questions')}`}${c.orders > 0 && html`, ${N(c.orders, '{1} request', '{1} requests')}`}</span></span>${icon('arrow')}</a></li>`)}</ul><div class="row">${at > 0 && html`<a class="btn" href="${base}${queryOf({ q: s.q, only: s.only, page: at - 1 })}">Newer</a>`}${all.length > 30 && html`<a class="btn" href="${base}${queryOf({ q: s.q, only: s.only, page: at + 1 })}">Older</a>`}</div>` : s.on ? '' : empty('chats', 'No chats yet.', 'As soon as a customer asks something, you can read it here.', html`<a class="btn" href="/app/s/${shop.id}/install">Share the chat</a>`)}` });
  });
  router.get('/app/s/:shop/chats/:id', (ctx) => {
    const shop = own(ctx), c = row('chats', ctx.params.id, shop.id);
    const facts = new Map(db.all('SELECT id, topic, body FROM facts WHERE shop_id=?', shop.id).map((f) => [f.id, f]));
    return show(ctx, { title: T('Chat'), shop, tab: 'chats', body: html`<h1>Chat</h1><p class="soft">${showTime(c.created_at, shop.timezone)} (${zoneName(shop.timezone)})${c.contact ? `. ${T`Wants replies at ${c.contact}`}` : ''}</p><div class="talk">${db.all('SELECT * FROM messages WHERE chat_id=? ORDER BY id', c.id).map((m) => {
      const ids = JSON.parse(m.fact_ids || '[]'), used = ids.map((i) => facts.get(i)).filter(Boolean), [reason, ...why] = (m.why || '').split('|'), told = reason ? plainWhy(reason, why.join('|')) || `${T(REASONS[reason] || reason)}${dot()}` : '';
      return html`<div class="${m.role} ${m.status || ''}" dir="auto"${tongue(m.body)}><span class="sr" lang="${pageLang()}">${m.role === 'visitor' ? T('Customer:') : m.role === 'owner' ? T('Your reply:') : T('Chat:')} </span>${m.body}${used.length > 0 && html`<details class="from"><summary>${T('From')} ${used.map((f) => f.topic).join(' · ')}</summary>${used.map((f) => html`<p class="body" dir="auto">${f.body}</p><a href="/app/s/${shop.id}/facts/${f.id}">Change this fact</a>`)}</details>`}${ids.length > used.length && html`<small>It used a fact that was deleted since.</small>`}${told && html`<small>${told}</small>`}${m.helpful === 0 && html`<small><b>The visitor said this was wrong</b></small>`}${m.helpful === 1 && html`<small>The visitor said this was right</small>`}</div>`;
    })}</div><form method="post" action="/app/s/${shop.id}/chats/${c.id}/delete${stay(ctx)}" data-confirm="Delete this chat? The name, phone number and place in its requests are deleted too.">${csrf(ctx)}<button class="plain danger">Delete this chat</button></form><p><a href="/app/s/${shop.id}/chats${stay(ctx)}">Back to the chats</a></p>` });
  });
  router.post('/app/s/:shop/chats/:id/delete', async (ctx) => {
    const shop = own(ctx), c = row('chats', ctx.params.id, shop.id);
    await ctx.form();
    const key = app.undo.remove(ctx, shop, 'chat', c, () => db.tx(() => {
      // Its open questions go too, unless someone else asked the same.
      db.run('DELETE FROM questions WHERE id IN (SELECT question_id FROM askers WHERE chat_id=?) AND (SELECT count(*) FROM askers WHERE question_id=questions.id)=1', c.id);
      // So do the name, number and place in its requests. What was ordered stays for the report.
      app.orders.forget('chat_id=?', c.id);
      db.run('DELETE FROM chats WHERE id=?', c.id);
    }), { to: `/app/s/${shop.id}/chats/${c.id}${stay(ctx)}`, list: `/app/s/${shop.id}/chats${stay(ctx)}` });
    return back(shop, `chats${stay(ctx)}`, `deleted&undo=${key}`);
  });

  // ---- Report
  router.get('/app/s/:shop/report', (ctx) => {
    if (!app.limiter.ok(`report:${own(ctx).id}`, 30, 60000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    // Chats are kept for a while only. A time that they no longer cover is not offered, and nothing is compared with days that are gone.
    const shop = own(ctx), spans = SPANS.filter((d) => d === 7 || d <= config.chatRetentionDays), days = spans.find((d) => String(d) === ctx.query.get('days')) || 7, r = report(db, shop, app.now(), days), w = r.now, b = days * 2 <= config.chatRetentionDays && shop.created_at <= app.now() - 2 * days * 86400000 ? r.before : null;
    const o = app.orders.numbers(shop.id, app.now() - days * 86400000, app.now()), money = (list) => list.map((x) => showPrice(x.total, x.currency, pageLang())).join(' + ');
    const from = app.now() - days * 86400000, m = app.worth.money(shop.id, from, app.now()), closedN = app.worth.whileClosed(shop, from, app.now()), miss = app.worth.missed(shop, from, app.now()), times = (q) => q.times > 1 && html` <span class="soft">(${N(q.times, '{1} time', '{1} times')})</span>`;
    const was = (k) => b && html`<br><span class="soft small">${days === 7 ? T`${n(b[k])} the week before` : T`${n(b[k])} in the ${days} days before`}</span>`;
    return show(ctx, { title: T('Report'), shop, tab: 'report', body: html`${head('Report', T`Your last ${days} days`)}<nav class="seg" aria-label="How many days">${spans.map((d) => html`<a href="/app/s/${shop.id}/report?days=${d}"${d === days ? raw(' aria-current="page"') : ''}>${T`${d} days`}</a>`)}</nav><div class="nums"><div><b>${n(w.asked)}</b>${N(w.asked, 'question', 'questions')}${was('asked')}</div><div><b>${n(w.answered)}</b>answered${was('answered')}</div><div><b>${n(w.passed)}</b>passed to you${was('passed')}</div><div><b>${n(w.wrong)}</b>marked wrong${was('wrong')}</div></div>${closedN > 0 ? html`<p><b>${N(closedN, 'One of the answers came while you were closed.', '{1} of the answers came while you were closed.')}</b></p>` : closedN === null && w.answered > 0 && html`<p class="soft small">${T('Write your opening hours, and you also see here how many questions the chat answered while you were closed.')} <a href="/app/s/${shop.id}/page">${T('Your page')}</a></p>`}
<div class="two"><div class="card"><h2>Asked about most</h2>${r.top.length ? html`<ul class="bars">${r.top.map((x) => html`<li><label for="b${x.fact.id}">${x.fact.topic}: ${N(x.times, '{1} time', '{1} times')}</label><progress id="b${x.fact.id}" max="${r.top[0].times}" value="${x.times}"></progress><form method="post" action="/app/s/${shop.id}/facts/${x.fact.id}/post">${csrf(ctx)}<button class="plain"${named('Make a post', x.fact.topic)}>Make a post</button></form></li>`)}</ul>` : html`<p class="soft">Nothing yet. This fills up as customers ask.</p>`}</div>
${(m.requests > 0 || o.all > 0 || m.paidCount > 0 || modesOf(shop).length > 0) && html`<div class="card"><h2>${T`Requests in these ${days} days`}</h2>${o.all || m.paidCount ? html`<div class="stats">${stat(m.requests, N(m.requests, 'request', 'requests'), m.asked.length > 0 && T`worth ${money(m.asked)}`)}${stat(m.paidCount, 'marked as paid', money(m.paid))}${stat(o.waiting, 'waiting for you')}${stat(o.confirmed, 'confirmed')}${stat(o.done, 'done')}${o.cancelled > 0 && stat(o.cancelled, 'cancelled')}${o.missed > 0 && stat(o.missed, 'did not come')}</div>${o.asked > 0 && html`<p>${N(o.asked, 'One request came after a question in the chat.', '{1} requests came after a question in the chat.')}</p>`}<p class="soft small">${m.priced < m.requests ? T('The worth counts only requests with a price, without the cancelled ones.') : T('The worth is without the cancelled ones.')} ${T('Paid is what you marked as paid yourself. The app can\'t see your account.')}${m.paidOpen > 0 && html` ${N(m.paidOpen, 'One of them has no amount.', '{1} of them have no amount.')}`}</p>` : html`<p class="soft">No requests in these days.</p>`}<a class="btn" href="/app/s/${shop.id}/requests">See the requests</a></div>`}</div>
<div class="card" id="missed"><h2>${T('What customers wanted and did not get')}</h2>${miss.sold.length > 0 && html`<h3>${T('Sold out, and asked for')}</h3><ul class="lines">${miss.sold.map((x) => html`<li><b dir="auto">${x.name}</b> <span class="soft">${N(x.times, 'asked for once', 'asked for {1} times')}</span><form method="post" action="/app/s/${shop.id}/products/stock/${x.kind}">${csrf(ctx)}<input type="hidden" name="stock" value="yes"><button${named('It is back', x.name)}>${T('It is back')}</button></form></li>`)}</ul>`}
${miss.wanted.length > 0 && html`<h3>${T('Asked for, and the chat found nothing about it')}</h3><ul class="lines">${miss.wanted.map((q) => html`<li><span dir="auto"${tongue(q.body)}>${q.body}</span>${times(q)}<div class="row"><a class="btn" href="/app/s/${shop.id}/questions?open=${q.id}#q${q.id}"${named('Reply', q.body)}>Reply</a><a class="btn plain" href="/app/s/${shop.id}/products/new?ask=${q.id}"${named('Add a product', q.body)}>Add a product</a></div></li>`)}</ul>`}
${miss.open.length > 0 && html`<h3>${T('Other questions that wait for you')}</h3><ul class="lines">${miss.open.map((q) => html`<li><span dir="auto"${tongue(q.body)}>${q.body}</span>${times(q)}<div class="row"><a class="btn" href="/app/s/${shop.id}/questions?open=${q.id}#q${q.id}"${named('Reply', q.body)}>Reply</a></div></li>`)}</ul>`}
${miss.count > miss.wanted.length + miss.open.length && html`<p><a href="/app/s/${shop.id}/questions">${N(miss.count, 'See the question', 'See all {1} questions')}</a></p>`}${!miss.sold.length && !miss.count && html`<p class="soft">Nothing is waiting.</p>`}</div>` });
  });

  // ---- Add to website
  router.get('/app/s/:shop/install', (ctx) => {
    const shop = own(ctx), domains = JSON.parse(shop.domains), line = `<script src="${config.baseUrl}/widget.js" data-shop="${shop.key}" async></script>`;
    return show(ctx, { title: T('Share the chat'), shop, tab: 'install', body: html`<h1>Share the chat</h1>${planNote(ctx)}${closed(shop, app.pages.isOn(shop.id))}${shop.seen_at ? note('good', T`It works. The chat was last opened on ${shop.seen_origin}, ${ago(shop.seen_at, app.now())}.`) : ''}
<div class="card"><h2>${icon('web')} On your website</h2><h3>1. Check your website's address</h3><p>${domains.length ? html`The chat works on <b>${listed(domains)}</b>. <a href="/app/s/${shop.id}/settings">Change this</a>` : html`You haven't added a website yet. <a href="/app/s/${shop.id}/settings">Add it in Settings</a> first, or use the link below.`}</p>
<h3>2. Paste this line</h3><p>Put it just above <code>&lt;/body&gt;</code>, or in your site builder's box for custom code.</p><pre id="line">${line}</pre><button type="button" class="go" data-copy="#line">Copy the line</button>
<p class="after">Need help with WordPress or Shopify? <a href="/guides/website">Read the guide</a></p></div>
<div class="card"><h2>${icon('share')} No website, or a real shop?</h2><p>Share this link in your Telegram, Instagram or Facebook profile.</p><p>${app.pages.isOn(shop.id) ? html`It opens your page, with your chat on it. <a href="/app/s/${shop.id}/page">Change your page</a>` : html`It opens a page with only your chat. You can also have a page with your products, your hours and your place. <a href="/app/s/${shop.id}/page">Make your page</a>`}</p><pre id="link">${config.baseUrl}/c/${shop.key}</pre><div class="row"><button type="button" data-copy="#link">Copy the link</button><a class="btn" href="/c/${shop.key}" target="_blank">Open it</a><a class="btn" href="/app/s/${shop.id}/poster">Print a poster</a></div><p>The poster has a code that customers scan with their phone. Put it on your counter, your door or your parcels.</p></div>
<div class="card"><h2>${icon('telegram')} On Telegram</h2><p>Your own Telegram bot can answer customers too.</p><a class="btn" href="/app/s/${shop.id}/telegram">Connect a bot</a></div>` });
  });

  // ---- Settings
  const settingsPage = (ctx, shop, error = '', status) => {
    const p = plan(ctx), sug = JSON.parse(shop.suggestions);
    const box = (name, on, label) => html`<label class="check"><input type="checkbox" name="${name}" value="yes"${on ? raw(' checked') : ''}><span>${T(label)}</span></label>`;
    return show(ctx, { title: T('Settings'), shop, tab: 'settings', body: html`<h1>Settings</h1>${note('bad', error)}<form class="mid" data-cols method="post" action="/app/s/${shop.id}/settings">${csrf(ctx)}<div class="card"><h2>Your shop</h2>
<div class="field"><label for="name">Shop name</label><input id="name" name="name" required maxlength="80" value="${shop.name}"></div>
<div class="field"><label for="domains">Your website addresses <span class="hint">One on each line, such as example.com. The chat box works only on these.</span></label><textarea id="domains" name="domains" rows="3">${JSON.parse(shop.domains).join('\n')}</textarea></div>
<div class="field"><label for="trade">What kind of shop is it?</label>${tradeSelect(shop.trade)}</div>
<div class="field"><label for="timezone">Time zone</label>${zoneSelect(shop.timezone)}</div></div>
<div class="card"><h2>The chat box</h2><div class="field"><label for="language">Language of the chat box <span class="hint">Answers follow the customer's language. This sets the buttons and labels.</span></label>${langSelect(shop.language)}</div>
<div class="field"><label for="welcome">First message <span class="hint">Leave this empty to use our own, in the visitor's language</span></label><input id="welcome" name="welcome" maxlength="300" value="${shop.welcome}"></div>
<div class="field"><label for="suggestions">Questions to suggest <span class="hint">Up to four, one on each line</span></label><textarea id="suggestions" name="suggestions" rows="4">${sug.join('\n')}</textarea></div>
<div class="pair"><div class="field"><label for="color">Color</label><input id="color" name="color" type="color" value="${shop.color}"></div><div class="field"><label for="side">Side of the page</label><select id="side" name="side"><option value="right">Right</option><option value="left"${shop.side === 'left' ? raw(' selected') : ''}>Left</option></select></div><div class="field"><label for="look">Light or dark</label><select id="look" name="look">${[['light', T('Light')], ['auto', T('Like the visitor\'s phone')], ['dark', T('Dark')]].map(([v, label]) => html`<option value="${v}"${shop.look === v ? raw(' selected') : ''}>${label}</option>`)}</select></div></div>
<p><a href="/c/${shop.key}" target="_blank">See your chat</a></p></div>
<div class="card"><h2>Turn on or off</h2>${box('chat_on', shop.chat_on, 'Show the chat to customers')}${box('mail_questions', shop.mail_questions, 'Email me when customers ask something it cannot answer, at most once an hour')}${box('mail_report', shop.mail_report, 'Email me a report each Monday')}${p.hideBadge ? box('show_badge', shop.show_badge, T`Show "${config.appName}" at the bottom of the chat`) : ''}</div>
<button class="go">Save</button></form>
<h2 class="after">Delete this shop</h2><details><summary class="danger">Delete ${shop.name}</summary><form class="narrow" method="post" action="/app/s/${shop.id}/delete">${csrf(ctx)}<p>This deletes its facts, chats, questions, posts and photos for good. The chat box stops working at once.</p><div class="field"><label for="sure">Type the shop's name to confirm</label><input id="sure" name="sure" required autocomplete="off"></div><button class="danger">Delete for good</button></form></details>` }, status);
  };
  router.get('/app/s/:shop/settings', (ctx) => settingsPage(ctx, own(ctx)));
  router.post('/app/s/:shop/settings', async (ctx) => {
    const shop = own(ctx), f = await ctx.form();
    const lines = text(f, 'domains', 4000).split(/[\s,]+/).filter(Boolean), domains = [...new Set(lines.map(cleanDomain))];
    const suggestions = text(f, 'suggestions', 1000).split('\n').map((s) => s.trim().slice(0, 120)).filter(Boolean).slice(0, 4);
    const on = (k) => (f.get(k) === 'yes' ? 1 : 0);
    const v = { name: text(f, 'name', 80), timezone: text(f, 'timezone', 60), language: text(f, 'language', 10), trade: isTrade(f.get('trade')) ? f.get('trade') : shop.trade, welcome: text(f, 'welcome', 300).replace(/\n/g, ' '), color: text(f, 'color', 7).toLowerCase(), side: f.get('side') === 'left' ? 'left' : 'right', look: ['auto', 'dark'].includes(f.get('look')) ? f.get('look') : 'light' };
    const error = !v.name ? T('Please give your shop a name.') : domains.includes('') ? T`"${lines.find((l) => !cleanDomain(l))}" is not a website address. It should look like example.com.` : domains.some(isShared) ? T('One of these is a website that many people share, such as Facebook. The chat can only go on a website of your own.') : domains.length > 10 ? T('You can add up to 10 addresses.') : !validZone(v.timezone) ? T('Please pick a time zone.') : v.language !== 'auto' && !LANGS.includes(v.language) ? T('Please pick a language.') : !/^#[0-9a-f]{6}$/.test(v.color) ? T('Please pick a color.') : '';
    // What was typed is shown again, so nothing has to be written twice.
    if (error) return settingsPage(ctx, { ...shop, ...v, domains: JSON.stringify(lines), suggestions: JSON.stringify(suggestions), language: LANGS.includes(v.language) ? v.language : 'auto', color: /^#[0-9a-f]{6}$/.test(v.color) ? v.color : shop.color, timezone: validZone(v.timezone) ? v.timezone : shop.timezone, ...Object.fromEntries(['chat_on', 'mail_questions', 'mail_report', 'show_badge'].map((k) => [k, on(k)])) }, error, 422);
    app.getpaid.along(shop.id, () => db.run('UPDATE shops SET name=?, domains=?, timezone=?, language=?, trade=?, welcome=?, suggestions=?, color=?, side=?, look=?, chat_on=?, mail_questions=?, mail_report=?, show_badge=? WHERE id=?', v.name, JSON.stringify(domains), v.timezone, v.language, v.trade, v.welcome, JSON.stringify(suggestions), v.color, v.side, v.look, on('chat_on'), on('mail_questions'), on('mail_report'), plan(ctx).hideBadge ? on('show_badge') : 1, shop.id));
    return back(shop, 'settings', 'saved');
  });
  router.post('/app/s/:shop/delete', async (ctx) => {
    const shop = own(ctx), f = await ctx.form();
    if (text(f, 'sure', 80) !== shop.name) return settingsPage(ctx, shop, T('The name you typed does not match, so nothing was deleted.'), 422);
    await app.bots.disconnect(shop);
    db.tx(() => { app.orders.forget('shop_id=?', shop.id); app.waits.forget(shop.id); db.run('DELETE FROM shops WHERE id=?', shop.id); });
    posts.dropShopPhotos(shop.id);
    return redirect('/app?ok=deleted');
  });

  // ---- Posts
  const targetsOf = (id) => db.all('SELECT t.*, c.title, c.kind, c.chat_id FROM targets t JOIN channels c ON c.id=t.channel_id WHERE t.post_id=? ORDER BY t.id', id);
  const chName = (c) => (c.kind === 'reminder' ? T`${NETWORKS[c.chat_id]?.name || c.title} (reminder)` : T`Telegram: ${c.title}`);
  const T_STATUS = later({ waiting: 'Waiting', sending: 'Sending', sent: 'Posted', reminded: 'Reminder emailed', mailing: 'Emailing the reminder', failed: 'Not posted', unsure: 'Check this one', missed: 'Missed' });
  const postItem = (ctx, shop, p) => html`<li><p class="small"><span class="tag ${p.status}">${T(STATUS[p.status])}</span> ${[p.due_at ? (p.status === 'draft' ? T`Idea for ${showTime(p.due_at, shop.timezone)}` : showTime(p.due_at, shop.timezone)) : T('No time picked yet'), p.repeats && ['draft', 'planned'].includes(p.status) && T('every week')].filter(Boolean).join(', ')}</p><p class="body" dir="auto">${p.body.length > 280 ? p.body.slice(0, 280) + '…' : p.body || T('Photo only')}</p><p class="soft small">${targetsOf(p.id).map((t) => chName(t)).join(', ') || T('No place picked yet')}${p.photo ? `. ${T('With a photo')}` : ''}</p><a href="/app/s/${shop.id}/posts/${p.id}"${named(['draft', 'planned'].includes(p.status) ? 'Open and change' : 'Open', p.body || T('Photo only'))}>${['draft', 'planned'].includes(p.status) ? T('Open and change') : T('Open')}</a>${p.status === 'draft' && p.due_at > app.now() && targetsOf(p.id).length > 0 && html` <form class="inline" method="post" action="/app/s/${shop.id}/posts/${p.id}/plan">${csrf(ctx)}<button class="plain"${named('Plan it for then', p.body || T('Photo only'))}>Plan it for then</button></form>`}</li>`;
  router.get('/app/s/:shop/posts', (ctx) => {
    const shop = own(ctx), now = app.now(), q = (where, order, ...a) => db.all(`SELECT * FROM posts WHERE shop_id=? AND ${where} ORDER BY ${order} LIMIT 50`, shop.id, ...a);
    const needs = q("status IN ('failed','unsure','missed','partly')", 'due_at DESC'), next = q("status='planned'", 'due_at'), drafts = q("status='draft'", 'due_at IS NULL, due_at, updated_at DESC'), past = q("status IN ('sent','reminded','mixed')", 'due_at DESC');
    const counts = {}; for (const p of db.all("SELECT due_at FROM posts WHERE shop_id=? AND status='planned' AND due_at<?", shop.id, now + 9 * 86400000)) { const d = localParts(p.due_at, shop.timezone).date; counts[d] = (counts[d] || 0) + 1; }
    const today = localParts(now, shop.timezone).date;
    const days = [...Array(7)].map((_, i) => new Date(Date.parse(today + 'T00:00:00Z') + i * 86400000));
    const u = usageOf(db, ctx.account.id, now), list = (title, items) => items.length > 0 && html`<h2>${T(title)}</h2><ul class="items">${items.map((p) => postItem(ctx, shop, p))}</ul>`;
    return show(ctx, { title: T('Posts'), shop, tab: 'posts', body: html`${head('Posts', 'Plan what your shop says, and when.')}${planNote(ctx)}<div class="row gap"><a class="btn go" href="/app/s/${shop.id}/posts/new">${icon('edit')}Write a post</a><form class="inline" method="post" action="/app/s/${shop.id}/posts/week" data-wait="Writing three ideas…">${csrf(ctx)}<button>${icon('spark')}Give me 3 ideas</button></form><a class="btn" href="/app/s/${shop.id}/channels">${icon('channel')}Channels</a></div>
<div class="days" role="list" aria-label="The next seven days">${days.map((d) => { const k = d.toISOString().slice(0, 10), c = counts[k] || 0; return html`<div role="listitem" class="${c ? 'has' : ''}">${shortWeekday(k)}<b>${d.getUTCDate()}</b>${c ? N(c, '{1} post', '{1} posts') : ''}</div>`; })}</div>
${list('Needs you', needs)}${list('Coming up', next)}${list('Drafts', drafts)}${list('Done', past)}${!needs.length && !next.length && !drafts.length && !past.length && empty('posts', 'No posts yet.', 'Write one, or make one from a fact.')}
<p class="soft small">${n(u.posts)} of ${n(plan(ctx).posts)} posts used this month. A post to two places counts as two. Times are in ${zoneName(shop.timezone)}.</p>` });
  });
  const postForm = (ctx, shop, p, errors = [], status) => {
    // A new post starts at ten tomorrow morning, so there is less to fill in.
    const channels = channelsOf(shop), local = p.due_at ? localParts(p.due_at, shop.timezone) : 'date' in p ? { date: p.date, time: p.time } : { date: localParts(app.now() + 86400000, shop.timezone).date, time: '10:00' };
    const action = `/app/s/${shop.id}/posts/${p.id || 'new'}`;
    return show(ctx, { title: p.id ? T('Change a post') : T('Write a post'), shop, tab: 'posts', body: html`<h1>${p.id ? T('Change this post') : T('Write a post')}</h1>${errors.map((e) => note('bad', e))}${!p.id && html`<details class="panel mid"><summary>Let AI write it for you</summary><form method="post" action="/app/s/${shop.id}/posts/write" data-wait="Writing…">${csrf(ctx)}<div class="field"><label for="idea">What should it say? <span class="hint">In a few words, in the language of the post. It may use your facts, and it adds nothing else.</span></label><textarea id="idea" name="idea" rows="3" required maxlength="600" placeholder="New baskets arrived, tell them about delivery"></textarea></div><button>Write it</button></form></details>`}<form class="mid card" method="post" action="${action}">${csrf(ctx)}
<div class="field"><label for="post-text">Text</label><textarea id="post-text" name="body" rows="8" dir="auto">${p.body || ''}</textarea><span class="hint" id="post-count"></span></div>
<div class="field"><label for="photo-file">Photo <span class="hint">Optional. A JPG, PNG or WebP picture</span></label><input type="hidden" id="photo-name" name="photo" value="${p.photo || ''}"><img class="photo" id="photo-view" alt="The photo in this post"${p.photo ? html` src="/app/s/${shop.id}/photos/${p.photo}"` : raw(' hidden')}><input type="file" id="photo-file" accept="image/jpeg,image/png,image/webp" data-to="/app/s/${shop.id}/photos" data-csrf="${ctx.csrf}"><div class="row"><span class="hint" id="photo-note" role="status"></span><button type="button" class="plain danger" id="photo-drop"${p.photo ? '' : raw(' hidden')}>Remove photo</button></div></div>
<fieldset class="field bare"><legend class="label">Where</legend>${channels.length ? channels.map((c) => html`<label class="check"><input type="checkbox" name="channel" value="${c.id}"${(p.channels || []).includes(c.id) ? raw(' checked') : ''}><span>${chName(c)}</span></label>`) : html`<p>No channels yet. <a href="/app/s/${shop.id}/channels">Connect Telegram or add a reminder</a>. You can save this as a draft first.</p>`}</fieldset>
<div class="pair"><div class="field"><label for="date">Day</label><input id="date" name="date" type="date" value="${local.date}"></div><div class="field"><label for="time">Time</label><input id="time" name="time" type="time" value="${local.time}"></div></div><p class="soft small">Times are in ${zoneName(shop.timezone)}, where it is now ${showClock(app.now(), shop.timezone)}.${pageLang() !== 'en' && shop.timezone === 'Africa/Addis_Ababa' && html` ${T('The field counts from midnight: 10:00 is 4 in the morning in Ethiopian time, and 16:00 is 10 in the afternoon.')}`}</p>
<label class="check"><input type="checkbox" name="weekly" value="yes"${p.repeats === 'week' ? raw(' checked') : ''}><span>Repeat every week at this time</span></label>
<div class="row"><button class="go" name="do" value="plan">Plan this post</button><button name="do" value="now">Post it now</button><button name="do" value="draft">Save as a draft</button></div></form>
${p.id && html`<form method="post" action="/app/s/${shop.id}/posts/${p.id}/delete" data-confirm="Delete this post?">${csrf(ctx)}<button class="plain danger">Delete this post</button></form>`}` }, status);
  };
  router.get('/app/s/:shop/posts/new', (ctx) => { const shop = own(ctx); return postForm(ctx, shop, { channels: channelsOf(shop).map((c) => c.id) }); });
  router.get('/app/s/:shop/posts/:id', (ctx) => {
    const shop = own(ctx), p = row('posts', ctx.params.id, shop.id), ts = targetsOf(p.id);
    if (['draft', 'planned'].includes(p.status) && ts.every((t) => t.status === 'waiting' && !t.attempts)) return postForm(ctx, shop, { ...p, channels: ts.map((t) => t.channel_id) });
    return show(ctx, { title: T('Post'), shop, tab: 'posts', body: html`<h1>Post</h1><p><span class="tag ${p.status}">${T(STATUS[p.status])}</span> ${T`Planned for ${showTime(p.due_at, shop.timezone)}`}</p>${p.photo && html`<img class="photo" alt="The photo in this post" src="/app/s/${shop.id}/photos/${p.photo}"><p class="soft small">Photos are kept for 90 days after a post went out. <a href="/app/s/${shop.id}/photos/${p.photo}" download>Save this photo</a></p>`}<div class="panel mid"><p class="body" id="post-body" dir="auto">${p.body}</p><button type="button" data-copy="#post-body">Copy the text</button></div>
${p.next_id && db.get('SELECT 1 FROM posts WHERE id=?', p.next_id) && html`<p>It repeats every week. <a href="/app/s/${shop.id}/posts/${p.next_id}">See the next one</a></p>`}${p.repeats && !p.next_id && p.status !== 'planned' && html`<p>The weekly repeat has stopped. Press "Try again", or use this post again to start a new one.</p>`}<h2>Where it went</h2><ul class="items">${ts.map((t) => html`<li><b>${chName(t)}</b> <span class="tag ${t.status}">${T(T_STATUS[t.status])}</span>${t.done_at && html`<br><span class="soft small">${showTime(t.done_at, shop.timezone)}</span>`}${t.error && html`<p>${whatWentWrong(t.error)}</p>`}</li>`)}</ul>
<div class="row">${ts.some((t) => ['failed', 'unsure', 'missed'].includes(t.status)) && html`<form method="post" action="/app/s/${shop.id}/posts/${p.id}/retry" data-confirm="Post it again to the places that did not work?">${csrf(ctx)}<button class="go">Try again</button></form>`}<form method="post" action="/app/s/${shop.id}/posts/${p.id}/copy">${csrf(ctx)}<button>Use it again</button></form><form method="post" action="/app/s/${shop.id}/posts/${p.id}/delete" data-confirm="Delete this from your list? It stays in your channel.">${csrf(ctx)}<button class="plain danger">Delete from this list</button></form></div>` });
  });
  const savePost = (withId) => async (ctx) => {
    const shop = own(ctx), old = withId ? row('posts', ctx.params.id, shop.id) : null, f = await ctx.form(), mine = channelsOf(shop).map((c) => c.id);
    const v = { id: old?.id, body: text(f, 'body', 8000), photo: text(f, 'photo', 70) || null, channels: f.getAll('channel').map(Number).filter((c) => mine.includes(c)), date: text(f, 'date', 10), time: text(f, 'time', 5), repeats: f.get('weekly') === 'yes' ? 'week' : null };
    const lost = v.photo && !posts.readPhoto(shop.id, v.photo);
    if (lost) v.photo = null;
    const what = f.get('do'), due = what === 'draft' ? undefined : what === 'now' ? app.now() : v.date && v.time ? localToUtc(v.date, v.time, shop.timezone) : null;
    const errors = posts.problems({ text: v.body, photo: v.photo, channels: v.channels, due });
    if (what === 'plan' && !(v.date && v.time)) errors.splice(errors.indexOf(T('That day or time does not exist. Please pick another.')), 1, T('Pick a day and a time, or press "Post it now".'));
    if (lost) errors.unshift(T('Your photo is no longer here, because the page was open for a long time. Please add it again.'));
    if (!old && db.get("SELECT count(*) n FROM posts WHERE shop_id=? AND status IN ('draft','planned')", shop.id).n >= 500) errors.push(T('You have 500 drafts and planned posts. Delete some first.'));
    if (errors.length) return postForm(ctx, shop, v, errors, 422);
    const id = posts.save(shop, old?.id, { text: v.body, photo: v.photo, channels: v.channels, due, repeats: v.repeats, idea: old?.status === 'draft' && old.due_at && v.date && v.time ? localToUtc(v.date, v.time, shop.timezone) : null });
    if (!id) return back(shop, `posts/${old.id}`, 'nopost');
    if (what === 'now') { setImmediate(() => { if (!app.closed) app.runPosts(); }); return back(shop, `posts/${id}`, 'going'); }
    // A plan that is cancelled, paid until a day, or a trial: a post after that day would not go out.
    const later = due && (ctx.account.plan_status === 'active' && ctx.account.plan_cancels && ctx.account.plan_period_end < due ? { active: false } : entitlement(ctx.account, due));
    return back(shop, 'posts', due === undefined ? 'draft' : later.active ? 'planned' : 'plannedif');
  };
  router.post('/app/s/:shop/posts/new', savePost(false));
  router.post('/app/s/:shop/posts/:id', savePost(true));
  router.post('/app/s/:shop/posts/:id/delete', async (ctx) => {
    const shop = own(ctx), p = row('posts', ctx.params.id, shop.id); await ctx.form();
    const room = () => ['draft', 'planned'].includes(p.status) && db.get("SELECT count(*) n FROM posts WHERE shop_id=? AND status IN ('draft','planned')", shop.id).n >= 500;
    const key = app.undo.remove(ctx, shop, 'post', p, () => posts.remove(shop, p.id), { room, to: `/app/s/${shop.id}/posts`, photo: p.photo, most: photoRoom(plan(ctx).key) });
    return back(shop, 'posts', key === false ? 'nopost' : `deleted&undo=${key}`);
  });
  router.post('/app/s/:shop/posts/:id/retry', async (ctx) => {
    const shop = own(ctx), p = row('posts', ctx.params.id, shop.id);
    await ctx.form();
    if (posts.retry(shop, p.id)) setImmediate(() => { if (!app.closed) app.runPosts(); });
    return back(shop, `posts/${p.id}`, 'retry');
  });
  router.post('/app/s/:shop/posts/:id/copy', async (ctx) => {
    const shop = own(ctx), p = row('posts', ctx.params.id, shop.id);
    await ctx.form();
    return back(shop, `posts/${posts.save(shop, null, { text: p.body, photo: p.photo && posts.readPhoto(shop.id, p.photo) ? p.photo : null, channels: targetsOf(p.id).map((t) => t.channel_id), due: undefined })}`, p.photo && posts.readPhoto(shop.id, p.photo) ? 'draft' : 'again');
  });
  router.post('/app/s/:shop/photos', async (ctx) => {
    const shop = own(ctx);
    ctx.checkCsrf(ctx.req.headers['x-csrf']);
    if (!app.limiter.ok(`photo:${shop.id}`, 60, 3600000)) throw new HttpError(429, 'Too many photos in one hour. Please wait a while.');
    const name = posts.savePhoto(shop.id, await readBody(ctx.req, 8e6 + 1000), photoRoom(plan(ctx).key));
    if (name === '') throw new HttpError(413, 'Your space for photos is full. Delete a few drafts or planned posts with photos.');
    if (!name) throw new HttpError(422, 'Please pick a JPG, PNG or WebP photo.');
    return json({ name });
  });
  router.get('/app/s/:shop/photos/:name', (ctx) => {
    const p = posts.readPhoto(own(ctx).id, ctx.params.name);
    if (!p) throw new HttpError(404, 'That photo is not here.');
    return { status: 200, headers: { 'content-type': p.type, 'cache-control': 'private, max-age=3600' }, body: p.data };
  });

  // ---- Channels
  const channelPage = (ctx, shop, error = '', v = {}, status) => {
    const all = channelsOf(shop), p = plan(ctx), full = all.length >= p.channels;
    return show(ctx, { title: T('Channels'), shop, tab: 'posts', body: html`<p><a href="/app/s/${shop.id}/posts">Back to posts</a></p>${head('Channels', 'The places your posts go to.')}${note('bad', error)}${all.length > 0 && html`<ul class="items">${all.map((c) => html`<li><b>${chName(c)}</b><p class="soft small">${c.kind === 'telegram' ? T`Posts through your bot @${c.bot_name}` : T('We email you the text when it is time')}</p><form method="post" action="/app/s/${shop.id}/channels/${c.id}/delete" data-confirm="Remove this channel? Planned posts will no longer go there.">${csrf(ctx)}<button class="plain danger"${named('Remove', chName(c))}>Remove</button></form></li>`)}</ul>`}
${full ? html`<div class="note"><p>${N(p.channels, 'Your plan allows {1} channel for each shop.', 'Your plan allows {1} channels for each shop.')} <a href="/app/billing">See the plans</a></p></div>` : html`<div class="two"><div class="panel"><h2>Connect Telegram</h2><p>Make a bot with @BotFather, add it to your channel as an administrator, then fill this in. <a href="/guides/telegram">Show me how</a></p><form method="post" action="/app/s/${shop.id}/channels/telegram" data-wait="Connecting…">${csrf(ctx)}${app.bots.get(shop.id) && html`<p>You already connected @${app.bots.get(shop.id).username}. Leave the token empty to use it here too.</p>`}<div class="field"><label for="token">Bot token</label><input id="token" name="token"${app.bots.get(shop.id) ? '' : raw(' required')} maxlength="100" autocomplete="off" spellcheck="false"></div><div class="field"><label for="chat">Channel <span class="hint">Its @name, or its number for a private channel</span></label><input id="chat" name="chat" required maxlength="80" placeholder="@myshop" value="${v.chat || ''}"></div><button class="go">Connect</button></form></div>
<div class="panel"><h2>Other networks</h2><p>We can't post to these for you yet. Add a reminder, and we email you the text at the right time.</p><form method="post" action="/app/s/${shop.id}/channels/reminder">${csrf(ctx)}<div class="field"><label for="network">Network</label><select id="network" name="network">${Object.entries(NETWORKS).filter(([k]) => !all.some((c) => c.kind === 'reminder' && c.chat_id === k)).map(([k, w]) => html`<option value="${k}">${w.name}</option>`)}</select></div><button>Add reminder</button></form><p></p><details><summary>Why not automatic?</summary><ul>${Object.values(NETWORKS).map((w) => html`<li>${T(w.why)}</li>`)}</ul></details></div></div>`}` }, status);
  };
  router.get('/app/s/:shop/channels', (ctx) => channelPage(ctx, own(ctx)));
  router.post('/app/s/:shop/channels/telegram', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), bot = app.bots.get(shop.id), token = text(f, 'token', 100) || (bot ? decrypt(config.secret, bot.token_enc) : '');
    let chat = text(f, 'chat', 80).replace(/^https?:\/\/(?:www\.)?t\.me\//i, '');
    if (/^[a-z]\w{3,}$/i.test(chat)) chat = '@' + chat;
    if (channelsOf(shop).length >= plan(ctx).channels) throw new HttpError(403, 'Your plan has no room for another channel.');
    if (!/^\d{5,15}:[\w-]{30,60}$/.test(token)) return channelPage(ctx, shop, T('That does not look like a bot token. It has numbers, a colon, then letters.'), { chat }, 422);
    if (!/^(@[a-z]\w{3,31}|-\d{5,20})$/i.test(chat)) return channelPage(ctx, shop, T('Please check the channel. It should look like @myshop, or a number that starts with a minus sign.'), { chat }, 422);
    if (!app.limiter.ok(`tg:${ctx.account.id}`, 15, 600000)) throw new HttpError(429, 'Too many tries. Please wait ten minutes.');
    let r;
    try { r = await app.telegram.check(token, chat); } catch (e) {
      if (!(e instanceof TelegramError)) throw e;
      return channelPage(ctx, shop, /^Telegram does not accept this bot token any more\./.test(e.message) ? T('Telegram does not accept this bot token. Copy it again from @BotFather.') : whatWentWrong(e.message), { chat }, 422);
    }
    const same = db.get("SELECT id FROM channels WHERE shop_id=? AND kind='telegram' AND removed_at IS NULL AND chat_id=?", shop.id, r.chatId), enc = encrypt(config.secret, token);
    if (same) db.run('UPDATE channels SET token_enc=?, title=?, bot_name=? WHERE id=?', enc, r.title.slice(0, 100), r.botName, same.id);
    else db.run("INSERT INTO channels(shop_id,kind,title,chat_id,token_enc,bot_name,created_at) VALUES(?,'telegram',?,?,?,?,?)", shop.id, r.title.slice(0, 100), r.chatId, enc, r.botName, app.now());
    return back(shop, 'channels', 'connected');
  });
  router.post('/app/s/:shop/channels/reminder', async (ctx) => {
    const shop = own(ctx), k = text(await ctx.form(), 'network', 20);
    if (!Object.hasOwn(NETWORKS, k)) throw new HttpError(422, 'Please pick a network.');
    if (channelsOf(shop).length >= plan(ctx).channels) throw new HttpError(403, 'Your plan has no room for another channel.');
    if (!db.get("SELECT 1 FROM channels WHERE shop_id=? AND kind='reminder' AND removed_at IS NULL AND chat_id=?", shop.id, k)) db.run("INSERT INTO channels(shop_id,kind,title,chat_id,created_at) VALUES(?,'reminder',?,?,?)", shop.id, NETWORKS[k].name, k, app.now());
    return back(shop, 'channels', 'reminder');
  });
  router.post('/app/s/:shop/channels/:id/delete', async (ctx) => {
    const shop = own(ctx), c = row('channels', ctx.params.id, shop.id);
    await ctx.form();
    if (db.get("SELECT 1 FROM targets WHERE channel_id=? AND status='sending'", c.id)) return back(shop, 'channels', 'sendingnow');
    db.tx(() => {
      const planned = db.all("SELECT DISTINCT p.id FROM posts p JOIN targets t ON t.post_id=p.id WHERE p.status='planned' AND t.channel_id=?", c.id);
      // The channel's name stays with old posts, but its token is wiped and nothing goes there any more.
      db.run("DELETE FROM targets WHERE channel_id=? AND status='waiting'", c.id);
      db.run('UPDATE channels SET removed_at=?, token_enc=NULL WHERE id=?', app.now(), c.id);
      // A planned post with nowhere left to go becomes a draft again.
      for (const p of planned) if (!db.get('SELECT 1 FROM targets WHERE post_id=?', p.id)) db.run("UPDATE posts SET status='draft', due_at=NULL WHERE id=?", p.id); else posts.settle(p.id);
    });
    return back(shop, 'channels', 'deleted');
  });

  // ---- Plan and account
  const priceText = (k, every) => (every === 'year' ? T`$${priceOf(k, every)} a year` : T`$${PLANS[k].price} a month`), everyOf = (x) => (x === 'year' ? 'year' : 'month');
  const bring = (a) => {
    const c = app.invites.counts(a), link = app.invites.link(a);
    return html`<div class="card" id="bring"><h2>Bring another shop, get a free month</h2><p>Send this link to somebody who has a shop. When they have had a paid plan for ${WAIT_DAYS} days, you get one free month.</p><div class="field"><label for="bring-link">Your link</label><input id="bring-link" readonly value="${link}"></div><div class="row"><button type="button" class="btn" data-copy="#bring-link">Copy the link</button></div>
${c.joined > 0 && html`<p>${N(c.joined, '{1} shop signed up with your link.', '{1} shops signed up with your link.')} ${c.soon > 0 && N(c.soon, '{1} of them pays, and its days are counted now.', '{1} of them pay, and their days are counted now.')} ${c.given > 0 && N(c.given, 'You got {1} free month so far.', 'You got {1} free months so far.')}</p>`}<p class="soft small">It has to be a real shop that belongs to somebody else. The rules are on the <a href="/terms">terms page</a>.</p></div>`;
  };
  router.get('/app/billing', async (ctx) => {
    ctx.need();
    if (ctx.query.get('paid') === '1' && ctx.account.plan_status === 'none') ctx.account = await billing.catchUp(ctx.account);
    const a = ctx.account, p = plan(ctx), u = usageOf(db, a.id, app.now()), paying = PAID.includes(a.plan) && a.plan_status !== 'none', ready = billing.ready(), paused = paying && !p.active && !p.handEnds, h = handOf(a, app.now()), paidTo = app.hands.paidUntil(a.id), locked = paidTo - app.now() > 7 * 86400000, free = h && app.hands.running(a.id)?.reason === 'invite', then = app.hands.then(a.id), sold = PAID.filter((k) => app.sale.offered(a).includes(k) || (paying && a.plan === k)), waits = !!app.transfers.waiting(a.id), open = ready && sold.length > 0 && !waits, slip = transferBox(app, a, !open && !locked); // who has just paid is not asked to pay again
    const told = p.key === 'trial' && !a.hand_plan && !a.free && !a.paid_at && p.trialEnds && p.trialEnds - app.now() <= 3 * 86400000 ? trialLines(app, a) : [], trialBox = told.length > 0 && html`<div class="card"><h2>${T('Your free trial in numbers')}</h2>${told.map((x) => html`<p>${x}</p>`)}</div>`;
    return show(ctx, { title: T('Plan'), body: html`<h1>Your plan</h1>${ctx.query.get('paid') === '1' ? note('good', paying ? 'Thank you. Your plan is active.' : 'Thank you. Your plan starts as soon as the payment is confirmed, usually within a minute. Refresh this page to see it.') : ''}${planNote(ctx)}${trialBox}<div class="card">${paused && html`<p><b>${PLANS[a.plan].name}</b>, ${priceText(a.plan, a.plan_every)}. It is paused, because your payment did not go through. The chat passes every question to you until it does.</p><form method="post" action="/app/billing/portal">${csrf(ctx)}<button class="go">Update your card</button></form>`}<p>${!paused && html`<b>${p.ended && (PAID.includes(a.plan) || a.hand_plan) ? T('You have no plan right now') : T(p.name)}</b>${paying && !p.handEnds ? html`, ${priceText(a.plan, a.plan_every)}` : ''}${dot()} `}${paused ? '' : p.handEnds ? (free ? T`This is your free month, until ${showDay(p.handEnds, 'UTC')}. It ends by itself.` : then ? T`It is paid until ${showDay(p.handEnds, 'UTC')}.` : T`It is paid until ${showDay(p.handEnds, 'UTC')}, and then ends by itself.`) : p.trialEnds && (a.hand_plan || PAID.includes(a.plan)) ? '' : p.trialEnds ? (p.active ? T`It ends on ${showDay(p.trialEnds, 'UTC')}. Nothing is charged then.` : T`It ended on ${showDay(p.trialEnds, 'UTC')}.`) : a.plan_cancels ? T`You cancelled it. It works until ${showDay(a.plan_period_end, 'UTC')}.` : a.plan_period_end && !p.pastDue ? T`It renews on ${showDay(a.plan_period_end, 'UTC')}.` : ''}</p>${h && then && html`<p>${T`After that you have ${PLANS[then.plan].name}, until ${showDay(then.ends_at, 'UTC')}.`}</p>`}${h && paying && html`<p class="soft">${p.handEnds ? T`You also pay by card for ${PLANS[a.plan].name}, ${priceText(a.plan, a.plan_every)}.` : T`You also have ${PLANS[h.key].name} until ${showDay(h.until, 'UTC')}, without your card.`}</p>`}
${meter(u.answers, p.answers, 'AI answers used this month')}${meter(u.posts, p.posts, 'Posts used this month')}<p class="soft small">${T('The count starts again on the first day of the month.')} ${p.active && T`In one day, you can use up to ${n(p.day)} answers.`}</p>
${paying && !paused && html`<form class="row" method="post" action="/app/billing/portal">${csrf(ctx)}${a.plan_status === 'past_due' && html`<button class="go">Update your card</button>`}<button>${a.plan_cancels ? T('Keep my plan, invoices and card') : T('Cancel, invoices and card')}</button></form>`}</div>
${slip}${!open && !slip && !p.handEnds && !paying && !(sold.length > 0 && app.paying.ask()) && html`<div class="note"><p>${p.active ? T('Paid plans are not open yet.') : T('Paid plans are not open yet, so there is nothing to pick here for now. Your facts, chats and requests stay as they are.')}</p></div>`}
${ready && billing.status().scope === 'sandbox' && html`<div class="note"><p>Payments are in practice mode. No real money moves.</p></div>`}${open && !paying && locked && html`<div class="note"><p>You paid for this time already. In the last 7 days of it, you can pick a plan here and pay by card.${config.supportEmail && !app.transfers.larger(a) && html` To change your plan before that, write to <a href="mailto:${config.supportEmail}">${config.supportEmail}</a>.`}</p></div>`}${open && !paying && !locked && paidTo > app.now() && html`<div class="note"><p>You can pay by card now. The days you have left are added to it, so you lose nothing.</p></div>`}${open && !paying && !locked && free && html`<div class="note"><p>You can pick a plan now. It starts today, and the rest of your free month ends then.</p></div>`}${!paying && !slip && !a.free && sold.length > 0 && app.paying.ask() && html`<div class="note">${app.paying.ask()}</div>`}${open && !paying && !locked && p.trialEnds && p.active && html`<div class="note"><p>If you pick a plan now, you pay today, and the rest of your free trial ends.</p></div>`}${open && (app.transfers.open && !paying ? html`<h2>${T('Or pay by card')}</h2>` : html`<h2>Plans</h2>`)}${open && planCards(sold, (k) => {
      const year = app.sale.years().includes(k), mine = paying && a.plan === k;
      if (paying && a.plan_cancels) return mine ? html`<p><b class="tag yes">This is your plan</b></p>` : '';
      if (paying) return html`${mine && html`<p><b class="tag yes">This is your plan</b></p>`}${(!mine || a.plan_every === 'year') && app.sale.offered(a).includes(k) && html`<a class="btn" href="/app/billing/change/${k}">${mine ? T('Pay by the month') : T`Change to ${PLANS[k].name}`}</a>`}${year && !(mine && a.plan_every === 'year') && html`<a class="btn plain" href="/app/billing/change/${k}?every=year">${mine ? T('Pay for a year') : T`Change to ${PLANS[k].name} for a year`}</a>`}`;
      if (locked) return p.key === k ? html`<p><b class="tag yes">This is your plan</b></p>` : '';
      return html`<form method="post" action="/app/billing/buy/${k}">${csrf(ctx)}<button class="go">Choose ${PLANS[k].name}</button>${year && html`<button class="plain" name="every" value="year">${T`A year for $${priceOf(k, 'year')}`}</button>`}</form>`;
    }, { now: paying ? a.plan : p.handEnds ? p.key : '', years: app.sale.years() })}
${(open || paying) && app.paying.card() && html`${sentences(app.paying.byCard())}<p class="soft small">${T('Tax may be added when you pay by card.')}</p>`}${paidList(app, a)}${app.invites.can(a) && a.verified_at && bring(a)}` });
  });
  router.post('/app/billing/buy/:plan', async (ctx) => {
    ctx.need();
    // Nobody pays by card while a payment by telebirr or bank waits. They would pay twice.
    if (app.transfers.waiting(ctx.account.id)) return redirect('/app/billing');
    const every = everyOf((await ctx.form()).get('every'));
    // Asks Polar first, so nobody pays twice while the first payment is still on its way here.
    const a = ctx.account.plan_status === 'none' ? await billing.catchUp(ctx.account) : ctx.account;
    if (a.plan_status !== 'none') return redirect('/app/billing');
    // Nobody pays by card for time that is paid already.
    if (app.hands.paidUntil(a.id) - app.now() > 7 * 86400000) return redirect('/app/billing');
    const no = PAID.includes(ctx.params.plan) && tooSmall(a, ctx.params.plan);
    if (no) return show(ctx, { title: T('Plan'), body: html`<h1>That plan is too small</h1>${note('bad', no)}<p><a href="/app/billing">Back to the plans</a></p>` }, 422);
    if (!app.limiter.ok(`buy:${a.id}`, 10, 600000)) throw new HttpError(429, 'Please wait a few minutes, then try again.');
    return redirect(await billing.checkout(a, ctx.params.plan, every));
  });
  const tooSmall = (a, k) => {
    const shops = db.all('SELECT id, name FROM shops WHERE account_id=?', a.id), p = PLANS[k];
    return shops.length > p.shops ? N(p.shops, '{2} includes {1} shop, and you have {3}. Delete some first.', '{2} includes {1} shops, and you have {3}. Delete some first.', p.name, shops.length) : '';
  };
  transferRoutes(app, router, { show, tooSmall });
  // Somebody can change to another plan, and between paying by the month and for a year.
  const cantChange = (a, k, every) => !PAID.includes(k) || !app.sale.canBuy(a, k, every) || a.plan_status === 'none' || (a.plan === k && a.plan_every === every);
  router.get('/app/billing/change/:plan', (ctx) => {
    const a = ctx.need(), k = ctx.params.plan, every = everyOf(ctx.query.get('every'));
    if (cantChange(a, k, every)) return redirect('/app/billing');
    const no = tooSmall(a, k), more = priceOf(k, every) > priceOf(a.plan, a.plan_every);
    return show(ctx, { title: T('Change plan'), body: html`<h1>${a.plan === k ? (every === 'year' ? T('Pay for a year?') : T('Pay by the month?')) : T`Change to ${PLANS[k].name}?`}</h1>${no ? note('bad', no) : html`<p>Now you have ${PLANS[a.plan].name} at ${priceText(a.plan, a.plan_every)}. Then you have <b>${PLANS[k].name} at ${priceText(k, every)}</b>, before tax. It starts now.</p>${usageOf(db, a.id, app.now()).answers >= PLANS[k].answers && html`<div class="note bad" role="alert"><p>You used ${n(usageOf(db, a.id, app.now()).answers)} answers this month, and ${PLANS[k].name} has ${n(PLANS[k].answers)}. So your chat stops answering now, until ${showDay(nextMonth(app.now()), 'UTC')}.</p></div>`}<p>${more ? T('Polar works out what is left of the time you paid for, and charges the difference to your card today.') : T('Polar works out what is left of the time you paid for, and takes it off what you pay next.')}</p>${every === 'year' && html`<p>The AI answers still count by the month. The plan renews every year until you cancel.</p>`}<form method="post" action="/app/billing/change/${k}">${csrf(ctx)}<input type="hidden" name="every" value="${every}"><div class="row"><button class="go">Change my plan</button><a class="btn plain" href="/app/billing">Keep it as it is</a></div></form>`}` });
  });
  router.post('/app/billing/change/:plan', async (ctx) => {
    const a = ctx.need(), k = ctx.params.plan, every = everyOf((await ctx.form()).get('every'));
    if (cantChange(a, k, every) || tooSmall(a, k)) return redirect('/app/billing');
    await billing.change(a, k, every);
    return redirect('/app/billing?ok=plan');
  });
  router.post('/app/billing/portal', async (ctx) => { const a = ctx.need(); await ctx.form(); return redirect(await billing.portal(a)); });

  const accountPage = (ctx, error = '', status, { good = '', typed = '' } = {}) => show(ctx, { title: T('Account'), body: html`<h1>Account</h1>${note('bad', error)}${note('good', good, true)}<p>You sign in as <b>${ctx.account.email}</b>.</p>
<div class="card"><h2>${icon('web')} Language</h2><p>For your own pages, your emails and your messages in Telegram. Customers get their own language.</p><form method="post" action="/language"><input type="hidden" name="back" value="/app/account?ok=saved"><div class="picker" role="radiogroup" aria-label="Language">${Object.entries(UI).map(([l, name]) => html`<label lang="${l}"><input type="radio" name="lang" value="${l}"${pageLang() === l ? raw(' checked') : ''}><span>${name}</span></label>`)}</div><button>Save</button></form></div>
<div class="card"><h2>${icon('moon')} Light or dark</h2><p>For your own pages. Your customers don't see this.</p><form method="post" action="/app/account/look">${csrf(ctx)}<div class="picker" role="radiogroup" aria-label="Light or dark">${[['', T('Like my device')], ['light', T('Light')], ['dark', T('Dark')]].map(([v, label]) => html`<label><input type="radio" name="look" value="${v}"${lookOf(ctx) === v ? raw(' checked') : ''}><span>${label}</span></label>`)}</div><button>Save</button></form></div>
<div class="card"><h2>${icon('lock')} Change your password</h2><form class="narrow" method="post" action="/app/account/password">${csrf(ctx)}<div class="field"><label for="old">Current password</label><input id="old" name="old" type="password" autocomplete="current-password" required></div><div class="field"><label for="new">New password <span class="hint">At least 10 characters</span></label><input id="new" name="new" type="password" autocomplete="new-password" minlength="10" maxlength="200" required></div><button>Change password</button></form></div>
<div class="card" id="address"><h2>${icon('mail')} Change your email</h2><p>We send a link to the new address. Until you press it, nothing changes.</p><form class="narrow" method="post" action="/app/account/email">${csrf(ctx)}<div class="field"><label for="mail-new">New email address</label><input id="mail-new" name="email" type="email" autocomplete="email" maxlength="200" required value="${typed}"></div><div class="field"><label for="mail-pw">Your password</label><input id="mail-pw" name="password" type="password" autocomplete="current-password" required></div><button>Send the link</button></form></div>
<div class="card"><h2>${icon('mail')} Helpful emails</h2><p>In the free trial you get at most three emails about the next useful step, and at most two when it has ended. Emails about questions and reports are in the settings of each shop.</p><form method="post" action="/app/account/tips">${csrf(ctx)}<label class="check"><input type="checkbox" name="on" value="yes"${ctx.account.tips_off ? '' : raw(' checked')}><span>Send me these emails</span></label><button>Save</button></form></div>
<div class="card"><h2>Download your data</h2><p>You get one file with your shops, facts, products, requests, questions, chats, posts and your notes about customers. Photos are not in it: open a post or a product to save its photo.</p><a class="btn" href="/app/account/data">Download</a></div>
<h2>Delete your account</h2><details><summary class="danger">Delete my account</summary><p>This deletes your shops and everything in them for good. A paid plan ends at once, and the rest of the time you paid for is not paid back by itself. If you come back with this address, there is no second free trial.</p><form class="narrow" method="post" action="/app/account/delete">${csrf(ctx)}<div class="field"><label for="pw">Your password</label><input id="pw" name="password" type="password" autocomplete="current-password" required></div><button class="danger">Delete my account for good</button></form></details>` }, status);
  router.get('/app/account', (ctx) => { ctx.need(); return accountPage(ctx); });
  router.post('/app/account/look', async (ctx) => {
    ctx.need(); const v = (await ctx.form()).get('look');
    return redirect('/app/account?ok=saved', { 'set-cookie': `look=${['light', 'dark'].includes(v) ? v : ''}; Path=/; Max-Age=${['light', 'dark'].includes(v) ? 31536000 : 0}; SameSite=Lax${config.baseUrl.startsWith('https') ? '; Secure' : ''}` });
  });
  router.post('/app/account/password', async (ctx) => {
    const a = ctx.need(), f = await ctx.form();
    if (!app.limiter.ok(`pw:${a.id}`, 10, 900000)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
    const error = passwordProblem(f.get('new') || '', a.email);
    if (error) return accountPage(ctx, error, 422);
    const s = await auth.changePassword(a, f.get('old'), f.get('new'), app.push.mine(ctx, a.id)?.id);
    return s ? redirect('/app/account?ok=password', { 'set-cookie': auth.cookie(s) }) : accountPage(ctx, T('Your current password is not right.'), 422);
  });
  router.post('/app/account/email', async (ctx) => {
    const a = ctx.need(), f = await ctx.form(), email = String(f.get('email') || '').trim().toLowerCase().slice(0, 201);
    if (!app.limiter.ok(`pw:${a.id}`, 10, 900000)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
    const error = auth.moveProblem(a, email) || ((await auth.checkPassword(a, f.get('password'))) ? '' : T('Your current password is not right.'));
    if (error) return accountPage(ctx, error, 422, { typed: email });
    // Mail to one address is limited from everywhere together, as when somebody signs up.
    if (!app.limiter.ok(`move:${a.id}`, 5, 3600000) || !app.limiter.ok(`signup-mail:${email}`, 10, 86400000)) throw new HttpError(429, 'Too many tries. Please wait a while and try again.');
    auth.askMove(a, email);
    // Said in the same words when the address has an account already. Only its owner may know that.
    return accountPage(ctx, '', 200, { good: T`We sent a link to ${email}. Open it within one day. It can take a few minutes, and it may be in your spam folder. Nothing there? Check the address, and send it again.` });
  });
  router.post('/app/account/tips', async (ctx) => { const a = ctx.need(), on = (await ctx.form()).get('on') === 'yes'; db.run('UPDATE accounts SET tips_off=? WHERE id=?', on ? 0 : 1, a.id); if (!on) app.tips.stop(a); return redirect('/app/account?ok=saved'); });
  router.get('/app/account/data', (ctx) => {
    const a = ctx.need(), all = (q, ...x) => db.all(q, ...x);
    const shops = all('SELECT * FROM shops WHERE account_id=?', a.id).map((s) => ({
      ...s, facts: all('SELECT * FROM facts WHERE shop_id=?', s.id), facts_to_check: JSON.parse(db.get('SELECT data FROM finds WHERE shop_id=?', s.id)?.data || '{"facts":[]}').facts, lines_from_a_photo: app.lists.data(s.id), questions: all('SELECT * FROM questions WHERE shop_id=?', s.id),
      chats: all('SELECT id, language, contact, is_test, created_at, last_at FROM chats WHERE shop_id=?', s.id).map((c) => ({ ...c, messages: all('SELECT role, body, status, helpful, created_at FROM messages WHERE chat_id=? ORDER BY id', c.id) })),
      telegram_bot: db.get('SELECT username, owner_name, created_at FROM bots WHERE shop_id=?', s.id) || null, telegram_helpers: db.all('SELECT name, since, may FROM bot_helpers WHERE shop_id=?', s.id).map((h) => ({ name: h.name, since: h.since, may_change_the_shop: !!h.may })), you_change_the_shop_in_telegram: !!app.bots.mayRun(s.id, app.bots.get(s.id)?.owner_chat), changed_in_telegram: app.bots.changes(s.id),
      waiting_for_products: app.waits.data(s.id), notes_about_customers: app.customers.data(s.id), closed_days: db.get('SELECT day_from, day_to FROM holidays WHERE shop_id=?', s.id) || null,
      channels: all('SELECT id, kind, title, chat_id, bot_name, created_at FROM channels WHERE shop_id=?', s.id),
      page: app.pages.get(s.id),
      how_customers_pay: app.getpaid.ways(s.id), delivery_places: app.getpaid.areas(s.id), free_times: app.bookings.get(s.id), services: app.bookings.services(s.id).filter((x) => x.minutes || x.rooms),
      products: all('SELECT * FROM products WHERE shop_id=?', s.id).map((p) => ({ ...p, kinds: all('SELECT id, name, price, stock FROM kinds WHERE product_id=? ORDER BY place, id', p.id) })),
      requests: all('SELECT * FROM orders WHERE shop_id=? ORDER BY id', s.id).map((o) => ({ ...o, lines: all('SELECT name, unit, price, count FROM order_lines WHERE order_id=?', o.id) })),
      posts: all('SELECT * FROM posts WHERE shop_id=?', s.id).map((p) => ({ ...p, places: all('SELECT channel_id, status, error, remote_id, done_at FROM targets WHERE post_id=?', p.id) })),
    }));
    return json({ made_at: new Date(app.now()).toISOString(), account: { email: a.email, language: a.lang, plan: a.plan, plan_status: a.plan_status, paid_another_way: app.hands.all(a.id).filter((r) => !r.removed_at).map((r) => ({ plan: r.plan, months: r.months, amount: r.amount / 100, currency: r.currency, taken_over: r.credit / 100, from: r.starts_at, to: r.ended_at || r.ends_at, free_month: r.reason === 'invite' })), paid_by_transfer: app.transfers.data(a.id), invitations: app.invites.data(a.id), phones: app.push.all(a.id).map((d) => ({ name: d.name, tells: d.kinds.split(',').filter(Boolean), quiet_from: d.quiet_from, quiet_to: d.quiet_to, since: d.created_at })), created_at: a.created_at, trial_ends_at: a.trial_ends_at, helpful_emails: !a.tips_off, last_day_here: a.last_day, messages_to_us: app.support.data(a.id), our_notes_of_a_visit: app.first.data(a.id) }, usage: all('SELECT month, answers, posts FROM usage WHERE account_id=?', a.id), shops }, 200, { 'content-disposition': 'attachment; filename="my-data.json"' });
  });
  router.post('/app/account/delete', async (ctx) => {
    const a = ctx.need(), f = await ctx.form();
    if (!app.limiter.ok(`pw:${a.id}`, 10, 900000)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
    if (!(await auth.checkPassword(a, f.get('password')))) return accountPage(ctx, T('That password is not right, so nothing was deleted.'), 422);
    if (app.setup.isLastAdmin(a)) return accountPage(ctx, T('This account runs the whole app, so it can\'t be deleted here. Without it, nobody could manage the app.'), 422);
    await removeAccount(app, a);
    return redirect('/login?ok=closed', { 'set-cookie': auth.cookie('', 0) });
  });
}
