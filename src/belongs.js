// General faults of an answer that no other check sees, each looked at as a kind: a number that stands beside the wrong thing, the opposite of what the facts
// say about a thing, "at least" for "at most", "after" for "before", the whole for the half, a colour or an "only" that is not there, and a price without the
// date until which it holds. Each speaks only when the facts that name the thing leave no doubt. All else is left to the two looks of the AI.
import { MONTHS } from './calendar.js';
import { ALL_WEEK, DAYS, EXCEPT, FREE, OPEN, wrongDay } from './claims.js';
import { oneMark, unasked } from './digits.js';
import { guessLang } from './lang.js';
import { SOLD } from './sold.js';
import { ANCHORS, THINGS, inText, thingsIn, REFUSED } from './anchors.js';
import { once } from './once.js';
import { SAME, plain, same, thing, words } from './whose.js';

export const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', re = (s) => new RegExp(s, 'iu');
export const NOT = re(`${W}(?:not|no|never|(?:is|are|have|has) none|cannot|can't|don't|doesn't|isn't|aren't|won't|unable|miti|hin\\p{L}*|nicht|kein\\p{L}*|pas|aucun\\p{L}*|não|nunca|nem|n'[\\p{L}]+|ليس|ليست|لا|غير|لن)${E}|${W}no${E}|የለ[ምንውበ]|የላ[ቸት]|${W}(?!አይስክሬም|አልጋ|አልበም|አንድ|አንዳ|አልኮል|አንተም|አይብ|አናናስ|አያት|አላማ|አታክልት|አላስፈላጊ|አንደኛም)አ[ንይልትናያላታ][\\p{L}\\p{M}]{1,9}ም${E}|${W}አ(?:ይ|ት)(?!ብ|ስክ)[\\p{L}]{1,5}[ሙሩቡሉቱጡዱኑሱ]${E}`);
export const WITHOUT = re(`${W}(?:without|malee|sans|sem|ohne)${E}|${W}ያለ(?:\\s|ሐ|ሀ|ማ)|የሌለ|بدون|بلا`);
export const IF = re(`${W}(?:if|unless|except|when|only|just|until|within|after|before|from|over|above|under|below|up to|depends?|sometimes|most|some|instead|rather|than|as much|double|twice|other|others|yoo|qofa\\p{L}*|malee|booda|dura|osoo|hanga|gari|irraa|kan biroo|si|solo|sólo|salvo|cuando|hasta|antes|sauf|seulement|quand|avant|autres?|se|só|apenas|quando|exceto|até|antes|wenn|nur|außer|statt|bis|vor|andere\\p{L}*|otr[ao]s?|outr[ao]s?)${E}|ብቻ|በስተቀር|በቀር|ካል|ከሆነ|ፋንታ|ይልቅ|አንዳንድ|ውጭ|ውጪ|እስከ|በኋላ|በፊት|ሌላ|ሌሎች|إذا|فقط|إلا|بعد|قبل|حتى`);
export const STOP = /(?<=[.!?።؟])\s+|\n+/u, PART = /[,;፣፤،]\s+(?!\d)|\s(?:and|but|while|whereas|እና|ግን|ሲሆን|fi|garuu|immoo|yoo ta'u|y|pero|et|mais|e|mas|und|aber|و)\s/iu;
export const strip = (s) => unasked(oneMark(String(s || '')), ' ');
// How long something takes, and how many people fit in: the unit stands behind the number, and in Afaan Oromo before it.
const UNITS = { min: 'min(?:ute|uto|uten)?s?|minutos?|ደቂቃ\\p{L}*|دقيقة|دقائق', h: 'hours?|hrs?|horas?|heures?|stunden?|ሰዓት\\p{L}*|ሰአት\\p{L}*|ساعة|ساعات', d: 'days?|días?|dias?|jours?|tage?n?|ቀን\\p{L}*|ቀናት|يوم|أيام', w: 'weeks?|semanas?|semaines?|wochen?|ሳምንት\\p{L}*|أسبوع|أسابيع', n: 'months?|mes|meses|mois|monate?n?|mês|ወር\\p{L}*|ወራት|شهر|أشهر|شهور', a: 'years?|años?|ans?|jahre?n?|anos?|ዓመት\\p{L}*|አመት\\p{L}*|سنة|سنوات', c: 'people|persons?|guests?|personas?|personnes?|pessoas?|personen|gäste|ሰው|ሰዎች|أشخاص|شخص' };
const OM_UNITS = { min: 'daqiiqaa', h: "sa'aa(?:tii)?", d: 'guyyaa', w: 'torban(?:ee)?', n: "ji'a|ji’a", a: 'waggaa', c: 'nama|namoota' };
const UNIT = new RegExp(`^(?:${Object.values(UNITS).join('|')}|${Object.values(OM_UNITS).join('|')})$`, 'iu');
const MONTH = new Set(MONTHS.map((m) => m.toLowerCase())), useful = (w) => (/^#[\d.]+(?:gb|tb|cm|ml|l|kg|g|inch)$/.test(w.k) ? true : w.k[0] !== '#') && !MONTH.has(w.k) && !UNIT.test(w.w) && !(plain(w) && DAYS.some((d) => d.test(w.w))) && (w.k[0] === '=' || w.k.length > 2), has = (list, w) => list.some((x) => same(x, w));

const FREELY = re(FREE);

// A shop can have 800 facts, and the same ones come with every question. So what is read in a fact is kept: its sentences, and which patterns it holds.
const told = once((f) => strip(f.slice(f.indexOf('\n') + 1)).split(STOP).filter(Boolean)), bare = once(strip), marksOf = once(() => new Map());
const holds = (list, re, whole = false) => list.some((f) => { const m = marksOf(f); let k = m.get(re); if (k === undefined) m.set(re, k = [re.test(bare(f)), re.test(f)]); return k[whole ? 1 : 0]; });

// ---- A number beside the wrong thing. The quantities of a text, each kind apart: money, a length of time, a date, a part of a hundred.
const DATE = new RegExp(`(?:${MONTHS.join('|')})\\s+\\d{1,2}(?:,\\s*\\d{4})?`, 'giu'), MONEY = /(?:qarshii|etb)\s*(\d[\d,]*(?:\.\d+)?)|(?<![\d.,])(\d[\d,]*(?:\.\d+)?)\s*(?:birr|ብር|etb|بر)(?![\p{L}])/giu, TIMED = /^#[\d.]+(?:mo|y)$/, HUNDRED = /(\d+(?:\.\d+)?)\s*(?:%|percent|በመቶ|por ciento|pour cent|por cento|prozent)|dhibbeentaa\s*(\d+)/giu;
const LONG = Object.entries(UNITS).map(([k, u]) => [k, new RegExp(`(?<![\\p{L}\\d.,:])(\\d+)[ -]?(?:${u})(?![\\p{L}])|(?<!\\p{L})(?:${OM_UNITS[k]}) (\\d+)(?![\\d:.]*\\s?(?:am|pm)|[\\d:])`, 'giu')]);
const NEXT_DAY = re(`${W}(?:(?:the )?next day|guyyaa itti aanu\\p{L}*|al día siguiente|le lendemain|no dia seguinte|am nächsten tag)${E}|በማግስቱ|በሚቀጥለው ቀን|في اليوم التالي`);
export function quantities(s, days = false) {
  const out = []; for (const m of s.matchAll(MONEY)) out.push(`m${(m[1] || m[2]).replace(/,/g, '')}`); for (const m of s.matchAll(DATE)) out.push(`t${m[0].toLowerCase().replace(/,?\s*\d{4}$/, '').replace(/\s+/g, ' ')}`); for (const m of s.matchAll(HUNDRED)) out.push(`p${m[1] || m[2]}`);
  if (days) DAYS.forEach((d, i) => { if (d.test(s)) out.push(`y${i}`); });
  if (days && NEXT_DAY.test(s)) out.push('d1');
  for (const w of words(s.replace(DATE, ' '))) if (!days && TIMED.test(w.k)) out.push(`d${w.k}`);
  if (days) for (const [k, u] of LONG) for (const m of s.replace(DATE, ' ').matchAll(u)) out.push(`${k}${m[1] || m[2]}`);
  return [...new Set(out)];
}
// 8 GB and 16 GB, used and new, for men and for women: words that shut each other out.
const at = (w) => `=${SAME.findIndex((l) => l[0] === w)}`, SETS = [['used', 'new'], ['men', 'women', 'child'], ['small', 'medium', 'large'], ['white', 'black', 'red', 'blue', 'green']].map((l) => l.map(at));
const rival = (a, b) => { const u = /^#[\d.]+(gb|tb|cm|ml|g|inch)$/.exec(a.k), v = /^#[\d.]+(gb|tb|cm|ml|g|inch)$/.exec(b.k); return a.k !== b.k && ((u && v && u[1] === v[1] ) || SETS.some((l) => l.includes(a.k) && l.includes(b.k))); };
// A fact in its parts. Each has its own words, those of its sentence and the subject of the fact.
const seen = new Map();
function partsOf(f) {
  const old = seen.get(f); if (old) return old;
  const cut = f.indexOf('\n'), top = words(cut < 0 ? '' : f.slice(0, cut)).filter(useful), out = [];
  for (const line of strip(f.slice(cut + 1)).split(STOP).filter(Boolean)) {
    const bits = line.split(PART).filter((x) => x?.trim()), all = words(line).filter(useful);
    for (const b of bits) out.push({ q: quantities(b, true), own: words(b).filter(useful), all, top, line, text: b, fact: f });
  }
  if (seen.size > 5000) seen.clear(); seen.set(f, out); return out;
}
const kind = (q) => (/^(?:min|h|w|d|n|a)\d/.test(q) ? 'long' : q[0] === 'w' || q[0] === 'd' ? q[0] : q[0]);
function beside(answer, facts) {
  const parts = facts.flatMap(partsOf);
  for (const line of strip(answer).split(STOP).filter(Boolean)) {
    const bits = line.split(PART).filter((x) => x?.trim()), whole = words(line).filter(useful); if (bits.length > 30) continue;
    for (const b of bits) {
      const mine = quantities(b, true); if (!mine.length) continue;
      let my = words(b).filter(useful); if (my.length < 2 || bits.length === 1) my = whole;
      for (const q of mine) {
        const here = parts.filter((p) => p.q.includes(q)); if (!here.length) continue;
        const of = (p) => my.filter((w) => has(p.own, w)), wide = (p) => my.filter((w) => has(p.all, w) || has(p.top, w));
        const there = parts.filter((p) => p.q.some((x) => kind(x) === kind(q)) && !p.q.includes(q) && !p.q.some((x) => mine.includes(x)));
        // A word that nobody can place may be the name of the right thing in another language.
        const lost = my.some((w) => plain(w) && w.k.length > 3 && !parts.some((p) => has(p.own, w) || has(p.top, w))), said = words(answer);
        if (there.some((o) => {
          const t = of(o), apart = (p) => t.filter((w) => !has(p.own, w) && !has(p.top, w) && (thing(w) || plain(w) || w.k[0] === '#'));
          return here.every((p) => {
            const own = words(p.text).filter((w) => !UNIT.test(w.w) && !p.q.some((x) => x.endsWith(w.k)) && !p.q.includes(`m${w.k.slice(1)}`) && !has(words(o.text), w) && !/^#[\d.]+$/.test(w.k) && !MONTH.has(w.k) && !(plain(w) && DAYS.some((d) => d.test(w.w))) && (o.line !== p.line || !plain(w) || w.k[0] === '#')), swapped = own.length > 0 && t.some((w) => has(words(b), w)) && bits.some((x) => x !== b && own.some((w) => has(words(x), w)) && quantities(x).some((z) => o.q.includes(z)));
            if (o.fact === p.fact && t.some((w) => !has(p.own, w) && p.own.some((x) => rival(w, x) && !has(said, x) && !has(o.own, x)))) return true;
            // The answer names what tells this part from the other one: then the number may well be right.
            if (!apart(p).length || !own.length || (!swapped && own.some((w) => has(said, w))) || (own.some(plain) && guessLang(p.fact) !== guessLang(answer))) return false;
            return !lost && (swapped || (o.line === p.line ? own.some((w) => thing(w) || plain(w) || w.k[0] === '#') && guessLang(p.fact) === guessLang(answer) : wide(p).every((w) => t.includes(w))));
          });
        })) return `${q.slice(1)} stands with something else in the facts`;
      }
    }
  }
  return '';
}

// ---- The opposite of what the facts say about a thing: "we repair laptops", where the only word about laptops is that they are not repaired.
// A "no" is held against the facts only where it says that something is not part, not there or not allowed.
const LETS = re(`${W}(?:includ\\p{L}*|allow\\p{L}*|available|accept\\p{L}*|part of|dabalat(?!aan)\\p{L}*|dabalam\\p{L}*|hayyam\\p{L}*|inclu\\p{L}*|compris\\p{L}*|permi\\p{L}*|incluíd\\p{L}*|enthalten|inklusive|erlaubt|disponib\\p{L}*|disponív\\p{L}*|verfügbar)${E}|ተካት|ካተት|ፈቀድ|ፈቀዳ|የለም|የለን|مشمول|يشمل|مسموح|متوفر`), SHUT = /(?<!\p{L})(?:clos\p{L}*|cuf\p{L}*|cerr\p{L}*|ferm\p{L}*|fech\p{L}*|geschlossen|schließ\p{L}*)|ዝግ|ዘጋ|مغلق/iu;
// "An unused item" says no to nothing.
const UNUSED = /(?<!\p{L})hin\s?\p{L}+(?:ne|nee|nne|in)(?=\s+\p{L})|غير ال\p{L}+/giu;
export const side = (s0, wide = s0, s = s0.replace(UNUSED, ' ')) => (IF.test(s) || EXCEPT.test(s) || OPEN.test(wide) || SHUT.test(wide) || SOLD.test(wide) || /\d\s*(?:am|pm)\b/i.test(s) ? '?' : NOT.test(s.replace(WITHOUT, ' ')) !== WITHOUT.test(s) ? 'no' : 'yes');
const small = (line) => line.split(/[.!።;:፤፣,،؛()]+(?:\s|$)|\s(?:but|because|since|while|garuu|kanaaf|sababiin|pero|porque|mais|car|mas|aber|denn|weil|لكن|ولكن|لأن|ግን|ስለዚህ)\s/iu).map((x) => (x || '').trim()).filter(Boolean);
function denied(answer, sources, all) {
  for (const line of strip(answer).split(STOP).filter(Boolean)) for (const b of small(line)) {
    const mine = side(b, line); if (mine === '?' || (mine === 'yes' && (NOT.test(line) || WITHOUT.test(line))) || FREELY.test(b) || quantities(b).some((q) => q[0] === 'm')) continue;
    const lang = guessLang(b), things = words(b).filter((w) => thing(w) || (plain(w) && w.k.length > 3 && all.every((f) => (guessLang(f) || lang) === lang))); if (!things.length || things.length > 40) continue;
    for (const w of things) {
      const lines = (list) => list.flatMap((f) => told(f).flatMap((l) => small(l).filter((x) => { const h = words(x); return has(h, w) && (!plain(w) || words(b).filter((y) => useful(y) && has(h, y)).length > 1); }).map((x) => side(x, l))));
      let have = lines(sources); if (!have.length) have = lines(all); if (!have.length || have.includes('?') || new Set([...have, ...lines(all)]).size !== 1 || have[0] === mine) continue;
      if (mine === 'no' && !LETS.test(b)) continue;
      // "Cars are 1,900 birr without batteries" refuses no car, as long as the answer says that something is not there.
      if (have[0] === 'no' && (NOT.test(answer) || WITHOUT.test(answer)) && all.every((f) => !told(f).some((l) => has(words(l), w) && NOT.test(l.replace(WITHOUT, ' '))))) continue;
      return have[0] === 'no' ? `the facts say no about "${w.w}"` : `the facts do not say no about "${w.w}"`;
    }
  }
  return '';
}

// ---- Words that turn a rule round. The answer has the one, and the facts that it names have only the other.
const TURNS = [
  ['"at least" for "at most"', `${W}(?:at least|minimum|no less than|yoo xiqqaate|al menos|mínimo|au moins|minimum|pelo menos|mindestens)${E}|ቢያንስ|على الأقل`, `${W}(?:at most|maximum|up to|no more than|yoo baay'ate|como máximo|máximo|hasta|au plus|jusqu'à|no máximo|até|höchstens|bis zu)${E}|ቢበዛ|እስከ|كحد أقصى|حتى`],
  ['the whole for the half', `${W}(?:whole|full|all of|everything|guutuu\\p{L}*|guutumma\\p{L}*|todo|entero|tout|entier|tudo|inteiro|alles|ganz\\p{L}*)${E}|ሙሉ|ሁሉን|كامل`, `${W}(?:half|walakkaa\\p{L}*|mitad|moitié|metade|hälfte)${E}|ግማሽ|نصف`],
  ['hot for cold', `${W}(?:hot|warm|ho'aa\\p{L}*|caliente|chaude?|quente|heiß\\p{L}*|warm\\p{L}*)${E}|ሙቅ|ትኩስ|ساخن`, `${W}(?:cold|qabbana\\p{L}*|fría|frío|froide?|fria|frio|kalt\\p{L}*)${E}|ቀዝቃዛ|بارد`],
  ['the largest for the smallest', `${W}(?:largest|biggest|maximum|guddicha|máximo|más grande|maximale?|plus grande?|größte\\p{L}*|maior|höchste\\p{L}*)${E}|ትልቁ|ከፍተኛ|الأكبر|أكبر|الأقصى`, `${W}(?:smallest|minimum|least|xiqqaa\\p{L}*|mínimo|más pequeñ[oa]|minimale?|plus petite?|kleinste\\p{L}*|menor|mínima)${E}|ትንሹ|ዝቅተኛ|الأصغر|أصغر|الأدنى`],
  ['"without" for "with"', `${W}(?:without|sin|sans|sem|ohne|(?<!beellama )malee)${E}(?! (?:appointment|problem\\p{L}*|problèmes?|falta|duda|cita|rendez|termin|marca)${E})|${W}ያለ (?!ው|ቀጠሮ|ምንም)|بدون|بلا`, `${W}(?:with|con|avec|com|mit|waliin|qabda\\p{L}*|need\\p{L}*|required|must)${E}|ጋር|ይዘው|مع${E}`],
  ['far for near', `${W}(?:far|lejos|loin|longe|weit|fagoo\\p{L}*)${E}|ሩቅ|ይርቃ|بعيد`, `${W}(?:near|next to|beside|close to|opposite|behind|in front of|around|across|cerca|junto|près|perto|neben|nahe|bira|cinaa?\\p{L}*)${E}|አጠገብ|ጎን|ቅርብ|بجانب|قرب|قريب`],
  ['the morning for the evening', `${W}(?:mornings?|mañanas?|matins?|manhãs?|morgens?|ganama)${E}|ጠዋት|ጥዋት|صباح`, `${W}(?:evenings?|afternoons?|nights?|tardes?|noches?|soirs?|après-midi|noites?|abends?|nachmittags?|galgala|halkan)${E}|ማታ|ምሽት|ከሰዓት|ከሰአት|مساء|ليل|عصر`],
  ['picking up for bringing', `${W}(?:pick(?:ed)? ?up|pickup|collect\\p{L}*|recog\\p{L}*|retir\\p{L}*|abhol\\p{L}*)${E}|መውሰድ|استلام`, `${W}(?:deliver\\p{L}*|entreg\\p{L}*|livr\\p{L}*|liefer\\p{L}*|geess\\p{L}*)${E}|ማድረስ|እናደርሳለን|توصيل`],
  ['selling for giving back', `${W}(?:sell\\p{L}*|sale|vend\\p{L}*|verkauf\\p{L}*|gurgur\\p{L}*)${E}|መሸጥ|بيع`, `${W}(?:return\\p{L}*|devol\\p{L}*|devuel\\p{L}*|rend\\p{L}*|retourn\\p{L}*|zurück\\p{L}*|deebi\\p{L}*)${E}|መመለስ|إرجاع`],
].map(([name, a, b]) => ({ name, a: re(a), b: re(b) }));
// The later pairs are looked for in the facts that the answer uses, and never where these say no, "if" or "free" about it.
const NEAR = new Set(TURNS.slice(3)), TURNING = re(`${W}(?:only|if|unless|also|or|yoo|qofa|si|se|wenn|ou|oder|yookaan)${E}|ከሆነ|ብቻ|ወይም|أو|إذا`);
function reversed(answer, near, asked = '') {
  const said = strip(answer), all = { has: (x) => holds(near, x) }; if (NOT.test(said) || all.has(TURNING)) return '';
  for (const t of NEAR) {
    if (t.a.test(said) && !t.b.test(said) && all.has(t.b) && !all.has(t.a) && !t.a.test(asked) && !(/without/.test(t.name) && (all.has(NOT) || all.has(WITHOUT) || all.has(FREELY)))) return `it says ${t.name}, or the other way round`;
    if (!/without|far|selling/.test(t.name) && t.b.test(said) && !t.a.test(said) && all.has(t.a) && !all.has(t.b) && !t.b.test(asked)) return `it says ${t.name}, or the other way round`;
  }
  return '';
}
// "Over 3,000 birr" and "under 3,000 birr", "within 7 days" and "after 7 days": the same number, with the other word before it.
const FLIPS = [
  [`${W}(?:over|above|more than|at least|minimum|más de|al menos|como mínimo|plus de|au moins|mais de|pelo menos|acima|mehr als|über|mindestens|olii?|caal\\p{L}*|yoo xiqqaate)${E}|በላይ|ቢያንስ|أكثر من|فوق|على الأقل`, `${W}(?:under|below|less than|at most|maximum|menos de|como máximo|moins de|au plus|abaixo|no máximo|weniger als|unter|höchstens|gadi|yoo baay'ate)${E}|በታች|ቢበዛ|أقل من|تحت|كحد أقصى`],
  [`${W}(?:after|later than|después de|après|depois de|nach|booda)${E}|በኋላ|ካለፈ|بعد`, `${W}(?:en|em|in) (?=\\d)|${W}(?:within|inside of|before|until|up to|dentro de|antes de|hasta|dans les|sous|avant|jusqu'à|até|innerhalb|binnen|vor|keessatti|dura|hanga)${E}|ውስጥ|በፊት|እስከ|خلال|قبل|حتى`],
  [`${W}(?:without|sin|sans|sem|ohne|malee)${E}|(?<!\\p{L})ያለ (?!ው|ቀጠሮ|ምንም)|بدون|بلا`, `${W}(?:with|con|avec|com|mit|waliin|wajjin)${E}|ጋር|ከነ|مع`],
].map((l) => l.map(re));
const nums = (s) => (oneMark(s).replace(DATE, ' ').replace(/\d[\d:]*\s*(?:am|pm)\b|\d+:\d+|(?:am|pm)\s*\d+/giu, ' ').match(/\d[\d,]*(?:\.\d+)?/g) || []).map((n) => n.replace(/,/g, ''));
const limits = once((f) => told(f).flatMap(small).filter((l) => /\d/.test(l) && FLIPS.some(([x, y]) => x.test(l) || y.test(l))));
function flipped(answer, all) {
  if (!/\d/.test(answer) || !FLIPS.some(([x, y]) => x.test(answer) || y.test(answer))) return '';
  const lines = all.flatMap(limits);
  for (const b of strip(answer).split(STOP).filter(Boolean).flatMap(small)) for (const [x, y] of FLIPS) for (const [mine, other] of [[x, y], [y, x]]) {
    if (!mine.test(b) || other.test(b)) continue;
    const has = lines.filter((l) => (x.test(l) || y.test(l)) && nums(b).some((n) => n.length < 7 && nums(l).includes(n)));
    if (has.length && has.every((l) => other.test(l) && !mine.test(l) && FREELY.test(l) === FREELY.test(b) && NOT.test(l) === NOT.test(b))) return 'it says over for under, or after for within';
  }
  return '';
}
// Leather for cotton: a material always has to stand in the facts, as soon as they name one.
const MADE = ['leather|gogaa\\p{L}*|cuero|piel|cuir|couro|leder|ቆዳ\\p{L}*|جلد', 'cotton|jirbii\\p{L}*|algodón|coton|algodão|baumwolle|ጥጥ|قطن', 'wool|suufii|lana|laine|lã|wolle|ሱፍ|صوف', 'silk|harrii|seda|soie|seide|ሐር|حرير', 'wood\\p{L}*|muka\\p{L}*|madera|bois|madeira|holz|እንጨት\\p{L}*|خشب', 'plastic|plaastikii|plástico|plastique|plastik|ፕላስቲክ|بلاستيك', 'gold|warqee|oro|or|ouro|ወርቅ|ذهب', 'silver|meetii|plata|argent|prata|silber|ብር ጌጥ|فضة', 'metal|sibiila|métal|metall|ብረት|معدن', 'glass|fuullee|vidrio|verre|vidro|glas|ብርጭቆ|زجاج'].map((l) => { const [eth, lat] = [l.split('|').filter((x) => !/^[a-z]/i.test(x)), l.split('|').filter((x) => /^[a-z]/i.test(x))]; return re(`${W}(?:${lat.join('|')})${E}|(?<![\\p{L}])(?:ከ|በ|የ|ال|من ال)?(?:${eth.join('|')})`); });
const SUIT = re(`${W}suits?${E}`);
function material(answer, near) {
  const said = strip(answer), mine = MADE.filter((c) => c.test(said)); if (!mine.length || NOT.test(answer)) return '';
  const have = MADE.filter((c) => holds(near, c, true));
  // ሱፍ is wool, and a suit too.
  if (/ሱፍ/u.test(said) && holds(near, SUIT)) return '';
  return have.length && mine.some((c) => !have.includes(c)) ? 'it names a material that is not in the facts' : '';
}
// The second floor is not the first.
const FLOOR = /floor|stock\b|étage|andar|piso|ፎቅ|darbii|طابق/iu, ORD = ['first|1st|primer[oa]?|premier|primeiro|ersten?|tokkoffaa|1ffaa|አንደኛ\\p{L}*|መጀመሪያ\\p{L}*|1ኛ|الأول', 'second|2nd|segundo|deuxième|zweiten?|lammaffaa|2ffaa|ሁለተኛ\\p{L}*|2ኛ|الثاني', 'third|3rd|tercer[oa]?|troisième|terceiro|dritten?|sadaffaa|3ffaa|ሦስተኛ\\p{L}*|ሶስተኛ\\p{L}*|3ኛ|الثالث', 'fourth|4th|cuarto|quatrième|quarto|vierten?|afraffaa|4ffaa|አራተኛ\\p{L}*|4ኛ|الرابع', 'ground|planta baja|rez-de-chaussée|térreo|erdgeschoss|lafa|ምድር|الأرضي'].map((l) => re(`(?<![\\p{L}\\d])(?:${l})(?!\\p{L})`));
const floorsAt = (s) => (FLOOR.test(s) ? ORD.flatMap((o, i) => (s.split(/[.!።؟\n;,፣،]/u).some((x) => FLOOR.test(x) && o.test(x)) ? [i] : [])) : []), floorsOf = once(floorsAt);
function floor(answer, all) {
  const mine = floorsAt(strip(answer)); if (!mine.length) return '';
  const have = all.flatMap(floorsOf); return have.length && mine.some((i) => !have.includes(i)) ? 'it names another floor' : '';
}
// "For men only", where the facts speak of women and never of men.
function others(answer, all) {
  const l = SETS[1].slice(0, 2), said = words(strip(answer)).filter((w) => l.includes(w.k)); if (!said.length) return '';
  const facts = new Set(all.flatMap((f) => partsOf(f).flatMap((p) => [...p.all, ...p.top])).map((w) => w.k));
  return said.some((w) => !facts.has(w.k) && l.some((x) => facts.has(x))) ? 'the facts say it of others' : '';
}
const MONEYS = re(`${W}(?:pay\\p{L}*|fee|money|kaffal\\p{L}*|pag\\p{L}*|paie\\p{L}*|pay\\p{L}*|zahl\\p{L}*|refund\\p{L}*)${E}|ከፍ|ክፈ|ክፍያ|ገንዘብ|تدفع|الدفع`);
function turned(answer, sources) {
  const said = strip(answer);
  for (const { name, a, b } of TURNS.slice(0, 3)) if (a.test(said) && !b.test(said) && holds(sources, b) && !holds(sources, a) && (!name.startsWith('the') || MONEYS.test(said))) return `it says ${name}, or the other way round`;
  return '';
}
// A colour that no fact names, where the facts name the colours: "it comes in black too".
const COLOURS = ['black|gurraach\\p{L}*|negr[oa]s?|noire?s?|pret[oa]s?|schwarz\\p{L}*|ጥቁር\\p{L}*|أسود|سوداء', 'white|adii\\p{L}*|blanc[oa]s?|blanche?s?|branc[oa]s?|weiß\\p{L}*|ነጭ\\p{L}*|أبيض|بيضاء', 'red|diimaa\\p{L}*|roj[oa]s?|rouges?|vermelh[oa]s?|rot(?:e|en|er|es)?|ቀይ\\p{L}*|أحمر|حمراء', 'blue|cuquliis\\p{L}*|azul(?:es)?|bleue?s?|azuis|blau\\p{L}*|ሰማያዊ\\p{L}*|أزرق|زرقاء', 'green|magariis\\p{L}*|verdes?|verte?s?|grün\\p{L}*|አረንጓዴ\\p{L}*|أخضر|خضراء', 'yellow|keelloo\\p{L}*|amarill[oa]s?|jaunes?|amarel[oa]s?|gelb\\p{L}*|ቢጫ\\p{L}*|أصفر|صفراء', 'gr[ea]y|daalach\\p{L}*|gris\\p{L}*|cinza|grau\\p{L}*|ግራጫ\\p{L}*|رمادي', 'brown|bunnii|marr[oó]n(?:es)?|brun\\p{L}*|marrom|braun\\p{L}*|ቡናማ\\p{L}*|بني'].map((c) => re(`(?<![\\p{L}\\p{M}])[በየከለ]?(?:${c})${E}`));
function colour(answer, all) {
  const said = strip(answer).replace(/ጥቁር (?=ሰማያዊ)/gu, ''); if (!COLOURS.some((c) => c.test(said))) return '';
  const have = COLOURS.filter((c) => holds(all, c, true)); if (have.length < 2) return '';
  for (const b of said.split(STOP).filter(Boolean).flatMap(small)) if (!NOT.test(b) && COLOURS.some((c) => c.test(b) && !have.includes(c))) return 'it names a colour that is not in the facts'; return '';
}
// "Until January 15 a netela is 550 birr": the price holds only until that day, so the day belongs to it.
const amounts = once((f) => told(f).map((l) => quantities(l)));
function dated(answer, sources) {
  const mine = quantities(strip(answer)), money = mine.filter((q) => q[0] === 'm'); if (!money.length || mine.some((q) => q[0] === 't')) return '';
  const lines = sources.flatMap(amounts);
  for (const q of money) { const on = lines.filter((l) => l.includes(q)); if (on.length && on.every((l) => l.some((x) => x[0] === 't'))) return 'the price holds only on some days, and it does not name them'; } return '';
}
const costs = once((line) => quantities(line));
// "Free", where the facts have a price for it, and a price where they say free.
function free(answer, all) {
  const parts = all.flatMap(partsOf);
  for (const b of strip(answer).split(STOP).filter(Boolean).flatMap((l) => l.split(PART).filter((x) => x?.trim()))) {
    const gives = FREELY.test(b) && !NOT.test(b), cost = quantities(b).filter((q) => q[0] === 'm'); if (gives === cost.length > 0) continue;
    const my = words(b).filter((w) => w.k[0] !== '#'), of = (p) => my.filter((w) => has(p.own, w)).length, near = (p) => my.some((w) => has(p.own, w) || has(p.top, w)), n = parts.map(of), best = Math.max(0, ...n); if (best < 1) continue;
    const top = parts.filter((p, i) => n[i] === best), isFree = (p) => FREELY.test(p.line) || p.q.includes('m0'), paid = (p) => costs(p.line).some((q) => q[0] === 'm');
    if (gives && top.every((p) => !isFree(p) && paid(p)) && !parts.some((p, i) => n[i] && isFree(p))) return 'it says that something is free which has a price in the facts';
    if (!gives && top.every((p) => isFree(p) && !paid(p)) && !parts.some((p) => p.q.some((q) => cost.includes(q)) && near(p))) return 'it gives a price for something that is free in the facts';
  }
  return '';
}
// ---- "Behind the post office" for "next to": a word for how two things stand to each other that no fact has.
const STANDS = [`${W}(?:behind|duuba\\p{L}*|dugda\\p{L}*|detrás|derrière|atrás|hinter)${E}|ጀርባ|خلف`, `${W}(?:opposite|across from|facing|fuul\\s?dura\\p{L}*|fuula dura\\p{L}*|enfrente|en face|gegenüber|em frente)${E}|ፊት ?ለ ?ፊት|مقابل`, `${W}(?:next to|beside|cina\\p{L}*|maddii\\p{L}*|bira|al lado|junto a|à côté|ao lado|neben)${E}|አጠገብ|ጎን|بجانب`].map(re);
function stands(answer, all) {
  const said = STANDS.filter((x) => x.test(answer)); if (said.length !== 1) return '';
  const have = STANDS.filter((x) => holds(all, x, true));
  return said.length === 1 && have.length > 0 && !have.includes(said[0]) ? 'the facts say in another way where that is' : '';
}
// "Except on holidays", where no fact makes such a difference.
const ONLYS = re(`${W}(?:only|qofa|solo|sólo|solamente|seulement|uniquement|só|somente|apenas|nur)${E}|ብቻ|فقط`);
function added(answer, all) {
  return EXCEPT.test(strip(answer).replace(/(?<!\p{L})(?:al|por lo|pelo|ao) menos(?!\p{L})|وإلا/giu, ' ')) && !holds(all, EXCEPT) && !holds(all, NOT) && !holds(all, ONLYS) && !holds(all, SHUT) ? 'it makes an exception that is not in the facts' : '';
}
// "Yes, you can cancel for free", where that holds only until some days before. The limit is a number, and the answer has none.
const LIMIT = re(`${W}(?:until|up to|before|within|from|hanga|dura|keessatti|hasta|antes|jusqu'à|avant|até|bis|vor)\\s+(?:\\S+\\s+){0,2}?\\d|\\d+\\s+\\p{L}+\\s+(?:before|dura|antes|avant|vorher)${E}`);
function unlimited(answer, near) {
  for (const b of strip(answer).split(STOP).filter(Boolean)) {
    if (!FREELY.test(b) || NOT.test(b) || /\d/.test(answer) || IF.test(b)) continue;
    const lines = near.flatMap((f) => strip(f.slice(f.indexOf('\n') + 1)).split(STOP)).filter((l) => FREELY.test(l)), my = words(b).filter(useful), mine = lines.filter((l) => my.some((w) => has(words(l), w)));
    if (mine.length && mine.every((l) => LIMIT.test(l) && !NOT.test(l))) return 'it is free only within a limit, and the answer leaves the limit out';
  }
  return '';
}
// ---- "Yes, insurance is fine", where the only word of the facts about insurance is no, in whatever language they stand.
const sentencesOf = once((f) => told(f).flatMap((l) => small(l).map((x) => ({ x, l, top: f.slice(0, Math.max(0, f.indexOf('\n'))) }))));
const RULED = [...ANCHORS, ...THINGS.map((t) => ({ ...t, thing: true }))];
const TAKES = re(`${W}(?:accept\\p{L}*|take|takes|fudh\\p{L}*|acept\\p{L}*|aceit\\p{L}*|nehmen|akzept\\p{L}*|prenons)${E}|ቀበ[ልላ]|نقبل`);
export const CONDS = re(`${W}(?:only|if|unless|when you|qofa|yoo|malee|solo|sólo|si|seulement|se|só|apenas|wenn|nur)${E}|ብቻ|ከሆነ|ካል|إذا|فقط|إلا`);
// "The fitting is not included" does not say that there is none. Whether it is part of the price is held against the answer by itself.
const APART = re(`${W}(?:not (?:included|part of)|no (?:está\\p{L}* )?inclu\\p{L}*|pas (?:inclu\\p{L}*|compris\\p{L}*)|não (?:está\\p{L}* )?inclu\\p{L}*|nicht (?:inbegriffen|enthalten|inklusive)|(?:keessatti )?hin (?:dabalat|hammat)\\p{L}*)${E}|አይጨምርም|አያካትትም|አልተካተተም|አይካተትም|غير مشمول|لا يشمل`);
function opposed(answer, all) {
  for (const line of strip(answer).split(STOP).filter(Boolean)) for (const b of small(line)) {
    const mine = side(b, line), re = inText(b), apart = /\d/.test(b); if (mine === '?' || FREELY.test(b)) continue;
    for (const a of RULED) {
      if (!re(a).test(b) || (a.thing && !LETS.test(b))) continue;
      const have = all.flatMap((f) => (holds([f], a.re) ? sentencesOf(f).filter((s) => a.re.test(s.x) && !(apart && a.name !== 'being part of it' && !APART.test(b) && APART.test(s.x))) : [])); if (!have.length) continue;
      // "You get a receipt for your insurance" does not say that it is accepted.
      if (mine === 'no' && RULED.some((o) => o !== a && !o.thing && o.re.test(b) && all.some((f) => sentencesOf(f).some((s) => o.re.test(s.x) && side(s.x, s.l) === 'no')))) continue;
      const same1 = TAKES.test(b) && have.some((s) => TAKES.test(s.x)) ? have.filter((s) => TAKES.test(s.x)) : have, sides = new Set(same1.map((s) => side(s.x, s.l)));
      if (sides.size === 1 && !sides.has('?') && !sides.has(mine) && (mine === 'yes' || !have.some((s) => WITHOUT.test(s.x)))) return `the facts say ${[...sides][0]} about ${a.name}`;
      if (mine === 'yes' && have.every((s) => CONDS.test(s.x)) && !IF.test(answer) && !EXCEPT.test(answer) && !/\d/.test(answer)) return `the facts have a condition about ${a.name}, and it leaves it out`;
    }
  }
  return '';
}
// "Yes, we print on canvas" and "a carpet is 300 birr", where a sentence of the facts says no to exactly that. Every sentence with a no is taken with all that it
// names, such as a thing and a day, "no pick-up on Sunday". It counts when the question and the answer name all of it, no other sentence speaks of the same
// things, and nothing in the answer says no, "if" or "only".
const GOOD = new Set([...THINGS.map((t) => t.name).filter((x) => !['delivery', 'washing', 'ironing', 'sewing', 'shortening', 'looking at it', 'parking', 'small', 'large', 'new', 'used', 'male', 'female', 'men', 'women', 'children', 'adults', 'students', 'members', 'guests', 'guarantee', 'deposit', 'card'].includes(x)), 'sending abroad', 'eye test', 'home visit', 'picking up']);
export const YES = re(`^\\s*(?:yes|yeah|sure|of course|gladly|certainly|eey+een?|claro|s[ií]|oui|bien sûr|avec plaisir|sim|com certeza|ja|gerne?|natürlich)${E}|^\\s*(?:አዎ|እሺ|በደስታ|نعم|بالتأكيد|طبعا|أكيد)`), PRICED = /\d\s*(?:birr|br|ብር|بر)(?!\p{L})|(?:qarshii|birr)\s*\d/iu;
export const SURE = /(?:no problem|rakk(?:oo|oon) hin (?:qabu|jiru)|ችግር የለም|sin problema|pas de problème|sem problema|kein problem|لا مشكلة)/giu;
// "No motorbikes or electric bikes" refuses each of them.
const refusals = once((f) => sentencesOf(f).flatMap((s) => (NOT.test(s.x) ? s.x.split(/\s(?:or|nor|ykn|yookaan|ወይም|oder|ou|o|أو)\s/iu).map((x, i) => ({ ...s, x: i ? `not ${x}` : x })) : [s])).filter((s) => NOT.test(s.x.replace(WITHOUT, ' ')) && !CONDS.test(s.x) && !EXCEPT.test(s.x)).map((s) => namesOf(s.x)).filter((n) => n.some((x) => GOOD.has(x)) && !(n.includes('delivery') && n.length < 3))), namesOf = once((s) => { const re = inText(s); return [...RULED, ...REFUSED].filter((a) => re(a).test(s)).map((a) => a.name); });
function saysYes(answer, all, asked) {
  // "No problem" says no to nothing, and "if they are unused" helps nothing where the facts refuse it without any condition.
  const a = answer.replace(SURE, ' '); if (NOT.test(a) || WITHOUT.test(a) || EXCEPT.test(a) || SOLD.test(a) || (!YES.test(answer) && !PRICED.test(answer))) return '';
  const said = new Set(namesOf(answer)), mine = new Set([...said, ...namesOf(asked)]); if (!mine.size) return '';
  for (const n of all.flatMap(refusals)) {
    if (!n.every((x) => mine.has(x)) || (!YES.test(answer) && !n.every((x) => said.has(x)))) continue;
    if (!all.some((f) => sentencesOf(f).some((s) => { const k = namesOf(s.x); return n.every((x) => k.includes(x)) && !NOT.test(s.x); }))) return `the facts say no about ${n.join(' and ')}`;
  }
  return '';
}
// ---- The price of something else, across languages: "o café da manhã custa 180 birr", where breakfast costs 220 and the other dish 180. It is a fault only when
// the facts give that thing another number of the same kind, and this number to something that the answer does not name.
const SPAN_DAYS = re(`(?:to|until|till|-|–|hanga|a|à|bis|até|إلى|እስከ)\\s*(?:${DAYS.map((d) => d.source).join('|')})`);
const pricedIn = once((f) => { const top = thingsIn(f.slice(0, Math.max(0, f.indexOf('\n')))); return told(f).flatMap((line) => { const row = thingsIn(line); return line.split(PART).filter((x) => x?.trim()).map((x) => { const own = thingsIn(x); return { q: quantities(x, true), own: own.size ? own : row.size ? row : top, free: FREELY.test(x) && !NOT.test(x), daily: ALL_WEEK.test(line) || SPAN_DAYS.test(line) }; }); }); });
const RIVALS = [['small', 'large'], ['single room', 'double room'], ['men', 'women', 'children'], ['used', 'new'], ['male', 'female']], FOR = new Set([...RIVALS.flat(), 'gold', 'silver', 'wood', 'electric things', 'students', 'members', 'guests', 'adults']), WHO = new Set(['men', 'women', 'children', 'students', 'members', 'guests', 'adults']);
function mispriced(answer, all, asked = '') {
  let parts; const wanted = thingsIn(asked);
  for (const line of strip(answer).split(STOP).filter(Boolean)) for (const [b, , bits] of line.split(PART).filter((x) => x?.trim()).map((x, i, l) => [x, i, l])) {
    const here = quantities(b, true), gives = FREELY.test(b) && !NOT.test(b); if (!here.length && !gives) continue;
    // "It costs 180 birr and goes well with a macchiato" speaks of something that stands nowhere in this sentence.
    // "Small" and "for children" alone name no thing.
    const row = thingsIn(line), own = thingsIn(b), mine = own.size || row.size !== 1 || !here.every((q) => q[0] === 'y') ? own : row; if (![...mine].some((t) => !FOR.has(t)) || (bits.length > 1 && /^\s*(?:it|that|this|they|inni|isheen|él|il|elle|ele|ela|er|sie|es)\s/iu.test(b))) continue;
    parts ||= all.flatMap(pricedIn);
    const about = parts.filter((p) => [...mine].some((t) => !FOR.has(t) && p.own.has(t)));
    for (const q of here) {
      // The small loaf has the price of the large one, or the price for children stands there as if it were for all.
      const at1 = parts.filter((p) => p.q.includes(q) && [...mine].some((t) => p.own.has(t) && !FOR.has(t)));
      if (at1.length && (q[0] === 'm') && [...FOR].some((t) => !row.has(t) && !wanted.has(t) && at1.every((p) => p.own.has(t)) && (RIVALS.some((l) => l.includes(t) && l.some((x) => mine.has(x))) || (WHO.has(t) && parts.some((p) => !at1.includes(p) && !p.own.has(t) && p.q.some((x) => x[0] === 'm') && [...mine].some((m) => !FOR.has(m) && p.own.has(m))))))) return `${q.slice(1)} is only for some of them in the facts`;
      if (about.some((p) => p.q.includes(q)) || !about.some((p) => p.q.some((x) => kind(x) === kind(q)))) continue;
      // "Served on Wednesday and Friday" says all of its days.
      if (q[0] === 'y' && !about.some((p) => p.daily) && about.filter((p) => p.q.some((x) => x[0] === 'y')).length > 1 && !NOT.test(b)) return 'the facts give other days for it';
      const with1 = parts.filter((p) => p.q.includes(q)); if (with1.length && with1.every((p) => [...p.own].some((t) => !FOR.has(t)) && ![...p.own].some((t) => row.has(t)))) return `${q.slice(1)} belongs to ${[...with1[0].own][0]} in the facts`;
    }
    if (gives && !here.some((q) => q[0] === 'm') && about.length && !about.some((p) => p.free) && about.some((p) => p.q.some((x) => x[0] === 'm')) && parts.some((p) => p.free)) return 'it says that something is free which has a price in the facts';
  }
  return '';
}
// "My daughter is 7, can she join?", where children can join from 9: who names a number of their own needs the limit, not a yes.
const BOUND = new RegExp(`(?:${W}(?:over|above|under|below|up to|until|before|from|from the age of|at least|at most|more than|less than|within|minimum|maximum|hanga|dura|irraa|gadi|ol)${E}) ?(?:the age of |age )?(\\d[\\d,]*(?::\\d\\d)?)|(\\d[\\d,]*)\\s*(?:\\p{L}+\\s+)?(?:or (?:more|older|younger|less)|and (?:over|up)|ol\\b|gadi\\b|በላይ|በታች|በፊት|ጀምሮ)|(?:ከ|እስከ)\\s?(\\d[\\d,]*)`, 'giu');
const boundsOf = once((f) => [...strip(f).replace(DATE, ' ').replace(/(\d):00/g, '$1').matchAll(BOUND)].map((m) => (m[1] || m[2] || m[3] || '').replace(/,/g, '')).filter(Boolean));
const bareNumbers = (s) => (oneMark(s).replace(/(\d):00/g, '$1').match(/\d[\d,]*(?::\d\d)?/g) || []).map((n) => n.replace(/,/g, ''));
function overLimit(answer, sources, asked) {
  const q = bareNumbers(asked); if (!q.length || q.some((n) => n.length > 7)) return '';
  const bounds = sources.flatMap(boundsOf); if (!bounds.length) return '';
  const known = sources.flatMap((f) => bareNumbers(f)), said = bareNumbers(answer);
  return q.some((n) => !known.includes(n)) && !bounds.some((n) => said.includes(n)) ? 'the visitor names a number of their own, and the facts have a limit that decides it. The answer leaves the limit out' : '';
}
// "You can register until February 1", where that is the day it begins and registering ends on January 25.
const UNTIL = new RegExp(`(?:${W}(?:until|till|by|hanga|hasta(?: el)?|jusqu'au|até(?: \\p{L}+)?|bis(?: zum)?)\\s+|እስከ\\s*|حتى\\s*)((?:${MONTHS.join('|')})\\s+\\d{1,2})`, 'giu');
const endsOf = once((s) => [...strip(s).matchAll(UNTIL)].map((m) => m[1].toLowerCase().replace(/\s+/g, ' ')));
function untilWhen(answer, all) {
  const mine = endsOf(answer); if (!mine.length) return '';
  const ends = all.flatMap(endsOf), days = all.flatMap((f) => quantities(f).filter((q) => q[0] === 't').map((q) => q.slice(1)));
  return ends.length && mine.some((d) => !ends.includes(d) && days.includes(d)) ? 'that day is not the last one in the facts' : '';
}
// The AI may name a fact that is not the one the answer speaks of. So the fact that shares the most words with the answer is looked at too.
function closest(answer, sources, all) {
  if (all.length <= sources.length) return sources;
  const my = words(strip(answer)).filter(useful), of = (f) => { const p = partsOf(f); return my.filter((w) => p.some((x) => has(x.own, w) || has(x.top, w))).length; }, n = all.map(of), best = Math.max(...n), first = Math.max(0, ...sources.map(of));
  return best > first && best > 1 ? [...sources, ...all.filter((f, i) => n[i] === best && !sources.includes(f))] : sources;
}
export function belongs(answer, sources, all = sources, asked = '') { const near = closest(answer, sources, all); return beside(answer, near) || denied(answer, near, all) || turned(answer, all) || opposed(answer, all) || saysYes(answer, all, asked) || mispriced(answer, all, asked) || overLimit(answer, sources, asked) || untilWhen(answer, all) || reversed(answer, near, asked) || flipped(answer, all) || material(answer, near) || material(answer, all) || floor(answer, all) || others(answer, all) || colour(answer, near) || colour(answer, all) || dated(answer, all) || free(answer, all) || stands(answer, all) || added(answer, all) || unlimited(answer, all) || wrongDay(answer, all.join('\n')); }
