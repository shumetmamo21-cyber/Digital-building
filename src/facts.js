// Saving facts, and finding the ones that need the owner's eye: a time that is not clear, two that disagree, one that is out of date.
import { oneMark } from './digits.js';
import { choices, clearFact, keep, withClock } from './clear.js';
import { dayNumber, readDate, readDates } from './calendar.js';
import { even, readTimes } from './clock.js';
import { amounts } from './meaning.js';
import { weekIn } from './hours.js';
import { placesIn } from './places.js';
import { everyQuestion } from './ready.js';
import { localParts } from './time.js';

const DAY = 86400000;
// A customer's own words can become the subject of a fact, and must not count as something that the shop says. A question never does.
export const asked = (topic) => (/[?？፧؟]/.test(topic) ? topic : `${topic.slice(0, 119)}?`);
export function addFact(db, shop, topic, body, now) {
  const id = Number(db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,?)', shop.id, topic, body, now, now).lastInsertRowid);
  store(db, shop, id);
  return id;
}
export function changeFact(db, shop, old, topic, body, now) {
  db.run('UPDATE facts SET topic=?, body=?, updated_at=?, checked_at=NULL, clear=? WHERE id=?', topic, body, now, body === old.body ? old.clear : null, old.id);
  store(db, shop, old.id);
}
// Keeps what the times and dates mean, once that is certain.
function store(db, shop, id) {
  const f = db.get('SELECT * FROM facts WHERE id=?', id), c = clearFact(f, db.get('SELECT * FROM shops WHERE id=?', shop.id));
  if (!f.clear && !c.open && (c.asks.times.length || c.asks.dates.length)) db.run('UPDATE facts SET clear=? WHERE id=?', keep(c), id);
}
// The owner said what is meant. The clock and the calendar they use are remembered, so the same question is not asked for each fact.
export function chooseReading(db, shop, f, picked, again = false) {
  const c = clearFact(f, shop), hit = choices(f, shop, again).find((x) => JSON.stringify([x.minutes, x.days]) === picked);
  if (!hit) return false;
  db.tx(() => {
    db.run('UPDATE facts SET clear=? WHERE id=?', keep(c, hit.minutes, hit.days), f.id);
    if (hit.clock) db.run('UPDATE shops SET clock=? WHERE id=?', withClock(db.get('SELECT * FROM shops WHERE id=?', shop.id), `${f.topic}\n${f.body}`, hit.clock), shop.id);
    if (hit.calendar) db.run('UPDATE shops SET calendar=? WHERE id=?', hit.calendar, shop.id);
    for (const x of db.all('SELECT id FROM facts WHERE shop_id=? AND clear IS NULL', shop.id)) store(db, shop, x.id);
  });
  return true;
}
export const clearAll = (facts, shop) => facts.map((f) => clearFact(f, shop));

