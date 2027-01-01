// Dates in facts and answers. Ethiopia has its own calendar: Tahsas 29 is January 7, and the year is 7 or 8 lower.
// As with times, plain code turns one calendar into the other. A date is kept as { y, m, d } of the international calendar.
const DAY = 86400000;
const utc = (y, m, d) => Date.UTC(y, m - 1, d);
const jdn = (y, m, d) => Math.floor(utc(y, m, d) / DAY) + 2440588;
const from = (j) => { const x = new Date((j - 2440588) * DAY); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }; };
export const toWorld = (y, m, d) => from(1724221 + 365 * (y - 1) + Math.floor(y / 4) + 30 * (m - 1) + d - 1);
export function toEthiopian({ y, m, d }) {
  const n = jdn(y, m, d) - 1724221, cycle = Math.floor(n / 1461), r = n % 1461, year = r < 730 ? Math.floor(r / 365) : r < 1096 ? 2 : 3, day = r - [0, 365, 730, 1096][year];
  return { y: 4 * cycle + year + 1, m: Math.floor(day / 30) + 1, d: (day % 30) + 1 };
}
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const isDate = ({ y, m, d }) => m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m);
const isEthiopian = (y, m, d) => m >= 1 && m <= 13 && d >= 1 && d <= (m === 13 ? (y % 4 === 3 ? 6 : 5) : 30);
export const dateText = ({ y, m, d }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export const readDate = (s) => { const x = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return x ? { y: +x[1], m: +x[2], d: +x[3] } : null; };
export const dayNumber = (x) => jdn(x.y, x.m, x.d);
export const dayOf = (ms) => { const x = new Date(ms); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }; };

