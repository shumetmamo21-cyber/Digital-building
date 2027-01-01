// The guided path of a new shop: its name, what the chat should know, trying it, sharing it. Each step is saved at once,
// so it can be left in the middle and continued later, on any device.
import { html, raw } from '../html.js';
import { HttpError, redirect } from '../http.js';
import { sha256, randomToken } from '../crypto.js';
import { ask } from '../answer.js';
import { pickLang } from '../lang.js';
import { coverage } from '../ready.js';
import { N, T, later } from '../i18n.js';
import { closed, csrf } from './layout.js';
import { icon, menu } from './parts.js';
import { photoCard } from './photo-list.js';
import { shelf } from '../shelf.js';
import { nameOf } from '../products.js';

export const STEPS = ['shop', 'facts', 'try', 'share'];
export const LABELS = later({ shop: 'Your shop', facts: 'What it knows', try: 'Try it', share: 'Share it' });
// Where somebody is on the path. Finished steps can be opened again. The first one is changed in Settings.
export const way = (at, shop = null) => {
  const n = STEPS.indexOf(at);
  return html`<nav class="way" aria-label="Steps"><p class="soft small">${T`Step ${n + 1} of ${STEPS.length}`}</p><ol>${STEPS.map((k, i) => html`<li class="${i < n ? 'ok' : i === n ? 'now' : ''}"${i === n ? raw(' aria-current="step"') : ''}>${i < n && shop ? html`<a href="/app/s/${shop.id}/${i ? `start?at=${k}` : 'settings'}">${T(LABELS[k])}</a>` : html`<span>${T(LABELS[k])}</span>`}</li>`)}</ol></nav>`;
};
// The next step is remembered, but never taken back by a page that was opened later.
export const goTo = (db, shop, step) => { if (shop.step && (step === '' || STEPS.indexOf(step) > STEPS.indexOf(shop.step))) db.run('UPDATE shops SET step=? WHERE id=?', step, shop.id); };

