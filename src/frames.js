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
import { MONTHS, monthsNamed } from './calendar.js';
import { gist, kindOf, roots } from './gist.js';
import { strangeWords } from './everyday.js';
import { guessLang } from './lang.js';
import { once } from './once.js';
import { thing, words } from './whose.js';
import { PLACE_WORDS, placesIn } from './places.js';
import { SOLD } from './sold.js';

const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', re = (s, f = 'iu') => new RegExp(s, f), FREELY = re(FREE);
// Where one part of a sentence ends and the next begins.
const PART = /((?:[;:፣፤،]|,(?!\s*20\d\d(?!\d)))\s+|(?<=(?:ነው|ናቸው|[ልም]|[፤፣])\s)ግን\s|\s(?:and|but|while|whereas|እና|ሲሆን|fi|y|pero|et|mais|e|mas|und|aber|ولكن|لكن|instead of|rather than)\s|\s(?=و\p{L}{3,})|(?<=(?:dha|ti|[^n]u|na|ta))\sgaruu\s|\s(?=[\p{L}\p{M}'’-]+ (?:immoo|ammoo|garuu|ደግሞ|ግን)(?!\p{L})))/iu;
const OR = /\s(?:or|nor|ykn|yookaan|yookiin|ወይም|oder|ou|ni|أو)\s/iu;
const CLOCK = /(?<![\d:])(\d{1,2})(?::(\d{2}))?\s?([AP])M(?!\p{L})/gu;
// "A day", "per kilo": what a number is counted by.
const PER = Object.entries({ h: "(?:an?|per|each|every|the) hour|hourly|sa'aatii(?:tti| tokko\\p{L}*)|sa'atti|por hora|(?:par|de l')\\s?heure|pro stunde|die stunde|በሰዓት|للساعة|في الساعة|بالساعة", d: '(?:an?|per|each|every|the) day|daily|guyyaa(?:tti| tokko\\p{L}*)|guyyaatti|(?:por|al|ao) d[ií]a|par jour|pro tag|am tag|በቀን|ለአንድ ቀን|في اليوم|لليوم|باليوم', w: '(?:an?|per|each|every|the) week|weekly|torban(?:itti|tti| tokko\\p{L}*)|torbanitti|(?:por|a la|à) semana|(?:par|la) semaine|pro woche|in der woche|በሳምንት|في الأسبوع|أسبوعيا', n: "(?:an?|per|each|every|the) month|monthly|ji'a(?:tti| tokko\\p{L}*)|ji'atti|(?:por|al|ao) m[eê]s|par mois|pro monat|im monat|በወር|في الشهر|شهريا", a: '(?:an?|per|each|every|the) year|yearly|waggaa(?:tti| tokko\\p{L}*)|waggaatti|(?:por|al|ao) a[ñn]o|par an|pro jahr|im jahr|በዓመት|በአመት|في السنة|سنويا', t: '(?:an?|per|each|every|the) night|halkan(?:itti|tti| tokko\\p{L}*)|(?:por|la|a) no(?:che|ite)|(?:par|la) nuit|pro nacht|die nacht|በአዳር|በሌሊት|لليلة|في الليلة' }).map(([k, s]) => [k, re(s.split('|').map((x) => (/[\u0600-\u137f]/.test(x) ? x : `${W}${x}${E}`)).join('|'))]);
const perOf = once((s) => PER.filter(([, r]) => r.test(s)).map(([k]) => k));
// A condition on a number: from 100 pages on, for orders over 3,000 birr, until January 15, if you come back within ten days.
const HARD = re(`${W}(?:if|when you|unless|only (?:if|for|when|with)|from \\d[\\d,]* (?:\\p{L}+ )?(?:on|up)|(?:orders?|things|purchases) (?:over|above|from|under)|over \\d|above \\d|more than \\d|instead of|until (?=\\p{Lu}\\p{L}+ \\d)|yoo|si|sí solo|wenn|ab \\d|se)${E}|ከሆነ|ከ\\d[\\d,]* ?\\p{L}+ (?:ጀምሮ|በላይ)|(?<!\\p{L})(?:ሲ|ከ|ካ)\\p{L}{1,}(?:ዙ|ዱ|ጡ|ሉ|ኑ|ሩ|ቱ)(?!\\p{L})|إذا|عند`);
// The answer says some condition, or compares.
const SOFT = re(`${IF.source}|${EXCEPT.source}|${W}(?:from|for|over|orders?|then|otherwise|later|starting|ab|desde|à partir|a partir|dès|eegal\\p{L}*|irraa|ol|caala\\p{L}*|hamma|kan|yeroo|yommuu)${E}|ጀምሮ|በላይ|በታች|ቢ\\p{L}+|(?<!\\p{L})(?:ሲ|ካ)\\p{L}{2,}|(?<!\\p{L})ከ\\p{L}{1,3}[ዙዱጡሉኑሩቱቡሙ](?!\\p{L})|من|عند`);
const ONLY = re(`${W}(?:only|just|qofa\\p{L}*|solo|sólo|solamente|seulement|uniquement|só|somente|apenas|nur)${E}|ብቻ|فقط`);
const ALSO = re(`${W}(?:also|too|even|as well|illee|también|aussi|também|auch|sogar|\\p{L}{3,}(?:tis|nis|fis|llee))${E}|ጭምር|እንዲሁም|በተጨማሪ|أيضا|كذلك`);
const ONES = [['one|un|una|une|um|uma|eine?[nmrs]?|አንድ', 1], ['two|dos|deux|dois|duas|zwei|ሁለት', 2], ['three|tres|trois|três|drei|ሦስት|ሶስት', 3], ['four|cuatro|quatre|quatro|vier|አራት', 4], ['five|cinco|cinq|fünf|አምስት', 5], ['six|seis|sechs|ስድስት', 6], ['seven|siete|sept|sete|sieben|ሰባት', 7], ['eight|ocho|huit|oito|acht|ስምንት', 8], ['ten|diez|dix|dez|zehn|አስር|አሥር', 10]].map(([w, n]) => [re(`(?<![\\p{L}\\p{M}])(?:${w})(?=[ -](?:min|hour|hora|heure|stunde|day|d[ií]a|jour|tag|week|seman|semain|woche|month|mes|mois|m[êe]s|monat|year|a[ñn]o|an(?!\\p{L})|ans|jahr|ደቂቃ|ሰዓት|ቀን|ሳምንት|ወር|ዓመት|አመት))`, 'giu'), n]);
const ONES_OM = ['tokko', 'lama', 'sadii', 'afur', 'shan', 'jaha', 'torba', 'saddeet', 'sagal', 'kudhan'], AFTER_OM = /(?<!\p{L})(daqiiqaa|sa'aatii|guyyaa|torban|ji'a|waggaa) (tokko|lama|sadii|afur|shan|jaha|torba|saddeet|sagal|kudhan)(?!\p{L})/giu;
// "Takes one hour" says a length of time, and "one hour is 50 birr" what the price is for. Only the first counts.
const digits = (s) => { if (/\d\s*(?:birr|ብር)|qarshii\s*\d/iu.test(s)) return s; for (const [r, n] of ONES) s = s.replace(r, n); return s.replace(AFTER_OM, (_, u, n) => `${u} ${ONES_OM.indexOf(n.toLowerCase()) + 1}`); };
// "My son is 7" and "from the age of 9".
const KID = /(?<!\p{L})(?:son|daughter|child|kid|baby|boy|girl|he|she|i am|i'm|mucaa\p{L}*|ilma\p{L}*|intala\p{L}*|hij[oa]|niñ[oa]|fils|fille|enfant|filh[oa]|criança|sohn|tochter|kind)(?: \p{L}+)?(?: is| es| a| é| ist|'s)? (\d{1,2})(?![\d:%]|[.,]\d| ?(?:birr|kg|kilo|[ap]m))|(?:ልጄ|ልጅ\p{L}*) (\d{1,2})|(\d{1,2})[ -](?:years?[ -]old|años|ans|anos|jahre|ዓመት|አመት)/giu, AGE = /(?<!\p{L})(?:age of|ages?|aged|umrii|waggaa|edad de|âge de|idade de|alter von)(?: waggaa)? (\d{1,2})|(?<!\p{L})(?:under|over|older than|younger than|from|up to) (\d{1,2})(?= (?:can|may|pay|years|enter|sleep|need|are|is)|[.,]|$)|(\d{1,2}) ?(?:years? (?:old|of age)|years(?= (?:can|may|pay|and|or))|ዓመት በ|አመት በ)/giu;
const YOUNG = /(?<!\p{L})(?:child(?:ren)?|kids?|students?|driver|people|ijooll\p{L}*|niños|enfants|crianças|kinder)(?!\p{L})|ልጆች|ተማሪ/iu, YEARS = /(?<![\d.,])(\d{1,2})(?= ?(?:years?|ዓመት|አመት)| (?:to|እስከ) \d+ ?(?:years?|ዓመት))|(?<!\p{L})waggaa (\d{1,2})/giu;
const agesIn = (s) => [...new Set([...s.matchAll(KID), ...s.matchAll(AGE), ...(YOUNG.test(s) ? s.matchAll(YEARS) : [])].map((m) => `g${m[1] || m[2] || m[3]}`))];
const numbersOf = (s0, s = digits(s0).replace(/(?<=[\u1200-\u135a\u0600-\u06ff])(?=\d)/gu, ' ').replace(/(?<!\p{L})midnight(?!\p{L})/giu, '12 AM').replace(/(?<!\p{L})(?:noon|midday)(?!\p{L})/giu, '12 PM')) => [...new Set([...quantities(s, true), ...agesIn(s), ...[...s.matchAll(CLOCK)].map((m) => `k${m[1]}${m[2] && m[2] !== '00' ? `:${m[2]}` : ''}${m[3]}`)])];
const sort = (q) => (/^(?:min|h|w|d|n|a)\d/.test(q) ? 'long' : q[0]);
// "You can exchange it if it is not opened" says yes.
const TAIL = /(?<=\p{L}{2}[^.]{6,}\s)(?:if|unless|si|wenn|se)\s.*$/iu, PT = /(?<!\p{L})no(?!\p{L})/giu, NO_FEE = re(`${W}(?:no|without|sin|sans|sem|ohne|keine?) (?:\\p{L}+ )?(?:fees?|charges?|costs?|cargos?|costes?|costo|frais|taxas?|custos?|gebühr\\p{L}*|kosten)${E}|(?:kaffaltii|gatii)\\p{L}* hin (?:qabu|gaafat\\p{L}*|kaffal\\p{L}*)|(?:ክፍያ|ዋጋ) የለ[ውም]\\p{L}*|አይከፈልበትም|አያስከፍልም|(?:بدون|بلا|لا) رسوم`), isNo = (s, pt = false) => NOT.test((pt ? s.replace(PT, ' ') : s).replace(NO_FEE, ' ').replace(TAIL, ' ').replace(WITHOUT, ' ').replace(SURE, ' '));
const names = (s) => { const r = new Set(gist(s).keys()); for (const p of placesIn(s)) r.add(`@${p}`);
  // A name with a capital letter: Afar, Canon. The first word of a sentence has one anyway.
  if (FREELY.test(s) || NO_FEE.test(s)) r.add('free');
  for (const m of s.matchAll(NAMED)) { const w = m[0].toLowerCase(); if (!NO_NAME.test(w) && !PLACE_WORDS.has(w) && !gist(w).size && !placesIn(m[0]).size) r.add(`@${w.replace(/(?<=\p{L}{3})(?:'s|a?tti|n)$/u, '')}`); } return r; };
const NAMED = /(?<=[\p{L}\p{N},;:)]\s+|[\u1200-\u135a])\p{Lu}\p{L}{2,}/gu, NO_NAME = new RegExp(`^(?:birr|etb|ids?|kg|vat|we|you|it|sms|${MONTHS.map((m) => m.toLowerCase()).join('|')}|mon|tues?|wed|thurs?|fri|sat|sun)$`);
const money = (q) => q[0] === 'm';
const GENERAL = new Set(['deliver', 'open', 'close', 'sell', 'car', 'keep', 'booking', 'room', 'in a group', 'online', 'bag', 'table', 'rent', 'evening', 'both together', 'alone', 'check-up', 'repair', 'include', 'per extra', 'new', 'used', 'first', 'holidays', 'fresh', 'late']);
// What is done to a thing. Beside the thing itself it says little: "blankets cost 300 birr" is the price for washing one.
const SERVICE = new Set(['wash', 'ironing', 'sewing', 'check-up', 'deliver', 'install', 'print', 'lamination', 'exchange', 'come to the home', 'photo', 'made to order', 'gift wrapping', 'laundry by kilo', 'removing old gel', 'registration', 'full service', 'lesson', 'course', 'studio', 'flowers', 'family', 'ID card', 'guarantee', 'deposit']);
// A place, a name or another number that both have ties the two together.
const numsIn = (s) => (s.match(/\d[\d,.]*\d|\d/g) || []).map((n) => n.replace(/,/g, '')), ties = once((s) => new Set([...placesIn(s), ...[...s.matchAll(/(?<=\S\s+)\p{Lu}[\p{L}\d]{2,}/gu)].map((m) => m[0].toLowerCase()).filter((w) => !/^(?:birr|etb|mon|tue|wed|thu|fri|sat|sun)/.test(w) && !gist(w).size)]));
const tied = (b, c, q) => { const t = ties(c.line), n = /[\d.:]+/.exec(q)?.[0], mine = numsIn(b.text.replace(CLOCK, ' ')).filter((x) => x !== n), its = numsIn(c.line.replace(CLOCK, ' ')); return [...ties(b.line)].some((x) => t.has(x)) || mine.some((x) => its.includes(x)); };
const isThing = (n) => kindOf(n) === 'thing', service = (n) => SERVICE.has(n);

const WORKDAYS = /(?<!\p{L})(?:week ?days?|working days?|guyyoota hojii|guyyaa hojii|días (?:laborables|de semana)|entre semana|en semaine|jours ouvrables|dias (?:úteis|de semana)|werktag\p{L}*|wochentag\p{L}*)(?!\p{L})|የ[ሥስ]ራ ቀና?ት|أيام العمل|أيام الأسبوع/iu, WEEKEND = /(?<!\p{L})(?:weekends?|fin(?:es)? de semana|week-ends?|fins? de semana|wochenende\p{L}*|dhuma torbanii)(?!\p{L})|ቅዳሜና እሁድ|ቅዳሜና እሑድ|عطلة نهاية الأسبوع/iu;
// The days that a text names, "Monday to Friday" with those between.
function daysIn(s0) {
  const s = s0.replace(/(?<!\p{L})በየ(?=\p{L}{2})(?!ቀኑ|ዕለቱ|እለቱ)/gu, '  ');
  const at = DAYS.map((d, i) => ({ i, m: d.exec(s) })).filter((x) => x.m).map((x) => ({ i: x.i, from: x.m.index, to: x.m.index + x.m[0].length })).sort((a, b) => a.from - b.from), out = new Set(at.map((x) => x.i));
  at.forEach((x, k) => { const y = at[k + 1]; if (y && /^\p{L}{0,4}\s*(?:-|–|(?:to|until|till|through|hanga|a|à|au|bis|até|إلى|حتى|እስከ)(?!\p{L})\s*(?:el |le |o )?)|እስከ/iu.test(s.slice(x.to, y.from))) for (let d = x.i; d !== y.i; d = (d + 1) % 7) out.add(d); });
  if (WORKDAYS.test(s)) for (let d = 1; d < 6; d++) out.add(d); if (WEEKEND.test(s)) { out.add(0); out.add(6); }
  return ALL_WEEK.test(s) ? new Set([0, 1, 2, 3, 4, 5, 6, ...out]) : out;
}

// "80 birr an hour or 400 birr a day" are two prices.
const COIN = /\d\s*(?:birr|ብር|بر)(?!\p{L})|(?<!\p{L})(?:qarshii|etb)\s*\d/iu;
// ---- A text in its parts. `own` is what the part itself names. `all` has also what it takes over from the part before it, from its sentence and its subject.
function partsIn(text, top = new Set()) {
  const out = [], pt = guessLang(text) === 'pt' || /[ãõ]|(?<!\p{L})(?:você|uma|seu|sua|dos|das|aos?)(?!\p{L})/iu.test(text); let last = null, n = 0;
  for (const line of strip(text).replace(/(?<!\p{L})(black|gurraach\p{L}*|blanco|noir|preto|schwarz) (and|fi|y|et|e|und) (?=(?:white|adii|negro|blanc|branco|wei(?:ß|ss))(?!\p{L}))/giu, '$1-$2-').split(STOP).filter((x) => x?.trim())) {
    n++; const row = names(line), bits = [], theirs = row.has('cost of your own'); let denied = false; let from = 0; for (const m of line.matchAll(new RegExp(PART.source, 'giu'))) { let to = m.index, next = to + m[0].length; const over = /^\s$/.test(m[0]) && gist(line).spans.find((x) => x.at < to && x.end > next); if (over) { to = over.at; next = to; if (to <= from) continue; } bits.push(line.slice(from, to)); from = next; } bits.push(line.slice(from));
    // "ሥጋ፣ ወተት እና ቅቤ የለውም": where the "no" closes the sentence, it speaks of all that is listed before it.
    const late = new Set(); if (/[\u1200-\u137f]|(?<!\p{L})hin\s/iu.test(line)) for (let i = bits.length - 2; i >= 0 && (late.has(bits[i + 1]) || isNo(bits[i + 1], pt)) && bits[i].trim().split(/\s+/).length < 3 && !/\d/.test(bits[i]) && !YES.test(bits[i]) && !/^\s*(?:lakki|አይ|የለም)\s*$/iu.test(bits[i]); i--) late.add(bits[i]);
    let before = null, lead = [], leadHard = false;
    for (const [b, refused0] of bits.flatMap((x) => (late.has(x) ? [[x, true]] : isNo(x, pt) ? x.split(OR).map((y) => [y, true]) : OR.test(x) && x.split(OR).every((y) => COIN.test(y) && perOf(y).length) ? x.split(OR).map((y) => [y, false]) : [[x, false]]))) {
      if (!b.trim()) continue;
      // "We do not carry money, medicine or live animals" refuses each of them.
      const refused = refused0 || (denied && b.trim().split(/\s+/).length < 4 && !/\d/.test(b) && !/(?<!\p{L})(?:is|are|we|you|it|they|can|only|free)(?!\p{L})/iu.test(b)); denied = refused && b.trim().split(/\s+/).length > 2 && !/[\u1200-\u137f]|(?<!\p{L})hin\s/iu.test(line);
      const own = new Set([...names(b), ...lead]), led = lead, q = numbersOf(b); if (theirs && !q.some(money)) own.add('cost of your own'); const hasThing = [...own].some((x) => isThing(x) && !SERVICE.has(x)), all = new Set(own);
      // "A haircut is 200 birr for men and 150 birr for boys": the second price is for a haircut too.
      const prev = before || ([...own].some(service) ? null : last); if (!hasThing && prev) { const marked = prev.no || [...own].some((x) => kindOf(x) === 'mark' || (!before && kindOf(x) === 'day')); for (const x of prev.all) if (x[0] !== '@' && ((isThing(x) && !(service(x) && [...own].some((y) => kindOf(y) === 'deed'))) || (!marked && kindOf(x) === 'mark'))) all.add(x); }
      const part = { text: b, led, line, row, n, own, all, top, q, get per() { return perOf(b); }, no: refused, hard: leadHard || HARD.test(b) || (bits.length === 1 && HARD.test(line)), free: (FREELY.test(b) || NO_FEE.test(b)) && !refused, days: daysIn(b), sold: SOLD.test(b), first: !before }; part.main = hasThing ? own : all.size > own.size ? all : new Set([...own, ...top]);
      // "With gel, a manicure costs": what stands in front belongs to what follows.
      leadHard = !before && !q.some(money) && bits.length > 1 && (HARD.exec(b.trim())?.index < 3 || /(?:ከሆነ|ta'e|taate)\s*$/u.test(b)) && !isNo(b, pt); lead = !q.length && bits.length > 1 && (b.trim().split(/\s+/).length < 4 && !isNo(b, pt) && !YES.test(b) ? true : !before && /^\s*(?:with|for|on|in|from|con|para|en|avec|pour|com|mit|für|am|an)\s(?:\S+\s?){1,4}$/iu.test(b)) ? [...own] : [];
      // "But not in Afar" says no to the same deed.
      part.deeds = [...own].filter((x) => kindOf(x) === 'deed'); if (!part.deeds.length && prev) part.deeds = prev.deeds; if (part.no) for (const x of part.deeds) all.add(x);
      out.push(part); before = part;
    }
    last = before || last;
  }
  return out;
}
let count = 0;
export const partsOf = once((f) => { const cut = f.indexOf('\n'), out = partsIn(f.slice(cut + 1), names(cut < 0 ? '' : f.slice(0, cut))); count++; for (const p of out) p.fact = count; return out; });
// One check asks for the parts of the same list of facts more than once.
const lists = new WeakMap(); export const partsOfAll = (all) => { let r = lists.get(all); if (!r) lists.set(all, r = all.flatMap(partsOf)); return r; };
// The words of a part that no list knows: "ድፎ" of "ድፎ ዳቦ". What they say may be just what is looked for, and then nothing is certain.
const SMALL = new Set(`come comes back bring brings ready done start starts starting begin begins last lasts long short same day next way people person somebody someone else both everything something anything before after when while until since during always never often once twice time times each other another own every into onto out off along also still already yet again first second third number numbers size sizes piece pieces pack packs bag bags box boxes pair pairs bottle bottles set sets cup cups plate plates glass kind kinds type types normal standard regular simple basic full whole part parts place places shop store customer customers client clients today's please yes sorry unfortunately course sure gladly happy welcome thank thanks see look looking here's that's it's we're you're you'll we'll i'm don't can't cannot isn't aren't finish finished complete keep kept stay stays hold work works working service services hour hours minute minutes day days week weeks month months year years night nights morning evening afternoon noon midnight page pages square metre metres percent half total extra alone together only just about around over under above below more less least most between from up down without except cheap cheaper cheapest expensive dearest together well good best better nice fresh free paid payment pays bill amount sum money price list rate fee offer deal discount now then there where which who whom whose why how what depending depends according such like as at by per its this these those them they their his her him he she must should may might shall will would could was were been being has had having does did doing got get gets getting go goes going went gone put let lets make makes made making take takes took taken taking give gives gave given giving`.split(/\s+/));
const unknownIn = once((text) => {
  let rest = text.replace(/አዲስ አበባ/g, ' ').replace(FREELY, (x) => ' '.repeat(x.length)).replace(/(?<!\p{L})(?:es|está|son|c'est|est|sont|é|são|ist|sind|هو|هي)(?!\p{L})/giu, (x) => ' '.repeat(x.length)); for (const x of [...gist(text).spans].sort((a, b) => b.at - a.at)) rest = `${rest.slice(0, x.at)}${' '.repeat(x.end - x.at)}${rest.slice(x.end)}`;
  rest = rest.replace(/(?<!\p{L})(?:[AP]M|birr|etb|ብር)(?!\p{L})/giu, ' ').replace(/(?<=[^.!?\s]\s+)\p{Lu}\p{Ll}+/gu, ' ').replace(/\d[\d,.:]*\p{L}*/gu, ' ');
  const lang = guessLang(text) || 'en', goods = words(rest).filter((w) => thing(w)).map((w) => w.w);
  return lang === 'en' ? [...goods, ...words(rest).filter((w) => w.k[0] !== '=' && w.k[0] !== '#' && !SMALL.has(w.w)).map((w) => w.w)] : [...goods, ...strangeWords(rest, lang, '')];
});
const has = (p, x) => p.all.has(x) || p.top.has(x);

// ---- 1 and 2. The number of something else.
function elsewhere(answer, parts, asked, mine) {
  const said = new Set([...names(answer), ...names(asked)]), wanted = names(asked);
  for (const b of mine) {
    // "150 km a week" for "a day".
    if (b.per.length === 1) for (const n of numsIn(b.text)) { if (Number(n) < 2) continue; const here = parts.filter((p) => numsIn(p.text).includes(n)); if (here.length && here.every((p) => p.per.length && !p.per.includes(b.per[0]))) return 'the facts count it by another time'; }
    if (!b.q.length || b.no) continue;
    // What this part of the answer is about: its own words, or those of its sentence, or what was asked.
    let about = [...b.own]; const things = about.filter((x) => isThing(x) && !service(x)); if (!things.length && !unknownIn(b.line).length) { const more = [...b.all].filter((x) => !b.own.has(x)), ask = [...wanted].filter((x) => kindOf(x) !== 'deed' && x !== 'free'); about = [...new Set([...about, ...(more.length ? [...more, ...(b.q.some(money) ? [] : ask.filter(isThing))] : ask)])]; }
    about = about.filter((x) => !(kindOf(x) === 'day' && b.q.includes(`y${x.slice(3)}`) && b.q.length === 1)); if (!about.length) continue;
    for (const q of b.q) {
      if (/^[ytcg]/.test(q)) continue;
      const here = parts.filter((p) => p.q.includes(q)); if (!here.length) continue;
      // "Monday to Saturday" holds for a Friday too, unless the Friday has hours of its own there.
      const cover = (p) => about.filter((x) => has(p, x) || (kindOf(x) === 'day' && p.days.has(Number(x.slice(3))) && !parts.some((r) => r !== p && r.fact === p.fact && r.own.has(x) && r.q.some((y) => y[0] === 'k') && !r.own.has('close')))), extra = (p) => [...p.own].filter((x) => !said.has(x) && (kindOf(x) !== 'deed' || (money(q) && ['booking', 'rent', 'install', 'repair'].includes(x))) && !['both together', 'alone', 'free', 'other towns', 'inside the town'].includes(x) && x[0] !== '@'), mates = b.q.filter((x) => x !== q), other = (p) => [...p.main].some((x) => (isThing(x) || (kindOf(x) === 'mark' && !cover(p).length)) && !b.all.has(x) && (!said.has(x) || things.length > 0));
      const rivals = parts.filter((p) => !p.q.includes(q) && p.q.some((x) => sort(x) === sort(q) && !b.q.includes(x)));
      const best = Math.max(...here.map((p) => cover(p).length));
      const beaten = here.every((c) => { if (tied(b, c, q)) return false; const mineC = cover(c), lack = about.filter((x) => !has(c, x)); return rivals.some((r) => { const co = cover(r); if (!co.length || !mineC.every((x) => co.includes(x))) return false;
        // The rival names something that the answer names too, and the part with this number does not.
        return co.length > mineC.length && lack.some((x) => r.main.has(x) && !GENERAL.has(x) && kindOf(x) !== 'deed' && (!SERVICE.has(x) || !mineC.some(isThing))) && (mineC.length > 0 || other(c) || (q[0] === 'k' && lack.some((x) => kindOf(x) === 'day' && r.own.has(x)))) && (!c.row.has(lack.find((x) => r.main.has(x))) || (r.line === c.line && lack.some((x) => r.own.has(x) && !c.all.has(x)) && [...c.own].some((x) => !b.all.has(x) && !r.all.has(x) && kindOf(x) !== 'deed'))) && (other(c) || !unknownIn(c.text).length); }); });
      if (beaten && best < about.length) return `${q.replace(/^[a-z]+/, '')} belongs to something else in the facts`;
      // Both speak of the same, and the one with this number has something more, which nobody spoke of.
      const near = here.filter((c) => cover(c).length || !other(c)), narrow = near.length > 0 && near.every((c) => { if (tied(b, c, q) || [...ties(answer)].some((x) => ties(c.line).has(x))) return false; const mineC = cover(c); return mineC.length && extra(c).length && rivals.some((r) => r.q.some((x) => sort(x) === sort(q)) && mineC.every((x) => has(r, x)) && (r.line !== c.line || mineC.some((x) => r.own.has(x))) && !extra(r).length && [...r.main].every((x) => !isThing(x) || about.includes(x)) && !r.hard && !unknownIn(r.text).length); });
      if (narrow && (q[0] !== 'k' || near.every((c) => extra(c).some((x) => kindOf(x) === 'mark'))) && !unknownIn(b.line).length) return `${q.replace(/^[a-z]+/, '')} is for something more special in the facts`;
      // "With chairs it is 14,000 birr", and nobody spoke of chairs. The tent alone has a price of its own in the same fact.
      if (money(q) && here.every((c) => { if (tied(b, c, q) || !cover(c).length || !WITH.test(c.text)) return false; const more = [...c.own].filter((x) => isThing(x) && !service(x) && !said.has(x)); return more.length && rivals.some((r) => r.fact === c.fact && r.q.some(money) && !r.hard && !WITH.test(r.text) && cover(c).every((x) => has(r, x)) && !more.some((x) => r.own.has(x))); })) return `${q.slice(1)} is for something more special in the facts`;
      // It holds only on a condition, and another number holds without one.
      if (money(q) && !SOFT.test(b.line) && !HARD.test(answer) && here.every((c) => c.hard && !tied(b, c, q) && cover(c).length && ![...c.own].some((x) => kindOf(x) === 'mark' && said.has(x) && !rivals.some((r) => has(r, x))) && rivals.some((r) => r.q.some(money) && !r.hard && cover(c).every((x) => has(r, x)) && !extra(r).length))) return `${q.slice(1)} holds only on a condition, and the answer does not say it`;
      // The facts speak of this thing, and give this number only to others.
      const goods = about.filter((x) => isThing(x) && !GENERAL.has(x)); if ((money(q) || q[0] === 'p') && goods.length && mates.length < 3 && parts.some((p) => goods.some((x) => has(p, x))) && here.every((c) => !tied(b, c, q) && !cover(c).length && !goods.some((x) => c.row.has(x)) && [...c.own].some((x) => isThing(x) && !said.has(x)))) return `${q.slice(1)} belongs to something else in the facts`;
    }
  }
  return '';
}

// ---- 3. A "yes" to what the facts refuse, and a "no" to what they say.
// These deeds say enough alone. The others need a thing beside them.
const STRONG = new Set(['come to the home', 'smoke', 'take old things', 'charge a phone', 'pay in parts', 'pay on credit', 'pay by card', 'pay in cash', 'pay by Telebirr', 'pay by bank', 'insurance', 'milk powder', 'sending abroad', 'copied software', 'give money back', 'live music', 'parking', 'wifi', 'visa paper', 'alcohol', 'wine', 'pets', 'eye test', 'software', 'repair', 'deposit', 'driver', 'fuel']), NONE = re(`${W}(?:no|any|at all|none|homaa\\p{L}*|ningun\\p{L}*|aucun\\p{L}*|nenhum\\p{L}*|kein\\p{L}*)${E}|ምንም|أي`), PAYING = ['pay by card', 'pay in cash', 'pay by Telebirr', 'pay by bank'];
const EASY = /(?<!\p{L})(?:ok(?:ay)?|fine|possible|can|may|allowed|welcome|available|happy to|gladly|we do|included|dandeess\p{L}*|danda'\p{L}*|hayyamam\p{L}*|ni qabna|puede|podemos|posible|pouvez|possible|peut|pode|possível|können|möglich|kann|gerne)(?!\p{L})|ይች[ላል]\p{L}*|ይቻላል|እንችላለን|أمكن|يمكن|ممكن/iu;
const BOUNDED = /በታች|በላይ|ከፍ[ሉል]\p{L}*ም|ክፍያ|(?<!\p{L})(?:gadi|ol|pay\p{L}*|kaffal\p{L}*|pag\p{L}*|paie\p{L}*|zahl\p{L}*|caal\p{L}*|no need|need|needed|necesit\p{L}*|besoin|nötig)(?!\p{L})|አያስፈልግ/iu, firmly = (p) => !p.hard && !CONDS.test(p.text) && !EXCEPT.test(p.text.replace(/^\s*but(?= not)/iu, '')) && !ONLY.test(p.text);
// Read once for each part, because the facts stay the same from one question to the next.
const firm = (p) => p.firm ??= firmly(p), core = (p) => p.core ??= coreOf(p);
// What a part speaks of, without the words that say little. Nothing of it may follow from another.
const coreOf = (p) => roots([...(p.no && !p.own.has('include') && ![...p.own].some((x) => kindOf(x) === 'deed') ? p.deeds : []), ...(![...p.own].some((x) => isThing(x) && !service(x)) ? [...p.all].filter((x) => p.own.has(x) || kindOf(x) === 'deed' || ![...p.own].some((y) => y[0] === '@') || ![...p.all].some((y) => kindOf(y) === 'deed')) : p.own)].filter((x) => !['include', 'in a group', 'per extra', 'alone', 'both together', 'keeping files', 'open', 'close', 'we pay it', 'cost of your own'].includes(x) || (p.own.has(x) && ['include', 'open', 'keeping files'].includes(x))));
function opposite(answer, parts, asked, mine) {
  const q = names(asked), said = new Set([...names(answer), ...q]), whole = answer.replace(SURE, ' '), anyNo = NOT.test(whole) || WITHOUT.test(whole) || EXCEPT.test(whole) || SOLD.test(whole) || ONLY.test(whole), yes = mine.some((b) => b.first && YES.test(b.line));
  for (const p of parts) {
    if (!p.no || !firm(p) || WITHOUT.test(p.text) || p.sold || (LIMIT.test(p.text) && p.q.some((x) => !money(x)))) continue;
    const s0 = core(p), extraThings = p.led.filter(isThing), list = extraThings.length ? [s0.filter((x) => !p.led.includes(x)), ...extraThings.map((x) => s0.filter((y) => y === x || kindOf(y) === 'deed' || service(y)))] : [s0]; for (const s of list) { const strong = s.some((x) => STRONG.has(x)) && s.length < 3; const lone = s.length === 1 && isThing(s[0]) && !GENERAL.has(s[0]) && !service(s[0]) && p.text.trim().split(/\s+/).length < 8 && !parts.some((o) => o !== p && !o.no && has(o, s[0])); if (s.length < 2 && !strong && !lone) continue;
    if (!s.some((x) => kindOf(x) !== 'day' && x[0] !== '@')) continue;
    // Another part of the facts says it after all, perhaps of something that the answer means.
    if (parts.some((o) => o !== p && !o.no && s.every((x) => has(o, x)) && s.some((x) => o.own.has(x)) && !o.sold && !/^\s*(?:if|when|yoo|si|wenn|se)(?!\p{L})/iu.test(o.text))) continue;
    const day = s.some((x) => kindOf(x) === 'day');
    for (const b of mine) if (!b.no && !b.sold && !b.hard && !OUTSIDE.test(b.text) && !CONDS.test(b.text) && !ONLY.test(b.text) && !WITHOUT.test(b.text) && s.every((x) => b.all.has(x) || (b.first && b.n === 1 && !day && q.has(x) && (yes || kindOf(x) !== 'deed') && !mine.some((o) => o !== b && o.own.has(x)))) && s.some((x) => b.own.has(x)) && (EASY.test(b.text) || b.q.some(money) || (yes && b.n <= 2) || s.length > 1)) return `the facts say no about ${s.join(' and ').replace(/@\w+/g, 'that place')}`;
    if (yes && !anyNo && s.every((x) => said.has(x)) && s.some((x) => q.has(x))) return `the facts say no about ${s.join(' and ').replace(/@\w+/g, 'that place')}`; }
  }
  for (const b of mine) {
    if (!b.no || b.sold || b.hard || (OUTSIDE.test(b.text) && placesIn(b.text).size) || b.own.has('per extra') || /\d/.test(b.text.replace(/\d[\d,]* (?:birr|ብር)/gu, '')) || BOUNDED.test(b.text) || IF.test(b.text) || CONDS.test(b.text) || WITHOUT.test(b.text)) continue;
    const s = core(b); if ((s.length < 2 && !s.some((x) => STRONG.has(x))) || !s.some((x) => x[0] !== '@' && b.own.has(x)) || s.some((x) => kindOf(x) === 'day')) continue;
    const for1 = parts.filter((p) => s.every((x) => has(p, x)) && s.some((x) => p.own.has(x))); if (!for1.length || for1.some((p) => p.no || p.sold || (!firm(p) && !(NONE.test(b.text) && ONLY.test(p.text))) || p.hard || WITHOUT.test(p.line))) continue;
    const deed = (x) => kindOf(x) === 'deed' || STRONG.has(x); if (parts.some((p) => p.no && s.some((x) => p.own.has(x) && deed(x)) && (s.every((x) => deed(x) || has(p, x)) || ![...p.main].some(isThing)))) continue;
    return `the facts do not say no about ${s.join(' and ').replace(/@\w+/g, 'that place')}`;
  }
  return '';
}

// ---- 4 and 5. Rules that stand in pairs: free or paid, with or without an appointment, before or on arrival, open or closed, and what holds only under a condition.
const NEEDS = re(`${W}(?:please|must|need|needs|needed|required?|only|have to|has to|qab\\p{L}*|barbaachis\\p{L}*|maaloo|debe|necesita|faut|devez|precisa|muss|müssen|bitte|nur)${E}|አለብ\\p{L}*|አለበት|ያስፈልጋ\\p{L}*|እባክ\\p{L}*|ይያዙ|يجب|يلزم|يرجى`);
const NO_NEED = /ቀጠሮ አያስፈልግ|(?<!\p{L})(?:beellamni|beellama) hin barbaachis|(?:no|not?) (?:need )?(?:an? |any )?(?:appointment|booking)/iu, WITH = re(`${W}(?:with|con|avec|com|mit|waliin|wajjin|qabu|qaba)${E}|ጋር|ያለው|ያላት|ጨምሮ|مع${E}`);
const REST = /(?<!\p{L})(?:rest|balance|remaining|remainder|hafe\p{L}*|hafaa\p{L}*|resto|restante|reste|solde|übrige\p{L}*)(?!\p{L})|ቀሪ|የቀረ|الباقي|المتبقي/iu, EVE = /(?<!\p{L})eves?(?!\p{L})|ዋዜማ/iu;
const SIZE = /(?<![a-z\p{N}'’-])(?<!\p{Lu})(?:XXS|XS|S|M|L|XL|XXL|[2-6]XL)(?![\p{L}'’-])/gu, sizes = (s) => new Set((s.match(SIZE) || [])), SIZED = /size|ሳይዝ|መጠን|safar|lakkoofs|talla|taille|größe|gr\.|tamanho|مقاس/iu;
const DOABLE = new Set(['pay in parts', 'give back', 'exchange', 'rent', 'pausing', 'cancelling', 'take old things', 'install']), WHO = new Set(['members', 'women', 'men', 'adults', 'guests', 'students', 'children']), NOWADAYS = re(`${W}(?:now|today|tonight|at once|immediately|right away|same day|har'a|har'uma|amma|hoy|ahora|aujourd'hui|tout de suite|maintenant|hoje|agora|heute|jetzt|sofort|zare|ahun)${E}|ዛሬ|አሁን|ወዲያው|اليوم|الآن`), AHEAD = re(`(?:order|book|reserv|tell us|ajaj|beellam|encarg|reserv|command|réserv|encomend|bestell)[^.]{0,40}(?:(?:days?|hours?|weeks?|months?) (?:before|ahead|earlier|in advance)|dura|antes|avant|vorher)|(?:ይዘዙ|ማዘዝ|ይያዙ|ይንገሩን)|(?:ቀን|ሰዓት|ሳምንት) (?:አስቀድ|በፊት|ቀድ)`);
const PRICED1 = /\d[\d,.]*\s*(?:birr|ብር)|qarshii\s*\d[\d,.]*/giu, ANYTIME = re(`${W}(?:any ?time|always|24 hours|around the clock|yeroo (?:barbaaddan|feetan|hunda)\\p{L}*|a cualquier hora|siempre|à toute heure|n'importe quand|a qualquer hora|jederzeit|immer)${E}|በማንኛውም (?:ሰዓት|ጊዜ)|ሁልጊዜ|ሁል ጊዜ|في أي وقت`);
const FEE = re(`${W}(?:for a fee|extra charge|costs? extra|at extra cost|paid separately|not free|kaffaltiidhaan|kaffaltii qab\\p{L}*|de pago|se paga aparte|payante?s?|en supplément|é pag[oa]|kostenpflichtig|gegen aufpreis)${E}|በክፍያ|ይከፈልበታል|ተጨማሪ ክፍያ|مدفوع|برسوم`);
const ATMOST = re(`${W}(?:at most|maximum|max\\.?|up to|no more than|hanga|hasta|como máximo|au maximum|jusqu'à|até|no máximo|höchstens|bis zu)${E}|ቢበዛ|እስከ|على الأكثر|حتى`);
const monthsOf = once(monthsNamed), OUTSIDE = /(?<!\p{L})(?:outside|beyond|ala|alaa|fuera de|hors de|en dehors de|fora de|außerhalb)(?!\p{L})|ውጭ|ውጪ|خارج/iu;
const TONGUES = ['amhar\\p{L}*|አማርኛ|الأمهرية', "(?:afaan )?orom\\p{L}*|ኦሮምኛ|الأورومية", 'tigri[nñg]\\p{L}*|tigrigna|ትግርኛ|التغرينية', "english|inglés|inglês|anglais|englisch|(?:afaan )?ingili[fzs]\\p{L}*|እንግሊዝኛ|الإنجليزية|الانجليزية", "french|francés|français|francês|französisch|(?:afaan )?faransaa\\p{L}*|ፈረንሳይኛ|الفرنسية", "arabic|árabe|arabe|arabisch|(?:afaan )?arab\\p{L}*|ዓረብኛ|አረብኛ|العربية", 'spanish|español|espagnol|espanhol|spanisch|ስፓኒሽ|الإسبانية', 'german|alemán|allemand|alemão|deutsch|ጀርመንኛ|الألمانية', 'italian|italiano|italien|italienisch|ጣሊያንኛ|الإيطالية', 'chinese|chino|chinois|chinês|chinesisch|ቻይንኛ|الصينية', 'somali\\p{L}*|ሶማልኛ|الصومالية'].map((w) => re(`${W}(?:በ|የ|ከ)?(?:${w})(?:ና|ም|ን)?${E}`));
const tonguesIn = (s) => TONGUES.flatMap((r, i) => (r.test(s) ? [i] : [])), TALKS = /(?<!\p{L})(?:speak|write|written|translat|languages?|spoken|habl|escrib|idiomas?|traduc|parl|écri|traduis|langues?|falam|escrev|traduz|línguas?|sprech|schreib|übersetz|sprachen?|dubba|barrees|afaan|hiik)\p{L}*|እንናገራ|እንጽፋ|እንተረጉማ|ቋንቋ|نتحدث|نكتب|نترجم|لغ/iu;
const TERMS = ['in its box', 'once opened', 'bought here', 'a parent'];
const counted = (s) => { const m = /^\s*(\d{1,3})\s+\p{L}/u.exec(s); return m && Number(m[1]) > 1 ? m[1] : ''; }, ONE = /^\s*(?:one|a single|una|un|uma|um|une|eine?|አንድ|(?:\S+ )?tokko)(?!\p{L})/iu;
const UNTIL = new RegExp(`^(?:until|hanga|hasta|jusqu'au|até|bis)|^እስከ|^حتى`, 'iu');
function paired(answer, parts, asked, mine, all) {
  const q = names(asked), said = new Set([...names(answer), ...q]), yes = mine.some((b) => b.first && YES.test(b.line)), days = daysIn(`${asked} ${answer}`), soft = SOFT.test(answer) || HARD.test(answer) || CONDS.test(answer) || ONLY.test(answer), known = (x) => parts.some((p) => has(p, x)), unless = CONDS.test(answer) || ONLY.test(answer) || EXCEPT.test(answer), askedFor = numbersOf(asked), asksAbout = [...asked.matchAll(/(?<![\d.,:])(\d{1,3})(?![\d.,:%]|\s*(?:birr|ብር|am|pm|days?|hours?|weeks?|months?|years?|ቀን|ሰዓት))/giu)].map((m) => Number(m[1])), big = numsIn(asked).map(Number).filter((x) => x >= 1000);
  const meets = (p) => { const d = [...new Set(parts.filter((o) => o.line === p.line && o.n === p.n).flatMap((o) => [...o.days]))]; return !d.length || [...days].some((x) => d.includes(x)); };
  // Whether a limit in the sentence of this part keeps somebody of that age out.
  const refusesAge = (p, n) => parts.filter((o) => o.fact === p.fact && o.n === p.n).some((o) => { const g = o.q.filter((y) => y[0] === 'g').map((y) => Number(y.slice(1))); return g.length > 1 ? n < Math.min(...g) || n > Math.max(...g) : g.length === 1 && (ABOVE.test(o.text) || /older|least/iu.test(o.text) ? n < g[0] : /under|younger|up to|በታች|gadi|unter|menor|moins/iu.test(o.text) && n >= g[0]); });
  for (const b of mine) {
    if (b.sold) continue;
    const own = [...b.own], things = own.filter((x) => isThing(x) || x[0] === '@');
    // "It is free", where it has a price, and is free only for who takes something else with it.
    if (b.free && !b.hard && !b.q.some(money)) {
      // "Members get one hour for free" makes it free for them, and for nobody else.
      const sure = (p) => !p.hard && !CONDS.test(p.text) && !IF.test(p.text) && ![...p.own].some((x) => WHO.has(x) && !said.has(x));
      let about = roots([...b.own].filter((x) => x !== 'include' && x !== 'free' && known(x))); if (!about.some((x) => isThing(x)) && (unknownIn(b.text).length || (b.n > 1 && !yes))) about = []; else if (!about.some((x) => isThing(x))) about = roots([...new Set([...about, ...[...b.all, ...q].filter((x) => (isThing(x) || x[0] === '@' || kindOf(x) === 'deed') && known(x))])]);
      if (about.length) {
        const of = (p) => about.filter((x) => has(p, x)).length, best = Math.max(...parts.map(of)), near = parts.filter((p) => of(p) === best && best > 0 && about.some((x) => p.own.has(x) || (p.main.has(x) && !p.own.size))), paid = near.filter((p) => p.q.some(money) && !p.free), free = near.filter((p) => p.free);
        if (best === about.length && paid.length && paid.some((p) => !p.hard) && !free.some(sure) && !SOFT.test(b.line) && !soft && !parts.some((p) => p.free && sure(p) && about.some((x) => has(p, x)))) return 'it says that something is free which has a price in the facts';
        // Free inside the town, and another place has a price of its own.
        const place = [...said].filter((x) => x[0] === '@' && known(x)); if (place.length && !b.no) { const there = parts.filter((p) => place.some((x) => p.own.has(x)) && (p.q.some(money) || p.free || p.no)); if (there.length && there.every((p) => (p.q.some(money) && !p.free) || p.no) && there.some((p) => about.some((x) => has(p, x)) || !about.length) && !parts.some((p) => p.free && place.some((x) => p.main.has(x)))) return 'it says that something is free which has a price there in the facts'; }
      }
    }
    // A price for what costs nothing.
    if (b.q.some(money) && !b.no && !b.free) for (const x of things.filter((y) => !GENERAL.has(y) && !service(y) && y[0] !== '@')) { if (things.some((y) => y !== x && parts.some((p) => p.own.has(y) && p.q.some((z) => money(z) && (b.q.includes(z) || !p.hard && things.length > 1 && kindOf(y) === 'mark'))))) break; const at = parts.filter((p) => p.own.has(x)); if (at.length && at.every((p) => p.free && !p.hard && !CONDS.test(p.line) && !p.q.some(money)) && !parts.some((p) => has(p, x) && p.q.some((y) => b.q.includes(y)))) return 'it gives a price for something that is free in the facts'; }
    // "Fuel is included", where the visitor pays it, and "we pay it".
    if (!b.no && (b.own.has('include') || b.own.has('we pay it')) && things.some((x) => parts.some((p) => has(p, x) && p.own.has('cost of your own')) && !parts.some((p) => has(p, x) && p.own.has('include') && !p.no))) return 'the facts say that the visitor pays that';
    if (b.free && things.some((x) => parts.some((p) => p.own.has(x) && p.own.has('cost of your own')) && !parts.some((p) => p.own.has(x) && p.free))) return 'the facts say that the visitor brings or pays that';
    // "Breakfast is for a fee", where it is part of the price.
    if (!b.no && !CONDS.test(answer.replace(FEE, ' ')) && !b.q.some(money) && FEE.test(b.text) && !b.own.has('include')) for (const x of things.filter((y) => !GENERAL.has(y))) { const at = parts.filter((p) => p.main.has(x) && (p.free || p.own.has('include') || p.q.some(money))); if (at.length && at.every((p) => !p.q.some(money) && !p.no && !p.hard && firm(p))) return 'the facts say that it costs nothing more'; }
    // Paid before, or when it arrives.
    if (!REST.test(answer) && !all.some((f) => REST.test(f))) for (const [x, y] of [['pay on arrival', 'pay first'], ['pay first', 'pay on arrival']]) if (!b.no && b.own.has(x) && !said.has(y) && !known(x) && parts.some((p) => p.own.has(y) && !p.no && ([...p.main].some((z) => said.has(z) && z !== y) || parts.filter((o) => o.own.has(y)).length === 1))) return 'the facts say that it is paid at another time';
    // No appointment needed, where one is, and the other way round.
    if (own.some((x) => x === 'booking' || x === 'without booking')) {
      const none = (p) => p.own.has('without booking') || (p.own.has('booking') && p.no), need = (p) => p.own.has('booking') && !p.no && !p.own.has('without booking') && !p.q.some(money) && (NEEDS.test(p.text) || NEEDS.test(p.line));
      const rules = parts.filter((p) => (none(p) || need(p)) && meets(p)), ours = rules.filter((p) => [...p.main].some((x) => x !== 'booking' && x !== 'without booking' && x[0] !== 'd' && said.has(x))), rule = ours.length ? ours : rules; const others = own.filter((x) => isThing(x) && x !== 'booking');
      if ((NO_NEED.test(b.text) || (none(b) && !(b.own.has('without booking') && b.no))) && !b.hard && rule.length && rule.every(need) && rule.every((p) => !p.hard && !HARD.test(p.line) && !/(?<!\p{L})(?:for more than|from|over) \d/iu.test(p.line) && ![...p.main].some((x) => isThing(x) && !said.has(x) && x !== 'booking')) && !others.length) return 'the facts ask for an appointment';
      if (need(b) && yes && daysIn(asked).size && rule.length && rule.every(none)) return 'the facts ask for no appointment on that day';
    }
    if (!b.no && b.own.has('without prescription') && things.some((x) => parts.some((p) => has(p, x) && p.main.has(x) && (p.own.has('with prescription') || (p.own.has('a prescription') && ONLY.test(p.text)))) && !parts.some((p) => has(p, x) && p.own.has('without prescription')))) return 'the facts ask for a prescription';
    // "We only take cash", where the facts name other ways too.
    if (ONLY.test(b.text) && !b.no && !(/\d/.test(asked) && /\d/.test(answer))) {
      if (own.some((x) => PAYING.includes(x)) && parts.some((p) => !p.no && !p.hard && PAYING.some((x) => p.own.has(x) && !said.has(x))) && !/\d/.test(b.text)) return 'it says "only", and the facts name others too';
      if (own.some((x) => PAYING.includes(x)) && PAYING.some((x) => q.has(x) && !own.includes(x) && parts.some((p) => p.own.has(x) && !p.no && !p.hard)) && !/\d/.test(b.text)) return 'it says "only", and the facts name others too';
      const k = b.q.filter((x) => x[0] === 'k'); if (k.length === 1) { const at = parts.filter((p) => p.q.includes(k[0]) && p.q.filter((x) => x[0] === 'k').length === 1 && about1(b, p)); if (at.length && at.every((p) => parts.some((o) => o !== p && o.line === p.line && o.n === p.n && o.fact === p.fact && o.q.filter((x) => x[0] === 'k').length === 1 && !o.hard && !p.hard && !o.q.some((x) => answer.includes(x.slice(1, -1)))))) return 'it says "only", and the facts name another time too'; }
    }
    // Open on holidays, or not.
    if (b.own.has('holidays') && !EVE.test(answer)) { const no1 = b.own.has('close') || EXCEPT.test(b.text) || (b.no && b.own.has('open')); const at = parts.filter((p) => p.own.has('holidays')), shut = (p) => p.own.has('close') || p.no || EXCEPT.test(p.text), o = at.filter((p) => !shut(p) && (p.own.has('open') || p.line.match(CLOCK) || ALSO.test(p.text))); if (at.length && at.every(shut) && !no1 && !b.no && (b.own.has('open') || yes)) return 'the facts say that it is closed then'; if (o.length === at.length && at.length && no1) return 'the facts say that it is open then'; }
    // "The small car comes with a driver", where it comes without one.
    for (const x of own.filter((y) => isThing(y) && !service(y))) { const rest = [...b.all].filter((y) => y !== x && (isThing(y) || kindOf(y) === 'mark') && known(y)), about = roots(rest); if (!about.length) continue;
      const both = parts.filter((p) => p.own.has(x) && about.every((y) => has(p, y)) && !p.no && !p.hard), out = WITHOUT.test(b.text), within = WITH.test(b.text); if (out === within || b.no || !both.length) continue;
      if (out && both.every((p) => WITH.test(p.text) && !WITHOUT.test(p.text))) return 'it says "without", and the facts say "with"'; if (within && both.every((p) => WITHOUT.test(p.text))) return 'it says "with", and the facts say "without"'; }
    // The showroom is not where the workshop is.
    for (const x of ['showroom', 'workshop', 'office', 'warehouse', 'factory']) if (own.includes(x) && !b.no) { const here = own.filter((y) => y[0] === '@' && placesIn(b.text).size), at = parts.filter((p) => p.own.has(x) && [...p.own].some((y) => y[0] === '@')); if (here.length && at.length && here.some((y) => parts.some((p) => p.own.has(y))) && !here.some((y) => at.some((p) => p.own.has(y)))) return 'the facts say that it is somewhere else'; }
    // "It is there now", where it is sold out.
    if (!b.no && !SOLD.test(answer) && !NOT.test(answer) && (yes || b.q.some(money))) { const k = core(b).filter((x) => known(x)); if (k.some(isThing) && k.length > 1 && parts.some((p) => p.sold && k.every((x) => has(p, x))) && !parts.some((p) => !p.sold && k.every((x) => has(p, x)) && !parts.some((o) => o.sold && o.n === p.n && o.fact === p.fact))) return 'it is sold out in the facts'; }
    // A size that is not there.
    const my = sizes(b.text); if (my.size && !b.no && (b.own.size || q.size)) { const at = parts.filter((p) => SIZED.test(p.text) || sizes(p.text).size > 1).filter((p) => ![...p.main].some(isThing) || [...p.main].some((x) => said.has(x))), have = new Set(all.flatMap((f) => [...sizes(f)])); if (at.length && [...my].some((x) => !have.has(x))) return 'it names a size that is not in the facts'; }
    // "One photo is 150 birr", where four are.
    for (const m of b.q.filter(money)) if (ONE.test(b.text)) { const at = parts.filter((p) => p.q.includes(m)); if (at.length && at.every((p) => counted(p.text) && !numsIn(`${asked} ${answer}`).includes(counted(p.text)) && [...b.own].some((x) => p.own.has(x)))) return 'that is the price of several, and it says one'; }
    // "Until January 15 it is 700 birr", and that is the price after it.
    const t = b.q.filter((x) => x[0] === 't'), m = b.q.filter(money); if (t.length && m.length && UNTIL.test(b.text.trim())) { const at = parts.filter((p) => t.every((x) => p.q.includes(x)) && p.q.some(money)); if (at.length && at.every((p) => !m.some((x) => p.q.includes(x)))) return 'another price holds until that day'; }
    // Days that are not those of the facts: "every Tuesday and Thursday" for "every Tuesday and Friday".
    if (b.days.size && !b.no && !b.hard) {
      const about = roots([...b.main].filter((x) => kindOf(x) !== 'day' && known(x) && !['open', 'close'].includes(x))), of = (p) => about.filter((x) => has(p, x)).length, lines = new Map(); for (const p of parts) if (p.days.size) { const k = `${p.fact}|${p.n}`; const l = lines.get(k) || { days: new Set(), c: 0, no: false }; for (const d of p.days) l.days.add(d); l.c = Math.max(l.c, of(p)); l.no ||= p.no || p.sold || p.own.has('close'); lines.set(k, l); }
      const best = [...lines.values()].filter((l) => l.c === about.length && about.length); if (best.length && about.some((x) => !GENERAL.has(x)) && best.every((l) => !l.no && l.days.size < 7 && [...b.days].some((d) => !l.days.has(d)))) return 'the facts give other days for it';
    }
    // "Yes, you may pay in parts", and the facts allow it only for some orders.
    if (!b.no && !soft && (yes || EASY.test(b.text))) {
      const deeds = own.filter((x) => STRONG.has(x) || ['give back', 'exchange', 'booking', 'rent'].includes(x)); for (const d of deeds) { const at = parts.filter((p) => p.own.has(d) && !p.no); if (at.length && at.every((p) => ONLY.test(p.line) || re(`${W}(?:if|unless|yoo|si|wenn|se)${E}|ከሆነ|إذا`).test(p.line)) && !at.some((p) => numsIn(p.line).some((n) => numsIn(answer).includes(n) && Number(n) > 9 && !numsIn(asked).includes(n)))) return `the facts have a condition about ${d}, and it leaves it out`; }
    }
    // "Yes, you can pay in parts", said about a filling, and only braces are paid like that.
    if (!b.no && (yes || EASY.test(b.text)) && !unless) for (const d of own.filter((x) => DOABLE.has(x))) {
      const at = parts.filter((p) => p.own.has(d) && !p.no), of = (p) => [...p.row].filter((x) => isThing(x) && !service(x) && !STRONG.has(x) && !GENERAL.has(x)), mineT = [...new Set([...b.own, ...q])].filter((x) => isThing(x) && !service(x) && !STRONG.has(x) && !GENERAL.has(x) && known(x));
      if (at.length && mineT.length && at.every((p) => of(p).length && !of(p).some((x) => said.has(x)) && !mineT.some((x) => has(p, x)))) return `the facts say that only of something else`;
    }
    // Only for members, only for women.
    if (!b.no && yes && !unless && b.n <= 2) for (const p of parts) { const who = [...p.own].filter((x) => WHO.has(x)); if (!who.length || !ONLY.test(p.text) || p.no) continue; const k = [...p.main].filter((x) => isThing(x) && !GENERAL.has(x)); if (k.length && k.every((x) => said.has(x)) && !who.some((x) => names(answer).has(x))) return 'the facts say that it is only for some people, and it leaves that out'; }
    // "Yes, today", where it has to be ordered some time before.
    if (!b.no && yes && !unless && NOWADAYS.test(`${asked} ${answer}`)) { const k = roots([...b.main, ...q].filter((x) => isThing(x) && !service(x) && !GENERAL.has(x) && known(x))); if (k.length && !/\d/.test(answer.replace(/\d[\d,.]*\s*(?:birr|ብር)|qarshii\s*\d[\d,.]*/giu, '')) && parts.some((p) => AHEAD.test(p.text) && k.some((x) => has(p, x)))) return 'it has to be ordered some time before, and the answer leaves that out'; }
    if (!b.no && !soft && b.own.has('same day')) { const at = parts.filter((p) => p.own.has('same day') && !p.no); if (at.length && at.every((p) => p.hard || CONDS.test(p.line))) return 'the facts have a condition about the same day, and it leaves it out'; }
    if (!b.no && own.length) for (const x of TERMS) { if (said.has(x) && !q.has(x)) continue; const d = own.filter((y) => y === 'give back' || y === 'exchange'); if (!d.length) continue; const at = parts.filter((p) => !p.no && d.some((y) => p.own.has(y)) && [...b.own].every((y) => !isThing(y) || service(y) || has(p, y) || !known(y) || ![...p.own].some((z) => isThing(z) && !service(z) && z !== 'a receipt'))); if (at.length && at.every((p) => parts.some((o) => o.n === p.n && o.line === p.line && o.own.has(x))) && !names(answer).has(x)) return 'it leaves out a condition of the facts'; }
    // "You can cancel for free", said to somebody who names a day, and it is free until three days before. And "we keep no files", where they are kept for three days.
    // "Yes, we can meet online on Saturday", where that is possible on weekdays only.
    const when = b.no || unless ? [] : [...(daysIn(b.line).size ? daysIn(b.line) : yes ? daysIn(asked) : [])];
    if (when.length) for (const p of parts) { if (p.no || p.sold || !p.days.size || p.days.size > 6 || !ONLY.test(p.line)) continue; const line = parts.filter((o) => o.line === p.line && o.fact === p.fact).flatMap((o) => [...o.days]), mine1 = when; if (mine1.length && !mine1.some((d) => line.includes(d)) && [...p.main].some((x) => x !== 'open' && kindOf(x) !== 'day' && said.has(x)) && !parts.some((o) => o.line !== p.line && mine1.some((d) => o.days.has(d)) && !o.no && [...p.main].some((x) => kindOf(x) !== 'day' && has(o, x)))) return 'the facts have it on other days only'; }
    // "Registration is in September", where no fact names that month.
    if (!b.no && monthsOf(b.text).size) { const mine1 = [...monthsOf(b.text)], have = new Set(all.flatMap((f) => [...monthsOf(f)])), ask = monthsOf(asked); if (have.size && !mine1.some((m) => have.has(m) || ask.has(m))) return 'it names a month that stands in no fact'; }
    // "Lunch on Friday", where each sentence about lunch names its days and that one is not among them.
    if (!b.no && !soft && !unless) for (const x of own.filter((y) => isThing(y) && !GENERAL.has(y))) { const at = parts.filter((p) => p.own.has(x) && !p.no), on = new Set(at.flatMap((p) => [...p.days])), mine1 = [...(b.days.size ? b.days : yes ? daysIn(asked) : [])]; if (at.length && at.every((p) => p.days.size > 1) && mine1.length && !mine1.some((d) => on.has(d))) return 'the facts give other days for it'; }
    // "We deliver to Addis Ababa", where a sentence refuses all that lies outside another town.
    if (!b.no && own.includes('deliver')) { const to = own.filter((x) => x[0] === '@' && placesIn(b.text).has(x.slice(1))); if (to.length) for (const p of parts) if (p.no && p.own.has('deliver') && OUTSIDE.test(p.text)) { const home = [...p.own].filter((x) => x[0] === '@' && placesIn(p.text).has(x.slice(1))); if (home.length && !to.some((x) => home.includes(x)) && !parts.some((o) => !o.no && to.some((x) => o.own.has(x) || o.own.has('other towns')))) return 'the facts say no about deliver and that place'; } }
    // "We write contracts in French", where the facts name the languages and that one is not among them.
    if (!b.no && !unless) { const tongues = tonguesIn(b.text); if (tongues.length) { const at = parts.filter((p) => TALKS.test(p.line) && tonguesIn(p.line).length); if (at.length && !at.some((p) => p.no) && tongues.every((x) => !all.some((f) => tonguesIn(f).includes(x))) && TALKS.test(b.line)) return 'the facts name other languages'; } }
    // "Yes, he can come", where he is twelve and the one limit of the shop begins at fourteen.
    if (yes && !b.no && !soft && b.n === 1 && !/\d/.test(answer) && ![...b.own].some(isThing)) { const age = askedFor.find((x) => x[0] === 'g'), of = parts.filter((p) => p.q.some((x) => x[0] === 'g')), about = [...q].filter((x) => isThing(x) && !GENERAL.has(x) && known(x)); if (age && of.length && of.every((p) => refusesAge(p, Number(age.slice(1))) && about.every((x) => has(p, x)))) return 'the visitor names an age, and the facts have a limit that decides it. The answer leaves the limit out'; }
    // "Yes, you can join", where they are twenty and a group has at most fifteen.
    if (yes && !b.no && !soft && b.n === 1 && !/\d/.test(answer)) { const n = askedFor.find((x) => x[0] === 'c'), of = parts.filter((p) => p.q.some((x) => x[0] === 'c') && ATMOST.test(p.text) && [...p.main].some((x) => x === 'in a group' || q.has(x))); if (n && of.length && of.every((p) => p.q.filter((x) => x[0] === 'c').every((x) => Number(n.slice(1)) > Number(x.slice(1))))) return 'the visitor names a number, and the facts have a limit that decides it. The answer leaves the limit out'; }
    // "On Monday and Thursday", where no fact ever speaks of a Monday and nobody asked about one.
    if (!b.no && b.days.size && !soft) { const of = daysIn(b.line),  all1 = new Set(parts.flatMap((p) => [...p.days])), ask = daysIn(asked); if (all1.size && all1.size < 7 && [...b.days].some((d) => !all1.has(d) && !ask.has(d)) && [...of].some((d) => all1.has(d))) return 'it names a day that stands in no fact'; }
    if (!soft || b.no) {
      const k = core(b).filter((x) => x !== 'free' && known(x)), at = k.length ? parts.filter((p) => k.every((x) => has(p, x)) && k.some((x) => p.own.has(x))) : [];
      if (at.length && !b.no && (yes || EASY.test(b.text) || b.free || at.some((p) => [...p.row].some((x) => q.has(x) && !['open', 'room'].includes(x)))) && !b.q.length) { const kinds = askedFor.filter((x) => !['m', 'y', 't', 'p'].includes(sort(x))); if (kinds.some((x) => x[0] === 'g') && at.some((p) => refusesAge(p, Number(kinds.find((y) => y[0] === 'g').slice(1))))) return 'the visitor names an age, and the facts have a limit that decides it. The answer leaves the limit out';
        if (kinds.filter((x) => x[0] !== 'g').some((x) => at.every((p) => { const l = parts.filter((o) => o.fact === p.fact && o.n === p.n); return l.some((o) => LIMIT.test(o.text) && o.q.some((y) => sort(y) === sort(x) && (x[0] !== 'g' || !/student|group|ሰው/iu.test(o.text)))) && !l.some((o) => o.q.includes(x)); }))) return 'the visitor names a number, and the facts have a limit that decides it. The answer leaves the limit out'; }
      if (at.length && b.no && !/\d/.test(b.line) && k.length > 1 && at.every((p) => p.no && !p.hard && LIMIT.test(p.text) && /\d/.test(p.text))) return 'it says no, and the facts say so only after a limit';
    }
    // "Delivery costs 60 birr", said to somebody who takes six bottles, and it is free from five on.
    if (!b.no && !soft && asksAbout.length === 1) for (const m1 of b.q.filter(money)) { const at = parts.filter((p) => p.q.includes(m1)); if (!at.length) continue; if (at.every((p) => parts.some((o) => o.fact === p.fact && o !== p && o.free && [...o.text.matchAll(/(?<!\p{L})(?:from|over|above|more than|for|ol)\s(\d{1,3}) \p{L}+|(?:ከ)\s?(\d{1,3}) ?\p{L}+/giu)].some((x) => asksAbout[0] >= Number(x[1] || x[2])))) && !/\d/.test(answer.replace(PRICED1, ''))) return 'for so many the facts say something else'; }
    // "At any time", where the facts give hours.
    // "You can cancel at any time", where the facts give a last day for it.
    if (!b.no && ANYTIME.test(b.text) && !all.some((f) => ANYTIME.test(f))) for (const x of own.filter((y) => (kindOf(y) === 'deed' || DOABLE.has(y)) && !GENERAL.has(y) && known(y))) { const at = parts.filter((p) => p.own.has(x)); if (at.length && at.every((p) => LIMIT.test(p.text) && p.q.some((y) => /^(?:h|d|w|n|t|k)\d/.test(y)))) return 'the facts give a limit in time for that'; }
    if (!b.no && ANYTIME.test(b.text) && !b.q.some((x) => x[0] === 'k') && !all.some((f) => ANYTIME.test(f)) && parts.some((p) => p.q.filter((x) => x[0] === 'k').length === 2 && (askedFor.some((x) => x[0] === 'k') || p.top.has('open') || p.own.has('open') || [...p.main].some((x) => said.has(x))))) return 'the facts give hours for that';
    // 150,000 in cash, where more than 100,000 is only paid by bank.
    if (!b.no && own.some((x) => PAYING.includes(x)) && big.length) { const at = parts.filter((p) => PAYING.some((x) => p.own.has(x)) && (ONLY.test(p.text) || p.no) && ABOVE.test(p.line)); for (const p of at) { const n = numsIn(p.line).map(Number).filter((x) => x >= 1000); if (n.length && big.some((x) => x > n[0]) && !numsIn(answer).some((x) => Number(x) === n[0]) && own.some((x) => PAYING.includes(x) && (p.no ? p.own.has(x) : !p.own.has(x)))) return 'for so much money the facts allow only another way to pay'; } }
    // "Ordered after 1 PM it comes the same day", where that holds before it.
    for (const q1 of b.q.filter(money)) { const t1 = [...b.line.matchAll(WHEN1)].map((x) => [after(x), hourOf(x[1] || x[2] || x[3])]); for (const [side, h] of t1) { const at = parts.filter((p) => p.q.includes(q1)), l = at.map((p) => [...p.line.matchAll(WHEN1)].filter((x) => hourOf(x[1] || x[2] || x[3]) === h).map(after)); if (l.length && l.every((x) => x.length && !x.includes(side))) return 'it says after for before, or the other way round'; } }
    // A gift box "with wine", where the one of that price is with chocolate, and a sofa "with six chairs" that are not there.
    if (b.q.some(money) && !b.no && !unknownIn(b.text).length) for (const m1 of b.q.filter(money)) { const at = parts.filter((p) => p.q.includes(m1)), k = roots([...b.own].filter((x) => isThing(x) && !service(x) && !GENERAL.has(x))); if (k.length < 2 || !at.length || b.q.filter(money).length > 1) continue;
      const lack = k.filter((x) => known(x) && at.every((p) => !has(p, x) && !p.row.has(x))); if (lack.length && lack.length < k.length && !parts.some((p) => k.every((x) => p.row.has(x))) && at.every((p) => k.some((x) => has(p, x)) && (WITH.test(b.text) || !unknownIn(p.text).length) && ([...p.own].some((x) => isThing(x) && !said.has(x) && !service(x)) || WITH.test(b.text)))) return 'the facts do not name that together'; }
    // "Tuesday to Saturday" for "Tuesday to Sunday".
    if (b.q.some((x) => x[0] === 'k') || b.days.size > 2) { const r1 = spans(b.line), have = all.flatMap(spansOf); if (r1.length === 1 && have.length && !have.some((x) => x[0] === r1[0][0] && x[1] === r1[0][1]) && have.some((x) => x[0] === r1[0][0]) && !b.no) { const r = have.filter((x) => x[0] === r1[0][0]); if (r.every((x) => (x[1] + 7 - x[0]) % 7 > (r1[0][1] + 7 - r1[0][0]) % 7) && !parts.some((p) => p.days.size && p.days.size < 3 && !p.own.has('close') && !p.no) && !daysIn(answer).has(r[0][1])) return 'the facts name more days'; } }
  }
  return '';
}
const LIMIT = re(`${W}(?:until|up to|before|within|from|after|at least|at most|older|younger|hanga|dura|booda|keessatti|irraa|hasta|antes|después|desde|jusqu'à|avant|après|dès|até|depois|bis|vor|nach|ab|innerhalb)${E}|በፊት|በኋላ|ውስጥ|እስከ|ጀምሮ|ከ\\s?\\d|قبل|بعد|خلال|حتى|من`);
const ABOVE = re(`${W}(?:over|above|more than|from|ol|caal\\p{L}*|más de|plus de|mais de|acima|über|mehr als)${E}|በላይ|أكثر من|فوق`);
// A time of day with "after" or "before" beside it.
const WHEN1 = /(?<!\p{L})(?:after|después de(?: las?)?|après|depois d[ae]s?|nach|بعد) ?(\d{1,2}(?::\d\d)? ?[AP]M)|(?<!\p{L})(?:before|by|antes de(?: las?)?|avant|antes d[ae]s?|vor|قبل) ?(\d{1,2}(?::\d\d)? ?[AP]M)|(?<=ከ ?)(\d{1,2}(?::\d\d)? ?[AP]M) (በኋላ|በፊት)/gu, after = (x) => (x[1] || x[4] === 'በኋላ' ? 'a' : 'b'), hourOf = (s) => String(s || '').replace(/:00| /g, '');
const spans = (s0) => { const s = s0.replace(/(?<!\p{L})በየ(?=\p{L}{2})/gu, '  '), at = DAYS.map((d, i) => ({ i, m: d.exec(s) })).filter((x) => x.m).map((x) => [x.i, x.m.index, x.m.index + x.m[0].length]).sort((a, b) => a[1] - b[1]), out = []; at.forEach((x, k) => { const y = at[k + 1]; if (y && /^\p{L}{0,4}\s*(?:-|–|(?:to|until|till|through|hanga|a|à|au|bis|até|إلى|حتى|እስከ)(?!\p{L})\s*(?:el |le |o )?)$|^\p{L}{0,2}\s*እስከ\s*$/iu.test(s.slice(x[2], y[1]))) out.push([x[0], y[0]]); }); return out; }, spansOf = once(spans);
const about1 = (b, p) => { const k = [...b.main].filter((x) => isThing(x)); return !k.length || k.some((x) => has(p, x)); };
export const inside = { unknownIn, ties, numsIn, isNo, service, isThing, money };
export function frames(answer, all, asked = '') { const parts = partsOfAll(all), mine = partsIn(answer); return elsewhere(answer, parts, asked, mine) || opposite(answer, parts, asked, mine) || paired(answer, parts, asked, mine, all); }
