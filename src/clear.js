// Facts in a clear form. The owner's own words stay as they are. What the AI reads, and what answers are checked against, has every time
// written as "8:30 AM" and every date as "January 7, 2027". What a time or a date means is kept with the fact, in minutes and in days.
import { T, listed, pageLang } from './i18n.js';
import { bothClocks, even, mayBe, ethiopian, oneClock, readTimes, readings, spokenHours, rewrite, settle, showMinutes, usesEthiopianClock } from './clock.js';
import { fullNumbers } from './money.js';
import { MONTHS, bothCalendars, joinDays, localYears, monthsIn, worldYears, dateReadings, dateText, dayOf, ethiopianDate, oneCalendar, readDate, readDates, rewriteDates, settleDates, showDate, toEthiopian } from './calendar.js';

const ZONES = new Set(['Africa/Addis_Ababa', 'Africa/Asmara', 'Africa/Asmera']);
const inEthiopia = (shop) => ZONES.has(shop?.timezone);
// The same owner may write Amharic facts on one clock and English ones on the other. So what they chose is kept for each way of writing.
const writing = (s) => (/[\u1200-\u137f]/.test(s) ? 'am' : usesEthiopianClock(s) ? 'om' : 'other');
const clockOf = (shop, s) => new RegExp(`${writing(s)}=(et|std)`).exec(shop?.clock || '')?.[1] || '';
export const withClock = (shop, s, clock) => [...(shop.clock || '').split(' ').filter((x) => x && !x.startsWith(`${writing(s)}=`)), `${writing(s)}=${clock}`].join(' ');
const OPENING = /\b(?:open|opening|hours|öffnungszeiten|geöffnet|horario|horaires?|horário|abiert\w+|ouvert\w*|abert\w+)\b|ክፍት|እንከፍታለን|የሥራ ሰዓት|የስራ ሰዓት|banaa|مفتوح/iu, REST = /\b(?:lunch|break|happy)\b|ምሳ|እረፍት/iu;
const opening = (s) => OPENING.test(s) && !REST.test(s);
const NOT_CLEAR = '[the shop has not said which time this is]';
// "8:30 AM to 7:00 PM (2:30 to 1:00 local time)" says the same hours on both clocks. The ones in brackets are left away when they are six hours from the others,
// and nobody has to be asked which time they are.
const HM = '(\\d{1,2})(?::(\\d{2}))?', TO = '\\s*(?:to|until|till|-|–|—|hanga|እስከ)\\s*', BOTH = new RegExp(`${HM} ?[AP]M(?:${TO}${HM} ?[AP]M)?(\\s*\\(\\s*(?:\\p{L}{3,}\\s+)?${HM}(?:${TO}${HM})?(?:\\s*(?:(?:in |on )?(?:the )?(?:local|ethiopian|habesha|ethiopia|ethio)(?: (?:time|clock))?|local|sa'aatii (?:habashaa|itoophiyaa)|በኢትዮጵያ(?: ሰዓት)?|በሀገር ውስጥ ሰዓት))?\\s*\\))`, 'giu');
const six = (h, m, e, n) => (+h + 6) % 12 === +e % 12 && (m || '00') === (n || '00');
const oneOfBoth = (s) => s.replace(BOTH, (all, h, m, h2, m2, tail, e, n, e2, n2) => (six(h, m, e, n) && (h2 === undefined ? e2 === undefined : e2 !== undefined && six(h2, m2, e2, n2)) ? all.slice(0, -tail.length) : all));
const parse = (s) => { try { return JSON.parse(s) || null; } catch { return null; } };
const kept = new Map();

