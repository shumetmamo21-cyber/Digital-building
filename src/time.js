import { ethiopian, showMinutes } from './clock.js';
import { N, T, pageLang } from './i18n.js';
// Turns a shop's local date and time into an exact moment, and back, in any time zone.
const cache = new Map();
const fmt = (tz) => {
  let f = cache.get(tz);
  if (!f) cache.set(tz, (f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })));
  return f;
};
export function validZone(tz) {
  if (typeof tz !== 'string' || !tz || tz.length > 60) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
}
export const zones = () => ['UTC', ...Intl.supportedValuesOf('timeZone').filter((z) => z !== 'UTC')];
// Node lists a few zones under names that are no longer used.
const NEW_NAMES = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Saigon': 'Asia/Ho Chi Minh City', 'Europe/Kiev': 'Europe/Kyiv', 'America/Buenos_Aires': 'America/Argentina/Buenos Aires', 'Africa/Asmera': 'Africa/Asmara', 'Atlantic/Faeroe': 'Atlantic/Faroe' };
export const zoneName = (z) => (NEW_NAMES[z] || z).replace(/_/g, ' ');
const parts = (ms, tz) => Object.fromEntries(fmt(tz).formatToParts(ms).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
export function localParts(ms, tz) {
  const p = parts(ms, tz);
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
const offset = (ms, tz) => {
  const p = parts(ms, tz);
  return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
};
// Returns null for a date or time that does not exist, such as 31 February or the hour skipped when clocks go forward.
export function localToUtc(date, time, tz) {
  const d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date || ''), t = /^(\d\d):(\d\d)$/.exec(time || '');
  if (!d || !t || +t[1] > 23 || +t[2] > 59) return null;
  const wall = Date.UTC(+d[1], d[2] - 1, +d[3], +t[1], +t[2]);
  for (const guess of [wall - offset(wall, tz), wall - offset(wall - offset(wall, tz), tz)]) {
    const p = localParts(guess, tz);
    if (p.date === date && p.time === time) return guess;
  }
  return null;
}
// The next time a weekday and time such as "1 10:00" comes round after this day. 0 is Sunday.
// An hour that the clocks skip is moved one hour on, for that week only.
export function nextWeekly(slot, after, tz) {
  const [day, time] = slot.split(' '), from = Date.parse(localParts(after, tz).date + 'T00:00:00Z');
  for (let i = 1; i <= 7; i++) {
    const d = new Date(from + i * 86400000);
    if (d.getUTCDay() !== Number(day)) continue;
    const date = d.toISOString().slice(0, 10), later = `${String((Number(time.slice(0, 2)) + 1) % 24).padStart(2, '0')}${time.slice(2)}`;
    return localToUtc(date, time, tz) ?? localToUtc(date, later, tz);
  }
  return null;
}
export const slotOf = (ms, tz) => { const p = localParts(ms, tz); return `${new Date(p.date + 'T00:00:00Z').getUTCDay()} ${p.time}`; };
// Days and months in the language of the page. The calendar and the clock are the usual international ones, as in the fields for a day and a time.
const NAMES = {
  am: { days: 'እሑድ ሰኞ ማክሰኞ ረቡዕ ሐሙስ ዓርብ ቅዳሜ', months: 'ጃንዩወሪ ፌብሩወሪ ማርች ኤፕሪል ሜይ ጁን ጁላይ ኦገስት ሴፕቴምበር ኦክቶበር ኖቬምበር ዲሴምበር' },
  om: { days: 'Dilbata Wiixata Kibxata Roobii Kamisa Jimaata Sanbata', months: 'Amajjii Guraandhala Bitootessa Ebla Caamsaa Waxabajjii Adoolessa Hagayya Fulbaana Onkoloolessa Sadaasa Muddee' },
};
// Readers of these two languages in Ethiopia count the hours from six, so "04:00" alone would be read as ten in the morning.
const clock = (time, tz, l) => { if (!NAMES[l] || tz !== 'Africa/Addis_Ababa') return time; const [h, m] = time.split(':').map(Number); return `${showMinutes(h * 60 + m)} (${ethiopian(h * 60 + m, l)})`; };
export const showClock = (ms, tz) => clock(localParts(ms, tz).time, tz, pageLang());
const name = (l, what, i) => NAMES[l][what].split(' ')[i];
const say = (ms, tz, how) => {
  const l = pageLang(), p = localParts(ms, tz), d = new Date(`${p.date}T00:00:00Z`);
  if (!NAMES[l]) return new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...how }).format(ms);
  const day = `${how.weekday ? `${name(l, 'days', d.getUTCDay())}${how.month ? ', ' : ''}` : ''}${how.month ? `${name(l, 'months', d.getUTCMonth())} ${d.getUTCDate()}` : ''}`;
  return `${day}${how.year ? `, ${d.getUTCFullYear()}` : ''}${how.hour ? `, ${clock(p.time, tz, l)}` : ''}`;
};
export const showTime = (ms, tz) => say(ms, tz, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const showDay = (ms, tz) => say(ms, tz, { day: 'numeric', month: 'short', year: 'numeric' });
// The same for a date such as 2026-12-23.
export const longDay = (date) => say(Date.parse(`${date}T00:00:00Z`), 'UTC', { weekday: 'long' });
export const shortDay = (date) => say(Date.parse(`${date}T00:00:00Z`), 'UTC', { day: 'numeric', month: 'short' });
// Seven of them stand side by side on a phone, so the long Oromo names are cut to three letters.
export const shortWeekday = (date) => { const s = say(Date.parse(`${date}T00:00:00Z`), 'UTC', { weekday: 'short' }); return pageLang() === 'om' ? s.slice(0, 3) : s; };
export function ago(ms, now) {
  const m = Math.max(0, Math.round((now - ms) / 60000)), h = Math.round(m / 60);
  if (m < 1) return T('just now');
  if (m < 60) return N(m, '{1} minute ago', '{1} minutes ago');
  if (h < 48) return N(h, '{1} hour ago', '{1} hours ago');
  return N(Math.round(h / 24), '{1} day ago', '{1} days ago');
}
// ISO week label in the shop's own time zone, such as 2026-W52.
export function weekKey(ms, tz) {
  const [y, m, d] = localParts(ms, tz).date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const start = Date.UTC(t.getUTCFullYear(), 0, 1);
  return `${t.getUTCFullYear()}-W${String(Math.ceil(((t - start) / 86400000 + 1) / 7)).padStart(2, '0')}`;
}
export const weekday = (ms, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(ms);
