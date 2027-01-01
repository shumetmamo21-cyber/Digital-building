// "Two kilos cost 800 birr", where the fact says 800 birr for one kilo. Both numbers may stand in the facts, and still the answer is wrong. This is plain
// code that reads how much or how many a price is for, in the facts and in the answer: kilos, litres, metres, nights, hours, months, people and pieces.
// It says no only when the facts say it for another amount. When they don't say for how much a price is, it says nothing, and the AI's two looks decide.
import { amounts } from './meaning.js';
import { even } from './clock.js';
import { oneMark } from './digits.js';
import { CURRENCY } from './money.js';
import { same, words } from './whose.js';

const L = '(?<![\\p{L}\\p{M}\\d.,:])', E = '(?![\\p{L}\\p{M}\\d])', re = (s, f = 'giu') => new RegExp(s, f);
const list = (s, from) => s.split(' ').map((w, i) => [w, from + i]);
export const NUM = new Map([
  ...list('one two three four five six seven eight nine ten eleven twelve', 1), ['fifteen', 15], ['twenty', 20], ['a couple of', 2],
  ...list('አንድ ሁለት ሦስት አራት አምስት ስድስት ሰባት ስምንት ዘጠኝ አስር', 1), ['ሶስት', 3], ['አሥር', 10], ['ሃያ', 20],
  ...list('un dos tres cuatro cinco seis siete ocho nueve diez', 1), ['uno', 1], ['una', 1], ...list('deux trois quatre cinq six sept huit neuf dix', 2), ['une', 1],
  ...list('dois três quatro cinco seis sete oito nove dez', 2), ['duas', 2], ['um', 1], ['uma', 1], ...list('zwei drei vier fünf sechs sieben acht neun zehn', 2), ['ein', 1], ['eine', 1], ['einen', 1], ['einem', 1], ['einer', 1],
  ...list('ثلاث أربع خمس ست سبع ثماني تسع عشر', 3), ...list('ثلاثة أربعة خمسة ستة سبعة ثمانية تسعة عشرة', 3), ['اثنان', 2], ['اثنين', 2], ['واحد', 1], ['واحدة', 1],
  ...['half a', 'half an', 'half', 'ግማሽ', 'medio', 'media', 'demi', 'demie', 'une demi', 'un demi', 'meio', 'meia', 'halbes', 'halbe', 'halber', 'halben', 'نصف', 'نص'].map((w) => [w, 0.5]), ['anderthalb', 1.5], ['eineinhalb', 1.5],
]);
export const OM = new Map([...list('tokko lama sadii afur shan jaha torba saddeet sagal kudhan', 1), ["ja'a", 6], ['digdama', 20], ['walakkaa', 0.5]]);
const OM_END = "(?:oon|on|n|oof|f|af|an|iif|if|oo|a|aaf|aa|aan|ii|iin|in|tti|atti|otti|ootti|itti|iitti)?", OM_NUM = `(\\d{1,3}(?:[.,]\\d+)?|${[...OM.keys()].sort((a, b) => b.length - a.length).join('|')})${OM_END}`;
const many = (w) => { const s = w.toLowerCase().replace(/\s+/g, ' '); return /^\d/.test(s) ? Number(s.replace(',', '.')) : NUM.get(s) ?? OM.get(s) ?? 0; };
// [family, how many of the smallest one, the words, the words of Afaan Oromo, "two of them" in one word of Arabic]
const UNITS = [
  ['weight', 1000, 'kg|kgs|kilos?|kilogram(?:s|m|me|mes|os)?|ኪሎ|ኪሎግራም|quilos?|quilogramas?|كيلو|كيلوغرام|كيلوجرام|كيلوات', 'kiiloo(?:giraama)?', 'كيلوين'], ['weight', 1, 'g|gr|gm|grams?|ግራም|gramos?|grammes?|gramas?|gramm|غرام|جرام', 'giraam(?:a|ni|ii)'],
  ['volume', 1, 'ml|ሚ\\.?ሊ|ሚሊ ?ሊት[ርሩ]|millilit(?:er|re)s?|mililitros?|مل', 'miilii ?liitir(?:a|ri|ii)|ml'], ['volume', 1000, 'l|lit(?:er|re)s?|ሊት[ርሩ]|litros?|لتر|لترات', 'liitir(?:a|ri|ii)', 'لترين'],
  ['length', 100, 'met(?:er|re)s?|metern|ሜት[ርሩ]|metros?|mètres?|متر|أمتار|امتار', 'meetir(?:a|ri|ii)', 'مترين'], ['length', 1, 'cm|ሴ\\.?ሜ|centimet(?:er|re)s?', 'seentimeetira'],
  ['time', 30, 'nights?|days?|አዳር|ሌሊት|ሌሊቶች|ለሊት|ቀን|ቀናት|ቀኖች|noches?|días?|nuits?|jours?|noites?|dias?|nächten?|nacht|tage?n?|ليل[ةه]|ليال|ليالي|أيام|ايام|يوم|يوما', 'halkan|guyyaa', 'ليلتين|ليلتان|يومين|يومان'], ['time', 1.25, 'hours?|hrs?|ሰዓታት|ሰአታት|horas?|heures?|stunden?|ساعات|ساع[ةه]', "sa'aatii|sa'a", 'ساعتين|ساعتان'], ['time', 0.0208, 'minutes?|mins?|ደቂቃ|ደቂቃዎች|minutos?|minuten?|دقيق[ةه]|دقائق', 'daqiiqaa'],
  ['time', 210, 'weeks?|ሳምንት|ሳምንታት|semanas?|semaines?|wochen?|أسابيع|أسبوع', 'torban', 'أسبوعين|أسبوعان'], ['time', 900, 'months?|ወር|ወራት|mes(?:es)?|mois|mês|monate?n?|أشهر|شهر|شهور', "ji'a", 'شهرين|شهران'], ['time', 10950, 'years?|ዓመት|ዓመታት|አመት|años?|anos?|ans?|années?|jahre?n?|سنوات|سن[ةه]', 'waggaa', 'سنتين|سنتان'],
  ['people', 1, 'persons?|people|guests?|passengers?|adults?|travell?ers?|ሰው|ሰዎች|እንግዶች|personas?|personnes?|pessoas?|personen|leuten?|gäste|أشخاص|اشخاص|شخصا?|أفراد|ضيوف', 'nam(?:a|ni|oota|ootni|oonni)', 'شخصين|شخصان'],
];
const NUMS = `(\\d{1,4}(?:[.,]\\d{1,2})?|${[...NUM.keys()].sort((a, b) => b.length - a.length).join('|')})`;
// An hour in Amharic may be a time of day, "2 ሰዓት", so it counts only for "ለ2 ሰዓት" and "የ2 ሰዓት".
const RULES = [...UNITS.map(([fam, k, w, , two]) => ({ fam, k, a: re(`${L}(የ|ለ|በ|ከ|እስከ\\s?|ل|ب)?${NUMS}(?:\\s*-\\s*|\\s+(?:de\\s|d'|of an?\\s)?|(?<=\\d))(?:ال)?(?:${w})(?:ው|ዉ|ን|ም|ስ|ና|ዎችን)?${E}`), two: two && re(`${L}(?:ل|ب|ال|لل)?(?:${two})${E}`), bare: re(`(?<![\\p{L}\\p{M}])(?:የ|ለ|በ|ከ|لل|بال|ال|ل|ب)?(?:${w})(?:ው|ዉ|ን)?${E}`) })), { fam: 'time', k: 1.25, a: re(`${L}(የ|ለ)${NUMS}\\s+ሰ[ዓአ]ት${E}`), bare: re(`(?<![\\p{L}\\p{M}])(?:በ|ለ|የ)ሰ[ዓአ]ት${E}`) }],
  OM_RULES = UNITS.map(([fam, k, , w]) => ({ fam, k, a: re(`(?<![\\p{L}\\p{M}'])(?:${w})(?:n|ni|f|fi)?\\s+${OM_NUM}${E}`), b: re(`(?<![\\p{L}\\p{M}'])walakkaa\\p{L}{0,3}\\s+(?:${w})\\p{L}{0,4}${E}`), bare: re(`(?<![\\p{L}\\p{M}'])(?:${w})(?:n|ni|tti|itti|nitti|f|fi|dhaaf|dhaan|dhaa|dhuma)?${E}`) }));
