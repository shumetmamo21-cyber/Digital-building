// Where the page of a shop and its facts say different things: both, one below the other, and one press that sets both right.
import { html, raw } from '../html.js';
import { settle, sayWeek, truth } from '../truth.js';
import { redirect } from '../http.js';
import { T, later } from '../i18n.js';
import { csrf } from './layout.js';
import { tongue } from './parts.js';

const HEAD = later({
  hours: ['Your page and your facts give different hours', 'Do your page and your facts give the same hours?'], place: ['Your page and your facts give different places', 'Do your page and your facts give the same place?'],
  phone: ['Your page and your facts give different phone numbers', 'Which phone number should customers call?'],
});
const mineSays = (p, what) => (what === 'hours' ? sayWeek(p) : p[what]), AT = { hours: 'openings', place: 'place', phone: 'phone' };
export const truthItems = (app, shop) => truth(app.db, shop, app.pages.get(shop.id), app.now()).items;
export function truthBox(app, ctx, shop, from) {
  const p = app.pages.get(shop.id), items = truthItems(app, shop); if (!items.length) return '';
  const press = (x, use, label, first) => html`<form method="post" action="/app/s/${shop.id}/page/truth">${csrf(ctx)}<input type="hidden" name="what" value="${x.what}"><input type="hidden" name="key" value="${x.key}"><input type="hidden" name="from" value="${from}"><button name="use" value="${use}"${!first && raw(' class="plain"')}>${label}</button></form>`;
  const words = (s) => html`<span dir="auto"${tongue(s)}>${s}</span>`, becomes = (s) => html`<p class="soft small">${T('It will say:')} ${words(s)}</p>`;
  return html`<section class="look" aria-labelledby="truth"><h2 id="truth">Your page and your chat should say the same</h2><ul class="items">${items.map((x) => (x.what === 'away' && x.facts.length ? html`<li><h3>Your page says that you are closed on these days, and a fact says that you are open</h3><p class="body"><b>${T`Your fact "${x.facts[0].topic}"`}</b><br>${words(x.facts[0].body)}</p><div class="row"><a class="btn" href="/app/s/${shop.id}/facts/${x.facts[0].id}">${T`Change the fact "${x.facts[0].topic}"`}</a><a class="btn" href="/app/s/${shop.id}/page#cf">Change the page</a>${press(x, 'both', T('Both are right'))}</div></li>` : x.what === 'away' ? html`<li><h3>The chat doesn't know yet that you are closed on these days</h3><p class="body">${words(x.newFact.body)}</p><p>Your page shows this. A customer who asks the chat doesn't hear of it.</p><div class="row">${press(x, 'fact', T('Tell the chat too'), true)}${press(x, 'both', T('Leave it as it is'))}</div></li>` : html`<li><h3>${T(HEAD[x.what][x.state === 'differ' ? 0 : 1])}</h3><p>Until you choose, your page leaves this line out.</p>
<div class="pick2"><p class="body"><b>${T('Your page')}</b><br>${words(mineSays(p, x.what))}</p>${x.toFact ? html`${x.toFact !== mineSays(p, x.what) && becomes(x.toFact)}${press(x, 'fact', T('This is right. Change the fact'), true)}` : x.facts.map((f) => html`<p><a class="btn" href="/app/s/${shop.id}/facts/${f.id}">${T`Change the fact "${f.topic}"`}</a></p>`)}</div>
<div class="pick2">${x.facts.map((f) => html`<p class="body"><b>${T`Your fact "${f.topic}"`}</b><br>${words(f.body)}</p>`)}${x.toPage ? html`${x.what === 'hours' && becomes(sayWeek(x.toPage))}${press(x, 'page', T('This is right. Change the page'), true)}` : html`<p><a class="btn" href="/app/s/${shop.id}/page#${AT[x.what]}">${T('Change the page')}</a></p>`}</div>
${press(x, 'both', x.state === 'differ' ? T('Both are right') : T('Both say the same'))}</li>`))}</ul></section>`;
}
export function truthRoutes(app, router, { own }) {
  router.post('/app/s/:shop/page/truth', (ctx) => app.inTurn(Number(ctx.params.shop), async () => {
    const shop = own(ctx), f = await ctx.form(), ok = settle(app, shop, { what: f.get('what'), key: f.get('key'), use: f.get('use') });
    return redirect(`/app/s/${shop.id}/${f.get('from') === 'facts' ? 'facts' : 'page'}?ok=${ok ? 'agreed' : 'agreednot'}`);
  }));
}
