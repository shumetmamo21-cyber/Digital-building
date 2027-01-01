// Requests from customers: products to buy, or a day they want to come. It stays a request until the shop confirms it.
// Plain code checks everything and works out the total from the prices of that moment. The AI has no part in it.
import { randomToken, sha256 } from './crypto.js';
import { isDemo, isPaused } from './answer.js';
import { guessLang } from './lang.js';
import { ethiopian } from './clock.js';
import { AM_SHOW, OM_SHOW, ethiopianDate, readDate } from './calendar.js';
import { plainDigits } from './digits.js';
import { asked, fill, ow } from './order-words.js';
import { pw, refund } from './pay-words.js';
import { anyWay, onAccount } from './getpaid.js';
import { bw } from './book-words.js';
import { AHEAD, MOST_NIGHTS } from './bookings.js';
import { isDate } from './shop-page.js';
import { validEmail } from './auth.js';
import { entitlement } from './plans.js';
import { WAY, amount, currencyOf, nameOf, showPrice, unitOf, withUnit } from './products.js';
import { shelf } from './shelf.js';
import { localParts, showDay } from './time.js';
import { N, T, later, pageLang, withLang } from './i18n.js';

const HOUR = 3600000, DAY = 24 * HOUR;
export const MODES = ['order', 'visit', 'stay'];
// A finished request loses its personal details after 30 days, and every other one after 90.
export const KEEP = { finished: 30 * DAY, any: 90 * DAY };
// What one person may leave waiting, or ask for in a day, and what one shop gets in an hour.
const WAITING = 5, IN_A_DAY = 10, SHOP_HOUR = 60;
export const MOST_THINGS = 30;
// What the shop can make of a request. Everything else is refused, whoever asks and from wherever.
const NEXT = { new: ['confirmed', 'cancelled'], confirmed: ['done', 'cancelled'], done: ['confirmed', 'cancelled'], cancelled: ['confirmed'] };
export const STATUS = later({ new: 'New', confirmed: 'Confirmed', done: 'Done', cancelled: 'Cancelled' });
// How a request stands, in the owner's words.
export const stateOf = (o) => (o.missed_at ? T('Did not come') : T(STATUS[o.status]));
// Bookings and orders that came by phone. The owner wrote them down, so nobody sent them here.
const WRITTEN = /^(?:by-hand|written)-/;
export const isWritten = (o) => WRITTEN.test(o.idem);
export const MOST_SAID = 200;
// What waits for the owner's answer.
export const WAITS = "(status='new' OR (status='confirmed' AND wish_at IS NOT NULL))";
export const ALONE = later('The customer\'s chat is no longer here, so please tell them yourself.');
export const modesOf = (shop) => shop.asks.split(',').filter((m) => MODES.includes(m));

