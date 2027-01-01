// Free times and rooms. A shop writes when it works, how long a service takes, how many it can take at the same time, and how many rooms of each kind
// it has. From then on customers pick only what is free. Everything here runs in one go without waiting for anything, so two people who press at
// the same moment come one after the other, and the second one hears that it is taken.
import { bw } from './book-words.js';
import { fill } from './order-words.js';
import { nameOf, productsOf } from './products.js';
import { withoutLinks } from './guard.js';
import { entitlement } from './plans.js';
import { isTime } from './shop-page.js';
import { localParts, localToUtc } from './time.js';

const DAY = 86400000;
// Names and phone numbers are deleted 90 days after they came, as the privacy page says. So nobody books further ahead than that allows.
export const AHEAD = { visit: 60, stay: 80, owner: 80 }, MOST_NIGHTS = 60, MOST_OFF = 20;
// So many reminders go out by email for one account in a day. Anybody can book with anybody's address, so an account can't be used to write to strangers.
const MAILS = { trial: 10, paid: 300 };
const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), at = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const plusDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
// A shop that closes at midnight closes at the end of the day, not at its beginning.
const closes = (t) => (t === '00:00' ? 1440 : min(t));
export const EMPTY_BOOK = { hours: Array(7).fill(null), break: null, minutes: 60, places: 1, off: [], auto: false, rooms: false };