const MAYBE_HOUR = re(`${NUMS}\\s+ሰ[ዓአ]ት`);
const HEAD = /(?<!\p{L})(?:(?:per|each|every) (?:person|guest|head|passenger)|namatti|tokkoon tokkoon namaa?|nama tokkotti|por persona|cada persona|par personne|chaque personne|por pessoa|cada pessoa|pro person|jede person)(?!\p{L})|(?:ለእያንዳንዱ|እያንዳንዱ) ሰው|በነፍስ ወከፍ|በሰው|للشخص|لكل شخص/giu;
const LY = [[30, /(?<!\p{L})(?:daily|nightly|täglich\p{L}*|diari[oa]s?|quotidien\p{L}*)(?!\p{L})|በየቀኑ|ዕለታዊ|يومي/iu], [210, /(?<!\p{L})(?:weekly|wöchentlich\p{L}*|semanal\p{L}*|semana(?:is|l)|hebdomadaire\p{L}*)(?!\p{L})|ሳምንታዊ|أسبوعي/iu], [900, /(?<!\p{L})(?:monthly|monatlich\p{L}*|mensual\p{L}*|mensue\p{L}*|mensal|mensais|ji'aa)(?!\p{L})|ወርሃዊ|በየወሩ|شهري/iu], [10950, /(?<!\p{L})(?:yearly|annual\p{L}*|jährlich\p{L}*|anual\p{L}*|annuel\p{L}*)(?!\p{L})|ዓመታዊ|سنوي/iu], [1.25, /(?<!\p{L})(?:hourly|stündlich)(?!\p{L})/iu]];
// "Up to 3 people", "from 5 kg", "2 kg minimum": not one amount, but an end of it.
const UPTO = /(?:(?<!\p{L})(?:up to|at most|max(?:imum)?(?: of)?|no more than|hasta|jusqu'à|até|bis zu|höchstens|maximal|hanga|حتى)|እስከ)\s*$/iu, UPTO_A = /^\s*(?:max(?:imum)?\b|at most|ድረስ|or (?:less|fewer))/iu;
const OVER = /(?:(?<!\p{L})(?:over|more than|above|from|at least|minimum(?: of)?|min\.?|(?:minimum|smallest) (?:order|amount)(?: is| of)?|less than|under|below|más de|a partir de|desde|mínimo(?: de)?|al menos|plus de|à partir de|au moins|dès|minimum de|mais de|pelo menos|über|mehr als|ab|mindestens|mindestbestell\p{L}*(?: ist| sind)?|yoo xiqqaate|xiqqaan|أكثر من|من|على الأقل)|ቢያንስ|ከ)\s*$/iu;
const OVER_A = /^\s*(?:\+|(?:or|and) (?:more|over|above)|minimum|at least|o más|ou plus|ou mais|oder mehr|mindest\p{L}*|mínimo|أو أكثر|فأكثر|(?:ወይም )?ከዚያ በላይ|በላይ|እና ከዚያ በላይ|ጀምሮ|fi isaa ol|isaa ol|\p{L}{0,3}\s*ol(?!\p{L})|irraa|xiqqaate|gadi|በታች)/iu;
// Time that says how long something takes, when, for how old or how long it is sure to work, and not what is paid for.
const WHEN_B = /(?:(?<!\p{L})(?:in|within|after|every|takes?|taking|lasts?|ready in|about|age[sd]?|en|dans|sous|après|em|dentro de|nach|innerhalb von|binnen|dura|tarda|prend|leva|dauert|خلال|في|بعد|يستغرق)|ዕድሜ\S*|እድሜ\S*|umrii\p{L}*)\s*$/iu;
const WHEN_A = /^[\s,]*(?:before|in advance|ago|later|after|early|old|warranty|guarantee|of warranty|of guarantee|notice|antes|después|garantía|avant|garantie|antes|garantia|vorher|garantie|später|قبل|ضمان|ውስጥ|በፊት|በኋላ|ዋስትና|የሆነ|ይፈጃል|ይወስዳል|ይቆያል|keessatti|dura|booda|fudhat\p{L}*|wabii\p{L}*|waarantii\p{L}*)(?!\p{L})/iu;

// Every amount in a text that something can be paid for: { fam, n (in the smallest unit of its family), at, end, kind }. `n` is the most of a range, and `lo` the least.
function amountsOf(s, money) {
  const out = [], taken = (a, b) => out.some((x) => x.at < b && x.end > a) || money.some((m) => m.at < b && m.end > a);
  const put = (r, m, n, prefix = '') => {
    const at = m.index, end = at + m[0].length; if (!n || taken(at, end)) return;
    let b = s.slice(Math.max(0, at - 40), at), lo = n; const a = s.slice(end, end + 30);
    const range = /(\d{1,3}|\p{L}+)\s*(?:-|–|to|or|and|እስከ|ወይም|hanga|yookiin|a|à|o|ou|e|bis|oder|إلى|أو)\s*(?:(?:nama|halkan|kiiloo|guyyaa|ji'a)\s+)?$/iu.exec(b), first = range && many(range[1].replace(/^[ከለበየ](?=.)/u, ''));
    if (first && first < n) { lo = first; b = b.slice(0, range.index); }
    const upto = UPTO.test(b) || UPTO_A.test(a) || /^እስከ/.test(prefix), over = !upto && !range && (OVER.test(b) || OVER_A.test(a) || /^ከ/.test(prefix));
    // "In 3 days", "በ3 ቀን", "3 days before".
    const when = r.fam === 'time' && (WHEN_B.test(b) || WHEN_A.test(a) || (/^[በከ]/.test(prefix) && n !== 1));
    // "One and a half kilos": the half is a part of it.
    const more = /(?:and an?|and|ከ|fi|y|et|e|und|و)\s*$/iu.test(b) && n === 0.5 ? NaN : n;
    out.push({ fam: r.fam, n: more * r.k, lo: (upto ? 0 : lo) * r.k, at, end, over, when, text: m[0].trim() });
  };
  for (const r of OM_RULES) { for (const m of s.matchAll(r.a)) put(r, m, many(m[1])); for (const m of s.matchAll(r.b)) put(r, m, 0.5); }
  for (const r of RULES) { for (const m of s.matchAll(r.a)) put(r, m, many(m[2]), m[1] || ''); if (r.two) for (const m of s.matchAll(r.two)) put(r, m, 2); }
  // "Per person" and "namatti" say more than the bare word "people".
  for (const m of s.matchAll(HEAD)) if (!taken(m.index, m.index + m[0].length)) out.push({ fam: 'people', n: 1, lo: 1, at: m.index, end: m.index + m[0].length, head: true, text: m[0].trim() });
  // "Per kilo", "a kilo", "የኪሎ ዋጋ", "kiilootti": the unit without a number is one of it.
  for (const r of [...RULES, ...OM_RULES]) for (const m of s.matchAll(r.bare)) if (!taken(m.index, m.index + m[0].length) && !(r.k === 1 && r.fam !== 'people') && !/^(?:an|ans|m|l|h|x)$/i.test(m[0])) out.push({ fam: r.fam, n: r.k, lo: r.k, at: m.index, end: m.index + m[0].length, bare: true, when: r.fam === 'time' && WHEN_A.test(s.slice(m.index + m[0].length, m.index + m[0].length + 30)), text: m[0].trim() });
  // "1 ሰዓት" may be one hour or seven in the morning, so nothing is concluded from it.
  for (const m of s.matchAll(MAYBE_HOUR)) if (!taken(m.index, m.index + m[0].length)) out.push({ fam: 'time', n: NaN, lo: NaN, at: m.index, end: m.index + m[0].length, text: m[0] });
  for (const [k, p] of LY) { const m = p.exec(s); if (m) out.push({ fam: 'time', n: k, lo: k, at: m.index, end: m.index + m[0].length, bare: true, text: m[0].trim() }); }
  return out;
}
const SENTENCE = /[.!?።؟;]\s+|\n+/gu, OF = { kilo: ['weight', 1000], gram: ['weight', 1], litre: ['volume', 1000], metre: ['length', 100], night: ['time', 30], day: ['time', 30], hour: ['time', 1.25], week: ['time', 210], month: ['time', 900], person: ['people', 1] };
const PARTS = new RegExp(`(?<![\\p{L}\\p{M}])[ለየበከ]?(?:\\d|(?:${[...NUM.keys(), ...OM.keys()].join('|')})${OM_END}${E})`, 'iu');
// Each price of a text with the amounts that stand with it: in front of it, or behind it when the first price of the sentence has its amount there.
const CLAUSE = /[,;:.!?()\n፣።፤،؛](?:\s|$)|\n|\s(?:and|but|or|እና|ግን|ወይም|fi|garuu|yookiin|y|pero|et|mais|e|mas|und|aber|و|لكن)\s/giu;
const cuts = (t) => { CLAUSE.lastIndex = 0; const r = CLAUSE.test(t); CLAUSE.lastIndex = 0; return r; };
const kept = new Map();
function read(text) {
  const old = kept.get(text); if (old) return old;
  const s = even(oneMark(text)), all = amounts(s), money = all.filter((x) => x.kind === 'm'), found = money.length ? amountsOf(s, money) : [], ends = [...s.matchAll(SENTENCE)].map((m) => m.index + m[0].length);
  const from = (p) => Math.max(0, ...ends.filter((e) => e <= p)), to = (p) => Math.min(s.length, ...ends.filter((e) => e > p));
  const ofPrice = money.map((x, i) => {
    const a = from(x.at), b = to(x.end - 1), row = money.filter((y) => y.at >= a && y.at < b), prev = money[i - 1]?.end > a ? money[i - 1].end : a, next = money[i + 1]?.at < b ? money[i + 1].at : b;
    const inside = (p, q) => found.filter((f) => f.at >= p && f.end <= q), first = row[0], firstEnd = row[1] ? row[1].at : b, front = inside(a, first.at).length > 0;
    // The words behind a price up to the next one. "280 birr, and a plate for 4 people is 950": the 4 people belong to the price after them. And
    // "2,300 birr for 3 kg, and there is one for 420 birr": the 3 kg belong to the price before them.
    const behind = (end, stop, last) => inside(end, stop).filter((f) => last || !cuts(s.slice(end, f.at)) || cuts(s.slice(f.end, stop))), last = x === row.at(-1);
    const before = inside(prev, x.at).filter((f) => x === first || cuts(s.slice(prev, f.at)) || !cuts(s.slice(f.end, x.at)));
    const mine = row.length < 2 ? inside(a, b) : front && inside(prev, x.at).length ? inside(prev, x.at) : !front && behind(x.end, next, last).length && behind(first.end, firstEnd, false).length ? behind(x.end, next, last) : [...before, ...behind(x.end, next, last)];
    const unit = OF[x.unit]; if (unit && !mine.some((m) => m.fam === unit[0])) mine.push({ fam: unit[0], n: unit[1], lo: unit[1], at: -1, end: -1, bare: true, text: x.unit });
    return { ...x, of: mine.filter((m) => !m.when), s, from: a, to: b, prev, next, row };
  });
  // "Single room 1,100 birr per night, double room 1,700 birr": the night is meant for both.
  for (const x of ofPrice) if (!x.of.length && !PARTS.test(s.slice(x.prev, x.at) + s.slice(x.end, x.next))) { const from = ofPrice.findLast((y) => y.at < x.at && y.from === x.from && y.of.length); if (from) x.of = from.of.filter((q) => q.bare || (q.fam === 'time' && q.n === 30)).map((q) => ({ ...q, bare: true })); }
  if (kept.size > 5000) kept.clear(); kept.set(text, ofPrice); return ofPrice;
}
const topicOf = (src) => { const i = src.indexOf('\n'); return i < 0 ? '' : even(oneMark(src.slice(0, i))); };
const close = (a, b, fam) => Math.abs(a - b) <= (fam === 'time' ? 0.08 : 0.001) * Math.max(a, b);

// "Two shirts are 1,100 birr", where one costs that. The thing has to stand in the fact, and the number nowhere in it.
const THINGS = re(`(?<![\\p{L}\\p{M}\\d.,:-])(?:[ለየበ])?${NUMS}\\s+(?:de\\s)?([\\p{L}\\p{M}'’]+)(?:\\s+([\\p{L}\\p{M}'’]+))?`), THINGS_OM = re(`([\\p{L}'’]{3,})\\s+(?:([\\p{L}'’]{3,})\\s+)?${OM_NUM}${E}`), TWO_AR = /(?<!\p{L})(\p{L}{3,})(?:ين|ان)(?!\p{L})/gu;
const EACH = /(?<![\p{L}\p{M}])(?:each|per|apiece|a piece|every|one|single|cada|uno|una|un|unidad|chacune?|chaque|pièce|une|jede\p{L}*|je|pro|stück|ein\p{L}*|cada|um|uma|unidade|tokko\p{L}*|hundi|hundaa?|or|both|whole|instead)(?![\p{L}\p{M}])|እያንዳንድ|እያንዳንዱ|እያንዳንዳቸው|አንድ|አንዱ|አንዷ|ወይም|واحد|لكل|للواحد|القطعة/iu;
const POINT = /(?:(?<!\p{L})(?:the|these|those|our|all|of|size|room|shop|number|floor|los|las|les|des|die|os|as|age|level|class|grade)|ባለ|ቁጥር|darbii|lakkoofsa|kutaa)\s*$/iu;
const clause = (x) => { const cut = [...x.s.matchAll(CLAUSE)].map((m) => [m.index, m.index + m[0].length]), a = Math.max(x.prev, ...cut.filter(([, e]) => e <= x.at).map(([, e]) => e)), b = Math.min(x.next, ...cut.filter(([p]) => p >= x.end).map(([p]) => p)); return { before: x.s.slice(a, x.at), after: x.s.slice(x.end, b), all: x.s.slice(a, b) }; };
// A kilo or a person is no piece. The other part of this file reads those.
const UNIT_WORD = re(`^(?:${UNITS.map(([, , w, o]) => `${w}|(?:${o})\\p{L}{0,4}`).join('|')})$`, 'iu');
const counted = (t, om) => { const out = []; for (const m of t.matchAll(THINGS)) { const n = many(m[1]); if (n >= 1 && n <= 10 && !POINT.test(t.slice(0, m.index))) out.push({ n, nouns: [m[2], m[3]], at: m.index, end: m.index + m[0].length }); } if (om) for (const m of t.matchAll(THINGS_OM)) { const n = many(m[3]); if (n >= 1 && n <= 10 && !POINT.test(t.slice(0, m.index + m[1].length))) out.push({ n, nouns: [m[2] || m[1], m[1]], at: m.index, end: m.index + m[0].length }); } for (const m of t.matchAll(TWO_AR)) out.push({ n: 2, nouns: [m[1]], at: m.index, end: m.index + m[0].length, dual: true }); return out; };
const hasNumber = (src, n) => { const t = even(oneMark(src)).toLowerCase(); return new RegExp(`(?<![\\d.,])${n}(?![\\d]|[.,]\\d)`).test(t) || [...NUM, ...OM].some(([w, v]) => v === n && new RegExp(`(?<![\\p{L}\\p{M}])[ለየበከ]?${w}${OM.has(w) ? OM_END : ''}${E}`, 'iu').test(t)); };
const CUR = CURRENCY, SET_B = re(`(?:^|[\\s,(])${NUMS}\\s+(?:for|por|pour|für|بـ?)\\s*(?:${CUR})?\\s*$|(?<!\\p{L})(?:buy|take|get|compra|achetez|compre|kaufen sie)\\s+${NUMS}\\s*(?:\\p{L}+\\s+)?(?:and|for|y|et|e|und)\\s+(?:pay|paga|payez|pague|zahlen sie)?\\s*(?:only\\s)?(?:${CUR})?\\s*$`, 'iu');
const setOf = (x) => { const m = SET_B.exec(x.s.slice(Math.max(x.prev, x.at - 60), x.at)); return m ? many(m[1] || m[2]) : 0; };
function wrongThings(x, facts) {
  const c = clause(x), om = /(?<!\p{L})(?:qarshi\p{L}*|dha|kaffal\p{L}*)(?!\p{L})/iu.test(x.s), near = [...counted(c.before, om).filter((q) => c.before.slice(q.end).trim().split(/\s+/).length <= 5), ...counted(c.after, om).filter((q) => c.after.slice(0, q.at).replace(re(CUR), '').trim().split(/\s+/).length <= 2)], sets = facts.map(setOf);
  // "2 for 2,000 birr" is no price for one, and none for three.
  if (sets.length && sets.every((k) => k > 1)) {
    const each = /^[^,.;]{0,3}\s*(?:each|apiece|a piece|per piece)(?!\p{L})/iu.test(x.s.slice(x.end).replace(re(`^\\s*(?:${CUR})`, 'iu'), ''));
    if (!each && sets.some((k) => hasNumber(x.s.slice(x.prev, x.next), k))) return '';
    if (near.length || EACH.test(c.all) || setOf(x)) return `${x.v} is the price of ${sets[0]} together`;
    return '';
  }
  if (EACH.test(c.all)) return '';
  const q = near.find((n) => n.n > 1 && n.nouns.some((w, i) => { if (!w || UNIT_WORD.test(w) || (i && UNIT_WORD.test(n.nouns[0]))) return false; const said = words(w).filter((k) => k.k[0] !== '#'); return said.length > 0 && facts.every((f) => { const own = words(f.src); return said.some((k) => own.some((y) => same(k, y) || (y.k[0] !== '=' && y.k[0] !== '#' && w.length > 4 && y.k.slice(0, 5) === w.toLowerCase().slice(0, 5)))); }); }));
  return q && !facts.some((f) => hasNumber(f.src, q.n)) ? `the facts give ${x.v} for one, and the answer gives it for ${q.n}` : '';
}
// Returns '' or what is wrong. `sources` are facts, each with its subject in the first line.
export function wrongCount(text, sources) {
  const said = read(text); if (!said.length) return '';
  const facts = sources.flatMap((src) => read(src).map((f) => ({ ...f, src })));
  for (const x of said) {
    if (x.over || x.old) continue;
    const mine = facts.filter((f) => f.v === x.v && !f.over); if (!mine.length || facts.some((f) => f.v === x.v && f.over)) continue;
    for (const fam of new Set(x.of.map((q) => q.fam))) {
      const asked = x.of.filter((q) => q.fam === fam); if (asked.some((q) => q.over || Number.isNaN(q.n))) continue;
      const bases = mine.map((f) => { const own = f.of.filter((q) => q.fam === fam); if (own.length) return own; const top = topicOf(f.src); return top ? amountsOf(top, []).filter((q) => q.fam === fam && !q.when && !(q.bare && fam === 'time')) : []; });
      if (!bases.every((b) => b.length && !b.some((q) => q.over || Number.isNaN(q.n)))) continue;
      const fits = (q) => bases.some((b) => b.some((f) => close(q.n, f.n, fam) || (!q.head && q.n >= f.lo && q.n < f.n) || (fam === 'people' && f.n > 1 && q.n > 1 && q.n < f.n) || (fam === 'people' && f.n > 1 && q.n === 1 && !q.head)));
      // In people, a unit without a number says little: "People pay 700 birr".
      if (asked.some((q) => fits(q) || (fam === 'people' && q.bare))) continue;
      return `the facts give ${x.v} for ${bases[0][0].bare ? `one ${bases[0][0].text}` : bases[0][0].text}, and the answer gives it for ${asked[0].text}`;
    }
    const thing = wrongThings(x, mine); if (thing) return thing;
  }
  return '';
}
// "One month is 1,600 birr" says what "1,600 birr per month" says. The number word is taken out there, and only there, before the numbers are compared.
export function withoutOne(text, sources) {
  const facts = sources.flatMap(read), s = even(oneMark(text)), money = amounts(s).filter((x) => x.kind === 'm'); if (s !== text || !money.length) return text;
  let out = text;
  for (const x of read(text)) for (const q of x.of) if (q.fam === 'time' && !q.bare && facts.some((f) => f.v === x.v && f.of.some((y) => y.bare && y.n === q.n)) && /^(?:[የለ])?(?:1|one|un|una|une|um|uma|ein|eine|einen|አንድ)\s/iu.test(q.text)) out = out.replace(q.text, q.text.replace(/^([የለ])?(?:1|one|un|una|une|um|uma|ein|eine|einen|አንድ)\s+/iu, '$1'));
  return out;
}