// ---- The names of the months
const am = ['መስከረም', 'ጥቅምት|ጥቅምቲ', 'ኅዳር|ህዳር|ሕዳር|ኀዳር', 'ታኅሣሥ|ታህሳስ|ታህሣሥ|ታሕሳስ|ታኅሳስ|ታሕሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ|ሚያዚያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ|ሀምሌ|ኃምሌ|ሓምሌ', 'ነሐሴ|ነሀሴ|ነሃሴ', 'ጳጉሜን|ጳጉሜ|ጷጉሜን|ጷጉሜ'];
const latin = ['meskerem', 'tikimt|tikemt|tekemt', 'hidar', 'tahsas|tahisas', 'tir|ter', 'yekatit', 'megabit', 'miyazya|miazia|miyazia', 'ginbot|genbot', 'sene', 'hamle', 'nehase|nehasse', 'pagume|pagumen'];
// Afaan Oromo uses the same names for both calendars. The first one here is January, and September is the first month in Ethiopia.
const om = ['amajjii', 'guraandhala|gurraandhala', 'bitooteessa|bitootessa', 'eebila|ebla|elba', 'caamsaa|caamsa', 'waxabajjii', 'adooleessa|adoolessa', 'hagayya', 'fuulbaana|fulbaana', 'onkololeessa', 'sadaasa', 'muddee'], omNew = 'qaammee|qaam\'ee|pagumee';
const world = {
  en: ['january|jan', 'february|feb', 'march|mar', 'april|apr', 'may', 'june|jun', 'july|jul', 'august|aug', 'september|sept|sep', 'october|oct', 'november|nov', 'december|dec'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre|setiembre', 'octubre', 'noviembre', 'diciembre'],
  fr: ['janvier', 'février|fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août|aout', 'septembre', 'octobre', 'novembre', 'décembre|decembre'],
  pt: ['janeiro', 'fevereiro', 'março|marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  de: ['januar|jänner', 'februar', 'märz|maerz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'],
  ar: ['يناير|كانون الثاني', 'فبراير|شباط', 'مارس|آذار', 'أبريل|ابريل|إبريل|نيسان', 'مايو|أيار', 'يونيو|حزيران', 'يوليو|تموز', 'أغسطس|اغسطس|آب', 'سبتمبر|أيلول', 'أكتوبر|اكتوبر|تشرين الأول', 'نوفمبر|تشرين الثاني', 'ديسمبر|كانون الأول'],
  am: ['ጃንዩወሪ|ጃንዋሪ|ጃንዩዋሪ|ጃኑዋሪ', 'ፌብሩወሪ|ፌብሩዋሪ|ፌብሯሪ|ፌብርዋሪ', 'ማርች', 'ኤፕሪል|ኤፕረል|ኤፕሪን', 'ሜይ', 'ጁን', 'ጁላይ|ጁላዪ', 'ኦገስት|ኦጋስት', 'ሴፕቴምበር|ሴፕቴምበረ|ሴብቴምበር', 'ኦክቶበር|ኦክተውበር', 'ኖቬምበር|ኖቨምበር', 'ዲሴምበር|ዲሰምበር'],
};
const NAME = new Map();
const put = (names, kind) => names.forEach((x, i) => x.split('|').forEach((w) => { if (!NAME.has(w)) NAME.set(w, { kind, m: i + 1 }); }));
put(am, 'et'); put(latin, 'et'); put(om, 'om'); for (const list of Object.values(world)) put(list, 'world');
for (const w of omNew.split('|')) NAME.set(w, { kind: 'et', m: 13 });
const MONTH = [...NAME.keys()].sort((a, b) => b.length - a.length).join('|');
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const showDate = (x, year = true) => `${MONTHS[x.m - 1]} ${x.d}${year ? `, ${x.y}` : ''}`;

const JOIN = '\\s*(?:-|–|—|to|until|and|&|እስከ|እና|hanga|fi|bis|und|au|et|al|a|y|até|e|إلى|حتى|و)\\s*';
const D = '(\\d{1,2})(?:st|nd|rd|th|er|º|°|\\.)?(?!\\d|[.,:]\\d|\\s?%)', Y = '(?:\\s*(?:ቀን)?,?\\s*(?:de |del |bara )?(\\d{4})(?!\\d))?';
const ERA = '(?:\\s*(ዓ\\.?\\s?ም\\.?|ዓመተ ምህረት|እ\\.?\\s?ኤ\\.?\\s?አ\\.?|E\\.?C\\.?(?![\\p{L}])|G\\.?C\\.?(?![\\p{L}])|A\\.?L\\.?I\\.?(?![\\p{L}])|A\\.?L\\.?[AF]\\.?(?![\\p{L}])))?';
const PRE = '(?<![\\p{L}\\p{M}])((?:ከ|እስከ|በ|ለ|የ)?)', NOT = '(?![\\p{L}\\p{M}])';
const dayFirst = new RegExp(`(?<![\\d.,:/-])${D}(?:${JOIN}${D})?\\s*(?:of |de |del |من )?(?<n>${MONTH})${NOT}\\.?${Y}${ERA}`, 'giu'), monthFirst = new RegExp(`${PRE}(?<n>${MONTH})${NOT}\\.?\\s*(?:ቀን\\s*)?${D}(?:${JOIN}${D}(?!\\s*(?:${MONTH})))?${Y}${ERA}`, 'giu'), iso = /(?<![\d/-])(\d{4})-(\d{2})-(\d{2})(?![\d/-])/g;

// "ታህሳስ 28፣ 29 እና 30" and "Meskerem 1, 17": more than one day after an Ethiopian month.
const etList = new RegExp(`${PRE}(?<n>${[...NAME].filter(([, v]) => v.kind === 'et').map(([k]) => k).sort((a, b) => b.length - a.length).join('|')})${NOT}\\.?\\s*(?:ቀን\\s*)?(\\d{1,2}(?:\\s*[,፣]\\s*\\d{1,2}(?!\\d|[.,:]\\d|\\s?(?:%|[ap]\\.?m|ሰዓት|ብር|birr|:)))+(?:${JOIN}\\d{1,2}(?!\\d|:))?)${Y}${ERA}`, 'giu');
// How several days are joined: "1 and 17" are two days, and "1 to 17" is a time in between.
const TWO = /(?:and|&|እና|fi|und|et|y|e|و|[,፣])\s*\d{1,2}(?!\d)/iu;
export const joinDays = (days, t, lang = '') => { const [and, to] = lang === 'am' ? [' እና ', ' እስከ '] : lang === 'om' ? [' fi ', ' hanga '] : [' and ', ' to ']; return t.list ? [days.slice(0, -1).join(', '), days.at(-1)].filter(Boolean).join(and) : days.join(to); };
// Finds each date with a day in it. `kind` is 'world', 'et', or 'om' when the name alone doesn't say which calendar it is.
//   et     whether Ethiopian months can stand here. Outside Ethiopia "12 ter rue de la Paix" is an address
//   zone   the shop's time zone. In America 7/1 is July 1, and nearly everywhere else January 7, so there such a date is left as it is
export function readDates(text, { et = true, zone = '' } = {}) {
  const out = [], free = (a, b) => !out.some((x) => a < x.end && b > x.at);
  const push = (m, d1, d2, y, era, at, end, raw) => {
    const n = NAME.get(m.toLowerCase());
    // "You may 3 times" holds no date.
    if (!n || !free(at, end) || (!et && n.kind === 'et' && /^(?:ter|tir|sene|hidar|hamle)$/i.test(m)) || (/^(?:may|march|mar|ter|tir|sene|et|jan|dec)$/.test(m) && raw.startsWith(m))) return;
    const e = (era || '').replace(/[.\s]/g, '').toUpperCase(), kind = /^(?:ዓም|ዓመተምህረት|EC|ALI)$/.test(e) && n.kind !== 'world' ? 'et' : /^(?:እኤአ|GC|ALA|ALF)$/.test(e) ? (n.kind === 'et' ? 'odd' : 'world') : n.kind;
    out.push({ at, end, raw, m: n.m, kind, name: n.kind, days: Array.isArray(d1) ? d1 : [+d1, ...(d2 ? [+d2] : [])], list: Array.isArray(d1) || (!!d2 && TWO.test(raw)), y: y ? +y : null });
  };
  if (et) for (const m of text.matchAll(etList)) push(m[2], m[3].match(/\d{1,2}/g).map(Number), null, m[4], m[5], m.index + (m[1] || '').length, m.index + m[0].length, m[0].slice((m[1] || '').length).trim());
  for (const m of text.matchAll(monthFirst)) { const g = m.slice(1); push(g[1], g[2], g[3], g[4], g[5], m.index + (g[0] || '').length, m.index + m[0].length, m[0].slice((g[0] || '').length).trim()); }
  for (const m of text.matchAll(dayFirst)) { const g = m.slice(1); push(g[2], g[0], g[1], g[3], g[4], m.index, m.index + m[0].length, m[0].trim()); }
  for (const m of text.matchAll(iso)) if (free(m.index, m.index + 10) && isDate({ y: +m[1], m: +m[2], d: +m[3] })) out.push({ at: m.index, end: m.index + 10, raw: m[0], m: +m[2], kind: 'world', name: 'world', days: [+m[3]], y: +m[1], iso: true });
  // Dates in numbers alone: 29/04/2019, 07.01.2027, and in German "am 3.10.".
  if (!/^(?:America|US)\//.test(zone)) for (const m of text.matchAll(NUMERIC)) {
    let [d, mo] = [+m[1], +m[2]]; if (mo > 12 && d <= 12) [d, mo] = [mo, d];
    const end = m.index + m[0].length, e = (m[4] || '').replace(/[.\s]/g, '').toUpperCase(), y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    if (free(m.index, end) && mo >= 1 && mo <= 13 && d >= 1 && d <= 31 && y > 1900 && y < 2100) out.push({ at: m.index, end, raw: m[0], m: mo, kind: /^(?:ዓም|EC|ALI)$/.test(e) ? 'et' : /^(?:እኤአ|GC|ALA|ALF)$/.test(e) || !et ? 'world' : 'num', name: 'num', days: [d], y });
  }
  for (const m of text.matchAll(/geschlossen|geöffnet|uhr|feiertag|ferien|urlaub|offen/iu.test(text) ? /(?<![\d.,€$])(\d{1,2})\.\s?(\d{1,2})\.(?!\d)/giu : /(?<=\b(?:am|ab|bis|vom|zum|den|dem|und)\s)(\d{1,2})\.\s?(\d{1,2})\.(?!\d)/giu)) if (free(m.index, m.index + m[0].length) && isDate({ y: 2024, m: +m[2], d: +m[1] })) out.push({ at: m.index, end: m.index + m[0].length, raw: m[0], m: +m[2], kind: 'world', name: 'num', days: [+m[1]], y: null });
  for (const x of out) if (!x.y) {
    // "Since Tikimt 10" lies behind us. "ከጥቅምት 10 ጀምሮ" can be either.
    const b = text.slice(Math.max(0, x.at - 40), x.at), a = text.slice(x.end, x.end + 30);
    x.when = /\b(?:since|opened|moved|started|founded|launched|depuis|desde|seit|ouvert|abierto|eröffnet)\b[^.!?\n]*$/iu.test(b) && !/\b(?:will|closed|sale|offer)\b/i.test(b) ? 'past' : /^\s*(?:ቀን\s*)?(?:ጀምሮ|irraa|ከፍተናል|ተከፍቷል|ተከፈተ|banne|jalqab)/iu.test(a) ? 'either' : '';
  }
  return out.sort((a, b) => a.at - b.at);
}
const NUMERIC = new RegExp(`(?<![\\d/.,-])(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4}|(?<=\\/)\\d{2}(?![\\d.]))(?![\\d/-]|[.,]\\d)${ERA}`, 'giu');
// The same day of the year that lies nearest: from a month ago to eleven months ahead.
const nearest = (make, base, back = 31) => {
  const b = dayNumber(base), c = [-1, 0, 1].map((k) => make(k)).filter(Boolean).map((x) => [x, dayNumber(x) - b]).filter(([, n]) => n >= -back && n < 366 - back);
  return c.length ? c.sort((p, q) => p[1] - q[1])[0][0] : null;
};
// What a date means in one calendar, or null when there is no such day. `base` is the day on which the text was written.
function meanings(t, cal, base, past = t.when === 'past') {
  const e = toEthiopian(base), back = past ? 365 : 31;
  return t.days.map((d) => {
    if (cal === 'et') {
      const m = t.name === 'om' ? ((t.m + 3) % 12) + 1 : t.m, at = (y) => (isEthiopian(y, m, d) ? toWorld(y, m, d) : null);
      return t.y ? at(t.y) : nearest((k) => at(e.y + k), base, back);
    }
    const at = (y) => { const x = { y, m: t.m, d }; return isDate(x) ? x : null; };
    return t.y ? at(t.y) : nearest((k) => at(base.y + k), base, back);
  });
}
// Works out each date. Null for one that could be of either calendar, or that is no real day.
const twoYears = (t, base) => ['et', 'world'].some((cal) => { if (t.kind === 'et' && cal === 'world') return false; const a = meanings(t, cal, base, true)[0], b = meanings(t, cal, base, false)[0]; return a && b && a.y !== b.y && dayNumber(base) - dayNumber(a) < 240; });
export function settleDates(list, base, calendar = '') {
  let use = calendar;
  const far = (t, cal) => { const x = meanings(t, cal, base)[0]; return x ? Math.abs(dayNumber(x) - dayNumber(base)) : Infinity; };
  const kindOf = (t) => {
    if (t.kind === 'world') return 'world';
    // "From Tikimt 10", written two months later: it began already, or it begins next year. Only the owner knows.
    if (t.when === 'either' && t.kind !== 'world' && !t.y && twoYears(t, base)) return '';
    // "ጥር 10 ቀን 2027" can only be the other calendar, written with an Ethiopian name. The owner has to say it.
    if (t.kind === 'et') return t.y && far(t, 'et') > 1500 ? '' : 'et';
    if (t.kind === 'odd') return '';
    if (t.y) { const a = far(t, 'et') < 1500, b = far(t, 'world') < 1500; if (a !== b) return a ? 'et' : 'world'; }
    return '';
  };
  const kinds = list.map(kindOf);
  for (const k of ['et', 'world']) if (kinds.includes(k) && !kinds.includes(k === 'et' ? 'world' : 'et')) use = k;
  return list.map((t, i) => { const k = kinds[i] || (['om', 'num'].includes(t.kind) && !(t.when === 'either' && twoYears(t, base)) ? use : ''), r = k ? meanings(t, k, base) : []; return r.length && !r.includes(null) ? r.map(dateText) : null; });
}
export function dateReadings(list, base, calendar = '') {
  const got = settleDates(list, base, calendar);
  if (!got.includes(null)) return [];
  const out = [], seen = new Set();
  for (const past of list.some((t, i) => !got[i] && t.when === 'either') ? [true, false] : [undefined]) for (const cal of list.some((t, i) => !got[i] && t.kind === 'et' && !t.y) ? ['et'] : ['et', 'world']) {
    const r = list.map((t, i) => got[i] || (t.kind === 'world' ? null : meanings(t.name === 'et' && cal === 'world' ? { ...t, m: t.m <= 4 ? t.m + 8 : t.m - 4 } : t, cal, base, past)));
    if (r.some((x) => !x || x.includes(null))) continue;
    const v = r.map((x) => x.map((y) => (typeof y === 'string' ? y : dateText(y)))), k = JSON.stringify(v);
    if (!seen.has(k)) { seen.add(k); out.push(v); }
  }
  return out;
}
export function rewriteDates(text, list, got, unclear) {
  let out = '', at = 0;
  list.forEach((t, i) => {
    const days = got[i]?.map(readDate);
    out += text.slice(at, t.at);
    out += !days ? unclear : t.name === 'world' ? text.slice(t.at, t.end) : joinDays(days.map((x) => showDate(x)), t, /[\u1200-\u137f]/.test(t.raw) ? 'am' : t.name === 'om' ? 'om' : '') + (/\s$/.test(text.slice(t.at, t.end)) ? ' ' : '');
    at = t.end;
  });
  return out + text.slice(at);
}

// ---- Writing
export const AM_SHOW = ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'], OM_SHOW = ['Fuulbaana', 'Onkololeessa', 'Sadaasa', 'Muddee', 'Amajjii', 'Guraandhala', 'Bitootessa', 'Ebla', 'Caamsaa', 'Waxabajjii', 'Adooleessa', 'Hagayya', 'Qaammee'];
export function ethiopianDate(x, lang) { const e = toEthiopian(x); return `${(lang === 'am' ? AM_SHOW : OM_SHOW)[e.m - 1]} ${e.d}${lang === 'om' ? ' A.L.I' : ''}`; }
const SHOWN = new RegExp(`\\b(${MONTHS.join('|')}) (\\d{1,2})(?:, (\\d{4}))?(?! \\()`, 'g');
// "January 7, 2027" becomes "January 7, 2027 (ታኅሣሥ 29)". `known` are the dates of the facts, which say the year when the text doesn't.
export const bothCalendars = (text, lang, known = []) => (lang !== 'am' && lang !== 'om' ? text : text.replace(SHOWN, (all, n, d, y) => {
  const m = MONTHS.indexOf(n) + 1, x = y ? { y: +y, m, d: +d } : known.find((k) => k.m === m && k.d === +d);
  return x && isDate(x) ? `${all} (${ethiopianDate(x, lang)})` : all;
}));
export const oneCalendar = (text) => text.replace(new RegExp(`(\\b(?:${MONTHS.join('|')}) \\d{1,2}(?:, \\d{4})?) \\((?:${[...AM_SHOW, ...OM_SHOW].join('|')}) \\d{1,2}(?: A\\.L\\.I)?\\)`, 'g'), '$1');

// ---- Years and months without a day
// "ከ2008 ዓ.ም ጀምሮ" is 2015 or 2016 for everybody else. Customers who read Amharic or Afaan Oromo get the first year back.
const YEAR = new RegExp(`(?<![\\d/.,-])(\\d{4})\\s*(?:ዓ\\.?\\s?ም\\.?|ዓመተ ምህረት|E\\.?C\\.?(?![\\p{L}])|A\\.?L\\.?I\\.?(?![\\p{L}]))`, 'giu');
export const worldYears = (s) => s.replace(YEAR, (_, y) => `${+y + 7}/${+y + 8}`);
export const localYears = (s, lang) => (lang !== 'am' && lang !== 'om' ? s : s.replace(/(?<![\d/.,-])(20\d\d|19\d\d)\/(20\d\d|19\d\d)(?![\d/])/g, (all, a, b) => (+b === +a + 1 ? `${+a - 7} ${lang === 'am' ? 'ዓ.ም.' : 'A.L.I'}` : all)));
// The months that a text names, as numbers of the international calendar. An Ethiopian month lies in two of them.
const UNSURE = /^(?:may|march|mar|mars|marco|março|mai|maio|sene|tir|ter|jan|dec|abril|hidar|marzo|august|ኤፕሪን|جيد)$/i, ANY_MONTH = new RegExp(`${PRE}(${MONTH})(?:ii?|tti|n|ን)?${NOT}`, 'giu');
export function monthsIn(text, et = true) {
  const out = new Set();
  for (const m of text.matchAll(ANY_MONTH)) {
    const n = NAME.get(m[2].toLowerCase()); if (!n) continue;
    if (UNSURE.test(m[2]) && !/^(?:May|August|March)$/.test(m[2])) { if (et || !/^(?:sene|tir|ter|hidar)$/i.test(m[2])) out.unsure = true; continue; }
    if (n.kind !== 'et') out.add(n.m);
    if (n.kind !== 'world') { const k = n.kind === 'om' ? ((n.m + 3) % 12) + 1 : n.m; if (k === 13) out.add(9); else { out.add(((k + 7) % 12) + 1); out.add(((k + 8) % 12) + 1); } }
  }
  return out;
}
// The months that a text names with no day, "in August", as numbers from 1 to 12. An Ethiopian month begins in one of ours and ends in the next, so it stands
// for both. Names of three letters, such as "may" and "ter", are words of their own too and do not count.
const NAMED_MONTH = new RegExp(`(?<![\\p{L}\\p{M}])(?:ከ|እስከ|በ|ለ|የ)?(${[...NAME.keys()].filter((w) => w.length > 3 || /[\u1200-\u137f]/.test(w)).sort((a, b) => b.length - a.length).join('|')})(?:ን|ም|tti|itti|n|s)?(?![\\p{L}\\p{M}])`, 'giu');
export const monthsNamed = (text) => new Set([...text.matchAll(NAMED_MONTH)].flatMap((m) => { const { kind, m: n } = NAME.get(m[1].toLowerCase()), first = kind === 'et' ? Math.min(n, 12) + 8 : n; return (kind === 'world' ? [first] : [first, first + 1]).map((x) => ((x - 1) % 12) + 1); }));
