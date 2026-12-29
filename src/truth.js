// One truth for each thing. The page of a shop has its own hours, place and phone number, and the chat answers from the facts. This holds
// the two against each other. Plain code, never AI: what it can't tell for certain, it asks the owner.
import { clearFact } from './clear.js';
import { sha256 } from './crypto.js';
import { AM_SHOW, MONTHS, OM_SHOW, dayNumber, readDate, showDate, toEthiopian } from './calendar.js';
import { even, showMinutes } from './clock.js';
import { SMALL, TEL, addFact, changeFact } from './facts.js';
import { OPEN, SHUT } from './claims.js';
import { moreThanHours, sentences, tellsHours, weekIn } from './hours.js';
import { T, later, pageLang, withLang } from './i18n.js';
import { guessLang } from './lang.js';
import { cleanPhone } from './orders.js';
import { placesIn } from './places.js';
import { readyFor } from './ready.js';
import { hasHours, week } from './shop-page.js';
import { localParts } from './time.js';

// The fact that says on which days the shop is closed, in the shop's own language.
export const AWAY = later('Days when we are closed');
export function awayFact(shop, from, last) {
  const to = shop.language === 'am' ? 'am' : shop.language === 'om' ? 'om' : 'en', day = (d) => showDate(readDate(d));
  return withLang(to, () => ({ topic: T('Days when we are closed'), body: `${last === from ? T`We are closed on ${day(last)}` : T`We are closed from ${day(from)} to ${day(last)}`}${to === 'am' ? '።' : '.'}` }));
}

const PAYING = /telebirr|m-?pesa|cbe\b|\bbank|account|iban|transfer|\bpay|money|deposit|\bsend\b|\bbirr\b|ቴሌ ?ብር|ባንክ|ሂሳብ|ክፍያ|መክፈል|ይክፈሉ|ገንዘብ|ቅድሚያ|ይላኩ|ላኩ|baankii|herrega|kaffal|qarshii|erga+/iu, CALLING = /\bcall|phone|\breach\b|contact|\bring\b|whats ?app|ስልክ|ይደውሉ|ደውሉ|bilbil/iu;
// What is said about something else than the shop's own hours and place, such as the kitchen, a delivery or a second branch.
const OTHER = /deliver|shipping|kitchen|breakfast|happy hour|\bdinner|lunch is |\bpool\b|\bgym\b|parking|online|website|\bcall\b|phone|branch|(?:second|other|new|old) (?:shop|store)|\bmusic\b|\blessons?\b|\bclass(?:es)?\b|\bcourses?\b|\border|reception|office|workshop|costs?\b|birr|ማድረስ|እናደርሳ|ቁርስ|ወጥ ቤት|ኩሽና|ትምህርት|ኮርስ|ይደውሉ|ስልክ|ቅርንጫፍ|ብር\b|geess|ciree|kushiina|barumsa|bilbil|damee|qarshii/iu;
const ITSELF = /\b(?:we|shop|store|salon|clinic|cafe|restaurant) (?:is |are |will be )?(?:also |always |only )?(?:open|closed?|work)|\bopening hours\b|^(?:open|closed)\b|ክፍት ነን|ክፍት ነው|እንከፍታለን|እንዘጋለን|እን[ሠሰ]ራለን|ዝግ ነ[ንው]|አን[ሠሰ]ራም|አንከፍትም|(?:banaa|cufaa) ?(?:dha|ta)|ni bann\p{L}*|hojjenna|hin (?:hojjenn|bann)/iu;
const HERE = /\b(?:we are|we're|shop is|store is|find us|come to us|located|our address)\b|የምንገኘው|እንገኛለን|ሱቃችን|አድራሻችን|argamna|argamti|nu argattu|suuqiin keenya|teessoon keenya/iu, GONE = /\bno longer\b|\bany ?more\b|\bmoved\b|\bold (?:shop|place|number|address)|\bdo(?:n't| not) call|\bnot (?:in|at)\b|\bformer|ተዛው|ከእንግዲህ|የቀድሞ|አይደለንም|አትደውሉ|jijjiirr|moofaa|duraan/iu;
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// "Sunday" above "We are closed." is one sentence.
const DAY_NAME = /(?:sun|mon|tues|wednes|thurs|fri|satur)day|እሁድ|እሑድ|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ዓርብ|አርብ|ቅዳሜ|dilbata|wiixata|kibxata|roobii|kamisa|jimaata|sanbata/iu, ASKS = /[?？፧؟]/, whole = (c) => (ASKS.test(c.topic) ? c.body : `${c.topic}${DAY_NAME.test(c.topic) && !DAY_NAME.test(sentences(c.body)[0] || '') ? ': ' : '. '}${c.body}`), WEEK = later(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']), dayName = (d) => T(WEEK[d]);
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
const wordsOf = (s) => new Set((even(s).toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}]+/gu) || []).filter((w) => !SMALL.has(w) && !/^(?:near|next|our|shop|address|find|come|visit|located|location|road|street|building|አጠገብ|ህንፃ|ሕንፃ|መንገድ|bira|cinaa|gamoo|karaa)$/.test(w)));
// "Behind" and "in front of" the same house are two places.
const SIDES = [/behind|ጀርባ|በስተጀርባ|duuba/iu, /in front|opposite|across|ፊት ለፊት|ለፊት|fuuldura|fulduraa?/iu, /next to|beside|አጠገብ|ጎን|cinaa|bira/iu], sides = (s) => new Set(SIDES.flatMap((re, i) => (re.test(s) ? [i] : []))), figures = (s) => new Set(even(s).match(/\d+/g) || []);
function holdPlace(said, mine) {
  const a = wordsOf(said), b = wordsOf(mine), hit = [...b].filter((w) => a.has(w)).length, apart = (x, y) => x.size > 0 && y.size > 0 && ![...x].some((v) => y.has(v));
  // "House 123, Kebele 05" and "House 321, Kebele 05": each has a number that the other doesn't.
  const both = (x, y) => [...x].some((v) => !y.has(v)) && [...y].some((v) => !x.has(v));
  if (GONE.test(said)) return 'unsure';
  if (apart(floors(said), floors(mine)) || apart(placesIn(said), placesIn(mine))) return 'differ';
  if (apart(sides(said), sides(mine)) || both(figures(said), figures(mine))) return 'unsure';
  return hit > 0 && hit >= Math.min(a.size, b.size) * 0.75 ? 'same' : 'unsure';
}
// Whether a sentence names this day, by the world's calendar or by the Ethiopian one.
function names(s, day) {
  const d = readDate(day), e = toEthiopian(d), low = s.toLowerCase(), has = (n) => new RegExp(`(?<!\\d)0?${n}(?!\\d)`).test(s);
  return (low.includes(MONTHS[d.m - 1].toLowerCase()) && has(d.d)) || ((s.includes(AM_SHOW[e.m - 1]) || low.includes(OM_SHOW[e.m - 1].toLowerCase())) && has(e.d));
}

