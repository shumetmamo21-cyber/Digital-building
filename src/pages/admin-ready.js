// Where the app's owner prepares shops for people who agreed, and sees how many were opened, taken and paid. In English, like all of Admin.
import { html, raw } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { cleanDomain, isShared } from '../webpage.js';
import { validEmail } from '../auth.js';
import { READY_DAYS } from '../prepared.js';
import { TRADES } from '../ready.js';
import { showDay, validZone, zones } from '../time.js';
import { LEAFLETS, LEAFLET_LANGS } from './leaflet.js';
import { KINDS } from './kinds.js';
import { csrf, note, ownerPage } from './layout.js';

export function adminReady(app, router, { admin }) {
  const X = app.prepared, LANG = { am: 'Amharic', om: 'Afaan Oromo', en: 'English' }, say = (f, k, max) => String(f.get(k) ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max), day = (ms) => showDay(ms, 'UTC');
  const view = (ctx, v = {}, error = '', status) => {
    admin(ctx);
    const n = X.count(), list = X.list(), waiting = list.filter((p) => !p.taken_at), has = list.filter((p) => p.taken_at), db = app.db, shopOf = (p) => db.get('SELECT s.*, (SELECT count(*) FROM facts WHERE shop_id=s.id) facts FROM shops s WHERE id=?', p.shop_id), box = (x, label) => html`<div><b>${x}</b>${label}</div>`;
    return page(ownerPage(app, ctx, { title: status >= 400 ? 'Error: Prepared shops' : 'Prepared shops', body: html`<p><a href="/admin">Back to Admin</a></p><h1>Prepared shops</h1>${note('bad', error)}<p>Prepare a shop for an owner who agreed to it, and send them its private link. They try it, and with one press it is their own free trial. Nobody else finds the link, and after ${READY_DAYS} days without an owner, everything in it is deleted.</p>
${!app.setup.canSignUp() && html`<div class="note"><p>Your app is still closed. So people can try a prepared shop, but not take it over yet.</p></div>`}
<div class="nums">${box(n.made, 'prepared')}${box(n.opened, 'opened')}${box(n.taken, 'taken')}${box(n.paid, 'paid')}</div>
${waiting.length > 0 && html`<h2>Waiting for their owners</h2><ul class="items">${waiting.map((p) => { const s = shopOf(p); return html`<li><b dir="auto">${s.name}</b> <span class="tag ${p.opened_at ? 'sent' : ''}">${p.opened_at ? `Opened on ${day(p.opened_at)}` : 'Not opened yet'}</span><p>${s.facts} ${s.facts === 1 ? 'fact' : 'facts'} in it. The link works until ${day(p.ends_at)}.${p.email && html` Only for ${p.email}.`}</p><pre id="link${p.id}">${X.link(p)}</pre><div class="row"><button type="button" class="btn" data-copy="#link${p.id}">Copy the link</button><a class="btn" href="/app/s/${s.id}/start">Fill it</a><a class="btn" href="/app/s/${s.id}/products">Products</a></div>
<form class="row" method="post" action="/admin/prepared/${p.id}">${csrf(ctx)}<button class="plain" name="do" value="new" data-confirm="Make a new link? The old one stops working at once.">Make a new link</button><button class="plain danger" name="do" value="delete" data-confirm="Delete this shop with everything in it?">Delete it</button></form></li>`; })}</ul>`}
<h2 class="after">Prepare a shop</h2><form class="mid card" method="post" action="/admin/prepared">${csrf(ctx)}<div class="field"><label for="name">Name of the shop</label><input id="name" name="name" required maxlength="80" value="${v.name || ''}"></div>${v.visit && html`<input type="hidden" name="visit" value="${v.visit}">`}
<div class="field"><label for="trade">Kind of shop</label><select id="trade" name="trade" required><option value="">Please pick one</option>${Object.entries(TRADES).map(([k, l]) => html`<option value="${k}"${v.trade === k ? raw(' selected') : ''}>${l}</option>`)}</select></div>
<div class="field"><label for="language">Language of the owner and their customers</label><select id="language" name="language">${Object.entries(LANG).map(([k, l]) => html`<option value="${k}"${v.language === k ? raw(' selected') : ''}>${l}</option>`)}</select></div>
<div class="field"><label for="website">Website <span class="hint">Optional. The next page can read facts from it, or from a text that you paste</span></label><input id="website" name="website" maxlength="200" inputmode="url" value="${v.website || ''}"></div>
<div class="field"><label for="timezone">Time zone</label><select id="timezone" name="timezone">${zones().map((z) => html`<option${z === (v.timezone || 'Africa/Addis_Ababa') ? raw(' selected') : ''}>${z}</option>`)}</select></div>
<div class="field"><label for="email">Email of the owner <span class="hint">Optional, and safer: then only this address can take the shop</span></label><input id="email" name="email" type="email" maxlength="200" value="${v.email || ''}"></div>
<label class="check"><input type="checkbox" name="agreed" value="yes" required><span>The owner of this shop agreed that I prepare it for them.</span></label><button class="go">Prepare it</button></form>
${has.length > 0 && html`<h2 class="after">Taken</h2><ul class="items">${has.map((p) => html`<li><b dir="auto">${shopOf(p)?.name || 'A shop that is deleted now'}</b> ${p.paid_at && html`<span class="tag sent">Paid</span>`}<p>Taken on ${day(p.taken_at)}${p.taker && html` by <a href="/admin/account/${p.account_id}">${p.taker}</a>`}.</p></li>`)}</ul>`}
<h2 class="after" id="print">A page to print</h2><p>One sheet for each kind of shop. It says in ten seconds what ${app.config.appName} does, with a code to scan.</p><ul class="items">${Object.keys(LEAFLETS).map((k) => html`<li><b>${KINDS[k].title.replace(/^A chat for /, '').replace(/^./, (c) => c.toUpperCase())}</b><div class="row">${LEAFLET_LANGS.map((l) => html`<a class="btn" href="/for/${k}/print?lang=${l}" target="_blank" rel="noopener" aria-label="${LANG[l]}: ${KINDS[k].title}">${LANG[l]}</a>`)}</div></li>`)}</ul>` }), status);
  };
  // Somebody who was visited comes with the name and the language that stand in the note.
  router.get('/admin/prepared', (ctx) => { admin(ctx); const x = ctx.query.get('visit') && app.first.get(ctx.query.get('visit')); return view(ctx, x?.v && !x.a && !(x.p && !x.p.gone_at) ? { name: x.v.name, trade: x.v.trade, language: x.v.lang, visit: x.id } : {}); });
  router.post('/admin/prepared', async (ctx) => {
    const a = admin(ctx), f = await ctx.form(), v = { name: say(f, 'name', 80), trade: say(f, 'trade', 20), language: say(f, 'language', 5), website: say(f, 'website', 200), timezone: say(f, 'timezone', 60), email: say(f, 'email', 200).toLowerCase(), visit: say(f, 'visit', 20) }, domain = v.website ? cleanDomain(v.website) : '';
    const bad = !v.name ? 'Write the name of the shop.' : !Object.hasOwn(TRADES, v.trade) ? 'Pick what kind of shop it is.' : !LANG[v.language] ? 'Pick a language.' : v.website && (!domain || isShared(domain)) ? 'Check the website. It should look like example.com, and be the shop\'s own.' : !validZone(v.timezone) ? 'Pick a time zone.' : v.email && !validEmail(v.email) ? 'Check the email address.' : f.get('agreed') !== 'yes' ? 'Tick that the owner of the shop agreed. Without that, please prepare nothing.' : '';
    if (bad) return view(ctx, v, bad, 422);
    const x = v.visit ? app.first.get(v.visit) : null, id = X.make(a, { ...v, domain, color: '#0b5f49', agreed: true });
    if (x?.v && !x.a && !(x.p && !x.p.gone_at)) app.first.prepared(x.v.id, id);
    return redirect(`/app/s/${id}/start`);
  });
  router.post('/admin/prepared/:id', async (ctx) => {
    admin(ctx); const what = (await ctx.form()).get('do'), p = X.get(ctx.params.id); if (!p || !['new', 'delete'].includes(what)) throw new HttpError(404, 'That is not here.');
    const ok = what === 'new' ? X.renew(p) : await X.drop(p); return redirect(`/admin/prepared${ok ? `?ok=${what === 'new' ? 'newlink' : 'deleted'}` : ''}`);
  });
}
