// Ordering, or asking for a day, in a shop's Telegram bot. Everything is picked with buttons, so a time can't be read on the wrong clock.
// What somebody picked is kept in the database, so a restart in the middle loses nothing.
import { fill, ORDER, ow } from './order-words.js';
import { keepNumbers } from './bidi.js';
import { pw, refund } from './pay-words.js';
import { bw } from './book-words.js';
import { MOST_THINGS, cleanPhone, hasCard, localDay, localTime, modesOf, short } from './orders.js';
import { STRINGS } from './lang.js';
import { likeRef, readRef } from './getpaid.js';
import { currencyOf, showPrice, unitOf, withUnit } from './products.js';
import { shelf } from './shelf.js';
import { ethiopianDate, readDate } from './calendar.js';
import { randomToken } from './crypto.js';
import { localParts } from './time.js';
import { plainDigits } from './digits.js';
import { T } from './i18n.js';

const WEEK = { am: ['እሁድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'], om: ['Dilbata', 'Wiixata', 'Kibxata', 'Roobii', 'Kamisa', 'Jimaata', 'Sanbata'] };
const PAGE = 8, DAY = 86400000;
const labels = new Map(Object.values(ORDER).flatMap((w) => ['order', 'visit', 'stay'].map((m) => [w[m], m])));
const stops = new Set(Object.values(ORDER).map((w) => w.stop.toLowerCase()));
// The button, or what people type to get out: "stop", "አቁም", "ይቅር", "dhiisi".
export const isStop = (text) => stops.has(text.toLowerCase()) || /^(?:\/?(?:stop|cancel)|አቁም|ይቅር|ተወው|ሰርዝ|ይሰረዝ|dhaabi|dhaabaa|dhiisi|dhiisaa|haqi|haqaa)[.!።]?$/i.test(text);
// A question without a question mark, where a name is asked for.
const ASKS = /(?<!\p{L})(?:ስንት|የት|መቼ|እንዴት|ምን|አላችሁ|meeqa|eessa|yoom|maal|akkam|how much|where|when)(?!\p{L})/iu;
const tells = new Set(Object.values(ORDER).map((w) => w.tellMe));
export const wantsTell = (text) => tells.has(text);
export const wantsOrder = (text) => labels.get(text) || (/^\/order\b/.test(text) ? 'order' : '');

