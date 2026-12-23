// Saving facts, and finding the ones that need the owner's eye: a time that is not clear, two that disagree, one that is out of date.
import { choices, clearFact, keep } from './clear.js';
import { dayNumber, readDate } from './calendar.js';
import { amounts } from './meaning.js';
import { localParts } from './time.js';

const DAY = 86400000;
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
    if (hit.clock) db.run('UPDATE shops SET clock=? WHERE id=?', hit.clock, shop.id);
    if (hit.calendar) db.run('UPDATE shops SET calendar=? WHERE id=?', hit.calendar, shop.id);
    for (const x of db.all('SELECT id FROM facts WHERE shop_id=? AND clear IS NULL', shop.id)) store(db, shop, x.id);
  });
  return true;
}
export const clearAll = (facts, shop) => facts.map((f) => clearFact(f, shop));

// ---- Two facts that disagree
const SMALL = new Set('the a an is are we our you your it in on at to of for and or with from by be can this that per each costs cost price ነው ነን ናቸው ብር እና ወይም በ ከ birr br etb usd dollars qarshii fi kan dha el la los las de en un una es le les des du et est der die das und ist'.split(' '));
const words = (s) => new Set(s.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}]+/gu)?.filter((w) => w.length > 1 && !SMALL.has(w)) || []);
const share = (a, b) => { const small = a.size <= b.size ? a : b, big = small === a ? b : a; return small.size ? [...small].filter((w) => big.has(w)).length / small.size : 0; };
const apart = (a, b) => a.size && b.size && ![...a].some((x) => b.has(x));
const DAYS = /sunday|monday|tuesday|wednesday|thursday|friday|saturday|እሁድ|እሑድ|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ዓርብ|አርብ|ቅዳሜ|dilbata|wiixata|kibxata|roobii|kamisa|jimaata|sanbata/giu, OPEN = /\bopen\b|ክፍት|banaa|abiert|ouvert|abert|geöffnet|مفتوح/iu, SHUT = /\bclosed\b|ዝግ|cufaa|cerrad|fermé|fechad|geschlossen|مغلق/iu;
export function disagree(f, g) {
  const same = norm(f.topic) === norm(g.topic), near = share(f.words, g.words);
  if (near < (same ? 0.5 : 0.8)) return false;
  if (apart(f.money, g.money) || apart(f.off, g.off) || apart(f.times, g.times)) return true;
  const day = [...f.dayNames].some((d) => g.dayNames.has(d));
  return day && ((OPEN.test(f.body) && !SHUT.test(f.body) && SHUT.test(g.body) && !OPEN.test(g.body)) || (OPEN.test(g.body) && !SHUT.test(g.body) && SHUT.test(f.body) && !OPEN.test(f.body)));
}
const norm = (s) => s.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const NOW_ONLY = [[/\b(?:today|tonight|tomorrow)\b|ዛሬ|ነገ |har'a|harʼa|\bboru\b|\bhoy\b|aujourd'hui|\bhoje\b|\bheute\b|اليوم/iu, 2], [/\bthis (?:week|weekend)\b|በዚህ ሳምንት|torban kana|esta semana|cette semaine|diese woche|هذا الأسبوع/iu, 7], [/\bthis month\b|በዚህ ወር|ji'a kana|este mes|ce mois|este mês|diesen monat|هذا الشهر/iu, 31]];

// Everything the owner should look at. `today` is a day on the shop's own clock.
export function lookAt(db, shop, now, { codeOnly = false } = {}) {
  const rows = db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY id', shop.id), out = { unclear: [], pairs: [], old: [] };
  if (!rows.length) return { ...out, n: 0 };
  const today = dayNumber(readDate(localParts(now, shop.timezone).date)), fresh = Math.max(...rows.map((f) => f.updated_at));
  const all = rows.map((f) => {
    const c = clearFact(f, shop), money = amounts(c.body);
    if (c.open) out.unclear.push({ fact: f, choices: choices(f, shop) });
    const last = c.days.flatMap((d) => d || []).map((d) => dayNumber(readDate(d))), end = last.length ? Math.max(...last) : null, seen = Math.max(f.updated_at, f.checked_at || 0);
    const age = (now - seen) / DAY, now1 = NOW_ONLY.find(([re, n]) => re.test(f.body) && age > n);
    if (end !== null && end < today && !((f.checked_at || 0) / DAY > end - 2440588 + 1)) out.old.push({ fact: f, why: 'date' }); else if (now1) out.old.push({ fact: f, why: 'words' });
    return { ...f, words: words(`${f.topic} ${f.body}`), money: new Set(money.filter((x) => x.kind === 'm').map((x) => x.v)), off: new Set(money.filter((x) => x.kind === 'p').map((x) => x.v)), times: new Set(c.minutes.filter((m) => m !== null && m >= 0)), dayNames: new Set(c.body.toLowerCase().match(DAYS) || []) };
  });
  const said = new Map(db.all('SELECT p.* FROM pairs p JOIN facts f ON f.id=p.a WHERE f.shop_id=?', shop.id).map((p) => [`${p.a} ${p.b}`, p])), byId = new Map(all.map((f) => [f.id, f]));
  // Only facts that share a word of their subject are held against each other, so many facts take no long time.
  const index = new Map();
  for (const f of all) for (const w of words(f.topic)) { if (!index.has(w)) index.set(w, []); index.get(w).push(f); }
  const done = new Set(), add = (a, b) => { const [x, y] = a.id < b.id ? [a, b] : [b, a], k = `${x.id} ${y.id}`; if (done.has(k)) return; done.add(k); const p = said.get(k); if (p?.ok_at && p.ok_at >= Math.max(x.updated_at, y.updated_at)) return; out.pairs.push([x, y]); };
  if (!codeOnly) for (const p of said.values()) if (p.by_ai && p.at >= Math.max(byId.get(p.a)?.updated_at ?? Infinity, byId.get(p.b)?.updated_at ?? Infinity) - 1 && byId.has(p.b)) add(byId.get(p.a), byId.get(p.b));
  for (const list of index.values()) if (list.length > 1 && list.length <= 60) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (disagree(list[i], list[j])) add(list[i], list[j]);
  if (!codeOnly) out.pairs = out.pairs.slice(0, 20);
  return { ...out, fresh, n: out.unclear.length + out.pairs.length + out.old.length };
}
// The two facts that stand against each other behind an answer, until the owner has said which one is right. Only what plain code
// finds counts here: if the AI's own word counted, a visitor could talk it into silencing a shop.
export const clash = (db, shop, now, ids) => lookAt(db, shop, now, { codeOnly: true }).pairs.find((p) => p.some((f) => ids.includes(f.id)));
// The AI saw while answering that these facts say different things.
export function notePair(db, ids, now) {
  const [a, b] = [...new Set(ids)].sort((x, y) => x - y);
  if (a && b) db.run('INSERT INTO pairs(a,b,by_ai,at) VALUES(?,?,1,?) ON CONFLICT(a,b) DO UPDATE SET by_ai=1, at=excluded.at', a, b, now);
}
