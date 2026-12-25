// The owner's phone: the app on the home screen, and notifications, which are off until they turn them on.
import { html, raw } from '../html.js';
import { HttpError, json, readBody, redirect } from '../http.js';
import { KINDS } from '../push.js';
import { isTime } from '../shop-page.js';
import { T, later, pageLang } from '../i18n.js';
import { csrf, note } from './layout.js';
import { head, icon } from './parts.js';
import { showDay, zoneName } from '../time.js';

const ABOUT = later({ question: ['A new question', 'When the chat passes a customer\'s question to you.'], request: ['A new request', 'When a customer orders, or asks for a day or a stay.'], payment: ['A stopped payment', 'When the payment for your own plan does not go through.'] });
// "Chrome on Android", so that several phones can be told apart.
export function nameOf(ua = '') {
  const app = /EdgA?\//.test(ua) ? 'Edge' : /SamsungBrowser\//.test(ua) ? 'Samsung Internet' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\/|FxiOS\//.test(ua) ? 'Firefox' : /Chrome\/|CriOS\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const on = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return on ? `${app}, ${on}` : app;
}
// Both or none. One alone would turn the quiet hours off without a word, so it is asked again.
const quietOf = (from, to) => (isTime(from) && isTime(to) && from !== to ? { quiet_from: from, quiet_to: to } : !from && !to ? { quiet_from: '', quiet_to: '' } : null);
const HALF = later('The quiet hours need a beginning and another end. Leave both empty for none.');

