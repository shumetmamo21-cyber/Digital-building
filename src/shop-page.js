// A shop's own page, for shops without a website: what the owner entered, and whether the shop is open now. Plain code, never AI.
// The chat reads nothing from here. It answers from the facts, and this page shows only what stands in the owner's form for it.
import zlib from 'node:zlib';
import { localParts } from './time.js';

const DAY = 86400000, WHOLE = 1440;
export const PARTS = ['products', 'hours', 'place', 'phone'];
export const EMPTY = { is_on: 0, listed: 0, line: '', phone: '', place: '', hours: Array(7).fill(null), break_from: '', break_to: '', closed_from: '', closed_to: '', logo: null, cover: null, shown: [...PARTS] };
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const isTime = (t) => TIME.test(t || '');
// A phone without a field for times lets people type: "8:30", "8.30 AM", "6 PM" or "18:00:00". What is not clear comes back as it was typed.
export function readTime(s) {
  const m = /^(\d{1,2})(?:[:.፡](\d\d))?(?::\d\d)?\s*(?:([ap])\.?\s?m\.?)?$/iu.exec(s.trim());
  if (!m || (!m[2] && !m[3]) || +(m[2] || 0) > 59 || (m[3] ? +m[1] < 1 || +m[1] > 12 : +m[1] > 23)) return s;
  const h = m[3] ? (+m[1] % 12) + (/p/i.test(m[3]) ? 12 : 0) : +m[1];
  return `${String(h).padStart(2, '0')}:${m[2] || '00'}`;
}
export const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const next = (date, n = 1) => new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const isDate = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '') && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && next(d, 0) === d;

export function pages(db) {
  const read = (row) => {
    let hours = []; try { hours = JSON.parse(row.hours); } catch { /* read as no hours */ }
    return { ...row, hours: Array.from({ length: 7 }, (_, i) => (Array.isArray(hours?.[i]) && hours[i].length === 2 && hours[i].every(isTime) ? hours[i] : null)), shown: row.shown.split(',').filter((x) => PARTS.includes(x)) };
  };
  const self = {
    get: (shopId) => { const row = db.get('SELECT * FROM pages WHERE shop_id=?', shopId); return row ? read(row) : null; },
    isOn: (shopId) => !!db.get('SELECT 1 FROM pages WHERE shop_id=? AND is_on=1', shopId),
    save(shopId, v, now) {
      db.run(`INSERT INTO pages(shop_id,listed,line,phone,place,hours,break_from,break_to,closed_from,closed_to,logo,cover,shown,changed_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(shop_id) DO UPDATE SET listed=excluded.listed, line=excluded.line, phone=excluded.phone, place=excluded.place, hours=excluded.hours, break_from=excluded.break_from, break_to=excluded.break_to,
        closed_from=excluded.closed_from, closed_to=excluded.closed_to, logo=excluded.logo, cover=excluded.cover, shown=excluded.shown, changed_at=excluded.changed_at`,
      shopId, v.listed ? 1 : 0, v.line, v.phone, v.place, JSON.stringify(v.hours), v.break_from, v.break_to, v.closed_from, v.closed_to, v.logo || null, v.cover || null, v.shown.join(','), now);
    },
    agree: (shopId, what, key) => { let all = {}; try { all = JSON.parse(db.get('SELECT agreed a FROM pages WHERE shop_id=?', shopId)?.a || '{}') || {}; } catch { /* begins anew */ } db.run('UPDATE pages SET agreed=? WHERE shop_id=?', JSON.stringify({ ...all, [what]: key }), shopId); },
    turn: (shopId, on, now) => db.run('UPDATE pages SET is_on=?, changed_at=? WHERE shop_id=?', on ? 1 : 0, now, shopId).changes > 0,
    // Pages that search engines may list. The page of a paused account is not one of them.
    listed: () => db.all('SELECT s.key FROM pages p JOIN shops s ON s.id=p.shop_id JOIN accounts a ON a.id=s.account_id WHERE p.is_on=1 AND p.listed=1 AND a.paused_at IS NULL AND a.is_system=0 AND a.tester!=1 ORDER BY s.id LIMIT 20000'),
  };
  return self;
}

