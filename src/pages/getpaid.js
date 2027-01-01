// The owner's pages for how customers pay and where the shop delivers, and the summary of a request that both sides can open.
import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { reportLink } from './write.js';
import { csrf, note, notes, slipPage } from './layout.js';
import { icon, tongue, wrong } from './parts.js';
import { isPaused } from '../answer.js';
import { MOST_AREAS, MOST_BANKS, anyWay, onAccount, oneLine, readRef, readWays, wayLines, wayNumbers } from '../getpaid.js';
import { LANGS } from '../lang.js';
import { fill, ow } from '../order-words.js';
import { pw } from '../pay-words.js';
import { bw } from '../book-words.js';
import { localDay, localTime } from '../orders.js';
import { amount, currencyOf, readPrice, showPrice, unitOf } from '../products.js';
import { localParts } from '../time.js';
import { N, T, later } from '../i18n.js';

const BAD = later({
  card: 'This looks like the number of a bank card. Customers never need that, and nobody should see it. Write the number of your account.', telebirr: 'Please check the telebirr number.', telebirrName: 'Write the name that telebirr shows for this number, so that customers know it is you.',
  bank: 'Write the name of the bank.', number: 'Please check the account number.', name: 'Write the name on the bank account.',
});
export function getPaidRoutes(app, router, { own, show, back, roomFor, tooLong }) {
  const { db, config } = app;
  // ---- How customers pay
  const blank = { telebirr: '', telebirrName: '', banks: [], cash: false };
  const typedOf = (w) => (w ? { telebirr: w.telebirr?.number || '', telebirrName: w.telebirr?.name || '', banks: w.banks, cash: w.cash } : blank);
  const payPage = (ctx, shop, v, { errors = [], bad = [] } = {}, status) => {
    const at = `/app/s/${shop.id}`, now = app.getpaid.ways(shop.id), old = app.getpaid.older(shop), rows = [...v.banks]; while (rows.length < Math.min(MOST_BANKS, Math.max(1, v.banks.length + 1))) rows.push({ bank: '', number: '', name: '' });
    const field = (id, label, value, hint = '', more = '') => html`<div class="field"><label for="${id}">${label}${hint && html` <span class="hint">${hint}</span>`}</label><input id="${id}" name="${id}" value="${value}" maxlength="60" autocomplete="off"${raw(more)}${wrong(bad.includes(id))}></div>`;
    return show(ctx, { title: T('How customers pay you'), shop, tab: 'products', body: html`<h1>How customers pay you</h1><p class="lead">Customers see this only after you confirmed their request, with the exact amount and the number of the request.</p>${notes(errors)}
<div class="note"><p><b>${T`${config.appName} takes no money from your customers and can't check a payment.`}</b> They pay you directly. Look into your own account first, and then mark the request as paid.</p></div>
${!now && html`<p class="soft">${T('Customers now read nothing about how to pay.')}</p>`}<form class="mid" data-cols method="post" action="${at}/pay">${csrf(ctx)}<div class="card"><h2>telebirr</h2>${field('telebirr', T('Your telebirr number'), v.telebirr, '', ' inputmode="tel" dir="ltr"')}${field('telebirrName', T('The name on it'), v.telebirrName, T('As telebirr shows it'))}</div>
<div class="card"><h2>${T('Bank transfer')}</h2>${[rows.slice(0, Math.max(1, v.banks.length)), rows.slice(Math.max(1, v.banks.length))].map((part, more) => part.length > 0 && html`${more > 0 && raw('<details>')}${more > 0 && html`<summary>${T('Add another bank account')}</summary>`}${part.map((b, j) => { const i = more ? j + Math.max(1, v.banks.length) : j; return html`<fieldset class="bankrow"><legend class="${rows.length > 1 ? '' : 'sr'}">${T`Bank ${i + 1}`}</legend>${field(`bank${i}`, T('Bank'), b.bank, T('Such as Commercial Bank of Ethiopia'))}${field(`number${i}`, T('Account number'), b.number, T('Never the number of a card'), ' inputmode="numeric" dir="ltr"')}${field(`name${i}`, T('The name on the account'), b.name)}</fieldset>`; })}${more > 0 && raw('</details>')}`)}<p class="soft small">${T`Up to ${MOST_BANKS} accounts. Empty all three boxes of one to remove it.`}</p></div>
<div class="card"><label class="check"><input type="checkbox" name="cash" value="yes"${v.cash && raw(' checked')}><span>${T('Cash when they get it')}</span></label></div>
<div class="card"><h2>${icon('lock')} ${T('Is it really you?')}</h2><p>Nobody but you may change where the money goes. So your password is asked each time, and you get an email about the change.</p><div class="field"><label for="pw">Your password</label><input id="pw" name="password" type="password" autocomplete="current-password" required></div><button class="go">${T('Save')}</button></div></form>
${now && (old.length ? html`<div class="note"><p>${N(old.length, 'One request that waits for its money still shows your old details to the customer.', '{1} requests that wait for their money still show your old details to the customers.')}</p><form method="post" action="${at}/pay/again">${csrf(ctx)}<button>${T('Send them the new details')}</button></form></div>` : html`<p class="soft small">${T('A request that you confirmed before keeps the details that the customer already got.')}</p>`)}<p><a href="${at}/delivery">${T('Where do you deliver?')}</a> · <a href="${at}/requests">${T('See the requests')}</a></p>` }, status);
  };
  router.get('/app/s/:shop/pay', (ctx) => { const shop = own(ctx); return payPage(ctx, shop, typedOf(app.getpaid.ways(shop.id))); });
  // After the details changed, whoever has not paid yet gets the new ones. Only on a press, because each of them gets a message.
  router.post('/app/s/:shop/pay/again', async (ctx) => {
    const shop = own(ctx); await ctx.form(); if (!app.limiter.ok(`again:${shop.id}`, 5, 3600000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    let n = 0; for (const o of app.getpaid.older(shop).slice(0, 200)) if (app.orders.sendPay(shop, o, o.due)) n++;
    return back(shop, 'pay', n ? 'payagain' : 'moved');
  });
  router.post('/app/s/:shop/pay', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), a = ctx.account, get = (k) => String(f.get(k) || '');
    const v = { telebirr: get('telebirr'), telebirrName: get('telebirrName'), banks: Array.from({ length: MOST_BANKS }, (_, i) => ({ bank: get(`bank${i}`), number: get(`number${i}`), name: get(`name${i}`) })).filter((b) => b.bank.trim() || b.number.trim() || b.name.trim()), cash: f.get('cash') === 'yes' };
    const { ways, bad } = readWays(v, shop.timezone);
    if (bad.length) return payPage(ctx, shop, v, { bad, errors: [...new Set(bad.map((b) => T(BAD[b.replace(/\d$/, '')])))] }, 422);
    if (!app.limiter.ok(`pw:${a.id}`, 10, 900000)) throw new HttpError(429, 'Too many tries. Please wait 15 minutes.');
    if (!(await app.auth.checkPassword(a, get('password')))) return payPage(ctx, shop, v, { errors: [T('That password is not right. Nothing was changed.')] }, 422);
    const old = app.getpaid.ways(shop.id); if (JSON.stringify(old) === JSON.stringify(anyWay(ways) ? ways : null)) return back(shop, 'pay', 'saved');
    app.getpaid.save(shop.id, ways);
    const older = anyWay(ways) ? app.getpaid.older(shop).length : 0;
    // The email names no whole number. An email can be read by somebody else.
    const tail = (n) => `…${n.replace(/\D/g, '').slice(-4)}`, lines = [ways.telebirr && `telebirr ${tail(ways.telebirr.number)} (${ways.telebirr.name})`, ...ways.banks.map((b) => `${b.bank} ${tail(b.number)} (${b.name})`), ways.cash && T('Cash when they get it')].filter(Boolean);
    app.mail({ to: a.email, subject: T`${shop.name}: how customers pay you was changed`, body: `${lines.length ? `${T('Customers now read this after you confirm a request:')}\n\n${lines.map((l) => `- ${l}`).join('\n')}` : T('Customers now read nothing about how to pay.')}${older ? `\n\n${N(older, 'One request that waits for its money still shows your old details to the customer.', '{1} requests that wait for their money still show your old details to the customers.')} ${T('On the page about how customers pay you, one press sends them the new ones.')}` : ''}\n\n${T('Was it not you? Then somebody knows your password. Change it at once, and look at this page:')}\n${config.baseUrl}/app/account\n${config.baseUrl}/app/s/${shop.id}/pay` });
    app.log('pay_changed', { shop: shop.id });
    return back(shop, 'pay', anyWay(ways) ? 'paysaved' : 'paynone');
  });

  // ---- Where the shop delivers
  const areaPage = (ctx, shop, list, pickup, errors = [], status) => {
    const cur = currencyOf(shop), at = `/app/s/${shop.id}`, rows = [...list]; for (let i = 0; i < (list.length ? 2 : 3) && rows.length < MOST_AREAS; i++) rows.push({ id: '', name: '', fee: '', from: '', no: false });
    return show(ctx, { title: T('Where do you deliver?'), shop, tab: 'products', body: html`<h1>${T('Where do you deliver?')}</h1><p class="lead">Customers pick one of these places when they order, and what the delivery costs is in the total before they send it.</p>${notes(errors)}
<form class="mid" method="post" action="${at}/delivery">${csrf(ctx)}<p class="soft small">${T('Write 0 when it is free for everybody. Leave the price empty when you tell it later. Leave a place empty to remove it.')}</p><ul class="items areas">${rows.map((a, i) => html`<li><input type="hidden" name="id" value="${a.id}"><div class="field wide"><label for="a${i}">${T('Place')}<span class="sr"> ${i + 1}</span>${i === 0 && html` <span class="hint">${T('Such as: Bole, or Addis Ababa')}</span>`}</label><input id="a${i}" name="name" maxlength="60" value="${a.name}"${wrong(a.badName)}></div><div class="field"><label for="f${i}">${T`It costs, in ${cur === 'ETB' ? T('birr') : cur}`}<span class="sr"> ${i + 1}</span></label><input id="f${i}" name="fee" inputmode="decimal" maxlength="20" value="${a.fee}"${wrong(a.badFee)}></div><div class="field"><label for="r${i}">${T('Free for orders from')}<span class="sr"> ${i + 1}</span></label><input id="r${i}" name="from" inputmode="decimal" maxlength="20" value="${a.from}"${wrong(a.badFrom)}></div><label class="check"><input type="checkbox" name="no" value="${i}"${a.no && raw(' checked')}><span>${T("We don't deliver there")}<span class="sr"> ${i + 1}</span></span></label></li>`)}</ul>
<label class="check"><input type="checkbox" name="pickup" value="yes"${pickup && raw(' checked')}><span>${T('Customers can also pick it up at my shop')}</span></label><button class="go">${T('Save')}</button></form>${tells(ctx, shop, at)}<p><a href="${at}/pay">${T('How customers pay you')}</a> · <a href="${at}/products">${T('Back to products')}</a></p>` }, status);
  };
  const tells = (ctx, shop, at, error = '') => {
    const { now, fact, same, long, others } = app.getpaid.facts(shop); if (!now) return '';
    return html`<section class="card mid" aria-labelledby="tells"><h2 id="tells">${T('What the chat says about delivery')}</h2>${note('bad', error)}${same ? html`<p>${T('The chat knows these places and prices. When you change them here, it knows the new ones.')}</p>` : long ? html`<p>${T('The list is too long for one fact. Please write the most important places as facts yourself.')}</p>` : html`<p>${fact ? T('The fact about these places says something else. This is right now:') : T('A customer who asks what delivery costs gets an answer only from your facts. This fact is missing:')}</p><p class="body" dir="auto"><b>${now.topic}</b><br>${now.body}</p><form method="post" action="${at}/delivery/fact">${csrf(ctx)}<button>${fact ? T('Change the fact') : T('Add this fact')}</button></form>`}
${others.length > 0 && html`<p>${T('These facts of yours speak of delivery too. Do they still fit?')}</p><ul class="lines">${others.slice(0, 5).map((f) => html`<li><p class="body" dir="auto"><b>${f.topic}</b><br>${f.body}</p><a href="${at}/facts/${f.id}">${T`Change the fact "${f.topic}"`}</a></li>`)}</ul>`}</section>`;
  };
  router.post('/app/s/:shop/delivery/fact', (ctx) => app.inTurn(Number(ctx.params.shop), async () => {
    const shop = own(ctx); await ctx.form(); const { now, fact } = app.getpaid.facts(shop), error = now ? roomFor(ctx, shop, now.topic, now.body, fact) || await tooLong(shop, [[now.topic, now.body]], fact?.id || 0) : '';
    if (error) return areaPage(ctx, shop, typedAreas(shop), !!shop.pickup, [error], 422);
    return back(shop, 'delivery', app.getpaid.tellChat(shop) ? 'saved' : 'moved');
  }));
  const typedAreas = (shop) => app.getpaid.areas(shop.id).map((a) => ({ id: a.id, name: a.name, fee: a.fee === null ? '' : a.fee === 0 ? '0' : amount(a.fee), from: a.free_from === null ? '' : amount(a.free_from), no: !!a.no }));
  router.get('/app/s/:shop/delivery', (ctx) => { const shop = own(ctx); return areaPage(ctx, shop, typedAreas(shop), !!shop.pickup); });
  router.post('/app/s/:shop/delivery', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), cur = currencyOf(shop), [ids, names, fees, froms] = ['id', 'name', 'fee', 'from'].map((k) => f.getAll(k)), no = new Set(f.getAll('no')), pickup = f.get('pickup') === 'yes', errors = [];
    const zero = (s) => /^\D*0+(?:[.,]0+)?\D*$/.test(s), list = names.slice(0, MOST_AREAS).map((x, i) => {
      const a = { id: /^\d{1,15}$/.test(ids[i]) ? Number(ids[i]) : 0, name: oneLine(x, 60), fee: oneLine(fees[i], 20), from: oneLine(froms[i], 20), no: no.has(String(i)) }, fee = a.no || !a.fee ? null : zero(a.fee) ? 0 : readPrice(a.fee, cur), from = a.no || !a.from ? null : readPrice(a.from, cur);
      return { ...a, minor: fee, free: from, badFee: Number.isNaN(fee), badFrom: Number.isNaN(from) || (from !== null && fee === null && !a.no) };
    }).filter((a) => a.name || (!a.id && (a.fee || a.from)));
    for (const a of list) a.badName = !a.name || list.some((b) => b !== a && b.name.toLowerCase() === a.name.toLowerCase());
    if (list.some((a) => !a.name)) errors.push(T('Each line needs the name of the place.'));
    if (list.some((a) => a.badFee || Number.isNaN(a.free))) errors.push(T('One of the prices is not one clear number. Write only the number, such as 150.'));
    else if (list.some((a) => a.badFrom)) errors.push(T('"Free for orders from" needs a price for the delivery beside it.'));
    if (new Set(list.map((a) => a.name.toLowerCase())).size < list.length) errors.push(T('Two of the places have the same name.'));
    if (list.length && !pickup && list.every((a) => a.no)) errors.push(T('With these, nobody could order. Add a place where you deliver, or let customers pick it up.'));
    if (errors.length) return areaPage(ctx, shop, list, pickup, errors, 422);
    if (!shop.currency) db.run('UPDATE shops SET currency=? WHERE id=?', cur, shop.id);
    app.getpaid.saveAreas(shop.id, list.map((a) => ({ id: a.id, name: a.name, fee: a.minor, free_from: a.free, no: a.no })), pickup);
    return back(shop, 'delivery', 'saved');
  });

  // ---- The summary of a request. Whoever has the link can open it, so it holds no name, phone number or address of the customer.
  const HEAD = { 'referrer-policy': 'same-origin', 'x-robots-tag': 'noindex, nofollow' };
  const langFor = (ctx, o) => { const l = ctx.query.get('lang'); return LANGS.includes(l) ? l : LANGS.includes(o.lang) ? o.lang : 'en'; };
  const summary = (ctx, o, { error = '', typed = '', good = '' } = {}, status = 200) => {
    const lang = langFor(ctx, o), W = o.due === null ? ow(lang, o.kind) : { ...ow(lang, o.kind), noPrice: pw(lang).inAll }, P = pw(lang, o.kind), shop = db.get('SELECT * FROM shops WHERE id=?', o.shop_id), can = isPaused(db, shop) ? '' : app.orders.can(o, shop), site = app.pages.get(shop.id), money = (x) => showPrice(x, o.currency, lang), lines = db.all('SELECT * FROM order_lines WHERE order_id=? ORDER BY rowid', o.id), shut = isPaused(db, shop), w = shut ? null : app.getpaid.snapshot(o), open = !!w && !o.paid_at && ['confirmed', 'done'].includes(o.status), self = `/r/${o.token}?lang=${lang}`, sum = o.status === 'cancelled' && !o.paid_at ? o.total : o.due ?? o.total;
    const row = (a, b, of = '') => html`<div><dt dir="auto"${of && tongue(of)}>${a}</dt><dd dir="auto">${b}</dd></div>`;
    return page(slipPage(app, { title: fill(P.summary, o.number), tongue: lang, look: shop.look, body: html`<main class="slip"${lang === 'ar' && raw(' dir="rtl"')}><p class="by" dir="auto">${shop.name}</p><h1>${fill(P.summary, o.number)}</h1>
<p class="state"><span class="tag ${{ new: 'planned', confirmed: 'sent', done: 'sent', cancelled: 'draft' }[o.status]}">${o.missed_at ? P.ended : W[o.status]}</span>${(o.paid_at || o.back_at || (w && o.status !== 'cancelled')) && html` <span class="tag ${o.back_at ? 'draft' : o.paid_at ? 'sent' : 'planned'}">${o.back_at ? P.given : o.paid_at ? P.paid : P.unpaid}</span>`}</p>
${o.wish_at && o.status === 'confirmed' && html`<p class="note" role="status">${fill(P.asksCancel, o.number)}</p>`}${o.said && html`<p class="note"><b>${P.shopSays}</b> <span dir="auto">${o.said}</span></p>`}
<dl class="lines">${lines.map((l) => row(`${o.kind === 'order' ? `${l.count} × ` : ''}${l.name}${unitOf(l.unit) && ` (${l.unit})`}`, o.kind !== 'order' ? '' : l.price === null ? W.noPrice : money(l.price * l.count), l.name))}${o.day && row(o.kind === 'stay' ? W.arrive : W.day, localDay(o.day, lang))}${o.time && row(W.time, localTime(o.time, lang))}${o.nights && row(W.nights, o.nights)}${o.people && row(W.people, o.people)}${o.goes === 'area' ? row(`${P.delivery}, ${o.area}`, o.fee === null ? W.noPrice : o.fee ? money(o.fee) : P.free) : o.goes === 'pickup' && row(P.pickedUp, '')}</dl>
${sum !== null && html`<p class="all"><span>${o.paid_at ? P.paid : o.due !== null && o.status !== 'cancelled' && !shut ? P.toPay : W.total}</span><b dir="auto">${money(sum)}</b></p>`}${o.due === null && o.open_price > 0 && html`<p class="soft">${W.open}</p>`}
${shut && html`<p class="note">${P.shut}</p>`}${o.back_at ? html`<p class="note">${fill(P.saidBack, o.number)}</p>` : o.status === 'cancelled' && !o.missed_at && (w || o.paid_at) && html`<p class="note">${P.over}</p>`}${open && html`<section aria-labelledby="how"><h2 id="how">${P.how}</h2><p>${wayLines(w, lang).length > 1 ? P.ways : P.way}</p><ul>${wayLines(w, lang).map((l, i) => html`<li dir="auto">${l}${wayNumbers(w)[i] && html` <button type="button" class="btn copy" data-copy="#way${i}" data-bare data-said-copy="${P.copied}" aria-label="${P.copyNumber}: ${wayNumbers(w)[i]}">${P.copyNumber}</button><span id="way${i}" hidden>${wayNumbers(w)[i]}</span>`}</li>`)}</ul>${onAccount(w) && html`<p><b>${fill(P.mark, o.number)}</b></p>`}<p class="soft">${P.direct}</p>
${!o.wiped_at && onAccount(w) && html`<form method="post" action="${self}">${error && html`<p class="note bad" role="alert" id="bad" data-said>${error}</p>`}${(good || o.ref) && html`<p class="note good" role="status"${!error && raw(' data-said')}>${fill(P.sent, o.ref)}</p>`}<div class="field"><label for="ref">${o.ref ? P.other : P.ref}</label><span class="hint" id="ref-h">${P.refHint} ${P.never}</span><input id="ref" name="ref" maxlength="40" autocomplete="off" required dir="ltr" value="${typed}" aria-describedby="ref-h${error ? ' bad' : ''}"${error && raw(' aria-invalid="true"')}></div><button class="${o.ref ? '' : 'go'}">${P.send}</button></form>`}</section>`}
${can && html`<details class="cancels"><summary>${P.wantCancel}</summary><form method="post" action="${self}"><input type="hidden" name="do" value="${can}"><button>${app.orders.canSay(can, o, lang)}</button></form></details>`}
<p class="soft small">${P.made} ${localDay(localParts(o.created_at, shop.timezone).date, lang)}${lang === 'am' ? '።' : '.'} ${P.noTax}</p><div class="row tools"><button type="button" class="btn" data-print>${P.print}</button><button type="button" class="btn" data-copy="#self" data-said-copy="${P.copied}">${P.share}</button><span id="self" hidden>${config.baseUrl}/r/${o.token}</span></div>${!shut && html`${site?.is_on && site.phone && site.shown.includes('phone') && html`<p>${phoneLine(lang, site.phone)}</p>`}${(shop.chat_on || site?.is_on) && html`<p><a href="/c/${shop.key}">${P.toShop}</a></p>`}`}<p class="tools small tell">${reportLink(shop, lang)}</p></main>` }), status, HEAD);
  };
  // "Phone of the shop: …", with a number that can be pressed.
  const phoneLine = (lang, phone) => { const [a, b] = bw(lang).call.split('{1}'); return html`${a}<a href="tel:${phone.replace(/[^\d+]/g, '')}" dir="ltr">${phone}</a>${b}`; };
  const lost = (ctx) => { const lang = LANGS.includes(ctx.query.get('lang')) ? ctx.query.get('lang') : 'en'; return page(slipPage(app, { title: pw(lang).gone, tongue: lang, body: html`<main class="slip"${lang === 'ar' && raw(' dir="rtl"')}><h1>${pw(lang).gone}</h1></main>` }), 404, HEAD); };
  const found = (ctx) => { if (!app.limiter.ok(`slip:${ctx.ip}`, 120, 60000)) throw new HttpError(429, 'Please wait a minute, then try again.'); return app.getpaid.byToken(ctx.params.token); };
  router.get('/r/:token', (ctx) => { const o = found(ctx); return o ? summary(ctx, o) : lost(ctx); });
  // The link is the only key, so this form needs no other. It can leave a number for the shop to look for, and cancel or ask to cancel, as the customer can in the chat.
  router.post('/r/:token', async (ctx) => {
    const o = found(ctx); if (!o) return lost(ctx);
    const lang = langFor(ctx, o), P = pw(lang), f = await ctx.form(), typed = String(f.get('ref') || '').slice(0, 60), want = f.get('do');
    // Many customers of one phone company can share an address, so that limit is wide.
    if (!app.limiter.ok(`refip:${ctx.ip}`, 300, 3600000)) return summary(ctx, o, { error: P.wait, typed }, 429);
    if (want === 'back' || want === 'ask') { if (!isPaused(db, db.get('SELECT * FROM shops WHERE id=?', o.shop_id))) app.orders.back(o, lang, want === 'ask'); return redirect(`/r/${o.token}?lang=${lang}`, HEAD); }
    const r = readRef(typed, [o.phone, app.getpaid.snapshot(o)?.telebirr?.number]); if (r.error) return summary(ctx, o, { error: P[r.error], typed: r.error === 'secret' ? '' : typed }, 422);
    if (r.ref !== o.ref && !app.limiter.ok(`ref:${o.id}`, 10, 3600000)) return summary(ctx, o, { error: P.wait, typed }, 429);
    app.orders.setRef(o, r.ref);
    return redirect(`/r/${o.token}?lang=${lang}`, HEAD);
  });
}
