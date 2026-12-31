// A number can stand in the facts and still be said wrongly: the old price, one end of a range, a price without "from", or without
// "per kilo". This is plain code that looks at the words around each amount, in the languages the chat speaks.
import { once } from './once.js';
import { even } from './clock.js';
import { FREE as FREE_WORDS } from './claims.js';
import { CURRENCY } from './money.js';

const CUR = CURRENCY;
const NUM = '\\d{1,3}(?:[ ,.\\u00a0]\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d+(?:[.,]\\d+)?';
const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])';
const re = (s) => new RegExp(s, 'iu');
const value = (s) => { const t = s.replace(/[ \u00a0]/g, ''); return Number(/^\d{1,3}(?:[,.]\d{3})+(?:[.,]\d{1,2})?$/.test(t) ? t.replace(/[,.](?=\d{3})/g, '').replace(',', '.') : t.replace(',', '.')); };

// What a price is for. "each" may be left out in an answer, the others may not.
// "Daily" and "nightly" are units too, without a "per" before them.
const LY = { dozen: /\btwelve\b|\b12\b/iu, day: /\b(?:daily|täglich\w*|pro tag|diari[oa]s?|diár\w+|quotidien\w*|journalier\w*)\b|በየቀኑ|يومي/iu, week: /\b(?:weekly|wöchentlich\w*|semanal\w*|semanai\w*|hebdomadaire\w*)\b/iu, month: /\b(?:monthly|mo|monatlich\w*|mensual\w*|mensue\w*|mensal|mensais)\b|በየወሩ|شهري/iu, night: /\bnightly\b/iu, hour: /\b(?:hourly|stündlich\w*|h)\b|(?<!\d)60\s*(?:min|ደቂቃ|daqiiqaa)|daqiiqaa 60(?!\d)/iu, kilo: /\bkg\b/iu, person: /\b(?:pp|p\.p\.|each|pro kopf|cada un[oa])\b/iu };
const UNITS = Object.entries({
  kilo: 'kg|kilos?|kilograms?|kilogramm|ኪሎ|ኪሎግራም|ኪ\\.ግ|kiiloo|kiiloogiraama|quilos?|كيلو', gram: 'grams?|gr|ግራም|giraam(?:a|ni)|gramos?|grammes?|gramas?|gramm|غرام|جرام',
  pair: 'pairs?|ጥን[ድዱ]|cimdii|par(?!\\s*\\p{L})|paire|زوج', metre: '(?<!(?:sugar|pressure|glucose|parking|electric|water)\\s)met(?:er|re)s?|ሜት[ርሩ]|meetir\\p{L}*|metros?|mètres?|متر', litre: 'lit(?:er|re)s?|(?<!ሚሊ\\s?)ሊት[ርሩ]|liitir\\p{L}*|litros?|لتر',
  person: 'persons?|people|guest|ሰው|ነፍስ ወከፍ|nam(?:a|ni)|persona|personne|pessoa|شخص', night: 'nights?|አዳር|ሌሊት|halkan|noche|nuit|noite|nacht|ليلة', hour: "hours?|hr|ሰዓት|sa'aatii|sa'a|hora|heure|stunde|ساعة",
  day: "days?|ቀን|guyyaa|día|dia|jour|tag|يوم", week: 'weeks?|ሳምንት|torban|semana|semaine|woche|أسبوع', month: "months?|ወር|ji'a|mes|mois|mês|monat|شهر", dozen: 'dozens?|ደርዘ[ንኑ]|darza(?:na|nni)|docena|douzaine|dúzia|dutzend|دزينة',
  pack: 'packs?|packets?|ፓኬ[ትቱ]|እሽ[ግጉ]|paakk?ee?tt?ii(?:n|dhaan)?|pakk?ee?tt?ii(?:n|dhaan)?|paakk?ii(?:n|dhaan)?|ፓክ|ፓኮ|ጥቅል|paquete|paquet|pacote|packung|عبوة', box: 'box(?:es)?|ካርቶ[ንኑ]|ሳጥ[ንኑ]|kaartoonii|saanduqa|saanduqni|saanduqaa?n|caja|boîte|caixa|schachtel|karton|علبة', square: 'square met(?:er|re)|m2|ካሬ|ካሬ ሜትር|m²',
}).map(([k, v]) => [k, v]);
const PER = "(?:/|per\\s|an?\\s|for (?:an?|one|1)\\s|the\\s|በአንድ\\s|ለአንድ\\s|ለ|በ|የአንድ\\s|por\\s|el\\s|la\\s|al\\s|a la\\s|par\\s|le\\s|pro\\s|je\\s|das\\s|die\\s|das\\s|o\\s|a\\s|ao\\s|لل|بال|في ال|لكل\\s|1\\s?|one\\s)";
const FLOW = new Set(['person', 'night', 'hour', 'day', 'week', 'month']); // these need "per" or "a" in front, because "in 2 days" is no unit
const unitAfter = UNITS.map(([k, v]) => [k, re(`^\\s*${PER}${FLOW.has(k) ? '' : '?'}\\s*(?:${v})(?:tti|itti|dhaan|tokkotti|tokkoof|f)?${E}`), re(`^\\s*(?:${v})\\s*(?:tokko|tokkoon|tokkootti|tokkotti|tokkoof|tokkoo|tti)${E}`)]);
const unitBefore = UNITS.map(([k, v]) => [k, re(`(?:^|[\\s(,:])(?:(?:1|one|an?|per|በአንድ|ለአንድ|አንድ|የአንድ|በ|ለ|ein|eine|un|una|une|um|uma)\\s?)${FLOW.has(k) ? '' : '?'}(?:${v})(?:\\s?tokk?oo?(?:n|f|tti)?|tti|un|u|ን|ው)?\\s*(?:costs?|is|for|at|:|=|-|–|በ|cuesta|coûte|custa|kostet|بـ?)?\\s*${CUR}?\\s*$`)]);
const FROM_B = re(`(?:${W}(?:from|start(?:s|ing)?(?: at| from)?|begin(?:s|ning)?(?: at| from)?|(?:empiezan?|comienzan?)(?: en| desde| a)?|començ\\p{L}+ (?:em|a|a partir de)|começ\\p{L}+ (?:em|a partir de|de)|(?:beginnt|beginnen|startet|starten)(?: bei| ab)?|commenc\\p{L}+ (?:à|de)|débute\\p{L}* à|beginning at|begin at|at least|minimum(?: of)?|como mínimo|al menos|por lo menos|au moins|au minimum|no mínimo|pelo menos|mindestens|yoo xiqqaate|desde|a partir de|à partir de|dès|ab|ابتداء من|ابتداءً من|يبدأ من|تبدأ من|تبدأ الأسعار من|من)|ቢያንስ|መነሻው?|መነሻ ዋጋው?)\\s*:?\\s*${CUR}?\\s*$`);
const FROM_A = re(`^\\s*${CUR}?\\s*(?:ጀምሮ|ይጀምራል|ይጀምራሉ|የሚጀምር|irraa\\s+(?:eegala|eegalee|jalqaba|jalqabee|kaasee|ka'a)|ka'a(?!\\p{L})|(?:بر )?على الأقل|como mínimo|au minimum|and up|upwards?|onwards?|y más|et plus|\\+)`);
const UP_B = re(`(?:${W}(?:up to|at most|max(?:imum)?(?: \\p{L}+){0,3}|no more than|hasta|jusqu'à|até|bis zu|höchstens|maximal|hanga|حتى|تصل إلى|يصل إلى)|እስከ)\\s*${CUR}?\\s*$`);
const OLD_B = re(`(?:${W}(?:was|were|previously|formerly|old price(?: was| is)?|original(?:ly| price)?(?: was)?|regular(?:ly| price)?|instead of|down from|reduced from|cut from|used to (?:be|cost)|before:?|duraan|kan duraa|antes(?: costaba| era)?|en vez de|en lugar de|costaba|costaban|eran|avant|au lieu de|ancien prix|coûtait|coûtaient|étaient|em vez de|custava|custavam|eram|früher|statt|vorher|kostete|kosteten|كان|كانت|بدلا من|بدلاً من|سابقا)|የቀድሞ ዋጋው?|የድሮ ዋጋው?|ቀድሞ|(?<!(?:^|\\s)ከ\\S+(?:\\s+\\S+)?\\s*)በፊት)\\s*:?\\s*(?:is|was|era|était)?\\s*${CUR}?\\s*$`);
const OLD_A = re(`^\\s*${CUR}?\\s*(?:ይልቅ|ምትክ|ፋንታ|ነበር|ነበረ|ነበሩ|ነበረች|የነበረው|የነበረ|የነበሩ|የነበሩት|ture|turan|turte|before|previously|formerly|antes|avant|früher|vorher|سابقا|سابقاً)${E}`);
const OVER_B = re(`(?:${W}(?:under|below|less than|unter|moins de|menos de|abaixo de|أقل من|(?:ab|über) einem (?:bestellwert|einkaufswert) von|mindestbestellwert(?: von)?|minimum order(?: is| of)?|spend(?:ing)?|dépensez|gasta(?:ndo)?|superior(?:es)? a|supérieure?s? à|inferior(?:es)? a|orders? (?:from|of)|over|above|more than|at least|from|exceeding|minimum(?: of)?|más de|a partir de|plus de|dès|à partir de|mais de|acima de|über|ab|أكثر من|فوق|تزيد عن))\\s*${CUR}?\\s*$`);
const OVER_A = re(`^\\s*\\+|^\\s*${CUR}?\\s*(?:በታች|gadi|fi isaa ol|isaa ol|በላይ|and get|to get|for free|y recibe|እና ከዚያ በላይ|ና ከዚያ በላይ|or more|and (?:over|above|more)|irra caal\\w*|ol|o más|ou plus|ou mais|oder mehr|أو أكثر|فأكثر)${E}`);
const FREE = re(FREE_WORDS);
const OFF = /(?<!\p{L})(?:off|discount|rabatt|descuento|desconto|remise|réduction|hir'ina)(?!\p{L})|ቅናሽ|خصم/iu;
const JOIN = `\\s*${CUR}?\\s*(?:-|–|—|to|bis|à|a|até|እስከ|(?:irraa\\s+)?hanga|إلى|الى)\\s*${CUR}?\\s*`, BETWEEN = re(`${W}(?:between|entre|zwischen|gidduu|بين)\\s*${CUR}?\\s*$`);

// "2 kilo chicken 900 birr" and "3 nights for $300": the price of a number of things. A price per kilo or per night is something else.
const HALF = 'half(?: an?)?|ግማሽ|walakkaa|medio|media|demi|meio|meia|halb\\p{L}*', NUMBER = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, አንድ: 1, ሁለት: 2, ሦስት: 3, ሶስት: 3, አራት: 4, አምስት: 5, tokko: 1, lama: 2, sadii: 3, afur: 4, shan: 5, dos: 2, tres: 3, deux: 2, trois: 3, dois: 2, duas: 2, três: 3, zwei: 2, drei: 3 };
const COUNTED = UNITS.filter(([k]) => ['kilo', 'gram', 'pair', 'metre', 'litre', 'night', 'dozen'].includes(k)), HOW_MANY = `(\\d+(?:[.,]\\d+)?|${HALF}|${Object.keys(NUMBER).join('|')})`;
const countRe = COUNTED.map(([k, v]) => [k, re(`(?:(?<![\\p{L}\\p{M}\\d.,])|(?<=(?<![\\p{L}\\p{M}])[በለየ]))${HOW_MANY}[\\s-]*(?:${v})\\p{L}{0,4}${E}|(?<![\\p{L}\\p{M}])(?:${v})\\s+(\\d+(?:[.,]\\d+)?|walakkaa|tokko|lama|sadii)(?:af|of|tti|f)?(?![\\d.,\\p{L}])`)]);
const many = (w) => (/^[\d.,]+$/.test(w) ? Number(w.replace(',', '.')) : NUMBER[w.toLowerCase()] ?? 0.5);
function countOf(s, x) {
  // Only what stands in the same part of the sentence counts.
  const cutB = s.slice(Math.max(0, x.at - 200), x.at).split(/[,;.!?()\n፣።]\s|\n|\s(?:and|or|እና|ወይም|fi|y|et|e|und)\s/u).at(-1), cutA = s.slice(x.end, x.end + 200).split(/[,;.!?()\n፣።]|\s(?:and|or|እና|ወይም|fi|y|et|e|und)\s/u)[0];
  for (const [unit, p] of countRe) for (const t of [cutB, cutA]) { const m = p.exec(t); if (m) return { n: many(m[1] || m[2]), unit }; }
  return null;
}
const counted = (text, c) => [...text.matchAll(new RegExp(countRe.find(([k]) => k === c.unit)[1].source, 'giu'))].some((m) => many(m[1] || m[2]) === c.n) || (c.n === 1 && unitIn(text, c.unit));
// "Sunflower oil, 1 litre: it costs 290 birr" is the price of 1 litre. It is told by the subject here, and not by the line with the price.
const ofOne = (src, unit) => new RegExp(`(?<![\\d.,])1[\\s-]*(?:${UNITS.find(([k]) => k === unit)[1]})${E}`, 'iu').test(src) && !otherCount(src, unit);
const otherCount = (line, unit) => { const v = UNITS.find(([k]) => k === unit)?.[1]; return !!v && [...line.matchAll(new RegExp(`(?<![\\p{L}\\p{M}\\d.,])${HOW_MANY}[\\s-]*(?:${v})${E}`, 'giu'))].some((m) => many(m[1]) !== 1); };

