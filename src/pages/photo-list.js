// A photo of a paper menu or price list: where it is taken, and the page that shows each line beside it. What is saved and how is in shopping.js.
import { html } from '../html.js';
import { HttpError, json, readBody, redirect } from '../http.js';
import { addCost, giveBack, stopToday, take, todayOf, usageOf } from '../usage.js';
import { entitlement } from '../plans.js';
import { currencyOf } from '../products.js';
import { joinList } from '../price-list.js';
import { shelf } from '../shelf.js';
import { MOST_BYTES, PHOTO_ANSWERS, linesOf, lookAtPhoto } from '../photo-list.js';
import { T, later } from '../i18n.js';
import { csrf } from './layout.js';
import { icon } from './parts.js';

const WRONG = later({
  type: 'That is not a photo that can be read. Pick a JPG, PNG or WebP picture.', moves: 'That is a moving picture. Take a photo instead.', small: 'That picture is too small to read. Take the photo from nearer.',
  big: 'That photo is too large. Pick a smaller one.', full: 'There is no room for the photo right now. Please try again later.',
});
// The button that takes the photo. It needs JavaScript, as every photo in the app does.
export const photoCard = (app, ctx, shop, { main = '', title = true } = {}) => {
  const at = `/app/s/${shop.id}/products/photo`, waits = app.lists.waiting(shop.id);
  return html`<div class="card" id="photo">${title && html`<h2>${icon('photo')} From a photo</h2>`}${waits ? html`<p><b>The list from your photo is still waiting for you.</b></p><p><a class="btn go" href="${at}/check">Go on checking it</a></p>` : html`<p>Take a photo of your menu or price list. The AI reads the products, sizes and prices, and you check each line beside the photo.</p>
<div class="field"><input class="sr" type="file" id="list-photo" accept="image/jpeg,image/png,image/webp" data-list="${at}" data-csrf="${ctx.csrf}"><label for="list-photo" class="btn ${main} take">${icon('photo')}<span>Take or choose a photo</span></label><p class="small" id="list-photo-note" role="status"></p><button type="button" id="list-photo-again" hidden>Try again with this photo</button></div><p class="soft small">${T`Lay the paper flat, in good light. One photo uses ${PHOTO_ANSWERS} of this month's answers. The AI service gets the photo to read it. Here it is deleted when you have saved the list, and after 24 hours at the latest.`}</p>`}</div>`;
};

