// A number can stand in the facts and still be said wrongly: the old price, one end of a range, a price without "from", or without
// "per kilo". This is plain code that looks at the words around each amount, in the languages the chat speaks.
import { even } from './clock.js';

const CUR = "(?:\\$|€|£|¥|₹|₦|birrs?|br\\.?|etb|usd|eur|gbp|dollars?|dólar(?:es)?|euros?|pounds?|qarshii|ብር|ዶላር|ዩሮ|بر|دولار|يورو|shillings?|kes|ksh|naira|rupees?|reais)";
const NUM = '\\d{1,3}(?:[ ,.\\u00a0]\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d+(?:[.,]\\d+)?';
const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])';
const re = (s) => new RegExp(s, 'iu');
const value = (s) => { const t = s.replace(/[ \u00a0]/g, ''); return Number(/^\d{1,3}(?:[,.]\d{3})+(?:[.,]\d{1,2})?$/.test(t) ? t.replace(/[,.](?=\d{3})/g, '').replace(',', '.') : t.replace(',', '.')); };

// What a price is for. "each" may be left out in an answer, the others may not.
const UNITS = Object.entries({
  kilo: 'kg|kilos?|kilograms?|kilogramm|ኪሎ|ኪሎግራም|ኪ\\.ግ|kiiloo|kiiloogiraama|quilos?|كيلو', gram: 'grams?|gr|ግራም|giraama|gramos?|grammes?|gramas?|gramm|غرام|جرام',
  pair: 'pairs?|ጥንድ|cimdii|par|paire|paar|زوج', metre: 'met(?:er|re)s?|ሜትር|meetira|metros?|mètres?|متر', litre: 'lit(?:er|re)s?|ሊትር|liitira|litros?|لتر',
  person: 'persons?|people|guest|ሰው|nama|persona|personne|pessoa|شخص', night: 'nights?|አዳር|ሌሊት|halkan|noche|nuit|noite|nacht|ليلة', hour: "hours?|hr|ሰዓት|sa'aatii|sa'a|hora|heure|stunde|ساعة",
  day: "days?|ቀን|guyyaa|día|dia|jour|tag|يوم", week: 'weeks?|ሳምንት|torban|semana|semaine|woche|أسبوع', month: "months?|ወር|ji'a|mes|mois|mês|monat|شهر", dozen: 'dozens?|ደርዘን|darzana|docena|douzaine|dúzia|dutzend|دزينة',
  pack: 'packs?|packets?|ፓኬት|እሽግ|paakeettii|paquete|paquet|pacote|packung|عبوة', box: 'box(?:es)?|ካርቶን|ሳጥን|kaartoonii|saanduqa|caja|boîte|caixa|schachtel|karton|علبة', square: 'square met(?:er|re)|m2|ካሬ|ካሬ ሜትር|m²',
}).map(([k, v]) => [k, v]);
const PER = "(?:/|per\\s|an?\\s|for (?:an?|one|1)\\s|the\\s|በአንድ\\s|ለአንድ\\s|ለ|በ|የአንድ\\s|por\\s|el\\s|la\\s|al\\s|a la\\s|par\\s|le\\s|pro\\s|je\\s|das\\s|die\\s|das\\s|o\\s|a\\s|ao\\s|لل|بال|في ال|لكل\\s|1\\s?|one\\s)";
const FLOW = new Set(['person', 'night', 'hour', 'day', 'week', 'month']); // these need "per" or "a" in front, because "in 2 days" is no unit
const unitAfter = UNITS.map(([k, v]) => [k, re(`^\\s*${PER}${FLOW.has(k) ? '' : '?'}\\s*(?:${v})(?:tti|itti|dhaan|tokkotti)?${E}`), re(`^\\s*(?:${v})\\s*(?:tokko|tokkotti|tti)${E}`)]);
const unitBefore = UNITS.map(([k, v]) => [k, re(`(?:^|[\\s(,:])(?:(?:1|one|an?|per|በአንድ|ለአንድ|አንድ|የአንድ|በ|ለ|ein|eine|un|una|une|um|uma)\\s?)${FLOW.has(k) ? '' : '?'}(?:${v})(?:\\s?tokko|un|u|ን|ው)?\\s*(?:costs?|is|for|at|:|=|-|–|በ|cuesta|coûte|custa|kostet|بـ?)?\\s*${CUR}?\\s*$`)]);
const FROM_B = re(`(?:${W}(?:from|start(?:s|ing)?(?: at| from)?|beginning at|begin at|at least|minimum(?: of)?|desde|a partir de|à partir de|dès|ab|ابتداء من|ابتداءً من|يبدأ من|تبدأ من|تبدأ الأسعار من|من)|መነሻው?|መነሻ ዋጋው?)\\s*:?\\s*${CUR}?\\s*$`);
const FROM_A = re(`^\\s*${CUR}?\\s*(?:ጀምሮ|ይጀምራል|ይጀምራሉ|የሚጀምር|irraa\\s+(?:eegala|eegalee|jalqaba|jalqabee|kaasee|ka'a)|and up|upwards?|onwards?|y más|et plus|\\+)`);
const UP_B = re(`(?:${W}(?:up to|at most|max(?:imum)?(?: of)?|no more than|hasta|jusqu'à|até|bis zu|höchstens|maximal|hanga|حتى|تصل إلى|يصل إلى)|እስከ)\\s*${CUR}?\\s*$`);
const OLD_B = re(`(?:${W}(?:was|were|previously|formerly|old price(?: was| is)?|original(?:ly| price)?(?: was)?|regular(?:ly| price)?|instead of|down from|reduced from|used to (?:be|cost)|before:?|duraan|kan duraa|dura|antes(?: costaba| era)?|en vez de|en lugar de|costaba|avant|au lieu de|ancien prix|coûtait|em vez de|custava|früher|statt|vorher|kostete|كان|كانت|بدلا من|بدلاً من|سابقا)|የቀድሞ ዋጋው?|የድሮ ዋጋው?|ቀድሞ|በፊት)\\s*:?\\s*(?:is|was|era|était)?\\s*${CUR}?\\s*$`);
const OLD_A = re(`^\\s*${CUR}?\\s*(?:ይልቅ|ምትክ|ፋንታ|ነበር|ነበረ|የነበረው|የነበረ|ture|before|previously|formerly|antes|avant|früher|vorher|سابقا|سابقاً)${E}`);
const OVER_B = re(`(?:${W}(?:over|above|more than|at least|from|exceeding|minimum(?: of)?|más de|a partir de|plus de|dès|à partir de|mais de|acima de|über|ab|أكثر من|فوق|تزيد عن))\\s*${CUR}?\\s*$`);
const OVER_A = re(`^\\s*${CUR}?\\s*(?:በላይ|እና ከዚያ በላይ|or more|and (?:over|above|more)|irra caal\\w*|ol|o más|ou plus|ou mais|oder mehr|أو أكثر|فأكثر)${E}`);
const FREE = re(`(?<!feel )(?<![\\p{L}-])free(?![\\p{L}-])|no charge|ነፃ|ነጻ|bilisa|tola|gratis|gratuit|grátis|gratuito|kostenlos|kostenfrei|مجان`);
const JOIN = `\\s*${CUR}?\\s*(?:-|–|—|to|bis|à|a|até|እስከ|hanga|إلى|الى)\\s*${CUR}?\\s*`, BETWEEN = re(`${W}(?:between|entre|zwischen|gidduu|بين)\\s*${CUR}?\\s*$`);