// How long something takes or lasts. "6 months" is not "6 years", and "14 days" is "2 weeks".
const SPANS = Object.entries({ min: 'minutes?|mins?|ደቂቃ|ደቂቃዎች|daqiiqaa|minutos?|minuten?', h: "hours?|hrs?|[ሰሠ][ዓአ]ት(?=\\s*(?:ውስጥ|ይወስዳል|ይፈጃል))|ሰዓታት|ሰአታት|horas?|heures?|stunden?|ساعات?", d: 'days?|ቀን|ቀናት|ቀኖች|guyyaa|días?|dias?|jours?|tage?n?|أيام|يوم', w: 'weeks?|ሳምንት|ሳምንታት|torban|semanas?|semaines?|wochen?|أسابيع|أسبوع', mo: "months?|ወር|ወራት|ወሮች|ji'a|mes(?:es)?|mois|mês|monate?n?|أشهر|شهر", y: 'years?|ዓመት|ዓመታት|አመት|waggaa|años?|anos?|ans?|années?|jahre?n?|سنوات|سنة' });
const SPAN = new RegExp(`(?<![a-zà-ÿ\\d.,:])(\\d{1,3}|${Object.keys(NUMBER).join('|')})(?:\\s*(?:-|–|to|እስከ|hanga|bis|à|a|or|ou|oder|o|ወይም)\\s*(\\d{1,3}|${Object.keys(NUMBER).join('|')}))?[\\s-]*(?:(?:working|business|የሥራ)\\s+)?(?:${SPANS.map(([k, v]) => `(?<${k}>${v})`).join('|')})(?:tti|itti|ን|ው|ኛ)?${E}`, 'giu'), OM_SPAN = new RegExp(`${W}(?:(?<d>guyyaa)|(?<w>torban)|(?<mo>ji'a)|(?<y>waggaa)|(?<min>daqiiqaa)|(?<h>sa'aatii)(?=\\s+(?:\\d{1,2}|tokko|lama|sadii|afur|shan)(?:\\s*(?:hanga|-)\\s*\\d{1,2})?\\s+(?:keessatti|fudhat)))\\s+(\\d{1,3}|tokko|lama|sadii|afur|shan)(?:\\s*(?:-|hanga)\\s*(\\d{1,3}))?(?![\\d,:]|\\.\\d|[\\p{L}\\p{M}])`, 'giu');
export function spans(text) {
  const s = even(text), out = [], add = (n, unit) => { if (n) out.push(`${many(n)}${unit}`); };
  for (const m of s.matchAll(SPAN)) {
    // Afaan Oromo puts the number behind: "4 photos, minutes 10" is ten minutes, and no four.
    if (/(?:daqiiqaa|guyyaa|torban|ji'a|sa'aatii|waggaa)$/iu.test(m[0]) && /^\s\d/.test(s.slice(m.index + m[0].length))) continue;
    const u = Object.keys(m.groups).find((k) => m.groups[k]); add(m[1], u); add(m[2], u); }
  for (const m of s.matchAll(OM_SPAN)) { const u = Object.keys(m.groups).find((k) => m.groups[k]); add(m[7], u); add(m[8], u); }
  return out;
}
const SAME = [['w', 7, 'd'], ['y', 12, 'mo'], ['d', 24, 'h'], ['h', 60, 'min']];
// Each length in the other units that say exactly the same.
const sameSpans = (list) => list.flatMap((x) => { const [, n, u] = /^([\d.]+)(\D+)$/.exec(x); return [x, ...SAME.flatMap(([big, k, small]) => (u === big ? [`${n * k}${small}`] : u === small && n % k === 0 ? [`${n / k}${big}`] : []))]; });
// "2 weeks" for a fact that says 14 days is right, so it is taken out before the numbers are compared.
export function dropSame(text, facts) {
  const have = sameSpans(spans(facts)); if (!have.length) return text;
  const drop = (all) => { const list = spans(all); return list.length && list.every((x) => have.includes(x)) ? ' ¦ ' : all; };
  return String(text).replace(SPAN, drop).replace(OM_SPAN, drop);
}
export const noSpans = (s) => s.replace(SPAN, ' ¦ ').replace(OM_SPAN, ' ¦ ');
// "For one day it is 2,500 birr" says no more than "2,500 birr per day".
const ONE = { day: '1d', week: '1w', month: '1mo', hour: '1h', night: '1n' };
// "For ages up to 10" says the same as "children up to 10 years".
const AGE = /(?<!\p{L})(?:ages?|aged|years|child\p{L}*|kids?|bab(?:y|ies)|umrii|umurii|ijoollee\p{L}*|mucaa\p{L}*|daa'im\p{L}*|niñ\p{L}*|enfant\p{L}*|crianç\p{L}*|kind\p{L}*)(?!\p{L})|ዕድሜ|እድሜ|ልጅ|ልጆች|ሕፃን|ሕፃና|ህፃን|ህፃና|ህጻና/iu;
const AGED = /(?<!\p{L})(?:ages?(?: of)?|aged|under|over|below|above|up to|from|until|to|and|hanga|-|–)\s*(\d{1,2})(?![\d.,:%]\d|\s*(?:%|(?:am|pm|birr|minutes?|days?|weeks?|months?|hours?|people|persons?)(?!\p{L})))|(?:ከ|እስከ\s?)(\d{1,2})(?=\s*(?:እስከ|ዓመት|አመት|በታች|በላይ))/giu;
const ages = (sources) => sources.flatMap((s) => even(s).split(/[.!?።\n;]\s*/)).filter((l) => AGE.test(l)).flatMap((l) => [...l.matchAll(AGED)].map((m) => Number(m[1] || m[2])));
// "Book one day before" says what "book a day before" says. "24 hours a day" and "500 birr an hour" are no length of time.
const SPELL = /(?<!(?:\d|\p{L}s|birr|once|twice|etb|usd|dollar|ብር)[\s)]{0,2}(?:for |per )?)(?<!\p{L})an? (minute|hour|day|week|month|year)(?=\s+(?:before|in advance|ahead|earlier|later|after)|\s*(?:[.,;!]|$))/giu;
export const spelled = (sources) => new Set(sources.flatMap((s) => [...s.matchAll(SPELL)].map((m) => m[1].toLowerCase())));
function wrongSpan(text, sources) {
  const have = new Set(sameSpans(sources.flatMap(spans))); if (!have.size) return '';
  for (const s of sources) for (const x of amounts(s)) if (ONE[x.unit]) for (const y of sameSpans([ONE[x.unit]])) have.add(y);
  for (const u of spelled(sources)) for (const y of sameSpans([{ minute: '1min', year: '1y', ...ONE }[u]])) have.add(y);
  for (const n of ages(sources)) have.add(`${n}y`);
  const bad = spans(text).find((x) => !have.has(x)); return bad ? `a length of time that is not in the facts: ${bad}` : '';
}

