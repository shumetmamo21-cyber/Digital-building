// The owner's pages for products and for requests from customers.
import { html, raw } from '../html.js';
import { HttpError, json, readBody, redirect } from '../http.js';
import { csrf, note } from './layout.js';
import { empty, finder, head, icon, named, queryOf, sought, wrong } from './parts.js';
import { has, isPhone, sift, wordsOf } from '../find.js';
import { XLSX, tableFile } from '../table-file.js';
import { plainDigits } from '../digits.js';
import { readCsv, readSheet, SheetError } from '../sheet.js';
import { MOST_KINDS, amount, currencies, currencyOf, factsOf, kindsOf, nameOf, otherMoney, readList, readPrice, saveProduct, setStock, showPrice, syncAll, withUnit } from '../products.js';
import { shelf } from '../shelf.js';
import { joinList } from '../price-list.js';
import { MODES, MOST_SAID, WAITS, hasCard, isWritten, localDay, localTime, modesOf, stateOf } from '../orders.js';
import { anyWay } from '../getpaid.js';
import { photoRoom } from '../posts.js';
import { localParts, localToUtc, showTime } from '../time.js';
import { N, T, later, pageLang } from '../i18n.js';
import { dropForm, photoCard, photoRoutes } from './photo-list.js';
import { goTo, way } from './path.js';

// The name of the money as people say it. "ETB" says nothing to many.
const moneyOf = (shop) => ((c) => (c === 'ETB' ? T('birr') : c))(currencyOf(shop));

// A short list needs no search above it.
const FEW = 5, MOST_TABLE = 5000, MOST_ROWS = 100, FILE_ROWS = 500, PHOTO_MAX = 1.2e6;
const units = () => [T('kg'), T('litre'), T('metre'), T('pair'), T('box'), T('pack'), T('dozen'), T('hour'), T('day'), T('night'), T('person')];
const ASKS = later({
  order: ['Order products', 'They pick products and leave a name, a phone number and a place. You need at least one product.'],
  visit: ['Ask for a day and time', 'For a salon, a clinic, a repair shop or a table in a restaurant.'],
  stay: ['Ask for a stay', 'For a guesthouse: the day they arrive, and how many nights.'],
});
const WRONG = later({ big: 'That file is over 2 MB. Keep only the columns you need, and try again.', old: 'That is a very old Excel file. Open it, save it as .xlsx or .csv, and try again.', empty: 'There is nothing in that file.', damaged: 'That file could not be read. Pick a .csv or .xlsx file, or copy the cells and paste them here.' });

