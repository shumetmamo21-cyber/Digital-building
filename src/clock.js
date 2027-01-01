// Times of day in facts and answers. Many people in Ethiopia count the hours from 6 AM, so 2:30 in the morning is 8:30 AM.
// This is plain code, so the AI never has to turn one clock into the other. A time is kept in minutes after midnight.
import { readDates } from './calendar.js';
import { oneMark, plainDigits } from './digits.js';

const DAY = 1440, HOUR = 60;
export const showMinutes = (m) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m % DAY < 720 ? 'AM' : 'PM'}`;

// ---- Reading
const AM_NUM = 'አስራ አንድ|አሥራ አንድ|አስራ ሁለት|አሥራ ሁለት|አንድ|ሁለት|ሦስት|ሶስት|አራት|አምስት|ስድስት|ሰባት|ስምንት|ዘጠኝ|አስር|አሥር';
const AM_VAL = { አንድ: 1, ሁለት: 2, ሦስት: 3, ሶስት: 3, አራት: 4, አምስት: 5, ስድስት: 6, ሰባት: 7, ስምንት: 8, ዘጠኝ: 9, አስር: 10, አሥር: 10, 'አስራ አንድ': 11, 'አሥራ አንድ': 11, 'አስራ ሁለት': 12, 'አሥራ ሁለት': 12 };
const OM_NUM = 'kudha tokko|kudha lama|tokko|lama|sadii|afur|shan|jaha|ja\'a|torba|saddeet|sagal|kudhan';
const OM_VAL = { tokko: 1, lama: 2, sadii: 3, afur: 4, shan: 5, jaha: 6, "ja'a": 6, torba: 7, saddeet: 8, sagal: 9, kudhan: 10, 'kudha tokko': 11, 'kudha lama': 12 };
const SEAT = '(?:ሰዓት|ሰአት|ሠዓት|ሰዐት|ሠአት)', SA = "(?:sa'?aa?tii?|sa'?a)";
// The part of the day that a word names, as the hours it can stand for. An hour of 24 and more is after midnight.
const PARTS = [
  [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ጠዋት|ጠዋቱ|ጧት|ጧቱ|ማለዳ|ማለዳው)$/u, 5, 11.99], [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ረፋድ|ረፋዱ)$/u, 8, 11.99], [/^(?:ከ|የ|እስከ)?ቀኑ$/u, 11, 18, 17.5],
  [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ከሰዓት|ከሰአት|ከሠዓት)$/u, 12, 18], [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ምሽት|ምሽቱ|ማታ|ማታው)$/u, 17, 24], [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ሌሊት|ሌሊቱ|ለሊት|ለሊቱ)$/u, 22, 30], [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ንጋት|ንጋቱ|ጎህ)$/u, 28, 31],
  [/^(?:ከ|በ|የ|ለ|እስከ)?እኩለ(?:ቀን|ቀኑ)$/u, 12, 12], [/^(?:ከ|በ|የ|ለ|እስከ)?እኩለ(?:ሌሊት|ለሊት|ሌሊቱ)$/u, 24, 24],
  [/^ganamaa?$/, 5, 11.99], [/^(?:galgalaa?|galgalli)$/, 17, 24], [/^guyyaasaa$/, 11, 18, 17.5], [/^halkan(?:ii?)?$/, 22, 30, 30, 19, 30], [/^(?:barii|bariitti)$/, 28, 31], [/^waareebooda$/, 12, 18], [/^waareedura$/, 8, 11.99], [/^waaree$/, 12, 12],
  [/^(?:mornings?)$/, 0.01, 12, 12, 5, 11.99], [/^(?:afternoons?)$/, 12, 18.5, 18.5, 12, 18], [/^(?:evenings?|tonight)$/, 16, 24, 24, 17, 24], [/^(?:nights?)$/, 18, 30, 30, 18, 24],
  [/^(?:mañana|matin|manhã|morgens|vormittags|früh|صباحا|صباحًا|الصباح)$/, 0.01, 12], [/^(?:tarde|après-midi|nachmittags|ظهرا|ظهرًا|عصرا|عصرًا)$/, 12, 20], [/^(?:soir|abends|مساء|مساءً|المساء)$/, 12.01, 24], [/^(?:noche|noite|nuit|nachts|ليلا|ليلًا)$/, 18, 30],
];
// A meal says the part of the day too: "dinner 6:00 to 10:00".
const MEALS = [[/^(?:breakfast|ቁርስ|ciree|desayuno|petit-déjeuner|frühstück)$/iu, 5, 11.5], [/^(?:brunch)$/iu, 9, 15], [/^(?:lunch|ምሳ|laaqana|almuerzo|déjeuner|almoço|mittagessen)$/iu, 11, 15.5], [/^(?:dinner|supper|እራት|ራት|irbaata|cena|dîner|jantar|abendessen)$/iu, 17, 23.5]];
const FIXED = { እኩለቀን: 720, እኩለሌሊት: 0, እኩለለሊት: 0, noon: 720, midday: 720, midnight: 0, mediodía: 720, mediodia: 720, medianoche: 0, midi: 720, minuit: 0, 'meio-dia': 720, 'meia-noite': 0, mittag: 720, mittags: 720, mitternacht: 0, 'منتصف الليل': 0, 'halkan walakkaa': 0, 'walakkaa halkanii': 0 };
const partOf = (w) => PARTS.find(([re]) => re.test(w))?.slice(1);
// "9 in the morning" and "9 de la mañana" are never said on the Ethiopian clock, also not in Addis Ababa.
const LOCAL_PART = /[\u1200-\u137f]|^(?:ganama|galgal|halkan|barii|waaree|guyyaasaa)/;
const sentence = (s, at) => { const a = Math.max(...['. ', '; ', '\n', '!', '?', '።', '፤'].map((c) => s.lastIndexOf(c, at - 1))) + 1, b = s.slice(at).search(/[.;!?]\s|[\n።፤]/); return s.slice(a, b < 0 ? s.length : at + b); };
const inPart = (m, [from, to, toStd, eFrom, eTo], std) => [m, m + DAY].some((x) => x >= ((!std && eFrom) || from) * HOUR && x <= (std ? toStd || to : eTo || to) * HOUR);
const ENGLISH = /^(?:morning|afternoon|evening|night|tonight)/;
// The owner says which clock it is: "2:30 local time".
const LOCAL_TIME = /local time|habesha|ethiopian (?:time|clock)|\bLT\b|በኢትዮጵያ (?:ሰዓት|ሰአት)|yeroo (?:itoophiyaa|biyyaa)/iu;

// Makes one way of writing out of many: "2፡30", "ሁለት ሰዓት ተኩል" and "sa'aatii lama fi walakkaa" all become "2:30".
export function even(text) {
  return oneMark(inWords(plainDigits(text)).replace(/([\u1200-\u137f]{2})ና\s+ከዚያ/gu, '$1 እና ከዚያ').replace(/(\d{1,2}) +[:፡፥] +(\d{2})(?!\d)/g, '$1:$2'))
    // Oromo hangs its endings on the number: "3tti", "8:30 AMtti".
    .replace(/(\d|[AP]M)(tti|itti|irraa|rraa|ttis|tiin)(?![\p{L}'])/gu, '$1 $2')
    .replace(/(\d)\s?[፡፥፦]\s?(\d{2})(?!\d)/g, '$1:$2')
    .replace(new RegExp(`(?<![\\p{L}\\p{M}])((?:ከ|በ|ለ|እስከ|የ)?)(${AM_NUM})(?=\\s*(?:${SEAT}|ተኩል|ከሩብ|ሩብ ጉዳይ))`, 'gu'), (_, p, w) => p + AM_VAL[w])
    .replace(new RegExp(`((?:ጠዋት|ጠዋቱ|ጧቱ|ረፋዱ|ቀኑ|ምሽት|ምሽቱ|ማታ|ሌሊት|ሌሊቱ|ለሊቱ|ንጋቱ|በኋላ)\\s+(?:ከ|በ|ለ|እስከ)?)(${AM_NUM})(?![\\p{L}\\p{M}])`, 'gu'), (_, p, w) => p + AM_VAL[w])
    .replace(new RegExp(`(?<![\\p{L}\\p{M}\\d:.])ለ?(\\d{1,2})\\s*(?:${SEAT}\\s*)?ሩብ\\s*ጉዳይ`, 'gu'), (_, h) => `${(+h + 10) % 12 + 1}:45 ሰዓት`)
    .replace(new RegExp(`(?<![\\p{L}\\p{M}\\d:.])ለ?(\\d{1,2})\\s*${SEAT}\\s*(\\d{1,2})\\s*ደቂቃ\\s*ጉዳይ`, 'gu'), (all, h, m) => (+m > 0 && +m < 60 ? `${(+h + 10) % 12 + 1}:${String(60 - +m).padStart(2, '0')} ሰዓት` : all))
    .replace(new RegExp(`(?<![\\d:.])(\\d{1,2})\\s*${SEAT}\\s*(?:ከ|እና\\s*|ና\\s*)(\\d{1,2})(?:\\s*ደቂቃ|(?![\\d:.]|\\s*(?:${SEAT}|እስከ|ብር|ቀን|ሰው)))`, 'gu'), (all, h, m) => (+m < 60 ? `${h}:${m.padStart(2, '0')} ሰዓት` : all))
    .replace(new RegExp(`(\\d{1,2})\\s*(${SEAT})?\\s*(ተኩል|ከሩብ)(?![\\p{L}\\p{M}])`, 'gu'), (_, h, s, x) => `${h}:${x === 'ተኩል' ? '30' : '15'}${s ? ` ${s}` : ''}`)
    .replace(new RegExp(`(${SA}\\s+)(${OM_NUM})(?![\\p{L}\\p{M}'])`, 'giu'), (_, p, w) => p + OM_VAL[w.toLowerCase()])
    .replace(new RegExp(`(${SA}\\s+\\d{1,2})\\s*(?:fi|f)\\s+walakkaa?`, 'giu'), '$1:30')
    .replace(/እኩለ\s+(?=ቀን|ሌሊት|ለሊት)/gu, 'እኩለ').replace(/guyyaa\s+(?=sa'?aa?tii?\s+\d)/giu, 'guyyaasaa ').replace(/waaree\s+booda/giu, 'waareebooda').replace(/waaree\s+dura/giu, 'waareedura');
}
// "Half past nine", "quarter to ten", "ten AM", "las nueve y media", "neuf heures et demie", "halb zehn". Only for times: other number words stay.
const HOURS = {
  en: 'one two three four five six seven eight nine ten eleven twelve', es: 'una dos tres cuatro cinco seis siete ocho nueve diez once doce', fr: 'une deux trois quatre cinq six sept huit neuf dix onze douze',
  pt: 'uma duas três quatro cinco seis sete oito nove dez onze doze', de: 'ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf',
};
const hourOf = (lang, w) => (/^\d+$/.test(w) ? +w : HOURS[lang].split(' ').indexOf(w.toLowerCase()) + 1), H = Object.fromEntries(Object.entries(HOURS).map(([k, v]) => [k, `(\\d{1,2}|${v.split(' ').join('|')})`]));
const B = '(?<![\\p{L}\\p{M}\\d.,:])', Z = '(?![\\p{L}\\p{M}])', at30 = (h) => `${h}:30`, before = (h) => (h + 10) % 12 + 1;
const SPOKEN = [
  [new RegExp(`${B}half past ${H.en}${Z}`, 'giu'), (_, h) => at30(hourOf('en', h))], [new RegExp(`${B}(?:a )?quarter past ${H.en}${Z}`, 'giu'), (_, h) => `${hourOf('en', h)}:15`], [new RegExp(`${B}(?:a )?quarter (?:to|before) ${H.en}${Z}`, 'giu'), (_, h) => `${before(hourOf('en', h))}:45`],
  [new RegExp(`${B}${H.en}(?=\\s*(?:[ap]\\.?m\\b|o'?clock|(?:in the (?:morning|afternoon|evening)|at night)))`, 'giu'), (_, h) => String(hourOf('en', h))],
  [new RegExp(`${B}(las?) ${H.es}(?: (y media|y cuarto|menos cuarto))?${Z}(?=\\s*(?:de la|del|[ap]\\.?m\\b|$|[.,;!?]|a las|hasta|y las))`, 'giu'), (_, a, h, x) => `${a} ${!x ? hourOf('es', h) : /media/i.test(x) ? at30(hourOf('es', h)) : /^y/i.test(x) ? `${hourOf('es', h)}:15` : `${before(hourOf('es', h))}:45`}`],
  [new RegExp(`${B}${H.fr}\\s*(?:h|heures?)\\s+(et demie?|et quart|moins le quart)${Z}`, 'giu'), (_, h, x) => (/demi/i.test(x) ? at30(hourOf('fr', h)) : /^et/i.test(x) ? `${hourOf('fr', h)}:15` : `${before(hourOf('fr', h))}:45`)], [new RegExp(`${B}${H.fr}(?= heures?${Z})`, 'giu'), (_, h) => String(hourOf('fr', h))],
  [new RegExp(`${B}(às|as) ${H.pt}(?: e (meia))?${Z}(?=\\s*(?:horas|da|de|[ap]\\.?m\\b|$|[.,;!?]))`, 'giu'), (_, a, h, x) => `${a} ${x ? at30(hourOf('pt', h)) : hourOf('pt', h)}`],
  [new RegExp(`${B}halb ${H.de}${Z}`, 'giu'), (_, h) => at30(before(hourOf('de', h)))], [new RegExp(`${B}${H.de}(?= uhr${Z})`, 'giu'), (_, h) => String(hourOf('de', h))],
];
const MAY_SPEAK = /half past|quarter|[ap]\.?m\b|o'?clock|morning|afternoon|evening|night|\blas? |heures?|\bh et|\b[àa]s |halb|uhr/iu;
// In an answer, "we open at seven" has to be read too. There no other number word can stand at the end of a clause after "at".
const LAST_WORD = [['en', 'at|until|till|from|by'], ['de', 'um|bis|ab|gegen'], ['es', 'a las|hasta las|desde las'], ['pt', 'às|até às|das'], ['fr', 'à']].map(([k, w]) => [new RegExp(`((?:^|[\\s,(])(?:${w})\\s+)(${HOURS[k].split(' ').join('|')})(?=\\s*(?:$|[.,;!?)]|(?:on|and|every|daily|to|until|uhr|am|y|e|und|et|bis|a las|às)(?!\\p{L})))`, 'giu'), k]);
export const spokenHours = (s) => LAST_WORD.reduce((t, [re, k]) => t.replace(re, (_, a, w) => a + hourOf(k, w)), s);
const inWords = (s) => (MAY_SPEAK.test(s) ? SPOKEN.reduce((t, [re, fn]) => t.replace(re, fn), s) : s);
const TO = "(?:-|–|—|to|until|till|through|and|እስከ|hanga|bis|à|a|às|as|hasta|jusqu'à|até|إلى|الى|حتى)";
const OPEN = /(?:^|[^\p{L}])(?:opens?|opening|closes?|closed|hours|working hours|lunch|breakfast|dinner|mon|tue|wed|thu|fri|sat|sun|\p{L}+day|weekdays?|weekends?|daily|geöffnet|öffnungszeiten|abiert\w*|abrimos|cerramos|abre|cierra|lunes|martes|miércoles|jueves|viernes|sábado|domingo|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|segunda|terça|quarta|quinta|sexta|\p{L}+tag|ouvrons|fermons|öffnen|schließen|abrimos|fechamos|horario|ouvert\w*|horaires?|abert\w*|horário)(?![\p{L}])|مفتوح|ክፍት|እንከፍታለን|ይከፈታል|እንሠራለን|እንሰራለን|የሥራ ሰዓት|የስራ ሰዓት|banaa|bananna|banama|hojjenna|hojii/iu;
// What may follow "open 9 to 5". Any other word makes it something else: "kids 5 to 12 pay half", "2 to 3 working days".
const ENDS = /^\s*(?:$|[.,;:!?)(|/\n–—-]|(?:and|on|every|daily|each|except|only|mon|tue|wed|thu|fri|sat|sun|\p{L}+days?|\p{L}+tag|weekends?|all|for lunch|we|local|lt|ethiopian|täglich|todos|tous|y|e|et|und|o|ክፍት|ላይ|hrs?|we're)(?![\p{L}]))/iu;
// "Room 2:30", "ratio 1:20" and "version 2.30" are no times.
const NAMED = /(?:^|[^\p{L}])(?:ages?|aged|kids|children|years|rooms?|ratio|scale|versions?|v|sizes?|chapter|psalms?|table|no|nr|zimmer|chambre|habitación|quarto|ክፍል|ቁጥር|kutaa)\.?\s*$/iu;
const UNIT = /^\s*(?:%|working|business|days?|weeks?|months?|years?|nights?|people|persons?|guests?|items?|birrs?|etb|usd|dollars|minutes?|hours?|metres?|meters?|kg|kilos?|ብር|ቀን|ቀናት|ሳምንት|ወር|ሰው|ሰዎች|ደቂቃ|ኪሎ|ሜትር)(?![\p{L}])/iu;
// How long something takes, and not a time of day: "በ2 ሰዓት ውስጥ", "2 ሰዓታት", "24 ሰዓት", "sa'aatii 2 keessatti".
const LASTS = new RegExp(`^\\s*${SEAT}?\\s*(?:ውስጥ|ይወስዳል|ይፈጃል|ያህል|ገደማ ይወስዳል|keessatti|keessa|fudhata|turti)`, 'u'), OM_LASTS = /^\s*(?:hanga|-|–)\s*(?:sa'?aa?tii\s*)?\d{1,2}\s*(?:ni\s+)?(?:keessatti|keessa|fudhat|tur)/iu;

// Finds each time in a text. `at` and `end` say which letters stand for it in even(text), and `can` lists what it can mean.
//   sure   said for certain, by AM or PM, by 13:00 and later, or by the part of the day
//   loose  a bare hour such as "2 ሰዓት", which can also be a length of time
//   strict  for answers: "at seven" and "um neun" count as times too, so that each of them is held against the facts
export function readTimes(text, { et = true, strict = false } = {}) {
  // "Closed from 1 to 14 February" holds two days and no hours.
  const s = text, out = [], dates = readDates(s, { et });
  const words = (x) => x.toLowerCase().match(/[\p{L}\p{M}'-]+|\d|[^\s]/gu) || [];
  const re = /(?<![\d.,:/$€£+%#]|\d[ -]?(?=\d{3,}))(\d{1,2})(?:(:|\.|\s?h\s?|\s?uhr\s?)(\d{2}))?(?![\d:]|[.,]\d|\s?%)/giu;
  const all = [...s.matchAll(re)].map((m) => ({ at: m.index, h: +m[1], zero: m[1].length === 2 && m[1][0] === '0', sep: (m[2] || '').trim().toLowerCase(), min: m[3] ? +m[3] : 0, end: m.index + m[0].length, bare: !m[3] })).filter((x) => x.h <= 24 && x.min < 60 && !dates.some((d) => x.at < d.end && x.end > d.at));
  // "Until midnight" names a time without a number. It can be the end of a range as well.
  for (const m of s.matchAll(new RegExp(`(?<![\\p{L}\\p{M}-])((?:ከ|እስከ|በ|ለ)?)(${Object.keys(FIXED).join('|')})(?![\\p{L}\\p{M}-])`, 'giu'))) {
    const at = m.index + m[1].length, end = m.index + m[0].length, v = FIXED[m[2].toLowerCase()];
    if (all.some((x) => (x.h === 12 && !x.min && x.end <= at && /^\s*(?:o'clock\s*)?$/.test(s.slice(x.end, at))) || (x.at >= end && /^\s*$/.test(s.slice(end, x.at))))) continue;
    all.push({ at, end, h: 12, min: 0, sep: '', bare: true, word: true, ap: v ? 'p' : 'a', mark: true });
  }
  all.sort((a, b) => a.at - b.at);
  const german = /(?<!\p{L})uhr(?!\p{L})/iu.test(s);
  for (const x of all) {
    if (x.word) continue;
    const after = s.slice(x.end, x.end + 40), before = s.slice(Math.max(0, x.at - 40), x.at);
    if (NAMED.test(before)) { x.long = true; continue; }
    const ap = /^\s*([ap])\.?\s?m\b\.?/iu.exec(after);
    if (ap) { x.ap = ap[1].toLowerCase(); x.end += ap[0].length; }
    // "12 midnight" and "12 noon" are one time. "12 at night" is midnight too.
    const word = x.h === 12 && !x.min && /^\s*(?:o'clock\s*)?(?:(midnight|at night|mitternacht|minuit|medianoche|meia-noite|de la noche|da noite)|(noon|midday|mittags?|midi|mediodía|meio-dia|de la tarde|du midi))(?![\p{L}])/iu.exec(s.slice(x.end));
    if (word) { x.ap = word[1] ? 'a' : 'p'; x.end += word[0].length; x.named = true; }
    const rest = s.slice(x.end, x.end + 40), seat = new RegExp(`^\\s*${SEAT}(?![\\p{L}\\p{M}])`, 'u').exec(rest), oc = /^\s*(?:o'?clock|uhr|heures?|h)(?![\p{L}\p{M}'])/iu.exec(rest);
    x.sa = new RegExp(`(?:^|[^\\p{L}'])${SA}\\s*(?:gaafa\\s+)?$`, 'iu').test(before);
    x.long = !x.ap && (new RegExp(`^\\s*(?:ሰዓታት|ሰአታት|hours?|hrs?|horas|stunden)(?![\\p{L}])${x.bare ? '' : '\\s+(?:of|long|battery|to|per|a|de)(?![\\p{L}])'}`, 'iu').test(rest) || (seat || x.sa) && (LASTS.test(rest) || (x.sa && x.bare && OM_LASTS.test(rest)) || x.h === 24));
    x.maybeLong = x.bare && !x.ap && ((seat && (/(?:^|[^\p{L}])ለ$/u.test(before) || /^\s*በኋላ/u.test(rest.slice(seat[0].length)))) || (x.sa && /^\s*booda/iu.test(rest)));
    // "De 9 a 18 horas" are hours of the day, and "2 horas" is a length of time.
    if (x.long && /^\s*(?:horas?|hrs?)/i.test(rest) && (/(?:^|\s)(?:às|as|las)\s*$/i.test(before) || (x.h > 12 && /\d\s*(?:h|horas)?\s*(?:a|às|as|até|-|–)\s*$/i.test(before)))) x.long = false, x.mark0 = true;
    // "ማሳጅ 1 ሰዓት 800 ብር": an hour of massage and its price.
    // "Sa'aatii 1f qarshii 20" in Oromo.
    if (x.sa && x.bare && !x.b && /^(?:f(?!\p{L})|\s*qarshii\s*\d)/iu.test(rest)) x.long = true;
    if (seat && x.bare && /^\s*\d[\d,.]*\s*ብር/u.test(rest.slice(seat[0].length)) && !/(?:ከ|በ|እስከ)$/u.test(before)) x.long = true;
    if (seat) x.tail = seat[0].length; else if (oc) x.tail = oc[0].length;
    // The part of the day stands right before the time or right after it.
    const near = words(before.replace(new RegExp(`${SA}\\s*$`, 'iu'), '').replace(/(?:^|\s)(?:ከ|በ|ለ|at|a las|à|às|um|من|في|الساعة)\s*$/iu, ' ').replace(/በኋላ\s*$/u, '')), next = words(s.slice(x.end + (x.tail || 0), x.end + 40).replace(/^\s*(?:ላይ|in the|at|de la|du|da|de|في)\s+/iu, ' '));
    x.b = partOf(near.at(-1) || ''); x.a = partOf(next[0] || ''); x.far = !!((x.b && !LOCAL_PART.test(near.at(-1))) || (!x.b && x.a && !LOCAL_PART.test(next[0])));
    if (x.far && ENGLISH.test((x.b ? near.at(-1) : next[0]) || '') && x.h !== 12) x.far = false, x.english = true;
    if (!x.b && !x.a) { const w = near.filter((q) => !/^(?:from|is|at|at|between|served|time|menu|buffet|break|:|-|ከ|de|von|ab|um)$/iu.test(q)).at(-1) || '', meal = MEALS.find(([q]) => q.test(w)); if (meal) { x.b = meal.slice(1); x.meal = true; } }
    // "Monday morning 10 people" holds a number of people.
    if (x.b && x.bare && !x.ap && !seat && !oc && UNIT.test(rest)) x.b = undefined;
    // So is "7 ሌሊት" and "halkan 7": without a word for the clock it is a number of nights.
    if (x.bare && !x.ap && !seat && !oc && !x.sa) { if (x.a && /^(?:ሌሊት|ለሊት)/.test(next[0])) x.a = undefined; if (x.b && /^halkan/.test(near.at(-1))) x.b = undefined; }
    // "7 nights" is no time, and "7 at night" is one.
    if (x.a && x.bare && !x.ap && !seat && !oc && /^[a-zà-ÿ-]+$/i.test(next[0]) && !/^(?:ganama|galgala|halkan|barii|waaree)/i.test(next[0]) && !/^\s*(?:in the|at|de la|du|da|de)\s/iu.test(rest)) x.a = undefined;
    x.std = !!oc && !/clock/i.test(oc[0]); if (x.h === 24 && x.bare) x.long = true;
    // "We close at 9" has no other sign of a time than the words before it.
    const says = x.bare && ENDS.test(rest) && (/(?:open|clos|start|begin|end|serv|last|arrive|check)\p{L}*(?:\s+\p{L}+){0,3}\s+(?:at|from|until|till|by|before|after)\s*$/iu.test(before) || /(?:(?:^|[.;,!?\n]\s*)|\b(?:come|call|order|visit|deliver)\s+)(?:before|after)\s*$/iu.test(before) || (strict && /(?:^|[\s,])(?:at|until|till|from|by|um|bis|ab|gegen|las|às|à|alle)\s*$/iu.test(before)));
    // "ከ9 በፊት": before and after a bare number are about the clock here.
    if (!says && x.bare && !x.sep && x.h > 0 && x.h < 13 && /(?:^|[^\p{L}\p{M}])ከ$/u.test(before) && /^\s*(?:በፊት|በኋላ|በሁዋላ)(?![\p{L}\p{M}])/u.test(rest)) x.sa ||= true;
    x.shut = /(?:clos\p{L}+|until|till|last|hasta|bis|jusqu'à|até|schließ\p{L}+|cerramos|cierra\p{L}*|ferm\p{L}+|fecha\p{L}*)(?:\s+\p{L}+){0,3}\s*$/iu.test(before);
    x.mark = !!(x.ap || seat || oc || x.sa || (x.meal ? !x.bare : x.b) || x.a || (x.sep && x.sep !== '.') || x.mark0 || says); x.says = says;
  }
  // Looked up once for the whole text, or a long list of numbers would take minutes.
  let top; const topOpen = () => (top ??= OPEN.test(s.split('\n')[0].slice(0, 2000))), localTime = et && LOCAL_TIME.test(s);
  // "9 to 6 PM", "ከ2 እስከ 11 ሰዓት", and "open 9 to 6": the other end of a range is a time too.
  all.forEach((x, i) => {
    const y = all[i + 1];
    if (!y) return;
    const between = s.slice(x.end, y.at).replace(new RegExp(`^\\s*${SEAT}`, 'u'), ' ').toLowerCase().trim(), join = between.split(/\s+/).filter((w) => !partOf(w) && !['ከ', 'በ', 'ላይ', "sa'aatii", 'the', 'in', 'at'].includes(w)).join(' ');
    if (!new RegExp(`^${TO}$`, 'iu').test(join)) return;
    // "8:30-12:30 and 1:30-5:30" are two ranges. Only "between 9 and 12" joins with "and".
    if (/^(?:and|e|et|y|und|እና)$/iu.test(join) && !/(?:between|entre|zwischen|gidduu|መካከል)\s*(?:the\s+)?$/iu.test(s.slice(Math.max(0, x.at - 20), x.at))) return;
    if (join === 'a' && !/(?:^|[\s(,;:])(?:de|desde|das?)\s*(?:las\s*)?$/iu.test(s.slice(Math.max(0, x.at - 12), x.at)) && !x.sep && !y.sep && !y.mark0) return;
    if (x.long || y.long) return;
    // "Open 9 to 5" has no sign of a time but the word before it, in the same sentence or in the subject above it.
    const dots = german && x.sep === '.' && y.sep === '.', hint = () => OPEN.test(sentence(s.slice(Math.max(0, x.at - 400), x.at + 400), Math.min(x.at, 400))) || topOpen() || x.meal || (y.h > 12 && /(?:^|\s)(?:de|das?|von|from)\s*$/iu.test(s.slice(Math.max(0, x.at - 8), x.at)));
    const say = dots || x.h >= 1 && y.h >= 1 && x.bare && y.bare && !x.mark && (!y.mark || y.word) && ENDS.test(s.slice(y.end, y.end + 80)) && !UNIT.test(s.slice(y.end, y.end + 80)) && hint();
    if (x.word && !y.mark && !say) return;
    if ((x.mark || (y.mark && (!y.word || say)) || say) && (x.mark || x.bare || x.sep) && (y.mark || y.bare || y.sep)) { x.mark = y.mark = true; x.to = y; y.from = x; if (x.bare !== y.bare) x.maybeLong = y.maybeLong = false; }
    if (y.from !== x) return;
    // "Between 9 and 12 in the morning": the word at the end is for both.
    if (!x.b && !x.a && y.a && y.far && !x.ap && x.h % 12 < (y.h % 12 || 12)) { x.b = y.a; x.far = true; }
  });
  // The 24-hour clock: one time of 13:00 or later says it for the whole fact.
  const day = all.some((x) => x.mark && !x.long && x.h > 12) && !all.some((x) => x.ap && !x.named);
  for (const x of all) {
    const pair = x.to || x.from, high = (o) => o && o.h > 12;
    if (!x.mark || x.long || x.ap || (x.b && !x.meal) || x.a || x.h > 12) continue;
    x.exact = day && (high(pair) ? high(x.from) || x.h >= 5 : pair ? (x.to ? x.h >= 6 : pair.h >= 6 && x.h > pair.h) : x.h >= 7);
    x.zeros = !!(x.zero || pair?.zero) && (x.from || x).h >= 5;
  }
  const taken = new Set();
  const DAYNAME = /mon|tue|wed|thu|fri|sat|sun|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ዓርብ|አርብ|ቅዳሜ|እሁድ|እሑድ|wiixata|kibxata|roobii|kamisa|jimaata|sanbata|dilbata|lun|mar|mié|jue|vie|sáb|dom|mo|di|mi|do|fr|sa|so/iu;
  for (const x of all) {
    if (!x.mark || x.long) continue;
    // In "2:30 ጠዋት 1:00 ማታ" the word in the middle belongs to the first time.
    if (x.b && taken.has(all[all.indexOf(x) - 1]) && x.a) x.b = null;
    const part = x.b || x.a;
    if (!x.b && x.a) taken.add(x);
    const at24 = (x.h % 24) * HOUR + x.min;
    const std = x.exact ? [at24] : x.ap ? [((x.h % 12) + (x.ap === 'p' ? 12 : 0)) * HOUR + x.min] : x.h > 12 || x.h === 0 ? [(x.h % 24) * HOUR + x.min] : [(x.h % 12) * HOUR + x.min, (x.h % 12) * HOUR + x.min + 720];
    const local = localTime && !x.ap;
    const eth = x.ap || x.exact || x.std || x.far || x.h > 12 || x.h === 0 ? [] : [(x.h % 12) * HOUR + x.min + 360, ((x.h % 12) * HOUR + x.min + 1080) % DAY];
    const fit = (list) => (part ? list.filter((m) => inPart(m, part, list === std)) : list);
    if (x.ap && x.h > 12) x.ap = '';
    const good = [fit(std), fit(eth)]; if (local && good[1].length) good[0] = [];
    // "3:00 (9:00 AM)" says one time twice.
    x.twice = /^\s*\($/.test(s.slice(x.end + (x.tail || 0) , (all[all.indexOf(x) + 1]?.at) ?? 0).replace(/^\s*(?:in the )?\p{L}+(?=\s*\($)/iu, ''));
    out.push({ at: x.at, end: x.end + (x.tail || 0), raw: s.slice(x.at, x.end).trim(), std: good[0], eth: good[1], shut: !!x.shut, twice: x.twice, day: DAYNAME.test(s.slice(all[all.indexOf(x) - 1]?.end ?? 0, x.at)), any: { std, eth }, said: !!x.ap || !!x.exact || x.h > 12 || x.h === 0, ap: !!x.ap && !x.named, word: !!x.word, named: !!x.named, day24: x.zeros ? at24 : null, h: x.h % 12, part: !!part, loose: x.bare && !x.ap && !part && !x.to && !x.from && !(strict && x.says), maybeLong: !!x.maybeLong, x });
  }
  out.sort((a, b) => a.at - b.at);
  for (const t of out) { t.to = out.find((o) => o.x === t.x.to); t.from = out.find((o) => o.x === t.x.from); }
  for (const t of out) delete t.x;
  return out;
}

const later = (a, b) => (b - a + DAY) % DAY;
// The other end of a range. From the evening on, and up to a time in the morning, the nearest hour is meant: "9 PM to 2", "10 to 6 AM".
// In between, "8 AM to 10" can be two hours or fourteen. Then nothing is chosen, and the owner is asked.
function otherEnd(cands, known, isStart, t, o, opening, many) {
  // "12 to 5 PM" starts at noon, and "2 to 6 PM" in the afternoon.
  if (!isStart && o.ap && !o.word && known >= 720 && cands.length === 2 && cands[1] === cands[0] + 720 && t.h * 60 < known - 720 + (known === 720 ? 720 : 0)) { if (t.h < 6) return cands[1]; if (!opening && later(cands[1], known) <= 6 * HOUR) return cands[1]; }
  // "Open 10 to midnight" can start in the morning or at night.
  if (!isStart && known === 0 && opening) return null;
  const list = cands.map((m) => [m, (isStart ? later(known, m) : later(m, known)) || DAY]).sort((a, b) => a[1] - b[1]);
  if (list.length < 2) return list[0]?.[0] ?? null;
  const [near, next] = list;
  if (isStart ? known >= 720 : known < 720) return near[0];
  // "12:30 to 1:30 PM" is an hour at lunch.
  if (!isStart && near[1] < 120 && o.ap && !opening) return near[0];
  // "ከጠዋቱ 3:00 እስከ 6:30": who says the part of the day once, says it again when the evening is meant. Only hours of opening are asked about.
  if (isStart && o.part && near[1] >= 60 && (!opening || many || near[1] >= 300)) return near[0];
  return near[1] >= 120 && next[1] > 17 * HOUR ? near[0] : null;
}
// Works out what the times of one text mean. Returns the minutes, with null for each time that is not certain.
//   clock    'et' or 'std' when it is known which clock is used, '' when it is not
//   both     whether the Ethiopian clock is possible at all here
//   opening  whether the text is about being open, where a range is seldom short
export function settle(list, { clock = '', both = true, opening = false } = {}) {
  const pool = list.map((t) => ({ std: !both && t.day24 !== null && t.day24 !== undefined && t.std.length > 1 ? [t.day24] : t.std, et: both ? t.eth : [] })), got = list.map(() => null), kinds = new Set();
  // A part of the day that fits neither clock, such as "ጠዋት 2:30 PM", is a slip of the pen. The owner has to look at it.
  // The word "midnight" is no sign of which clock the numbers are on.
  list.forEach((t, i) => {
    const c = [...pool[i].std.map((m) => [m, 'std']), ...pool[i].et.map((m) => [m, 'et'])];
    if (c.length === 1 && !t.maybeLong) { got[i] = c[0][0]; if ((t.said || t.part) && !t.word && !t.named) kinds.add(c[0][1]); }
  });
  // "3:00 in the morning (9:00 AM)": the owner says it both ways.
  list.forEach((t, i) => { if (got[i] === null && t.twice && got[i + 1] !== null && [...pool[i].std, ...pool[i].et].includes(got[i + 1])) got[i] = got[i + 1]; });
  const use = kinds.size === 1 ? [...kinds][0] : !both ? 'std' : clock;
  if (!use) return { got, clock: kinds.size ? 'mixed' : '' };
  const left = (i) => (pool[i][use].length ? pool[i][use] : pool[i][use === 'et' ? 'std' : 'et']);
  list.forEach((t, i) => { if (got[i] === null && left(i).length === 1 && !t.maybeLong) got[i] = left(i)[0]; });
  list.forEach((t, i) => {
    if (got[i] !== null || t.maybeLong) return;
    const a = t.from ? got[list.indexOf(t.from)] : null, b = t.to ? got[list.indexOf(t.to)] : null;
    if (a !== null) got[i] = otherEnd(left(i), a, true, t, t.from, opening, list.length > 2); else if (b !== null) got[i] = otherEnd(left(i), b, false, t, t.to, opening, list.length > 2);
  });
  return { got, clock: use };
}
// Where there is only one clock, "open 9 to 5" stays as it is written, and an answer may say 9 AM to 5 PM. Returns what each time may be.
export function mayBe(list, got) {
  return list.map((t, i) => {
    if (got[i] !== null) return [got[i]];
    const o = t.to || t.from, a = t.to ? t : t.from, z = t.to || t;
    // "We close at 9" is in the evening, and "we open at 9" in the morning.
    if (!o || t.maybeLong) return t.maybeLong || t.std.length < 2 ? t.std.slice(0, t.maybeLong ? 0 : 1) : t.shut && t.h >= 5 ? [t.std[1]] : t.h >= 5 && !t.shut ? [t.std[0]] : t.std;
    if (got[list.indexOf(o)] !== null) return t.to && o.word && t.h >= 6 ? t.std.slice(0, 1) : t.std;
    return a.h >= 6 && z.h <= a.h ? [t.std[t.to ? 0 : 1] ?? t.std[0]] : t.std;
  });
}
// The readings an owner can choose from, most likely first. Each is a full list of minutes. -1 means "a length of time".
export function readings(list, { clock = '', both = true, first = 'et', again = false, opening = false } = {}) {
  // Asked again: everything that has no AM, PM or 13:00 in it is open once more.
  if (again) { const old = list; list = old.map((t) => (t.said ? { ...t } : { ...t, std: t.any.std, eth: t.any.eth, part: false })); for (const t of list) { t.from = t.from && list[old.indexOf(t.from)]; t.to = t.to && list[old.indexOf(t.to)]; } }
  const base = again ? { got: list.map((t) => (t.said ? t.std[0] : null)), clock: '' } : settle(list, { clock, both, opening }), out = [], seen = new Set();
  if (!base.got.includes(null)) return [];
  // Both clocks are always offered, so the right one is in the list even when the chat had guessed the other.
  const lead = clock || first, known = lead === 'et' ? ['et', 'std'] : ['std', 'et'];
  const add = (r) => { const k = r.join(); if (!r.includes(undefined) && !r.includes(null) && !seen.has(k)) { seen.add(k); out.push(r); } };
  const clocks = both ? known : ['std'], ways = [[0, 0], [0, 1], [1, 0], [1, 1]].flatMap(([night, far]) => clocks.map((c) => [c, night, far]));
  for (const [c, night, far] of ways) {
    const r = [];
    list.forEach((t, i) => {
      if (base.got[i] !== null) { r[i] = base.got[i]; return; }
      const from = c === 'et' && both ? [t.eth, t.any.eth, t.std] : [t.std, t.any.std, t.eth], cands = from.find((x) => x.length) || [], a = t.from ? r[list.indexOf(t.from)] : undefined, z = t.to ? base.got[list.indexOf(t.to)] : null;
      const last = i > 0 && !t.from && !t.day && r[i - 1] >= 0 ? r[i - 1] : null;
      const known = a !== undefined && a >= 0 ? (m) => later(a, m) || DAY : z !== null && z !== undefined ? (m) => later(m, z) || DAY : null;
      if (known) { const w = (m) => known(m) + (opening && known(m) < 120 ? DAY : 0), l = [...cands].sort((x, y) => w(x) - w(y)); r[i] = l[far] ?? l[0]; }
      // The second range of a day starts after the first one has ended.
      else if (last !== null) r[i] = [...cands].sort((x, y) => later(last, x) - later(last, y))[0];
      else { const day = cands.find((m) => m >= 360 && m < 1080) ?? cands[0]; r[i] = night && cands.length > 1 ? cands.find((m) => m !== day) : day; }
    });
    add(r);
  }
  // A size, a room number or a length of time is no time of day. The owner can always say so.
  const none = list.map((t, i) => (base.got[i] === null ? -1 : base.got[i]));
  return [...out.slice(0, 6), none];
}
// Writes the clear form into a text: only the number is replaced, so the words around it stay.
export function rewrite(text, list, minutes, unclear) {
  let out = '', at = 0;
  list.forEach((t, i) => {
    out += text.slice(at, t.at);
    out += minutes[i] === -1 ? text.slice(t.at, t.end) : minutes[i] === null ? unclear : t.ap ? text.slice(t.at, t.end) : showMinutes(minutes[i]);
    at = t.end;
  });
  return out + text.slice(at);
}

// ---- Writing
const NAMES = { am: [[360, 'ከሌሊቱ'], [720, 'ከጠዋቱ'], [1080, 'ከቀኑ'], [DAY, 'ከምሽቱ']], om: [[360, 'halkan'], [720, 'ganama'], [780, 'guyyaa'], [1080, 'waaree booda'], [DAY, 'galgala']] };
export function ethiopian(m, lang) {
  const h = Math.floor(((m - 360 + DAY) % 720) / 60) || 12;
  return `${NAMES[lang].find(([to]) => m < to)[1]} ${h}:${String(m % 60).padStart(2, '0')}`;
}
const SHOWN = /(\d{1,2})(?::(\d{2}))?\s?([AP])\.?M(?:-?(tti|itti|irraa|rraa|ttis|tiin)(?![\p{L}'])|\b\.?)/giu;
const minutesOf = (h, m, ap) => ((+h % 12) + (/p/i.test(ap) ? 12 : 0)) * HOUR + (+m || 0);
// "8:30 AM" becomes "8:30 AM (ከጠዋቱ 2:30)". A word for the part of the day in front of it is taken out, because it stands in the brackets now.
export function bothClocks(text, lang) {
  if (!NAMES[lang]) return text;
  const s = text.replace(lang === 'am' ? /(^|[\s(])(ከ|እስከ|በ|ለ|የ)?(?:ጠዋት|ጠዋቱ|ጧቱ|ረፋዱ|ቀኑ|ምሽት|ምሽቱ|ማታ|ሌሊት|ሌሊቱ|ከሰዓት(?: በኋላ)?)\s+(?=(?:ከ|በ|እስከ)?\d{1,2}(?::\d{2})?\s?[AP]M\b)/giu : /(^|[\s(])()(?:ganama|galgala|halkan|waaree ?booda|waaree ?dura|waaree)\s+(?=(?:sa'?aatii\s+)?\d{1,2}(?::\d{2})?\s?[AP]M(?:-?[ti]\w+)?\b)/giu, (_, a, p) => `${a}${p || ''}${p === 'እስከ' ? ' ' : ''}`);
  // The Oromo ending stays at the time: "8:30 AMtti (ganama 2:30)".
  return s.replace(SHOWN, (_, h, m, ap, end = '') => { const x = minutesOf(h, m, ap); return `${showMinutes(x)}${end} (${ethiopian(x, lang)})`; }).replace(new RegExp(`(\\))\\s*${SEAT}`, 'gu'), '$1').replace(/(w)aaree(booda|dura)/giu, '$1aaree $2').replace(/guyyaasaa/giu, 'guyyaa')
    // "8:30 AM ganama" has that word behind the time. It stands in the brackets now too, and is said once.
    .replace(/(\((?:ከ)?(halkan|ganama|guyyaa|waaree booda|galgala|ሌሊ|ጠዋ|ቀ|ምሽ)[ትቱንኑ]? \d{1,2}:\d{2}\))\s+(?:ከ|በ)?\2[ትቱንኑ]?(?:a?atti|itti|tti)?(?![\p{L}'])(?!\s+(?:hunda|guyyaa|ganama))/giu, '$1');
}
// Takes the second clock out again, before earlier answers are shown to the AI.
export const oneClock = (text) => text.replace(/(\d{1,2}:\d{2} [AP]M(?:tti|itti|irraa|rraa|ttis|tiin)?) \((?:ከሌሊቱ|ከጠዋቱ|ከቀኑ|ከምሽቱ|halkan|ganama|guyyaa|waaree booda|galgala) \d{1,2}:\d{2}\)/g, '$1');
export const usesEthiopianClock = (text) => new RegExp(`${SEAT}|(?:^|[^\\p{L}'])(?:${SA}|ganama|galgala|halkan)(?![\\p{L}'])|[\\u1200-\\u137f]`, 'iu').test(text);