const NAMED = /(?<![\p{L}\p{M}])[a-z]{1,6}-?$/iu;
const DROP = re(`^\\s*${CUR}?\\s*(?:(?:down )?to|ወደ|irraa gara|irraa|gara|a|à|auf|para|إلى|الى)\\s*${CUR}?\\s*$`);
const GIDDUU = /^\s*(?:tti\s+)?gidduu/iu, JOINED = re(`^${JOIN}$`), ANDED = re(`^\\s*${CUR}?\\s*(?:and|y|et|e|und|fi|እና|و)\\s*${CUR}?\\s*$`), AFTER = re(`^\\s*(?:-|/=)?\\s*${CUR}${E}`), MONEY = re(CUR), MONEY_A = re(`^\\s*(?:-|/=)?\\s*${CUR}${E}|^\\s*\\p{Sc}`), MONEY_B = re(`${CUR}\\s*$`);
// "Arat Kilo", "Sidist Kilo" and "Amist Kilo" are places in Addis Ababa. In numbers, or in Amharic, the same words can be four kilos too, so
// there the sentence has to speak of a place. The name is written as one word, and no unit is left in it.
const KILO_PLACE = /(?<!\p{L})(arat|aratt|sidist|siddist|amist|ammist)[ -]?(?:kilo|kiiloo|ኪሎ)(?!\p{L})/giu, KILO_MAYBE = /(?<![\p{L}\d.,])((?:[በለከየ]|ወደ\s?|እስከ\s?)?)(4|5|6|አራት|አምስት|ስድስት)[ -]?(?:kilo|ኪሎ)(ም|ና|ን)?(?![\p{L}\p{M}])/giu;
const PLACE_TALK = /(?<!\p{L})(?:deliver\p{L}*|ship\p{L}*|bring|near|next to|behind|opposite|branch|address|located|find us|where|area|campus|university|piassa|piazza|bole|megenagna|merkato|mexico|kazanchis|geess\p{L}*|argam\p{L}*|bira|naannoo)(?!\p{L})|ማድረስ|እናደርሳ|አጠገብ|ፊት ለፊት|ቅርንጫፍ|አድራሻ|አካባቢ|እንገኛለን|ሱቃችን|ፒያሳ|ቦሌ|መገናኛ|መርካቶ|ካዛንቺስ|ዩኒቨርሲቲ/iu;
const GOODS_TALK = /(?:per|a|each|በ1|በአንድ)\s*(?:kilo|ኪሎ)/iu, NAME_OF = { 4: 'arat', 5: 'amist', 6: 'sidist', አራት: 'arat', አምስት: 'amist', ስድስት: 'sidist' };
export const placeNames = once((s) => s.replace(/(?<=\b(?:Air|Pro|Note|\d+)\s)Max(?!\p{L})/gu, 'Maks').replace(KILO_PLACE, '$1qiilo').split(/(?<=[.!?።\n])/u).map((x) => (PLACE_TALK.test(x) && !GOODS_TALK.test(x) ? x.replace(KILO_MAYBE, (m, p, n, e) => `${p}${NAME_OF[n]}qiilo${e || ''}`) : x)).join(''));
// Every amount of money and every percentage in a text, with what the words around it say.
const READ = once(readAmounts);
export const amounts = (text) => READ(text).map((x) => ({ ...x }));
function readAmounts(text) {
  const s = even(text), out = [];
  const all = [...s.matchAll(new RegExp(`(?<![\\d.,:])(?:${NUM})(?![\\d:])`, 'gu'))].map((m) => ({ v: value(m[0]), at: m.index, end: m.index + m[0].length }));
  const percent = /^\s*(?:%|percent|per cent|በመቶ|ፐርሰንት|por ciento|por cento|pour cent|prozent|بالمئة|في المئة)/iu, percentB = /dhibbeentaa\s*$/iu;
  const has = MONEY.test(s);
  for (const x of all) {
    const b = s.slice(Math.max(0, x.at - 45), x.at), a = s.slice(x.end, x.end + 45);
    // "Samsung A15" is a name, and in "A15 qarshii 18,500" the word for money belongs to the number behind it.
    if (NAMED.test(b) && !MONEY_B.test(b)) { x.kind = ''; x.b = b; x.a = a; x.name = true; continue; }
    if (/^\s+qarshi\p{L}*\s+\d/iu.test(a) && !MONEY_B.test(b)) { x.kind = ''; x.b = b; x.a = a; x.name = true; continue; }
    x.kind = percent.test(a) || percentB.test(b) ? 'p' : MONEY_A.test(a) || MONEY_B.test(b) ? 'm' : has && (OLD_B.test(b) || OLD_A.test(a)) && x.v >= 10 && !/^\s*(?:days?|years?|ቀን|ዓመት|:|am|pm)/iu.test(a) ? 'm' : '';
    x.b = b; x.a = a;
  }
  all.forEach((x, i) => {
    const y = all[i + 1], between = y && s.slice(x.end, y.at);
    // "Spark 20 - 14,200 birr" is a name and a price, not a range.
    if (!y || !(x.kind || y.kind) || x.name || y.v > 100 * x.v) return;
    if (JOINED.test(between) || ((BETWEEN.test(x.b) || GIDDUU.test(y.a)) && ANDED.test(between))) { x.kind ||= y.kind; y.kind ||= x.kind; if (y.v > x.v) { x.hi = y.v; y.lo = x.v; } }
  });
  // "From $45 for short hair, up to $120" is a range as well.
  all.forEach((x, i) => { const y = all[i + 1]; if (y && x.kind === 'm' && y.kind === 'm' && x.hi === undefined && y.v > x.v && (FROM_B.test(x.b) || FROM_A.test(x.a)) && UP_B.test(y.b) && !/[.!?።]\s/.test(s.slice(x.end, y.at))) { x.hi = y.v; y.lo = x.v; x.wide = y.wide = true; } });
  // "From 62,000 birr down to 57,500 birr": the higher one is the old price.
  all.forEach((x, i) => { const y = all[i + 1]; if (y && x.kind === 'm' && y.kind === 'm' && y.v < x.v && DROP.test(s.slice(x.end, y.at))) x.gone = true; });
  for (const x of all) {
    if (!x.kind) continue;
    const rest = x.a.replace(AFTER, ''), near = unitAfter.find(([, p, q]) => p.test(rest) || q.test(rest))?.[0] || unitBefore.find(([, p]) => p.test(x.b))?.[0] || '';
    // The sentence it stands in, for conditions such as "free over 1,000 birr".
    const from = Math.max(...['.', '!', '?', '።', '፤', '\n', ';', '؛'].map((c) => s.lastIndexOf(c, x.at - 1))) + 1, ends = ['. ', '!', '?', '።', '፤', '\n', ';', '؛'].map((c) => s.indexOf(c, x.end)).filter((n) => n >= 0);
    const count = x.kind === 'm' ? countOf(s, x) : null, unit = !near && count?.n === 1 ? count.unit : count && count.n !== 1 && near === count.unit && unitBefore.some(([k, p]) => k === near && p.test(x.b)) ? '' : near;
    const old = x.gone || OLD_B.test(x.b) || OLD_A.test(x.a);
    out.push({ at: x.at, end: x.end, v: x.v, kind: x.kind, unit: x.kind === 'm' ? unit : '', from: !old && (x.lo === undefined || x.wide) && (FROM_B.test(x.b) || FROM_A.test(x.a)), upto: x.lo === undefined && UP_B.test(x.b), old, count, over: OVER_B.test(x.b) || OVER_A.test(x.a), lo: x.lo, hi: x.hi, line: s.slice(from, ends.length ? Math.min(...ends) : s.length) });
  }
  return out;
}
// "The smallest one is 600 birr", where the facts say "600 to 1,800 birr".
const LEAST = /(?<!\p{L})(?:smallest|cheapest|lowest|rakas\p{L}*|moins chère?s?|inni xiqqaan|inni xiqqaa|isa xiqqaa\p{L}*|baay'ee xiqqaa\p{L}*|xixiqqaa\p{L}*|hundarra xiqqaa\p{L}*|hunda caalaa xiqqaa\p{L}*|gadi aanaa\p{L}*|le plus petit|la plus petite|moins cher|más pequeñ\p{L}*|más barat\p{L}*|menor|mais barat\p{L}*|kleinst\p{L}*|günstigst\p{L}*)(?!\p{L})|በጣም ትንሹ|ከሁሉም ትንሹ|ዝቅተኛው|በጣም ርካሹ|አነስተኛው ዋጋ|أرخص|أقل سعر|الأصغر/iu;
const STOP = new Set('free with from over above orders order more than your you our the for and are is all it we get birr when what gratis kostenlos gratuit gratuita gratuite bilisa kan dha ነፃ ነጻ ነው ብር በላይ'.split(' '));
const facts0 = (sources) => sources.flatMap((s) => even(s).split(/[.!?።፤\n;]\s*/)).map((l) => l.trim()).filter(Boolean);
const stems = (s) => s.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu)?.filter((w) => !STOP.has(w)).map((w) => w.slice(0, 5)) || [];
const shared = (a, b) => { const y = new Set(stems(b)); return stems(a).filter((w) => y.has(w)).length; };
const unitIn = (s, k) => LY[k]?.test(s) || new RegExp(`(?:${UNITS.find(([x]) => x === k)[1]})`, 'iu').test(s);