export function shoppingRoutes(app, router, { own, row, show, back, text, plan, planNote, tooLong, inTurn, n }) {
  const { db } = app;
  const notClear = (typed, shop) => (otherMoney(typed, currencyOf(shop)) ? T`"${typed}" is in another currency. Your prices are in ${currencyOf(shop)}. Write the price in ${currencyOf(shop)}, or change the currency on the Products page first.` : free(typed) ? T('A price has to be more than 0. For something free, leave the price empty and write "free" in the details.') : T`"${typed}" is not one clear price. Write only the number, such as 450 or 12.50.`);
  const free = (typed) => /^\D*0+(?:[.,]0+)?\D*$/.test(plainDigits(String(typed || '')));
  const money = (minor, shop) => showPrice(minor, currencyOf(shop), pageLang());
  // The name of the file stays in plain letters, so that every phone can save it.
  const table = (shop, name, slug, v) => {
    if (!app.limiter.ok(`tablefile:${shop.id}`, 20, 600000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    return { status: 200, headers: { 'content-type': XLSX, 'content-disposition': `attachment; filename="${slug}-${localParts(app.now(), shop.timezone).date}.xlsx"`, 'cache-control': 'no-store' }, body: tableFile({ name, ...v }) };
  };
  const box = (name, value, on, label, hint = '') => html`<label class="check"><input type="checkbox" name="${name}" value="${value}"${on ? raw(' checked') : ''}><span>${label}${hint && html`<br><span class="soft small">${hint}</span>`}</span></label>`;
  // Returns the problem when these facts have no room, without the facts of the kinds that they replace.
  // productId: the product that these facts take the place of, or several.
  const noRoom = async (ctx, shop, facts, productId = 0) => {
    const ids = [productId].flat().map(Number), these = ids.join(',') || '0';
    const p = app.prepared.room(shop, plan(ctx)), s = db.get(`SELECT count(*) n, coalesce(sum(length(topic)+length(body)),0) c FROM facts WHERE shop_id=? AND (kind_id IS NULL OR kind_id NOT IN (SELECT id FROM kinds WHERE product_id IN (${these})))`, shop.id), size = facts.reduce((a, f) => a + f.topic.length + f.body.length, 0);
    const was = db.get(`SELECT count(*) n, coalesce(sum(length(topic)+length(body)),0) c FROM facts WHERE kind_id IN (SELECT id FROM kinds WHERE product_id IN (${these}))`);
    // On a smaller plan, a product can always be corrected or made shorter.
    if (facts.length <= was.n && size <= Math.max(200, was.c)) return '';
    if (s.n + facts.length > p.facts) return T`Your plan allows ${n(p.facts)} facts for each shop, and each size or kind of a product counts as one. You have ${n(s.n)} now.`;
    if (s.c + size > p.factChars) return T`Your facts are full. Your plan allows ${n(p.factChars)} characters for each shop, and you have used ${n(s.c)}. Shorten or delete a few.`;
    return tooLong(shop, facts.map((f) => [f.topic, f.body]), 0, productId);
  };

  // ---- The list
  const productsPage = (ctx, shop, error = '', status) => {
    const every = shelf(db, shop.id), paged = !!app.pages.get(shop.id), on = modesOf(shop), at = `/app/s/${shop.id}/products`;
    const waits = app.waits.counts(shop.id), waiting = (p) => p.kinds.some((k) => waits.get(k.id));
    const picks = [['out', T('Sold out')], ...(waits.size ? [['waited', T('Customers wait for it')]] : []), ['noprice', T('Without a price')], ['nophoto', T('Without a photo')], ...(paged ? [['off', T('Not on your page')]] : [])], s = sought(ctx, picks), words = wordsOf(s.q);
    const PICK = { waited: waiting, out: (p) => p.kinds.some((k) => !k.stock), noprice: (p) => p.kinds.some((k) => k.price === null), nophoto: (p) => !p.photo, off: (p) => !p.on_page };
    const all = s.on ? every.filter((p) => has(words, p.name, p.about, ...p.kinds.map((k) => k.name)) && (!s.only || PICK[s.only](p))) : every, from = queryOf({ q: s.q, only: s.only }).slice(1);
    return show(ctx, { title: T('Products'), shop, tab: 'products', body: html`${planNote(ctx)}${head('Products', 'What you sell or offer. The chat uses these prices exactly, and a change counts with the next question.', html`<a class="btn ${every.length ? 'go' : ''}" href="${at}/new">${icon('plus')}Add a product</a><a class="btn" href="${at}/many">${icon('copy')}Add a whole list</a>`)}${note('bad', error)}
<div class="two"><div>${(every.length > FEW || s.on) && finder(at, s, picks, T('Search your products'), all.length)}${all.length ? html`<h2 class="sr">Your products</h2><ul class="items">${all.map((p) => html`<li id="p${p.id}" class="goods">${p.photo && html`<img src="/app/s/${shop.id}/photos/${p.photo}" alt="" loading="lazy" width="72" height="72">`}<div><h3>${p.name}</h3>${!p.on_page && paged && html`<p><span class="tag">Not on your page</span></p>`}${p.about && html`<p class="soft small">${p.about}</p>`}<ul class="kinds">${p.kinds.map((k) => html`<li><span>${k.name && html`<b>${k.name}</b> `}${k.price === null ? html`<span class="soft">No price yet</span>` : withUnit(money(k.price, shop), p.unit)}</span><form method="post" action="${at}/stock/${k.id}">${csrf(ctx)}${from && html`<input type="hidden" name="from" value="${from}">`}<input type="hidden" name="stock" value="${k.stock ? 'no' : 'yes'}"><span class="tag ${k.stock ? 'sent' : 'failed'}">${k.stock ? T('In stock') : T('Sold out')}</span><button class="plain" aria-label="${k.stock ? T`${nameOf(p, k)}: mark as sold out` : T`${nameOf(p, k)}: mark as in stock again`}">${k.stock ? T('Mark as sold out') : T('In stock again')}</button></form>${waits.get(k.id) > 0 && html`<p class="soft small">${N(waits.get(k.id), 'One customer waits for it, and gets one message when it is back.', '{1} customers wait for it, and each gets one message when it is back.')}</p>`}</li>`)}</ul><div class="row"><a class="btn plain" href="${at}/${p.id}"${named('Change', p.name)}>Change</a><form class="inline" method="post" action="${at}/${p.id}/delete" data-confirm="${T`${p.name}: ${T('Delete this product? The chat stops talking about it at once.')}`}">${csrf(ctx)}${from && html`<input type="hidden" name="from" value="${from}">`}<button class="plain danger"${named('Delete', p.name)}>Delete</button></form></div></div></li>`)}</ul>` : s.on ? '' : empty('bag', 'No products yet', 'Add what you sell, one by one or as a whole list. The chat then knows every price.', html`<a class="btn go" href="${at}/new">Add a product</a>`)}${every.length > 0 && html`<p><a class="btn" href="${at}/table" download>${icon('box')}Download as a table file</a></p><p class="soft small">It opens in Excel and Google Sheets.</p>`}</div>
<div><form class="card" id="asks" method="post" action="${at}/settings">${csrf(ctx)}<h2>What can customers do here?</h2><p>They do it in the chat box and in your Telegram bot. It is always a request, and it counts only when you confirm it.</p>${MODES.map((m) => box('asks', m, on.includes(m), T(ASKS[m][0]), T(ASKS[m][1])))}
<div class="field"><label for="currency">Currency of your prices</label><select id="currency" name="currency">${currencies.map((c) => html`<option value="${c}"${c === currencyOf(shop) ? raw(' selected') : ''}>${c} (${showPrice(125000, c, pageLang())})</option>`)}</select></div><button>Save</button>${on.length > 0 && html`<p class="soft small"><a href="/app/s/${shop.id}/requests">See the requests</a></p>`}</form>${html`<div class="card"><h2>${T('Bookings')}</h2><ul class="lines"><li><a href="/app/s/${shop.id}/bookings/setup">${T('Hours and rooms')}</a><br><span class="soft small">${T('For salons, clinics, repair shops and guesthouses: customers pick only a time or a room that is still free.')}</span></li></ul></div>`}${on.includes('order') && html`<div class="card"><h2>Orders that get paid</h2><ul class="lines"><li><a href="/app/s/${shop.id}/delivery">Where do you deliver?</a><br><span class="soft small">${T('Each place with its price. It is in the total before the customer sends it.')}</span></li><li><a href="/app/s/${shop.id}/pay">How customers pay you</a><br><span class="soft small">${T('telebirr, bank transfer or cash. Customers read it after you confirm.')}</span></li></ul></div>`}</div></div>` }, status);
  };
  // Back to the same search after a change.
  const listOf = (f) => { const was = new URLSearchParams(String(f.get('from') || '').slice(0, 1000)), s = queryOf({ q: (was.get('q') || '').slice(0, 80), only: /^[a-z]{1,10}$/.test(was.get('only') || '') ? was.get('only') : '' }); return s ? `${s.slice(1)}&` : ''; };
  router.get('/app/s/:shop/products', (ctx) => productsPage(ctx, own(ctx)));
  router.post('/app/s/:shop/products/settings', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), asks = MODES.filter((m) => f.getAll('asks').includes(m)), currency = currencies.includes(f.get('currency')) ? f.get('currency') : currencyOf(shop);
    if (asks.includes('order') && !db.get('SELECT 1 FROM products WHERE shop_id=?', shop.id)) return productsPage(ctx, shop, T('Add a product first. Then customers can order it.'), 422);
    // Another currency changes what every price means, so it is asked once.
    const priced = currency !== currencyOf(shop) && (db.get('SELECT k.price FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? AND k.price IS NOT NULL', shop.id) || db.get('SELECT fee price FROM areas WHERE shop_id=? AND fee>0', shop.id));
    if (priced && f.get('sure') !== currency) return show(ctx, { title: T('Change the currency'), shop, tab: 'products', body: html`<h1>Change the currency?</h1><p>Your numbers stay as they are. ${showPrice(priced.price, currencyOf(shop), pageLang())} becomes ${showPrice(priced.price, currency, pageLang())}, and customers see that at once.</p>${db.get('SELECT 1 n FROM areas WHERE shop_id=? AND fee>0', shop.id) && html`<p>${T('It is the same for what your delivery costs.')}</p>`}<form method="post" action="/app/s/${shop.id}/products/settings">${csrf(ctx)}<input type="hidden" name="sure" value="${currency}"><input type="hidden" name="currency" value="${currency}">${asks.map((m) => html`<input type="hidden" name="asks" value="${m}">`)}<div class="row"><button class="go">Yes, change it</button><a class="btn" href="/app/s/${shop.id}/products">Leave it as it is</a></div></form>` });
    app.getpaid.along(shop.id, () => db.run('UPDATE shops SET asks=?, currency=? WHERE id=?', asks.join(','), currency, shop.id));
    if (currency !== currencyOf(shop)) syncAll(db, { ...shop, currency }, app.now());
    return back(shop, 'products', 'saved');
  });
  router.post('/app/s/:shop/products/stock/:id', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), v = f.get('stock'), id = /^\d{1,15}$/.test(ctx.params.id) ? Number(ctx.params.id) : 0;
    if (!setStock(db, shop, id, v === 'yes', app.now())) throw new HttpError(404, 'That is not here any more.');
    return redirect(`/app/s/${shop.id}/products?${listOf(f)}ok=${v === 'yes' ? (app.waits.count(shop.id, id) ? 'instocktold' : 'instock') : 'soldout'}#p${db.get('SELECT product_id p FROM kinds WHERE id=?', id).p}`);
  });

  // The question that led here from the report.
  const wanted = (ctx) => { const id = ctx.query.get('ask'); return /^\d{1,15}$/.test(id || '') ? db.get('SELECT body FROM questions WHERE id=? AND shop_id=?', Number(id), own(ctx).id)?.body.slice(0, 300) || '' : ''; };
  // ---- One product
  const blank = () => ({ id: 0, name: '', price: '', stock: true });
  const productForm = (ctx, shop, v, errors = [], status) => {
    const at = `/app/s/${shop.id}/products`, many = v.kinds.length > 1;
    return show(ctx, { title: v.id ? T('Change a product') : T('Add a product'), shop, tab: 'products', body: html`<h1>${v.id ? T('Change a product') : T('Add a product')}</h1>${errors.map((e) => note('bad', e))}${v.ask && html`<div class="note"><p>${T('A customer asked:')} <b dir="auto">${v.ask}</b></p></div>`}<form class="mid card" method="post" action="${at}/${v.id || 'new'}">${csrf(ctx)}<button class="sr" name="do" value="save" tabindex="-1" aria-hidden="true">Save</button>
<div class="field"><label for="name">Name</label><input id="name" name="name" required maxlength="80" value="${v.name}"></div>
<div class="field"><label for="about">A few words about it <span class="hint">Optional. The chat can tell customers this</span></label><textarea id="about" name="about" maxlength="300" rows="2">${v.about}</textarea></div>
${v.kinds.map((k, i) => html`<fieldset class="kindrow"><legend class="${many ? '' : 'sr'}">${T`Size or kind ${i + 1}`}</legend><input type="hidden" name="kid" value="${k.id || ''}">${many && html`<div class="field"><label for="kname${i}">Size or kind</label><input id="kname${i}" name="kname" maxlength="40" value="${k.name}"${v.more && i === v.kinds.length - 1 ? raw(' autofocus') : ''}></div>`}<div class="field"><label for="kprice${i}">${T`Price in ${moneyOf(shop)}`}</label><input id="kprice${i}" name="kprice" inputmode="decimal" maxlength="20" value="${k.price}"${wrong(errors.length > 0 && Number.isNaN(readPrice(k.price, currencyOf(shop))))}></div><label class="check"><input type="checkbox" name="kstock" value="${i}"${k.stock ? raw(' checked') : ''}><span>In stock</span></label></fieldset>`)}
<p class="soft small">${many ? T('Leave a line empty to remove it. Without a price, the chat passes questions about it to you.') : T('Without a price, the chat passes questions about it to you.')}</p>${v.kinds.length < MOST_KINDS && html`<p><button name="do" value="more" formnovalidate>${icon('plus')}Add a size or kind</button></p>`}
<div class="field"><label for="unit">The price is for one … <span class="hint">Such as kg, pair or hour. Leave it empty for a single piece</span></label><input id="unit" name="unit" list="units" maxlength="20" value="${v.unit}"><datalist id="units">${units().map((u) => html`<option value="${u}"></option>`)}</datalist></div>
<div class="field"><label for="photo-file">Photo <span class="hint">Optional. A JPG, PNG or WebP picture</span></label><input type="hidden" id="photo-name" name="photo" value="${v.photo || ''}"><img class="photo" id="photo-view" alt="The photo of this product"${v.photo ? raw(` src="/app/s/${shop.id}/photos/${v.photo}"`) : raw(' hidden')}><input type="file" id="photo-file" accept="image/jpeg,image/png,image/webp" data-most="800" data-to="/app/s/${shop.id}/photos" data-csrf="${ctx.csrf}"><div class="row"><span class="hint" id="photo-note" role="status"></span><button type="button" class="plain danger" id="photo-drop"${v.photo ? '' : raw(' hidden')}>Remove photo</button></div></div>${app.pages.get(shop.id) && html`<input type="hidden" name="onpage" value="asked">${box('onpage', 'yes', v.on_page !== 0, T('Show it on my page'), T('Without the tick, only your page leaves it out. The chat still knows it.'))}`}
<button class="go" name="do" value="save">Save</button><p><a href="${at}">Back to products</a></p></form>` }, status);
  };
  const formOf = (shop, p) => ({ id: p.id, name: p.name, about: p.about, unit: p.unit, photo: p.photo, on_page: p.on_page, kinds: kindsOf(db, p.id).map((k) => ({ id: k.id, name: k.name, price: k.price === null ? '' : amount(k.price), stock: !!k.stock })) });
  router.get('/app/s/:shop/products/new', (ctx) => productForm(ctx, own(ctx), { ask: wanted(ctx), id: 0, name: '', about: '', unit: '', photo: null, kinds: [blank()] }));
  // Checks a typed product. Returns it ready to be saved, and what is wrong in plain words.
  const check = (shop, v) => {
    const errors = [], kinds = v.kinds.map((k) => ({ ...k, minor: readPrice(k.price, currencyOf(shop)) }));
    if (!v.name) errors.push(T('Please write a name.'));
    for (const k of kinds) if (Number.isNaN(k.minor)) errors.push(notClear(k.price, shop));
    if (kinds.length > 1 && kinds.some((k) => !k.name)) errors.push(T('Each size or kind needs a name, because this product has more than one.'));
    if (new Set(kinds.map((k) => k.name.toLowerCase())).size < kinds.length && kinds.every((k) => k.name)) errors.push(T('Two of the sizes or kinds have the same name.'));
    return { errors, product: { name: v.name, about: v.about, unit: v.unit, photo: v.photo, kinds: kinds.map((k) => ({ id: k.id, name: k.name, price: k.minor, stock: k.stock })) } };
  };
  const save = async (ctx, shop, old) => {
    const f = await ctx.form(), names = f.getAll('kname'), ids = f.getAll('kid').map(Number), stocked = f.getAll('kstock'), mine = new Set(old ? kindsOf(db, old.id).map((k) => k.id) : []);
    const line = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
    const all = f.getAll('kprice').slice(0, Math.max(MOST_KINDS, mine.size)).map((price, i) => ({ id: mine.has(ids[i]) ? ids[i] : 0, name: line(names[i], 40), price: line(price, 20), stock: stocked.includes(String(i)) }));
    const v = { id: old?.id || 0, name: text(f, 'name', 80).replace(/\n/g, ' '), about: text(f, 'about', 300), unit: text(f, 'unit', 20).replace(/\n/g, ' '), photo: /^[\w-]+\.\w+$/.exec(text(f, 'photo', 70))?.[0] || null, on_page: f.has('onpage') ? (f.getAll('onpage').includes('yes') ? 1 : 0) : (old?.on_page ?? 1), kinds: all.length ? all : [blank()] };
    if (f.get('do') === 'more' && v.kinds.length < MOST_KINDS) return productForm(ctx, shop, { ...v, more: true, kinds: [...v.kinds, blank()] });
    // An empty line is a removed one.
    const left = v.kinds.length > 1 ? v.kinds.filter((k) => k.name || k.price) : v.kinds, { errors, product } = check(shop, { ...v, kinds: left.length ? left : [v.kinds[0]] });
    const pic = v.photo && app.posts.readPhoto(shop.id, v.photo);
    if (v.photo && !pic) { v.photo = product.photo = null; errors.push(T('Your photo is no longer here, because the page was open for a long time. Please add it again.')); }
    if (pic && pic.data.length > PHOTO_MAX) errors.push(T('This photo is too large for customers with a slow connection. Pick a smaller one, or use a newer browser, which makes it smaller by itself.'));
    if (!errors.length) { const full = await noRoom(ctx, shop, factsOf(shop, product, product.kinds), old?.id); if (full) errors.push(full); }
    if (errors.length) return productForm(ctx, shop, v, errors, 422);
    if (!shop.currency) db.run('UPDATE shops SET currency=? WHERE id=?', currencyOf(shop), shop.id);
    const saved = saveProduct(db, shop, old?.id, product, app.now());
    db.run('UPDATE products SET on_page=? WHERE id=?', v.on_page, saved);
    if (old?.photo && old.photo !== product.photo) app.posts.dropPhoto(shop.id, old.photo);
    return back(shop, 'products', 'saved');
  };
  router.post('/app/s/:shop/products/new', inTurn((ctx) => save(ctx, own(ctx), null)));

  // ---- Many at once
  const manyPage = (ctx, shop, { list = '', error = '' } = {}, status) => show(ctx, { title: T('Add a whole list'), shop, tab: 'products', body: html`<h1>Add a whole list</h1>${note('bad', error)}${app.lists.on() && photoCard(app, ctx, shop, { main: 'go' })}<form class="mid card" method="post" action="/app/s/${shop.id}/products/many">${csrf(ctx)}<p>Paste your price list, one product on each line. Or pick a table file, such as one from Excel or Google Sheets. You check everything before it is saved.</p>
<div class="field"><label for="table-file">A table file <span class="hint">.xlsx or .csv, with the names in one column and the prices in another</span></label><input type="file" id="table-file" accept=".csv,.tsv,.txt,.xlsx,text/csv" data-to="/app/s/${shop.id}/products/file" data-csrf="${ctx.csrf}"><span class="hint" id="table-note" role="status"></span></div>
<div class="field"><label for="list">Your list</label><textarea id="list" name="list" rows="10" required maxlength="60000" placeholder="Clay pot (small) - 450 birr&#10;Clay pot (large) - 700 birr&#10;Coffee beans - 800 birr per kg">${list}</textarea></div><button class="${app.lists.on() && !list ? '' : 'go'}">Read the list</button><p><a href="/app/s/${shop.id}/products">Back to products</a></p></form>` }, status);
  router.get('/app/s/:shop/products/many', (ctx) => manyPage(ctx, own(ctx)));
  // Turns a table file into lines, which the page puts into the box. Nothing is saved here.
  router.post('/app/s/:shop/products/file', async (ctx) => {
    const shop = own(ctx);
    ctx.checkCsrf(ctx.req.headers['x-csrf']);
    if (!app.limiter.ok(`table:${shop.id}`, 60, 3600000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    let buf;
    try { buf = await readBody(ctx.req, 2e6 + 1000); } catch (e) { if (e.status === 413) return json({ error: T(WRONG.big) }, 413); throw e; }
    try {
      const rows = readSheet(buf), lines = [];
      let size = 0;
      for (const r of rows.slice(0, FILE_ROWS)) { const l = r.map((c) => c.slice(0, 300).replace(/\s+/g, ' ')).join('\t'); if ((size += l.length + 1) > 60000) break; lines.push(l); }
      return json({ list: lines.join('\n'), ...(lines.length < rows.length ? { note: T`Only the first ${n(lines.length)} lines of the file are in the box below. Read these first, and put the rest into a second file.` } : {}) });
    } catch (e) { if (!(e instanceof SheetError)) throw e; return json({ error: T(WRONG[e.message] || WRONG.damaged) }, 422); }
  });
  // What a line of the list does to the products that are there already.
  const does = (x, w, shop) => {
    if (!w || w.is === 'new') return '';
    const cur = currencyOf(shop), price = (m) => (m === null ? T('no price') : showPrice(m, cur, pageLang()));
    const say = w.is === 'which' ? T`You have this in several sizes or kinds: ${w.kinds.filter(Boolean).join(', ')}. Write below which one it is.` : w.is === 'size' ? T('A new size or kind of a product that you have.')
      : x.check ? T('You have this product already.') : w.was !== x.price && x.price !== null ? T`Changes your price from ${price(w.was)} to ${price(x.price)}.` : x.price === null && w.was !== null ? T`You have this already. The price stays ${price(w.was)}.` : T('You have this already, with the same price.'), named = w.is === 'name' ? ` ${T`Your “${w.from}” becomes “${w.to}”.`}` : '';
    return html`<p class="small does${w.is === 'which' || (w.was !== x.price && x.price !== null) ? '' : ' soft'}">${say}${named}</p>`;
  };
  const checkPage = (ctx, shop, items, { error = '', more = 0, of = [], photo = null } = {}, status) => show(ctx, { title: T('Check your list'), shop, tab: photo && shop.step ? '' : 'products', body: html`${photo && shop.step && way('facts', shop)}<h1>${N(items.length, 'Check this product', 'Check these {1} products')}</h1>${note('bad', error)}${photo ? html`<p class="lead">Hold each line against your photo. Correct what is wrong, and take the tick away from what you don't want. Nothing is saved yet.</p>` : html`<p class="lead">Correct what is wrong, and take the tick away from what you don't want. Nothing is saved yet.</p>`}${photo?.more && note('warn', T('There is more on the photo than stands here. When you have saved these, take a photo of the rest.'))}${more > 0 && note('warn', T`Only the first ${MOST_ROWS} are here. Add the other ${more} afterwards.`)}${items.some((x) => x.check) && note('warn', photo ? T('Please look at the lines with a mark. Their price could not be read for certain, or the same thing stands there twice. A line needs a price to be saved.') : T('Lines with a mark had no single clear price. Please write it, or leave it empty.'))}${items.some((x) => x.other) && note('warn', T`Some prices are in another currency than yours, which is ${currencyOf(shop)}. If all are, change the currency on the Products page first.`)}${of.some((w) => w && w.is !== 'new') && html`<p>Lines with products that you have already change those, so nothing stands there twice. Your other products stay as they are.</p>`}
<div class="${photo ? 'withphoto' : ''}">${photo && html`<a class="sheetphoto" href="/app/s/${shop.id}/products/photo/${photo.photo}" target="_blank"><img src="/app/s/${shop.id}/products/photo/${photo.photo}" alt="${T('Your photo. Press it to see it large.')}"></a>`}<form method="post" action="/app/s/${shop.id}/products/save">${csrf(ctx)}${photo && html`<input type="hidden" name="photo" value="${photo.photo}">`}<ul class="items checks">${items.map((x, i) => html`<li class="${x.check ? 'eye' : ''}"><label class="check"><input type="checkbox" name="on" value="${i}"${x.off ? '' : raw(' checked')}><span class="sr">${T`Add line ${i + 1}`}</span></label><div class="field wide"><label for="n${i}">${T('Name')}<span class="sr"> ${i + 1}</span></label><input id="n${i}" name="n" maxlength="80" value="${x.name}">${does(x, of[i], shop)}</div><div class="field"><label for="k${i}">${T('Size or kind')}<span class="sr"> ${i + 1}</span></label><input id="k${i}" name="k" maxlength="40" value="${x.kind}"></div><div class="field"><label for="p${i}">${T`Price in ${moneyOf(shop)}`}<span class="sr"> ${i + 1}</span>${x.check && html` <span class="tag planned">Please look</span>`}</label><input id="p${i}" name="p" inputmode="decimal" maxlength="20" value="${x.typed ?? (x.price === null ? '' : amount(x.price))}"></div><div class="field"><label for="u${i}">${T('For one …')}<span class="sr"> ${i + 1}</span></label><input id="u${i}" name="u" maxlength="20" value="${x.unit}"></div><label class="check"><input type="checkbox" name="s" value="${i}"${x.stock ? raw(' checked') : ''}><span>${T('In stock')}<span class="sr"> ${i + 1}</span></span></label><input type="hidden" name="a" value="${x.about}"></li>`)}</ul>${photo && html`<label class="check"><input type="checkbox" name="looked" value="yes" required><span>I held each line against the photo, and the prices are right.</span></label>`}<button class="go">Save these products</button>${!photo && html` <a class="btn plain" href="/app/s/${shop.id}/products/many">Start again</a>`}</form></div>${photo && dropForm(ctx, shop, photo.photo)}` }, status);
  router.post('/app/s/:shop/products/many', async (ctx) => {
    const shop = own(ctx), list = text0((await ctx.form()).get('list'));
    if (!app.limiter.ok(`list:${shop.id}`, 120, 3600000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    const all = readList(list, readCsv, currencyOf(shop)).map((x) => ({ ...x, name: x.name.slice(0, 80), kind: x.kind.slice(0, 40) }));
    if (!all.length) return manyPage(ctx, shop, { list, error: T('No product was found in that. Write one on each line, with its price.') }, 422);
    const some = all.slice(0, MOST_ROWS), { of } = joinList(shelf(db, shop.id), some);
    // A product that is sold out stays so until the owner says something else, because a price list seldom tells.
    return checkPage(ctx, shop, some.map((x, i) => (of[i].stock === 0 ? { ...x, stock: 0 } : x)), { more: all.length - MOST_ROWS, of });
  });
  photoRoutes(app, router, { own, checkPage });
  const text0 = (s) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, 60000);
  router.post('/app/s/:shop/products/save', inTurn(async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), photo = app.lists.of(shop.id, f.get('photo')); if (f.get('photo') && !photo) throw new HttpError(410, 'This list was saved already, or its photo is deleted after 24 hours. Look at your products first. If something is missing, take the photo again.');
    const get = (k) => f.getAll(k), on = new Set(get('on')), stock = new Set(get('s')), [ks, ps, us, as] = ['k', 'p', 'u', 'a'].map(get), one = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
    const items = get('n').slice(0, MOST_ROWS).map((name, i) => { const typed = one(ps[i], 20), price = readPrice(typed, currencyOf(shop)); return { name: one(name, 80), kind: one(ks[i], 40), typed, price: Number.isNaN(price) ? null : price, bad: Number.isNaN(price), unit: one(us[i], 20), about: one(as[i], 300), stock: stock.has(String(i)) ? 1 : 0, off: !on.has(String(i)) }; });
    const use = items.filter((x) => !x.off), again = (error) => { const { of } = joinList(shelf(db, shop.id), use), at = new Map(use.map((x, i) => [x, of[i]])); return checkPage(ctx, shop, items.map((x) => ({ ...x, check: !x.off && x.bad })), { error, photo, of: items.map((x) => at.get(x)) }, 422); };
    if (!use.length) return again(T('Tick at least one product.'));
    if (use.some((x) => !x.name)) return again(T('Each product needs a name. Take the tick away from empty lines.'));
    const unclear = use.find((x) => x.bad); if (unclear) return again(notClear(unclear.typed, shop));
    // From a photo, no line goes in without a price, and none before the owner says that they compared them.
    const bare = photo && use.find((x) => x.price === null); if (bare) { for (const x of use) x.bad ||= x.price === null; return again(T`“${bare.name}” has no price. Write it, or take the tick away.`); }
    if (photo && f.get('looked') !== 'yes') return again(T('Hold each line against the photo, and then tick the box under the list.'));
    const { changed, fresh, of } = joinList(shelf(db, shop.id), use), which = of.findIndex((w) => w.is === 'which');
    if (which >= 0) return again(T`“${use[which].name}” has several sizes or kinds. Write which one the price is for, or take the tick away.`);
    const all = [...changed, ...fresh], full = await noRoom(ctx, shop, all.flatMap((p) => factsOf(shop, p, p.kinds)), changed.map((p) => p.id));
    if (full) return again(full);
    db.tx(() => { if (!shop.currency) db.run('UPDATE shops SET currency=? WHERE id=?', currencyOf(shop), shop.id); for (const p of all) saveProduct(db, shop, p.id || null, p, app.now()); });
    if (photo) { app.lists.drop(shop.id); if (shop.step) { goTo(db, shop, 'try'); return back(shop, 'start?at=try', 'saved'); } }
    return back(shop, 'products', 'saved');
  }));
  router.get('/app/s/:shop/products/table', (ctx) => {
    const shop = own(ctx), rows = shelf(db, shop.id).flatMap((p) => p.kinds.map((k) => [p.name, k.name, k.price === null ? null : k.price / 100, currencyOf(shop), p.unit, k.stock ? T('Yes') : T('No'), p.about]));
    return table(shop, T('Products'), 'products', { head: [T('Name'), T('Size or kind'), T('Price'), T('Currency'), T('Unit'), T('In stock'), T('About')], rows, wide: [32, 18, 12, 9, 12, 10, 50] });
  });
  // After the pages with a name of their own, so that "new" and "many" are never taken for a number.
  router.get('/app/s/:shop/products/:id', (ctx) => { const shop = own(ctx); return productForm(ctx, shop, formOf(shop, row('products', ctx.params.id, shop.id))); });
  router.post('/app/s/:shop/products/:id', inTurn((ctx) => { const shop = own(ctx); return save(ctx, shop, row('products', ctx.params.id, shop.id)); }));
  router.post('/app/s/:shop/products/:id/delete', inTurn(async (ctx) => {
    const shop = own(ctx), p = row('products', ctx.params.id, shop.id), f = await ctx.form();
    const was = { ...p, kinds: kindsOf(db, p.id) };
    const key = app.undo.remove(ctx, shop, 'product', p, () => { db.run('DELETE FROM products WHERE id=?', p.id); if (p.photo) app.posts.dropPhoto(shop.id, p.photo); }, { name: p.name, to: `/app/s/${shop.id}/products#p${p.id}`, room: () => noRoom(ctx, shop, factsOf(shop, was, was.kinds)), photo: p.photo, most: photoRoom(plan(ctx).key) });
    return redirect(`/app/s/${shop.id}/products?${listOf(f)}ok=deleted&undo=${key}`);
  }));

  // ---- Requests from customers
  const SHOWN = { new: ['new'], confirmed: ['confirmed'], finished: ['done', 'cancelled'] };
  // Whoever asks to cancel waits for an answer too, so it stands in both places.
  const IN = { new: WAITS, confirmed: "status='confirmed'", finished: "status IN ('done','cancelled')" };
  const linesOf = (shop) => new Map(db.all("SELECT l.order_id id, group_concat(l.count || ' × ' || l.name || CASE WHEN l.unit!='' THEN ' (' || l.unit || ')' ELSE '' END, char(10)) say, group_concat(l.name, ' ') names FROM order_lines l JOIN orders o ON o.id=l.order_id WHERE o.shop_id=? GROUP BY l.order_id", shop.id).map((l) => [l.id, l]));
  // Looks through all requests, whatever became of them, the newest first.
  const lookFor = async (shop, { q, only }) => {
    if (!app.limiter.ok(`find:${shop.id}`, 20, 60000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    const now = app.now(), since = only === 'today' ? localToUtc(localParts(now, shop.timezone).date, '00:00', shop.timezone) ?? now - 86400000 : only ? now - (only === 'week' ? 7 : 30) * 86400000 : 0;
    const all = db.all('SELECT o.*, c.id chat, c.tg_chat tg FROM orders o LEFT JOIN chats c ON c.id=o.chat_id WHERE o.shop_id=? AND o.created_at>=? ORDER BY o.id DESC', shop.id, since);
    if (!q) return all;
    const lines = linesOf(shop), words = wordsOf(q), number = /^#?\d{1,7}$/.test(q) ? Number(q.replace('#', '')) : 0;
    return sift(all, (o) => (o.name + o.place + o.note).length + (lines.get(o.id)?.names.length || 0), (o) => o.number === number || isPhone(q, o.phone) || has(words, o.name, o.place, o.note, lines.get(o.id)?.names), () => app.closing);
  };
  router.get('/app/s/:shop/requests/table', (ctx) => {
    const shop = own(ctx), lines = linesOf(shop), when = (ms) => { const p = localParts(ms, shop.timezone); return `${p.date} ${p.time}`; };
    const rows = db.all('SELECT * FROM orders WHERE shop_id=? ORDER BY id DESC LIMIT ?', shop.id, MOST_TABLE).map((o) => [o.number, when(o.created_at), stateOf(o), o.kind === 'order' ? lines.get(o.id)?.say : lines.get(o.id)?.names, o.total === null ? null : o.total / 100, o.open_price && o.due === null ? T('Yes') : '', o.due === null ? null : o.due / 100, o.total === null && o.due === null ? '' : o.currency, o.day, o.time, o.nights, o.people, o.name, o.phone, o.place, o.note, o.goes === 'pickup' ? T('Picked up') : o.area, o.paid_at ? when(o.paid_at) : '', o.ref, o.back_at ? when(o.back_at) : '', isWritten(o) ? T('Yes') : '']);
    return table(shop, T('Requests'), 'requests', { head: [T('Request'), T('Made on'), T('State'), T('What they asked for'), T('Total'), T('A price is still open'), T('To pay'), T('Currency'), T('Day'), T('Time'), T('Nights'), T('People'), T('Name'), T('Phone'), T('Place'), T('Note'), T('Delivery'), T('Paid'), T('Number of the payment'), T('Money given back'), T('Written down by you.').replace(/[.።]$/, '')], rows, wide: [9, 17, 12, 40, 12, 12, 12, 9, 12, 8, 8, 8, 22, 18, 28, 32, 22, 17, 20, 17, 12] });
  });
  router.get('/app/s/:shop/requests', async (ctx) => {
    const shop = own(ctx), want = Object.hasOwn(SHOWN, ctx.query.get('show')) ? ctx.query.get('show') : 'new', at = Math.max(0, Math.min(1000, parseInt(ctx.query.get('page'), 10) || 0)), base = `/app/s/${shop.id}/requests`;
    const picks = [['today', T('Today')], ['week', T('The last 7 days')], ['month', T('The last 30 days')]], s = sought(ctx, picks), hits = s.on ? await lookFor(shop, s) : [];
    const all = s.on ? hits.slice(at * 30, at * 30 + 31) : db.all(`SELECT o.*, c.id chat, c.tg_chat tg FROM orders o LEFT JOIN chats c ON c.id=o.chat_id WHERE o.shop_id=? AND ${IN[want]} ORDER BY o.id ${want === 'new' ? '' : 'DESC'} LIMIT 31 OFFSET ?`, shop.id, at * 30), count = (k) => db.get(`SELECT count(*) n FROM orders WHERE shop_id=? AND ${IN[k]}`, shop.id).n;
    const list = s.on ? { q: s.q, only: s.only } : { show: want }, any = db.get('SELECT count(*) n FROM orders WHERE shop_id=?', shop.id).n, did = /^\d{1,15}$/.exec(ctx.query.get('did') || '')?.[0], just = did && !s.on && !all.some((o) => o.id === Number(did)) ? db.get('SELECT o.*, c.tg_chat tg FROM orders o LEFT JOIN chats c ON c.id=o.chat_id WHERE o.shop_id=? AND o.id=?', shop.id, did) : null;
    const ways = anyWay(app.getpaid.ways(shop.id)), certain = (o) => app.orders.certain(o), cur = (o) => o.currency || currencyOf(shop);
    // The amount is asked for only when plain code can't know it.
    const at1 = /^\d{1,15}$/.exec(ctx.query.get('at') || '')?.[0], typed = String(ctx.query.get('typed') || '').slice(0, 20), typedLine = String(ctx.query.get('line') || '').slice(0, MOST_SAID), said1 = ctx.query.get('ok') === 'linecard' ? at1 : '', again = (o) => at1 === String(o.id) && ['badamount', 'lowamount'].includes(ctx.query.get('ok')), unit = (o) => (cur(o) === 'ETB' ? T('birr') : cur(o));
    // The request that has to be put right stands on top, on whatever page it was.
    const wrong1 = at1 && ['badamount', 'lowamount', 'linecard'].includes(ctx.query.get('ok')) && !all.some((o) => String(o.id) === at1) && db.get('SELECT o.*, c.id chat, c.tg_chat tg FROM orders o LEFT JOIN chats c ON c.id=o.chat_id WHERE o.shop_id=? AND o.id=?', shop.id, at1); if (wrong1) all.unshift(wrong1);
    const amountField = (o, must = false) => html`<div class="field amount"><label for="amount${o.id}">${o.kind === 'order' && o.open_price ? T`Everything to pay, goods and delivery together, in ${unit(o)}` : T`To pay, in ${unit(o)}`}${o.kind === 'order' && o.open_price > 0 && o.total > 0 && html` <span class="hint">${T`So far it is ${showPrice(o.total, cur(o), pageLang())}`}</span>`}${!must && html` <span class="hint">Optional. With it, the customer reads how to pay you</span>`}</label><input id="amount${o.id}" name="amount" inputmode="decimal" maxlength="20"${must && raw(' required')} value="${again(o) ? typed : must && o.due !== null ? amount(o.due) : ''}"${wrong(again(o))}>${again(o) && ctx.query.get('ok') === 'lowamount' && html`<label class="check"><input type="checkbox" name="sure" value="yes"><span>${T('Yes, it is less than the goods alone')}</span></label>`}</div>`;
    const pays = (o, act, label, cls = '', extra = '', ask = '') => html`<form class="inline" method="post" action="${base}/${o.id}/pay"${raw(ask && ` data-confirm="${T(ask).replace(/"/g, '&quot;')}"`)}>${csrf(ctx)}<input type="hidden" name="act" value="${act}">${extra}<button class="${cls}"${named(label, T`Request ${o.number}`)}>${T(label)}</button></form>`;
    const live = (o) => ['confirmed', 'done'].includes(o.status), owed = (o) => live(o) && !o.paid_at && (!!o.pay || o.kind === 'order');
    const money2 = (o) => (!live(o) ? (o.back_at ? html`<p class="small">${T`You gave the money back on ${showTime(o.back_at, shop.timezone)}.`}</p>` : o.missed_at ? '' : o.paid_at ? html`<p class="note small">${T('This request was paid, and then cancelled. Did you give the money back?')}</p>` : o.ref && html`<p class="note small">${T('The customer says it is paid. Number of the payment:')} <b dir="ltr">${o.ref}</b><br>${T('Look in your own account. If the money came, give it back.')}</p>`) : html`${o.due !== null && html`<p class="small">${o.paid_at ? T`Paid: ${showPrice(o.due, cur(o), pageLang())}` : T`To pay: ${showPrice(o.due, cur(o), pageLang())}`}</p>`}${o.ref && !o.paid_at && html`<p class="note small">${T('The customer says it is paid. Number of the payment:')} <b dir="ltr">${o.ref}</b><br>${T('Look for it in your own account first. This app can\'t check a payment.')}</p>`}${!o.paid_at && !o.wiped_at && ways && (o.pay ? html`<details class="small"${again(o) && raw(' open')}><summary>${T('Change the amount')}</summary>${pays(o, 'ask', 'Send the new amount', '', amountField(o, true))}</details>` : pays(o, 'ask', 'Send how to pay', '', amountField(o, true)))}`);
    // One line in the shop's own words goes along with the answer.
    const saidField = (o) => html`<div class="field"><label for="line${o.id}">${T('A line for the customer')} <span class="hint">${T('Optional')}</span></label><input id="line${o.id}" name="line" maxlength="${MOST_SAID}" value="${at1 === String(o.id) ? typedLine : ''}"></div>`;
    const press = (o, to, label, cls = '') => html`<form class="inline" method="post" action="${base}/${o.id}">${csrf(ctx)}<input type="hidden" name="from" value="${o.status}"><input type="hidden" name="to" value="${to}"><button class="${cls}"${named(label, T`Request ${o.number}`)}>${T(label)}</button></form>`;
    // A press on the first button is what Enter does in the box, so Confirm stands first.
    const answers = (o, first) => html`<form class="reply" method="post" action="${base}/${o.id}">${csrf(ctx)}<input type="hidden" name="from" value="new">${ways && !o.paid_at && !o.wiped_at && certain(o) === null && amountField(o)}<details class="small"${at1 === String(o.id) && typedLine && raw(' open')}><summary>${T('Add a line for the customer')}</summary>${saidField(o)}</details><div class="row">${!o.wiped_at && html`<button name="to" value="confirmed" class="${first ? 'go' : ''}"${named('Confirm', T`Request ${o.number}`)}>${T('Confirm')}</button>`}<button name="to" value="cancelled" data-confirm="${`${T`Request ${o.number}`}: ${T('Cancel this request? The customer is told at once.')}`}"${named("I can't", T`Request ${o.number}`)}>${T("I can't")}</button></div></form>`;
    const cancels = (o) => html`<details class="cancels"${(o.wish_at && o.status === 'confirmed') || said1 === String(o.id) ? raw(' open') : ''}><summary>${T('Cancel it')}<span class="sr">: ${T`Request ${o.number}`}</span></summary><form id="end${o.id}" method="post" action="${base}/${o.id}">${csrf(ctx)}<input type="hidden" name="from" value="${o.status}"><input type="hidden" name="to" value="cancelled">${saidField(o)}<p class="soft small">${T('The customer is told at once.')}</p><button${named('Cancel it', T`Request ${o.number}`)}>${T('Cancel it')}</button></form></details>`;
    // With their own phone, the owner reaches a customer who has closed the website. Whoever ordered in Telegram has read it there. No service in between, and no cost.
    const reach = (o) => { const to = o.phone.replace(/[^\d+]/g, ''); if (o.wiped_at || o.tg || o.status === 'new' || o.by_customer || o.missed_at || (o.status === 'done' && !(o.pay && !o.paid_at) && did !== String(o.id))) return ''; const say = app.orders.brief(shop, o);
      // Android wants ?body= and iPhones &body=. Both understand the two together.
      return html`<div class="row reach">${to && html`<a class="btn" href="sms:${to}?&body=${encodeURIComponent(say)}"${named('Send it by SMS', T`Request ${o.number}`)}>${icon('mobile')}${T('Send it by SMS')}</a>`}<button type="button" data-copy="#say${o.id}" data-share hidden>${T('Share')}</button><pre id="say${o.id}" hidden>${say}</pre></div>`; };
    const item = (o, i) => { const free = app.orders.canMiss(shop, o), asks = o.wish_at && o.status === 'confirmed'; return html`<li id="r${o.id}"><div class="between"><h3>${T`Request ${o.number}`}</h3><span class="tag ${{ new: 'planned', confirmed: 'sent', done: 'sent', cancelled: 'draft' }[o.status]}">${stateOf(o)}</span>${o.back_at ? html` <span class="tag draft">${T('Money given back')}</span>` : (o.paid_at || (live(o) && o.pay)) && html` <span class="tag ${o.paid_at ? 'sent' : 'planned'}">${o.paid_at ? T('Paid') : T('Not paid yet')}</span>`}</div><p class="soft small">${showTime(o.created_at, shop.timezone)}${isWritten(o) ? `. ${T('Written down by you.')}` : ''}${o.by_customer ? `. ${T('The customer took it back.')}` : o.wish_at && o.status === 'cancelled' ? `. ${T('The customer asked for it.')}` : ''}${o.moved_at ? `. ${T('You gave it another time.')}` : ''}</p>${asks && html`<div class="note"><p><b>${T('The customer asks to cancel this.')}</b> ${T('It still counts until you answer.')}</p><div class="row">${pays(o, 'keep', 'Keep it')}<a class="btn" href="#end${o.id}"${named('Cancel it', T`Request ${o.number}`)}>${T('Cancel it')}</a></div></div>`}<p class="body">${app.orders.sums(o, pageLang(), true)}</p>${money2(o)}${o.said && html`<p class="small">${T('You wrote to the customer:')} <span dir="auto">${o.said}</span></p>`}${o.wiped_at ? html`<p class="soft small">The name, phone number and place were deleted, as the privacy page says.</p>` : html`<dl class="who"><div><dt>Name</dt><dd dir="auto">${o.name}</dd></div>${o.phone && html`<div><dt>Phone</dt><dd><a href="tel:${o.phone.replace(/[^\d+]/g, '')}" dir="ltr">${o.phone}</a></dd></div>`}${o.place && html`<div><dt>Place</dt><dd dir="auto">${o.place}</dd></div>`}${o.note && html`<div><dt>Note</dt><dd dir="auto">${o.note}</dd></div>`}</dl>`}${reach(o)}${o.status === 'new' && answers(o, !i)}
<div class="row">${o.status === 'confirmed' && html`${owed(o) && pays(o, 'paid', 'It is paid', o.pay && !i ? 'go' : '')}${press(o, 'done', 'It is done', i || (o.pay && owed(o)) || asks ? '' : 'go')}${free && pays(o, 'missed', 'Did not come', '', '', 'Nobody came? The customer gets no message.')}`}${['new', 'confirmed'].includes(o.status) && o.kind !== 'order' && !o.wiped_at && html`<a class="btn" href="${base}/${o.id}/time"${named('Another time', T`Request ${o.number}`)}>${T('Another time')}</a>`}${o.status === 'done' && owed(o) && pays(o, 'paid', 'It is paid', o.pay && !i ? 'go' : '')}${app.orders.owesBack(o) && pays(o, 'back', 'Money given back', '', '', 'Did you give the money back? The customer is told.')}${['done', 'cancelled'].includes(o.status) && !o.by_customer && !o.wiped_at && press(o, 'confirmed', 'Open it again')}${live(o) && o.paid_at && pays(o, 'unpaid', 'Not paid after all', 'plain', '', 'Mark this request as not paid? The customer is told.')}${o.token && live(o) && html`<a class="btn plain" href="/r/${o.token}?lang=${pageLang()}" target="_blank"${named('Summary', T`Request ${o.number}`)}>Summary</a>`}${o.chat && html`<a class="btn plain" href="/app/s/${shop.id}/chats/${o.chat}"${named('See the chat', T`Request ${o.number}`)}>See the chat</a>`}${!o.wiped_at && html`<form class="inline" method="post" action="${base}/${o.id}/forget" data-confirm="Delete the name, phone number, place and note of this customer?">${csrf(ctx)}<button class="plain danger"${named('Delete their details', T`Request ${o.number}`)}>Delete their details</button></form>`}</div>${live(o) && cancels(o)}</li>`; };
    const tab = (k, label) => html`<a href="${base}?show=${k}"${k === want && !s.on ? raw(' aria-current="page"') : ''}>${T(label)} <span class="n ${k === 'new' && count(k) ? '' : 'rest'}">${n(count(k))}</span></a>`;
    const none = !modesOf(shop).length ? empty('bag', 'Requests are off', 'Customers can order products, or ask for a day and time, when you turn it on.', html`<a class="btn go" href="/app/s/${shop.id}/products#asks">Turn it on</a>`) : empty('check', want === 'new' ? 'Nothing is waiting' : 'Nothing here yet', want === 'new' ? 'A new request comes here, to your email, and to your Telegram if it is connected.' : 'Requests come here when you confirm or finish them.');
    return show(ctx, { title: T('Requests'), shop, tab: 'requests', body: html`${head('Requests', 'What customers asked for in the chat or in Telegram. It counts only when you confirm it. The customer reads your answer in the chat.')}${planNote(ctx)}${modesOf(shop).some((m) => m !== 'order') && html`<p><a class="btn" href="/app/s/${shop.id}/bookings">${icon('clock')}${T('Bookings by day and week')}</a></p>`}${/* A salon that takes no orders writes down a booking. */ modesOf(shop).length > 0 && !modesOf(shop).includes('order') ? html`<p><a class="btn" href="/app/s/${shop.id}/bookings#add">${icon('edit')}${T('Write down a booking that came by phone')}</a></p>` : db.get('SELECT 1 n FROM products WHERE shop_id=?', shop.id) && html`<p><a class="btn" href="${base}/write">${icon('edit')}${T('Write down an order that came by phone')}</a></p>`}${!ways && modesOf(shop).length > 0 && any > 0 && html`<p class="small">${T('Do customers pay you by telebirr or bank transfer?')} <a href="/app/s/${shop.id}/pay">${T('Write down once how they pay you')}</a>. ${T('Then each confirmed request says it.')}</p>`}<nav class="seg" aria-label="Which requests">${tab('new', 'Waiting')}${tab('confirmed', 'Confirmed')}${tab('finished', 'Finished')}</nav>${(s.on || any > FEW) && finder(base, s, picks, T('Search by name, phone, number or product'), hits.length)}${just && html`<div class="card small" id="just"><b>${T`Request ${just.number}`}</b> <span class="tag">${stateOf(just)}</span><br>${!just.wiped_at && html`<span dir="auto">${just.name}</span>, <a href="tel:${just.phone.replace(/[^\d+]/g, '')}" dir="ltr">${just.phone}</a>`}${reach(just)}<p><a href="${base}?show=${Object.keys(SHOWN).find((k) => SHOWN[k].includes(just.status))}#r${just.id}">${T('Open it')}</a></p></div>`}${all.length > 0 && html`<h2 class="sr">${T('Requests')}</h2>`}${all.length ? html`<ul class="items">${all.slice(0, 30).map(item)}</ul><div class="row">${at > 0 && html`<a class="btn" href="${base}${queryOf({ ...list, page: at - 1 })}">Newer</a>`}${all.length > 30 && html`<a class="btn" href="${base}${queryOf({ ...list, page: at + 1 })}">Older</a>`}</div>` : s.on ? '' : none}${any > 0 && html`<p><a class="btn" href="${base}/table" download>${icon('box')}Download as a table file</a></p><p class="soft small">It opens in Excel and Google Sheets. It holds names and phone numbers of your customers, so don't pass it on, and delete it when you no longer need it.${any > MOST_TABLE && html` ${T`Only the newest ${n(MOST_TABLE)} requests are in it.`}`}</p>`}<p class="soft small">Names, phone numbers and places are deleted 30 days after a request is finished, and 90 days after it was made at the latest.</p>` });
  });
  // ---- Another time for a booking. First the day, then what is free on it, so it works without scripts.
  const TIMES = later({ day: 'Please pick a day from today on.', time: 'Please pick a time.', nights: 'Please write how many nights.', far: 'Please pick a day in the next 80 days. Names and phone numbers are deleted after 90 days, as the privacy page says.', full: 'Somebody has it already. Please pick another one.', shut: 'You are closed for a holiday then. Please pick another day.', same: 'That is the time it has already. Please pick another one.', card: 'This looks like the number of a bank card. Leave it out.' });
  const timePage = (ctx, shop, o, v, error = '', status) => {
    const at = `/app/s/${shop.id}/requests/${o.id}/time`, free = app.orders.freeFor(shop, o), stay = o.kind === 'stay', today = localParts(app.now(), shop.timezone).date, day = free && !free.some((f) => f.day === v.day) ? '' : v.day, there = free?.find((f) => f.day === day), pick = (id, name, label, options, now) => html`<div class="field"><label for="${id}">${label}</label><select id="${id}" name="${name}" required><option value="">…</option>${options.map(([k, say]) => html`<option value="${k}"${String(k) === String(now) && raw(' selected')}>${say}</option>`)}</select></div>`;
    const input = (id, name, label, more, now) => html`<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${name}" value="${now}" required${raw(more)}></div>`, says = html`<div class="field"><label for="line">${T('A line for the customer')} <span class="hint">${T('Optional')}</span></label><input id="line" name="line" maxlength="${MOST_SAID}" value="${v.line || ''}"></div><p class="soft small">${T('It is confirmed with this, and the customer reads the new time. They can still cancel it. The old time is free again.')}</p><button class="go">${T('Save the new time')}</button>`;
    return show(ctx, { title: T('Another time'), shop, tab: 'requests', body: html`<h1>${T('Another time')}</h1>${note('bad', error)}<p class="lead">${T`Request ${o.number}`}${o.name && html`, <span dir="auto">${o.name}</span>`}</p><p class="body">${app.orders.sums(o, pageLang(), true)}</p>${free && !free.length ? html`<p class="note">${T('Nothing is free in the next weeks.')}</p>` : free ? html`<form class="mid card" method="get" action="${at}">${pick('day', 'day', stay ? T('Day they arrive') : T('Day'), free.map((f) => [f.day, localDay(f.day, pageLang())]), day)}<button class="${there ? '' : 'go'}">${stay ? T('Show the free nights') : T('Show the free times')}</button></form>${there && html`<form class="mid card" method="post" action="${at}">${csrf(ctx)}<input type="hidden" name="day" value="${day}"><h2>${localDay(day, pageLang())}</h2>${stay ? pick('nights', 'nights', T('How many nights?'), Array.from({ length: there.most }, (_, i) => [i + 1, i + 1]), v.nights ?? o.nights) : pick('time', 'time', T('Time'), there.times.map((t) => [t, localTime(t, pageLang())]), v.time)}${says}</form>`}`
      : html`<form class="mid card" method="post" action="${at}">${csrf(ctx)}${input('day', 'day', stay ? T('Day they arrive') : T('Day'), ` type="date" min="${today}"`, v.day || o.day)}${stay ? input('nights', 'nights', T('How many nights?'), ' type="number" min="1" max="60" inputmode="numeric"', v.nights ?? o.nights) : html`${input('time', 'time', T('Time'), ' type="time"', v.time || o.time)}${pageLang() !== 'en' && html`<p class="soft small">${T("Write the time as your phone shows it. 3 o'clock in the morning is 9:00 AM there.")}</p>`}`}${says}</form>`}<p><a href="/app/s/${shop.id}/requests?show=${o.status === 'new' ? 'new' : 'confirmed'}#r${o.id}">${T('Back to the requests')}</a></p>` }, status);
  };
  const booked = (shop, id) => { const o = row('orders', id, shop.id); if (o.kind === 'order' || !['new', 'confirmed'].includes(o.status) || o.wiped_at) throw new HttpError(404, 'That is not here any more.'); return o; };
  router.get('/app/s/:shop/requests/:id/time', (ctx) => { const shop = own(ctx); if (!app.limiter.ok(`times:${shop.id}`, 60, 60000)) throw new HttpError(429, 'Please wait a minute, then try again.'); return timePage(ctx, shop, booked(shop, ctx.params.id), { day: String(ctx.query.get('day') || '').slice(0, 10) }); });
  router.post('/app/s/:shop/requests/:id/time', async (ctx) => {
    const shop = own(ctx), o = booked(shop, ctx.params.id), f = await ctx.form(), v = { day: text(f, 'day', 10), time: text(f, 'time', 5), nights: /^\d{1,2}$/.test(f.get('nights') || '') ? Number(f.get('nights')) : null, line: text(f, 'line', MOST_SAID).replace(/\n/g, ' ') };
    const r = hasCard(v.line) ? { error: 'card' } : app.orders.move(shop, o, v, v.line);
    if (r.error === 'moved') return back(shop, 'requests?show=confirmed', 'moved');
    if (r.error) return timePage(ctx, shop, o, v, T(TIMES[r.error]), 422);
    return back(shop, `requests?show=confirmed&did=${o.id}`, `time${r.told}`);
  });

  // ---- An order that came by phone
  const ORDERED = later({ pick: 'Please write a number beside at least one product.', count: 'Please check the numbers. Each one is between 1 and 99.', many: 'At most 30 different products fit into one order.', gone: 'One of these is sold out now, or no longer in your list. Please look at it again.', name: 'Please write the name.', phone: 'Please check the phone number, or leave it empty.', goes: 'Please pick where it goes.', card: 'This looks like the number of a bank card. Leave it out.' });
  const writePage = (ctx, shop, v = {}, error = '', bad = '', status) => {
    const at = `/app/s/${shop.id}/requests/write`, all = shelf(db, shop.id), goods = all.map((p) => ({ ...p, kinds: p.kinds.filter((k) => k.stock) })).filter((p) => p.kinds.length), areas = app.getpaid.choices(shop, currencyOf(shop), pageLang()).filter((a) => !a.no), field = (id, label, more, hint = '') => html`<div class="field"><label for="${id}">${label}${hint && html` <span class="hint">${hint}</span>`}</label><input id="${id}" name="${id}" value="${v[id] || ''}"${raw(more)}${wrong(bad === id)}></div>`;
    return show(ctx, { title: T('Write down an order'), shop, tab: 'requests', body: html`<h1>${T('Write down an order')}</h1>${note('bad', error)}<p class="lead">${T('One that came by phone or in your shop. It is confirmed at once, and it counts in your report. The customer gets no message by itself.')}</p>${goods.length ? html`<form class="mid" method="post" action="${at}">${csrf(ctx)}<div class="card"><h2>${T('What do they want?')}</h2>${goods.length > 12 && html`<div class="field" data-filter="#goods" hidden><label for="look">${T('Search your products')}</label><input id="look" type="search" autocomplete="off"></div>`}<ul class="lines written" id="goods">${goods.flatMap((p) => p.kinds.map((k) => html`<li><label for="k${k.id}"><b dir="auto">${nameOf(p, k)}</b><br><span class="soft small">${k.price === null ? T('No price yet') : withUnit(money(k.price, shop), p.unit)}</span></label><input id="k${k.id}" name="k${k.id}" type="number" min="0" max="99" inputmode="numeric" value="${v.counts?.get(k.id) || ''}"${wrong(['pick', 'count', 'many'].includes(bad) && v.counts?.has(k.id))}></li>`))}</ul><p class="soft small">${T('Write how many of each. Leave the others empty.')}${goods.length < all.length || goods.some((p) => p.kinds.length < all.find((x) => x.id === p.id).kinds.length) ? ` ${T('What is sold out is not in this list.')}` : ''}</p></div>
<div class="card"><h2>${T('Who is it for?')}</h2>${field('name', T('Name'), ' maxlength="80" required')}${field('phone', T('Phone'), ' type="tel" maxlength="25" dir="ltr"', T('Optional. With it, you can send an SMS'))}${areas.length > 0 && html`<div class="field"><label for="goes">${T('Where does it go?')}</label><select id="goes" name="goes" required${wrong(bad === 'goes')}><option value="">…</option>${areas.map((a) => html`<option value="${a.id}"${String(a.id) === v.goes && raw(' selected')}>${a.shown}</option>`)}${shop.pickup ? html`<option value="pickup"${v.goes === 'pickup' && raw(' selected')}>${T('They pick it up')}</option>` : ''}</select></div>`}${field('place', T('Place'), ' maxlength="200"', T('Optional'))}${field('note', T('Note'), ' maxlength="300"', T('Optional. Only you see it'))}<button class="go">${T('Write it down')}</button></div></form>` : empty('bag', 'Nothing to pick from', 'Add a product first, or mark one as in stock again.', html`<a class="btn go" href="/app/s/${shop.id}/products">${T('Open products')}</a>`)}<p><a href="/app/s/${shop.id}/requests">${T('Back to the requests')}</a></p>` }, status);
  };
  router.get('/app/s/:shop/requests/write', (ctx) => writePage(ctx, own(ctx)));
  router.post('/app/s/:shop/requests/write', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), counts = new Map([...f.entries()].filter(([k, n]) => /^k\d{1,15}$/.test(k) && !/^\s*0*\s*$/.test(n)).map(([k, n]) => [Number(k.slice(1)), String(n).trim().slice(0, 4)]));
    const v = { counts, ...Object.fromEntries([['name', 80], ['phone', 40], ['goes', 20], ['place', 200], ['note', 300]].map(([k, most]) => [k, text(f, k, most).replace(/\n/g, ' ')])) };
    if (!app.limiter.ok(`write:${shop.id}`, 200, 3600000)) throw new HttpError(429, 'Please wait a minute, then try again.');
    const r = app.orders.writeOrder(shop, { ...v, form: ctx.req.sent, lines: [...counts].map(([kind, n]) => ({ kind, count: /^\d{1,2}$/.test(n) ? Number(n) : 0 })) });
    if (r.error) return writePage(ctx, shop, v, T(ORDERED[r.error]), r.error, 422);
    return redirect(`/app/s/${shop.id}/requests?show=confirmed&did=${r.order.id}&ok=orderwritten#r${r.order.id}`);
  });
  // Whoever writes only the price of the delivery would ask for far too little.
  const misread = (o, due, f) => (!(due > 0) ? 'badamount' : o.kind === 'order' && o.total > 0 && due < o.total - (o.fee || 0) && f.get('sure') !== 'yes' ? 'lowamount' : '');
  const askAgain = (shop, o, typed, ok, words = '') => redirect(`/app/s/${shop.id}/requests?show=${Object.keys(SHOWN).find((k) => SHOWN[k].includes(o.status))}&at=${o.id}&typed=${encodeURIComponent(typed.toWellFormed())}${words && `&line=${encodeURIComponent(words.toWellFormed())}`}&ok=${ok}#r${o.id}`);
  router.post('/app/s/:shop/requests/:id', async (ctx) => {
    const shop = own(ctx), o = row('orders', ctx.params.id, shop.id), f = await ctx.form(), to = f.get('to');
    const typed = text(f, 'amount', 20), due = typed && to === 'confirmed' ? readPrice(typed, o.currency) : null; const wrongly = due === null ? '' : misread(o, due, f); const words = text(f, 'line', MOST_SAID).replace(/\n/g, ' '); if (wrongly) return askAgain(shop, o, typed, wrongly, words);
    // A card number is not kept anywhere, and nobody needs one from the shop either.
    if (hasCard(words)) return askAgain(shop, o, typed, 'linecard');
    // Somebody else, or the customer, may have changed it while this page was open.
    const told = o.status === f.get('from') && app.orders.setStatus(shop, o, to, due, words); if (told === 'full') return back(shop, 'requests?show=finished', 'bookfull');
    if (!told) return back(shop, `requests?show=${Object.keys(SHOWN).find((k) => SHOWN[k].includes(o.status))}`, 'moved');
    if (told === 'alone') return back(shop, `requests?show=${Object.keys(SHOWN).find((k) => SHOWN[k].includes(to))}&did=${o.id}`, 'alone');
    // The amount is still open, so the next step is to name it.
    if (to === 'confirmed' && due === null && anyWay(app.getpaid.ways(shop.id)) && app.orders.get(shop.id, o.id).pay === '' && !o.paid_at && o.kind === 'order') return redirect(`/app/s/${shop.id}/requests?show=confirmed&ok=needamount#r${o.id}`);
    return back(shop, `requests?show=${o.status === 'new' ? 'new' : Object.keys(SHOWN).find((k) => SHOWN[k].includes(to))}&did=${o.id}`, `${told}${to}`);
  });
  // What the shop says about the money. The app itself knows nothing of any account.
  router.post('/app/s/:shop/requests/:id/pay', async (ctx) => {
    const shop = own(ctx), o = row('orders', ctx.params.id, shop.id), f = await ctx.form(), act = f.get('act'), list = `requests?show=${Object.keys(SHOWN).find((k) => SHOWN[k].includes(o.status))}`;
    if (act === 'ask') { const typed = text(f, 'amount', 20), due = readPrice(typed, o.currency), wrongly = misread(o, due, f); if (wrongly) return askAgain(shop, o, typed, wrongly); const told = app.orders.sendPay(shop, o, due); return back(shop, `${list}&did=${o.id}`, told ? `how${told}` : 'moved'); }
    const told = act === 'keep' ? app.orders.keep(shop, o) : act === 'missed' ? app.orders.miss(shop, o) : act === 'back' ? app.orders.giveBack(shop, o) : ['paid', 'unpaid'].includes(act) && app.orders.setPaid(shop, o, act === 'paid');
    return back(shop, `${list}&did=${o.id}`, told ? `${act}${told}` : 'moved');
  });
  // A customer may ask the shop to delete what they left. What was ordered and its value stay for the report.
  router.post('/app/s/:shop/requests/:id/forget', async (ctx) => {
    const shop = own(ctx), o = row('orders', ctx.params.id, shop.id);
    await ctx.form();
    const list = `requests?show=${Object.keys(SHOWN).find((k) => SHOWN[k].includes(o.status))}`;
    const key = app.undo.remove(ctx, shop, 'details', ['id=?', o.id], () => app.orders.forget('id=?', o.id) > 0, { to: `/app/s/${shop.id}/${list}#r${o.id}` });
    return back(shop, list, key ? `deleted&undo=${key}` : 'deleted');
  });
}
