// Ordering, or asking for a day, in a shop's Telegram bot. Everything is picked with buttons, so a time can't be read on the wrong clock.
// What somebody picked is kept in the database, so a restart in the middle loses nothing.
import { fill, ORDER, ow } from './order-words.js';
import { cleanPhone, hasCard, localDay, localTime, modesOf } from './orders.js';
import { currencyOf, productsOf, showPrice, withUnit } from './products.js';
import { ethiopianDate, readDate } from './calendar.js';
import { randomToken } from './crypto.js';
import { localParts } from './time.js';
import { T } from './i18n.js';

const PAGE = 8, DAY = 86400000;
const labels = new Map(Object.values(ORDER).flatMap((w) => ['order', 'visit', 'stay'].map((m) => [w[m], m])));
export const wantsOrder = (text) => labels.get(text) || (/^\/order\b/.test(text) ? 'order' : '');

export function botOrders(app, { say, call }) {
  const { db } = app;
  const cartOf = (row) => { const c = db.get('SELECT * FROM carts WHERE chat_id=?', row.id); return c && { step: c.step, ...JSON.parse(c.data) }; };
  const keep = (row, { step, ...data }) => db.run('INSERT INTO carts(chat_id,step,data,at) VALUES(?,?,?,?) ON CONFLICT(chat_id) DO UPDATE SET step=excluded.step, data=excluded.data, at=excluded.at', row.id, step, JSON.stringify(data), app.now());
  const forget = (row) => db.run('DELETE FROM carts WHERE chat_id=?', row.id);
  const kindsNow = (shop) => productsOf(db, shop.id).flatMap((p) => p.kinds.filter((k) => k.stock).map((k) => ({ id: k.id, price: k.price, unit: p.unit, name: k.name ? `${p.name}, ${k.name}` : p.name })));
  const btn = (text, data) => ({ text: String(text).slice(0, 60), callback_data: data }), rows = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
  const stop = (W) => [btn(W.stop, 'c:stop')];

  // The list with what is picked so far. It changes in place, so the chat doesn't fill up.
  const list = (shop, c, lang) => {
    const W = ow(lang), all = kindsNow(shop), cur = currencyOf(shop), money = (k) => (k.price === null ? '' : `: ${withUnit(showPrice(k.price, cur, lang), k.unit)}`), pages = Math.max(1, Math.ceil(all.length / PAGE)), at = Math.min(c.page || 0, pages - 1);
    const r = app.orders.priced(shop, Object.entries(c.lines).map(([k, n]) => ({ kind: Number(k), count: n })));
    const text = [W.pick, r.lines.length ? r.lines.map((l) => `${l.count} × ${l.name}${l.price === null ? ` (${W.noPrice})` : `: ${showPrice(l.price * l.count, cur, lang)}`}`).join('\n') : W.tap, r.total !== null && `${W.total}: ${showPrice(r.total, cur, lang)}${r.open ? ` (${W.open})` : ''}`].filter(Boolean).join('\n\n');
    const keys = all.slice(at * PAGE, at * PAGE + PAGE).flatMap((k) => { const n = c.lines[k.id]; return [[btn(`${k.name}${money(k)}`, `c:add:${k.id}`)], ...(n ? [[btn('−', `c:sub:${k.id}`), btn(n, `c:add:${k.id}`), btn('+', `c:add:${k.id}`)]] : [])]; });
    return { text, keyboard: [...keys, ...(pages > 1 ? [[...(at ? [btn(W.earlier, `c:page:${at - 1}`)] : []), ...(at < pages - 1 ? [btn(W.later, `c:page:${at + 1}`)] : [])]] : []), ...(r.lines.length ? [[btn(W.next, 'c:go')]] : []), stop(W)] };
  };
  const input = (c, lang) => ({ kind: c.mode, idem: c.idem, name: c.name, phone: c.phone, place: c.place, day: c.day, time: c.time, nights: c.nights, people: c.people, total: c.total, lines: Object.entries(c.lines).map(([k, n]) => ({ kind: Number(k), count: n })), lang });
  // What is asked next, in this order.
  const STEPS = { order: ['pick', 'name', 'phone', 'place', 'check'], visit: ['what', 'day', 'time', 'name', 'phone', 'check'], stay: ['day', 'nights', 'people', 'name', 'phone', 'check'] };
  async function next(b, shop, row, c, lang) {
    const steps = STEPS[c.mode]; let step = steps[steps.indexOf(c.step) + 1];
    if (step === 'what' && !kindsNow(shop).length) step = 'day';
    return show(b, shop, row, { ...c, step }, lang);
  }
  async function show(b, shop, row, c, lang, before = '') {
    const W = ow(lang), today = localParts(app.now(), shop.timezone), chat = row.tg_chat, send = (text, keyboard, more = {}) => say(b, chat, before ? `${before}\n\n${text}` : text, { reply_markup: keyboard ? { inline_keyboard: keyboard } : { remove_keyboard: true }, ...more });
    if (c.step === 'pick') { const l = list(shop, c, lang); keep(row, c); return send(l.text, l.keyboard); }
    if (c.step === 'check') {
      const r = app.orders.priced(shop, input(c).lines); c.total = r.total; keep(row, c);
      const cur = currencyOf(shop), text = [W.check, [...r.lines.map((l) => (c.mode === 'order' ? `${l.count} × ${l.name}${l.price === null ? ` (${W.noPrice})` : `: ${showPrice(l.price * l.count, cur, lang)}`}` : l.name)), c.day && `${c.mode === 'stay' ? W.arrive : W.day}: ${localDay(c.day, lang)}`, c.time && `${W.time}: ${localTime(c.time, lang)}`, c.nights && `${W.nights}: ${c.nights}`, c.people && `${W.people} ${c.people}`, c.mode === 'order' && r.total !== null && `${W.total}: ${showPrice(r.total, cur, lang)}${r.open ? ` (${W.open})` : ''}`].filter(Boolean).join('\n'), [`${W.name}: ${c.name}`, `${W.phone}: ${c.phone}`, c.place && `${W.place} ${c.place}`].filter(Boolean).join('\n'), W.notice, W.keep].join('\n\n');
      return send(text, [[btn(W.send, 'c:send')], stop(W)]);
    }
    keep(row, c);
    if (c.step === 'what') return send(W.what, [...rows(kindsNow(shop).slice(0, 40).map((k) => btn(k.name, `c:what:${k.id}`)), 2), [btn(W.nothing, 'c:what:0')], stop(W)]);
    if (c.step === 'day') {
      const days = Array.from({ length: 14 }, (_, i) => new Date(Date.parse(`${today.date}T00:00:00Z`) + i * DAY).toISOString().slice(0, 10)).filter((d) => c.mode !== 'visit' || d !== today.date || today.time < '21:00');
      const label = (d) => (lang === 'am' || lang === 'om' ? `${ethiopianDate(readDate(d), lang)} (${Number(d.slice(8))}/${Number(d.slice(5, 7))})` : new Intl.DateTimeFormat(`${lang}-u-nu-latn`, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(Date.parse(`${d}T00:00:00Z`)));
      return send(W.askDay, [...rows(days.map((d) => btn(label(d), `c:day:${d}`)), 2), stop(W)]);
    }
    if (c.step === 'time') return send(W.askTime, [...rows(Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`).filter((t) => c.day !== today.date || t > today.time).map((t) => btn(localTime(t, lang), `c:time:${t}`)), 2), stop(W)]);
    if (c.step === 'nights' || c.step === 'people') return send(c.step === 'nights' ? W.askNights : W.people, [...rows(Array.from({ length: c.step === 'nights' ? 14 : 10 }, (_, i) => btn(i + 1, `c:${c.step}:${i + 1}`)), 5), stop(W)]);
    if (c.step === 'phone') return send(W.askPhone, null, { reply_markup: { keyboard: [[{ text: W.share, request_contact: true }], [{ text: W.stop }]], resize_keyboard: true, one_time_keyboard: true } });
    return send(c.step === 'name' ? W.askName : `${W.place}\n${W.placeHint}`, [stop(W)]);
  }
  return {
    // The buttons under the box where people type: what the shop takes, before its own suggestions.
    buttons: (shop, lang) => app.orders.open(shop).map((m) => [{ text: ow(lang)[m] }]),
    // Returns true when the message belonged to a request.
    async message(b, shop, row, m, text, lang) {
      const W = ow(lang), mode = wantsOrder(text), c = cartOf(row);
      if (mode || (text.startsWith('/order') && modesOf(shop).length)) {
        const open = app.orders.open(shop), use = open.includes(mode) ? mode : text.startsWith('/order') ? open[0] : '';
        if (!use) { await say(b, row.tg_chat, W.shut); return true; }
        const start = { step: 'start', mode: use, lines: {}, page: 0, idem: randomToken(12) };
        if (use === 'order') await show(b, shop, row, { ...start, step: 'pick' }, lang); else await next(b, shop, row, start, lang);
        return true;
      }
      if (!c) return false;
      if (text === W.stop || text === '/stop' || text === '/cancel') { forget(row); await say(b, row.tg_chat, W.stopped, { reply_markup: { remove_keyboard: true } }); return true; }
      if (!['name', 'phone', 'place'].includes(c.step)) return false;
      const contact = c.step === 'phone' && typeof m.contact?.phone_number === 'string' ? m.contact.phone_number : '';
      // Somebody may still ask something in between. The answer comes, and then the same step again.
      if (!contact && (!text || text.startsWith('/') || (/[?？፧؟]\s*$/.test(text) && c.step !== 'phone'))) return false;
      const said = contact || text, bad = hasCard(said) ? 'noCards' : c.step === 'phone' ? (cleanPhone(said) ? '' : 'badPhone') : '';
      if (bad) { await show(b, shop, row, c, lang, W[bad]); return true; }
      c[c.step] = c.step === 'phone' ? cleanPhone(said) : said.slice(0, c.step === 'name' ? 80 : 200);
      await next(b, shop, row, c, lang);
      return true;
    },
    // After a question in the middle of a request, the open step is asked again.
    async again(b, shop, row, lang) { const c = cartOf(row); if (c && ['name', 'phone', 'place'].includes(c.step)) await show(b, shop, row, c, lang); },
    async pressed(b, shop, row, q, lang) {
      const W = ow(lang), [, what, value = ''] = /^c:(\w+)(?::(.+))?$/.exec(q.data) || [], chat = row.tg_chat, change = (text, keyboard) => call(b, 'editMessageText', { chat_id: chat, message_id: q.message.message_id, text, reply_markup: { inline_keyboard: keyboard || [] } }).catch(() => {});
      if (what === 'back') { const o = /^\d{1,15}$/.test(value) && app.orders.takeBack(row, Number(value), lang); if (o) await say(b, chat, fill(W.tookBack, o.number)); return change(q.message.text || W.mine); }
      const c = cartOf(row);
      if (what === 'stop' || !c) { forget(row); return change(W.stopped); }
      if (what === 'send') {
        if (c.step !== 'check') return;
        // The owner tries it like a customer, but no request comes of it.
        if (row.is_test) { forget(row); return change(T('This was only a try, so no request was saved. A customer sends it here, and it comes to you.')); }
        const r = app.orders.place(shop, row, input(c, lang), lang);
        if (r.error === 'changed') { const now = new Set(kindsNow(shop).map((k) => String(k.id))); c.lines = Object.fromEntries(Object.entries(c.lines).filter(([k]) => now.has(k))); c.idem = randomToken(12); await change(q.message.text || W.check); return show(b, shop, row, { ...c, step: c.mode === 'order' ? 'pick' : 'day' }, lang, W.changed); }
        if (r.error === 'badDay' || r.error === 'badTime') return show(b, shop, row, { ...c, step: 'day' }, lang, W[r.error]);
        forget(row); await change(q.message.text || W.check);
        if (r.error) return say(b, chat, W[r.error]);
        return say(b, chat, fill(W.sent, r.order.number), { keep: true, reply_markup: { inline_keyboard: [[btn(W.takeBack, `c:back:${r.order.id}`)]] } });
      }
      if (c.step === 'pick' && ['add', 'sub', 'page'].includes(what) && /^\d{1,15}$/.test(value)) {
        if (what === 'page') c.page = Number(value); else { const n = (c.lines[value] || 0) + (what === 'add' ? 1 : -1); if (n > 0 && n < 100 && (c.lines[value] || Object.keys(c.lines).length < 30)) c.lines[value] = n; else if (n < 1) delete c.lines[value]; }
        keep(row, c); const l = list(shop, c, lang); return change(l.text, l.keyboard);
      }
      const took = (c.step === 'pick' && what === 'go') || (c.step === what && ((what === 'what' && /^\d{1,15}$/.test(value)) || (what === 'day' && /^\d{4}-\d\d-\d\d$/.test(value)) || (what === 'time' && /^\d\d:\d\d$/.test(value)) || (['nights', 'people'].includes(what) && /^\d{1,2}$/.test(value))));
      if (!took) return;
      if (what === 'go' && !app.orders.priced(shop, input(c).lines).lines.length) return;
      if (what === 'what') c.lines = value === '0' ? {} : { [value]: 1 }; else if (what !== 'go') c[what] = ['nights', 'people'].includes(what) ? Number(value) : value;
      // The buttons go, and what was picked stays to be read.
      await change(what === 'go' ? q.message.text || W.pick : `${q.message.text || ''}\n${what === 'day' ? localDay(value, lang) : what === 'time' ? localTime(value, lang) : what === 'what' ? (value === '0' ? W.nothing : kindsNow(shop).find((k) => String(k.id) === value)?.name || '') : value}`.trim());
      return next(b, shop, row, c, lang);
    },
  };
}