export function phoneRoutes(app, router, { show, text }) {
  const { config } = app;
  const choices = (d, id = '') => html`<fieldset class="bare"><legend class="label">Tell me about</legend>${KINDS.map((k) => html`<label class="check"><input type="checkbox" name="kinds" value="${k}"${(!d || d.kinds.split(',').includes(k)) && raw(' checked')}><span>${T(ABOUT[k][0])}<br><span class="soft small">${T(ABOUT[k][1])}</span></span></label>`)}</fieldset>
<div class="pair"><div class="field"><label for="qf${id}">Quiet from <span class="hint">Nothing comes in this time</span></label><input id="qf${id}" name="quiet_from" type="time" value="${d ? d.quiet_from : '21:00'}"></div><div class="field"><label for="qt${id}">Quiet until <span class="hint">What came is told then</span></label><input id="qt${id}" name="quiet_to" type="time" value="${d ? d.quiet_to : '07:00'}"></div></div><p class="soft small">Leave both empty to hear at any time. What can't reach your phone before the quiet hours, because it has no internet, doesn't come later. Everything stands in the app.</p>${d && html`<p class="soft small">${T`The times are those of ${zoneName(d.zone)}.`}</p>`}`;
  const phonePage = (ctx, error = '', status) => {
    const a = ctx.need(), all = app.push.all(a.id), mine = app.push.mine(ctx, a.id), rest = all.filter((d) => d.id !== mine?.id);
    return show(ctx, { title: T('On your phone'), body: html`${head('On your phone', 'Keep the app on your home screen, and hear when something new comes. Both are free.')}${note('bad', error)}
<div class="card" id="install"><h2>${icon('mobile')} The app on your home screen</h2><p>It opens like any other app and takes almost no space. Nothing is downloaded from a store.</p><p data-install hidden><button type="button" class="go">Put it on this phone</button></p>
<h3>On Android</h3><ol><li>Open this page in Chrome.</li><li>Press the three dots at the top.</li><li>Press <b>Add to Home screen</b> or <b>Install app</b>.</li></ol><h3>On an iPhone or iPad</h3><ol><li>Open this page in Safari.</li><li>Press the button for sharing, a square with an arrow. On a newer iPhone, press the three dots first.</li><li>Press <b>Add to Home Screen</b>.</li></ol></div>
<div class="card" id="notices"><h2>${icon('bell')} Notifications on this phone</h2>${mine ? html`<p><span class="tag sent">On</span> ${T`since ${showDay(mine.created_at, mine.zone)}`}</p><form method="post" action="/app/phone">${csrf(ctx)}<input type="hidden" name="id" value="${mine.id}">${choices(mine)}<button class="go">Save</button></form>
<div class="row after"><form class="inline" method="post" action="/app/phone/test">${csrf(ctx)}<button>Send me a test</button></form><form class="inline" method="post" action="/app/phone/off/${mine.id}" data-push-off>${csrf(ctx)}<button>Turn off notifications</button></form></div>`
    : html`<p>They are off. They come from this app only, and say only that something is new. A customer's name, phone number and words are never in them.</p><form id="push" data-key="${app.push.openKey()}" data-csrf="${ctx.csrf}" hidden>${choices(null)}<button class="go">Turn on for this phone</button><p class="danger" role="alert" data-oops></p></form>
<div class="note" data-push-no><p data-why="none"><b>This browser can't show notifications.</b> On Android, open this page in Chrome. On an iPhone or iPad, put the app on your home screen first, and open it from there.</p></div>`}</div>
${rest.length > 0 && html`<div class="card"><h2>Your other phones and computers</h2><ul class="lines">${rest.map((d) => html`<li><b>${d.name}</b><span class="soft small">${T`since ${showDay(d.created_at, d.zone)}`}</span><form method="post" action="/app/phone/off/${d.id}">${csrf(ctx)}<button class="plain danger" aria-label="${T`${T('Turn off notifications')}: ${d.name}`}">Turn off notifications</button></form></li>`)}</ul></div>`}
<div class="card"><h2>${icon('help')} Where it works, and where not</h2><ul><li><b>Android:</b> Chrome, Edge, Firefox and Samsung Internet. It doesn't work inside the browser of Telegram, Facebook or TikTok, in Opera Mini, or on phones without Google's services.</li><li><b>iPhone and iPad:</b> only with iOS 16.4 or newer, and only when the app is on the home screen and opened from there.</li><li><b>Computers:</b> Chrome, Edge, Firefox, and Safari on a newer Mac.</li><li>A phone that saves battery can hold a notification back for a while. An email about a question still comes, as set in the settings of your shop.</li></ul>
<h3>When you sign out</h3><p>Notifications stop in the browser or app where you sign out. On an iPhone, Safari and the app on your home screen are two different places, and you sign in and out in each. No page of your shop is kept on the phone, so nobody can read it there afterwards. Without internet, the app opens only a page that says so.</p></div>` }, status);
  };
  router.get('/app/phone', (ctx) => phonePage(ctx));
  const kindsOf = (list) => KINDS.filter((k) => list.includes(k));
  router.post('/app/phone/on', async (ctx) => {
    const a = ctx.need(); ctx.checkCsrf(ctx.req.headers['x-csrf']);
    if (!app.limiter.ok(`phone:${a.id}`, 20, 3600000)) throw new HttpError(429, 'Too many tries. Please wait a while and try again.');
    let b; try { b = JSON.parse((await readBody(ctx.req, 5000)).toString('utf8')); } catch (e) { if (e instanceof HttpError) throw e; b = null; }
    const s = (x, max) => (typeof x === 'string' ? x.slice(0, max) : ''), kinds = kindsOf(Array.isArray(b?.kinds) ? b.kinds : []), quiet = quietOf(s(b?.quiet_from, 5), s(b?.quiet_to, 5));
    if (!kinds.length) throw new HttpError(422, 'Tick at least one thing that you want to hear about.');
    if (!quiet) throw new HttpError(422, HALF);
    const r = app.push.turnOn(a, { endpoint: s(b.endpoint, 1001), p256dh: s(b.p256dh, 200), auth: s(b.auth, 100), kinds, zone: s(b.zone, 60), name: nameOf(ctx.req.headers['user-agent']), ...quiet }, pageLang());
    if (r.error) throw new HttpError(422, r.error === 'many' ? 'You have 10 phones and computers here. Turn one of them off first.' : 'This browser did not give an address for notifications. Try Chrome, and check your connection.');
    return json({ ok: true }, 200, { 'set-cookie': `phone=${r.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${config.production ? '; Secure' : ''}` });
  });
  router.post('/app/phone', async (ctx) => {
    const a = ctx.need(), f = await ctx.form(), kinds = kindsOf(f.getAll('kinds')), id = Number(text(f, 'id', 15)) || 0, quiet = quietOf(text(f, 'quiet_from', 5), text(f, 'quiet_to', 5));
    if (!kinds.length) return phonePage(ctx, T('Tick at least one thing that you want to hear about.'), 422);
    if (!quiet) return phonePage(ctx, T(HALF), 422);
    return redirect(`/app/phone${app.push.change(a.id, id, { kinds, ...quiet }) ? '?ok=saved' : ''}`);
  });
  router.post('/app/phone/off/:id', async (ctx) => {
    const a = ctx.need(); await ctx.form();
    return redirect(`/app/phone${app.push.turnOff(a.id, Number(ctx.params.id) || 0) ? '?ok=phoneoff' : ''}`);
  });
  router.post('/app/phone/test', async (ctx) => {
    const a = ctx.need(); await ctx.form(); const d = app.push.mine(ctx, a.id);
    if (!d) return redirect('/app/phone');
    if (!app.limiter.ok(`phone-test:${a.id}`, 10, 3600000)) throw new HttpError(429, 'Too many tries. Please wait a while and try again.');
    if (app.held()) return phonePage(ctx, T('This is a copy of the app that is held back, so it sends nothing.'), 409);
    return (await app.push.test(d)) ? redirect('/app/phone?ok=phonetest') : phonePage(ctx, T('The test could not be sent. Turn notifications off and on again on this phone, and try once more.'), 502);
  });
  // The page that opens without internet. It is the only thing the app keeps on a phone, and it holds nothing of a shop.
  router.get('/app/offline', () => ({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }, body: String(html`<!doctype html><html lang="${pageLang()}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${T('The app can\'t be reached')}</title><link rel="stylesheet" href="/app.css"></head><body><main class="lost"><h1>The app can't be reached</h1><p>Check the internet connection of your phone, then try again. Nothing in your shop is lost.</p><p><a class="btn go" href="/app">Try again</a></p></main></body></html>`) }));
}
