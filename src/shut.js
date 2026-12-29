// "Dilbata dukkana dha" says that Sunday is dark. The AI meant "closed", which is "cufaa", and both looks at the answer let it through on 29 December
// 2026. Whoever asks whether the shop is open on a day has to read open, closed or hours for that day, in a word that says so. Plain code knows these
// words in each language of the app, so it stops a sentence about a day that holds none of them.
import { asks } from './beside.js';
import { DAYS, OPEN, SHUT, SHUTS } from './claims.js';
import { oneMark, plainDigits } from './digits.js';
import { oromoWord } from './gloss.js';

const L = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])';
// Everything that tells how things stand on a day: hours, open, closed, work, rest, a holiday, only, not.
const TELLS = new RegExp([
  '\\d', `${L}(?:not|no|never|don'?t|doesn'?t|isn'?t|aren'?t|won'?t|only|except|rest|holiday|off|work(?:s|ing)?|serv\\p{L}*|available|all day|as usual|same|hours?|times?|morning|afternoon|evening|night|noon|midnight|shut|break|by appointment|booking|too|also|yes)${E}`,
  '[\\u1200-\\u135a]*(?:ዘጋ|ዝግ|ክፍት|ከፍት|ከፈት|ሠራ|ሰራ|ሥራ|ስራ|እረፍት|ዕረፍት|በዓል|ብቻ|የለም|የለንም|አይደ|አን[\\u1200-\\u135a]+ም|አይ[\\u1200-\\u135a]+ም|ሰዓት|ጠዋት|ማታ|ምሽት|ቀጠሮ|እንገኛ|እንገኝ|አገልግ|በስተቀር|እንደተለመደ|አዎ|ጭምር)[\\u1200-\\u135a]*',
  `${L}(?:hin|miti|qofa|malee|boqo\\p{L}*|ayyaan\\p{L}*|hojj\\p{L}*|hojii\\p{L}*|cuf\\p{L}*|ban\\p{L}*|sa'aati\\p{L}*|ganama\\p{L}*|galgala\\p{L}*|halkan\\p{L}*|waaree\\p{L}*|beellam\\p{L}*|tajaajil\\p{L}*|jir\\p{L}*|argam\\p{L}*|eeyyee|akkuma|dabalat\\p{L}*|illee|ni)${E}`,
  `${L}(?:no|solo|sólo|salvo|excepto|descans\\p{L}*|festivo|abr\\p{L}*|cerr\\p{L}*|cierr\\p{L}*|trabaj\\p{L}*|horas?|mañana|tarde|noche|sí|también|libre)${E}`,
  `${L}(?:ne|n'\\p{L}+|pas|sauf|repos|férié|ouvr\\p{L}*|ferm\\p{L}*|travaill\\p{L}*|heures?|matin|après-midi|soir|oui|aussi|seulement)${E}`,
  `${L}(?:não|só|somente|exceto|folga|feriado|fecha\\p{L}*|trabalh\\p{L}*|manhã|sim|também|encerr\\p{L}*)${E}`,
  `${L}(?:nicht|kein\\p{L}*|nur|außer|ruhetag\\p{L}*|feiertag|öffn\\p{L}*|offen|schließ\\p{L}*|zu|arbeit\\p{L}*|uhr|morgens|abends|ja|auch|frei|da)${E}`,
  'لا|ليس|عطلة|إجازة|اجازة|نعمل|ساعة|صباح|مساء|فقط|نعم|أيضا|دوام|مغلق|مقفل|مفتوح|نفتح|نغلق|يفتح|يغلق',
].join('|'), 'iu');
const tells = (s) => TELLS.test(s) || OPEN.test(s) || SHUT.test(s) || SHUTS.test(s);
const named = (s) => DAYS.flatMap((re, i) => (re.test(s) ? [i] : [])), read = (s) => plainDigits(oneMark(String(s || '')));
const parts = (s) => s.split(/(?<=[.!?።؟;፤])\s+|[;፤]|\n+/).map((x) => x.trim()).filter(Boolean);
// "Dilbata X dha", "እሁድ X ነው", "Sunday is X": one or two words are all that is said of the day.
const BARE = new RegExp(`^[^\\p{L}]*(?:(?:on|el|le|am|em|no|aos|na|los|yeroo|guyyaa|guyyaan)\\s+)?([\\p{L}\\p{M}'-]+)(?:\\s+(?:guddaa|xiqqaa))?\\s+(?:(?:is|are|es|est|é|ist|we are|we're|estamos|nous sommes|wir sind)\\s+([\\p{L}\\p{M}'-]+(?:\\s[\\p{L}\\p{M}'-]+)?)|([\\p{L}\\p{M}'-]+(?:\\s[\\p{L}\\p{M}'-]+)?)\\s+(?:dha|ta'a|ነው|ነን|ናቸው))[^\\p{L}]*$`, 'iu');
const WHY = 'it does not say in a clear word whether the shop is open or closed on that day. Closed is "cufaa" in Afaan Oromo and "ዝግ" in Amharic, and open is "banaa" and "ክፍት"';
// Returns what is wrong, or ''.
export function dayUnclear(question, answer, facts) {
  const list = parts(read(answer)), q = read(question), low = `${read(facts)}\n${q}`.toLowerCase(), asked = q && (asks.topicOf(question) === 'hours' || OPEN.test(q) || /تفتح|تعمل|مفتوح/u.test(q)) ? named(q) : [];
  for (const d of asked) { const mine = list.filter((s) => named(s).includes(d)); if (mine.length && !mine.some(tells)) return WHY; }
  for (const s of list) {
    const m = BARE.exec(s); if (!m || !named(m[1]).length || tells(s)) continue;
    const what = (m[2] || m[3]).toLowerCase().split(/\s+/);
    if (what.some((w) => w.length > 2 && !low.includes(w) && !named(w).length && (!oromoWord(w) || /^dukkan/.test(w)))) return WHY;
  }
  return '';
}
