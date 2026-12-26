// Free times and rooms. A shop writes when it works, how long a service takes, how many it can take at the same time, and how many rooms of each kind
// it has. From then on customers pick only what is free. Everything here runs in one go without waiting for anything, so two people who press at
// the same moment come one after the other, and the second one hears that it is taken.
import { bw } from './book-words.js';
import { fill } from './order-words.js';
import { nameOf, productsOf } from './products.js';
import { isTime } from './shop-page.js';
import { localParts } from './time.js';

const DAY = 86400000;
export const AHEAD = { visit: 60, stay: 180 }, MOST_NIGHTS = 60, MOST_OFF = 20, SHOWN_DAYS = 30;
const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), at = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const plusDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
// A shop that closes at midnight closes at the end of the day, not at its beginning.
const closes = (t) => (t === '00:00' ? 1440 : min(t));
export const EMPTY_BOOK = { hours: Array(7).fill(null), break: null, minutes: 60, places: 1, off: [], auto: false };

export function bookings(app) {
  const { db } = app;
  const self = {
    get(shopId) {
      const r = db.get('SELECT data FROM books WHERE shop_id=?', shopId); if (!r) return null;
      try { const v = JSON.parse(r.data); return { ...EMPTY_BOOK, ...v, hours: Array.from({ length: 7 }, (_, i) => (Array.isArray(v.hours?.[i]) && v.hours[i].every(isTime) ? v.hours[i] : null)) }; } catch { return null; }
    },
    save(shopId, v, services) {
      db.tx(() => {
        db.run('INSERT INTO books(shop_id,data,changed_at) VALUES(?,?,?) ON CONFLICT(shop_id) DO UPDATE SET data=excluded.data, changed_at=excluded.changed_at', shopId, JSON.stringify(v), app.now());
        for (const s of services) if (s.minutes || s.rooms) db.run('INSERT INTO services(kind_id,minutes,rooms) VALUES(?,?,?) ON CONFLICT(kind_id) DO UPDATE SET minutes=excluded.minutes, rooms=excluded.rooms', s.id, s.minutes || null, s.rooms || null); else db.run('DELETE FROM services WHERE kind_id=?', s.id);
      });
    },
    // Each thing of the shop with how long it takes and how many rooms of it there are.
    services: (shopId) => { const of = new Map(db.all('SELECT v.* FROM services v JOIN kinds k ON k.id=v.kind_id JOIN products p ON p.id=k.product_id WHERE p.shop_id=?', shopId).map((s) => [s.kind_id, s])); return productsOf(db, shopId).flatMap((p) => p.kinds.map((k) => ({ id: k.id, name: nameOf(p, k), stock: k.stock, minutes: of.get(k.id)?.minutes || null, rooms: of.get(k.id)?.rooms || null }))); },
    // Whether customers pick from free times or rooms. Until the shop wrote its hours or its rooms, they ask for any time, as before.
    picks(shop, mode) { return mode === 'visit' ? !!self.get(shop.id)?.hours.some(Boolean) : mode === 'stay' ? !!db.get('SELECT 1 n FROM services v JOIN kinds k ON k.id=v.kind_id JOIN products p ON p.id=k.product_id WHERE p.shop_id=? AND v.rooms>0', shop.id) : false; },
    minutesOf: (book, kindId) => (kindId && db.get('SELECT minutes FROM services WHERE kind_id=?', kindId)?.minutes) || book.minutes,
    closed: (book, date) => book.off.some((o) => date >= o.from && date <= (o.to || o.from)),
    // The times of a day at which something of this length can begin. `skip` is a request that is being moved or opened again.
    times(shop, book, date, minutes, { skip = 0, past = false } = {}) {
      const h = book.hours[weekday(date)]; if (!h || self.closed(book, date)) return [];
      const now = localParts(app.now(), shop.timezone); if (!past && date < now.date) return [];
      const taken = db.all("SELECT time, minutes FROM orders WHERE shop_id=? AND kind='visit' AND day=? AND status IN ('new','confirmed') AND time IS NOT NULL AND id!=?", shop.id, date, skip).map((o) => [min(o.time), min(o.time) + (o.minutes || book.minutes)]);
      const from = min(h[0]), to = closes(h[1]), rest = book.break ? [min(book.break[0]), min(book.break[1])] : null, every = minutes < 30 ? minutes : 30, out = [];
      const starts = new Set(); for (let s = from; s + minutes <= to; s += every) starts.add(s); if (rest) for (let s = rest[1]; s + minutes <= to; s += every) starts.add(s);
      for (const s of [...starts].sort((a, b) => a - b)) {
        const e = s + minutes; if (rest && s < rest[1] && e > rest[0]) continue;
        if (!past && date === now.date && s <= min(now.time)) continue;
        // At no moment of it may more be going on than the shop can take.
        const here = taken.filter(([a, b]) => a < e && b > s); if ([s, ...here.map(([a]) => a).filter((a) => a > s)].some((m) => here.filter(([a, b]) => a <= m && b > m).length >= book.places)) continue;
        out.push(at(s));
      }
      return out;
    },
    // How many rooms of a kind are free in one night.
    left(shop, book, kindId, night, skip = 0) {
      const rooms = db.get('SELECT rooms FROM services WHERE kind_id=?', kindId)?.rooms || 0; if (book && self.closed(book, night)) return 0;
      return rooms - db.get("SELECT count(*) n FROM orders o JOIN order_lines l ON l.order_id=o.id WHERE o.shop_id=? AND o.kind='stay' AND o.status IN ('new','confirmed') AND l.kind_id=? AND o.id!=? AND o.day<=? AND date(o.day,'+'||o.nights||' days')>?", shop.id, kindId, skip, night, night).n;
    },
    // How many nights in a row are free from a day on, up to `most`.
    nights(shop, kindId, day, most = MOST_NIGHTS, skip = 0) { const book = self.get(shop.id); let n = 0; while (n < most && self.left(shop, book, kindId, plusDays(day, n), skip) > 0) n++; return n; },
    // What is free, for the chat box and for Telegram: [{ day, times }] or [{ day, most }].
    free(shop, mode, kindId, days = SHOWN_DAYS) {
      const today = localParts(app.now(), shop.timezone).date, out = [];
      if (mode === 'visit') { const book = self.get(shop.id), minutes = self.minutesOf(book, kindId); for (let i = 0; i <= AHEAD.visit && out.length < days; i++) { const day = plusDays(today, i), times = self.times(shop, book, day, minutes); if (times.length) out.push({ day, times }); } return out; }
      if (!db.get('SELECT 1 n FROM services WHERE kind_id=? AND rooms>0', kindId)) return out;
      // Counted from the last day to the first, so that each night is looked up once.
      const book = self.get(shop.id), all = []; for (let i = 0; i < Math.min(AHEAD.stay, days + MOST_NIGHTS); i++) all.push(self.left(shop, book, kindId, plusDays(today, i)) > 0);
      let run = 0; const most = []; for (let i = all.length - 1; i >= 0; i--) { run = all[i] ? run + 1 : 0; most[i] = Math.min(run, MOST_NIGHTS); }
      for (let i = 0; i < Math.min(days, all.length); i++) if (most[i]) out.push({ day: plusDays(today, i), most: most[i] });
      return out;
    },
    // Whether a request still fits. Returns '' or the name of the words that say why not.
    problem(shop, kind, v, kindId, skip = 0) {
      if (!self.picks(shop, kind)) return '';
      if (kind === 'visit') { const book = self.get(shop.id); return self.times(shop, book, v.day, v.minutes || self.minutesOf(book, kindId), { skip }).includes(v.time) ? '' : 'taken'; }
      if (!kindId || !db.get('SELECT 1 n FROM services WHERE kind_id=? AND rooms>0', kindId)) return 'badRoom';
      return self.nights(shop, kindId, v.day, v.nights, skip) >= v.nights ? '' : 'taken';
    },
    // The day before, once, between nine in the morning and eight in the evening where the shop is. Not for what was asked for on that same day.
    remind() {
      const now = app.now(), about = new Date(now).toISOString().slice(0, 10);
      for (const o of db.all("SELECT o.*, s.name shop, s.timezone, c.tg_chat FROM orders o JOIN shops s ON s.id=o.shop_id JOIN accounts a ON a.id=s.account_id LEFT JOIN chats c ON c.id=o.chat_id WHERE o.status='confirmed' AND o.kind IN ('visit','stay') AND o.reminded_at IS NULL AND o.wiped_at IS NULL AND a.paused_at IS NULL AND o.day>=? AND o.day<=? LIMIT 500", plusDays(about, -1), plusDays(about, 2))) {
        const here = localParts(now, o.timezone); if (o.day !== plusDays(here.date, 1) || here.time < '09:00' || here.time >= '20:00' || localParts(o.created_at, o.timezone).date >= here.date) continue;
        if (!o.tg_chat && !o.email) continue;
        const B = bw(o.lang), page = app.pages.get(o.shop_id), text = `${fill(B.remind, o.shop)}\n\n${app.orders.sums(o, o.lang)}\n\n${B.cant}${page?.is_on && page.phone && page.shown.includes('phone') ? `\n${fill(B.call, page.phone)}` : ''}`;
        db.tx(() => {
          if (!db.run('UPDATE orders SET reminded_at=? WHERE id=? AND reminded_at IS NULL', now, o.id).changes) return;
          if (o.tg_chat) { app.orders.tell(o, text); app.bots.queue(o.shop_id, o.tg_chat, text, 'order', ''); } else app.mail({ to: o.email, subject: fill(B.subject, o.shop), body: `${text}\n\n${B.see}\n${app.getpaid.link(o)}` });
        });
      }
    },
    // For the owner: everything from one day to another, by day and time. A stay stands on each of its days.
    between(shopId, from, to) {
      return db.all("SELECT o.*, (SELECT name FROM order_lines WHERE order_id=o.id LIMIT 1) what FROM orders o WHERE o.shop_id=? AND o.kind IN ('visit','stay') AND o.status!='cancelled' AND o.day<=? AND CASE WHEN o.kind='stay' THEN date(o.day,'+'||o.nights||' days')>=? ELSE o.day>=? END ORDER BY o.day, o.time, o.id LIMIT 2000", shopId, to, from, from);
    },
  };
  return self;
}
