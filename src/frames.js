// A fact in its parts, each with what it speaks of (src/gist.js) and with its numbers, held against the parts of an answer. That works where the facts are in
// English and the answer is in Amharic. It finds five kinds of fault that hold for every shop:
//   1. a number that the facts give to something else: the price with gel for the one without, the whole guarantee of the battery for the panel
//   2. a number that holds only on a condition, such as "from 100 pages on", said as if it held always
//   3. a "yes" to what the facts refuse, and a "no" to what they say
//   4. a condition left out that decides the case
//   5. "a week" for "a day", a size that is not there, an "only" that is not there
// Each speaks only when the facts leave no doubt. All else is left to the two looks of the AI.
import { CONDS, IF, NOT, STOP, SURE, WITHOUT, YES, quantities, strip } from './belongs.js';
import { ALL_WEEK, DAYS, EXCEPT, FREE } from './claims.js';
import { MONTHS } from './calendar.js';
import { gist, kindOf, roots } from './gist.js';
import { strangeWords } from './everyday.js';
import { guessLang } from './lang.js';
import { once } from './once.js';
import { thing, words } from './whose.js';
import { placesIn } from './places.js';
import { SOLD } from './sold.js';

const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', re = (s, f = 'iu') => new RegExp(s, f), FREELY = re(FREE);
// Where one part of a sentence ends and the next begins.
const PART = /([,;:፣፤،]\s+|(?<=(?:ነው|ናቸው|[ልም]|[፤፣])\s)ግን\s|\s(?:and|but|while|whereas|እና|ሲሆን|fi|y|pero|et|mais|e|mas|und|aber|ولكن|لكن|instead of|rather than)\s|\s(?=و\p{L}{3,})|(?<=(?:dha|ti|[^n]u|na|ta))\sgaruu\s|\s(?=[\p{L}\p{M}'’-]+ (?:immoo|ammoo|garuu|ደግሞ|ግን)(?!\p{L})))/iu;
const CLOCK = /(?<![\d:])(\d{1,2})(?::(\d{2}))?\s?([AP])M(?!\p{L})/gu;
// "A day", "per kilo": what a number is counted by.
const PER = Object.entries({ h: "(?:an?|per|each|every|the) hour|hourly|sa'aatii(?:tti| tokko\\p{L}*)|sa'atti|por hora|(?:par|de l')\\s?heure|pro stunde|die stunde|በሰዓት|للساعة|في الساعة|بالساعة", d: '(?:an?|per|each|every|the) day|daily|guyyaa(?:tti| tokko\\p{L}*)|guyyaatti|(?:por|al|ao) d[ií]a|par jour|pro tag|am tag|በቀን|ለአንድ ቀን|في اليوم|لليوم|باليوم', w: '(?:an?|per|each|every|the) week|weekly|torban(?:itti|tti| tokko\\p{L}*)|torbanitti|(?:por|a la|à) semana|(?:par|la) semaine|pro woche|in der woche|በሳምንት|في الأسبوع|أسبوعيا', n: "(?:an?|per|each|every|the) month|monthly|ji'a(?:tti| tokko\\p{L}*)|ji'atti|(?:por|al|ao) m[eê]s|par mois|pro monat|im monat|በወር|في الشهر|شهريا", a: '(?:an?|per|each|every|the) year|yearly|waggaa(?:tti| tokko\\p{L}*)|waggaatti|(?:por|al|ao) a[ñn]o|par an|pro jahr|im jahr|በዓመት|በአመት|في السنة|سنويا', t: '(?:an?|per|each|every|the) night|halkan(?:itti|tti| tokko\\p{L}*)|(?:por|la|a) no(?:che|ite)|(?:par|la) nuit|pro nacht|die nacht|በአዳር|በሌሊት|لليلة|في الليلة' }).map(([k, s]) => [k, re(s.split('|').map((x) => (/[\u0600-\u137f]/.test(x) ? x : `${W}${x}${E}`)).join('|'))]);
const per = (s) => PER.filter(([, r]) => r.test(s)).map(([k]) => k);
// A condition on a number: from 100 pages on, for orders over 3,000 birr, until January 15, if you come back within ten days.
const HARD = re(`${W}(?:if|when you|unless|only (?:if|for|when|with)|from \\d[\\d,]* (?:\\p{L}+ )?(?:on|up)|(?:orders?|things|purchases) (?:over|above|from|under)|over \\d|above \\d|more than \\d|instead of|until (?=\\p{Lu}\\p{L}+ \\d)|yoo|si|sí solo|wenn|ab \\d|se)${E}|ከሆነ|ከ\\d[\\d,]* ?\\p{L}+ (?:ጀምሮ|በላይ)|(?<!\\p{L})(?:ሲ|ከ|ካ)\\p{L}{2,}(?:ዙ|ዱ|ጡ|ሉ|ኑ)(?!\\p{L})|إذا|عند`);
// The answer says some condition, or compares.
const SOFT = re(`${IF.source}|${EXCEPT.source}|${W}(?:from|for|over|orders?|then|otherwise|later|starting|ab|desde|à partir|a partir|dès|eegal\\p{L}*|irraa|ol|caala\\p{L}*|hamma|kan)${E}|ጀምሮ|በላይ|በታች|ቢ\\p{L}+|(?<!\\p{L})(?:ሲ|ካ)\\p{L}{2,}|من|عند`);
const ONLY = re(`${W}(?:only|just|qofa\\p{L}*|solo|sólo|solamente|seulement|uniquement|só|somente|apenas|nur)${E}|ብቻ|فقط`);
const ALSO = re(`${W}(?:also|too|even|as well|illee|también|aussi|também|auch|sogar|\\p{L}{3,}(?:tis|nis|fis|llee))${E}|ጭምር|እንዲሁም|በተጨማሪ|أيضا|كذلك`);
const numbersOf = (s0, s = s0.replace(/(?<!\p{L})midnight(?!\p{L})/giu, '12 AM').replace(/(?<!\p{L})(?:noon|midday)(?!\p{L})/giu, '12 PM')) => [...new Set([...quantities(s, true), ...[...s.matchAll(CLOCK)].map((m) => `k${m[1]}${m[2] && m[2] !== '00' ? `:${m[2]}` : ''}${m[3]}`)])];
const sort = (q) => (/^(?:min|h|w|d|n|a)\d/.test(q) ? 'long' : q[0]);
const PT = /(?<!\p{L})no(?!\p{L})/giu, isNo = (s, pt = false) => NOT.test((pt ? s.replace(PT, ' ') : s).replace(WITHOUT, ' ').replace(SURE, ' '));
const names = (s) => { const r = new Set(gist(s).keys()); for (const p of placesIn(s)) r.add(`@${p}`);
  // A name with a capital letter: Afar, Canon. The first word of a sentence has one anyway.
  for (const m of s.matchAll(NAMED)) { const w = m[0].toLowerCase(); if (!NO_NAME.test(w) && !gist(w).size && !placesIn(m[0]).size) r.add(`@${w.replace(/(?<=\p{L}{3})(?:'s|a?tti|n)$/u, '')}`); } return r; };
const NAMED = /(?<=[\p{L}\p{N},;:)]\s+|[\u1200-\u135a])\p{Lu}\p{L}{2,}/gu, NO_NAME = new RegExp(`^(?:birr|etb|ids?|kg|vat|we|you|it|sms|${MONTHS.map((m) => m.toLowerCase()).join('|')}|mon|tues?|wed|thurs?|fri|sat|sun)$`);
const GENERAL = new Set(['deliver', 'open', 'close', 'sell', 'car', 'keep', 'book', 'room', 'in a group', 'online', 'bag', 'table', 'rent', 'evening', 'both together', 'alone', 'guarantee', 'deposit', 'check-up', 'repair', 'include', 'per extra', 'new', 'used', 'first', 'holidays', 'fresh', 'late']);
// What is done to a thing. Beside the thing itself it says little: "blankets cost 300 birr" is the price for washing one.
const SERVICE = new Set(['wash', 'ironing', 'sewing', 'check-up', 'deliver', 'install', 'print', 'lamination', 'exchange', 'come to the home', 'photo', 'made to order', 'gift wrapping', 'laundry by kilo', 'removing old gel', 'registration', 'full service', 'lesson', 'course', 'studio', 'flowers', 'family', 'ID card']);
// A place, a name or another number that both have ties the two together.
const numsIn = (s) => (s.match(/\d[\d,.]*\d|\d/g) || []).map((n) => n.replace(/,/g, '')), ties = once((s) => new Set([...placesIn(s), ...[...s.matchAll(/(?<=\S\s+)\p{Lu}[\p{L}\d]{2,}/gu)].map((m) => m[0].toLowerCase()).filter((w) => !/^(?:birr|etb|mon|tue|wed|thu|fri|sat|sun)/.test(w) && !gist(w).size)]));
const tied = (b, c, q) => { const t = ties(c.line), n = q.replace(/^[a-z]+/, ''), mine = numsIn(b.text).filter((x) => x !== n), its = numsIn(c.line); return [...ties(b.line)].some((x) => t.has(x)) || mine.some((x) => its.includes(x)); };
const isThing = (n) => kindOf(n) === 'thing', service = (n) => SERVICE.has(n);

// The days that a text names, "Monday to Friday" with those between.
function daysIn(s) {
  const at = DAYS.map((d, i) => ({ i, m: d.exec(s) })).filter((x) => x.m).map((x) => ({ i: x.i, from: x.m.index, to: x.m.index + x.m[0].length })).sort((a, b) => a.from - b.from), out = new Set(at.map((x) => x.i));
  at.forEach((x, k) => { const y = at[k + 1]; if (y && /^\p{L}{0,4}\s*(?:-|–|(?:to|until|till|through|hanga|a|à|au|bis|até|إلى|حتى|እስከ)(?!\p{L})\s*(?:el |le |o )?)|እስከ/iu.test(s.slice(x.to, y.from))) for (let d = x.i; d !== y.i; d = (d + 1) % 7) out.add(d); });
  return ALL_WEEK.test(s) ? new Set([0, 1, 2, 3, 4, 5, 6, ...out]) : out;
}

// ---- A text in its parts. `own` is what the part itself names. `all` has also what it takes over from the part before it, from its sentence and its subject.
function partsIn(text, top = new Set()) {
  const out = [], pt = guessLang(text) === 'pt' || /[ãõ]|(?<!\p{L})(?:você|uma|seu|sua|dos|das|aos?)(?!\p{L})/iu.test(text); let last = null, n = 0;
  for (const line of strip(text).split(STOP).filter((x) => x?.trim())) {
    n++; const row = names(line), bits = []; let from = 0; for (const m of line.matchAll(new RegExp(PART.source, 'giu'))) { let to = m.index, next = to + m[0].length; const over = /^\s$/.test(m[0]) && gist(line).spans.find((x) => x.at < to && x.end > next); if (over) { to = over.at; next = to; if (to <= from) continue; } bits.push(line.slice(from, to)); from = next; } bits.push(line.slice(from));
    let before = null, lead = [];
    for (const b of bits) {
      if (!b.trim()) continue;
      const own = new Set([...names(b), ...lead]), q = numbersOf(b), hasThing = [...own].some((x) => isThing(x) && !SERVICE.has(x)), all = new Set(own);
      // "A haircut is 200 birr for men and 150 birr for boys": the second price is for a haircut too.
      const prev = before || ([...own].some(service) ? null : last); if (!hasThing && prev) { const marked = prev.no || [...own].some((x) => kindOf(x) === 'mark' || kindOf(x) === 'day'); for (const x of prev.all) if (x[0] !== '@' && (isThing(x) || (!marked && kindOf(x) === 'mark'))) all.add(x); }
      const part = { text: b, line, row, n, own, all, top, q, per: per(b), no: isNo(b, pt), hard: HARD.test(b) || (bits.length === 1 && HARD.test(line)), free: FREELY.test(b) && !isNo(b, pt), days: daysIn(b), sold: SOLD.test(b), first: !before }; part.main = hasThing ? own : all.size > own.size ? all : new Set([...own, ...top]);
      // "With gel, a manicure costs": what stands in front belongs to what follows.
      lead = !q.length && bits.length > 1 && (b.trim().split(/\s+/).length < 4 && !isNo(b, pt) && !YES.test(b) ? true : !before && /^\s*(?:with|for|on|in|from|con|para|en|avec|pour|com|mit|für|am|an)\s(?:\S+\s?){1,4}$/iu.test(b)) ? [...own] : [];
      // "But not in Afar" says no to the same deed.
      part.deeds = [...own].filter((x) => kindOf(x) === 'deed'); if (!part.deeds.length && prev) part.deeds = prev.deeds; if (part.no) for (const x of part.deeds) all.add(x);
      out.push(part); before = part;
    }
    last = before || last;
  }
  return out;
}
export const partsOf = once((f) => { const cut = f.indexOf('\n'); return partsIn(f.slice(cut + 1), names(cut < 0 ? '' : f.slice(0, cut))); });
// The words of a part that no list knows: "ድፎ" of "ድፎ ዳቦ". What they say may be just what is looked for, and then nothing is certain.
const SMALL = new Set(`come comes back bring brings ready done start starts starting begin begins last lasts long short same day next way people person somebody someone else both everything something anything before after when while until since during always never often once twice time times each other another own every into onto out off along also still already yet again first second third number numbers size sizes piece pieces pack packs bag bags box boxes pair pairs bottle bottles set sets cup cups plate plates glass kind kinds type types normal standard regular simple basic full whole part parts place places shop store customer customers client clients today's please yes sorry unfortunately course sure gladly happy welcome thank thanks see look looking here's that's it's we're you're you'll we'll i'm don't can't cannot isn't aren't finish finished complete keep kept stay stays hold work works working service services hour hours minute minutes day days week weeks month months year years night nights morning evening afternoon noon midnight page pages square metre metres percent half total extra alone together only just about around over under above below more less least most between from up down without except cheap cheaper cheapest expensive dearest together well good best better nice fresh free paid payment pays bill amount sum money price list rate fee offer deal discount now then there where which who whom whose why how what depending depends according such like as at by per its this these those them they their his her him he she must should may might shall will would could was were been being has had having does did doing got get gets getting go goes going went gone put let lets make makes made making take takes took taken taking give gives gave given giving`.split(/\s+/));
const unknownIn = once((text) => {
  let rest = text.replace(/አዲስ አበባ/g, ' '); for (const x of [...gist(text).spans].sort((a, b) => b.at - a.at)) rest = `${rest.slice(0, x.at)}${' '.repeat(x.end - x.at)}${rest.slice(x.end)}`;
  rest = rest.replace(/(?<=[^.!?\s]\s+)\p{Lu}\p{Ll}+/gu, ' ').replace(/\d[\d,.:]*\p{L}*/gu, ' ');
  const lang = guessLang(text) || 'en', goods = words(rest).filter((w) => thing(w)).map((w) => w.w);
  return lang === 'en' ? [...goods, ...words(rest).filter((w) => w.k[0] !== '=' && w.k[0] !== '#' && !SMALL.has(w.w)).map((w) => w.w)] : [...goods, ...strangeWords(rest, lang, '')];
});
const has = (p, x) => p.all.has(x) || p.top.has(x), money = (q) => q[0] === 'm';

// ---- 1 and 2. The number of something else.
function elsewhere(answer, all, asked) {
  const mine = partsIn(answer), said = new Set([...names(answer), ...names(asked)]), parts = all.flatMap(partsOf), wanted = names(asked);
  for (const b of mine) {
    if (!b.q.length || b.no) continue;
    // What this part of the answer is about: its own words, or those of its sentence, or what was asked.
    let about = [...b.own]; const things = about.filter(isThing); if (!things.length && !unknownIn(b.line).length) { const more = [...b.all].filter((x) => !b.own.has(x)); about = [...about, ...(more.length ? more : [...wanted].filter((x) => kindOf(x) !== 'deed'))]; }
    about = about.filter((x) => !(kindOf(x) === 'day' && b.q.includes(`y${x.slice(3)}`) && b.q.length === 1)); if (!about.length) continue;
    for (const q of b.q) {
      if (q[0] === 'y' || q[0] === 't' || q[0] === 'c') continue;
      const here = parts.filter((p) => p.q.includes(q)); if (!here.length) continue;
      const cover = (p) => about.filter((x) => has(p, x)), extra = (p) => [...p.own].filter((x) => !said.has(x) && kindOf(x) !== 'deed' && x !== 'both together' && x[0] !== '@'), mates = b.q.filter((x) => x !== q), other = (p) => [...p.main].some((x) => isThing(x) && !b.all.has(x) && (!said.has(x) || things.length > 0));
      const rivals = parts.filter((p) => !p.q.includes(q) && p.q.some((x) => sort(x) === sort(q) && !b.q.includes(x)));
      const best = Math.max(...here.map((p) => cover(p).length));
      const beaten = here.every((c) => { if (tied(b, c, q)) return false; const mineC = cover(c), lack = about.filter((x) => !has(c, x)); return rivals.some((r) => { const co = cover(r); if (!co.length || !mineC.every((x) => co.includes(x))) return false;
        // The rival names something that the answer names too, and the part with this number does not.
        return co.length > mineC.length && lack.some((x) => r.main.has(x) && !GENERAL.has(x) && kindOf(x) !== 'deed' && (!SERVICE.has(x) || !mineC.some(isThing))) && (mineC.length > 0 || other(c) || (q[0] === 'k' && lack.some((x) => kindOf(x) === 'day' && r.own.has(x)))) && (!c.row.has(lack.find((x) => r.main.has(x))) || (r.line === c.line && lack.some((x) => r.own.has(x) && !c.all.has(x)) && [...c.own].some((x) => !b.all.has(x) && !r.all.has(x) && kindOf(x) !== 'deed'))) && (other(c) || !unknownIn(c.text).length); }); });
      if (beaten && best < about.length) return `${q.replace(/^[a-z]+/, '')} belongs to something else in the facts`;
      // Both speak of the same, and the one with this number has something more, which nobody spoke of.
      const narrow = here.every((c) => { if (tied(b, c, q)) return false; const mineC = cover(c); return mineC.length && extra(c).length && rivals.some((r) => r.q.some((x) => sort(x) === sort(q)) && mineC.every((x) => has(r, x)) && !extra(r).length && [...r.main].every((x) => !isThing(x) || about.includes(x)) && !r.hard && !unknownIn(r.text).length); });
      if (narrow && !unknownIn(b.line).length) return `${q.replace(/^[a-z]+/, '')} is for something more special in the facts`;
      // It holds only on a condition, and another number holds without one.
      if (money(q) && !SOFT.test(b.line) && !HARD.test(answer) && here.every((c) => c.hard && !tied(b, c, q) && cover(c).length && rivals.some((r) => r.q.some(money) && !r.hard && cover(c).every((x) => has(r, x)) && !extra(r).length))) return `${q.slice(1)} holds only on a condition, and the answer does not say it`;
      // The facts speak of this thing, and give this number only to others.
      const goods = about.filter((x) => isThing(x) && !GENERAL.has(x)); if (money(q) && goods.length && mates.length < 3 && parts.some((p) => goods.some((x) => has(p, x))) && here.every((c) => !tied(b, c, q) && !cover(c).length && !goods.some((x) => c.row.has(x)) && [...c.own].some((x) => isThing(x) && !said.has(x)))) return `${q.slice(1)} belongs to something else in the facts`;
    }
    // "150 km a week" for "a day".
    if (b.per.length === 1) for (const n of numsIn(b.text)) { if (Number(n) < 2) continue; const here = parts.filter((p) => numsIn(p.text).includes(n)); if (here.length && here.every((p) => p.per.length && !p.per.includes(b.per[0]))) return 'the facts count it by another time'; }
  }
  return '';
}

// ---- 3. A "yes" to what the facts refuse, and a "no" to what they say.
// These deeds say enough alone. The others need a thing beside them.
const STRONG = new Set(['come to the home', 'smoke', 'take old things', 'charge a phone', 'pay in parts', 'pay on credit', 'pay by card', 'pay in cash', 'pay by Telebirr', 'pay by bank', 'insurance', 'milk powder', 'sending abroad', 'copied software', 'give money back', 'live music', 'parking', 'wifi', 'visa cards', 'take old things', 'alcohol', 'wine', 'pets', 'eye test', 'software', 'repair', 'deposit', 'driver', 'fuel']), PAYING = ['pay by card', 'pay in cash', 'pay by Telebirr', 'pay by bank'];
const EASY = /(?<!\p{L})(?:ok(?:ay)?|fine|possible|can|may|allowed|welcome|available|happy to|gladly|we do|included|dandeess\p{L}*|danda'\p{L}*|hayyamam\p{L}*|ni qabna|puede|podemos|posible|pouvez|possible|peut|pode|possível|können|möglich|kann|gerne)(?!\p{L})|ይች[ላል]\p{L}*|ይቻላል|እንችላለን|أمكن|يمكن|ممكن/iu;
const BOUNDED = /በታች|በላይ|(?<!\p{L})(?:gadi|ol|caal\p{L}*|no need|need|needed|necesit\p{L}*|besoin|nötig)(?!\p{L})|አያስፈልግ/iu, firm = (p) => !p.hard && !CONDS.test(p.text) && !EXCEPT.test(p.text.replace(/^\s*but(?= not)/iu, '')) && !ONLY.test(p.text);
// What a part speaks of, without the words that say little. Nothing of it may follow from another.
const core = (p) => roots([...(![...p.own].some((x) => isThing(x) && !service(x)) ? [...p.all].filter((x) => p.own.has(x) || kindOf(x) === 'deed' || ![...p.own].some((y) => y[0] === '@') || ![...p.all].some((y) => kindOf(y) === 'deed')) : p.own)].filter((x) => !['include', 'in a group', 'per extra', 'alone', 'both together', 'keeping files', 'open', 'close', 'we pay it', 'cost of your own'].includes(x) || (p.own.has(x) && ['include', 'open'].includes(x))));
function opposite(answer, all, asked) {
  const mine = partsIn(answer), parts = all.flatMap(partsOf), q = names(asked), said = new Set([...names(answer), ...q]), whole = answer.replace(SURE, ' '), anyNo = NOT.test(whole) || WITHOUT.test(whole) || EXCEPT.test(whole) || SOLD.test(whole) || ONLY.test(whole), yes = YES.test(answer);
  for (const p of parts) {
    if (!p.no || !firm(p) || WITHOUT.test(p.text) || p.sold) continue;
    const s = core(p), strong = s.some((x) => STRONG.has(x)) && s.length < 3; if (s.length < 2 && !strong) continue;
    if (!s.some((x) => kindOf(x) !== 'day' && x[0] !== '@')) continue;
    // Another part of the facts says it after all, perhaps of something that the answer means.
    if (parts.some((o) => o !== p && !o.no && s.every((x) => has(o, x)) && !o.sold)) continue;
    const day = s.some((x) => kindOf(x) === 'day');
    for (const b of mine) if (!b.no && !b.sold && !b.hard && !CONDS.test(b.text) && !ONLY.test(b.text) && !WITHOUT.test(b.text) && s.every((x) => b.all.has(x) || (b.first && b.n === 1 && !day && q.has(x))) && s.some((x) => b.own.has(x)) && (EASY.test(b.text) || b.q.some(money) || (yes && b.n <= 2) || s.length > 1)) return `the facts say no about ${s.join(' and ').replace(/@\w+/g, 'that place')}`;
    if (yes && !anyNo && s.every((x) => said.has(x)) && s.some((x) => q.has(x))) return `the facts say no about ${s.join(' and ').replace(/@\w+/g, 'that place')}`;
  }
  for (const b of mine) {
    if (!b.no || b.sold || b.hard || /\d/.test(b.text.replace(/\d[\d,]* (?:birr|ብር)/gu, '')) || BOUNDED.test(b.text) || IF.test(b.text) || CONDS.test(b.line) || WITHOUT.test(b.text)) continue;
    const s = core(b); if ((s.length < 2 && !s.some((x) => STRONG.has(x))) || !s.some((x) => x[0] !== '@' && b.own.has(x)) || s.some((x) => kindOf(x) === 'day')) continue;
    const for1 = parts.filter((p) => s.every((x) => has(p, x)) && s.some((x) => p.own.has(x))); if (!for1.length || for1.some((p) => p.no || p.sold || !firm(p) || p.hard || WITHOUT.test(p.line))) continue;
    if (parts.some((p) => p.no && s.some((x) => p.own.has(x) && (kindOf(x) === 'deed' || STRONG.has(x))))) continue;
    return `the facts do not say no about ${s.join(' and ').replace(/@\w+/g, 'that place')}`;
  }
  return '';
}
export const inside = { unknownIn, ties };
export function frames(answer, all, asked = '') { return elsewhere(answer, all, asked) || opposite(answer, all, asked); }