const kept = new Map();
// What the two say about each thing. `items` holds what the owner has to settle, and `hide` what the page leaves out until then.
export function truth(db, shop, p, now) {
  const none = { items: [], hide: new Set() }; if (!p) return none;
  const facts = db.all('SELECT * FROM facts WHERE shop_id=? AND kind_id IS NULL ORDER BY id', shop.id); if (!facts.length) return none;
  const today = localParts(now, shop.timezone).date, sign = sha256(JSON.stringify([facts.map((f) => [f.id, f.topic, f.body, f.clear]), p, shop.clock, shop.calendar, shop.timezone, shop.trade, today])), old = kept.get(shop.id); if (old?.sign === sign) return old.r;
  const r = work(shop, p, facts.map((f) => ({ f, c: clearFact(f, shop) })), today); if (kept.size > 2000) kept.clear(); kept.set(shop.id, { sign, r }); return r;
}
const FEAST_ONLY = /holiday|feast|christmas|easter|በዓል|ayyaan/iu;
function work(shop, p, all, today) {
  const ready = readyFor(shop), of = (n) => ready.find((q) => q.key === `q${n}`), others = (n) => ready.filter((q) => !q.only && q.key !== `q${n}`), items = [];
  let agreed = {}; try { agreed = JSON.parse(p.agreed || '{}') || {}; } catch { /* read as nothing agreed */ }
  const topical = (n, { f }) => of(n).re.test(f.topic) || f.topic.toLowerCase() === of(n).topic.toLowerCase(), foreign = (n, x) => !topical(n, x) && others(n).some((q) => q.re.test(x.f.topic));
  // The same two texts were already looked at by the owner. What the times in them mean is a part of it.
  const add = (what, state, list, more) => { const key = sha256(JSON.stringify([what, mineOf(p, what), list.map(({ f, c }) => [f.topic, f.body, c.body, f.clear || ''])])).slice(0, 16); if (state !== 'same' && agreed[what] !== key) items.push({ what, state, key, facts: list.map((x) => x.f), mine: mineOf(p, what), ...more }); };
  if (p.shown.includes('hours') && hasHours(p)) {
    // Only what speaks of the shop's own hours counts: a fact with that subject, or a sentence such as "We are closed on Sunday".
    // "Every day 8 AM to 8 PM, women only on Tuesday": the part before the comma tells the hours.
    const head = (s) => { const part = s.split(/[,፣(]/u)[0]; return part !== s && tellsHours(part) && !moreThanHours(part) ? part : ''; };
    const own = (x) => sentences(whole(x.c)).filter((s) => !OTHER.test(s)).map((s) => (ITSELF.test(s) || (topical(0, x) && !moreThanHours(s)) ? s : topical(0, x) ? head(s) : '')).filter(Boolean), told = (w) => w.days.some((d) => d !== undefined) || w.rest || w.pause || w.lone || w.odd;
    const list = all.filter((x) => !foreign(0, x) && !OTHER.test(x.f.topic)).map((x) => { const said = own(x), text = said.join('. '); return { ...x, said, text, w: weekIn(text), murky: topical(0, x) && sentences(x.c.body).some((s) => OTHER.test(s) && SHUT.test(s) && /\d/.test(s)) }; });
    const main = list.filter((x) => topical(0, x)), use = list.filter((x) => told(x.w) || x.murky || (topical(0, x) && !FEAST_ONLY.test(x.f.topic) && !x.c.days.some((d) => d)));
    if (use.length) {
      const w = weekIn(use.map((x) => x.text).join('. ')), asks = use.some((x) => ASKS.test(x.f.topic) && DAY_NAME.test(x.f.topic)), open = use.some((x) => x.c.open || x.murky), held = holdWeek(w, p), state = open || asks ? (held === 'differ' && !open ? 'differ' : 'unsure') : held, more = {};
      if (state !== 'same') {
        // What the page would say with the hours of the facts.
        const days = w.days.map((d, i) => (d === undefined ? (w.rest && !w.days.some(Boolean) && p.hours[i] ? w.rest : null) : d));
        if (!w.odd && days.some(Boolean) && !open && !asks && !use.some((x) => MONTHS.some((m) => x.text.includes(m)))) more.toPage = { ...p, hours: days.map((d) => (d ? d.map(clock) : null)), break_from: w.pause ? clock(w.pause[0]) : '', break_to: w.pause ? clock(w.pause[1]) : '' };
        const one = use.length === 1 && main.length === 1 && use[0], lang = one && (guessLang(one.f.body) || 'en');
        // Only the sentences that tell the hours are written anew. When one of them holds something else too, the owner writes it.
        const isHours = (s) => { const c = clearFact({ id: 0, topic: '', body: s, updated_at: 1 }, shop).body; return tellsHours(c) && !moreThanHours(c) && !OTHER.test(c) && !FEAST_ONLY.test(c) && !MONTHS.some((m) => c.includes(m)); };
        const extra = (s) => { const c = clearFact({ id: 0, topic: '', body: s, updated_at: 1 }, shop).body; return tellsHours(c) && !OTHER.test(c) && (ITSELF.test(c) || head(c)) && !isHours(s); };
        if (one && !asks && !w.odd && !sentences(one.f.body).some(extra) && ['en', 'am', 'om'].includes(lang)) { const next = swap(one.f.body, isHours, withLang(lang, () => sayWeek(p))), c = next && clearFact({ ...one.f, body: next, clear: null, id: `${one.f.id}n` }, shop); if (c && !c.open && holdWeek(weekIn(own({ ...one, c }).join('. ')), p) === 'same') more.toFact = next; }
      }
      add('hours', state, use, more);
    }
  }
  if (p.shown.includes('phone') && p.phone) {
    // A number that money is sent to, or that belongs to one worker, is not the shop's number, and is never put in the place of it.
    const tail = (n) => n.replace(/\D/g, '').slice(-9), numbersOf = (s) => [...even(s).matchAll(TEL), ...even(s).matchAll(/(?<![\d+.,] ?)[79](?:[ -]?\d){8}(?![\d.,]*\d)/g)].map((m) => m[0].trim()), reach = (x) => topical(5, x) && !PAYING.test(`${x.f.topic}\n${x.f.body}`);
    const found = all.flatMap((x) => sentences(x.f.body.replace(/\n/g, '. ')).flatMap((s) => (reach(x) || (CALLING.test(PAYING.test(s) ? s : `${x.f.topic} ${s}`) && !/\b(?:our|the) (?:technician|driver|nurse|doctor|cook|teacher)/iu.test(s)) ? numbersOf(s).map((n) => ({ x, n, gone: GONE.test(s) })) : [])));
    if (found.length) {
      const live = found.filter((y) => !y.gone), same = live.some((y) => tail(y.n) === tail(p.phone)), list = [...new Set(found.map((y) => y.x))], numbers = [...new Map(live.map((y) => [tail(y.n), y.n])).values()], more = {}, sure = list.length === 1 && reach(list[0]) && numbers.length === 1 && live.length === found.length;
      if (!same && sure) { const n = cleanPhone(numbers[0], shop.timezone); if (n) more.toPage = { ...p, phone: n }; const next = /^\s*\(?\s*\p{L}/u.test(list[0].f.body.slice(list[0].f.body.indexOf(numbers[0]) + numbers[0].length).split(/[.\n።]/u)[0]) ? list[0].f.body : list[0].f.body.replace(TEL, (m) => (tail(m) === tail(numbers[0]) ? p.phone : m)); if (next !== list[0].f.body) more.toFact = next; }
      add('phone', same ? 'same' : sure ? 'differ' : 'unsure', list, more);
    }
  }
  if (p.shown.includes('place') && p.place) {
    const own = (x) => sentences(x.f.body.replace(/\n/g, '. ')).filter((s) => !OTHER.test(s) && (topical(4, x) || HERE.test(s))), list = all.filter((x) => !foreign(4, x) && !OTHER.test(x.f.topic)).map((x) => ({ ...x, said: own(x) })).filter((x) => x.said.length > 0);
    if (list.length) {
      const says = list.map((x) => holdPlace(x.said.join('. '), p.place)), state = says.includes('differ') ? 'differ' : says.includes('unsure') && !(says.includes('same') && list.length > 1) ? 'unsure' : 'same', more = {};
      if (state !== 'same' && list.length === 1 && topical(4, list[0]) && !GONE.test(list[0].f.body)) { const b = list[0].f.body, spot = (s) => !OTHER.test(s) && (HERE.test(s) || placesIn(s).size > 0 || floors(s).size > 0 || [...wordsOf(p.place)].some((w) => wordsOf(s).has(w))); more.toFact = (sentences(b).filter((s) => !OTHER.test(s)).length > 1 ? '' : swap(b, spot, `${p.place.replace(/[.።\s]+$/u, '')}${/[\u1200-\u137f]/.test(p.place) ? '።' : '.'}`)) || undefined; const text = list[0].said.join('. '); if (text.length <= 200 && !GONE.test(text)) more.toPage = { ...p, place: b.length <= 200 && list[0].said.length === sentences(b).length ? b : text }; }
      add('place', state, list, more);
    }
  }
  // A holiday on the page that the chat has not heard of.
  const last = p.closed_to || p.closed_from;
  if (p.shown.includes('hours') && p.closed_from && last >= today) {
    const [from, to] = [p.closed_from, last].map((d) => dayNumber(readDate(d))), hears = (x) => x.c.days.flatMap((y) => y || []).map((d) => dayNumber(readDate(d)));
    // The fact has to say "closed" beside these days. "We are open on December 25" says the opposite.
    const at = all.flatMap((x) => { const d = hears(x), over = d.length > 0 && Math.min(...d) <= from && Math.max(...d) >= to, s = [...sentences(x.c.body), ...sentences(x.f.body)].filter((y) => over || (names(y, p.closed_from) && names(y, last))); return s.map((y) => ({ x, shut: SHUT.test(y) || /ዝግ|አን[ሠሰ]ራም|cufaa/u.test(y), open: OPEN.test(y) && !SHUT.test(y) })); });
    const till = all.some(({ f, c }) => [...sentences(c.body), ...sentences(f.body)].some((y) => (SHUT.test(y) || /\baway\b|ዝግ|አን[ሠሰ]ራም|cufaa/u.test(y)) && names(y, last) && (names(y, p.closed_from) || /until|till|እስከ|hanga/iu.test(y))));
    const knows = till || at.some((y) => y.shut), against = at.find((y) => y.open);
    if (!knows && against) add('away', 'differ', [against.x], {});
    else if (!knows) add('away', 'differ', [], { newFact: awayFact(shop, p.closed_from, last) });
  }
  return { items, hide: new Set(items.map((x) => x.what).filter((w) => w !== 'away')) };
}
const mineOf = (p, what) => (what === 'hours' ? [p.hours, p.break_from, p.break_to] : what === 'away' ? [p.closed_from, p.closed_to] : p[what]);
// The sentences that speak of this thing become the new one. The rest of the fact stays, word for word. Returns '' when nothing can be told apart.
function swap(body, about, next) {
  const parts = body.split(/(?<=[!?።;፤\n])\s*|(?<=(?<![AP]\.?M|\d)\.)\s+|(?<=[AP]M\.)\s+|(?<=\d\.)\s+(?=\p{Lu})/iu).filter((s) => s.trim()), at = parts.findIndex(about);
  if (parts.length < 2) return about(body) ? next : '';
  return at < 0 ? '' : parts.flatMap((s, i) => (i === at ? [next] : about(s) ? [] : [s.trim().replace(/[;፤]$/u, '.')])).join(' ');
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