// Every amount of money and every percentage in a text, with what the words around it say.
export function amounts(text) {
  const s = even(text), out = [];
  const all = [...s.matchAll(new RegExp(`(?<![\\d.,:])(?:${NUM})(?![\\d:])`, 'gu'))].map((m) => ({ v: value(m[0]), at: m.index, end: m.index + m[0].length }));
  const money = re(`^\\s*(?:-|/=)?\\s*${CUR}${E}|^\\s*[$€£]`), moneyB = re(`${CUR}\\s*$`), percent = /^\s*(?:%|percent|per cent|በመቶ|ፐርሰንት|por ciento|por cento|pour cent|prozent|بالمئة|في المئة)/iu, percentB = /dhibbeentaa\s*$/iu;
  const has = re(`${CUR}`).test(s);
  for (const x of all) {
    const b = s.slice(Math.max(0, x.at - 45), x.at), a = s.slice(x.end, x.end + 45);
    x.kind = percent.test(a) || percentB.test(b) ? 'p' : money.test(a) || moneyB.test(b) ? 'm' : has && (OLD_B.test(b) || OLD_A.test(a)) && x.v >= 10 && !/^\s*(?:days?|years?|ቀን|ዓመት|:|am|pm)/iu.test(a) ? 'm' : '';
    x.b = b; x.a = a;
  }
  all.forEach((x, i) => {
    const y = all[i + 1], between = y && s.slice(x.end, y.at);
    if (!y || !(x.kind || y.kind)) return;
    if (re(`^${JOIN}$`).test(between) || (BETWEEN.test(x.b) && re(`^\\s*${CUR}?\\s*(?:and|y|et|e|und|fi|እና|و)\\s*${CUR}?\\s*$`).test(between))) { x.kind ||= y.kind; y.kind ||= x.kind; if (y.v > x.v) { x.hi = y.v; y.lo = x.v; } }
  });
  for (const x of all) {
    if (!x.kind) continue;
    const rest = x.a.replace(re(`^\\s*(?:-|/=)?\\s*${CUR}${E}`), ''), unit = unitAfter.find(([, p, q]) => p.test(rest) || q.test(rest))?.[0] || unitBefore.find(([, p]) => p.test(x.b))?.[0] || '';
    // The sentence it stands in, for conditions such as "free over 1,000 birr".
    const from = Math.max(...['.', '!', '?', '።', '\n', ';', '؛'].map((c) => s.lastIndexOf(c, x.at - 1))) + 1, ends = ['. ', '!', '?', '።', '\n', ';', '؛'].map((c) => s.indexOf(c, x.end)).filter((n) => n >= 0);
    out.push({ v: x.v, kind: x.kind, unit: x.kind === 'm' ? unit : '', from: x.lo === undefined && (FROM_B.test(x.b) || FROM_A.test(x.a)), upto: x.lo === undefined && UP_B.test(x.b), old: OLD_B.test(x.b) || OLD_A.test(x.a), over: OVER_B.test(x.b) || OVER_A.test(x.a), lo: x.lo, hi: x.hi, line: s.slice(from, ends.length ? Math.min(...ends) : s.length) });
  }
  return out;
}
const unitIn = (s, k) => new RegExp(`(?:${UNITS.find(([x]) => x === k)[1]})`, 'iu').test(s);

