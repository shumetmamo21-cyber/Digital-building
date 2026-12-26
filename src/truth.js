// One truth for each thing. The page of a shop has its own hours, place and phone number, and the chat answers from the facts. This holds
// the two against each other. Plain code, never AI: what it can't tell for certain, it asks the owner.
import { clearFact } from './clear.js';
import { sha256 } from './crypto.js';
import { readDate, showDate } from './calendar.js';
import { even, showMinutes } from './clock.js';
import { SMALL, TEL, addFact, changeFact } from './facts.js';
import { aboutHours, sentences, weekIn } from './hours.js';
import { T, later, pageLang, withLang } from './i18n.js';
import { guessLang } from './lang.js';
import { cleanPhone } from './orders.js';
import { placesIn } from './places.js';
import { readyFor } from './ready.js';
import { hasHours, week } from './shop-page.js';
import { localParts } from './time.js';

const PAYING = /telebirr|m-?pesa|cbe\b|\bbank|account|iban|transfer|\bpay|ቴሌ ?ብር|ባንክ|ሂሳብ|ክፍያ|መክፈል|ይክፈሉ|baankii|herrega|kaffal/iu;
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const whole = (c) => (/[?？፧؟]/.test(c.topic) ? c.body : `${c.topic}\n${c.body}`), WEEK = later(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']), dayName = (d) => T(WEEK[d]);
// The hours in words that both the owner and the plain code can read.
export function sayWeek(p) {
  const all = week(p), open = all.filter(([, , h]) => h), shut = all.filter(([, , h]) => !h).flatMap(([a, b]) => { const out = []; for (let d = a; ; d = (d + 1) % 7) { out.push(d); if (d === b) return out; } }), at = (t) => showMinutes(mins(t));
  const span = ([a, b, h]) => { const days = a === 1 && b === 0 ? T('Every day') : a === b ? dayName(a) : T`${dayName(a)} to ${dayName(b)}`; return h[0] === h[1] ? T`${days}: open 24 hours` : T`${days}: ${at(h[0])} to ${at(h[1])}`; };
  return [...open.map((x) => `${span(x)}.`), ...shut.map((d) => `${T`Closed on ${dayName(d)}`}.`), p.break_from && `${T`Break from ${at(p.break_from)} to ${at(p.break_to)}`}.`].filter(Boolean).join(' ').replace(/\.(?= |$)/g, () => (pageLang() === 'am' ? '።' : '.'));
}

// ---- Hours
const asWeek = (p) => ({ days: p.hours.map((h) => (h ? h.map(mins) : null)), pause: p.break_from ? [mins(p.break_from), mins(p.break_to)] : null });
function holdWeek(w, p) {
  const mine = asWeek(p), named = w.days.some(Boolean), eq = (a, b) => String(a) === String(b); let unsure = w.odd || (!named && !w.rest);
  for (let d = 0; d < 7; d++) {
    const a = w.days[d], b = mine.days[d];
    if (a !== undefined) { if (!eq(a || '', b || '')) return 'differ'; } else if (w.rest && !named) { if (b && !eq(w.rest, b)) return 'differ'; if (!b) unsure = true; } else if (b && named) return 'differ';
  }
  if (!w.odd && !eq(w.pause || '', mine.pause || '')) return 'differ';
  return unsure ? 'unsure' : 'same';
}
// ---- Place
const FLOOR = [/\b(?:ground|1st|2nd|3rd|\d+th|first|second|third|fourth|fifth|sixth)(?= floor)/giu, /(?:ምድር|አንደኛ|ሁለተኛ|ሦስተኛ|ሶስተኛ|አራተኛ|አምስተኛ|\d+ ?ኛ)(?= ?ፎቅ)/gu, /(?<=darbii )(?:lafaa|\d+)/giu], ORDER = [['ground', 'ምድር', 'lafaa'], ['first', 'አንደኛ'], ['second', 'ሁለተኛ'], ['third', 'ሦስተኛ', 'ሶስተኛ'], ['fourth', 'አራተኛ'], ['fifth', 'አምስተኛ'], ['sixth']];
const floors = (s) => new Set(FLOOR.flatMap((re) => s.match(re) || []).map((w) => { const n = ORDER.findIndex((x) => x.includes(w.toLowerCase())); return n >= 0 ? n : parseInt(w, 10); }));
const wordsOf = (s) => new Set((even(s).toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}]+/gu) || []).filter((w) => !SMALL.has(w) && !/^(?:near|next|behind|opposite|front|our|shop|address|find|come|visit|located|location|road|street|building|አጠገብ|ፊት|ለፊት|ጀርባ|ህንፃ|ሕንፃ|መንገድ|bira|cinaa|fuula|dura|gamoo|karaa)$/.test(w)));
function holdPlace(said, mine) {
  const a = wordsOf(said), b = wordsOf(mine), hit = [...b].filter((w) => a.has(w)).length, apart = (x, y) => x.size > 0 && y.size > 0 && ![...x].some((v) => y.has(v));
  if (apart(floors(said), floors(mine)) || apart(placesIn(said), placesIn(mine))) return 'differ';
  return hit > 0 && hit >= Math.min(a.size, b.size) * 0.75 ? 'same' : 'unsure';
}

