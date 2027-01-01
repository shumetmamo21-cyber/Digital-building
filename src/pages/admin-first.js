// "Your first ten shops" on Admin: one path from a visit to a shop that pays, with the one next step and a text to send by hand. In English, like all of Admin.
import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { GOAL, KEEP_DAYS } from '../first-shops.js';
import { TRADES } from '../ready.js';
import { LEAFLET_LANGS } from './leaflet.js';
import { KINDS } from './kinds.js';
import { ZONE } from '../today.js';
import { localParts, showDay } from '../time.js';
import { csrf, note, ownerPage } from './layout.js';

const LANG = { am: 'Amharic', om: 'Afaan Oromo', en: 'English' };
const NAMES = { ask: 'Ask whether you may prepare a shop', link: 'Send the private link', like: 'Ask how they like it', help: 'Offer help with the setup', share: 'Help them to show it', pay: 'Say when the trial ends and what it costs', over: 'Ask why they stopped', thanks: 'Thank them' };
export function adminFirst(app, router, { admin }) {
  const X = app.first, say = (f, k, max) => String(f.get(k) ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max), day = (ms) => showDay(ms, 'UTC'), today = () => localParts(app.now(), ZONE).date;
  const show = (ctx, title, body, status) => page(ownerPage(app, ctx, { title: status >= 400 ? `Error: ${title}` : title, body }), status);
  const kindOf = (trade) => Object.keys(KINDS).find((k) => KINDS[k].trade === trade);
  // Each fact about this shop with its day, as the app knows it.
  const story = (x) => [
    x.v && `Visited on ${day(Date.parse(`${x.v.day}T12:00:00Z`))}`, x.p && `prepared on ${day(x.p.made_at)}`, x.p?.opened_at && `link opened on ${day(x.p.opened_at)}`, x.p?.asked > 0 && `${x.p.asked} ${x.p.asked === 1 ? 'question' : 'questions'} asked through it`,
    x.p?.taken_at ? `taken on ${day(x.p.taken_at)}` : x.a && `signed up on ${day(x.a.created_at)}`, x.p?.gone_at && `deleted on ${day(x.p.gone_at)}, nobody took it`, x.p && !x.p.taken_at && !x.p.gone_at && `the link works until ${day(x.p.ends_at)}`,
    x.a && x.shop && `${x.facts} ${x.facts === 1 ? 'fact' : 'facts'} in it`, x.shop?.live_at && `first customer on ${day(x.shop.live_at)}`, x.trial && `trial until ${day(x.a.trial_ends_at)}`, x.a?.paid_at && `first paid on ${day(x.a.paid_at)}`,
  ].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase());
  const block = (x, kind, lang, id) => html`<pre id="${id}" lang="${lang}" dir="auto">${X.text(x, kind, lang)}</pre><div class="row"><button type="button" class="btn" data-copy="#${id}">Copy the ${LANG[lang]} text</button></div>`;
  const step = (x) => {
    const at = `/admin/first-shops/${x.id}`, text = x.text && X.fitting(x).includes(x.text) ? x.text : '';
    return x.place === 'agreed' || x.place === 'gone' ? html`<a class="btn" href="/admin/prepared?visit=${x.id}#name">Prepare their shop</a>` : x.place === 'fill' ? html`<a class="btn" href="/app/s/${x.shop.id}/start">Fill it</a>` : text ? html`<details><summary>Text to send</summary>${block(x, text, x.lang, `t${x.id}`)}<p class="small"><a href="${at}">Other languages and texts</a></p></details>` : '';
  };
  const card = (x) => html`<li><h3 dir="auto"><a href="/admin/first-shops/${x.id}">${x.name}</a></h3><p><span class="tag ${x.place === 'pays' ? 'sent' : X.quiet(x) ? '' : 'planned'}">${x.tag}</span></p>${story(x) && html`<p class="small">${story(x)}.</p>`}${x.v?.note && html`<p class="body" dir="auto">${x.v.note}</p>`}<p><b>Next:</b> ${x.next}.</p>${step(x)}</li>`;
  const fields = (v, { id = '', agreed = true } = {}) => html`<div class="field"><label for="name${id}">Name of the shop</label><input id="name${id}" name="name" required maxlength="80" value="${v.name || ''}"></div>
<div class="pair"><div class="field"><label for="trade${id}">Kind of shop</label><select id="trade${id}" name="trade">${Object.entries(TRADES).map(([k, l]) => html`<option value="${k}"${v.trade === k ? raw(' selected') : ''}>${l}</option>`)}</select></div><div class="field"><label for="lang${id}">Their language</label><select id="lang${id}" name="lang">${Object.entries(LANG).map(([k, l]) => html`<option value="${k}"${(v.lang || 'am') === k ? raw(' selected') : ''}>${l}</option>`)}</select></div><div class="field"><label for="day${id}">Day of the visit</label><input id="day${id}" name="day" type="date" required max="${today()}" value="${v.day || today()}"></div></div>
<div class="field"><label for="note${id}">Your note <span class="hint">Where it is, what they said, when to come again. Only what you need</span></label><textarea id="note${id}" name="note" rows="3" maxlength="600">${v.note || ''}</textarea></div>${agreed && html`<label class="check"><input type="checkbox" name="agreed" value="yes"${v.agreed ? raw(' checked') : ''}><span>They said that I may prepare a shop for them.</span></label>`}`;
  const read = (f) => ({ name: say(f, 'name', 80), trade: say(f, 'trade', 20), lang: say(f, 'lang', 5), day: say(f, 'day', 10), note: String(f.get('note') ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, 600), agreed: f.get('agreed') === 'yes' });
  const wrongIn = (v) => (!v.name ? 'Write the name of the shop.' : !/^\d{4}-\d\d-\d\d$/.test(v.day) || Number.isNaN(Date.parse(`${v.day}T12:00:00Z`)) || new Date(`${v.day}T12:00:00Z`).toISOString().slice(0, 10) !== v.day || v.day > today() ? 'Pick the day of your visit. It can\'t be in the future.' : '');
  const list = (ctx, v = {}, error = '', status) => {
    admin(ctx); app.numbers.work();
    const all = X.all(), sums = X.sums(all), next = X.next(all), pays = app.numbers.income().customers, rest = all.filter((x) => x !== next), open = rest.filter((x) => !X.quiet(x)), quiet = rest.filter((x) => X.quiet(x)), box = (n, label) => html`<div><b>${n}</b>${label}</div>`;
    return show(ctx, 'Your first ten shops', html`<p><a href="/admin">Back to Admin</a></p><h1>Your first ten shops</h1>${note('bad', error)}<p class="lead">${pays >= GOAL ? `${pays} shops pay. You reached your first ten.` : `${pays} of ${GOAL} shops pay now.`}</p>
<div class="nums">${box(sums.visited, 'visited')}${box(sums.prepared, 'prepared')}${box(sums.tried, 'opened their link')}${box(sums.took, 'have an account')}${box(sums.pays, 'of these pay')}</div>
<h2>What to do next</h2>${next ? html`<ul class="items">${card(next)}</ul>` : html`<p>${all.length ? 'Nothing waits for you here. Visit another shop, and write it down below.' : 'Visit a shop near you, and show it the chat on your phone. Then write it down below.'}</p>`}
${open.length > 0 && html`<h2>After that</h2><ul class="items tight">${open.map(card)}</ul>`}
<h2 class="after" id="add">Write down a visit</h2><form class="mid card" method="post" action="/admin/first-shops">${csrf(ctx)}${fields(v)}<button class="go">Save this visit</button></form>
<h2>Take this along</h2><p>A page to print for their kind of shop, with a code to scan. You find all of them under <a href="/admin/prepared#print">Prepared shops</a>.</p>
${quiet.length > 0 && html`<h2>Nothing to do here now</h2><ul class="items">${quiet.map(card)}</ul>`}
<h2>Good to know</h2><ul><li>The app sends nothing to these shops. You copy a text and send it yourself, only to people who gave you their number or address.</li><li>Everything except your own notes is looked up from the app, so it is right without your help. "Opened" means that somebody opened the private link. It may not have been the owner.</li><li>A note is deleted ${KEEP_DAYS} days after you last changed it, at once when you delete it, and with the account of that shop. When they have an account, your note is in the file with their data that they can download.</li></ul>`, status);
  };
  const one = (ctx, x, v = null, error = '', status) => {
    const at = `/admin/first-shops/${x.id}`, kind = kindOf(x.trade), fits = X.fitting(x), was = v || (x.v ? { ...x.v, agreed: !!x.v.agreed_at } : { name: x.name, trade: x.trade, lang: x.lang, day: new Date(x.p.made_at).toISOString().slice(0, 10), note: '', agreed: true });
    return show(ctx, x.name, html`<p><a href="/admin/first-shops">Back to your first ten shops</a></p><h1 dir="auto">${x.name}</h1>${note('bad', error)}<p><span class="tag ${x.place === 'pays' ? 'sent' : ''}">${x.tag}</span> ${story(x)}${story(x) && '.'}</p><p><b>Next:</b> ${x.next}.</p>
<p class="row">${x.a && html`<a class="btn" href="/admin/account/${x.a.id}">Their account</a>`}${x.p && !x.p.taken_at && !x.p.gone_at && html`<a class="btn" href="/app/s/${x.shop.id}/start">Fill their shop</a>`}${!x.a && (!x.p || x.p.gone_at) && x.v && html`<a class="btn" href="/admin/prepared?visit=${x.id}#name">Prepare their shop</a>`}${kind && LEAFLET_LANGS.map((l) => html`<a class="btn plain" href="/for/${kind}/print?lang=${l}" target="_blank" rel="noopener">Print, ${LANG[l]}</a>`)}</p>
<h2>Texts to send by hand</h2>${fits.length ? html`<p>Read a text before you send it, and change what is not right. A native speaker has not checked the Amharic and Afaan Oromo ones.</p>${fits.map((k) => html`<details class="panel"${k === x.text && raw(' open')}><summary>${NAMES[k]}</summary>${block(x, k, x.lang, `t-${k}-${x.lang}`)}<details><summary>In another language</summary>${Object.keys(LANG).filter((l) => l !== x.lang).map((l) => html`<h3>${LANG[l]}</h3>${block(x, k, l, `t-${k}-${l}`)}`)}</details></details>`)}` : html`<p>No text fits right now.</p>`}
<h2 class="after">Your note</h2><form class="mid card" method="post" action="${at}">${csrf(ctx)}${fields(was, { agreed: !x.p && !x.a })}<button class="go" name="do" value="save">Save</button></form>
${x.v && !x.a && !(x.p && !x.p.gone_at) && html`<h3>They signed up by themselves?</h3><form class="narrow" method="post" action="${at}">${csrf(ctx)}<div class="field"><label for="email">Email address of their account</label><input id="email" name="email" type="email" required maxlength="200"></div><button name="do" value="join">Connect it to this visit</button></form>`}
${x.v && html`<form class="row after" method="post" action="${at}">${csrf(ctx)}<button name="do" value="${x.v.closed_at ? 'open' : 'close'}">${x.v.closed_at ? 'Open it again' : 'They don\'t want it. Close it'}</button><button class="plain danger" name="do" value="delete" data-confirm="Delete this note? The shop and its account stay as they are.">Delete my note</button></form>`}`, status);
  };
  const of = (ctx) => { admin(ctx); const x = X.get(ctx.params.id); if (!x) throw new HttpError(404, 'That is not here.'); return x; };
  router.get('/admin/first-shops', (ctx) => list(ctx));
  router.post('/admin/first-shops', async (ctx) => {
    admin(ctx); const v = read(await ctx.form()), bad = wrongIn(v); if (bad) return list(ctx, v, bad, 422);
    X.save(null, v); return redirect('/admin/first-shops?ok=visitsaved');
  });
  router.get('/admin/first-shops/:id', (ctx) => one(ctx, of(ctx)));
  router.post('/admin/first-shops/:id', async (ctx) => {
    const x = of(ctx), f = await ctx.form(), what = f.get('do'), back = '/admin/first-shops';
    if (what === 'save') { const v = read(f), bad = wrongIn(v); if (bad) return one(ctx, x, v, bad, 422); return redirect(`${back}/${X.save(x, { ...v, agreed: v.agreed || !!x.p || !!x.a })}?ok=visitsaved`); }
    if (!x.v) throw new HttpError(400, 'That is not possible here.');
    if (what === 'join') return X.join(x, say(f, 'email', 200).toLowerCase()) ? redirect(`${back}/${x.id}?ok=visitsaved`) : one(ctx, x, null, 'There is no confirmed account of a customer with this address, or it belongs to another visit already.', 422);
    if (what === 'close' || what === 'open') { X.close(x, what === 'close'); return redirect(`${back}?ok=${what === 'close' ? 'visitclosed' : 'visitopen'}`); }
    if (what === 'delete') { X.drop(x); return redirect(`${back}?ok=deleted`); }
    throw new HttpError(400, 'That is not possible here.');
  });
}