// Reads one fact. `open` is true when the owner still has to say what a time or a date means.
export function clearFact(f, shop = {}) {
  const key = `${f.id}|${f.updated_at || 0}|${f.clear || ''}|${shop.clock || ''}|${shop.calendar || ''}|${shop.timezone || ''}|${f.topic}|${f.body}`, old = kept.get(key);
  if (old) return old;
  // The subject is read together with the text below it. A subject that is a customer's question says nothing, so it is left alone.
  const head = f.topic && !/[?？፧؟]/.test(f.topic) ? `${f.topic}\n` : '', all = head + f.body;
  const both = inEthiopia(shop) || usesEthiopianClock(all), body = oneOfBoth(even(all)), base = dayOf(f.updated_at || Date.now()), saved = parse(f.clear), clock = clockOf(shop, all), open = opening(all);
  const times = readTimes(body, { et: both }), dates = readDates(body, { et: both, zone: shop.timezone || '' }), same = saved && saved.raw === rawOf(times, dates);
  let minutes = settle(times, { clock, both, opening: open }).got, days = settleDates(dates, base, shop.calendar || '');
  if (same) { minutes = saved.times?.length === times.length ? saved.times : minutes; days = saved.dates?.length === dates.length ? saved.dates : days; }
  // Outside Ethiopia, "open 9:00 to 5:00" is left as it is. There is only one clock it can mean. `may` holds what an answer can say for it.
  const waits = both && minutes.includes(null), dayWaits = days.includes(null), may = both ? [] : mayBe(times, minutes).flat().filter((m) => m >= 0);
  let text = /[^\u0000-\u024f]/.test(all) || times.length || dates.length ? body : all;
  // Both kinds are replaced from the end of the text to its start, so no place moves.
  const parts = [...times.map((t, i) => ({ t, at: t.at, v: minutes[i], time: true })), ...dates.map((t, i) => ({ t, at: t.at, v: days[i] }))].sort((a, b) => b.at - a.at);
  for (const p of parts) text = p.time ? (p.v === null && !both ? text : rewrite(text, [p.t], [p.v], NOT_CLEAR)) : rewriteDates(text, [p.t], [p.v], NOT_CLEAR);
  text = worldYears(fullNumbers(text));
  const cut = head ? text.indexOf('\n') : -1;
  const r = { id: f.id, topic: head ? text.slice(0, cut) : f.topic, body: text.slice(cut + 1), asks: { times, dates, both, zone: shop.timezone || '', first: writing(all) === 'other' ? 'std' : 'et', base, clock, open }, minutes, may, days, open: waits || dayWaits, waits, dayWaits, clear: true };
  if (kept.size > 20000) kept.clear();
  kept.set(key, r);
  return r;
}
const rawOf = (times, dates) => [...times.map((t) => t.raw.toLowerCase()), '|', ...dates.map((d) => d.raw.toLowerCase())].join(' ');
// What is saved with the fact.
export const keep = (c, minutes = c.minutes, days = c.days) => JSON.stringify({ raw: rawOf(c.asks.times, c.asks.dates), times: minutes, dates: days });

// The choices for the owner, each with what a customer would be told.
export function choices(f, shop = {}, again = false) {
  const c = clearFact(f, shop);
  if (!c.open && !(again && c.asks.times.some((t) => !t.said))) return [];
  const { times, dates, both, first, base, clock, open } = c.asks, out = [];
  const ts = c.waits || (again && !c.dayWaits) ? readings(times, { clock, both, first, again, opening: open }) : [c.minutes], ds = c.dayWaits ? dateReadings(dates, base, shop.calendar || '') : [c.days];
  for (const m of ts) for (const d of ds.length ? ds : [c.days]) {
    if (m.includes(null) && both || d.includes(null)) continue;
    const changed = times.map((t, i) => (c.minutes[i] === null || (again && !t.said) ? i : -1)).filter((i) => i >= 0);
    const used = changed.length && m[changed[0]] >= 0 ? (times[changed[0]].any.eth.includes(m[changed[0]]) && !times[changed[0]].any.std.includes(m[changed[0]]) ? 'et' : 'std') : '';
    const cal = c.dayWaits ? (d.some((x, i) => c.days[i] === null && x[0] && inEthiopian(dates[i], x[0])) ? 'et' : 'world') : '';
    out.push({ minutes: m, days: d, clock: used, calendar: cal, says: changed.length && !c.dayWaits && changed.every((i) => m[i] === -1) ? T('This is not a time of day') : says(m, d, times, dates, both) });
  }
  return out.slice(0, 8);
}
const inEthiopian = (t, day) => { const e = toEthiopian(readDate(day)); return e.d === t.days[0]; };
// "8:30 AM (ከጠዋቱ 2:30) to 7:00 PM (ከምሽቱ 1:00)", for the owner's eyes.
export function says(minutes, days, times, dates, both = true) {
  const parts = [], mine = pageLang() === 'om' ? 'om' : 'am';
  times.forEach((t, i) => { if (minutes[i] !== null) parts.push({ at: t.at, text: minutes[i] === -1 ? T`${t.raw} is not a time of day` : `${showMinutes(minutes[i])}${both ? ` (${ethiopian(minutes[i], mine)})` : ''}`, to: !!t.from && minutes[i] !== -1 }); });
  dates.forEach((t, i) => { if (days[i]) parts.push({ at: t.at, text: days[i].map((d) => `${showDate(readDate(d))}${both ? ` (${ethiopianDate(readDate(d), mine)})` : ''}`).reduce((all, x, k, l) => (k ? all : joinDays(l, t)), '') }); });
  const said = [];
  for (const p of parts.sort((a, b) => a.at - b.at)) if (p.to && said.length) said.push(T`${said.pop()} to ${p.text}`); else said.push(p.text);
  return listed(said);
}
export const factSays = (f, shop) => { const c = clearFact(f, shop); const { both, times, dates } = c.asks, read = both || dates.some((d) => d.name !== 'world') || times.some((t, i) => !t.ap && c.minutes[i] !== null); return read ? says(c.minutes, c.days, times, dates, both) : ''; };