// Returns '' when each amount in the answer is meant as the facts mean it, or what is wrong.
// "2 x 3 metres" is a size, and no price for each metre.
const AREA = /\d[\d.,]*\s*(?:(?:cm|mm|m|met(?:er|re)s?|meetira|ሜትር|ሳ\.?ሜ|ሴ\.?ሜ|sm)\.?\s*(?:[x×]|በ)|[x×]|በ(?=\s*\d[\d.,]*\s*(?:ሜትር|ሳ\.?ሜ|ሴ\.?ሜ)))\s*\d[\d.,]*(?:\s*[x×]\s*\d[\d.,]*)?(?:\s*(?:cm|mm|m|met(?:er|re)s?|metros?|mètres?|meetira|ሜትር|ሳ\.?ሜ|ሴ\.?ሜ|inch(?:es)?|feet|ft)(?!\p{L}))?/giu, noArea = (s) => s.replace(AREA, ' ¦ ');
// "40 birr for a pack of 10" and "10 tablets 40 birr" say the same. How many are in the pack tells it as well as the word "pack".
const HOLDS = /(?:packs?|packets?|box(?:es)?|sets?|strips?|bags?)\s+(?:of|with)\s+(\d+)|(?:ፓኬ[ትቱ]|ሳጥ[ንኑ]|ካርቶ[ንኑ]|እሽ[ግጉ])\s*\(?\s*(\d+)|(\d+)\s*(?:ፍሬ\s*)?(?:የያዘ|ያለው)|(?:paakk?ee?tt?ii|saanduqa|saanduqni)\s+(\d+)\s+qab/iu;
const whole = (f, x) => { const m = ['pack', 'box'].includes(f.unit) && HOLDS.exec(f.line), n = m && Number(m.slice(1).find(Boolean)); return !!n && n > 1 && n !== x.v && new RegExp(`(?<![\\d.,])${n}(?![\\d.,]*\\d)`, 'u').test(x.line); };
export function misread(answer0, sources0) {
  const answer = noArea(answer0), sources = sources0.map(noArea);
  const facts = sources.flatMap((s) => amounts(s).map((f) => ({ ...f, src: s }))), said = amounts(answer), text = even(answer);
  const span = wrongSpan(answer, sources); if (span) return span;
  if (!facts.length) return '';
  const has = (v) => said.some((x) => x.v === v);
  for (const x of said) {
    const same = facts.filter((f) => f.v === x.v && f.kind === x.kind);
    if (!same.length) continue;
    const why = same.map((f) => {
      if (f.old !== x.old) return f.old ? `${x.v} is the old price` : `${x.v} is not an old price`;
      if (f.hi !== undefined && !has(f.hi) && !x.from && !(f.lo === undefined && LEAST.test(x.line))) return `the price goes up to ${f.hi}`;
      if (f.lo !== undefined && !has(f.lo) && !x.upto) return `the price starts at ${f.lo}`;
      if (f.from && !x.from && !x.over && x.hi === undefined && !LEAST.test(x.line)) return `${x.v} is the lowest price, not the price`;
      if (f.upto && !x.upto) return `${x.v} is the most, not the exact number`;
      if (f.unit && !whole(f, x) && (!unitIn(text, f.unit) || (x.count?.unit === f.unit && x.count.n !== 1 && x.unit !== f.unit && said.length === 1 && !f.count))) return `${x.v} is a price per ${f.unit}`;
      if (!f.unit && f.count && !counted(text, f.count)) return `${x.v} is the price of ${f.count.n} ${f.count.unit}`;
      if (!f.unit && x.unit && !(unitIn(f.line, x.unit) && !otherCount(f.line, x.unit)) && !(x.count?.n === 1 && ofOne(f.src, x.unit))) return `the facts don't say that ${x.v} is per ${x.unit}`;
      return '';
    });
    if (!why.includes('')) return why[0];
  }
  // Something is free, or cheaper, only from a certain amount on. An answer that says the first has to say the second.
  const limits = facts.filter((f) => (f.over || (f.from && FREE.test(f.line))) && f.kind === 'm' && (FREE.test(f.line) || OFF.test(f.line) || /%|percent|በመቶ|dhibbeentaa|prozent|cento|ciento|cent\b/iu.test(f.line)));
  const others = facts0(sources).filter((l) => FREE.test(l) && !limits.some((f) => f.line.includes(l) || l.includes(f.line.trim())));
  for (const f of limits) {
    // "Returns are free" beside "Free shipping over $75": the condition belongs to the shipping. When the words don't tell, it is asked for.
    const mine = (line) => text.split(/[.!?።፤\n]\s*/).filter((x) => FREE.test(x)).every((x) => { const near = shared(x, line), far = shared(x, f.line); return near > 0 && far === 0; });
    if (FREE.test(text) && others.some((l) => mine(l))) continue;
    const off = facts.filter((o) => o.line === f.line && (o.kind === 'p' || (OFF.test(f.line) && o !== f && !o.over && o.v !== f.v)));
    if (!has(f.v) && ((FREE.test(f.line) && FREE.test(text)) || off.some((o) => said.some((x) => x.kind === o.kind && x.v === o.v && (o.kind === 'p' || OFF.test(text)))))) return `the condition is missing: from ${f.v}`;
  }
  return '';
}
