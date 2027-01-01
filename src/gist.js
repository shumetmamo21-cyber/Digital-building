// What a sentence is about, whatever its language: "ጄል ያለው ማኒኪር" and "a manicure with gel" are both { manicure, gel }. The facts of a shop often stand in
// another language than the answer, and then no word is there to compare. The names come from the lists of src/anchors.js and src/gist-words.js.
// A word is looked at once and then kept, because 800 facts share the same few thousand words.
import { ALSO, GOODS, LIST } from './anchors.js';
import { DAYS } from './claims.js';
import { DEEDS, MORE } from './gist-words.js';
import { once } from './once.js';

const LOCAL = /[\u0600-\u06ff\u1200-\u137f]/, ETH = /[\u1200-\u135a]/;
// "a|(?:b|c) d" is two ways to say it. Those of one word and those of several are kept apart.
function ways(s) { const out = []; let deep = 0, from = 0; for (let i = 0; i <= s.length; i++) { const c = s[i]; if (c === '\\') { i++; continue; } if (c === '(' || c === '[') deep++; else if (c === ')' || c === ']') deep--; else if ((c === '|' && !deep) || i === s.length) { out.push(s.slice(from, i)); from = i + 1; } } return out.filter(Boolean); }
// In Amharic the last letter changes with an ending: ኬክ, ኬኩ, ኬካችን. So it stands for all of its row.
const row = (w) => { const last = w.at(-1); if (!ETH.test(last) || w.length < 2) return w; const c = (last.codePointAt(0) - 0x1200) & ~7; return `${w.slice(0, -1)}[${String.fromCodePoint(0x1200 + c)}-${String.fromCodePoint(0x1207 + c)}]`; };
const AM_VERB = '(?:[የበለከ]|እን|አን|አይ|አት|አል|ይ|ት|ል|ብ|እ|የሚ|የማይ|የምን|የማን|ስን|ሲ|ቢ|እንዲ|ሊ|የተ|የት|ከተ|ካል|ያል)?', AM_FRONT = '(?:የ|በ|ለ|ከ|ስለ|እስከ|በየ|ያለ|ባለ|እና)?', AM_END = '(?:ዎች|ዎቹ|ዎችን|ዎቹን|ችን|ችሁ|ዎ|ዎን|ው|ዋ|ውን|ዋን|ን|ና|ም|ስ|ቹ|ች|ቹን|ችን|ቻችን|ቻችሁ|ያችን|ዎም|ውም|ንም|ሽ|ህ)?', AR_FRONT = '(?:و|ف)?(?:ال|بال|لل|كال|ب|ل)?', AR_END = '(?:ها|ه|نا|كم|ك|ات|ين)?';
const open = (w) => w.replace(/(?<=[\u1200-\u135a]{2})([\u1200-\u135a])(?=\\p\{L\}\*$)/u, (c) => { const k = (c.codePointAt(0) - 0x1200) & ~7; return `[${String.fromCodePoint(0x1200 + k)}-${String.fromCodePoint(0x1207 + k)}]`; });
const shape = (w, deed) => (ETH.test(w) ? `${deed ? AM_VERB : AM_FRONT}(?:${/[\\[(?*+]/.test(w) ? open(w) : row(w)})${AM_END}` : LOCAL.test(w) ? `${AR_FRONT}(?:${w})${AR_END}` : w);
// The letters of a pattern that are there in any case.
const literal = (w) => { let r = w.replace(/\\p\{L\}|\\./g, ' ').replace(/\[[^\]]*\]/g, ' '), old; do { old = r; r = r.replace(/\([^()]*\)[?*+]?(?:\{[\d,]+\})?/g, ' '); } while (r !== old); return r.replace(/[\p{L}'’-][?*]/gu, ' ').replace(/\{[\d,]+\}/g, ' '); };
const SPACE = /[ ]|\\s|\(\?[<=!]|\[- \]/;
// One name for one thing, whichever list it came from.
const ONE = { delivery: 'deliver', washing: 'wash', homes: 'come to the home', 'home visit': 'come to the home', smoking: 'smoke', installing: 'install', exchanging: 'exchange', 'giving back': 'give back', 'cash back': 'give money back', 'being part of it': 'include', 'an appointment': 'booking', reserving: 'booking', 'reserve it': 'booking', haircut: 'cut hair', pictures: 'photo', 'paying in parts': 'pay in parts', 'looking at it': 'check-up', 'a driver': 'driver', 'bring it over': 'deliver', 'with the receipt': 'a receipt', 'showroom alone': 'showroom', towels: 'towel', 'visa cards': 'visa paper', 'opening hours': 'open' };
const BY = new Map(), PHRASE = [], KINDS = new Map(); let nr = 0;
// A word can only be one of those whose first letter it has: at its own start, or behind a beginning such as "በ" or "ال" where the language has those.
const firstOf = (w) => (/^\p{L}(?![?*{])/u.test(w) ? w[0].toLowerCase() : '');
function add(line, kind) {
  const [name0, ...parts] = line.split('|'), first = name0.replace(/^[~!]/, ''), name = ONE[first] || first, all = ways(parts.join('|')); if (!KINDS.has(name)) KINDS.set(name, name0[0] === '~' ? 'mark' : kind);
  const one = all.filter((w) => !SPACE.test(w)), many = all.filter((w) => SPACE.test(w));
  nr++; const ordered = new Map(); for (const w of one) { const k = firstOf(w); ordered.set(k, [...(ordered.get(k) || []), shape(w, kind === 'deed')]); }
  for (const [k, l] of ordered) { if (!BY.has(k)) BY.set(k, []); BY.get(k).push({ name, nr, re: new RegExp(`^(?:${l.join('|')})$`, 'iu') }); }
  // A piece of plain letters in a phrase is looked for first, because that is quick.
  if (many.length) PHRASE.push({ name, re: new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${many.map((w) => shape(w)).join('|')})(?![\\p{L}\\p{M}])`, 'giu'), hints: many.map((w) => (literal(w).match(/(?:[\p{L}'](?!\?))+/gu) || []).sort((a, b) => b.length - a.length)[0]?.toLowerCase() || '') });
}
for (const l of GOODS) add(/^single room\|/.test(l) ? `${l}|for (?:one|1) person` : /^double room\|/.test(l) ? `${l}|for (?:two|2) (?:people|persons)` : l, 'thing'); for (const l of LIST) if (/^(?:insurance|a prescription|~a driver|~fuel|~pictures|~towels|~bleach|~a receipt|~women)\|/.test(l)) add(l.replace(/^~/, ''), /women/.test(l) ? 'mark' : 'thing'); for (const l of ALSO) if (!/^(?:Sunday|Saturday|Friday|Monday)\|/.test(l)) add(l, 'thing'); for (const l of MORE) add(l, 'thing'); for (const l of DEEDS) add(l, 'deed');
// These say of whom or which, and are no thing of their own.
for (const n of ['small', 'large', 'new', 'used', 'male', 'female', 'men', 'women', 'children', 'adults', 'students', 'members', 'guests', 'gold', 'silver', 'wood', 'fabric', 'electric things', 'diesel', 'gel', 'single room', 'double room', 'afternoon', 'babies']) KINDS.set(n, 'mark');
export const kindOf = (n) => KINDS.get(n) || (/^day\d/.test(n) ? 'day' : n[0] === '@' ? 'name' : n === 'free' ? 'free' : 'thing');
// A mountain bike is a bicycle too.
const TOO = new Map(Object.entries({ 'oil change': 'oil,exchange', 'passport photo': 'passport,photo', 'contact lenses': 'lenses', 'progressive lenses': 'lenses', 'blue light lenses': 'lenses', 'mountain bike': 'bicycle', 'city bike': 'bicycle', 'eye test': 'check-up', 'blood test': 'check-up', 'swimming lesson': 'lesson,pool', 'car seat': 'car,chair', 'gift card': 'card', 'gift box': 'gift wrapping', 'flat tyre': 'tyre', 'family room': 'room,family', 'breakfast room': 'room,family', 'single room': 'room', 'double room': 'room', 'meeting room': 'room', 'milk powder': 'babies,milk', 'take old things': 'used', 'pulling a tooth': 'tooth', 'tooth filling': 'tooth', 'give money back': 'give back', sunglasses: 'glasses', 'level test': 'exam', 'English course': 'course', 'French course': 'course', 'Arabic course': 'course', 'Amharic course': 'course', babies: 'children', newborn: 'children,babies', beef: 'meat', 'goat meat': 'meat', 'monthly membership': 'members', 'car wash': 'car,wash', bouquet: 'flowers', rose: 'flowers', petrol: 'fuel', diesel: 'fuel', 'copied software': 'software', 'without booking': 'booking' }).map(([k, v]) => [k, v.split(',')]));
// What follows from one of the others says nothing of its own.
export const roots = (list) => { const l = [...list]; return l.filter((x) => !l.some((y) => TOO.get(y)?.includes(x))); };
const kept = new Map();
function namesOfWord(w) { let r = kept.get(w); if (!r) { if (kept.size > 20000) kept.clear(); kept.set(w, r = [...new Set(['', ...(LOCAL.test(w) ? w : w[0])])].flatMap((c) => BY.get(c) || []).filter((x) => x.re.test(w)).sort((a, b) => a.nr - b.nr).map((x) => x.name).filter((n, i, l) => l.indexOf(n) === i)); } return r; }
const ENGLISH = /(?<!\p{L})(?:the|is|and|for|about|of|with|you|we|do|have|how|my)(?!\p{L})/u;
// "Smaller orders" are orders for less money, and no small product.
const ORDERS = /(?<!\p{L})(?:small\p{L}*|larger?|bigg?\p{L}*|petite?s?|grande?s?|kleine?\p{L}*|gro(?:ß|ss)e?\p{L}*|(?:አነስተኛ|ትን[ሽሹ]|ትናንሽ|ትል[ቅቁ]|ትላልቅ)\p{L}*) (?:orders?|purchases?|amounts?|commandes?|bestellung\p{L}*|(?:የ)?(?:ትዕዛዝ|ትእዛዝ|ግዢ)\p{L}*)|(?<!\p{L})(?:ajaj\p{L}*|bittaa\p{L}*|pedidos?|compras?|commandes?|(?:ال|لل)?طلبات|(?:ال|لل)?طلب) (?:(?:más|mais|plus) )?(?:xi[qn]+\p{L}*|gudd?\p{L}*|peque\p{L}*|menor\p{L}*|grand\p{L}*|petite?s?|(?:ال)?(?:صغير|كبير|أصغر|أكبر)\p{L}*)/gu;
// The names in a text, each with where it stands. The longer phrase wins: "café da manhã" is breakfast and no coffee.
export const gist = once((text) => {
  const s = text.toLowerCase().replace(ORDERS, (x) => '#'.repeat(x.length)).replace(/(?<=\bof )course/g, '######').replace(/አዲስ አበባ/g, '#######').replace(/(?<=\b(?:years?|months?|days?|weeks?|how)[ -])old\b|(?<=not )older/g, (x) => '#'.repeat(x.length)), hits = [];
  for (const m of s.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu)) { if (/^(?:pain|pan|mel|vin|chat|chats|sale|main|dent|store)$/.test(m[0]) && ENGLISH.test(s)) continue; for (const n of namesOfWord(m[0])) hits.push({ n, at: m.index, end: m.index + m[0].length }); if (/^\p{L}{1,2}['’]/u.test(m[0])) { const k = m[0].search(/['’]/) + 1; for (const n of namesOfWord(m[0].slice(k))) hits.push({ n, at: m.index + k, end: m.index + m[0].length }); } if (/['’]s$/.test(m[0])) for (const n of namesOfWord(m[0].slice(0, -2))) hits.push({ n, at: m.index, end: m.index + m[0].length - 2 }); if (/-/.test(m[0])) { let at = m.index; for (const w of m[0].split('-')) { for (const n of namesOfWord(w)) hits.push({ n, at, end: at + w.length }); at += w.length + 1; } } }
  for (const p of PHRASE) { if (!p.hints.some((h) => !h || s.includes(h))) continue; for (const m of s.matchAll(p.re)) hits.push({ n: p.name, at: m.index, end: m.index + m[0].length }); }
  const t = s.replace(/(?<!\p{L})በየ(?=\p{L}{2})/gu, '  '); DAYS.forEach((d, i) => { const m = d.exec(t); if (m) hits.push({ n: `day${i}`, at: m.index, end: m.index + m[0].length }); });
  // "Please book a day before" speaks of no book.
  const verb = (h) => h.n === 'book' && /^book$/.test(s.slice(h.at, h.end)) && !/(?:the|an?|this|that|your|our|each|per|one|of|and|\p{L}{4,}y|text|course|exercise|first|second) $/u.test(s.slice(0, h.at)) && !/^ (?:is|costs?|for|in|and|with)(?!\p{L})/u.test(s.slice(h.end));
  const out = new Map(); for (const h of hits) if (!verb(h) && !hits.some((o) => o.end - o.at > h.end - h.at && o.at <= h.at && o.end >= h.end && !((KINDS.get(o.n) === 'deed' || o.n === 'cut hair') && KINDS.get(h.n) === 'mark') && !/^(?:silver|gold|cost of your own)$/.test(o.n)) && !out.has(h.n)) out.set(h.n, h);
  for (const n of [...out.keys()]) for (const x of TOO.get(n) || []) if (!out.has(x)) out.set(x, out.get(n));
  out.spans = hits; return out;
}, 20000);