// When the shop is open on one day, in minutes after its midnight. A shop that closes after midnight goes on past 1440.
function open(p, date) {
  const h = p.hours[new Date(`${date}T00:00:00Z`).getUTCDay()];
  if (!h || isShutOn(p, date)) return [];
  const from = minutes(h[0]), end = minutes(h[1]), to = end <= from ? end + WHOLE : end;
  if (!p.break_from) return [[from, to]];
  // A break after midnight belongs to the evening before.
  let a = minutes(p.break_from), b = minutes(p.break_to); if (a <= from) { a += WHOLE; b += WHOLE; } if (b <= a) b += WHOLE;
  return a > from && b < to ? [[from, a], [b, to]] : [[from, to]];
}
export const isShutOn = (p, date) => !!p.closed_from && date >= p.closed_from && date <= (p.closed_to || p.closed_from);
// True when the break falls into the hours of at least one day.
export const hasBreak = (p) => [0, 1, 2, 3, 4, 5, 6].some((d) => open({ ...p, closed_from: '' }, `2026-02-0${d + 1}`).length > 1);
export const hasHours = (p) => p.hours.some(Boolean);
const clock = (m) => { const x = m % WHOLE; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

// Open or closed at this moment on the shop's own clock, and until when. until is null for a shop that never closes, or never opens again as far as anybody has said.
export function openNow(p, now, zone) {
  const { date, time } = localParts(now, zone);
  if (!hasHours(p)) return isShutOn(p, date) ? { open: false, until: null } : null;
  const at = minutes(time), spans = [];
  for (let i = -1; i <= 8; i++) for (const [a, b] of open(p, next(date, i))) {
    const last = spans.at(-1), from = a + i * WHOLE, to = b + i * WHOLE;
    // Midnight is no closing time for a shop that opens again in the same minute.
    if (last && from <= last[1]) last[1] = Math.max(last[1], to); else spans.push([from, to]);
  }
  const say = (m) => ({ time: clock(m + 9 * WHOLE), days: Math.floor(m / WHOLE), date: next(date, Math.floor(m / WHOLE)) }), here = spans.find(([a, b]) => at >= a && at < b);
  if (here) return { open: true, until: here[1] >= 8 * WHOLE ? null : say(here[1]) };
  const then = spans.find(([a]) => a > at);
  if (then) return { open: false, until: say(then[0]) };
  // Closed for a longer time: the first day after it on which the shop opens.
  if (p.closed_from) { const back = next(p.closed_to || p.closed_from); for (let i = 0; i < 7; i++) { const d = next(back, i), first = open(p, d)[0]; if (d > date && first) return { open: false, until: { time: clock(first[0]), days: Math.round((Date.parse(d) - Date.parse(date)) / DAY), date: d } }; } }
  return { open: false, until: null };
}

// Days that follow each other with the same hours stand on one line: [[1, 5, hours], [6, 6, hours], [0, 0, null]]. The week starts on Monday.
export function week(p) {
  const out = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) { const last = out.at(-1), h = p.hours[d]; if (last && String(last[2]) === String(h)) last[1] = d; else out.push([d, d, h]); }
  return out;
}

// ---- The picture that a chat app shows when somebody shares the link of a shop without a photo: the shop's color with a woven pattern.
const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = table[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (name, data) => { const body = Buffer.concat([Buffer.from(name), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4); return out; };
const made = new Map();
export function card(color) {
  if (made.has(color)) return made.get(color);
  const W = 1200, H = 630, rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)), mix = (k, to) => rgb.map((v) => Math.round(v + (to - v) * k)), to = (rgb[0] * 3 + rgb[1] * 6 + rgb[2]) / 10 > 140 ? 0 : 255;
  const rows = Buffer.alloc((W + 1) * H), S = 60;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // Diamonds inside diamonds, as on woven cloth. The middle holds one large one.
    const d = Math.abs((x % S) - S / 2) + Math.abs((y + 15) % S - S / 2), big = Math.abs(x - W / 2) + Math.abs(y - H / 2);
    rows[y * (W + 1) + x + 1] = big < 90 ? 3 : big < 150 ? 0 : big < 180 ? 3 : big < 235 ? 0 : d < 7 ? 2 : d > 19 && d < 25 ? 1 : 0;
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 3;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from([...rgb, ...mix(0.13, to), ...mix(0.25, to), ...mix(0.85, to)])), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  if (made.size > 50) made.clear();
  made.set(color, png);
  return png;
}