export function botOrders(app, { say, call }) {
  const { db } = app;
  const cartOf = (row) => { const c = db.get('SELECT * FROM carts WHERE chat_id=?', row.id); return c && { step: c.step, ...JSON.parse(c.data) }; };
  const keep = (row, { step, ...data }) => db.run('INSERT INTO carts(chat_id,step,data,at) VALUES(?,?,?,?) ON CONFLICT(chat_id) DO UPDATE SET step=excluded.step, data=excluded.data, at=excluded.at', row.id, step, JSON.stringify(data), app.now());
  const forget = (row) => db.run('DELETE FROM carts WHERE chat_id=?', row.id);
  const kindsNow = (shop) => shelf(db, shop.id).flatMap((p) => p.kinds.filter((k) => k.stock).map((k) => ({ id: k.id, price: k.price, unit: p.unit, name: k.name ? `${p.name}, ${k.name}` : p.name })));
  // With everything sold out, a list to order from would hold nothing but Stop.
  const openNow = (shop) => app.orders.open(shop).filter((m) => m !== 'order' || kindsNow(shop).length);
  const whole = (s) => s.replace(/[\uD800-\uDBFF]$/, ''), btn = (text, data) => ({ text: whole(String(text).slice(0, 60)), callback_data: data }), rows = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
  // A long name is made shorter, so that its price still fits on the button.
  const priceBtn = (name, price, data) => btn(name.length + price.length > 60 ? `${whole(name.slice(0, 59 - price.length))}…${price}` : name + price, data);
  // One picked thing in a line, with what it costs.
  const lineOf = (l, cur, W, lang) => `${l.count} × ${short(l.name)}${unitOf(l.unit) && ` (${l.unit})`}${l.price === null ? ` (${W.noPrice})` : `: ${showPrice(l.price * l.count, cur, lang)}`}`;
  const stop = (W) => [btn(W.stop, 'c:stop')];
  // Nothing was cancelled. What the customer can do about it stands on the button, and otherwise they write to the shop.
  const still = (b, chat, o, lang) => { const can = app.orders.can(o), P = pw(lang, o.kind); return say(b, chat, fill(can ? P.stillCan : o.wish_at ? P.asksCancel : P.still, o.number), can ? { reply_markup: { inline_keyboard: [[btn(app.orders.canSay(can, o, lang), `c:${can}:${o.id}`)]] } } : { reply_markup: { remove_keyboard: true } }); };

  // The list with what is picked so far. It changes in place, so the chat doesn't fill up.
  const list = (shop, c, lang) => {
    const W = ow(lang), all = kindsNow(shop), cur = currencyOf(shop), money = (k) => (k.price === null ? '' : `: ${withUnit(showPrice(k.price, cur, lang), k.unit)}`), pages = Math.max(1, Math.ceil(all.length / PAGE)), at = Math.min(c.page || 0, pages - 1);
    const r = app.orders.priced(shop, Object.entries(c.lines).map(([k, n]) => ({ kind: Number(k), count: n })));
    const text = [W.pick, r.lines.length ? r.lines.map((l) => lineOf(l, cur, W, lang)).join('\n') : W.tap, r.total !== null && `${W.total}: ${showPrice(r.total, cur, lang)}${r.open ? ` (${W.open})` : ''}`].filter(Boolean).join('\n\n');
    const keys = all.slice(at * PAGE, at * PAGE + PAGE).flatMap((k) => { const n = c.lines[k.id]; return [[priceBtn(k.name, money(k), `c:add:${k.id}`)], ...(n ? [[btn('−', `c:sub:${k.id}`), btn(n, `c:add:${k.id}`), btn('+', `c:add:${k.id}`)]] : [])]; });
    return { text, keyboard: [...keys, ...(pages > 1 ? [[...(at ? [btn(W.earlier, `c:page:${at - 1}`)] : []), ...(at < pages - 1 ? [btn(W.later, `c:page:${at + 1}`)] : [])]] : []), ...(r.lines.length ? [[btn(W.next, 'c:go')]] : []), ...(soldOut(shop).length ? [[btn(W.tellMe, 'c:gone:0')]] : []), stop(W)] };
  };
  const input = (c, lang) => ({ kind: c.mode, idem: c.idem, name: c.name, phone: c.phone, place: c.place, day: c.day, time: c.time, nights: c.nights, people: c.people, goes: c.goes, total: c.total, currency: c.currency, lines: Object.entries(c.lines).map(([k, n]) => ({ kind: Number(k), count: n })), lang });
  // What is asked next, in this order.
  const STEPS = { order: ['pick', 'goes', 'name', 'phone', 'place', 'check'], visit: ['what', 'day', 'time', 'name', 'phone', 'check'], stay: ['what', 'day', 'nights', 'people', 'name', 'phone', 'check'] };
  // What can be picked for a day or a stay: everything the shop has, or only its rooms once it wrote how many there are.
  const servicesNow = (shop, mode) => (mode !== 'stay' ? kindsNow(shop) : app.bookings.picks(shop, 'stay') ? app.bookings.rooms(shop.id) : []);
  const serviceOf = (c) => Number(Object.keys(c.lines)[0] || 0), freeFor = (shop, c) => (app.bookings.picks(shop, c.mode) ? app.bookings.free(shop, c.mode, serviceOf(c)) : null);
  async function next(b, shop, row, c, lang) {
    // Only one part was changed. Everything else stays as it is.
    if (c.edit) return show(b, shop, row, { ...c, edit: false, step: c.step === 'goes' && c.goes !== 'pickup' && !c.place ? 'place' : 'check' }, lang);
    const steps = STEPS[c.mode]; let step = steps[steps.indexOf(c.step) + 1];
    // What the customer already wrote is not asked again when only a price changed.
    while (['name', 'phone', 'place'].includes(step) && c[step]) step = steps[steps.indexOf(step) + 1];
    if (step === 'goes' && !app.getpaid.areas(shop.id).length) step = 'name';
    while (['name', 'phone', 'place'].includes(step) && (c[step] || (step === 'place' && c.goes === 'pickup'))) step = steps[steps.indexOf(step) + 1];
    if (step === 'what' && !servicesNow(shop, c.mode).length) step = 'day';
    return show(b, shop, row, { ...c, step }, lang);
  }
  async function show(b, shop, row, c, lang, before = '') {
    const W = ow(lang, c.mode), today = localParts(app.now(), shop.timezone), chat = row.tg_chat, send = (text, keyboard, more = {}) => say(b, chat, before ? `${before}\n\n${text}` : text, { reply_markup: keyboard ? { inline_keyboard: keyboard } : { remove_keyboard: true }, ...more });
    if (c.step === 'pick') { const l = list(shop, c, lang); keep(row, c); return send(l.text, l.keyboard); }
    if (c.step === 'check') {
      const r = app.orders.priced(shop, input(c).lines); const cur = currencyOf(shop), P = pw(lang), d = c.mode === 'order' ? app.getpaid.delivery(shop, c.goes, r.total) : {};
      // The owner changed where they deliver while this customer was choosing.
      if (d.error) return show(b, shop, row, { ...c, goes: '', step: 'goes', edit: true }, lang, before || P[d.error]);
      if (c.mode === 'order' && !c.place && d.goes !== 'pickup') return show(b, shop, row, { ...c, goes: d.goes ? c.goes : '', step: 'place', edit: true }, lang, before);
      c.total = r.total === null ? null : r.total + (d.fee || 0); c.currency = cur; keep(row, c);
      const text = [W.check, [...r.lines.map((l) => (c.mode === 'order' ? lineOf(l, cur, W, lang) : l.name)), c.day && `${c.mode === 'stay' ? W.arrive : W.day}: ${localDay(c.day, lang)}`, c.time && `${W.time}: ${localTime(c.time, lang)}`, c.nights && `${W.nights}: ${c.nights}`, c.people && `${W.people} ${c.people}`, d.goes === 'pickup' ? P.pickedUp : d.goes && `${P.delivery}, ${d.area}: ${d.fee === null ? W.noPrice : d.fee ? showPrice(d.fee, cur, lang) : P.free}`, c.mode === 'order' && c.total !== null && `${W.total}: ${showPrice(c.total, cur, lang)}${r.open || d.open ? ` (${W.open})` : ''}`].filter(Boolean).join('\n'), [`${W.name}: ${c.name}`, `${W.phone}: ${c.phone}`, c.place && c.goes !== 'pickup' && `${d.goes ? P.street : W.place} ${c.place}`].filter(Boolean).join('\n'), c.mode !== 'order' && app.bookings.picks(shop, c.mode) && app.bookings.get(shop.id)?.auto ? bw(lang).atOnce : W.notice, W.keep].join('\n\n');
      // Each part can be changed on its own. What was picked, and the rest, stays.
      const parts = STEPS[c.mode].filter((k) => k !== 'check' && (k !== 'goes' || d.goes) && (k !== 'place' || d.goes !== 'pickup') && (k !== 'what' || servicesNow(shop, c.mode).length)).map((k) => btn(`✎ ${k === 'pick' ? W.change : k === 'what' ? W.what : k === 'goes' ? P.goes : k === 'place' && d.goes ? P.street : W[k]}`, `c:edit:${k}`));
      return send(text, [[btn(W.send, 'c:send')], ...rows(parts, 2), stop(W)]);
    }
    // Late in the evening no time is left today, so another day is picked first, and then its time.
    const free = ['day', 'time', 'nights'].includes(c.step) ? freeFor(shop, c) : null, ofDay = free?.find((f) => f.day === c.day), B = bw(lang);
    if (free && !free.length) { forget(row); return send(B.none); }
    const times = free && c.mode === 'visit' ? ofDay?.times || [] : Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`).filter((t) => c.day !== today.date || t > today.time);
    if ((c.step === 'time' && !times.length) || (c.step === 'nights' && free && !ofDay)) c = { ...c, edit: false, step: 'day' };
    keep(row, c);
    if (c.step === 'what') return send(c.mode === 'stay' ? B.room : W.what, [...rows(servicesNow(shop, c.mode).slice(0, 40).map((k) => btn(k.name, `c:what:${k.id}`)), 2), ...(c.mode === 'stay' ? [] : [[btn(W.nothing, 'c:what:0')]]), stop(W)]);
    if (c.step === 'goes') { const P = pw(lang), all = app.getpaid.choices(shop, currencyOf(shop), lang); return send(P.goes, [...all.filter((a) => !a.no).map((a) => [priceBtn(a.name, a.shown.slice(a.name.length), `c:goes:${a.id}`)]), ...(shop.pickup ? [[btn(P.pickup, 'c:goes:pickup')]] : []), stop(W)], {}); }
    if (c.step === 'day') {
      const pages = free ? Math.ceil(free.length / 14) : 1, at = Math.min(c.dayPage || 0, pages - 1), shut = app.bookings.shut(shop.id), days = free ? free.slice(at * 14, at * 14 + 14).map((f) => f.day) : Array.from({ length: 60 }, (_, i) => new Date(Date.parse(`${today.date}T00:00:00Z`) + i * DAY).toISOString().slice(0, 10)).filter((d) => !(shut && d >= shut.from && d <= shut.to)).slice(0, 14).filter((d) => c.mode !== 'visit' || d !== today.date || today.time < '21:00');
      const label = (d) => (WEEK[lang] ? `${WEEK[lang][new Date(`${d}T00:00:00Z`).getUTCDay()]} ${ethiopianDate(readDate(d), lang).replace(/,? \d{4}.*$/, '')} (${Number(d.slice(8))}/${Number(d.slice(5, 7))})` : new Intl.DateTimeFormat(`${lang}-u-nu-latn`, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(Date.parse(`${d}T00:00:00Z`)));
      return send(W.askDay, [...rows(days.map((d) => btn(label(d), `c:day:${d}`)), 2), ...(pages > 1 ? [[...(at ? [btn(W.earlier, `c:days:${at - 1}`)] : []), ...(at < pages - 1 ? [btn(W.later, `c:days:${at + 1}`)] : [])]] : []), stop(W)]);
    }
    if (c.step === 'time') return send(W.askTime, [...rows(times.map((t) => btn(localTime(t, lang), `c:time:${t}`)), 2), stop(W)]);
    if (c.step === 'nights' || c.step === 'people') return send(c.step === 'nights' ? W.askNights : W.people, [...rows(Array.from({ length: c.step === 'nights' ? Math.min(14, ofDay?.most || 14) : 10 }, (_, i) => btn(i + 1, `c:${c.step}:${i + 1}`)), 5), stop(W)]);
    if (c.step === 'phone') return send(W.askPhone, null, { reply_markup: { keyboard: [[{ text: W.share, request_contact: true }], [{ text: W.stop }]], resize_keyboard: true, one_time_keyboard: true } });
    return send(c.step === 'name' ? W.askName : app.getpaid.areas(shop.id).length ? pw(lang).street : `${W.place}\n${W.placeHint}`, [stop(W)]);
  }
  // Who wants to hear that something is back. One press here is enough, because it is their own chat.
  const soldOut = (shop) => (app.waits.open(shop) ? app.waits.soldOut(shop) : []);
  const wait = async (b, shop, row, id, lang) => {
    const W = ow(lang), chat = row.tg_chat;
    if (row.is_test) { await say(b, chat, T('This was only a try, so nobody waits now. A customer who presses this gets one message when it is back.')); return; }
    const r = app.limiter.ok(`wait-tg:${shop.id}:${chat}`, 30, 3600000) ? app.waits.byChat(shop, chat, id, lang) : { error: 'slow' };
    await say(b, chat, r.say ? fill(W.tellOn, r.name) : r.error === 'slow' ? STRINGS[lang].slow : W[r.error], r.say ? { reply_markup: { inline_keyboard: [[btn(W.tellStop, `c:unwait:${r.wait}`)]] } } : {});
  };
  const goneList = (shop, lang, at) => { const W = ow(lang), all = soldOut(shop), pages = Math.max(1, Math.ceil(all.length / PAGE)), page = Math.min(Math.max(0, at), pages - 1); return { text: all.length ? W.tellPick : W.tellThere, keyboard: [...all.slice(page * PAGE, page * PAGE + PAGE).map((k) => [btn(k.name, `c:wait:${k.id}`)]), ...(pages > 1 ? [[...(page ? [btn(W.earlier, `c:gone:${page - 1}`)] : []), ...(page < pages - 1 ? [btn(W.later, `c:gone:${page + 1}`)] : [])]] : [])] }; };
  return {
    wait,
    // Somebody typed only a number. When a request of theirs waits for the number of its payment, they are asked whether this is it. Returns true when the message
    // needs no other answer. It goes to no AI, and the shop hears of it only after the press.
    async paid(b, shop, row, text, lang) {
      const open = app.orders.noRef(row), sent = db.get("SELECT * FROM orders WHERE chat_id=? AND ref!='' AND ref=? AND paid_at IS NULL AND status!='cancelled' AND wiped_at IS NULL", row.id, plainDigits(text)), P = pw(lang);
      if (sent) { await say(b, row.tg_chat, fill(P.sent, sent.ref)); return true; }
      const typed = open.length && likeRef(text, db.all("SELECT topic||' '||body t FROM facts WHERE shop_id=? UNION ALL SELECT p.name||' '||k.name FROM products p JOIN kinds k ON k.product_id=p.id WHERE p.shop_id=?", shop.id, shop.id).map((x) => x.t).join('\n')); if (!typed) return false;
      const of = open.map((o) => ({ o, r: readRef(typed, [o.phone, app.getpaid.snapshot(o).telebirr?.number]) })), ok = of.filter((x) => x.r.ref);
      if (!ok.length) { if (of[0].r.error !== 'secret') return false; await say(b, row.tg_chat, P.secret); return true; }
      const one = ok.length === 1;
      await say(b, row.tg_chat, `${one ? fill(P.refAsk, ok[0].o.number, typed) : fill(P.refMany, typed)}\n\n${P.refElse}`, { reply_markup: { inline_keyboard: ok.map(({ o }) => [btn(one ? P.refYes : `${fill(P.refFor, o.number)}${o.due === null ? '' : `: ${showPrice(o.due, o.currency, lang)}`}`, `c:ref:${o.id}:${typed}`)]) } });
      return true;
    },
    // The buttons under the box where people type: what the shop takes, before its own suggestions.
    // With everything sold out there is nothing to order, and the one thing to do is to wait for it.
    buttons: (shop, lang) => { const now = openNow(shop); return [...now.map((m) => [{ text: ow(lang)[m] }]), ...(!now.includes('order') && app.orders.open(shop).includes('order') && soldOut(shop).length ? [[{ text: ow(lang).tellMe }]] : [])]; },
    // Returns true when the message belonged to a request.
    async message(b, shop, row, m, text, lang) {
      const c = cartOf(row), W = ow(lang, c?.mode), mode = wantsOrder(text);
      if (tells.has(text)) { const l = goneList(shop, lang, 0); await say(b, row.tg_chat, l.text, l.keyboard.length ? { reply_markup: { inline_keyboard: l.keyboard } } : {}); return true; }
      if (mode || (text.startsWith('/order') && modesOf(shop).length)) {
        const open = openNow(shop), use = open.includes(mode) ? mode : text.startsWith('/order') ? open[0] : '';
        if (!use) {
          await say(b, row.tg_chat, W.shut); if (mode !== 'order' || !app.orders.open(shop).includes('order') || !soldOut(shop).length) return true;
          // Everything is sold out. What they came for may come back.
          const l = goneList(shop, lang, 0); await say(b, row.tg_chat, l.text, { reply_markup: { inline_keyboard: l.keyboard } }); return true;
        }
        const start = { step: 'start', mode: use, lines: {}, page: 0, idem: randomToken(12) };
        if (use === 'order') await show(b, shop, row, { ...start, step: 'pick' }, lang); else await next(b, shop, row, start, lang);
        return true;
      }
      // A second tap on Stop is no question for the shop.
      if (!c && isStop(text)) { const o = app.orders.lately(row); if (o) await still(b, row.tg_chat, o, lang); else await say(b, row.tg_chat, W.stopped, { reply_markup: { remove_keyboard: true } }); return true; }
      if (!c) return false;
      if (isStop(text)) { forget(row); await say(b, row.tg_chat, W.stopped, { reply_markup: { remove_keyboard: true } }); return true; }
      if (!['name', 'phone', 'place', 'check'].includes(c.step) && !(c.step === 'goes' && text && !/[?？፧؟]/.test(text) && text.length <= 40)) {
        // A time or a number that somebody types could be read on the wrong clock, so it is picked with a button.
        if (text && ['day', 'time', 'nights', 'people'].includes(c.step) && text.length <= 40 && !/[?？፧؟]/.test(text) && !ASKS.test(text) && (/\d/.test(text) || /ሰዓት|ነገ|ዛሬ|ጠዋት|ከሰዓት|ማታ|sa'aatii|boru|har'a|ganama|galgala|morning|evening|tomorrow|today/iu.test(text))) { await show(b, shop, row, c, lang, W.press); return true; }
        return false;
      }
      // Where it goes is picked with a button, because each place has its own price.
      if (c.step === 'goes') { await show(b, shop, row, c, lang, W.press); return true; }
      const contact = c.step === 'phone' && typeof m.contact?.phone_number === 'string' ? m.contact.phone_number : '';
      if (!contact && text.startsWith('/')) return false;
      // A voice message or a place on the map: what is asked for stands there once more.
      if (!contact && !text) { await show(b, shop, row, c, lang); return true; }
      // From here on, what somebody writes can hold their name, number or address. So it never goes to the AI, not even a question.
      if (c.step === 'check' || (!contact && (/[?？፧؟]\s*$/.test(text) || (c.step === 'name' && ASKS.test(text))))) { await show(b, shop, row, c, lang, W.finish); return true; }
      const number = c.step === 'phone' && !contact ? /(?:\+|00)?\d[\d\s().\-/]{5,}\d/.exec(plainDigits(text))?.[0] : '', said = contact || number || text, bad = hasCard(said) ? 'noCards' : c.step === 'phone' ? (cleanPhone(said, shop.timezone) ? '' : 'badPhone') : '';
      if (bad) { await show(b, shop, row, c, lang, W[bad]); return true; }
      c[c.step] = c.step === 'phone' ? cleanPhone(said, shop.timezone) : said.slice(0, c.step === 'name' ? 80 : 200);
      await next(b, shop, row, c, lang);
      return true;
    },
    async pressed(b, shop, row, q, lang) {
      const had = cartOf(row), W = ow(lang, had?.mode), [, what, value = ''] = /^c:(\w+)(?::(.+))?$/.exec(q.data) || [], chat = row.tg_chat, change = (text, keyboard) => call(b, 'editMessageText', { chat_id: chat, message_id: q.message.message_id, text: keepNumbers(text), reply_markup: { inline_keyboard: keyboard || [] } }).catch(() => {});
      // Takes the buttons away and leaves the words, whatever they say by now.
      const quiet = () => call(b, 'editMessageReplyMarkup', { chat_id: chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
      if (what === 'back' || what === 'ask') {
        const id = /^\d{1,15}$/.test(value) ? Number(value) : 0, o = app.orders.takeBack(row, id, lang, what === 'ask');
        if (o) await say(b, chat, o.did === 'ask' ? fill(pw(lang, o.kind).asksCancel, o.number) : `${fill(ow(lang, o.kind).tookBack, o.number)}${o.paid_at || o.ref ? `\n\n${refund(lang)}` : ''}`);
        else { const now = db.get('SELECT * FROM orders WHERE id=? AND chat_id=?', id, row.id); if (now && !now.by_customer) { if (['new', 'confirmed'].includes(now.status)) await still(b, chat, now, lang); else await say(b, chat, `${now.number}: ${now.missed_at ? pw(lang, now.kind).ended : ow(lang, now.kind)[now.status]}`); } }
        return quiet();
      }
      // The number of a payment that was typed here. It is the customer who says that it is one, with this press, and only for a request of their own.
      if (what === 'ref') {
        const [, id, typed] = /^(\d{1,15}):([a-z\d]{8,30})$/i.exec(value) || [], o = id && db.get('SELECT * FROM orders WHERE id=? AND chat_id=?', Number(id), row.id), P = pw(lang, o?.kind); if (!o || o.wiped_at) return quiet();
        if (o.ref && o.ref !== typed && !o.paid_at) return change(`${fill(P.sent, o.ref)}\n\n${P.other}: ${app.getpaid.link(o)}`);
        if (o.paid_at || o.status === 'cancelled') return change(o.status === 'cancelled' ? P.over : fill(P.saidPaid, o.number));
        const r = readRef(typed, [o.phone, app.getpaid.snapshot(o)?.telebirr?.number]); if (r.error) return change(P[r.error]);
        if (r.ref !== o.ref && !app.limiter.ok(`ref:${o.id}`, 10, 3600000)) return change(P.wait);
        return app.orders.setRef(o, r.ref) ? change(fill(P.sent, r.ref)) : quiet();
      }
      if (what === 'wait' || what === 'unwait' || what === 'gone') {
        const id = /^\d{1,15}$/.test(value) ? Number(value) : 0;
        if (what === 'unwait') { app.waits.stop(shop.id, chat, id); return change(W.tellOff); }
        if (!shop.chat_on) return quiet();
        if (what === 'wait') return wait(b, shop, row, id, lang);
        const l = goneList(shop, lang, id); return q.message.text === ow(lang).tellPick ? change(l.text, l.keyboard) : say(b, chat, l.text, l.keyboard.length ? { reply_markup: { inline_keyboard: l.keyboard } } : {});
      }
      const c = had;
      // A second tap, or a button from before. The request may be with the shop already, so nothing is said about it here.
      if (!c) return quiet();
      if (what === 'stop') { forget(row); return change(W.stopped); }
      if (what === 'edit') {
        if (c.step !== 'check' || !STEPS[c.mode].includes(value) || value === 'check') return;
        await quiet();
        return show(b, shop, row, { ...c, edit: true, step: value, ...(['name', 'phone', 'place'].includes(value) ? { [value]: '' } : {}) }, lang);
      }
      if (what === 'send') {
        if (c.step !== 'check') return;
        // The owner tries it like a customer, but no request comes of it.
        if (row.is_test) { forget(row); return change(T('This was only a try, so no request was saved. A customer sends it here, and it comes to you.')); }
        const r = app.orders.place(shop, row, input(c, lang), lang);
        if (r.error === 'changed') { const now = new Set(kindsNow(shop).map((k) => String(k.id))); c.lines = Object.fromEntries(Object.entries(c.lines).filter(([k]) => now.has(k))); c.idem = randomToken(12); await quiet(); return show(b, shop, row, { ...c, step: c.mode === 'order' ? 'pick' : 'day' }, lang, W.changed); }
        // Somebody else was faster. What was picked and written stays, and only what is free now is shown.
        if (['taken', 'badRoom', 'shutDay'].includes(r.error)) { await quiet(); return show(b, shop, row, { ...c, idem: randomToken(12), edit: false, step: r.error === 'badRoom' ? 'what' : 'day', time: '', nights: 0 }, lang, bw(lang)[r.error]); }
        if (r.error === 'badDay' || r.error === 'badTime') return show(b, shop, row, { ...c, step: 'day' }, lang, W[r.error]);
        await quiet();
        // What was picked stays when the customer only has to wait.
        if (r.error === 'slow' || r.error === 'many') return show(b, shop, row, c, lang, W[r.error] || STRINGS[lang].slow);
        // Where they deliver changed just now. What was picked and written stays, and only the place is asked again.
        if (c.mode === 'order' && ['badGoes', 'notThere', 'badPlace'].includes(r.error)) return show(b, shop, row, { ...c, idem: randomToken(12), step: 'check' }, lang, W.changed);
        if (r.error) { forget(row); return say(b, chat, W[r.error] || pw(lang)[r.error] || bw(lang)[r.error]); }
        // The words that it arrived go out first. A stop in between then says it twice, and never not at all.
        if (r.order.status === 'confirmed') { await say(b, chat, `${fill(W.saidConfirmed, r.order.number)}\n\n${pw(lang, r.order.kind).see} ${app.getpaid.link(r.order)}`, { keep: true, ...app.orders.button(`#${r.order.id}`) }); return forget(row); }
        await say(b, chat, fill(W.sent, r.order.number), { keep: true, reply_markup: { inline_keyboard: [[btn(W.takeBack, `c:back:${r.order.id}`)]] } });
        return forget(row);
      }
      if (c.step === 'day' && what === 'days' && /^\d{1,2}$/.test(value)) { await quiet(); return show(b, shop, row, { ...c, dayPage: Number(value) }, lang); }
      if (c.step === 'pick' && ['add', 'sub', 'page'].includes(what) && /^\d{1,15}$/.test(value)) {
        if (what === 'add' && !c.lines[value] && Object.keys(c.lines).length >= MOST_THINGS) { const l = list(shop, c, lang); return change(`${W.tooMany}\n\n${l.text}`, l.keyboard); }
        if (what === 'page') c.page = Number(value); else { const n = (c.lines[value] || 0) + (what === 'add' ? 1 : -1); if (n > 0 && n < 100 && (c.lines[value] || Object.keys(c.lines).length < 30)) c.lines[value] = n; else if (n < 1) delete c.lines[value]; }
        keep(row, c); const l = list(shop, c, lang); return change(l.text, l.keyboard);
      }
      const took = (c.step === 'pick' && what === 'go') || (c.step === what && ((what === 'what' && /^\d{1,15}$/.test(value)) || (what === 'goes' && /^(?:\d{1,15}|pickup)$/.test(value)) || (what === 'day' && /^\d{4}-\d\d-\d\d$/.test(value)) || (what === 'time' && /^\d\d:\d\d$/.test(value)) || (['nights', 'people'].includes(what) && /^\d{1,2}$/.test(value))));
      if (!took) return;
      if (what === 'go' && !app.orders.priced(shop, input(c).lines).lines.length) return;
      const gone = what === 'goes' && app.getpaid.delivery(shop, value, 0).error; if (gone) { await quiet(); return show(b, shop, row, c, lang, pw(lang)[gone]); }
      if (what === 'what') c.lines = value === '0' ? {} : { [value]: 1 }; else if (what !== 'go') c[what] = ['nights', 'people'].includes(what) ? Number(value) : value;
      // The buttons go, and what was picked stays to be read.
      await change(what === 'go' ? q.message.text || W.pick : `${q.message.text || ''}\n${what === 'day' ? localDay(value, lang) : what === 'time' ? localTime(value, lang) : what === 'goes' ? (value === 'pickup' ? pw(lang).pickup : app.getpaid.choices(shop, currencyOf(shop), lang).find((a) => String(a.id) === value)?.shown || '') : what === 'what' ? (value === '0' ? W.nothing : kindsNow(shop).find((k) => String(k.id) === value)?.name || '') : value}`.trim());
      return next(b, shop, row, c, lang);
    },
  };
}
