// Which day do the hours belong to? "Monday to Friday 8:30 AM to 5:30 PM, Saturday 9 AM to 1 PM" holds 5:30 PM, and still
// Saturday does not end at 5:30 PM. This is plain code that ties each time to its days, in the facts and in the answer, and compares them.
// It says no only when each place where the facts name that time belongs to other days, or to the other end of the day.
import { ALL_WEEK, DAYS, EXCEPT, OPEN, SHUT } from './claims.js';
import { MONTHS } from './calendar.js';

const SHORT = [/\bSun\b/, /\bMon\b/, /\bTues?\b/, /\bWed\b/, /\bThu(?:rs?)?\b/, /\bFri\b/, /\bSat\b/], EVERY = [0, 1, 2, 3, 4, 5, 6];
const WORK = /(?<!\p{L})(?:weekdays?|week days?|working days?|guyyoota hojii|guyyaa hojii)(?!\p{L})|የሥራ ቀና?ት|የስራ ቀና?ት|በሥራ ቀን|በስራ ቀን/iu, END = /(?<!\p{L})(?:weekends?|dhuma torbanii?)(?!\p{L})|የሳምንቱ መጨረሻ|ቅዳሜና እሁድ|ቅዳሜና እሑድ/iu;
const FEAST = /(?<!\p{L})(?:(?:public )?holidays?|guyyaa ayyaanaa|ayyaan\p{L}*)(?!\p{L})|በዓላ?ት?/iu, REST = /(?<!\p{L})(?:(?:the )?(?:other|rest of the) (?:days?|week)|guyyaa (?:biraa|kaan)|guyyoota (?:biraa|kaan))(?!\p{L})|(?:በ)?ሌ(?:ላ|ሎች) ቀና?(?:ት|ን)?|በቀሩት ቀናት|በ?ሌሎቹ? (?:የሥራ |የስራ )?ቀና?ት|(?<!\p{L})other (?:week|working )days?(?!\p{L})/iu;
const DATE = new RegExp(`(?:\\d{1,2} )?(?:${MONTHS.join('|')})(?: \\d{1,2})?(?:,? \\d{4})?`, 'gu'), TIME = /(?<![\d.,:])(\d{1,2})(?::(\d{2}))?\s?([AP])\.?M\b/giu;
const any = (re) => new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
const TO = /^[\s'’]*(?:-|–|—|to|through|till|until|እስከ|hanga|bis|a|à|al|au|até)\s*(?:ዕለተ\s*)?$/iu, AND = /^(?:ና|n|s)?\s*(?:[,፣/&]\s*)?(?:and|or|እና|ወይም|fi|yookiin|y|et|e|und|on)?\s*$/iu;
const minutes = (h, m, p) => (Number(h) % 12) * 60 + Number(m || 0) + (/p/i.test(p) ? 720 : 0);

// The days named in a sentence, in their order. "Monday to Friday" and "Mon, Wed and Fri" are one group.
function daysIn(s) {
  const found = [], put = (re, days, extra) => { for (const m of s.matchAll(any(re))) found.push({ at: m.index, end: m.index + m[0].length, days, ...extra }); };
  put(REST, [], { rest: true, whole: true }); put(END, [6, 0], { whole: true }); put(WORK, [1, 2, 3, 4, 5], { whole: true }); put(ALL_WEEK, EVERY, { whole: true }); put(FEAST, ['feast'], { whole: true });
  for (const m of s.matchAll(DATE)) if (/\d/.test(m[0])) { const n = MONTHS.findIndex((x) => m[0].includes(x)) + 1, d = /(?<!\d)\d{1,2}(?!\d)/.exec(m[0]); if (d) found.push({ at: m.index, end: m.index + m[0].length, days: [`${n}/${d[0]}`], whole: true }); }
  DAYS.forEach((re, i) => { put(re, [i]); put(SHORT[i], [i]); });
  // "Jimaataatti" and "Kibxataa" are the days with an ending.
  for (const x of found) if (!x.whole) x.end += /^[a-z]{0,6}/.exec(s.slice(x.end))[0].length;
  found.sort((a, b) => a.at - b.at || b.end - a.end);
  const out = [];
  for (const x of found) {
    const p = out.at(-1); if (p && x.at < p.end) continue;
    const gap = p ? s.slice(p.end, x.at) : '';
    if (p && !p.whole && !x.whole && TO.test(gap)) { for (let d = (p.days.at(-1) + 1) % 7; d !== x.days[0]; d = (d + 1) % 7) p.days.push(d); p.days.push(x.days[0]); p.end = x.end; continue; }
    if (p && !p.rest && !x.rest && AND.test(gap)) { p.days.push(...x.days); p.end = x.end; continue; }
    // "Every day except Sunday".
    const far = /\d/.test(gap), not = p && ((EXCEPT.test(`${gap.slice(-25)} `) && (far || gap.length < 25)) || (new RegExp(`^\\s*(?:${EXCEPT.source})`, 'iu').test(s.slice(x.end)) && (far || AND.test(gap))));
    // In "every day until 10 PM, except Sunday when we close at 7 PM", Sunday also has hours of its own.
    if (not) { p.days = p.days.filter((d) => !x.days.includes(d)); if (far) out.push({ ...x, days: [...x.days] }); else p.end = x.end; continue; }
    out.push({ ...x, days: [...x.days] });
  }
  return out;
}
const OPENS = /(?:\bopen(?:s|ed|ing)?(?: (?:again|up|the doors?))?(?: (?:at|from))?|\bfrom|\bstarts?(?: (?:at|from))?|(?<![\p{L}])ከ)\s*$/iu, CLOSES = /(?:\bclos(?:e|es|ing)(?: (?:the doors?))?(?: at)?|\buntil|\btill|\bto|እስከ|\bhanga)\s*(?:sa'aatii\s*)?(?:ጠዋቱ?|ቀኑ|ከሰዓት|ምሽቱ?|ማታ|ሌሊቱ?|ganamaa?|galgalaa?|halkan)?\s*$/iu;
const OPENS_A = /ጀምሮ|ከፍ|(?<!\p{L})(?:irraa eega\p{L}*|irraa jalqab\p{L}*|bann\p{L}*|banam\p{L}*)/iu, CLOSES_A = /ዘጋ|(?<!\p{L})cufn\p{L}*|(?<!\p{L})cufam\p{L}*/iu, SIDE = /^\s*(?:በፊት|በኋላ|dura|booda|duratti|booddee)|(?:before|after|by|around)\s*$/iu;
const BREAK = /(?<!\p{L})(?:breaks?|boqonnaa|pausa|pause)(?!\p{L})|እረፍት/iu;
// Each time of a sentence, with the end of the day that it stands for: "o" for opening, "c" for closing.
function timesIn(s) {
  const list = [...s.matchAll(TIME)].map((m) => ({ at: m.index, end: m.index + m[0].length, m: minutes(m[1], m[2], m[3]) }));
  list.forEach((t, i) => {
    const n = list[i + 1], p = list[i - 1], b = s.slice(p ? p.end : 0, t.at), a = s.slice(t.end, n ? n.at : s.length).split(/[,፣]|\s(?:and|እና|fi)\s/u)[0];
    if (n && TO.test(s.slice(t.end, n.at).replace(/sa'aatii/iu, ' '))) { t.role = 'o'; n.role = 'c'; t.to = n; n.from = t; }
    if (t.role || SIDE.test(a) || SIDE.test(b)) return;
    t.role = CLOSES.test(b) ? 'c' : CLOSES_A.test(a) ? 'c' : OPENS.test(b) && !/^ከ/.test(a) ? 'o' : OPENS_A.test(a) ? 'o' : '';
  });
  // "Closed from 12 PM to 2 PM" is a break, and no end of the day.
  for (const t of list) { const from = Math.max(s.lastIndexOf(',', t.at), s.lastIndexOf('፣', t.at)) + 1, to = s.slice(t.end).search(/[,፣]/); const part = s.slice(from, to < 0 ? s.length : t.end + to); if (SHUT.test(part) || BREAK.test(s) || ((t.to || t.from) && /\bclose[sd]?\b|ዘጋ|(?<!\p{L})cuf/iu.test(part))) { t.role = ''; t.shut = true; } }
  return list;
}
// All hours of a text: { m, role, days or null }.
function hours(text) {
  const out = [], named = new Set();
  for (const s of text.split(/(?<![AP]\.?M)[.](?=\s|$)|(?<=[AP]M)\.(?=\s|$)|[!?።;፤\n]/iu)) {
    const T = timesIn(s), D = daysIn(s); for (const d of D) for (const x of d.days) named.add(x);
    // "Every day until 10 PM; except on Sunday."
    if (!T.length && D.length === 1 && EXCEPT.test(s)) for (const x of out) if (x.days?.length > 1) x.days = x.days.filter((d) => !D[0].days.includes(d));
    if (!T.length) continue;
    const at = (t) => ({ before: D.findLast((d) => d.end <= t.at), after: D.find((d) => d.at >= t.end) });
    const first = !D.length || D[0].at < T[0].at, last = D.length && D.at(-1).at > T.at(-1).at;
    // "Open at 8 AM on Monday and close at 4 PM": both are for Monday.
    const both = !first && !last && T.length === 2 && !T[0].to && T[0].role && T[1].role && T[0].role !== T[1].role && D.length === 1;
    for (const t of T) {
      const { before, after } = at(t), d = first ? before : last ? after : both ? D[0] : before;
      out.push({ m: t.m, role: t.role || '', to: t.to?.m, days: d && !d.rest ? d.days : null, rest: !!d?.rest, single: !t.to && !t.from, open: OPEN.test(s) || !!t.to || !!t.from, line: s });
    }
  }
  out.named = named;
  for (const x of out) if (x.rest) x.days = EVERY.filter((d) => !named.has(d));
  return out;
}
const kept = new Map(), ofFact = (s) => { let r = kept.get(s); if (!r) { if (kept.size > 20000) kept.clear(); r = hours(s.replace('\n', '. ')); r.forEach((x) => { x.src = s; }); kept.set(s, r); } return r; };

// The one day that a question asks about, or -1.
const dayAsked = (q) => { const d = DAYS.flatMap((re, i) => (re.test(q) ? [i] : [])); return d.length === 1 ? d[0] : -1; };
// Returns '' or what is wrong with the hours in an answer. "We are open until 10 PM" speaks of Sunday when Sunday was asked about.
export function wrongHours(text, facts, asked = '') {
  const said = hours(text); if (!said.length) return '';
  const day = said.named.size ? -1 : dayAsked(asked); if (day >= 0) for (const x of said) x.days ??= [day];
  // "Every day until 10 PM. On Sunday until 7 PM": what the answer says for one day alone goes before what it says for all of them.
  const apart = (x, d) => said.some((y) => y !== x && y.days?.includes(d) && y.days.length < x.days.length && (y.role === x.role || !y.role || !x.role));
  const have = facts.flatMap(ofFact), dates = new Set(facts.flatMap((f) => [...ofFact(f).named])); if (!have.length) return '';
  for (const x of said) {
    const same = have.filter((f) => f.m === x.m); if (!same.length) continue;
    if (x.to !== undefined && !have.some((f) => f.m === x.m && f.to === x.to) && have.some((f) => f.m === x.to && f.to === x.m)) return 'the opening and closing hours are the wrong way round';
    if (x.single && x.role && same.every((f) => f.role && f.role !== x.role)) return 'the opening and closing hours are the wrong way round';
    if (!x.days?.length || x.rest) continue;
    for (const d of x.days) {
      if (typeof d === 'string' && !dates.has(d)) continue;
      if (apart(x, d)) continue;
      const good = same.some((f) => {
        if (f.days && !f.days.includes(d)) return false;
        // "Open 6 AM to 9 PM, on Sunday from 8 AM to 1 PM": what is said for Sunday alone goes before what is said for all days.
        return !have.some((g) => g.src === f.src && g !== f && g.days?.includes(d) && g.m !== f.m && g.role && g.role === f.role && (f.days ? g.days.length < f.days.length : g.line === f.line || f.open));
      });
      if (!good) return 'those hours are for another day';
    }
  }
  return '';
}