// Numbers of bank cards have a check digit and begin with certain numbers. Nothing that could be one is ever kept.
const luhn = (s) => [...s].reverse().reduce((n, d, i) => n + (i % 2 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][d] : Number(d)), 0) % 10 === 0;
const CARD = /^(?:4(?:\d{12}|\d{15}|\d{18})|(?:5[1-5]|2[2-7])\d{14}|3[47]\d{13}|3[0689]\d{12}|35\d{14}|6[0-9]\d{14,17}|5[06-9]\d{14,17})$/;
export const isCard = (s) => CARD.test(s) && luhn(s);
// A card can stand between other numbers, such as its end date or a phone number, and people write it in many ways.
export function hasCard(s) {
  for (const [run] of plainDigits(String(s)).matchAll(/\d+(?:[\s.,:;*_/|()\-–]{1,4}\d+)*/g)) {
    const groups = run.match(/\d+/g);
    if (groups.some((g) => { for (let i = 0; i + 13 <= g.length && i < 300; i++) for (let n = 13; n <= 19 && i + n <= g.length; n++) if (isCard(g.slice(i, i + n))) return true; return false; })) return true;
    for (let i = 0; i < groups.length && i < 300; i++) for (let j = i, all = ''; j < groups.length && all.length < 19; j++) { all += groups[j]; if (all.length >= 13 && isCard(all)) return true; }
  }
  return false;
}
const line = (v, max) => (typeof v === 'string' ? v : '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max);
// "0911 23 45 67" or "+251 911 234567". Returns '' for anything else.
// An Ethiopian number has ten digits (09… or 07…), or twelve with +251, so a missing one is seen at once.
export function cleanPhone(v, zone = '') {
  const s = plainDigits(line(v, 40)), digits = s.replace(/\D/g, '');
  const here = zone === 'Africa/Addis_Ababa', whole = digits.replace(/^00/, '');
  if (whole.startsWith('251') && (here || s[0] === '+' || whole !== digits) && !/^2510?[1-9]\d{8}$/.test(whole)) return '';
  if (here && /^0[79]/.test(digits) && digits.length !== 10) return '';
  return /^\+?[\d\s().\-/]+$/.test(s) && digits.length >= 7 && digits.length <= 15 ? s.replace(/\s+/g, ' ') : '';
}
// "+49 151…" and "00251…" are phone numbers from abroad, however long they are.
const cardInPhone = (v) => { const s = plainDigits(line(v, 40)); return !(/^(?:\+|00)/.test(s) && s.replace(/\D/g, '').length <= 17) && hasCard(s); };
const whole = (v, least, most) => (Number.isInteger(v) && v >= least && v <= most ? v : null);
// Thirty long names still fit into one Telegram message.
// An emoji is two characters, and half of one can't stand in the link of an SMS.
export const short = (s) => (s.length > 60 ? `${s.slice(0, 59).replace(/[\ud800-\udbff]$/, '')}…` : s);
export const localTime = (t, lang) => { const [h, m] = t.split(':').map(Number), s = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; return ours(lang) ? `${s} (${ethiopian(h * 60 + m, lang)})` : ['en', 'ar'].includes(lang) ? s : t; };
const ours = (lang) => lang === 'am' || lang === 'om';
// The words of the emails and of the Telegram bot are not needed in the chat box.
const wordsFor = (lang) => Object.fromEntries(Object.entries(ow(lang)).filter(([k]) => !/^tell(?:On|Stop|Off|Pick|Back|Now|Many|Ask|Wrote|Press|NotYou|Yes|Sure|Done|Over|Last|Never|NeverAsk|NeverDid|Again|AgainDid)$/.test(k)));
// In Afaan Oromo two calendars share the name of a month, so the usual date stands in numbers there.
export const localDay = (d, lang) => { const ms = Date.parse(`${d}T00:00:00Z`); return lang === 'om' ? `${ethiopianDate(readDate(d), lang)} (${d.split('-').reverse().map(Number).join('/')})` : ours(lang) ? `${ethiopianDate(readDate(d), lang)} (${withLang(lang, () => showDay(ms, 'UTC'))})` : new Intl.DateTimeFormat(`${lang}-u-nu-latn`, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(ms); };

export function orders(app) {
  const { db, config } = app;
  const linesOf = (id) => db.all('SELECT * FROM order_lines WHERE order_id=? ORDER BY rowid', id);
  const self = {
    get: (shopId, id) => db.get('SELECT * FROM orders WHERE id=? AND shop_id=?', id, shopId),
    // What this shop takes right now. Nothing when its chat is closed, its plan has ended, or it is the made-up shop.
    open(shop) {
      if (!shop.chat_on || isDemo(db, shop) || isPaused(db, shop)) return [];
      const account = db.get('SELECT * FROM accounts WHERE id=?', shop.account_id);
      if (!account.verified_at || !entitlement(account, app.now()).active) return [];
      const modes = modesOf(shop);
      // With rooms written down, a stay needs one that can be had at all.
      return modes.filter((m) => (m === 'order' ? db.get('SELECT 1 FROM products WHERE shop_id=?', shop.id) : m !== 'stay' || !app.bookings.picks(shop, 'stay') || app.bookings.rooms(shop.id).length > 0));
    },
    // What the part for ordering in the chat box needs. It is asked for only when somebody opens it.
    menu(shop, lang) {
      const cur = currencyOf(shop), today = localParts(app.now(), shop.timezone).date, modes = self.open(shop);
      return {
        modes, most: MOST_THINGS, ...(ours(lang) && modes.length ? { months: lang === 'am' ? AM_SHOW : OM_SHOW, times: Array.from({ length: 48 }, (_, n) => { const i = (n + 12) % 48, t = `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`; return [t, localTime(t, lang)]; }) } : {}), text: wordsFor(lang), tell: app.waits.can(shop), asked: asked(lang), currency: cur, money: showPrice(123400, cur, lang).split(amount(123400, lang)), way: WAY[lang] || 'en-US', ...(modes.includes('order') ? { areas: app.getpaid.choices(shop, cur, lang), pickup: !!shop.pickup } : {}), ...(modes.length ? { says: (({ goes, pickup, pickedUp, delivery, free, street, notThere, later, ask, lost }) => ({ goes, pickup, pickedUp, delivery, free, street, notThere, later, ask, lost }))(pw(lang, modes.includes('order') ? 'order' : 'visit')) } : {}), book: { visit: modes.includes('visit') && app.bookings.picks(shop, 'visit'), stay: modes.includes('stay') && app.bookings.picks(shop, 'stay') ? app.bookings.rooms(shop.id).map((s) => s.id) : null }, ...(modes.some((m) => m !== 'order') ? { ask: (({ room, looking, none, email, atOnce }) => ({ room, looking, none, email, atOnce: app.bookings.get(shop.id)?.auto ? atOnce : '' }))(bw(lang)) } : {}), today, last: new Date(Date.parse(`${today}T00:00:00Z`) + 365 * DAY).toISOString().slice(0, 10),
        products: (modes.length ? shelf(db, shop.id) : []).map((p) => ({ id: p.id, name: p.name, lang: guessLang(p.name) || undefined, about: p.about, unit: p.unit, photo: p.photo, per: unitOf(p.unit), kinds: p.kinds.map((k) => ({ id: k.id, name: k.name, price: k.price, shown: k.price === null ? '' : withUnit(showPrice(k.price, cur, lang), p.unit), stock: !!k.stock })) })),
      };
    },
    // The picked things with today's names and prices. gone is true when one of them is sold out or no longer there.
    priced(shop, picked) {
      const count = new Map(), all = Array.isArray(picked) ? picked : []; let gone = false, bad = all.length > 200;
      // Nothing is left out or made smaller without a word.
      for (const x of all.slice(0, 200)) { const id = whole(x?.kind, 1, 1e15), n = whole(x?.count, 1, 99), sum = n && (count.get(id) || 0) + n; if (id && n && sum <= 99) count.set(id, sum); else bad = true; }
      if (count.size > MOST_THINGS) return { lines: [], gone, bad, many: true, total: null, open: 0 };
      const lines = [...count].flatMap(([id, n]) => {
        const k = db.get('SELECT k.*, p.name product, p.unit FROM kinds k JOIN products p ON p.id=k.product_id WHERE k.id=? AND p.shop_id=?', id, shop.id);
        if (!k || !k.stock) { gone = true; return []; }
        return [{ kind_id: k.id, name: nameOf({ name: k.product }, k), unit: k.unit, price: k.price, count: n }];
      });
      const known = lines.filter((l) => l.price !== null);
      return { lines, gone, bad, total: known.length ? known.reduce((n, l) => n + l.price * l.count, 0) : null, open: lines.length - known.length };
    },
    // Saves a request. Returns { order }, or { error } with the name of the words that say what is wrong.
    place(shop, chat, v, lang) {
      const now = app.now(), kind = line(v.kind, 20), W = ow(lang, kind), idem = line(v.idem, 60);
      if (!self.open(shop).includes(kind)) return { error: 'shut' };
      if (!/^[\w-]{8,60}$/.test(idem) || WRITTEN.test(idem)) return { error: 'badNumber' };
      const name = line(v.name, 80), phone = cleanPhone(v.phone, shop.timezone), place = line(v.place, 200), note = line(v.note, 300);
      if ([v.name, v.place, v.note].some((x) => hasCard(typeof x === 'string' ? x : '')) || cardInPhone(v.phone)) return { error: 'noCards' };
      // A second press, or a request that the phone sent twice, brings back the first one. When the customer corrected
      // something in between, because the first answer never came, the shop gets it corrected.
      const same = db.get('SELECT * FROM orders WHERE shop_id=? AND idem=?', shop.id, idem);
      if (same) {
        if (same.chat_id !== chat.id) return { error: 'badNumber' };
        if (!(same.status === 'new' || (same.auto && same.status === 'confirmed')) || same.wiped_at || (same.name === name && same.phone === phone && same.place === place && same.note === note)) return { order: same, again: true };
        if (!name) return { error: 'badName' };
        if (!phone) return { error: 'badPhone' };
        if (kind === 'order' && !place && same.goes !== 'pickup') return { error: 'badPlace' };
        db.run('UPDATE orders SET name=?, phone=?, place=?, note=?, mailed_at=NULL WHERE id=?', name, phone, place, note, same.id);
        if (kind !== 'order' && (!v.email || validEmail(line(v.email, 200)))) db.run('UPDATE orders SET email=? WHERE id=?', line(v.email, 200), same.id);
        app.bots?.orderNote(same.id);
        return { order: self.get(shop.id, same.id), again: true };
      }
      const picked = self.priced(shop, kind === 'order' ? v.lines : Array.isArray(v.lines) ? v.lines.slice(0, 1) : []);
      if (picked.many) return { error: 'tooMany' };
      if (picked.bad) return { error: 'badNumber' };
      if (kind === 'order' && !picked.lines.length && !picked.gone) return { error: 'badPick' };
      // Where it goes decides what the delivery costs, and that is a part of the total before the customer sends it.
      const way = kind === 'order' ? app.getpaid.delivery(shop, v.goes, picked.total) : { goes: '', area: '', fee: null, open: 0 };
      if (way.error) return { error: way.error };
      const total = picked.total === null ? null : picked.total + (way.fee || 0);
      if (picked.gone || (kind === 'order' && ((v.total ?? null) !== total || v.currency !== currencyOf(shop)))) return { error: 'changed', total };
      const today = localParts(now, shop.timezone).date, day = typeof v.day === 'string' && isDate(v.day) ? v.day : null, time = typeof v.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v.time) ? v.time : null;
      let nights = null, people = null;
      if (kind !== 'order') {
        if (!day || day < today || Date.parse(day) - Date.parse(today) > (app.bookings.picks(shop, kind) ? AHEAD[kind] : 366) * DAY) return { error: 'badDay' };
        if (kind === 'visit' && (!time || (day === today && time <= localParts(now, shop.timezone).time))) return { error: 'badTime' };
        if (kind === 'stay' && !(nights = whole(v.nights, 1, 60))) return { error: 'badNumber' };
        // The name and the phone number go after 90 days, so nobody still stays then.
        if (kind === 'stay' && app.bookings.picks(shop, kind) && Date.parse(day) - Date.parse(today) + nights * DAY > (AHEAD.stay + 11) * DAY) return { error: 'badDay' };
        if (v.people !== undefined && v.people !== null && !(people = whole(v.people, 1, 99))) return { error: 'badNumber', field: 'people' };
      }
      // Only what is free. Nothing below waits for anything, so nobody can come in between this look and the saving.
      const service = picked.lines[0]?.kind_id || 0, email = kind === 'order' ? '' : line(v.email, 200), book = kind === 'visit' && app.bookings.picks(shop, 'visit') ? app.bookings.get(shop.id) : null, minutes = book ? app.bookings.minutesOf(book, service) : null;
      if (kind !== 'order') { const full = app.bookings.problem(shop, kind, { day, time, nights, minutes }, service); if (full) return { error: full }; }
      if (!name) return { error: 'badName' };
      if (!phone) return { error: 'badPhone' };
      if (kind === 'order' && !place && way.goes !== 'pickup') return { error: 'badPlace' };
      if (email && !validEmail(email)) return { error: 'badEmail' };
      // The shop can let free times be confirmed by themselves. Only for what customers could pick from.
      const auto = kind !== 'order' && app.bookings.picks(shop, kind) && !!app.bookings.get(shop.id)?.auto;
      // The same person is known by the chat or by the phone number.
      const SAME = "(chat_id=? OR substr(replace(replace(replace(phone,' ',''),'-',''),'+',''),-9)=?)", tail = phone.replace(/\D/g, '').slice(-9), mine = db.all(`SELECT status FROM orders WHERE shop_id=? AND ${SAME} AND (status='new' OR created_at>?) LIMIT 50`, shop.id, chat.id, tail, now - DAY);
      if (mine.filter((o) => o.status === 'new').length >= WAITING || mine.length >= IN_A_DAY) return { error: 'many' };
      // One guest can't keep all the rooms for months with requests that nobody answered yet.
      if (kind === 'stay' && nights + db.get(`SELECT coalesce(sum(nights),0) n FROM orders WHERE shop_id=? AND ${SAME} AND (status='new' OR (auto=1 AND status='confirmed')) AND kind='stay' AND day>=?`, shop.id, chat.id, tail, today).n > MOST_NIGHTS) return { error: 'many' };
      if (db.get('SELECT count(*) n FROM orders WHERE shop_id=? AND created_at>?', shop.id, now - HOUR).n >= SHOP_HOUR) return { error: 'slow' };
      const order = db.tx(() => {
        const number = (db.get('SELECT max(number) n FROM orders WHERE shop_id=?', shop.id).n || 100) + 1, asked = db.get("SELECT count(*) n FROM messages WHERE chat_id=? AND role='visitor' AND created_at>?", chat.id, now - DAY).n;
        const id = Number(db.run('INSERT INTO orders(shop_id,chat_id,number,idem,kind,name,phone,place,note,day,time,nights,people,total,open_price,goes,area,fee,currency,lang,asked,created_at,changed_at,minutes,email,auto,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', shop.id, chat.id, number, idem, kind, name, phone, way.goes === 'pickup' ? '' : place, note, kind === 'order' ? null : day, kind === 'visit' ? time : null, nights, people, kind === 'order' ? total : null, kind === 'order' ? picked.open + way.open : 0, way.goes, way.area, way.fee, currencyOf(shop), lang, asked, now, now, minutes, email, auto ? 1 : 0, auto ? 'confirmed' : 'new').lastInsertRowid);
        for (const l of picked.lines) db.run('INSERT INTO order_lines(order_id,kind_id,name,unit,price,count) VALUES(?,?,?,?,?,?)', id, l.kind_id, l.name, l.unit, l.price, l.count);
        const o = self.get(shop.id, id);
        if (auto) { const pay = self.askPay(shop, o, null); self.tell(o, `${self.sums(o, lang)}\n\n${fill(W.saidConfirmed, number)}${pay ? `\n\n${pay}` : ''}`); return self.get(shop.id, id); }
        self.tell(o, `${self.sums(o, lang)}\n\n${fill(W.sent, number)}`);
        return o;
      });
      app.push?.soon(shop.id);
      app.bots?.orderNote(order.id);
      return { order };
    },
    // What was asked for, in a few lines, without the customer's own details.
    // The shop itself reads what it still has to say, and not that the shop will say it.
    sums(o, lang, own = false) {
      const named = o.due !== null, words = named ? { ...ow(lang, o.kind), noPrice: pw(lang).inAll } : ow(lang, o.kind), W = own && !named ? { ...words, noPrice: T('you say the price'), open: T('and what you still have to say') } : words, money = (x) => showPrice(x, o.currency, lang), lines = linesOf(o.id), long = lines.length > 12;
      return [
        ...lines.map((l) => (o.kind === 'order' ? `${l.count} × ${long ? short(l.name) : l.name}${unitOf(l.unit) && ` (${l.unit})`}${l.price === null ? ` (${W.noPrice})` : `: ${money(l.price * l.count)}`}` : l.name)),
        o.day && `${o.kind === 'stay' ? W.arrive : W.day}: ${localDay(o.day, lang)}`, o.time && `${W.time}: ${localTime(o.time, lang)}`, o.nights && `${W.nights}: ${o.nights}`, o.people && `${W.people} ${o.people}`,
        o.goes === 'pickup' ? pw(lang).pickedUp : o.goes === 'area' && `${pw(lang).delivery}, ${o.area}: ${o.fee === null ? W.noPrice : o.fee ? money(o.fee) : pw(lang).free}`,
        o.total !== null && !(named && o.open_price) && `${W.total}: ${money(o.total)}${o.open_price ? ` (${W.open})` : ''}`,
        // What the shop asked for in the end is what counts.
        !own && named && (o.status !== 'cancelled' || o.paid_at) && (o.open_price > 0 || o.due !== o.total) && `${o.back_at ? pw(lang).given : o.paid_at ? pw(lang).paid : pw(lang).toPay}: ${money(o.due)}`,
      ].filter(Boolean).join('\n');
    },
    // The newest request of a customer that is not over yet.
    toPay: (chat) => db.get("SELECT * FROM orders WHERE chat_id=? AND status IN ('confirmed','done') AND pay!='' AND paid_at IS NULL AND wiped_at IS NULL ORDER BY id DESC LIMIT 1", chat.id),
    // Those that wait for the number of a payment, the newest first.
    noRef: (chat) => db.all("SELECT * FROM orders WHERE chat_id=? AND status IN ('confirmed','done') AND pay!='' AND paid_at IS NULL AND wiped_at IS NULL AND ref='' ORDER BY id DESC LIMIT 5", chat.id).filter((o) => onAccount(app.getpaid.snapshot(o))),
    lately: (chat) => db.get("SELECT * FROM orders WHERE chat_id=? AND status IN ('new','confirmed') AND wiped_at IS NULL ORDER BY id DESC LIMIT 1", chat.id),
    // A line in the customer's own chat about their request. The AI never reads these.
    tell(o, text) {
      if (!o.chat_id) return;
      db.run("INSERT INTO messages(chat_id,role,body,status,created_at) VALUES(?,'order',?,'order',?)", o.chat_id, text, app.now());
      db.run('UPDATE chats SET last_at=? WHERE id=?', app.now(), o.chat_id);
    },
    // The shop moves a request on. The customer is told once for each change. Returns 'told' for Telegram, 'seen' for the chat box,
    // where the customer reads it the next time, 'alone' when the customer's chat
    // is no longer here, or '' when nothing changed.
    // 'full' when a cancelled booking is opened again and its time or room is taken by now.
    // `own` is a line of the shop's own words for the customer.
    setStatus(shop, o, status, amountToPay = null, own = '') {
      if (!NEXT[o.status]?.includes(status) || (status === 'confirmed' && (o.by_customer || o.wiped_at))) return '';
      if (status === 'confirmed' && o.status !== 'new' && o.kind !== 'order' && app.bookings.clash(shop, o.kind, o, linesOf(o.id)[0]?.kind_id || 0, o.id)) return 'full';
      const W = ow(o.lang, o.kind), P = pw(o.lang, o.kind), said = line(own, MOST_SAID), changed = db.tx(() => {
        // Only the state that was on the page can be changed, so two devices don't undo each other's work.
        if (!db.run('UPDATE orders SET status=?, changed_at=?, by_customer=0 WHERE id=? AND shop_id=? AND status=?', status, app.now(), o.id, shop.id, o.status).changes) return '';
        if (status === 'cancelled') self.quiet(o);
        if (status !== 'done') db.run('UPDATE orders SET said=? WHERE id=?', said, o.id);
        // Whoever got the money back pays anew when the shop takes the request after all.
        if (status === 'confirmed') db.run("UPDATE orders SET wish_at=NULL, missed_at=NULL, paid_at=CASE WHEN back_at IS NULL THEN paid_at END, ref=CASE WHEN back_at IS NULL THEN ref ELSE '' END, back_at=NULL WHERE id=?", o.id);
        // Nobody heard that they did not come, so nobody hears that it was a mistake.
        if (o.missed_at) return 'quiet';
        // Somebody who asked for it, or had it confirmed long ago, doesn't read that the shop can't take the request.
        let text = fill(status === 'cancelled' ? (o.wish_at ? P.saidAsAsked : o.status === 'done' || self.over(shop, o) ? P.saidOff : W.saidCancelled) : W[{ new: 'saidNew', confirmed: 'saidConfirmed', done: 'saidDone' }[status]], o.number);
        if (said) text += `\n\n${P.shopSays} ${said}`;
        // With the answer comes how to pay, when the shop wrote that down and the amount is certain.
        if (status === 'confirmed') { const pay = self.askPay(shop, self.get(shop.id, o.id), amountToPay ?? self.certain(o)); if (pay) text += `\n\n${pay}`; }
        if (status === 'cancelled' && (o.paid_at || o.ref) && !o.back_at) text += `\n\n${refund(o.lang)}`;
        // The link of the summary goes into an SMS too, so it is made now.
        app.getpaid.link(o);
        return self.say(shop, o, text);
      });
      return changed;
    },
    // Whether the time of a booking has come. A stay begins with its day. And whether it is over: nobody comes any more.
    begun(shop, o) { if (!o.day) return false; const here = localParts(app.now(), shop.timezone); return o.day < here.date || (o.day === here.date && (o.kind === 'stay' || o.time <= here.time)); },
    over: (shop, o) => self.begun(shop, o) && (o.kind !== 'stay' || o.day < localParts(app.now(), shop.timezone).date),
    // Nobody came to a booking, or picked up an order for more than a day. The customer gets no message, and the place is free again.
    canMiss: (shop, o) => o.status === 'confirmed' && (o.kind === 'order' ? o.goes !== 'area' && o.changed_at < app.now() - DAY : self.over(shop, o)),
    miss(shop, o) {
      if (!self.canMiss(shop, o) || !db.run("UPDATE orders SET status='cancelled', missed_at=?, changed_at=? WHERE id=? AND shop_id=? AND status='confirmed'", app.now(), app.now(), o.id, shop.id).changes) return '';
      self.quiet(o); return 'quiet';
    },
    // The shop says that it gave the money back. When it was paid stays, for the books. The app can't check it.
    owesBack: (o) => o.status === 'cancelled' && !o.back_at && !!(o.paid_at || o.ref),
    giveBack(shop, o) {
      if (!self.owesBack(o)) return '';
      return db.tx(() => (db.run("UPDATE orders SET back_at=? WHERE id=? AND shop_id=? AND status='cancelled' AND back_at IS NULL AND (paid_at IS NOT NULL OR ref!='')", app.now(), o.id, shop.id).changes ? self.say(shop, o, fill(pw(o.lang, o.kind).saidBack, o.number)) : ''));
    },
    // The customer asked to cancel, and the shop keeps the request.
    keep(shop, o) {
      return db.tx(() => (db.run("UPDATE orders SET wish_at=NULL WHERE id=? AND shop_id=? AND status='confirmed' AND wish_at IS NOT NULL", o.id, shop.id).changes ? self.say(shop, o, fill(pw(o.lang, o.kind).saidKept, o.number)) : ''));
    },
    // Takes back what was pressed a moment ago in Telegram. `was` is the request before the press. It works only while nothing else has happened to it, and
    // the customer, who had heard of the press, hears of this too. Returns what setStatus returns, 'full', or ''.
    takeBackPress(shop, o, did, was) {
      const P = pw(o.lang, o.kind), now = app.now();
      if (did === 'p') return self.setPaid(shop, o, false);
      if (did === 'b') return db.tx(() => (db.run('UPDATE orders SET back_at=NULL WHERE id=? AND shop_id=? AND back_at IS NOT NULL', o.id, shop.id).changes ? self.say(shop, o, fill(P.saidNotBack, o.number)) : ''));
      if (did === 'k') return db.tx(() => (db.run("UPDATE orders SET wish_at=? WHERE id=? AND shop_id=? AND status='confirmed' AND wish_at IS NULL", was.wish_at || now, o.id, shop.id).changes ? self.say(shop, o, fill(P.asksCancel, o.number)) : ''));
      if (did === 'd' || was.status === 'confirmed') return db.tx(() => { const told = self.setStatus(shop, o, 'confirmed', o.due); if (told && told !== 'full' && was.wish_at) db.run('UPDATE orders SET wish_at=? WHERE id=?', was.wish_at, o.id); return told; });
      // It waits for the shop's answer again. The place of a booking can be gone by now.
      if (o.wiped_at || o.by_customer || (o.status === 'cancelled' && o.kind !== 'order' && app.bookings.clash(shop, o.kind, o, linesOf(o.id)[0]?.kind_id || 0, o.id))) return o.wiped_at || o.by_customer ? '' : 'full';
      return db.tx(() => (db.run("UPDATE orders SET status='new', due=NULL, pay='', said='', changed_at=? WHERE id=? AND shop_id=? AND status=? AND paid_at IS NULL AND ref=''", now, o.id, shop.id, o.status).changes ? self.say(shop, o, fill(ow(o.lang, o.kind).saidNew, o.number)) : ''));
    },
    // What stands in an SMS or in a message that the owner sends with their own phone: how it stands now, the sum and the link. No name, no note, no account.
    brief(shop, o) {
      const P = pw(o.lang, o.kind), W = ow(o.lang, o.kind), money = (x) => showPrice(x, o.currency, o.lang), live = o.status !== 'cancelled';
      const state = o.back_at ? P.saidBack : !live ? (o.wish_at ? P.saidAsAsked : P.saidOff) : o.paid_at ? P.saidPaid : o.status === 'done' ? W.saidDone : W.saidConfirmed;
      return [`${short(shop.name)}: ${fill(state, o.number)}`, live && o.day && [localDay(o.day, o.lang), o.time && localTime(o.time, o.lang)].filter(Boolean).join(', '),
        live && !o.paid_at && (o.due !== null ? `${P.toPay}: ${money(o.due)}` : o.total !== null && `${W.total}: ${money(o.total)}${o.open_price ? ` (${W.open})` : ''}`), `${live && o.pay && !o.paid_at ? P.open : P.see} ${app.getpaid.link(o)}`].filter(Boolean).join('\n');
    },
    // What a booking can be moved to: only what is free, and its own place counts as free. Null when the shop takes any time.
    freeFor: (shop, o) => (app.bookings.picks(shop, o.kind) ? app.bookings.free(shop, o.kind, linesOf(o.id)[0]?.kind_id || 0, o.id, o.minutes || 0) : null),
    // Another day or time, from the shop. It is confirmed with it, and the customer can still say no with one press. Returns { told } or { error }.
    // Everything runs in one go, so nobody else can get the same place in between.
    move(shop, o, v, own = '') {
      if (o.kind === 'order' || !['new', 'confirmed'].includes(o.status) || o.wiped_at) return { error: 'moved' };
      const today = localParts(app.now(), shop.timezone), day = isDate(v.day) ? v.day : '', time = o.kind === 'visit' ? (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v.time || '') ? v.time : '') : null, nights = o.kind === 'stay' ? whole(v.nights, 1, 60) : null, kindId = linesOf(o.id)[0]?.kind_id || 0, want = { day, time, nights, minutes: o.minutes };
      if (!day || day < today.date) return { error: 'day' }; if (Date.parse(day) - Date.parse(today.date) > AHEAD.owner * DAY) return { error: 'far' };
      if (o.kind === 'visit' ? !time || (day === today.date && time <= today.time) : !nights) return { error: o.kind === 'visit' ? 'time' : 'nights' };
      if (day === o.day && time === o.time && nights === o.nights) return { error: 'same' };
      const why = app.bookings.problem(shop, o.kind, want, kindId, o.id); if (why === 'shutDay') return { error: 'shut' };
      if (why || app.bookings.clash(shop, o.kind, want, kindId, o.id)) return { error: 'full' };
      const said = line(own, MOST_SAID), P = pw(o.lang, o.kind);
      return db.tx(() => {
        if (!db.run("UPDATE orders SET day=?, time=?, nights=?, status='confirmed', moved_at=?, changed_at=?, wish_at=NULL, said=? WHERE id=? AND shop_id=? AND status=? AND day=? AND coalesce(time,'')=?", day, time, nights, app.now(), app.now(), said, o.id, shop.id, o.status, o.day, o.time || '').changes) return { error: 'moved' };
        // A reminder that waits speaks of the old day. The new day gets its own.
        self.quiet(o); db.run('UPDATE orders SET reminded_at=NULL WHERE id=?', o.id);
        const now = self.get(shop.id, o.id), W = ow(o.lang, o.kind), pay = o.status === 'new' ? self.askPay(shop, now, self.certain(now)) : '';
        return { told: self.say(shop, now, [`${fill(P.saidMoved, o.number)}\n${[`${o.kind === 'stay' ? W.arrive : W.day}: ${localDay(day, o.lang)}`, time && `${W.time}: ${localTime(time, o.lang)}`, nights && `${W.nights}: ${nights}`].filter(Boolean).join('\n')}`, said && `${P.shopSays} ${said}`, P.movedHelp, pay || `${P.see} ${app.getpaid.link(now)}`].filter(Boolean).join('\n\n')) };
      });
    },
    // What the owner writes down has the code of the form it came from. So when the app stopped after saving it and before answering, a second press brings
    // back the first one. Ten minutes later the same form is a new wish.
    writtenBy(shop, start, form) {
      const idem = form && `${start}-${sha256(form).replace(/[^\w-]/g, '').slice(0, 32)}`, was = idem && db.get('SELECT * FROM orders WHERE shop_id=? AND idem=?', shop.id, idem);
      return { was: was && Math.abs(app.now() - was.created_at) < 600000 ? was : null, idem: !idem || was ? `${start}-${randomToken(12)}` : idem };
    },
    // An order for products that came by phone or in the shop. Prices, delivery and the sum are worked out as for everybody. Nobody gets a message.
    writeOrder(shop, v) {
      const from = self.writtenBy(shop, 'written', v.form); if (from.was) return { order: from.was };
      const now = app.now(), name = line(v.name, 80), phone = v.phone ? cleanPhone(v.phone, shop.timezone) : '', place = line(v.place, 200), note = line(v.note, 300), picked = self.priced(shop, v.lines);
      if ([v.name, v.place, v.note].some((x) => hasCard(String(x || ''))) || cardInPhone(v.phone)) return { error: 'card' };
      if (picked.many) return { error: 'many' }; if (picked.bad) return { error: 'count' }; if (picked.gone) return { error: 'gone' }; if (!picked.lines.length) return { error: 'pick' };
      if (!name) return { error: 'name' }; if (v.phone && !phone) return { error: 'phone' };
      const way = app.getpaid.delivery(shop, v.goes, picked.total); if (way.error) return { error: 'goes' };
      return db.tx(() => {
        const number = (db.get('SELECT max(number) n FROM orders WHERE shop_id=?', shop.id).n || 100) + 1, total = picked.total === null ? null : picked.total + (way.fee || 0);
        const id = Number(db.run("INSERT INTO orders(shop_id,chat_id,number,idem,kind,name,phone,place,note,total,open_price,goes,area,fee,currency,lang,asked,created_at,changed_at,status,mailed_at) VALUES(?,NULL,?,?,'order',?,?,?,?,?,?,?,?,?,?,?,0,?,?,'confirmed',?)", shop.id, number, from.idem, name, phone, way.goes === 'pickup' ? '' : place, note, total, picked.open + way.open, way.goes, way.area, way.fee, currencyOf(shop), ['am', 'om'].includes(shop.language) ? shop.language : 'en', now, now, now).lastInsertRowid);
        for (const l of picked.lines) db.run('INSERT INTO order_lines(order_id,kind_id,name,unit,price,count) VALUES(?,?,?,?,?,?)', id, l.kind_id, l.name, l.unit, l.price, l.count);
        // Its summary says how to pay, for whoever gets the link from the owner.
        const o = self.get(shop.id, id); self.askPay(shop, o, self.certain(o)); app.getpaid.link(o);
        return { order: self.get(shop.id, id) };
      });
    },
    // A booking that came by phone. The owner writes it down, so that nobody else gets the same time. Returns { order } or { error }.
    write(shop, v) {
      const from = self.writtenBy(shop, 'by-hand', v.form); if (from.was) return { order: from.was };
      const now = app.now(), kind = v.kind === 'stay' ? 'stay' : 'visit', name = line(v.name, 80), phone = v.phone ? cleanPhone(v.phone, shop.timezone) : '', note = line(v.note, 300), today = localParts(now, shop.timezone).date;
      const k = v.service ? db.get('SELECT k.*, p.name product, p.unit FROM kinds k JOIN products p ON p.id=k.product_id WHERE k.id=? AND p.shop_id=?', v.service, shop.id) : null, day = isDate(v.day) ? v.day : '', time = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v.time || '') ? v.time : '', nights = kind === 'stay' ? whole(v.nights, 1, 60) : null;
      if (!name) return { error: 'name' }; if (v.phone && !phone) return { error: 'phone' }; if (!day || day < today || Date.parse(day) - Date.parse(today) > AHEAD.owner * DAY) return { error: day > today ? 'far' : 'day' };
      if (kind === 'visit' ? !time : !nights) return { error: kind === 'visit' ? 'time' : 'nights' }; if (kind === 'stay' && !(k && db.get('SELECT 1 n FROM services WHERE kind_id=? AND rooms>0', k.id))) return { error: 'room' };
      const book = app.bookings.get(shop.id), minutes = kind === 'visit' ? app.bookings.minutesOf(book || { minutes: 60 }, k?.id || 0) : null, want = { day, time, nights, minutes };
      // The owner may put somebody in between, or outside the hours, after they saw what is the matter.
      if (!v.sure && app.bookings.clash(shop, kind, want, k?.id || 0)) return { error: 'full' };
      if (!v.sure && app.bookings.problem(shop, kind, want, k?.id || 0)) return { error: 'outside' };
      return db.tx(() => {
        const number = (db.get('SELECT max(number) n FROM orders WHERE shop_id=?', shop.id).n || 100) + 1;
        const id = Number(db.run("INSERT INTO orders(shop_id,chat_id,number,idem,kind,name,phone,place,note,day,time,nights,people,total,open_price,currency,lang,asked,created_at,changed_at,minutes,status,mailed_at) VALUES(?,NULL,?,?,?,?,?,'',?,?,?,?,NULL,NULL,0,?,?,0,?,?,?,'confirmed',?)", shop.id, number, from.idem, kind, name, phone, note, day, kind === 'visit' ? time : null, nights, currencyOf(shop), ['am', 'om'].includes(shop.language) ? shop.language : 'en', now, now, minutes, now).lastInsertRowid);
        if (k) db.run('INSERT INTO order_lines(order_id,kind_id,name,unit,price,count) VALUES(?,?,?,?,?,?)', id, k.id, nameOf({ name: k.product }, k), k.unit, k.price, 1);
        return { order: self.get(shop.id, id) };
      });
    },
    // The exact amount of a request, when plain code knows it: all prices were known when it was sent.
    certain: (o) => (o.due !== null ? o.due : o.kind === 'order' && !o.open_price && o.total > 0 ? o.total : null),
    // Keeps what is to be paid and how, as it is right now, and returns the words for the customer. Without an amount or a way, only the link of the request.
    askPay(shop, o, amount) {
      const P = pw(o.lang, o.kind), w = app.getpaid.ways(shop.id), link = app.getpaid.link(o); // A shop that never wrote down how it is paid says no more than before. The summary is in the list of requests.
      if (!anyWay(w) && !o.paid_at) { db.run("UPDATE orders SET due=?, pay='' WHERE id=?", amount > 0 ? amount : null, o.id); return ''; }
      if (o.paid_at) return `${P.see} ${link}`;
      if (!(amount > 0)) { db.run("UPDATE orders SET due=NULL, pay='' WHERE id=?", o.id); return `${P.see} ${link}`; }
      db.run('UPDATE orders SET due=?, pay=? WHERE id=?', amount, JSON.stringify(w), o.id);
      // In Telegram the number of the payment can be typed right there.
      const here = onAccount(w) && o.chat_id && db.get('SELECT tg_chat t FROM chats WHERE id=?', o.chat_id)?.t;
      return `${app.getpaid.how({ ...o, due: amount }, w, o.lang)}\n\n${P.open} ${link}${here ? `\n\n${P.refHere}` : ''}`;
    },
    // Says something about a request to the customer, in the chat and in Telegram. Returns how it reaches them, like setStatus.
    say(shop, o, text) {
      self.tell(o, text); const chat = o.chat_id && db.get('SELECT tg_chat FROM chats WHERE id=?', o.chat_id);
      if (chat?.tg_chat) app.bots.queue(shop.id, chat.tg_chat, text, 'order', `#${o.id}`);
      return !o.chat_id ? 'alone' : chat?.tg_chat ? 'told' : 'seen';
    },
    // The shop names an amount later, or sends the ways to pay once more after it changed them.
    sendPay(shop, o, amount) {
      if (!['confirmed', 'done'].includes(o.status) || o.paid_at || o.wiped_at || !(amount > 0) || !anyWay(app.getpaid.ways(shop.id))) return '';
      return db.tx(() => { const text = self.askPay(shop, o, amount); return self.say(shop, o, `${fill(pw(o.lang, o.kind).saidPay, o.number)}\n\n${text}`); });
    },
    // Only the shop can say that it was paid, after it looked into its own account. A second press changes nothing.
    setPaid(shop, o, yes) {
      return db.tx(() => {
        const now = app.now(), did = yes ? db.run("UPDATE orders SET paid_at=? WHERE id=? AND shop_id=? AND paid_at IS NULL AND status IN ('confirmed','done')", now, o.id, shop.id).changes : db.run('UPDATE orders SET paid_at=NULL WHERE id=? AND shop_id=? AND paid_at IS NOT NULL AND back_at IS NULL', o.id, shop.id).changes;
        return did ? self.say(shop, o, fill(pw(o.lang, o.kind)[yes ? 'saidPaid' : 'saidUnpaid'], o.number)) : '';
      });
    },
    // A reminder that still waits for the mail service must not go out for something that is over.
    quiet: (o) => { if (o.email && o.token && db.run("DELETE FROM outbox WHERE status='waiting' AND to_addr=? AND instr(coalesce(body,''),?)>0", o.email, o.token).changes) db.run('UPDATE orders SET reminded_at=NULL WHERE id=?', o.id); },
    // The customer wrote the number of their payment. It proves nothing, and is only a help for the shop to find it.
    setRef(o, ref) {
      if (!['confirmed', 'done'].includes(o.status) || o.paid_at || o.wiped_at || !o.pay || isPaused(db, db.get('SELECT * FROM shops WHERE id=?', o.shop_id))) return false;
      if (o.ref === ref) return true;
      // The number and the email about it are saved together. Otherwise a stop between the two would leave a payment that the shop never hears of.
      const told = db.tx(() => {
        db.run('UPDATE orders SET ref=?, ref_at=? WHERE id=?', ref, app.now(), o.id);
        // The first number, and a corrected one or two, are worth a message. More of them would only fill the owner's mailbox.
        if (!app.limiter.ok(`refsay:${o.id}`, 3, 24 * HOUR)) return false;
        const s = db.get('SELECT s.id, s.name, a.email, a.lang FROM shops s JOIN accounts a ON a.id=s.account_id WHERE s.id=? AND a.paused_at IS NULL', o.shop_id);
        if (s && app.limiter.ok(`refmail:${s.id}`, 20, HOUR)) withLang(s.lang, () => app.mail({ to: s.email, subject: T`${s.name}: a customer says that request ${o.number} is paid`, body: `${T`The number of the payment: ${ref}`}\n\n${T('Look for it in your own account first. This app can\'t check a payment. Then mark the request as paid here:')}\n${config.baseUrl}/app/s/${s.id}/requests?show=${o.status === 'done' ? 'finished' : 'confirmed'}#r${o.id}` }));
        return true;
      });
      if (told) { app.push?.soon(o.shop_id); app.bots?.orderNote(o.id); }
      return true;
    },
    // What a customer can do about a request on their own: 'back' takes it back at once, 'ask' asks the shop to cancel it, '' is nothing.
    // Until the shop has answered it is theirs. So is a booking that confirmed itself, or that the shop moved to another time, until its time has come.
    can(o, shop = db.get('SELECT * FROM shops WHERE id=?', o.shop_id)) {
      if (o.status === 'new') return 'back';
      if (o.status !== 'confirmed' || o.wiped_at || self.over(shop, o)) return '';
      return (o.auto || o.moved_at) && o.kind !== 'order' && !self.begun(shop, o) ? 'back' : o.wish_at ? '' : 'ask';
    },
    // Does it. Without `ask`, a button from before the shop confirmed changes nothing. Returns 'back', 'ask' or ''.
    back(o, lang, ask = false) {
      const can = self.can(o), P = pw(lang, o.kind); if (!can || (can === 'ask' && !ask)) return '';
      if (can === 'ask') {
        if (!db.run("UPDATE orders SET wish_at=? WHERE id=? AND status='confirmed' AND wish_at IS NULL", app.now(), o.id).changes) return '';
        self.tell(o, fill(P.asksCancel, o.number));
      } else {
        if (!db.run("UPDATE orders SET status='cancelled', by_customer=1, changed_at=?, said='' WHERE id=? AND status=?", app.now(), o.id, o.status).changes) return '';
        self.quiet(o); self.tell(o, `${fill(ow(lang, o.kind).tookBack, o.number)}${o.paid_at || o.ref ? `\n\n${refund(lang)}` : ''}`);
      }
      // One that nobody has answered yet simply goes away, as before. For the others the owner gets an email too, unless they never heard of it. Somebody who asks again and again fills no mailbox.
      if (can === 'ask' && !app.limiter.ok(`wish:${o.id}`, 3, 24 * HOUR)) return can;
      app.bots?.orderNote(o.id);
      const s = o.status === 'confirmed' && (can === 'ask' || o.mailed_at || !o.auto || o.moved_at) && db.get('SELECT s.id, s.name, a.email, a.lang FROM shops s JOIN accounts a ON a.id=s.account_id WHERE s.id=? AND a.paused_at IS NULL', o.shop_id);
      if (s && app.limiter.ok(`backmail:${s.id}`, 20, HOUR)) withLang(s.lang, () => app.mail({ to: s.email, subject: can === 'ask' ? T`${s.name}: a customer asks to cancel request ${o.number}` : T`${s.name}: a customer cancelled request ${o.number}`, body: `${self.sums(o, pageLang(), true)}\n\n${can === 'ask' ? T('It still counts. Cancel it, or keep it, here:') : T('The time is free again. You find it here:')}\n${config.baseUrl}/app/s/${s.id}/requests${can === 'ask' ? '' : '?show=finished'}#r${o.id}` }));
      return can;
    },
    takeBack(chat, id, lang, ask = false) {
      const o = db.get('SELECT * FROM orders WHERE id=? AND chat_id=?', id, chat.id), did = o && self.back(o, lang, ask);
      return did ? { ...o, did } : null;
    },
    // The button for it under a message in Telegram, as it stands when the message goes out. `mark` is "#" and the id.
    button(mark) { const o = /^#\d+$/.test(mark || '') && db.get('SELECT * FROM orders WHERE id=?', Number(mark.slice(1))), can = o && self.can(o); return can ? { reply_markup: { inline_keyboard: [[{ text: self.canSay(can, o, o.lang), callback_data: `c:${can}:${o.id}` }]] } } : {}; },
    // The words on the button for it.
    canSay: (can, o, lang) => (can === 'ask' ? pw(lang, o.kind).askCancel : can && (o.status === 'new' ? ow(lang, o.kind).takeBack : pw(lang, o.kind).cancelIt)),
    // A customer's own requests, newest first.
    mine: (chat, lang) => db.all('SELECT * FROM orders WHERE chat_id=? ORDER BY id DESC LIMIT 10', chat.id).map((o, i, all) => {
      const P = pw(lang, o.kind), can = self.can(o, (all.shop ||= db.get('SELECT * FROM shops WHERE id=?', chat.shop_id)));
      return { id: o.id, number: fill(ow(lang, o.kind).number, o.number), status: o.status, says: o.missed_at ? P.ended : ow(lang)[o.status], lines: self.sums(o, lang), can, act: self.canSay(can, o, lang), sure: o.status === 'new' ? '' : P.sureCancel, note: [o.wish_at && o.status === 'confirmed' && fill(P.asksCancel, o.number), o.said && `${P.shopSays} ${o.said}`].filter(Boolean).join('\n'), ...(o.token ? { link: app.getpaid.link(o), paid: !!o.paid_at, pay: o.back_at ? P.given : o.paid_at ? P.paid : o.pay && o.status !== 'cancelled' ? P.unpaid : '' } : {}) };
    }),

    // New requests by email, soon after they come, but never more than one email in five minutes.
    mail() {
      const now = app.now();
      for (const s of db.all(`SELECT s.id, s.name, s.timezone, a.email, a.lang FROM shops s JOIN accounts a ON a.id=s.account_id WHERE a.paused_at IS NULL AND a.verified_at IS NOT NULL
        AND EXISTS(SELECT 1 FROM orders WHERE shop_id=s.id AND mailed_at IS NULL AND (status='new' OR (auto=1 AND status='confirmed'))) AND NOT EXISTS(SELECT 1 FROM orders WHERE shop_id=s.id AND mailed_at>?)
        AND NOT EXISTS(SELECT 1 FROM outbox o WHERE o.to_addr=a.email AND o.status='waiting' AND o.attempts>0 AND o.created_at>?)`, now - 5 * 60000, now - 3600000)) db.tx(() => {
        const all = db.all("SELECT * FROM orders WHERE shop_id=? AND mailed_at IS NULL AND (status='new' OR (auto=1 AND status='confirmed')) ORDER BY id", s.id);
        db.run('UPDATE orders SET mailed_at=? WHERE shop_id=? AND mailed_at IS NULL', now, s.id);
        withLang(s.lang, () => app.mail({
          to: s.email, subject: all.length === 1 ? T`${s.name}: a new request` : T`${s.name}: ${all.length} new requests`,
          body: `${all.slice(0, 10).map((o) => self.forOwner(o)).join('\n\n----\n\n')}\n\n${all.length > 10 ? `${N(all.length - 10, '- and {1} more', '- and {1} more')}\n\n` : ''}${all.every((o) => o.status !== 'new') ? T('It is confirmed already, as you set it. You find it here:') : T('The customer waits until you confirm it here:')}\n${config.baseUrl}/app/s/${s.id}/${all.every((o) => o.status !== 'new') ? 'bookings' : 'requests'}`,
        }));
      });
    },
    // Everything the shop needs to know about a request, in the owner's language.
    forOwner(o, lang) {
      const mine = lang || pageLang();
      return [`${T`Request ${o.number}`}`, self.sums(o, mine, true), !o.wiped_at && [`${T('Name')}: ${o.name}`, `${T('Phone')}: ${o.phone}`, o.place && `${T('Place')}: ${o.place}`, o.note && `${T('Note')}: ${o.note}`, o.paid_at ? T('Paid') : o.pay && o.status !== 'cancelled' && T`To pay: ${showPrice(o.due, o.currency, mine)}`, o.ref && `${T('Number of the payment')}: ${o.ref}`].filter(Boolean).join('\n')].filter(Boolean).join('\n\n');
    },
    // Personal details go after a clear time. What was asked for and its value stay, for the report.
    forget(sql, ...values) {
      // The list of sent emails holds the address too.
      for (const o of db.all(`SELECT id, email, token FROM orders WHERE email!='' AND wiped_at IS NULL AND (${sql})`, ...values)) { self.quiet(o); db.run("UPDATE outbox SET to_addr='' WHERE to_addr=? AND status!='waiting' AND to_addr NOT IN (SELECT email FROM accounts)", o.email); }
      return db.run(`UPDATE orders SET name='', phone='', place='', note='', ref='', email='', said='', wiped_at=? WHERE wiped_at IS NULL AND (${sql})`, app.now(), ...values).changes;
    },
    wipe() {
      const now = app.now();
      return self.forget("(status IN ('done','cancelled') AND changed_at<?) OR created_at<?", now - KEEP.finished, now - KEEP.any);
    },
    // The request that belongs to a question for the owner: the one whose number stands in it, or else the newest that is not over, or the newest.
    // One for each of the first three who asked it. `about`: the question speaks of the request itself, so its answer is no fact for everybody.
    askedBy(q) {
      const said = plainDigits(q.body), named = (said.match(/\d+/g) || []).map(Number), own = /(?<!\p{L})(?:my (?:order|booking|request|appointment|delivery|reservation)|cancel|ajaja koo|gaaffii koo|beellama koo|haq\p{L}*)|ትዕዛዜ|ቀጠሮዬ|ሰርዝ|ይሰረዝ|መሰረዝ/iu.test(said);
      return db.all('SELECT a.chat_id id FROM askers a WHERE a.question_id=? ORDER BY a.rowid LIMIT 3', q.id).flatMap((c) => {
        const all = db.all('SELECT * FROM orders WHERE chat_id=? AND shop_id=? ORDER BY id DESC LIMIT 20', c.id, q.shop_id), hit = all.find((o) => named.includes(o.number)), o = hit || all.find((x) => ['new', 'confirmed'].includes(x.status)) || all[0];
        return o ? [{ ...o, about: !!hit || own }] : [];
      });
    },
    // Also a confirmed one whose customer asks to cancel it.
    waiting: (shopId) => db.get(`SELECT count(*) n FROM orders WHERE shop_id=? AND ${WAITS}`, shopId).n,
    // For the report: how many, what became of them, and their value as the shop marked them. Each currency on its own.
    numbers(shopId, from, until) {
      const all = db.all('SELECT status, total, currency, asked, missed_at FROM orders WHERE shop_id=? AND created_at>=? AND created_at<=?', shopId, from, until), worth = (states) => { const sum = new Map(); for (const o of all) if (states.includes(o.status) && o.total !== null) sum.set(o.currency, (sum.get(o.currency) || 0) + o.total); return [...sum].map(([c, n]) => ({ currency: c, total: n })); };
      return { all: all.length, waiting: all.filter((o) => o.status === 'new').length, confirmed: all.filter((o) => o.status === 'confirmed').length, done: all.filter((o) => o.status === 'done').length, cancelled: all.filter((o) => o.status === 'cancelled' && !o.missed_at).length, missed: all.filter((o) => o.missed_at).length, asked: all.filter((o) => o.asked > 0).length, worthConfirmed: worth(['confirmed']), worthDone: worth(['done']) };
    },
  };
  return self;
}
