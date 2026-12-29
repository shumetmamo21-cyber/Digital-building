// "Dilbata dukkana dha" says that Sunday is dark. The AI meant "closed", which is "cufaa", and both looks at the answer let it through on 29 December
// 2026. Whoever asks whether the shop is open on a day has to read open, closed or hours for that day, in a word that says so. Plain code knows these
// words in each language of the app, so it stops a sentence about a day that holds none of them and says something that the facts don't.
import { asks } from './beside.js';
import { DAYS, OPEN, SHUT, SHUTS } from './claims.js';
import { oneMark, plainDigits } from './digits.js';
import { oromoWord } from './gloss.js';

const L = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])';
// Everything that tells how things stand on a day: hours, open, closed, work, rest, a holiday, only, not.
const TELLS = new RegExp([
  '\\d', `${L}(?:not|no|never|don'?t|doesn'?t|isn'?t|aren'?t|won'?t|only|except|rest|holiday|off|work(?:s|ing)?|serv\\p{L}*|available|all day|as usual|same|hours?|times?|morning|afternoon|evening|night|noon|midnight|shut|break|by appointment|booking|too|also|yes|appointments?|welcom\\p{L}*|receiv\\p{L}*|visit\\p{L}*|come|reach|here|around|normal|market|included)${E}`,
  '[\\u1200-\\u135a]*(?:ዘጋ|ዝግ|ክፍት|ከፍት|ከፈት|ሠራ|ሰራ|ሥራ|ስራ|እረፍት|ዕረፍት|በዓል|ብቻ|የለም|የለንም|አይደ|አን[\\u1200-\\u135a]+ም|አይ[\\u1200-\\u135a]+ም|ሰዓት|ጠዋት|ማታ|ምሽት|ቀጠሮ|እንገኛ|እንገኝ|አገልግ|በስተቀር|እንደተለመደ|አዎ|ጭምር|ተዘግ|አለን|አለ|ይምጡ|መምጣት|እናርፍ|እናርፋ|ግማሽ ቀን|ሙሉ ቀን|ከቤተሰብ|እንቀበል|እንቀበላ|እናስተናግድ|እናስተናግዳ|ነፃ ቀን|ገበያ|ይገኛ|ደውሉ|እንደ|ተራ ቀን|እናገለግ)[\\u1200-\\u135a]*',
  `${L}(?:hin|miti|qofa|malee|boqo\\p{L}*|ayyaan\\p{L}*|hojj\\p{L}*|hojii\\p{L}*|cuf\\p{L}*|ban\\p{L}*|sa'aati\\p{L}*|ganama\\p{L}*|galgala\\p{L}*|halkan\\p{L}*|waaree\\p{L}*|beellam\\p{L}*|tajaajil\\p{L}*|jir\\p{L}*|argam\\p{L}*|eeyyee|akkuma|dabalat\\p{L}*|illee|dhuf\\p{L}*|simann?\\p{L}*|gabaa\\p{L}*|gabaan|walakkaa|bilbil\\p{L}*|kenn\\p{L}*|akka|dhiyaa\\p{L}*)${E}`,
  `${L}(?:no|solo|sólo|salvo|excepto|descans\\p{L}*|festivo|abr\\p{L}*|cerr\\p{L}*|cierr\\p{L}*|trabaj\\p{L}*|horas?|mañana|tarde|noche|sí|también|libre|atend\\p{L}*|atiend\\p{L}*|recib\\p{L}*|visit\\p{L}*|venir|estamos|laborable|menos|cita|disponibles?|mercado|inclu\\p{L}*)${E}`,
  `${L}(?:ne|n'\\p{L}+|pas|sauf|repos|férié|ouvr\\p{L}*|ferm\\p{L}*|travaill\\p{L}*|heures?|matin|après-midi|soir|oui|aussi|seulement|là|accueill\\p{L}*|visit\\p{L}*|venir|reposons|congés?|rendez-vous|disponibles?|marché|compris|close?|chômé|relâche)${E}`,
  `${L}(?:não|só|somente|exceto|folga|feriado|fecha\\p{L}*|trabalh\\p{L}*|manhã|sim|também|encerr\\p{L}*|atend\\p{L}*|receb\\p{L}*|visit\\p{L}*|vir|estamos|funcion\\p{L}*|útil|menos|hora marcada|disponíve(?:l|is)|feira|mercado)${E}`,
  `${L}(?:nicht|kein\\p{L}*|nur|außer|ruhetag\\p{L}*|feiertag|öffn\\p{L}*|offen|schließ\\p{L}*|zu|arbeit\\p{L}*|uhr|morgens|abends|ja|auch|frei\\p{L}*|da|ruhen|besuch\\p{L}*|kommen|betrieb|empfang\\p{L}*|bedien\\p{L}*|vereinbarung|termin|pause|markt(?:tag)?)${E}`,
  'لا|ليس|عطلة|إجازة|اجازة|نعمل|ساعة|صباح|مساء|فقط|نعم|أيضا|دوام|مغلق|مقفل|مفتوح|نفتح|نغلق|يفتح|يغلق|نستقبل|زيارت|مقفول|مسكر|مسكّر|راحة|موجودون|موعد|سوق',
].join('|'), 'iu');
const tells = (s) => TELLS.test(s) || OPEN.test(s) || SHUT.test(s) || SHUTS.test(s);
const named = (s) => DAYS.flatMap((re, i) => (re.test(s) ? [i] : [])), read = (s) => plainDigits(oneMark(String(s || '')));
const parts = (s) => s.split(/(?<=[.!?።؟;፤])\s+|[;፤]|\n+/).map((x) => x.trim()).filter(Boolean);
// "Dilbata X dha", "እሁድ X ነው", "Sunday is X": one or two words are all that is said of the day.
const BARE = new RegExp(`^[^\\p{L}]*(?:(?:on|el|le|am|em|no|aos|na|los|yeroo|guyyaa|guyyaan)\\s+)?([\\p{L}\\p{M}'-]+)(?:\\s+(?:guddaa|xiqqaa))?\\s+(?:(?:is|are|es|est|é|ist|we are|we're|estamos|nous sommes|wir sind)\\s+([\\p{L}\\p{M}'-]+(?:\\s[\\p{L}\\p{M}'-]+)?)|([\\p{L}\\p{M}'-]+(?:\\s[\\p{L}\\p{M}'-]+)?)\\s+(?:dha|ta'a|ነው|ነን|ናቸው))[^\\p{L}]*$`, 'iu');
const COMMA = /\s*[,،፣:]\s*/u, CUT = /\s*[,،፣:]\s*|\s+(?:and|but|garuu|haa ta'u malee|ግን|ነገር ግን|pero|y|mais|et|mas|e|aber|und|لكن)\s+/iu;
// "But", "however" and the shop itself say nothing about how the day is.
const LEAD = /(?<![\p{L}\p{M}])(?:garuu|ግን|however|but|suuqiin(?: keenya)?|suuqni(?: keenya)?|mana(?:n)? daldalaa(?: keenya)?|ሱቁ|ሱቃችን|the shop|our shop|la tienda|le magasin|la boutique|a loja|der laden)(?![\p{L}\p{M}])/giu;
// "Sunday is wash day" and "ሰኞ የሴቶች ቀን ነው" say what kind of day it is.
const KIND_OF_DAY = /^(?:for|para|pour|für) |^(?!dark|black)[\p{L}']+ (?:day|friday)$|^የ(?!ጨለማ)[\u1200-\u135a]+ ቀን$/u;
const WHY = 'it does not say in a clear word whether the shop is open or closed on that day. Closed is "cufaa" in Afaan Oromo and "ዝግ" in Amharic, and open is "banaa" and "ክፍት"';
// The AI garbles words in Afaan Oromo and Amharic. In the other languages it does not, so there only a word for dark or black is taken as a fault.
const OURS = /[\u1200-\u135a]|(?<!\p{L})(?:dilbat|wiixat|dafinoo|kibxat|facaasa|roobii|kamis|jimaat|sanbat)/iu, DARK = /(?<!\p{L})(?:dark|black|oscur[oa]|negro|sombre|noir|escuro|preto|dunkel|finster|schwarz)(?!\p{L})|مظلم|أسود/iu;
// "Dilbata ni hojjettuu?", "እሁድ ትሠራላችሁ?", "Do you work on Sunday?"
const WORKS = /(?<!\p{L})(?:hojjett\p{L}*|bantuu?|banuu|jirtuu?|(?:do|are) you work(?:ing)?|trabaj\p{L}+|atiend\p{L}+|travaill\p{L}+|trabalh\p{L}+|arbeiten sie|haben sie[^?]* auf)(?!\p{L})|ት[ሠሰ]ራላችሁ|ትከፍታላችሁ|ይከፈታል|تفتح|تعمل|مفتوح/iu;
// Returns what is wrong, or ''.
export function dayUnclear(question, answer, facts) {
  const list = parts(read(answer)), q = read(question), low = `${read(facts)}\n${q}`.toLowerCase(), asked = q && (asks.topicOf(question) === 'hours' || OPEN.test(q) || WORKS.test(q)) ? named(q) : [];
  // A sentence whose words all stand in the facts or the question is the shop's own way to say it, such as "Monday is women's day".
  const theirs = (s) => (s.toLowerCase().match(/[\u1200-\u135a]{2,}|[a-z\u00c0-\u024f\u0600-\u06ff'][\p{L}\p{M}']{3,}/gu) || []).every((w) => /^(?:ነው|ነን|ናቸው|ግን|ቀን)$/.test(w) || low.includes(w) || named(w).length);
  for (const d of asked) { const mine = list.filter((s) => named(s).includes(d)); if (mine.length && !mine.some((s) => tells(s) || theirs(s)) && mine.some((s) => OURS.test(s) || DARK.test(s))) return WHY; }
  // "Sunday is dark, and Monday to Saturday we are open from 9 AM": each part is looked at by itself.
  for (const s of list.flatMap((x) => [x, ...x.split(COMMA), ...x.split(CUT)]).map((x) => x.replace(LEAD, ' ').trim())) {
    const m = BARE.exec(s); if (!m || !named(m[1]).length || tells(s)) continue;
    const what = (m[2] || m[3]).toLowerCase().split(/\s+/);
    if (what.length > 1 && KIND_OF_DAY.test(what.join(' '))) continue;
    if (what.some((w) => w.length > 2 && !low.includes(w) && !named(w).length && (!oromoWord(w) || /^dukkan/.test(w)))) return WHY;
  }
  return '';
}
