// Times of day in facts and answers. Many people in Ethiopia count the hours from 6 AM, so 2:30 in the morning is 8:30 AM.
// This is plain code, so the AI never has to turn one clock into the other. A time is kept in minutes after midnight.
import { readDates } from './calendar.js';
import { plainDigits } from './digits.js';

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
  [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ጠዋት|ጠዋቱ|ጧት|ጧቱ|ማለዳ|ማለዳው)$/u, 5, 11.99], [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ረፋድ|ረፋዱ)$/u, 8, 11.99], [/^(?:ከ|የ|እስከ)?ቀኑ$/u, 11, 18],
  [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ከሰዓት|ከሰአት|ከሠዓት)$/u, 12, 18], [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ምሽት|ምሽቱ|ማታ|ማታው)$/u, 17, 24], [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ሌሊት|ሌሊቱ|ለሊት|ለሊቱ)$/u, 22, 30], [/^(?:ከ|በ|የ|ለ|እስከ)?(?:ንጋት|ንጋቱ|ጎህ)$/u, 28, 31],
  [/^(?:ከ|በ|የ|ለ|እስከ)?እኩለ(?:ቀን|ቀኑ)$/u, 12, 12], [/^(?:ከ|በ|የ|ለ|እስከ)?እኩለ(?:ሌሊት|ለሊት|ሌሊቱ)$/u, 24, 24],
  [/^ganamaa?$/, 5, 11.99], [/^(?:galgalaa?|galgalli)$/, 17, 24], [/^halkan(?:ii?)?$/, 22, 30], [/^(?:barii|bariitti)$/, 28, 31], [/^waareebooda$/, 12, 18], [/^waareedura$/, 8, 11.99], [/^waaree$/, 12, 12],
  [/^(?:morning|mornings|mañana|matin|manhã|morgens|vormittags|früh|صباحا|صباحًا|الصباح)$/, 0, 11.99], [/^(?:afternoon|afternoons|tarde|après-midi|nachmittags|ظهرا|ظهرًا|عصرا|عصرًا)$/, 12, 20], [/^(?:evening|evenings|soir|abends|مساء|مساءً|المساء)$/, 16, 24], [/^(?:night|nights|noche|noite|nuit|nachts|ليلا|ليلًا)$/, 18, 30],
];
const FIXED = { እኩለቀን: 720, እኩለሌሊት: 0, እኩለለሊት: 0, noon: 720, midday: 720, midnight: 0, mediodía: 720, mediodia: 720, medianoche: 0, midi: 720, minuit: 0, 'meio-dia': 720, 'meia-noite': 0, mittag: 720, mittags: 720, mitternacht: 0, 'منتصف الليل': 0 };
const partOf = (w) => PARTS.find(([re]) => re.test(w))?.slice(1);
const inPart = (m, [from, to]) => [m, m + DAY].some((x) => x >= from * HOUR && x <= to * HOUR);