export function bookings(app) {
  const { db } = app;
  const self = {
    get(shopId) {
      const r = db.get('SELECT data FROM books WHERE shop_id=?', shopId); if (!r) return null;
      try { const v = JSON.parse(r.data); const p = db.get('SELECT closed_from, closed_to FROM pages WHERE shop_id=? AND is_on=1', shopId); return { ...EMPTY_BOOK, ...v, away: p?.closed_from ? { from: p.closed_from, to: p.closed_to || p.closed_from } : null, shut: self.shut(shopId), hours: Array.from({ length: 7 }, (_, i) => (Array.isArray(v.hours?.[i]) && v.hours[i].every(isTime) ? v.hours[i] : null)) }; } catch { return null; }
    },
    // The holiday that the owner told once. It counts whatever was set up first, the times or the holiday.
    shut: (shopId) => { const x = db.get('SELECT day_from f, day_to t FROM holidays WHERE shop_id=?', shopId); return x ? { from: x.f, to: x.t } : null; },
    save(shopId, v, services) {
      db.tx(() => {
        db.run('INSERT INTO books(shop_id,data,changed_at) VALUES(?,?,?) ON CONFLICT(shop_id) DO UPDATE SET data=excluded.data, changed_at=excluded.changed_at', shopId, JSON.stringify(v), app.now());
        for (const s of services) if (s.minutes || s.rooms) db.run('INSERT INTO services(kind_id,minutes,rooms) VALUES(?,?,?) ON CONFLICT(kind_id) DO UPDATE SET minutes=excluded.minutes, rooms=excluded.rooms', s.id, s.minutes || null, s.rooms || null); else db.run('DELETE FROM services WHERE kind_id=?', s.id);
      });
    },
    // Each thing of the shop with how long it takes and how many rooms of it there are.
    services: (shopId) => { const of = new Map(db.all('SELECT v.* FROM services v JOIN kinds k ON k.id=v.kind_id JOIN products p ON p.id=k.product_id WHERE p.shop_id=?', shopId).map((s) => [s.kind_id, s])); return productsOf(db, shopId).flatMap((p) => p.kinds.map((k) => ({ id: k.id, name: nameOf(p, k), stock: k.stock, minutes: of.get(k.id)?.minutes || null, rooms: of.get(k.id)?.rooms || null }))); },
    // Whether customers pick from free times or rooms. Until the shop wrote its hours or its rooms, they ask for any time, as before.
    picks(shop, mode) { return mode === 'visit' ? !!self.get(shop.id)?.hours.some(Boolean) : mode === 'stay' ? !!self.get(shop.id)?.rooms : false; },
    // The rooms that can be picked right now. One that is sold out can't.
    rooms: (shopId) => self.services(shopId).filter((s) => s.rooms && s.stock),
    minutesOf: (book, kindId) => (kindId && db.get('SELECT minutes FROM services WHERE kind_id=?', kindId)?.minutes) || book.minutes,
    // Days off, the holiday, and the days on which the shop's own page says that it is closed.
    closed: (book, date) => [...book.off, ...[book.away, book.shut].filter(Boolean)].some((o) => date >= o.from && date <= (o.to || o.from)),
    // What stands in the calendar of one day already, as [from, to] in minutes. `skip` is a request that is being moved or opened again.
    taken: (shop, book, date, skip = 0) => db.all("SELECT time, minutes FROM orders WHERE shop_id=? AND kind='visit' AND day=? AND status IN ('new','confirmed') AND time IS NOT NULL AND id!=?", shop.id, date, skip).map((o) => [min(o.time), min(o.time) + (o.minutes || book.minutes)]),
    // At no moment may more be going on than the shop can take.
    fits: (book, taken, s, e) => { const here = taken.filter(([a, b]) => a < e && b > s); return ![s, ...here.map(([a]) => a).filter((a) => a > s)].some((m) => here.filter(([a, b]) => a <= m && b > m).length >= book.places); },
    // The times of a day at which something of this length can begin.
    times(shop, book, date, minutes, skip = 0) {
      const h = book.hours[weekday(date)]; if (!h || self.closed(book, date)) return [];
      const now = localParts(app.now(), shop.timezone); if (date < now.date) return [];
      const taken = self.taken(shop, book, date, skip), from = min(h[0]), to = closes(h[1]), rest = book.break ? [min(book.break[0]), min(book.break[1])] : null, every = minutes < 30 ? minutes : 30, starts = new Set();
      // Right after the break and right after another booking is a good time too, or a piece of the day would be lost.
      for (const a of [from, ...(rest && rest[1] > from ? [rest[1]] : [])]) for (let s = a; s + minutes <= to; s += every) starts.add(s);
      for (const [, b] of taken) if (b >= from && b + minutes <= to && b % 5 === 0) starts.add(b);
      return [...starts].sort((a, b) => a - b).filter((s) => !(rest && s < rest[1] && s + minutes > rest[0]) && !(date === now.date && s <= min(now.time)) && self.fits(book, taken, s, s + minutes)).map(at);
    },
    // How many rooms of a kind are free in each of `count` nights from a day on. A guest who is marked as done still has the room until the day they leave.
    nights(shop, kindId, from, count, skip = 0) {
      const book = self.get(shop.id), rooms = db.get('SELECT rooms FROM services WHERE kind_id=?', kindId)?.rooms || 0, left = Array.from({ length: count }, (_, i) => (book && self.closed(book, plusDays(from, i)) ? 0 : rooms)), day0 = Date.parse(`${from}T00:00:00Z`);
      for (const o of db.all("SELECT o.day, o.nights FROM orders o WHERE o.shop_id=? AND o.kind='stay' AND o.status IN ('new','confirmed','done') AND o.id!=? AND o.day<? AND o.day>? AND EXISTS(SELECT 1 FROM order_lines WHERE order_id=o.id AND kind_id=?)", shop.id, skip, plusDays(from, count), plusDays(from, -MOST_NIGHTS - 1), kindId)) {
        const a = Math.round((Date.parse(`${o.day}T00:00:00Z`) - day0) / DAY); for (let i = Math.max(0, a); i < Math.min(count, a + o.nights); i++) left[i]--;
      }
      return left;
    },
    // What is free, for the chat box and for Telegram: [{ day, times }] or [{ day, most }]. `skip` is a request that is being moved, with its own length.
    free(shop, mode, kindId, skip = 0, long = 0) {
      const today = localParts(app.now(), shop.timezone).date, out = [];
      if (mode === 'visit') { const book = self.get(shop.id), minutes = long || self.minutesOf(book, kindId); for (let i = 0; i <= AHEAD.visit; i++) { const day = plusDays(today, i), times = self.times(shop, book, day, minutes, skip); if (times.length) out.push({ day, times }); } return out; }
      if (!db.get('SELECT 1 n FROM services WHERE kind_id=? AND rooms>0', kindId)) return out;
      const left = self.nights(shop, kindId, today, AHEAD.stay + 11, skip), most = []; let run = 0;
      for (let i = left.length - 1; i >= 0; i--) { run = left[i] > 0 ? run + 1 : 0; most[i] = Math.min(run, MOST_NIGHTS); }
      for (let i = 0; i <= AHEAD.stay; i++) if (most[i]) out.push({ day: plusDays(today, i), most: most[i] });
      return out;
    },
    // Whether a request still fits. Returns '' or the name of the words that say why not.
    problem(shop, kind, v, kindId, skip = 0) {
      // Also for a shop that takes any time.
      const shut = self.shut(shop.id); if (shut && v.day <= shut.to && (kind === 'stay' ? plusDays(v.day, v.nights - 1) : v.day) >= shut.from) return 'shutDay';
      if (!self.picks(shop, kind)) return '';
      if (kind === 'visit') { const book = self.get(shop.id); return v.day <= plusDays(localParts(app.now(), shop.timezone).date, AHEAD.visit) && self.times(shop, book, v.day, v.minutes || self.minutesOf(book, kindId), skip).includes(v.time) ? '' : 'taken'; }
      if (!kindId || !db.get('SELECT 1 n FROM services WHERE kind_id=? AND rooms>0', kindId)) return 'badRoom';
      return self.nights(shop, kindId, v.day, v.nights, skip).every((n) => n > 0) ? '' : 'taken';
    },
    // For the owner, who may also write down what is outside the hours: whether somebody has this time or room. A stay that began counts from today on.
    clash(shop, kind, v, kindId, skip = 0) {
      const today = localParts(app.now(), shop.timezone).date;
      if (kind === 'visit') { const book = self.get(shop.id); if (!book || !v.time || v.day < today) return false; const s = min(v.time); return !self.fits(book, self.taken(shop, book, v.day, skip), s, s + (v.minutes || self.minutesOf(book, kindId))); }
      const rooms = kindId && db.get('SELECT rooms FROM services WHERE kind_id=?', kindId)?.rooms, from = v.day < today ? today : v.day, count = Math.round((Date.parse(plusDays(v.day, v.nights)) - Date.parse(from)) / DAY); if (!rooms || count < 1) return false;
      const book = self.get(shop.id); return self.nights(shop, kindId, from, count, skip).some((n, i) => n < 1 && !(book && self.closed(book, plusDays(from, i))));
    },
    // What the owner should look at: a service that fits into no day, bookings on days off, and stays that were asked for before the rooms were written down.
    look(shop) {
      const book = self.get(shop.id); if (!book) return { never: [], off: [], roomless: [] };
      const open = book.hours.some(Boolean), rest = book.break ? [min(book.break[0]), min(book.break[1])] : null, longest = Math.max(0, ...book.hours.filter(Boolean).flatMap((h) => { const a = min(h[0]), b = closes(h[1]); return rest && rest[0] < b && rest[1] > a ? [rest[0] - a, b - rest[1]] : [b - a]; }));
      const all = self.between(shop.id, localParts(app.now(), shop.timezone).date, '9999-12-31').filter((o) => ['new', 'confirmed'].includes(o.status)), days = (o) => Array.from({ length: o.kind === 'stay' ? o.nights : 1 }, (_, i) => plusDays(o.day, i));
      return { never: open ? self.services(shop.id).filter((s) => !s.rooms && s.minutes > longest) : [], off: all.filter((o) => days(o).some((d) => self.closed(book, d))), roomless: book.rooms ? all.filter((o) => o.kind === 'stay' && !db.get('SELECT 1 n FROM order_lines l JOIN services v ON v.kind_id=l.kind_id WHERE l.order_id=? AND v.rooms>0', o.id)) : [] };
    },
    // The day before, once, between nine in the morning and eight in the evening where the shop is. Not for what was asked for on that same day.
    remind() {
      const now = app.now(), about = new Date(now).toISOString().slice(0, 10);
      for (let from = 0; ;) {
        const some = db.all("SELECT o.*, s.name shop, s.timezone, s.account_id, c.tg_chat FROM orders o JOIN shops s ON s.id=o.shop_id JOIN accounts a ON a.id=s.account_id LEFT JOIN chats c ON c.id=o.chat_id WHERE o.id>? AND o.status='confirmed' AND o.reminded_at IS NULL AND o.day>=? AND o.day<=? AND o.kind IN ('visit','stay') AND o.wiped_at IS NULL AND a.paused_at IS NULL AND (o.email!='' OR c.tg_chat IS NOT NULL) ORDER BY o.id LIMIT 200", from, plusDays(about, -1), plusDays(about, 2));
        if (!some.length) return; from = some.at(-1).id;
        for (const o of some) {
          const here = localParts(now, o.timezone); if (o.day !== plusDays(here.date, 1) || here.time < '09:00' || here.time >= '20:00' || localParts(o.created_at, o.timezone).date >= here.date) continue;
          const B = bw(o.lang), page = app.pages.get(o.shop_id), text = `${fill(B.remind, o.shop)}\n\n${app.orders.sums(o, o.lang)}\n\n${B.cant}${page?.is_on && page.phone && page.shown.includes('phone') ? `\n${fill(B.call, page.phone)}` : ''}`;
          db.tx(() => {
            if (!db.run('UPDATE orders SET reminded_at=? WHERE id=? AND reminded_at IS NULL', now, o.id).changes) return;
            if (o.tg_chat) { app.orders.tell(o, text); app.bots.queue(o.shop_id, o.tg_chat, text, 'order', `#${o.id}`); return; }
            // Anybody can write anybody's address into a form. So one address gets two of these in a day at most, whatever was booked with it.
            const trial = entitlement(db.get('SELECT * FROM accounts WHERE id=?', o.account_id), now).key === 'trial', safe = (x) => (trial ? withoutLinks(x, '…') : x);
            // Nobody needs it once the day has begun, however long the mail had to wait.
            if (app.limiter.ok(`remind:${o.email.toLowerCase()}`, 2, DAY) && app.limiter.ok(`remind-from:${o.account_id}`, trial ? MAILS.trial : MAILS.paid, DAY)) app.mail({ shopId: o.shop_id, to: o.email, replyTo: null, subject: fill(B.subject, safe(o.shop)), body: `${safe(text)}\n\n${B.see}\n${app.getpaid.link(o)}`, until: localToUtc(o.day, '00:00', o.timezone) });
          });
        }
      }
    },
    // For the owner: everything from one day to another, by day and time. A stay stands on each of its days.
    between(shopId, from, to) {
      return db.all("SELECT o.*, (SELECT name FROM order_lines WHERE order_id=o.id LIMIT 1) what FROM orders o WHERE o.shop_id=? AND o.kind IN ('visit','stay') AND o.status!='cancelled' AND o.day<=? AND CASE WHEN o.kind='stay' THEN date(o.day,'+'||o.nights||' days')>=? ELSE o.day>=? END ORDER BY o.day, o.time, o.id LIMIT 2000", shopId, to, from, from);
    },
  };
  return self;
}