export function pathRoutes(app, router, { own, show, back, text, planNote, answerPart }) {
  const { db, config } = app;
  const go = (ctx, shop, step, label, cls = 'go') => html`<form class="inline" method="post" action="/app/s/${shop.id}/start">${csrf(ctx)}<input type="hidden" name="go" value="${step}"><button class="${cls}">${label}</button></form>`;

  const factsPage = (ctx, shop) => {
    // One way stands out: the next step when something is known, the photo when the app reads photos, the website when there is one, and otherwise the ready questions.
    const at = `/app/s/${shop.id}`, count = known(shop), snap = app.lists.on(), held = snap && app.lists.waiting(shop.id), main = (k) => (k === (held ? 'photo' : count > 0 ? 'on' : snap ? 'photo' : JSON.parse(shop.domains)[0] ? 'web' : 'ask') ? 'go' : ''), found = db.get('SELECT 1 FROM finds WHERE shop_id=?', shop.id), site = JSON.parse(shop.domains)[0] || '';
    // A shop without a website sees the way that needs none first.
    const words = html`<div class="card"><h2>${icon('questions')} From your own words</h2><p>Answer questions that customers may ask a shop like yours. Leave out what doesn't fit.</p><a class="btn ${main('ask')}" href="${at}/facts/start">Answer ready questions</a></div>`;
    return html`${way('facts', shop)}<h1>What should the chat know?</h1>${snap ? html`<p class="lead">Take the way that is easiest for you. Reading a website or a text uses one of this month's answers.</p>` : html`<p class="lead">Take the way that is easiest for you. Each time the AI reads something for you uses one of this month's answers.</p>`}${planNote(ctx)}
${found && html`<div class="note"><p><b>Your list of facts is still waiting for you.</b> <a href="${at}/facts/check">Go on checking it</a></p></div>`}${count > 0 && html`<div class="note good"><p>${N(count, 'The chat knows 1 thing now.', 'The chat knows {1} things now.')} <a href="${at}/facts">See them</a></p></div>`}
${snap && photoCard(app, ctx, shop, { main: main('photo') })}${!site && words}<div class="two"><div class="card"><h2>${icon('web')} From your website</h2><p>It reads your first page and up to five more that look useful, such as prices, delivery and contact.</p><form method="post" action="${at}/facts/find" data-wait="Reading your website…">${csrf(ctx)}<input type="hidden" name="many" value="yes"><div class="field"><label for="url">Address of your website</label><input id="url" name="url" required maxlength="300" inputmode="url" placeholder="example.com" value="${site}"></div><button class="${main('web')}">Read my website</button></form></div>
<div class="card"><h2>${icon('copy')} From a text</h2><form method="post" action="${at}/facts/find" data-wait="Reading your text…">${csrf(ctx)}<div class="field"><label for="source">Paste it here <span class="hint">A price list, a product description, or messages you send often</span></label><textarea id="source" name="source" rows="6" required maxlength="30000"></textarea></div><button>Find the facts</button></form></div></div>
${site && words}
<div class="row">${count > 0 ? go(ctx, shop, 'try', T('Go on'), main('on')) : go(ctx, shop, 'try', T('Skip this for now'), 'plain')}</div>`;
  };
  // A few questions that this shop's facts can answer, and one that they can't.
  const tryPage = (ctx, shop, r = null, q = '') => {
    const { have, missing } = coverage(db, shop), goods = shelf(db, shop.id).find((p) => p.kinds.some((k) => k.price !== null)), kind = goods?.kinds.find((k) => k.price !== null), sale = goods && T`What does ${nameOf(goods, kind)} cost?`;
    // A question about the price of one product has an answer for certain, so it comes first.
    const some = [...(sale ? [{ ask: sale }] : []), ...have.filter((x) => !(sale && x.fact?.kind_id)).slice(0, sale ? 2 : 3), ...missing.slice(0, 1)];
    return html`${way('try', shop)}<h1>Ask it something</h1><p class="lead">Ask what a customer would ask. What it doesn't know, it passes on to you. Each try uses one of this month's answers. Customers don't see this.</p>${planNote(ctx)}${app.ai.name === 'standin' && html`<div class="note warn"><p>No AI is connected. Simple word matching stands in for it, so these answers don't show what the real chat can do.</p></div>`}
<form class="mid card" method="post" action="/app/s/${shop.id}/start/try" data-wait="Looking for the answer…">${csrf(ctx)}<div class="field"><label for="q">Question</label><input id="q" name="q" required maxlength="500" value="${q}" autocomplete="off"></div><button class="${r ? '' : 'go'}">Ask</button></form>
${!r && some.length > 0 && html`<p class="soft small">Or press one of these:</p><div class="row">${some.map((x) => html`<form class="inline" method="post" action="/app/s/${shop.id}/start/try" data-wait="Looking for the answer…">${csrf(ctx)}<input type="hidden" name="q" value="${x.ask}"><button>${x.ask}</button></form>`)}</div>`}
${r && answerPart(shop, r, q)}<div class="row after">${go(ctx, shop, 'share', r || shop.tried_at ? T('Go on') : T('Skip this for now'), r || shop.tried_at ? 'go' : 'plain')}</div>`;
  };
  const sharePage = (ctx, shop) => {
    const at = `/app/s/${shop.id}`, link = `${config.baseUrl}/c/${shop.key}`, few = known(shop) < 3;
    return html`${way('share', shop)}<h1>Show it to your customers</h1>${closed(shop, app.pages.isOn(shop.id))}<p class="lead">Your chat has a page of its own. Share its link, and customers can ask right away.</p>${few && html`<div class="note warn"><p><b>Your chat knows almost nothing yet.</b> Until you add a few facts, it passes each question to you. <a href="${at}/start?at=facts">Add facts first</a></p></div>`}
<div class="card"><h2>${icon('share')} Your link</h2><pre id="link">${link}</pre><div class="row"><button type="button" class="go" data-copy="#link">Copy the link</button><a class="btn" href="https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(shop.name)}" target="_blank" rel="noopener noreferrer">${T('Send it in Telegram')}</a><a class="btn" href="/c/${shop.key}" target="_blank">Open it</a></div><p>Put it in your Telegram, Instagram or Facebook profile, or send it to a customer.</p></div>
${!shop.asks && menu([/^(?:salon|guest)/.test(shop.trade || '') ? [`${at}/bookings/setup`, 'Let customers pick a free time or a room', 'Write down when you work. Without it, they can only ask questions', 'clock'] : shelf(db, shop.id).length ? [`${at}/products#asks`, 'Let customers order in the chat', 'Tick "Order products". Without it, they can only ask questions', 'bag'] : [`${at}/products`, 'Let customers order in the chat', 'Write your products, and tick "Order products". Without it, they can only ask questions', 'bag']])}<h2>More places</h2>${menu([[`${at}/install`, 'Put it on your website', 'One line to paste', 'web'], [`${at}/telegram`, 'Answer on Telegram', 'A bot of your own', 'telegram'], [`${at}/poster`, 'Print a poster', 'Customers scan it with their phone', 'print']])}
<div class="row after">${go(ctx, shop, 'done', T('Finish'), '')}</div>`;
  };
  const known = (shop) => db.get('SELECT count(*) n FROM facts WHERE shop_id=?', shop.id).n;
  const PAGES = { facts: factsPage, try: tryPage, share: sharePage };
  const open = (ctx, shop, at, body, status) => show(ctx, { title: T(LABELS[at]), shop, tab: '', body }, status);
  router.get('/app/s/:shop/start', (ctx) => {
    const shop = own(ctx), want = ctx.query.get('at'), at = Object.hasOwn(PAGES, want) ? want : shop.step || 'facts';
    if (at === 'share' && app.prepared.is(shop.id)) return redirect('/admin/prepared');
    return open(ctx, shop, at, PAGES[at](ctx, shop));
  });
  router.post('/app/s/:shop/start', async (ctx) => {
    const shop = own(ctx), step = (await ctx.form()).get('go');
    // Showing it to customers is for its owner.
    if (['share', 'done'].includes(step) && app.prepared.is(shop.id)) return redirect('/admin/prepared');
    // A chat that knows almost nothing is not ready, and the way back to the facts stays open.
    if (step === 'done' && known(shop) < 3) { db.run("UPDATE shops SET step='facts' WHERE id=?", shop.id); return back(shop, '', 'nearly'); }
    if (step === 'done') { goTo(db, shop, ''); return back(shop, '', 'ready'); }
    if (!Object.hasOwn(PAGES, step)) throw new HttpError(400, 'Unknown step');
    goTo(db, shop, step);
    return back(shop, `start?at=${step}`);
  });
  router.post('/app/s/:shop/start/try', async (ctx) => {
    const shop = own(ctx), q = text(await ctx.form(), 'q', 500).replace(/\n/g, ' ');
    if (!q) return back(shop, 'start?at=try');
    if (!app.limiter.ok(`try:${shop.id}`, 20, 60000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    return open(ctx, shop, 'try', tryPage(ctx, { ...shop, tried_at: app.now() }, await tryOnce(app, shop, q), q));
  });
}
// One try of the owner, in a chat of its own that no customer sees.
export async function tryOnce(app, shop, q) {
  const { db } = app, now = app.now();
  if (!shop.tried_at) db.run('UPDATE shops SET tried_at=? WHERE id=?', now, shop.id);
  const id = db.run('INSERT INTO chats(shop_id,token_hash,is_test,created_at,last_at) VALUES(?,?,1,?,?)', shop.id, sha256(randomToken()), now, now).lastInsertRowid;
  return ask(app, shop, db.get('SELECT * FROM chats WHERE id=?', id), q, pickLang(shop.language));
}