// ---- Two facts that disagree
export const SMALL = new Set('the a an is are was we our you your it its in on at to of for and or with from by be can this that per each costs cost price prices only now just also takes take there have has will do does ነው ነን ናቸው ብር እና ወይም በ ከ እስከ ዋጋ ዋጋው birr br etb usd dollars qarshii fi kan dha irraa hanga gatii el la los las de en un una es son le les des du et est der die das und ist sind am pm'.split(' '));
const LASTS = /(?<![\d.,:])(\d{1,3})(?:\s*(?:-|–|to|እስከ|hanga|bis|à|a)\s*(\d{1,3}))?\s*(?:(?:working|business)\s+)?(minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|ደቂቃ|ሰዓታት|ቀናት|ቀን|ሳምንት|ወር|ዓመት|daqiiqaa|guyyaa|torban|ji'a|tage?|wochen?|jours?|días?|dias?)(?![\p{L}])/giu; export const TEL = /(?<![\d.,:])(?:\+\s?\d|0\d)(?:[\s().-]{0,2}\d){6,}(?!\d)/g;
const DAYS = /sunday|monday|tuesday|wednesday|thursday|friday|saturday|እሁድ|እሑድ|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ዓርብ|አርብ|ቅዳሜ|dilbata|wiixata|kibxata|roobii|kamisa|jimaata|sanbata/giu, OPEN = /\bopen\b|ክፍት|banaa|abiert|ouvert|abert|geöffnet|مفتوح/iu, SHUT = /\bclosed\b|ዝግ|cufaa|cerrad|fermé|fechad|geschlossen|مغلق/iu, ALL_DAYS = /every day|7 days|seven days|daily|በየቀኑ|ሁሌም|guyyaa hunda|todos los días|tous les jours|täglich/iu;
const FREE = /(?<![\p{L}-])free(?![\p{L}-])|no charge|ነፃ|ነጻ|bilisa|gratis|gratuit|kostenlos|مجان/iu, ONLY = /\b(?:over|above|from|more than|orders? of|minimum)\b|በላይ|ol\b|más de|plus de|ab \d/iu;
// What a fact is about, and what it says about it. "A small pot costs 450 birr" is about "small pot" and says 450.
// The fact of a product is about its name and unit, and says its price. The words that plain code puts around them are no part of the subject.
const SOLD = /^It costs (.+?)(?: per ([^.]{1,20}))?\. It is available\.|^It is sold out right now\. The price is (.+?)(?: per ([^.]{1,20}))?\.(?= |$)/;
const ofProduct = (f, c) => { const m = SOLD.exec(f.body); return [{ topic: f.topic, body: m?.[2] || m?.[4] || '' }, { body: m?.[2] || m?.[4] || '', minutes: [], may: [] }, m ? amounts(m[1] || m[3]).map((x) => ({ ...x, at: 0, end: 0 })) : []]; };
function parts(f, c, money) {
  const said = { m: new Set(), p: new Set(), t: new Set(), d: new Set(), l: new Set(), tel: new Set() }, spans = [];
  for (const x of money) { said[x.kind].add(x.v); spans.push([x.at, x.end]); }
  const s = even(c.body);
  if (FREE.test(s)) said.m.add(0);
  for (const m of s.matchAll(TEL)) { said.tel.add(m[0].replace(/\D/g, '').slice(-9)); spans.push([m.index, m.index + m[0].length]); }
  for (const m of s.matchAll(LASTS)) { said.l.add(`${m[1]}-${m[2] || ''}${m[3].slice(0, 3).toLowerCase()}`); spans.push([m.index, m.index + m[0].length]); }
  for (const x of readTimes(s)) spans.push([x.at, x.end]);
  for (const x of [...c.minutes.filter((m) => m !== null && m >= 0), ...c.may]) said.t.add(x);
  for (const x of readDates(s)) { spans.push([x.at, x.end]); if (x.name === 'world') said.d.add(`${x.m}-${x.days}`); }
  const rest = s.split(''); for (const [a, b] of spans) for (let i = a; i < b; i++) rest[i] = ' ';
  const all = `${/[?？፧؟]/.test(f.topic) ? '' : f.topic} ${rest.join('')}`.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}]+|\d+(?:[.,]\d+)?/gu) || [], trim = (w) => (/^[a-z]{3,}s$/.test(w) ? w.slice(0, -1) : w), full = new Set(all.map(trim)), key = new Set([...full].filter((w) => !SMALL.has(w) && !/^(?:free|charge|ነፃ|ነጻ|gratis|bilisa)$/.test(w)));
  return { said, about: key.size ? key : full, only: ONLY.test(s) && said.m.has(0) };
}
// Two days off are two days off. Only a beginning or an end can be said wrongly.
const ENDS = /\b(?:ends?|until|till|starts?|begins?|from|valid|bis|hasta|jusqu|até|hanga)(?!\p{L})|እስከ|ጀምሮ/iu;
const equal = (a, b) => a.size === b.size && [...a].every((x) => b.has(x)), apart = (a, b) => a.size > 0 && b.size > 0 && ![...a].some((x) => b.has(x)), within = (a, b) => [...a].every((x) => b.has(x));
// 'sure' when both are about the very same thing and say one different thing about it. Then no customer is told either of them.
// 'maybe' when one is about a part of the other, such as delivery and delivery in Bole. The owner sees it, and the chat goes on.
export function disagree(f, g, onlySure = false) {
  const a = f.parts, b = g.parts, kinds = Object.keys(a.said), other = kinds.filter((k) => a.said[k].size && b.said[k].size && !equal(a.said[k], b.said[k]));
  if (a.only !== b.only) return '';
  // Two products of the same shop are two things. Only the very same name twice is worth a look.
  if (f.kind_id && g.kind_id) onlySure = true;
  if (equal(a.about, b.about) && other.length === 1 && (other[0] !== 'd' || (ENDS.test(f.body) && ENDS.test(g.body))) && a.said[other[0]].size === b.said[other[0]].size) return 'sure';
  if (onlySure) return '';
  const near = within(a.about, b.about) || within(b.about, a.about), differ = [...a.about, ...b.about].some((w) => /^\d|^(?:x{0,2}[sl]|m)$/.test(w) && a.about.has(w) !== b.about.has(w));
  if (near && !differ && other.length === 1 && other[0] !== 'd' && other.some((k) => apart(a.said[k], b.said[k]))) return 'maybe';
  const day = [...f.dayNames].some((d) => g.dayNames.has(d)), opens = (x) => OPEN.test(x.body) && !SHUT.test(x.body), shuts = (x) => SHUT.test(x.body) && !OPEN.test(x.body);
  const topical = [...a.about].filter((w) => b.about.has(w)).length > 0 || norm(f.topic) === norm(g.topic);
  return topical && [[f, g], [g, f]].some(([x, y]) => opens(x) && shuts(y) && (day || (ALL_DAYS.test(x.body) && y.dayNames.size > 0 && !y.parts.said.d.size))) ? 'maybe' : '';
}
// Two facts about one matter in other words, such as "Delivery costs 150 birr" and "We bring it to your door for 200 birr". Plain code can't be
// sure that both mean the same, so this is only ever a question to the owner.
const MATTERS = new Map(), matters = () => { if (!MATTERS.size) for (const q of everyQuestion()) if (!q.only && !['q3', 'q4', 'q5'].includes(q.key)) MATTERS.set(q.key, q.re); return MATTERS; };
const BRINGS = /\bbring|(?:to|at) your (?:door|home|place|house|address)|\bsend\b|\bcourier\b|motorbike|እናመጣ|እናደርስ|ቤትዎ ድረስ|ቤት ድረስ|mana keessan(?:itti)?|isiniif (?:fidna|geessina)|a domicilio|à domicile|nach hause|em casa/iu;
const APART = [/outside|other (?:cit|town|region)|countryside|abroad|ከ(?:ተማ|አዲስ አበባ) ውጭ|ክልል|magaalaa(?:n)? ala|naannoo/iu, /express|same.day|urgent|\bfast\b|ፈጣን|በዕለቱ|ariifach|guyyuma/iu, /\bweekend|sunday|saturday|holiday|\bnight/iu, /\b(?:small|large|big|heavy|extra)\b|ትንሽ|ትልቅ|xiqq|guddaa/iu, /\bper (?:km|kilo|item|piece)|በኪሎ/iu, /children|students?|adults?|\bmen|women|ልጆች|ተማሪ|ሴት|ወንድ/iu];
// Hours of the summer and of the winter are two things.
const KINDS_OF = [/refund|money back|ገንዘብ (?:ይመለ|መመለ)|maallaq\p{L}* deebi/iu, /\bgifts?\b|wrapp?|ስጦታ|kennaa/iu, /pick ?up|bring it back|collect/iu, /school|office|hotel|compan(?:y|ies)|ትምህርት ቤት|ድርጅት/iu, /free|ነጻ|ነፃ|bilisa|tola/iu];
const ELSE = /kitchen|breakfast|\bpool\b|\bgym\b|parking|online|branch|(?:second|other|new|old) (?:shop|store)|reception|office|workshop|lunch|dinner|ወጥ ቤት|ኩሽና|ቁርስ|ቅርንጫፍ|kushiina|ciree|damee/iu;
const SEASON = /summer|winter|ramad[ah]n|\bseason|\bfrom (?:january|february|march|april|may|june|july|august|september|october|november|december)\b|fasting|\blent\b|holiday|festival|ክረምት|በጋ|ጾም|ረመዳን|በዓል|ganna\b|bona\b|ayyaan|sooma/iu;
function matterOf(f, c) {
  const say = `${f.topic}\n${c.body}`, hit = (s) => [...matters()].filter(([, re]) => re.test(s)).map(([k]) => k), top = hit(f.topic), keys = new Set(top.length ? top : hit(c.body).filter((k) => /^q\d$/.test(k))); if (BRINGS.test(say)) keys.add('q1');
  // The rest is read only when another fact speaks of the same matter, because it takes a moment and a shop may have hundreds of facts.
  const once = (read) => { let v; return () => (v ??= { v: read() }).v; };
  const lazy = { what: once(() => KINDS_OF.map((re) => +re.test(say)).join('')), elsewhere: once(() => ELSE.exec(say)?.[0].toLowerCase() || ''), season: once(() => SEASON.exec(say)?.[0].toLowerCase() || ''), places: once(() => placesIn(say)), apart: once(() => APART.map((re) => re.test(say))), week: once(() => (keys.has('q0') ? weekIn(say.replace('\n', '. ')) : null)) };
  return Object.defineProperties({ keys }, Object.fromEntries(Object.entries(lazy).map(([k, get]) => [k, { get }])));
}
function otherWords(f, g) {
  const a = f.matter, b = g.matter, both = [...a.keys].filter((k) => b.keys.has(k)); if (!both.length || a.season !== b.season) return false;
  // The kitchen, the pool and the second shop have hours of their own.
  if (both.includes('q0') && a.elsewhere === b.elsewhere && a.week && b.week && !a.week.odd && !b.week.odd) { const of = (w, d) => (w.days[d] === undefined ? (w.days.some(Boolean) ? undefined : w.rest || undefined) : w.days[d]); for (let d = 0; d < 7; d++) { const x = of(a.week, d), y = of(b.week, d); if (x !== undefined && y !== undefined && String(x) !== String(y)) return true; } }
  // How long somebody may bring a thing back, and how long the money takes, are two things. So are a pickup and a delivery.
  if (a.what !== b.what) return false;
  if (!both.some((k) => k !== 'q0') || (a.places.size && b.places.size && ![...a.places].some((p) => b.places.has(p))) || a.apart.some((x, i) => x !== b.apart[i])) return false;
  const p = f.parts, q = g.parts; if (p.only || q.only) return false;
  return ['m', 'p', 'l'].some((k) => p.said[k].size === 1 && q.said[k].size === 1 && !equal(p.said[k], q.said[k]) && (k !== 'l' || [...p.said.l][0].replace(/^[\d-]+/, '') === [...q.said.l][0].replace(/^[\d-]+/, '')));
}
const norm = (s) => oneMark(s).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const NOW_ONLY = [[/\b(?:today|tonight|tomorrow)\b|ዛሬ|ነገ |har'a|\bboru\b|\bhoy\b|aujourd'hui|\bhoje\b|\bheute\b|اليوم/iu, 2], [/\bthis (?:week|weekend)\b|በዚህ ሳምንት|torban kana|esta semana|cette semaine|diese woche|هذا الأسبوع/iu, 7], [/\bthis month\b|በዚህ ወር|ji'a kana|este mes|ce mois|este mês|diesen monat|هذا الشهر/iu, 31]];

// Reading a fact takes a moment, and this is asked before every answer. So each fact is read once, until it changes.
const seenFacts = new WeakMap();
function readOnce(f, c) {
  if (!seenFacts.has(c)) { const p = f.kind_id ? parts(...ofProduct(f, c)) : parts(f, c, amounts(c.body)); seenFacts.set(c, { parts: p, key: [...p.about].sort().join(' '), dayNames: new Set(c.body.toLowerCase().match(DAYS) || []) }); }
  return seenFacts.get(c);
}
const matterFor = (f, c) => { const kept = readOnce(f, c); return (kept.matter ??= matterOf(f, c)); };
// Everything the owner should look at. `today` is a day on the shop's own clock.
export function lookAt(db, shop, now) {
  const rows = db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY id', shop.id), out = { unclear: [], pairs: [], old: [] };
  if (!rows.length) return { ...out, n: 0 };
  const today = dayNumber(readDate(localParts(now, shop.timezone).date)), fresh = Math.max(...rows.map((f) => f.updated_at));
  const all = rows.map((f) => {
    const c = clearFact(f, shop), read = readOnce(f, c);
    if (c.open) out.unclear.push({ fact: f, choices: choices(f, shop) });
    const last = c.days.flatMap((d) => d || []).map((d) => dayNumber(readDate(d))), end = last.length ? Math.max(...last) : null, seen = Math.max(f.updated_at, f.checked_at || 0);
    const age = (now - seen) / DAY, now1 = NOW_ONLY.find(([re, n]) => re.test(oneMark(f.body)) && age > n);
    if (end !== null && end < today && !((f.checked_at || 0) / DAY > end - 2440588 + 1)) out.old.push({ fact: f, why: 'date' }); else if (now1) out.old.push({ fact: f, why: 'words' });
    return { ...f, ...read };
  });
  const said = new Map(db.all('SELECT p.* FROM pairs p JOIN facts f ON f.id=p.a WHERE f.shop_id=?', shop.id).map((p) => [`${p.a} ${p.b}`, p])), byId = new Map(all.map((f) => [f.id, f]));
  const tried = new Set(), once = (f, g) => { const k = f.id < g.id ? `${f.id} ${g.id}` : `${g.id} ${f.id}`; return !tried.has(k) && tried.add(k); };
  const done = new Set(), add = (a, b, how) => { const [x, y] = a.id < b.id ? [a, b] : [b, a], k = `${x.id} ${y.id}`; if (done.has(k)) return; done.add(k); const p = said.get(k); if (p?.ok_at && p.ok_at >= Math.max(x.updated_at, y.updated_at)) return; out.pairs.push(Object.assign([x, y], { how })); };
  const same = new Map(), index = new Map(), put = (map, k, f) => (map.has(k) ? map.get(k).push(f) : map.set(k, [f]));
  for (const f of all) put(same, f.key, f);
  for (const list of same.values()) for (let i = 0; i < Math.min(list.length, 100); i++) for (let j = i + 1; j < Math.min(list.length, 100); j++) if (disagree(list[i], list[j], true) === 'sure') add(list[i], list[j], 'sure');
  // Only facts that share a word of their subject are held against each other, so many facts take no long time.
  for (const f of all) for (const w of new Set(norm(f.topic).split(' ').filter((x) => x.length > 1))) put(index, w, f);
  for (const list of index.values()) if (list.length > 1 && list.length <= 60) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (once(list[i], list[j]) && disagree(list[i], list[j])) add(list[i], list[j], 'maybe');
  // One matter in other words. Each pair is looked at once, and many facts on one matter are more than a slip.
  const own = all.filter((f) => !f.kind_id), byMatter = new Map(); for (const f of own) for (const k of (f.matter = matterFor(f, clearFact(f, shop))).keys) put(byMatter, k, f);
  for (const list of byMatter.values()) if (list.length > 1 && list.length <= 30) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (otherWords(list[i], list[j])) add(list[i], list[j], 'maybe');
  for (const p of said.values()) if (p.by_ai && p.at >= Math.max(byId.get(p.a)?.updated_at ?? Infinity, byId.get(p.b)?.updated_at ?? Infinity) - 1 && byId.has(p.b)) add(byId.get(p.a), byId.get(p.b), 'ai');
  out.pairs = out.pairs.slice(0, 20);
  return { ...out, fresh, n: out.unclear.length + out.pairs.length + out.old.length };
}
// The two facts that stand against each other behind an answer, until the owner has said which one is right. Only what plain code
// finds counts here: if the AI's own word counted, a visitor could talk it into silencing a shop.
export function clash(db, shop, rows, ids) {
  const all = rows.map((f) => ({ f, read: readOnce(f, clearFact(f, shop)) }));
  for (const a of all.filter((x) => ids.includes(x.f.id))) for (const b of all) {
    if (a === b || a.read.key !== b.read.key || disagree({ ...a.f, ...a.read }, { ...b.f, ...b.read }, true) !== 'sure') continue;
    const [x, y] = a.f.id < b.f.id ? [a.f, b.f] : [b.f, a.f], p = db.get('SELECT ok_at FROM pairs WHERE a=? AND b=?', x.id, y.id);
    if (!(p?.ok_at >= Math.max(x.updated_at, y.updated_at))) return [x, y];
  }
  return null;
}
// Products that these facts are about without being the product's own fact, such as an older line that names the same thing.
export function sameThing(db, shop, rows, ids) {
  const all = rows.map((f) => ({ f, key: readOnce(f, clearFact(f, shop)).key })), keys = new Set(all.filter((x) => ids.includes(x.f.id)).map((x) => x.key));
  return all.filter((x) => x.f.kind_id && keys.has(x.key)).map((x) => x.f);
}
// The AI saw while answering that these facts say different things.
export function notePair(db, ids, now) {
  const [a, b] = [...new Set(ids)].sort((x, y) => x - y);
  if (a && b) db.run('INSERT INTO pairs(a,b,by_ai,at) VALUES(?,?,1,?) ON CONFLICT(a,b) DO UPDATE SET by_ai=1, at=excluded.at', a, b, now);
}
