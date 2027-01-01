// The owner's list of customers, one customer with their requests and a private note, and the page that deletes one of them for good.
import { html, raw } from '../html.js';
import { HttpError, redirect } from '../http.js';
import { MOST_NOTE } from '../customers.js';
import { showPrice } from '../products.js';
import { hasCard, localDay, localTime, stateOf } from '../orders.js';
import { showTime } from '../time.js';
import { N, T, dot, listed, pageLang } from '../i18n.js';
import { csrf, note } from './layout.js';
import { empty, finder, head, named, queryOf, sought } from './parts.js';

const EACH = 30;
export function customerRoutes(app, router, { own, show, back, text }) {
  const tel = (p) => html`<a href="tel:${p.replace(/[^\d+]/g, '')}" dir="ltr">${p}</a>`;
  const called = (g) => g.names[0] || g.phones[0] || g.emails[0] || T('No name');
  // "3 requests, 1 booking"
  const counted = (g) => listed([g.requests > 0 && N(g.requests, '{1} request', '{1} requests'), g.bookings > 0 && N(g.bookings, '{1} booking', '{1} bookings')].filter(Boolean)) || T('Left an email address in the chat');
  const owed = (g) => listed([...g.owed.map(([c, n]) => showPrice(n, c, pageLang())), ...(g.open ? [N(g.open, 'one without an amount', '{1} without an amount')] : [])]);
  const chats = (shop, g) => g.chats.slice(0, 10).map((c, i) => html`<a class="btn plain" href="/app/s/${shop.id}/chats/${c}">${g.chats.length > 1 ? T`See chat ${i + 1}` : T('See the chat')}</a> `);
  // Two customers with one address may be one person, or somebody typed an address that is not theirs. The owner knows more than the app.
  const alike = (shop, g) => { const list = app.customers.alike(shop, g); return list.length > 0 && html`<div class="note"><p>${T('The same email address stands at another customer too. The app can\'t tell whether they are one person, so each is kept apart:')} ${list.slice(0, 5).map((x, i) => html`${i > 0 && ', '}<a href="/app/s/${shop.id}/customers/${x.id}" dir="auto">${called(x)}</a>`)}</p></div>`; };
  const one = (ctx, shop) => { const g = app.customers.find(shop, ctx.params.who); if (!g) throw new HttpError(404, 'That is not here any more.'); return g; };
  const slow = (shop) => { if (!app.limiter.ok(`find:${shop.id}`, 20, 60000)) throw new HttpError(429, 'Please wait a minute, then try again.'); };
  router.get('/app/s/:shop/customers', async (ctx) => {
    const shop = own(ctx), base = `/app/s/${shop.id}/customers`, picks = [['unpaid', T('Something is unpaid')], ['open', T('With an open request')], ['note', T('With a note')]], s = sought(ctx, picks), at = Math.max(0, Math.min(1000, parseInt(ctx.query.get('page'), 10) || 0));
    if (s.q) slow(shop);
    const all = await app.customers.look(shop, s), list = all.slice(at * EACH, at * EACH + EACH), go = (n) => `${base}${queryOf({ q: s.q, only: s.only, page: n })}`;
    return show(ctx, { title: T('Customers'), shop, tab: 'customers', body: html`${head('Customers', 'Everybody who asked for something or left an address, with what is still unpaid.')}${(all.length > 5 || s.on) && finder(base, s, picks, T('Search by name, phone, email, note or number'), all.length)}
${list.length ? html`<h2 class="sr">${T('Customers')}</h2><ul class="items tight">${list.map((g) => html`<li id="${g.id}"><div class="between"><h3 dir="auto">${called(g)}</h3>${g.unpaid > 0 && html`<span class="tag planned">${T`Still unpaid: ${owed(g)}`}</span>`}</div><p class="soft small">${counted(g)}${dot()} ${T`Last: ${showTime(g.at, shop.timezone)}`}</p>${[...g.phones, ...g.emails].some((x) => x !== called(g)) && html`<p>${g.phones.map((p, i) => html`${i > 0 && ', '}${tel(p)}`)}${g.emails.length > 0 && html`${g.phones.length > 0 && ', '}<span dir="ltr">${g.emails.join(', ')}</span>`}</p>`}${g.note && html`<p class="small"><b>${T('Your note:')}</b> <span dir="auto">${g.note.length > 120 ? `${g.note.slice(0, 120)}…` : g.note}</span></p>`}<a class="btn plain" href="${base}/${g.id}"${named('Open', called(g))}>${T('Open')}</a></li>`)}</ul><div class="row">${at > 0 && html`<a class="btn" href="${go(at - 1)}">Newer</a>`}${all.length > at * EACH + EACH && html`<a class="btn" href="${go(at + 1)}">Older</a>`}</div>` : s.on ? '' : empty('account', 'No customers yet', 'As soon as somebody orders something, books a time or leaves an email address in the chat, they stand here.', html`<a class="btn" href="/app/s/${shop.id}/install">${T('Share the chat')}</a>`)}
<p class="soft small">${T('Names, phone numbers and places are deleted 30 days after a request is finished, and 90 days after it was made at the latest. Then the customer goes from this list too, with your note.')}</p>` });
  });
  const page = (ctx, shop, g, typed, error = '', status) => {
    const base = `/app/s/${shop.id}/customers/${g.id}`, shown = { new: 'new', confirmed: 'confirmed', done: 'finished', cancelled: 'finished' };
    return show(ctx, { title: T('Customer'), shop, tab: 'customers', body: html`<h1 dir="auto">${called(g)}</h1>${note('bad', error)}<dl class="who">${g.names.length > 1 && html`<div><dt>${T('Other names')}</dt><dd dir="auto">${g.names.slice(1).join(', ')}</dd></div>`}${g.phones.map((p) => html`<div><dt>${T('Phone')}</dt><dd>${tel(p)}</dd></div>`)}${g.emails.map((e) => html`<div><dt>${T('Email')}</dt><dd><a href="mailto:${e}" dir="ltr">${e}</a></dd></div>`)}</dl>
${alike(shop, g)}${g.unpaid > 0 && html`<p class="note"><b>${T`Still unpaid: ${owed(g)}`}</b></p>`}
<form class="mid card" method="post" action="${base}/note">${csrf(ctx)}<div class="field"><label for="note">${T('Private note')} <span class="hint">${T('Only you see it. The chat never reads it')}</span></label><textarea id="note" name="note" rows="3" maxlength="${MOST_NOTE}"${error && raw(' aria-invalid="true" aria-describedby="said"')}>${typed ?? g.note}</textarea></div><button>${T('Save the note')}</button></form>
<h2>${T('Requests and bookings')}</h2>${g.orders.length ? html`<ul class="items tight">${g.orders.map((o) => html`<li><div class="between"><h3>${T`Request ${o.number}`}</h3><span class="tag ${{ new: 'planned', confirmed: 'sent', done: 'sent', cancelled: 'draft' }[o.status]}">${stateOf(o)}</span>${o.paid_at ? html` <span class="tag sent">${T('Paid')}</span>` : ['confirmed', 'done'].includes(o.status) && (o.pay || o.kind === 'order') && html` <span class="tag planned">${T('Not paid yet')}</span>`}</div><p class="soft small">${showTime(o.created_at, shop.timezone)}${o.day && `${dot()} ${T`For ${[localDay(o.day, pageLang()), o.time && localTime(o.time, pageLang())].filter(Boolean).join(', ')}`}`}</p><p class="body">${app.orders.sums(o, pageLang(), true)}</p><a class="btn plain" href="/app/s/${shop.id}/requests?show=${shown[o.status]}&did=${o.id}#r${o.id}"${named('Open it', T`Request ${o.number}`)}>${T('Open it')}</a></li>`)}</ul>` : html`<p class="soft">${T('Nothing yet. This person only left an email address in the chat, for a reply.')}</p>`}
${g.chats.length > 0 && html`<p>${chats(shop, g)}</p>`}
<h2>${T('Delete this customer')}</h2><p>${T('When somebody asks you to forget them, everything about them goes at once.')}</p><p><a class="btn plain danger" href="${base}/delete">${T('Delete this customer')}</a></p><p><a href="/app/s/${shop.id}/customers">${T('Back to the customers')}</a></p>` }, status);
  };
  router.get('/app/s/:shop/customers/:who', (ctx) => { const shop = own(ctx); return page(ctx, shop, one(ctx, shop)); });
  router.post('/app/s/:shop/customers/:who/note', async (ctx) => {
    const shop = own(ctx), g = one(ctx, shop), body = text(await ctx.form(), 'note', MOST_NOTE);
    // A card number is kept nowhere in this app, and not in a note either.
    if (hasCard(body)) return page(ctx, shop, g, '', T('This looks like the number of a bank card. Leave it out.'), 422);
    app.customers.note(shop, g, body);
    return back(shop, `customers/${g.id}`, 'saved');
  });
  // The one clear question. It works without scripts, and says what goes and what stays.
  const sure = (ctx, shop, g, error = '', status) => {
    const open = g.orders.filter((o) => ['new', 'confirmed'].includes(o.status));
    return show(ctx, { title: T('Delete this customer'), shop, tab: 'customers', body: html`<h1>${T`Delete ${called(g)} for good?`}</h1>${note('bad', error)}${open.length > 0 && html`<div class="note warn"><p>${N(open.length, 'One request is still open: {2}. After this you can\'t reach the customer about it any more.', '{1} requests are still open: {2}. After this you can\'t reach the customer about them any more.', listed(open.map((o) => o.number)))}</p></div>`}<h2>${T('This is deleted')}</h2><ul class="items tight">${g.orders.map((o) => html`<li><b>${T`Request ${o.number}`}</b> <span class="soft small">${showTime(o.created_at, shop.timezone)}</span><br><span dir="auto">${o.name}</span>${o.phone && html`, <span dir="ltr">${o.phone}</span>`}${o.email && html`, <span dir="ltr">${o.email}</span>`}</li>`)}${g.chats.length > 0 && html`<li><b>${N(g.chats.length, 'One chat', '{1} chats')}</b>${g.emails.length > 0 && html` <span dir="ltr">${g.emails.join(', ')}</span>`}<br>${chats(shop, g)}</li>`}</ul>${alike(shop, g)}<ul class="lines"><li>${T('Name, phone number, email address, place and notes go from everywhere, and so do their chats, their questions and what they wait for.')}</li><li>${T('What was asked for and its value stay in your report, without a name.')}</li><li>${T('What stands in your own mailbox or your own Telegram, you delete there. Copies of the database that still hold it are gone after 7 days.')}</li></ul><form method="post" action="/app/s/${shop.id}/customers/${g.id}/delete">${csrf(ctx)}<input type="hidden" name="seen" value="${app.customers.seen(g)}"><div class="row"><button class="danger">${T('Delete for good')}</button><a class="btn" href="/app/s/${shop.id}/customers/${g.id}">${T('Keep the customer')}</a></div></form>` }, status);
  };
  router.get('/app/s/:shop/customers/:who/delete', (ctx) => { const shop = own(ctx); return sure(ctx, shop, one(ctx, shop)); });
  router.post('/app/s/:shop/customers/:who/delete', async (ctx) => { const shop = own(ctx), f = await ctx.form(), g = one(ctx, shop), saw = f.get('seen');
    if (saw && saw !== app.customers.seen(g)) return sure(ctx, shop, g, T('Something changed here since you opened this page, so nothing was deleted. Please look at the list again.'), 409);
    app.customers.remove(shop, g); return redirect(`/app/s/${shop.id}/customers?ok=customergone`); });
}
