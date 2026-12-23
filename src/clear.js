// Facts in a clear form. The owner's own words stay as they are. What the AI reads, and what answers are checked against, has every time
// written as "8:30 AM" and every date as "January 7, 2027". What a time or a date means is kept with the fact, in minutes and in days.
import { bothClocks, even, ethiopian, oneClock, readTimes, readings, rewrite, settle, showMinutes, usesEthiopianClock } from './clock.js';
import { bothCalendars, dateReadings, dateText, dayOf, ethiopianDate, oneCalendar, readDate, readDates, rewriteDates, settleDates, showDate, toEthiopian } from './calendar.js';

const ZONES = new Set(['Africa/Addis_Ababa', 'Africa/Asmara', 'Africa/Asmera']);
export const NOT_CLEAR = '[the shop has not said which time this is]';
const parse = (s) => { try { return JSON.parse(s) || null; } catch { return null; } };
const kept = new Map();

// Reads one fact. `open` is true when the owner still has to say what a time or a date means.
export function clearFact(f, shop = {}) {
  const key = `${f.id}|${f.updated_at || 0}|${f.clear || ''}|${shop.clock || ''}|${shop.calendar || ''}|${shop.timezone || ''}|${f.topic}|${f.body}`, old = kept.get(key);
  if (old) return old;
  const both = ZONES.has(shop.timezone) || usesEthiopianClock(f.body), body = even(f.body), base = dayOf(f.updated_at || Date.now()), saved = parse(f.clear);
  const times = readTimes(body), dates = readDates(body), same = saved && saved.raw === rawOf(times, dates);
  let minutes = settle(times, { clock: shop.clock || '', both }).got, days = settleDates(dates, base, shop.calendar || '');
  if (same) { minutes = saved.times?.length === times.length ? saved.times : minutes; days = saved.dates?.length === dates.length ? saved.dates : days; }
  // Outside Ethiopia, "open 9:00 to 5:00" is left as it is. There is only one clock it can mean.
  const waits = both && minutes.includes(null), dayWaits = days.includes(null);
  let text = body;
  if (times.length || dates.length) {
    // Both kinds are replaced from the end of the text to its start, so no place moves.
    const parts = [...times.map((t, i) => ({ t, at: t.at, v: minutes[i], time: true })), ...dates.map((t, i) => ({ t, at: t.at, v: days[i] }))].sort((a, b) => b.at - a.at);
    for (const p of parts) text = p.time ? (p.v === null && !both ? text : rewrite(text, [p.t], [p.v], NOT_CLEAR)) : rewriteDates(text, [p.t], [p.v], NOT_CLEAR);
  } else text = plain(f.body);
  const r = { id: f.id, topic: f.topic, body: text, asks: { times, dates, both, first: /[\u1200-\u137f]/.test(f.body) || usesEthiopianClock(f.body) ? 'et' : 'std', base }, minutes, days, open: waits || dayWaits, waits, dayWaits, clear: true };
  if (kept.size > 20000) kept.clear();
  kept.set(key, r);
  return r;
}
const plain = (s) => (/[^\u0000-\u024f]/.test(s) ? even(s) : s);
export const rawOf = (times, dates) => [...times.map((t) => t.raw.toLowerCase()), '|', ...dates.map((d) => d.raw.toLowerCase())].join(' ');
// What is saved with the fact.
export const keep = (c, minutes = c.minutes, days = c.days) => JSON.stringify({ raw: rawOf(c.asks.times, c.asks.dates), times: minutes, dates: days });

// The choices for the owner, each with what a customer would be told.
export function choices(f, shop = {}, again = false) {
  const c = clearFact(f, shop);
  if (!c.open && !(again && c.asks.times.some((t) => !t.said))) return [];
  const { times, dates, both, first, base } = c.asks, out = [];
  const clock = shop.clock || '', ts = c.waits || (again && !c.dayWaits) ? readings(times, { clock, both, first, again }) : [c.minutes], ds = c.dayWaits ? dateReadings(dates, base, shop.calendar || '') : [c.days];
  for (const m of ts) for (const d of ds.length ? ds : [c.days]) {
    if (m.includes(null) && both || d.includes(null)) continue;
    const changed = times.map((t, i) => (c.minutes[i] === null || (again && !t.said) ? i : -1)).filter((i) => i >= 0);
    const used = changed.length && m[changed[0]] >= 0 ? (times[changed[0]].any.eth.includes(m[changed[0]]) && !times[changed[0]].any.std.includes(m[changed[0]]) ? 'et' : 'std') : '';
    const cal = c.dayWaits ? (d.some((x, i) => c.days[i] === null && x[0] && inEthiopian(dates[i], x[0])) ? 'et' : 'world') : '';
    out.push({ minutes: m, days: d, clock: used, calendar: cal, says: says(m, d, times, dates) });
  }
  return out.slice(0, 6);
}
const inEthiopian = (t, day) => { const e = toEthiopian(readDate(day)); return e.d === t.days[0]; };
// "8:30 AM (ከጠዋቱ 2:30) to 7:00 PM (ከምሽቱ 1:00)", for the owner's eyes.
export function says(minutes, days, times, dates) {
  const parts = [];
  times.forEach((t, i) => { if (minutes[i] !== null) parts.push({ at: t.at, text: minutes[i] === -1 ? `${t.raw}: how long it takes` : `${showMinutes(minutes[i])} (${ethiopian(minutes[i], 'am')})`, to: !!t.from && minutes[i] !== -1 }); });
  dates.forEach((t, i) => { if (days[i]) parts.push({ at: t.at, text: days[i].map((d) => `${showDate(readDate(d))} (${ethiopianDate(readDate(d), 'am')})`).join(' to ') }); });
  return parts.sort((a, b) => a.at - b.at).map((p, i) => `${i ? (p.to ? ' to ' : ', ') : ''}${p.text}`).join('');
}
export const factSays = (f, shop) => { const c = clearFact(f, shop); return c.asks.both || c.asks.dates.some((d) => d.name !== 'world') ? says(c.minutes, c.days, c.asks.times, c.asks.dates) : ''; };

