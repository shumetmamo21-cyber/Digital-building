// The owner's bookings: one day or one week at a time, a booking that came by phone, and what customers can pick from.
import { html, raw } from '../html.js';
import { EMPTY_BOOK, MOST_OFF, plusDays } from '../bookings.js';
import { STATUS, localDay, localTime } from '../orders.js';
import { hasHours, isDate, isTime } from '../shop-page.js';
import { localParts, shortDay } from '../time.js';
import { N, T, later, pageLang } from '../i18n.js';
import { csrf, note } from './layout.js';
import { empty, icon, named, wrong } from './parts.js';

const WEEK = later(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']), DAYS = [1, 2, 3, 4, 5, 6, 0], dayName = (d) => T(WEEK[d]);
const LENGTHS = [15, 20, 30, 45, 60, 90, 120, 180, 240, 300, 360, 480], length = (m) => (m < 60 ? T`${m} minutes` : m === 60 ? T('1 hour') : m % 60 ? T`${Math.floor(m / 60)} hours and ${m % 60} minutes` : T`${m / 60} hours`);
const WHY = later({ name: 'Please write the name.', phone: 'Please check the phone number, or leave it empty.', day: 'Please pick a day from today on.', time: 'Please pick a time.', nights: 'Please write how many nights.', room: 'Please pick a room.', full: 'That is outside your hours, or somebody has it already. Pick another one, or tick the box to write it down anyway.' });

export function bookingRoutes(app, router, { own, show, back }) {
  const { db } = app, today = (shop) => localParts(app.now(), shop.timezone).date;
  const field = (id, label, input, hint = '') => html`<div class="field"><label for="${id}">${label}${hint && html` <span class="hint">${hint}</span>`}</label>${input}</div>`;
  // ---- The days
  const calendar = (ctx, shop, { v = {}, error = '' } = {}, status) => {
    const base = `/app/s/${shop.id}/bookings`, now = today(shop), asked = ctx.query.get('day') || v.back || '', day = isDate(asked) ? asked : now, week = (ctx.query.get('view') || v.view) === 'week', book = app.bookings.get(shop.id), set = app.bookings.picks(shop, 'visit') || app.bookings.picks(shop, 'stay');
    const first = week ? plusDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7)) : day, days = Array.from({ length: week ? 7 : 1 }, (_, i) => plusDays(first, i)), all = app.bookings.between(shop.id, first, days.at(-1)), by = week ? 7 : 1, to = (d, view = week ? 'week' : 'day') => `${base}?day=${d}${view === 'week' ? '&view=week' : ''}`;
    const until = (o) => { if (!o.minutes) return ''; const [h, m] = o.time.split(':').map(Number), e = h * 60 + m + o.minutes; return `${String(Math.floor(e / 60) % 24).padStart(2, '0')}:${String(e % 60).padStart(2, '0')}`; };
    const line = (o, d) => html`<li class="${o.status}"><p><b>${o.kind === 'visit' ? html`<span class="when">${localTime(o.time, pageLang())}${until(o) && html` – ${localTime(until(o), pageLang())}`}</span>` : o.day === d ? T('Arrives') : plusDays(o.day, o.nights) === d ? T('Leaves') : T('Stays')}</b> ${o.status !== 'confirmed' && html`<span class="tag ${o.status === 'new' ? 'planned' : 'draft'}">${o.status === 'new' ? T('Waits for your answer') : T(STATUS[o.status])}</span>`}</p><p dir="auto">${[o.name, o.what].filter(Boolean).join(', ') || T`Request ${o.number}`}${o.kind === 'stay' && html` <span class="soft">${N(o.nights, '1 night', '{1} nights')}</span>`}${o.people > 1 && html` <span class="soft">${T`${o.people} people`}</span>`}</p>${!week && html`<p class="small">${o.phone && html`<a href="tel:${o.phone.replace(/[^\d+]/g, '')}" dir="ltr">${o.phone}</a> · `}<a href="/app/s/${shop.id}/requests?show=${{ new: 'new', confirmed: 'confirmed' }[o.status] || 'finished'}#r${o.id}"${named('Open it', T`Request ${o.number}`)}>${T('Open it')}</a></p>${o.note && html`<p class="soft small" dir="auto">${o.note}</p>`}`}</li>`;
    const ofDay = (d) => all.filter((o) => (o.kind === 'visit' ? o.day === d : o.day <= d && plusDays(o.day, o.nights) >= d)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const off = (d) => (book && app.bookings.closed(book, d) ? html` <span class="tag draft">${T('Day off')}</span>` : '');
    const services = app.bookings.services(shop.id), stays = services.some((s) => s.rooms), kind = v.kind || (stays && !book?.hours.some(Boolean) ? 'stay' : 'visit');
    return show(ctx, { title: T('Bookings'), shop, tab: 'requests', body: html`<div class="head"><div><h1>Bookings</h1></div><div class="row"><a class="btn" href="${base}/setup">${icon('clock')}${set ? T('Hours and rooms') : T('Let customers pick free times')}</a></div></div>
${!set && html`<p class="note">${T('Right now customers ask for any day and time. Write down when you work, and they see only what is still free.')}</p>`}
<nav class="seg" aria-label="${T('What to show')}"><a href="${to(day, 'day')}"${!week && raw(' aria-current="page"')}>${T('One day')}</a><a href="${to(day, 'week')}"${week && raw(' aria-current="page"')}>${T('A week')}</a></nav>
<div class="row dayline"><a class="btn" href="${to(plusDays(first, -by))}" aria-label="${week ? T('The week before') : T('The day before')}">‹</a><h2>${week ? `${shortDay(first)} – ${shortDay(days.at(-1))}` : localDay(day, pageLang())}${!week && off(day)}</h2><a class="btn" href="${to(plusDays(first, by))}" aria-label="${week ? T('The next week') : T('The next day')}">›</a>${(week ? !days.includes(now) : day !== now) && html`<a href="${to(now)}">${T('Today')}</a>`}</div>
${week ? html`<div class="week">${days.map((d) => { const list = ofDay(d); return html`<section class="${d === now ? 'now' : ''}" aria-labelledby="d${d}"><h3 id="d${d}"><a href="${to(d, 'day')}">${dayName(new Date(`${d}T00:00:00Z`).getUTCDay())} <span class="soft">${shortDay(d)}</span></a>${off(d)}</h3>${list.length ? html`<ul>${list.map((o) => line(o, d))}</ul>` : html`<p class="soft small">${T('Nothing')}</p>`}</section>`; })}</div>` : all.length ? html`<ul class="items booked">${ofDay(day).map((o) => line(o, day))}</ul>` : empty('check', 'Nothing on this day', 'A booking that a customer makes in the chat or in Telegram stands here by itself.')}
<details class="card mid" id="add"${(error || v.kind) && raw(' open')}><summary>${T('Write down a booking that came by phone')}</summary>${note('bad', error)}<p class="soft small">${T('Then nobody else can pick the same time or room.')}</p><form method="post" action="${base}/add">${csrf(ctx)}<input type="hidden" name="back" value="${day}"><input type="hidden" name="view" value="${week ? 'week' : 'day'}">
${stays ? html`<fieldset class="field"><legend>${T('What is it?')}</legend><label class="check"><input type="radio" name="kind" value="visit"${kind === 'visit' && raw(' checked')}><span>${T('A day and time')}</span></label><label class="check"><input type="radio" name="kind" value="stay"${kind === 'stay' && raw(' checked')}><span>${T('A stay in a room')}</span></label></fieldset>` : html`<input type="hidden" name="kind" value="visit">`}
${field('bn', T('Name'), html`<input id="bn" name="name" maxlength="80" value="${v.name || ''}" required>`)}${field('bp', T('Phone'), html`<input id="bp" name="phone" type="tel" maxlength="25" dir="ltr" value="${v.phone || ''}">`, T('Optional'))}
${services.length > 0 && field('bs', stays ? T('Service or room') : T('What for?'), html`<select id="bs" name="service"><option value="">${T('Nothing special')}</option>${services.map((s) => html`<option value="${s.id}"${String(s.id) === v.service && raw(' selected')}>${s.name}</option>`)}</select>`)}
<div class="pair">${field('bd', T('Day'), html`<input id="bd" name="day" type="date" min="${now}" value="${v.day || (day >= now ? day : now)}" required>`)}${(!stays || book?.hours.some(Boolean)) && field('bt', T('Time'), html`<input id="bt" name="time" type="time" step="300" value="${v.time || ''}">`)}${stays && field('bg', T('Nights'), html`<input id="bg" name="nights" type="number" min="1" max="60" inputmode="numeric" value="${v.nights || ''}">`, T('For a room'))}</div>
${field('bo', T('Note'), html`<input id="bo" name="note" maxlength="300" value="${v.note || ''}">`, T('Optional'))}
${v.full && html`<label class="check"><input type="checkbox" name="sure" value="yes"><span>${T('Write it down anyway')}</span></label>`}<button class="go">${T('Save the booking')}</button></form></details>` }, status);
  };
  router.get('/app/s/:shop/bookings', (ctx) => calendar(ctx, own(ctx)));
  router.post('/app/s/:shop/bookings/add', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), get = (k) => String(f.get(k) || '').trim().slice(0, 300), v = Object.fromEntries(['kind', 'name', 'phone', 'service', 'day', 'time', 'nights', 'note', 'back', 'view'].map((k) => [k, get(k)]));
    const r = app.orders.write(shop, { ...v, service: Number(v.service) || 0, nights: Number(v.nights), sure: f.get('sure') === 'yes' });
    if (r.error) return calendar(ctx, shop, { v: { ...v, full: r.error === 'full' }, error: T(WHY[r.error]) }, 422);
    return back(shop, `bookings?day=${r.order.day}`, 'booked');
  });

  // ---- What customers can pick from
  const setup = (ctx, shop, v, errors = [], status) => {
    const base = `/app/s/${shop.id}/bookings`, services = app.bookings.services(shop.id), p = app.pages.get(shop.id), clocks = (d, i) => html`<input type="time" name="${i ? 'to' : 'from'}${d}" value="${v.hours[d]?.[i] || ''}" aria-label="${i ? T`${dayName(d)}: closes at` : T`${dayName(d)}: opens at`}"${wrong(errors.length > 0 && v.hours[d] && !isTime(v.hours[d][i]))}>`;
    const lengths = (id, name, value, none = '') => html`<select id="${id}" name="${name}">${none && html`<option value="">${none}</option>`}${[...new Set([...LENGTHS, ...(value ? [value] : [])])].sort((a, b) => a - b).map((m) => html`<option value="${m}"${m === value && raw(' selected')}>${length(m)}</option>`)}</select>`, off = [...v.off, ...Array(Math.min(3, MOST_OFF - v.off.length)).fill({ from: '', to: '' })];
    return show(ctx, { title: T('Hours and rooms'), shop, tab: 'requests', body: html`<h1>${T('Hours and rooms')}</h1><p class="lead">Customers pick only what is still free. Two people can never get the same last place.</p>${errors.map((e) => note('bad', e))}
<form class="mid" method="post" action="${base}/setup">${csrf(ctx)}<div class="card"><h2>${T('When can people come?')}</h2><p class="soft small">${T('For services at a day and time. Leave a day empty when you are closed. If you only rent out rooms, leave all of them empty.')}</p>${v.page && html`<p class="note small">${T('These are the opening hours of your page. Look at them and save.')}</p>`}
<div class="openings"><div aria-hidden="true"><span></span><small>${T('Opens')}</small><small>${T('Closes')}</small></div>${DAYS.map((d) => html`<div role="group" aria-label="${dayName(d)}"><span>${dayName(d)}</span>${clocks(d, 0)}${clocks(d, 1)}</div>`)}</div>
<div class="pair">${field('bf', T('Break from'), html`<input id="bf" name="break_from" type="time" value="${v.break?.[0] || ''}">`, T('Optional'))}${field('bu', T('Break until'), html`<input id="bu" name="break_to" type="time" value="${v.break?.[1] || ''}">`, T('Optional'))}</div>
${field('ml', T('How long does one visit take?'), lengths('ml', 'minutes', v.minutes))}${field('pl', T('How many people at the same time?'), html`<input id="pl" name="places" type="number" min="1" max="99" inputmode="numeric" value="${v.places}" required>`, T('Such as the number of chairs, or of people who work'))}</div>
${services.length > 0 && html`<div class="card"><h2>${T('Services and rooms')}</h2><p class="soft small">${T('Only where it differs. For a room, write how many of this kind you have. Then customers can pick it for a stay.')}</p><ul class="lines services">${services.map((s) => { const m = v.services?.get(s.id) || s; return html`<li><b dir="auto">${s.name}</b><div class="pair">${field(`m${s.id}`, html`${T('It takes')}<span class="sr">: ${s.name}</span>`, lengths(`m${s.id}`, `m${s.id}`, m.minutes, T('As long as above')))}${field(`q${s.id}`, html`${T('Rooms of this kind')}<span class="sr">: ${s.name}</span>`, html`<input id="q${s.id}" name="q${s.id}" type="number" min="0" max="500" inputmode="numeric" value="${m.rooms || ''}">`)}</div></li>`; })}</ul></div>`}
<div class="card"><h2>${T('Days off')}</h2><p class="soft small">${T('Holidays and other days on which nobody can come or stay. For one day, the first date is enough.')}</p>${off.map((o, i) => html`<div class="pair">${field(`of${i}`, html`${T('From')}<span class="sr"> ${i + 1}</span>`, html`<input id="of${i}" name="off_from" type="date" value="${o.from}">`)}${field(`ot${i}`, html`${T('Until')}<span class="sr"> ${i + 1}</span>`, html`<input id="ot${i}" name="off_to" type="date" value="${o.to}">`)}</div>`)}</div>
<div class="card"><label class="check"><input type="checkbox" name="auto" value="yes"${v.auto && raw(' checked')}><span>${T('Confirm by itself')}<br><span class="soft small">${T('What a customer picks is confirmed at once, and you hear of it. Without this, it waits until you confirm it, and nobody else can take it meanwhile.')}</span></span></label></div>
<button class="go">${T('Save')}</button></form>${!(p && hasHours(p)) && html`<p class="soft small">${T('Do you want these hours on your page too?')} <a href="/app/s/${shop.id}/page#openings">${T('Write them there')}</a></p>`}<p><a href="${base}">${T('See the bookings')}</a></p>` }, status);
  };
  router.get('/app/s/:shop/bookings/setup', (ctx) => {
    const shop = own(ctx), had = app.bookings.get(shop.id), p = app.pages.get(shop.id);
    return setup(ctx, shop, had || { ...EMPTY_BOOK, ...(p && hasHours(p) ? { hours: p.hours, break: p.break_from ? [p.break_from, p.break_to] : null, page: true } : {}) });
  });
  router.post('/app/s/:shop/bookings/setup', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), get = (k) => String(f.get(k) || '').trim().slice(0, 40), errors = [], list = app.bookings.services(shop.id), whole = (s, least, most) => (/^\d{1,4}$/.test(s) && Number(s) >= least && Number(s) <= most ? Number(s) : null);
    const typed = Array.from({ length: 7 }, (_, d) => [get(`from${d}`), get(`to${d}`)]).map((h) => (h[0] || h[1] ? h : null)), rest = [get('break_from'), get('break_to')], num = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    const off = f.getAll('off_from').slice(0, MOST_OFF).map((from, i) => ({ from: String(from).slice(0, 10), to: String(f.getAll('off_to')[i] || '').slice(0, 10) })).filter((o) => o.from || o.to), services = new Map(list.map((s) => [s.id, { minutes: get(`m${s.id}`) ? whole(get(`m${s.id}`), 5, 720) : null, rooms: get(`q${s.id}`) ? whole(get(`q${s.id}`), 0, 500) : null }]));
    const v = { hours: typed, break: rest[0] || rest[1] ? rest : null, minutes: whole(get('minutes'), 5, 720) || 60, places: whole(get('places'), 1, 99) || 1, off, auto: f.get('auto') === 'yes', services };
    if (typed.some((h) => h && !(isTime(h[0]) && isTime(h[1])))) errors.push(T('Each open day needs both times.')); else if (typed.some((h) => h && num(h[0]) >= (h[1] === '00:00' ? 1440 : num(h[1])))) errors.push(T('A day has to close after it opens. For a shop that is open past midnight, write 00:00 as the end.'));
    if (v.break && !(isTime(rest[0]) && isTime(rest[1]) && num(rest[0]) < num(rest[1]))) errors.push(T('The break needs a beginning and a later end.'));
    if (!whole(get('places'), 1, 99)) errors.push(T('Write how many people can come at the same time, from 1 to 99.'));
    if (list.some((s) => get(`q${s.id}`) && services.get(s.id).rooms === null)) errors.push(T('Write the number of rooms as a number, from 0 to 500.'));
    if (off.some((o) => !isDate(o.from) || (o.to && (!isDate(o.to) || o.to < o.from)))) errors.push(T('A day off needs a first day, and the last day can\'t be before it.'));
    if (!errors.length && !typed.some(Boolean) && ![...services.values()].some((s) => s.rooms)) errors.push(T('Write the hours of at least one day, or the number of rooms.'));
    if (errors.length) return setup(ctx, shop, v, errors, 422);
    // Days off that are long over need no place any more.
    const old = plusDays(today(shop), -1); app.bookings.save(shop.id, { hours: v.hours, break: v.break, minutes: v.minutes, places: v.places, off: off.filter((o) => (o.to || o.from) >= old), auto: v.auto }, list.map((s) => ({ id: s.id, ...services.get(s.id) })));
    // Whoever writes this wants customers to use it.
    const asks = new Set(shop.asks.split(',').filter(Boolean)), was = asks.size; if (typed.some(Boolean)) asks.add('visit'); if ([...services.values()].some((s) => s.rooms)) asks.add('stay'); if (asks.size !== was) db.run('UPDATE shops SET asks=? WHERE id=?', ['order', 'visit', 'stay'].filter((m) => asks.has(m)).join(','), shop.id);
    return back(shop, 'bookings/setup', 'bookset');
  });
}