export function photoRoutes(app, router, { own, checkPage }) {
  const { db, config, lists } = app;
  const ready = () => { if (!lists.on()) throw new HttpError(404, 'That is not here any more.'); };
  // Three answers, or none of them.
  const takeThree = (ctx, shop, now) => {
    const a = ctx.account, p = entitlement(a, now), stop = stopToday(db, config, a, now); if (!p.active) return T('Your plan has ended, so the AI can\'t read a photo now.');
    if (stop === 'day' || (!stop && todayOf(db, a.id, now).answers + PHOTO_ANSWERS > p.day)) return T('Your account has reached its limit for today. Please try again tomorrow.');
    if (stop) return T('The AI has reached its limit for today. Please try again tomorrow.');
    if (usageOf(db, a.id, now).answers + PHOTO_ANSWERS > p.answers) return T`A photo uses ${PHOTO_ANSWERS} answers, and you have fewer than that left this month.`;
    db.tx(() => { for (let i = 0; i < PHOTO_ANSWERS; i++) take(db, a, 'answers', now); lists.begun(shop.id, a.id, now); });
    return '';
  };
  const threeBack = (a, now) => db.tx(() => { for (let i = 0; i < PHOTO_ANSWERS; i++) giveBack(db, a.id, 'answers', now); });
  const readOne = async (ctx, shop, photo) => {
    const now = app.now(), a = ctx.account, no = takeThree(ctx, shop, now); if (no) return { error: no, status: 429 };
    try {
      const r = await lists.read(photo); app.alerts.ai(); addCost(db, a.id, r.cost, now); return r;
    } catch (e) {
      addCost(db, a.id, e.cost || 0, now, true);
      app.log('photo_failed', { shop: shop.id, error: String(e.message).slice(0, 200) });
      if (e.byPhoto) return { error: e.long ? T('There is too much on this photo for one time. Take a photo of each half.') : T('The AI did not read this photo. Take another one, or write the products yourself.'), status: 422 };
      threeBack(a, now); app.alerts.ai(e);
      return { error: T('The AI did not respond. Please try again in a minute.'), status: 502, again: true };
    }
  };
  // The photo comes alone, and the answer says where its lines are. It is kept only when there are lines to compare it with.
  router.post('/app/s/:shop/products/photo', async (ctx) => {
    const shop = own(ctx), at = `/app/s/${shop.id}/products/photo/check`, say = (error, status, again) => json({ error, ...(again ? { again } : {}) }, status);
    ctx.checkCsrf(ctx.req.headers['x-csrf']); ready();
    if (!lists.ready()) return say(T('No AI is connected to this app, so a photo can\'t be read. Write your products or paste a list instead.'), 503);
    if (lists.waiting(shop.id)) return json({ to: at });
    if (!app.limiter.ok(`photolist:${ctx.account.id}`, 20, 3600000)) return say(T('That was a lot of photos. Please wait an hour, then try again.'), 429);
    let data; try { data = await readBody(ctx.req, MOST_BYTES); } catch (e) { if (e.status === 413) return say(T(WRONG.big), 413); throw e; }
    const look = lookAtPhoto(data); if (look.error) return say(T(WRONG[look.error]), 422);
    const left = app.jobs.left(); if (left !== null && left < 20e6) return say(T(WRONG.full), 507);
    // Two presses, or two phones: one photo is read, and paid for, once.
    if (lists.busy.has(shop.id)) return say(T('A photo of this shop is being read right now. Please wait a moment.'), 409);
    lists.busy.add(shop.id);
    try {
      const r = await readOne(ctx, shop, { type: look.type, data }); if (r.error) return say(r.error, r.status, r.again);
      if (!r.lines.length) return say(T('No products were found on this photo. Take it again from nearer, in good light.'), 422);
      // The shop can be deleted while the AI reads.
      if (!db.get('SELECT 1 FROM shops WHERE id=?', shop.id)) throw new HttpError(404, 'There is no such shop in your account.');
      // The disk may be full by now. What was read can't be compared without the photo, so it counts for nothing.
      try { lists.keep(shop, look.type, data, { lines: r.lines, more: r.more }); } catch (e) { app.log('error', { job: 'photo list', error: e.stack || String(e) }); threeBack(ctx.account, app.now()); return say(T(WRONG.full), 507); }
      return json({ to: at });
    } finally { lists.busy.delete(shop.id); if (!app.closed) lists.ended(shop.id); }
  });
  router.get('/app/s/:shop/products/photo/check', (ctx) => {
    const shop = own(ctx), w = lists.waiting(shop.id); if (!w) return redirect(`/app/s/${shop.id}/${shop.step ? 'start?at=facts' : 'products/many'}`);
    const lines = linesOf(w.lines, currencyOf(shop)), { of } = joinList(shelf(db, shop.id), lines);
    return checkPage(ctx, shop, lines.map((x, i) => (of[i].stock === 0 ? { ...x, stock: 0 } : x)), { of, photo: w });
  });
  router.get('/app/s/:shop/products/photo/:name', (ctx) => {
    const p = lists.picture(own(ctx).id, ctx.params.name); if (!p) throw new HttpError(404, 'That photo is not here.');
    // The phone keeps no copy of its own either.
    return { status: 200, headers: { 'content-type': p.type, 'cache-control': 'no-store', 'content-disposition': 'inline' }, body: p.data };
  });
  router.post('/app/s/:shop/products/photo/drop', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(); if (lists.of(shop.id, f.get('photo'))) lists.drop(shop.id);
    return redirect(`/app/s/${shop.id}/${shop.step ? 'start?at=facts&' : 'products/many?'}ok=gone`);
  });
}
export const dropForm = (ctx, shop, photo) => html`<form method="post" data-confirm="Throw this list and its photo away? Nothing in it is saved." action="/app/s/${shop.id}/products/photo/drop">${csrf(ctx)}<input type="hidden" name="photo" value="${photo}"><button class="plain">Throw this list away</button></form>`;