const kept = new Map();
// What the two say about each thing. `items` holds what the owner has to settle, and `hide` what the page leaves out until then.
export function truth(db, shop, p, now) {
  const none = { items: [], hide: new Set() }; if (!p) return none;
  const facts = db.all('SELECT * FROM facts WHERE shop_id=? AND kind_id IS NULL ORDER BY id', shop.id); if (!facts.length) return none;
  const today = localParts(now, shop.timezone).date, sign = sha256(JSON.stringify([facts.map((f) => [f.id, f.topic, f.body, f.clear]), p, shop.clock, shop.calendar, shop.timezone, shop.trade, today])), old = kept.get(shop.id); if (old?.sign === sign) return old.r;
  const r = work(shop, p, facts.map((f) => ({ f, c: clearFact(f, shop) })), today); if (kept.size > 2000) kept.clear(); kept.set(shop.id, { sign, r }); return r;
}
function work(shop, p, all, today) {
  const ready = readyFor(shop), of = (n) => ready.find((q) => q.key === `q${n}`), others = (n) => ready.filter((q) => !q.only && q.key !== `q${n}`), items = [];
  let agreed = {}; try { agreed = JSON.parse(p.agreed || '{}') || {}; } catch { /* read as nothing agreed */ }
  const topical = (n, { f }) => of(n).re.test(f.topic) || f.topic.toLowerCase() === of(n).topic.toLowerCase(), foreign = (n, x) => !topical(n, x) && others(n).some((q) => q.re.test(x.f.topic));
  // The same two texts were already looked at by the owner.
  const add = (what, state, list, more) => { const key = sha256(JSON.stringify([what, mineOf(p, what), list.map(({ f }) => [f.topic, f.body])])).slice(0, 16); if (state !== 'same' && agreed[what] !== key) items.push({ what, state, key, facts: list.map((x) => x.f), mine: mineOf(p, what), ...more }); };
  if (p.shown.includes('hours') && hasHours(p)) {
    const list = all.filter((x) => !foreign(0, x)).map((x) => ({ ...x, w: weekIn(whole(x.c).replace('\n', '. ')) })), told = (w) => w.days.some((d) => d !== undefined) || w.rest || w.pause || w.lone, has = list.filter((x) => told(x.w) && (topical(0, x) || x.w.days.some(Boolean) || x.w.lone || of(0).re.test(x.f.body))), use = has.length ? has : list.filter((x) => topical(0, x) && aboutHours(x.c.body));
    if (use.length) {
      const w = weekIn(use.map((x) => whole(x.c).replace('\n', '. ')).join('. ')), state = use.some((x) => x.c.open) ? 'unsure' : holdWeek(w, p), more = {};
      if (state !== 'same') {
        // What the page would say with the hours of the facts.
        const days = w.days.map((d, i) => (d === undefined ? (w.rest && !w.days.some(Boolean) && p.hours[i] ? w.rest : null) : d));
        if (!w.odd && days.some(Boolean) && !use.some((x) => x.c.open)) more.toPage = { ...p, hours: days.map((d) => (d ? d.map(clock) : null)), break_from: w.pause ? clock(w.pause[0]) : '', break_to: w.pause ? clock(w.pause[1]) : '' };
        const one = use.length === 1 && use[0], lang = one && (guessLang(one.f.body) || 'en');
        if (one && ['en', 'am', 'om'].includes(lang)) { const next = swap(one.f.body, (s) => aboutHours(clearFact({ id: 0, topic: '', body: s, updated_at: 1 }, shop).body), withLang(lang, () => sayWeek(p))), c = clearFact({ ...one.f, body: next, clear: null, id: `${one.f.id}n` }, shop); if (!c.open && holdWeek(weekIn(whole(c).replace('\n', '. ')), p) === 'same') more.toFact = next; }
      }
      add('hours', state, use, more);
    }
  }
  if (p.shown.includes('phone') && p.phone) {
    const tail = (n) => n.replace(/\D/g, '').slice(-9), found = all.flatMap((x) => (PAYING.test(x.f.topic) ? [] : sentences(x.f.body).filter((s) => !PAYING.test(s)).flatMap((s) => [...even(s).matchAll(TEL)].map((m) => ({ x, n: m[0].trim() })))));
    if (found.length) {
      const same = found.some((y) => tail(y.n) === tail(p.phone)), list = [...new Set(found.map((y) => y.x))], numbers = [...new Map(found.map((y) => [tail(y.n), y.n])).values()], more = {};
      if (!same && numbers.length === 1) { const n = cleanPhone(numbers[0], shop.timezone); if (n) more.toPage = { ...p, phone: n }; if (list.length === 1) more.toFact = list[0].f.body.replace(TEL, (m) => (tail(m) === tail(numbers[0]) ? p.phone : m)); if (more.toFact === list[0].f.body) delete more.toFact; }
      add('phone', same ? 'same' : list.some((x) => topical(5, x) || of(5).re.test(x.f.topic)) && numbers.length === 1 ? 'differ' : 'unsure', list, more);
    }
  }
  if (p.shown.includes('place') && p.place) {
    const top = all.filter((x) => topical(4, x)), list = top.length ? top : all.filter((x) => !foreign(4, x) && of(4).re.test(x.f.body));
    if (list.length) {
      const says = list.map((x) => holdPlace(x.f.body, p.place)), state = says.includes('differ') ? 'differ' : says.includes('same') ? 'same' : 'unsure', more = {};
      if (state !== 'same' && list.length === 1) { const b = list[0].f.body, spot = (s) => placesIn(s).size > 0 || floors(s).size > 0 || of(4).re.test(s) || [...wordsOf(p.place)].some((w) => wordsOf(s).has(w)); more.toFact = swap(b, spot, `${p.place.replace(/[.።\s]+$/u, '')}${/[\u1200-\u137f]/.test(p.place) ? '።' : '.'}`); if (b.length <= 200) more.toPage = { ...p, place: b }; }
      add('place', state, list, more);
    }
  }
  // A holiday on the page that the chat has not heard of.
  const last = p.closed_to || p.closed_from;
  if (p.shown.includes('hours') && p.closed_from && last >= today) {
    const knows = all.some((x) => { const d = x.c.days.flatMap((y) => y || []); return d.includes(p.closed_from) && d.includes(last); }), day = (d) => showDate(readDate(d)), am = shop.language === 'am' ? 'am' : shop.language === 'om' ? 'om' : 'en';
    if (!knows) { const next = withLang(am, () => ({ topic: T('Days when we are closed'), body: `${last === p.closed_from ? T`We are closed on ${day(last)}` : T`We are closed from ${day(p.closed_from)} to ${day(last)}`}${am === 'am' ? '።' : '.'}` })); add('away', 'differ', [], { newFact: next }); }
  }
  return { items, hide: new Set(items.map((x) => x.what).filter((w) => w !== 'away')) };
}
const mineOf = (p, what) => (what === 'hours' ? [p.hours, p.break_from, p.break_to] : what === 'away' ? [p.closed_from, p.closed_to] : p[what]);
// The sentences that speak of this thing become the new one. The rest of the fact stays.
function swap(body, about, next) {
  const parts = body.split(/(?<=[!?።\n])\s*|(?<=(?<![AP]\.?M|\d)\.)\s+|(?<=[AP]M\.)\s+/iu).filter((s) => s.trim()), at = parts.findIndex(about);
  if (parts.length < 2 || at < 0) return next;
  return parts.flatMap((s, i) => (i === at ? [next] : about(s) ? [] : [s.trim()])).join(' ');
}

// One press. Returns false when something was changed since the owner saw it.
export function settle(app, shop, { what, key, use }) {
  const { db } = app, p = app.pages.get(shop.id), item = truth(db, shop, p, app.now()).items.find((x) => x.what === what && x.key === key); if (!item) return false;
  let v = p;
  if (use === 'fact' && item.newFact) addFact(db, shop, item.newFact.topic, item.newFact.body, app.now());
  else if (use === 'fact' && item.toFact) changeFact(db, shop, item.facts[0], item.facts[0].topic, item.toFact, app.now());
  else if (use === 'page' && item.toPage) { v = item.toPage; app.pages.save(shop.id, v, app.now()); } else if (use !== 'both') return false;
  // The owner saw what both say from now on, so the same two are not asked about again.
  const left = truth(db, shop, app.pages.get(shop.id), app.now()).items.find((x) => x.what === what);
  if (left) app.pages.agree(shop.id, what, left.key);
  return true;
}