// ---- Answers
// In Amharic and Afaan Oromo a bare "8:30" can be read on two clocks. So each time in an answer is matched with a time of the facts and
// written out, or the answer is stopped. Dates are matched in every language.
export function clearAnswer(text, lang, facts) {
  const local = lang === 'am' || lang === 'om', have = [...new Set(facts.flatMap((f) => f.minutes.filter((m) => m !== null && m >= 0)))], known = facts.flatMap((f) => f.days.flatMap((d) => d || [])).map(readDate);
  let s = local ? even(oneCalendar(oneClock(text))) : text;
  if (s.includes('has not said which')) return { bad: 'a time that the shop still has to make clear' };
  const dates = readDates(local ? s : even(text));
  const got = [];
  for (const d of dates) {
    if (!known.length) break;
    const hit = d.days.map((n) => known.filter((k) => {
      const e = toEthiopian(k), w = k.m === d.m && k.d === n && (!d.y || d.y === k.y), et = e.m === (d.name === 'om' ? ((d.m + 3) % 12) + 1 : d.m) && e.d === n && (!d.y || d.y === e.y);
      return d.kind === 'world' ? w : d.kind === 'et' ? et : d.kind === 'om' ? w || et : false;
    }));
    const one = hit.map((h) => new Set(h.map(dateText)));
    if (one.some((h) => h.size !== 1)) return { bad: one.some((h) => !h.size) ? `date not in the facts: ${d.raw}` : `it is not clear which date this is: ${d.raw}` };
    got.push(one.map((h) => [...h][0]));
  }
  if (!local) return { text: s, known };
  if (got.length) s = dates.reduceRight((t, d, i) => { const days = got[i].map(readDate), show = days.map((x) => showDate(x, !!d.y || d.name !== 'world')).join(lang === 'am' ? ' እስከ ' : ' hanga '); return t.slice(0, d.at) + show + (/\s$/.test(t.slice(d.at, d.end)) ? ' ' : '') + t.slice(d.end); }, s);
  const times = readTimes(s), minutes = [];
  const numbers = facts.map((f) => f.body).join('\n');
  for (const t of times) {
    const can = t.said ? t.std : t.part ? [...t.std, ...t.eth] : t.std, hit = [...new Set(can.filter((m) => have.includes(m)))];
    if (hit.length === 1) { minutes.push(hit[0]); continue; }
    // "2 ሰዓት" can also be how long something takes. Then the number has to stand in the facts as it is.
    if (!hit.length && (t.loose || t.maybeLong) && new RegExp(`(?<!\\d)${parseInt(t.raw, 10)}\\s*(?:ሰዓት|ሰዓታት|hours?)|sa'?aa?tii\\s*${parseInt(t.raw, 10)}(?!\\d)`, 'iu').test(numbers)) { minutes.push(-1); continue; }
    return { bad: hit.length ? `it is not clear which time this is: ${t.raw}` : `time not in the facts: ${t.raw}` };
  }
  return { text: rewrite(s, times.map((t) => ({ ...t, ap: false })), minutes, ''), known };
}
// The last step before a customer sees it: both clocks and both calendars.
export const showAnswer = (text, lang, known = []) => bothCalendars(bothClocks(text, lang), lang, known);
// Earlier answers go to the AI in the clear form alone.
export const forAi = (text) => oneCalendar(oneClock(text));

// What a time or date in the visitor's own words can mean. The AI is told this, so it never has to work it out.
export function askedTimes(question) {
  const s = even(question);
  if (!usesEthiopianClock(s)) return '';
  const list = readTimes(s), got = settle(list, { both: true }).got;
  return list.map((t, i) => (got[i] !== null ? `"${t.raw}" is ${showMinutes(got[i])}.` : `"${t.raw}" can mean ${[...new Set([...t.std, ...t.eth])].sort((a, b) => a - b).map(showMinutes).join(' or ')}. The visitor did not say which.`)).join(' ');
}
