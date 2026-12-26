// One sheet to print for each kind of shop. It says in ten seconds what the app does, with a code to scan. Every sentence is true for the app as it is.
import { html } from '../html.js';
import { HttpError, page } from '../http.js';
import { TRIAL_DAYS } from '../plans.js';
import { T, later, pageLang } from '../i18n.js';
import { qrOf } from './admin-tools.js';
import { posterPage } from './layout.js';

export const LEAFLET_LANGS = ['am', 'om', 'en'];
// What people ask in such a shop, all day long.
export const LEAFLETS = later({
  'handmade-shops': '"Can you make it in blue?" Your phone rings while your hands are at work.',
  'clothes-shops': '"Do you have it in 42?" You answer that all day.',
  'restaurants-and-cafes': '"Are you open? What is on the menu?" They ask when the kitchen is full.',
  salons: '"How much is it? Is tomorrow free?" They ask when you have scissors in your hand.',
  guesthouses: '"Do you have a room for Friday?" They ask at night, from far away.',
  'phone-shops': '"What does this model cost today?" You answer that all day.',
  pharmacies: '"Are you open now? Do you have it?" They ask while people stand in front of you.',
});
export function leafletRoutes(app, router) {
  const { config } = app;
  router.get('/for/:kind/print', (ctx) => {
    const k = ctx.params.kind; if (!Object.hasOwn(LEAFLETS, k)) throw new HttpError(404, 'That is not here.');
    const link = `${config.baseUrl}/for/${k}?lang=${pageLang()}`, short = `${config.baseUrl}/for/${k}`.replace(/^https?:\/\//, '');
    return page(posterPage(app, { title: T`${config.appName}, a page to print`, body: html`<nav class="poster-tools"><button type="button" class="go" data-print>${T('Print it')}</button><a class="btn" href="/for/${k}">${T('Back')}</a></nav><main class="poster leaflet" lang="${pageLang()}"><div class="hem"></div><p class="poster-shop">${config.appName}</p><p class="leaflet-ask">${T(LEAFLETS[k])}</p><h1>${T('A chat answers for you, day and night.')}</h1>
<ul class="leaflet-why"><li>${T('It answers only from what you wrote: prices, hours, products.')}</li><li>${T('In Amharic, Afaan Oromo and English, on Telegram and on your own page.')}</li><li>${T('What it does not know comes to you, and so do orders.')}</li></ul>
<div class="poster-code">${qrOf(link, T`Code that opens ${link}`)}</div><p class="poster-link">${short}</p><p>${T`Scan it and try the chat. ${TRIAL_DAYS} days free, no card needed.`}</p><div class="hem end"></div></main>` }), 200, { 'x-robots-tag': 'noindex' });
  });
}