// ---- Answers
// In Amharic and Afaan Oromo a bare "8:30" can be read on two clocks. So each time in an answer is matched with a time of the facts and
// written out, or the answer is stopped. Dates are matched in every language.
export function clearAnswer(text, lang, facts) {
  const local = lang === 'am' || lang === 'om', et = facts.some((f) => f.asks.both), have = [...new Set(facts.flatMap((f) => [...f.minutes.filter((m) => m !== null && m >= 0), ...f.may]))], known = facts.flatMap((f) => f.days.flatMap((d) => d || [])).map(readDate);
  let s = local ? even(oneCalendar(oneClock(text))) : text;
  if (s.includes('has not said which')) return { bad: 'a time that the shop still has to make clear' };
  const dates = readDates(local ? s : even(text), { et: local || et, zone: facts[0]?.asks.zone });
  const got = [];
  for (const d of dates) {
    if (!known.length) break;
    const hit = d.days.map((n) => known.filter((k) => {
      const e = toEthiopian(k), w = k.m === d.m && k.d === n && (!d.y || d.y === k.y), et = e.m === (d.name === 'om' ? ((d.m + 3) % 12) + 1 : d.m) && e.d === n && (!d.y || d.y === e.y);
      return d.kind === 'world' ? w : d.kind === 'et' ? et : d.kind === 'om' || d.kind === 'num' ? w || et : false;
    }));
    const one = hit.map((h) => new Set(h.map(dateText)));
    if (one.some((h) => h.size !== 1)) return { bad: one.some((h) => !h.size) ? `date not in the facts: ${d.raw}` : `it is not clear which date this is: ${d.raw}` };
    got.push(one.map((h) => [...h][0]));
  }
  // A month that the facts don't name: "closed in July" for a fact about Pagume.
  const months = monthsIn(even(facts.map((f) => `${f.topic}\n${f.body}`).join('\n')), et), other = [...monthsIn(readDates(even(text), { et: local || et }).reduceRight((t, d) => `${t.slice(0, d.at)} ¦ ${t.slice(d.end)}`, even(text)), local || et)].filter((m) => !months.has(m));
  if (months.size && !months.unsure && other.length) return { bad: 'a month that is not in the facts' };
  if (!local) {
    // The times and dates that were matched are written in the clear form for the checks that follow. The customer sees them as they were.
    let check = s; const swaps = [];
    // Midnight, noon and words such as "de la noche" are times too. Each one that is certain has to stand in the facts.
    const e = spokenHours(even(text)), list = readTimes(e, { et: false, strict: true }), got1 = settle(list, { both: false, opening: OPENING.test(e) }).got;
    const told = facts.map((f) => `${f.topic}\n${f.body}`).join('\n');
    for (const [i, t] of list.entries()) if (got1[i] === null ? !t.loose && !t.maybeLong && !t.std.some((m) => have.includes(m)) && !told.includes(t.raw) : (t.word || t.named || t.part || t.said) && !have.includes(got1[i]) && !facts.some((f) => rawTimes(f).includes(t.raw.toLowerCase()))) return { bad: `time not in the facts: ${t.raw}` };
    list.forEach((t, i) => { const m = got1[i] !== null && have.includes(got1[i]) ? got1[i] : [...new Set(t.std.filter((x) => have.includes(x)))]; const v = Array.isArray(m) ? (m.length === 1 ? m[0] : null) : m; if (v !== null && !t.word) swaps.push([t.at, t.end, showMinutes(v) + (/\d ?[AP]M\.$/.test(e.slice(t.at, t.end)) && !/^\s+\p{Ll}/u.test(e.slice(t.end)) ? '.' : '')]); });
    dates.forEach((d, i) => { if (d.name === 'num' && got[i]) swaps.push([d.at, d.end, joinDays(got[i].map((x) => showDate(readDate(x), !!d.y)), d)]); });
    if (swaps.length) check = swaps.sort((a, b) => b[0] - a[0]).reduce((t, [a, b, v]) => `${t.slice(0, a)}${v}${/[\p{L}\d]/u.test(t[b] || '') ? ' ' : ''}${t.slice(b)}`, e);
    return { text: s, check, known };
  }
  if (got.length) s = dates.reduceRight((t, d, i) => { const days = got[i].map(readDate), show = days.map((x) => showDate(x, !!d.y || d.name !== 'world')); return t.slice(0, d.at) + joinDays(show, d, lang) + (/\s$/.test(t.slice(d.at, d.end)) ? ' ' : '') + t.slice(d.end); }, s);
  const times = readTimes(s), minutes = [];
  const numbers = facts.map((f) => f.body).join('\n');
  for (const [i, t] of times.entries()) {
    // "ከጠዋቱ 2:00 እስከ 6:30": the part of the day stands at the first of the two, so the second is on the same clock.
    const before = times[i - 1], joined = before?.part && !t.part && !t.said && /^\s*(?:እስከ|hanga|إلى|حتى|-|–)?\s*$/u.test(s.slice(before.end, t.at));
    const can = joined ? [...t.std, ...t.eth] : t.said ? t.std : t.part ? [...t.std, ...t.eth] : t.std, hit = [...new Set(can.filter((m) => have.includes(m)))];
    if (hit.length === 1) { minutes.push(hit[0]); continue; }
    if (!hit.length && facts.some((f) => rawTimes(f).includes(t.raw.toLowerCase()))) { minutes.push(-1); continue; }
    // "2 ሰዓት" can also be how long something takes. Then the number has to stand in the facts as it is.
    if (!hit.length && (t.loose || t.maybeLong) && new RegExp(`(?<!\\d)${parseInt(t.raw, 10)}\\s*(?:ሰዓት|ሰዓታት|hours?)|sa'?aa?tii\\s*${parseInt(t.raw, 10)}(?!\\d)`, 'iu').test(numbers)) { minutes.push(-1); continue; }
    return { bad: hit.length ? `it is not clear which time this is: ${t.raw}` : `time not in the facts: ${t.raw}` };
  }
  return { text: once(rewrite(s, times.map((t) => ({ ...t, ap: false })), minutes, '')), known };
}
// What the owner said is no time of day, such as the size "2:30".
const rawTimes = (f) => f.asks.times.filter((t, i) => f.minutes[i] === -1).map((t) => t.raw.toLowerCase());
// "2:30 (8:30 AM)" says one time twice. So it is said once.
const once = (s) => s.replace(/(\d{1,2}:\d{2} [AP]M)\s*\(\s*\1\s*\)/g, '$1').replace(new RegExp(`((?:${MONTHS.join('|')}) \\d{1,2})((?:, \\d{4})?)\\s*\\(\\s*\\1(?:, \\d{4})?\\s*\\)`, 'g'), '$1$2');
// The last step before a customer sees it: both clocks and both calendars.
export const showAnswer = (text, lang, known = []) => localYears(bothCalendars(bothClocks(text, lang), lang, known), lang);
// Earlier answers go to the AI in the clear form alone.
export const forAi = (text) => worldYears(oneCalendar(oneClock(text)));

// What a time or date in the visitor's own words can mean. The AI is told this, so it never has to work it out.
export function askedTimes(question) {
  const s = even(question);
  if (!usesEthiopianClock(s)) return '';
  const list = readTimes(s), got = settle(list, { both: true }).got;
  return list.map((t, i) => (got[i] !== null ? `"${t.raw}" is ${showMinutes(got[i])}.` : `"${t.raw}" can mean ${[...new Set([...t.std, ...t.eth])].sort((a, b) => a - b).map(showMinutes).join(' or ')}. The visitor did not say which.`)).join(' ');
}