// Makes one way of writing out of many: "2፡30", "ሁለት ሰዓት ተኩል" and "sa'aatii lama fi walakkaa" all become "2:30".
export function even(text) {
  return plainDigits(text).replace(/(\d{1,2}) +[:፡፥] +(\d{2})(?!\d)/g, '$1:$2').replace(/[\u2019\u02bc\u2018\u00b4`]/g, "'")
    .replace(/(\d)\s?[፡፥፦]\s?(\d{2})(?!\d)/g, '$1:$2')
    .replace(new RegExp(`(?<![\\p{L}\\p{M}])((?:ከ|በ|ለ|እስከ|የ)?)(${AM_NUM})(?=\\s*(?:${SEAT}|ተኩል|ከሩብ|ሩብ ጉዳይ))`, 'gu'), (_, p, w) => p + AM_VAL[w])
    .replace(new RegExp(`((?:ጠዋት|ጠዋቱ|ጧቱ|ረፋዱ|ቀኑ|ምሽት|ምሽቱ|ማታ|ሌሊት|ሌሊቱ|ለሊቱ|ንጋቱ|በኋላ)\\s+(?:ከ|በ|ለ|እስከ)?)(${AM_NUM})(?![\\p{L}\\p{M}])`, 'gu'), (_, p, w) => p + AM_VAL[w])
    .replace(new RegExp(`(?<![\\p{L}\\p{M}])ለ(\\d{1,2})\\s*(?:${SEAT}\\s*)?ሩብ ጉዳይ`, 'gu'), (_, h) => `${(+h + 10) % 12 + 1}:45 ሰዓት`)
    .replace(new RegExp(`(\\d{1,2})\\s*(${SEAT})?\\s*(ተኩል|ከሩብ)(?![\\p{L}\\p{M}])`, 'gu'), (_, h, s, x) => `${h}:${x === 'ተኩል' ? '30' : '15'}${s ? ` ${s}` : ''}`)
    .replace(new RegExp(`(${SA}\\s+)(${OM_NUM})(?![\\p{L}\\p{M}'])`, 'giu'), (_, p, w) => p + OM_VAL[w.toLowerCase()])
    .replace(new RegExp(`(${SA}\\s+\\d{1,2})\\s*(?:fi|f)\\s+walakkaa?`, 'giu'), '$1:30')
    .replace(/እኩለ\s+(?=ቀን|ሌሊት|ለሊት)/gu, 'እኩለ').replace(/waaree\s+booda/giu, 'waareebooda').replace(/waaree\s+dura/giu, 'waareedura');
}
const TO = "(?:-|–|—|to|until|till|through|and|እስከ|hanga|bis|à|a|às|as|hasta|jusqu'à|até|إلى|الى|حتى)";
const OPEN = /(?:^|[^\p{L}])(?:opens?|opening|closes?|closed|hours|working)(?![\p{L}])|ክፍት|እንከፍታለን|ይከፈታል|እንሠራለን|እንሰራለን|የሥራ ሰዓት|የስራ ሰዓት|banaa|bananna|banama|hojjenna|hojii/iu;
const UNIT = /^\s*(?:%|days?|weeks?|months?|years?|nights?|people|persons?|guests?|items?|birrs?|etb|usd|dollars|minutes?|hours?|metres?|meters?|kg|kilos?|ብር|ቀን|ቀናት|ሳምንት|ወር|ሰው|ሰዎች|ደቂቃ|ኪሎ|ሜትር)(?![\p{L}])/iu;
// How long something takes, and not a time of day: "በ2 ሰዓት ውስጥ", "2 ሰዓታት", "24 ሰዓት", "sa'aatii 2 keessatti".
const LASTS = new RegExp(`^\\s*${SEAT}?\\s*(?:ውስጥ|ይወስዳል|ይፈጃል|ያህል|ገደማ ይወስዳል|keessatti|keessa|fudhata|turti)`, 'u');

// Finds each time in a text. `at` and `end` say which letters stand for it in even(text), and `can` lists what it can mean.
//   sure   said for certain, by AM or PM, by 13:00 and later, or by the part of the day
//   loose  a bare hour such as "2 ሰዓት", which can also be a length of time
export function readTimes(text) {
  // "Closed from 1 to 14 February" holds two days and no hours.
  const s = text, out = [], dates = readDates(s);
  const words = (x) => x.toLowerCase().match(/[\p{L}\p{M}'-]+|\d|[^\s]/gu) || [];
  const re = /(?<![\d.,:/$€£+%#]|\d[ -]?(?=\d{3,}))(\d{1,2})(?:(:|\.|\s?h\s?|\s?uhr\s?)(\d{2}))?(?![\d:]|[.,]\d|\s?%)/giu;
  const all = [...s.matchAll(re)].map((m) => ({ at: m.index, h: +m[1], sep: (m[2] || '').trim().toLowerCase(), min: m[3] ? +m[3] : 0, end: m.index + m[0].length, bare: !m[3] })).filter((x) => x.h <= 24 && x.min < 60 && !dates.some((d) => x.at < d.end && x.end > d.at));
  for (const x of all) {
    const after = s.slice(x.end, x.end + 40), before = s.slice(Math.max(0, x.at - 40), x.at);
    const ap = /^\s*([ap])\.?\s?m\b\.?/iu.exec(after);
    if (ap) { x.ap = ap[1].toLowerCase(); x.end += ap[0].length; }
    const rest = s.slice(x.end, x.end + 40), seat = new RegExp(`^\\s*${SEAT}(?![\\p{L}\\p{M}])`, 'u').exec(rest), oc = /^\s*(?:o'?clock|uhr|heures?|h)(?![\p{L}\p{M}'])/iu.exec(rest);
    x.sa = new RegExp(`(?:^|[^\\p{L}'])${SA}\\s*(?:gaafa\\s+)?$`, 'iu').test(before);
    x.long = x.bare && !x.ap && (new RegExp(`^\\s*(?:ሰዓታት|ሰአታት|hours?|hrs?|horas|stunden)(?![\\p{L}])`, 'iu').test(rest) || (seat || x.sa) && (LASTS.test(rest) || x.h === 24));
    x.maybeLong = x.bare && !x.ap && ((seat && (/(?:^|[^\p{L}])ለ$/u.test(before) || /^\s*በኋላ/u.test(rest.slice(seat[0].length)))) || (x.sa && /^\s*booda/iu.test(rest)));
    if (seat) x.tail = seat[0].length; else if (oc) x.tail = oc[0].length;
    // The part of the day stands right before the time or right after it.
    const near = words(before.replace(new RegExp(`${SA}\\s*$`, 'iu'), '').replace(/(?:^|\s)(?:ከ|በ|ለ|at|a las|à|às|um|من|في|الساعة)\s*$/iu, ' ').replace(/በኋላ\s*$/u, '')), next = words(s.slice(x.end + (x.tail || 0), x.end + 40).replace(/^\s*(?:ላይ|in the|at|de la|du|da|de|في)\s+/iu, ' '));
    x.b = partOf(near.at(-1) || ''); x.a = partOf(next[0] || '');
    // "7 nights" is no time, and "7 at night" is one.
    if (x.a && x.bare && !x.ap && !seat && !oc && /^[a-zà-ÿ-]+$/i.test(next[0]) && !/^(?:ganama|galgala|halkan|barii|waaree)/i.test(next[0]) && !/^\s*(?:in the|at|de la|du|da|de)\s/iu.test(rest)) x.a = undefined;
    x.mark = !!(x.ap || seat || oc || x.sa || x.b || x.a || (x.sep && x.sep !== '.'));
  }
  // "9 to 6 PM", "ከ2 እስከ 11 ሰዓት", and "open 9 to 6": the other end of a range is a time too.
  all.forEach((x, i) => {
    const y = all[i + 1];
    if (!y) return;
    const between = s.slice(x.end, y.at).replace(new RegExp(`^\\s*${SEAT}`, 'u'), ' ').toLowerCase().trim(), join = between.split(/\s+/).filter((w) => !partOf(w) && !['ከ', 'በ', 'ላይ', "sa'aatii", 'the', 'in', 'at'].includes(w)).join(' ');
    if (!new RegExp(`^${TO}$`, 'iu').test(join)) return;
    if (x.long || y.long) return;
    const say = OPEN.test(s) && x.bare && y.bare && !x.mark && !y.mark && x.h >= 1 && y.h >= 1 && !UNIT.test(s.slice(y.end));
    if ((x.mark || y.mark || say) && (x.mark || x.bare || x.sep) && (y.mark || y.bare || y.sep)) { x.mark = y.mark = true; x.to = y; y.from = x; if (x.bare !== y.bare) x.maybeLong = y.maybeLong = false; }
  });
  const taken = new Set();
  for (const x of all) {
    if (!x.mark || x.long) continue;
    // In "2:30 ጠዋት 1:00 ማታ" the word in the middle belongs to the first time.
    if (x.b && taken.has(all[all.indexOf(x) - 1]) && x.a) x.b = null;
    const part = x.b || x.a;
    if (!x.b && x.a) taken.add(x);
    const std = x.ap ? [((x.h % 12) + (x.ap === 'p' ? 12 : 0)) * HOUR + x.min] : x.h > 12 || x.h === 0 ? [(x.h % 24) * HOUR + x.min] : [(x.h % 12) * HOUR + x.min, (x.h % 12) * HOUR + x.min + 720];
    const eth = x.ap || x.h > 12 || x.h === 0 ? [] : [(x.h % 12) * HOUR + x.min + 360, ((x.h % 12) * HOUR + x.min + 1080) % DAY];
    const fit = (list) => (part ? list.filter((m) => inPart(m, part)) : list);
    if (x.ap && x.h > 12) x.ap = '';
    out.push({ at: x.at, end: x.end + (x.tail || 0), raw: s.slice(x.at, x.end).trim(), std: fit(std), eth: fit(eth), any: { std, eth }, said: !!x.ap || x.h > 12 || x.h === 0, ap: !!x.ap, part: !!part, loose: x.bare && !x.ap && !part && !x.to && !x.from, maybeLong: !!x.maybeLong, x });
  }
  // "Until midnight" names a time without a number.
  for (const m of s.matchAll(new RegExp(`(?<![\\p{L}\\p{M}-])((?:ከ|እስከ|በ|ለ)?)(${Object.keys(FIXED).join('|')})(?![\\p{L}\\p{M}-])`, 'giu'))) {
    const at = m.index + m[1].length, end = m.index + m[0].length;
    if (all.some((x) => x.at >= end && /^\s*$/.test(s.slice(end, x.at)))) continue;
    out.push({ at, end, raw: m[2], std: [FIXED[m[2].toLowerCase()]], eth: [], any: { std: [FIXED[m[2].toLowerCase()]], eth: [] }, said: true, ap: true, part: false, loose: false, maybeLong: false, word: true, x: {} });
  }
  out.sort((a, b) => a.at - b.at);
  for (const t of out) { t.to = out.find((o) => o.x === t.x.to); t.from = out.find((o) => o.x === t.x.from); }
  for (const t of out) delete t.x;
  return out;
}

const later = (a, b) => (b - a + DAY) % DAY;
// Works out what the times of one text mean. Returns the minutes, with null for each time that is not certain.
//   clock  'et' or 'std' when it is known which clock is used, '' when it is not
//   both   whether the Ethiopian clock is possible at all here
export function settle(list, { clock = '', both = true } = {}) {
  const pool = list.map((t) => ({ std: t.std, et: both ? t.eth : [] })), got = list.map(() => null), kinds = new Set();
  // A part of the day that fits neither clock, such as "ጠዋት 2:30 PM", is a slip of the pen. The owner has to look at it.
  // The word "midnight" is no sign of which clock the numbers are on.
  list.forEach((t, i) => {
    const c = [...pool[i].std.map((m) => [m, 'std']), ...pool[i].et.map((m) => [m, 'et'])];
    if (c.length === 1 && !t.maybeLong) { got[i] = c[0][0]; if ((t.said || t.part) && !t.word) kinds.add(c[0][1]); }
  });
  const use = kinds.size === 1 ? [...kinds][0] : !both ? 'std' : clock;
  if (!use) return { got, clock: kinds.size ? 'mixed' : '' };
  const left = (i) => (pool[i][use].length ? pool[i][use] : pool[i][use === 'et' ? 'std' : 'et']);
  list.forEach((t, i) => { if (got[i] === null && left(i).length === 1 && !t.maybeLong) got[i] = left(i)[0]; });
  // The other end of a range decides between morning and evening, unless both ends would lie close together.
  const pick = (cands, far) => { const c = [...cands].sort((a, b) => far(a) - far(b)); return c.length && far(c[0]) >= 120 && far(c[0]) > 0 ? c[0] : null; };
  list.forEach((t, i) => {
    if (got[i] !== null || t.maybeLong) return;
    const a = t.from ? got[list.indexOf(t.from)] : null, b = t.to ? got[list.indexOf(t.to)] : null;
    if (a !== null) got[i] = pick(left(i), (m) => later(a, m)); else if (b !== null) got[i] = pick(left(i), (m) => later(m, b));
  });
  return { got, clock: use };
}
// The readings an owner can choose from, most likely first. Each is a full list of minutes. -1 means "a length of time".
export function readings(list, { clock = '', both = true, first = 'et', again = false } = {}) {
  // Asked again: everything that has no AM, PM or 13:00 in it is open once more.
  if (again) { const old = list; list = old.map((t) => (t.said ? { ...t } : { ...t, std: t.any.std, eth: t.any.eth, part: false })); for (const t of list) { t.from = t.from && list[old.indexOf(t.from)]; t.to = t.to && list[old.indexOf(t.to)]; } }
  const base = again ? { got: list.map((t) => (t.said ? t.std[0] : null)), clock: '' } : settle(list, { clock, both }), out = [], seen = new Set();
  if (!base.got.includes(null)) return [];
  const known = base.clock === 'et' || base.clock === 'std' ? [base.clock] : first === 'et' ? ['et', 'std'] : ['std', 'et'];
  const add = (r) => { const k = r.join(); if (!r.includes(undefined) && !r.includes(null) && !seen.has(k)) { seen.add(k); out.push(r); } };
  for (const turn of [0, 720]) for (const c of both ? known : ['std']) {
    const r = [];
    list.forEach((t, i) => {
      if (base.got[i] !== null) { r[i] = base.got[i]; return; }
      const from = c === 'et' && both ? [t.eth, t.any.eth, t.std] : [t.std, t.any.std, t.eth], cands = from.find((x) => x.length) || [];
      const a = t.from ? r[list.indexOf(t.from)] : undefined;
      if (a !== undefined && a >= 0) r[i] = [...cands].sort((x, y) => ((later(a, x) || DAY) < 120 ? DAY : 0) + (later(a, x) || DAY) - ((later(a, y) || DAY) < 120 ? DAY : 0) - (later(a, y) || DAY))[0];
      else { const day = cands.find((m) => m >= 360 && m < 1080) ?? cands[0]; r[i] = turn && cands.length > 1 ? cands.find((m) => m !== day) : day; }
    });
    add(r);
  }
  if (list.some((t, i) => base.got[i] === null && (t.loose || t.maybeLong))) add(list.map((t, i) => (base.got[i] === null && (t.loose || t.maybeLong) ? -1 : base.got[i] ?? out[0]?.[i])));
  return out.slice(0, 5);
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
const SHOWN = /(\d{1,2})(?::(\d{2}))?\s?([AP])\.?M\b\.?/gi;
export const minutesOf = (h, m, ap) => ((+h % 12) + (/p/i.test(ap) ? 12 : 0)) * HOUR + (+m || 0);
// "8:30 AM" becomes "8:30 AM (ከጠዋቱ 2:30)". A word for the part of the day in front of it is taken out, because it stands in the brackets now.
export function bothClocks(text, lang) {
  if (!NAMES[lang]) return text;
  const s = text.replace(lang === 'am' ? /(^|[\s(])(ከ|እስከ|በ|ለ|የ)?(?:ጠዋት|ጠዋቱ|ጧቱ|ረፋዱ|ቀኑ|ምሽት|ምሽቱ|ማታ|ሌሊት|ሌሊቱ|ከሰዓት(?: በኋላ)?)\s+(?=(?:ከ|በ|እስከ)?\d{1,2}(?::\d{2})?\s?[AP]M\b)/giu : /(^|[\s(])()(?:ganama|galgala|halkan|waaree booda|waaree)\s+(?=(?:sa'?aatii\s+)?\d{1,2}(?::\d{2})?\s?[AP]M\b)/giu, (_, a, p) => `${a}${p || ''}${p === 'እስከ' ? ' ' : ''}`);
  return s.replace(SHOWN, (_, h, m, ap) => { const x = minutesOf(h, m, ap); return `${showMinutes(x)} (${ethiopian(x, lang)})`; }).replace(new RegExp(`(\\))\\s*${SEAT}`, 'gu'), '$1');
}
// Takes the second clock out again, before earlier answers are shown to the AI.
export const oneClock = (text) => text.replace(/(\d{1,2}:\d{2} [AP]M) \((?:ከሌሊቱ|ከጠዋቱ|ከቀኑ|ከምሽቱ|halkan|ganama|guyyaa|waaree booda|galgala) \d{1,2}:\d{2}\)/g, '$1');
export const usesEthiopianClock = (text) => new RegExp(`${SEAT}|(?:^|[^\\p{L}'])(?:${SA}|ganama|galgala|halkan)(?![\\p{L}'])|[\\u1200-\\u137f]`, 'iu').test(text);