// Returns '' when each amount in the answer is meant as the facts mean it, or what is wrong.
export function misread(answer, sources) {
  const facts = sources.flatMap((s) => amounts(s)), said = amounts(answer), text = even(answer);
  if (!facts.length) return '';
  const has = (v) => said.some((x) => x.v === v);
  for (const x of said) {
    const same = facts.filter((f) => f.v === x.v && f.kind === x.kind);
    if (!same.length) continue;
    const why = same.map((f) => {
      if (f.old !== x.old) return f.old ? `${x.v} is the old price` : `${x.v} is not an old price`;
      if (f.hi !== undefined && !has(f.hi) && !x.from) return `the price goes up to ${f.hi}`;
      if (f.lo !== undefined && !has(f.lo) && !x.upto) return `the price starts at ${f.lo}`;
      if (f.from && !x.from && !x.over && x.hi === undefined) return `${x.v} is the lowest price, not the price`;
      if (f.upto && !x.upto) return `${x.v} is the most, not the exact number`;
      if (f.unit && !unitIn(text, f.unit)) return `${x.v} is a price per ${f.unit}`;
      if (!f.unit && x.unit) return `the facts don't say that ${x.v} is per ${x.unit}`;
      return '';
    });
    if (!why.includes('')) return why[0];
  }
  // Something is free, or cheaper, only from a certain amount on. An answer that says the first has to say the second.
  const limits = facts.filter((f) => f.over && f.kind === 'm' && (FREE.test(f.line) || /%|percent|በመቶ|dhibbeentaa|prozent|cento|ciento|cent\b/iu.test(f.line)));
  for (const f of limits) {
    const off = facts.filter((o) => o.kind === 'p' && o.line === f.line);
    if (!has(f.v) && ((FREE.test(f.line) && FREE.test(text)) || off.some((o) => said.some((x) => x.kind === 'p' && x.v === o.v)))) return `the condition is missing: from ${f.v}`;
  }
  return '';
}
