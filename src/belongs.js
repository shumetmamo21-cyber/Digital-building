// General faults of an answer that no other check sees, each looked at as a kind: a number that stands beside the wrong thing, the opposite of what the facts
// say about a thing, "at least" for "at most", "after" for "before", the whole for the half, a colour or an "only" that is not there, and a price without the
// date until which it holds. Each speaks only when the facts that name the thing leave no doubt. All else is left to the two looks of the AI.
import { MONTHS } from './calendar.js';
import { DAYS, EXCEPT, FREE, OPEN, wrongDay } from './claims.js';
import { oneMark } from './digits.js';
import { guessLang } from './lang.js';
import { SOLD } from './sold.js';
import { SAME, plain, same, thing, words } from './whose.js';

const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', re = (s) => new RegExp(s, 'iu');
export const NOT = re(`${W}(?:not|no|never|cannot|can't|don't|doesn't|isn't|aren't|won't|unable|miti|hin\\p{L}*|nicht|kein\\p{L}*|pas|aucun\\p{L}*|não|nunca|nem|n'[\\p{L}]+|ليس|ليست|لا|غير|لن)${E}|${W}no${E}|የለ[ምንውበ]|የላ[ቸት]|${W}(?!አይስክሬም|አልጋ|አልበም|አንድ|አንዳ|አልኮል|አንተም|አይብ|አናናስ|አያት|አላማ|አታክልት|አላስፈላጊ|አንደኛም)አ[ንይልትናያላታ][\\p{L}\\p{M}]{1,9}ም${E}|${W}አ(?:ይ|ት)(?!ብ|ስክ)[\\p{L}]{1,5}[ሙሩቡሉቱጡዱኑሱ]${E}`);
const WITHOUT = re(`${W}(?:without|malee|sans|sem|ohne)${E}|${W}ያለ(?:\\s|ሐ|ሀ|ማ)|የሌለ|بدون|بلا`);
const IF = re(`${W}(?:if|unless|except|when|only|just|until|within|after|before|from|over|above|under|below|up to|depends?|sometimes|most|some|instead|rather|than|as much|double|twice|other|others|yoo|qofa\\p{L}*|malee|booda|dura|osoo|hanga|gari|irraa|kan biroo|si|solo|sólo|salvo|cuando|hasta|antes|sauf|seulement|quand|avant|autres?|se|só|apenas|quando|exceto|até|antes|wenn|nur|außer|statt|bis|vor|andere\\p{L}*|otr[ao]s?|outr[ao]s?)${E}|ብቻ|በስተቀር|በቀር|ካል|ከሆነ|ፋንታ|ይልቅ|አንዳንድ|ውጭ|ውጪ|እስከ|በኋላ|በፊት|ሌላ|ሌሎች|إذا|فقط|إلا|بعد|قبل|حتى`);
const STOP = /(?<=[.!?።؟])\s+|\n+/u, PART = /[,;፣፤،]\s+(?!\d)|\s(?:and|but|while|whereas|እና|ግን|ሲሆን|fi|garuu|immoo|yoo ta'u|y|pero|et|mais|e|mas|und|aber|و)\s/iu;
const strip = (s) => oneMark(String(s || '')).replace(/[^.!?።؟\n]*[?？؟፧]/gu, ' ');
const MONTH = new Set(MONTHS.map((m) => m.toLowerCase())), useful = (w) => (/^#[\d.]+(?:gb|tb|cm|ml|l|kg|g|inch)$/.test(w.k) ? true : w.k[0] !== '#') && !MONTH.has(w.k) && !(plain(w) && DAYS.some((d) => d.test(w.w))) && (w.k[0] === '=' || w.k.length > 2), has = (list, w) => list.some((x) => same(x, w));

const FREELY = re(FREE);

// ---- A number beside the wrong thing. The quantities of a text, each kind apart: money, a length of time, a date, a part of a hundred.
const DATE = new RegExp(`(?:${MONTHS.join('|')})\\s+\\d{1,2}(?:,\\s*\\d{4})?`, 'giu'), MONEY = /(?:qarshii|etb)\s*(\d[\d,]*(?:\.\d+)?)|(?<![\d.,])(\d[\d,]*(?:\.\d+)?)\s*(?:birr|ብር|etb|بر)(?![\p{L}])/giu, TIMED = /^#[\d.]+(?:min|h|d|w|mo|y)$/, HUNDRED = /(\d+(?:\.\d+)?)\s*(?:%|percent|በመቶ|por ciento|pour cent|por cento|prozent)|dhibbeentaa\s*(\d+)/giu;
function quantities(s, days = false) {
  const out = []; for (const m of s.matchAll(MONEY)) out.push(`m${(m[1] || m[2]).replace(/,/g, '')}`); for (const m of s.matchAll(DATE)) out.push(`t${m[0].toLowerCase().replace(/,?\s*\d{4}$/, '').replace(/\s+/g, ' ')}`); for (const m of s.matchAll(HUNDRED)) out.push(`p${m[1] || m[2]}`);
  if (days) DAYS.forEach((d, i) => { if (d.test(s)) out.push(`w${i}`); });
  for (const w of words(s.replace(DATE, ' '))) if (TIMED.test(w.k)) out.push(`d${w.k}`); return [...new Set(out)];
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
        const there = parts.filter((p) => p.q.some((x) => x[0] === q[0]) && !p.q.includes(q) && !p.q.some((x) => mine.includes(x)));
        // A word that nobody can place may be the name of the right thing in another language.
        const lost = my.some((w) => plain(w) && w.k.length > 3 && !parts.some((p) => has(p.own, w) || has(p.top, w))), said = words(answer);
        if (there.some((o) => {
          const t = of(o), apart = (p) => t.filter((w) => !has(p.own, w) && !has(p.top, w) && (thing(w) || plain(w) || w.k[0] === '#'));
          return here.every((p) => {
            const own = words(p.text).filter((w) => !p.q.some((x) => x.endsWith(w.k)) && !p.q.includes(`m${w.k.slice(1)}`) && !has(words(o.text), w) && !/^#[\d.]+$/.test(w.k) && !MONTH.has(w.k) && !(plain(w) && DAYS.some((d) => d.test(w.w))) && (o.line !== p.line || !plain(w) || w.k[0] === '#')), swapped = own.length > 0 && t.some((w) => has(words(b), w)) && bits.some((x) => x !== b && own.some((w) => has(words(x), w)) && quantities(x).some((z) => o.q.includes(z)));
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
const UNUSED = /(?<!\p{L})hin\s?\p{L}+(?:ne|nee|nne|in)(?!\p{L})|غير ال\p{L}+/giu;
const side = (s0, wide = s0, s = s0.replace(UNUSED, ' ')) => (IF.test(s) || EXCEPT.test(s) || OPEN.test(wide) || SHUT.test(wide) || SOLD.test(wide) || /\d\s*(?:am|pm)\b/i.test(s) ? '?' : NOT.test(s.replace(WITHOUT, ' ')) !== WITHOUT.test(s) ? 'no' : 'yes');
const small = (line) => line.split(/[.!።;:፤፣,،؛()]+(?:\s|$)|\s(?:but|because|since|while|garuu|kanaaf|sababiin|pero|porque|mais|car|mas|aber|denn|weil|لكن|ولكن|لأن|ግን|ስለዚህ)\s/iu).map((x) => (x || '').trim()).filter(Boolean);
function denied(answer, sources, all) {
  for (const line of strip(answer).split(STOP).filter(Boolean)) for (const b of small(line)) {
    const mine = side(b, line); if (mine === '?' || (mine === 'yes' && (NOT.test(line) || WITHOUT.test(line))) || FREELY.test(b) || quantities(b).some((q) => q[0] === 'm')) continue;
    const lang = guessLang(b), things = words(b).filter((w) => thing(w) || (plain(w) && w.k.length > 3 && all.every((f) => (guessLang(f) || lang) === lang))); if (!things.length || things.length > 40) continue;
    for (const w of things) {
      const lines = (list) => list.flatMap((f) => strip(f.slice(f.indexOf('\n') + 1)).split(STOP).filter(Boolean).flatMap((l) => small(l).filter((x) => { const h = words(x); return has(h, w) && (!plain(w) || words(b).filter((y) => useful(y) && has(h, y)).length > 1); }).map((x) => side(x, l))));
      let have = lines(sources); if (!have.length) have = lines(all); if (!have.length || have.includes('?') || new Set([...have, ...lines(all)]).size !== 1 || have[0] === mine) continue;
      if (mine === 'no' && !LETS.test(b)) continue;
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
].map(([name, a, b]) => ({ name, a: re(a), b: re(b) }));
// "For men only", where the facts speak of women and never of men.
function others(answer, all) {
  const said = words(strip(answer)), facts = all.flatMap((f) => partsOf(f).flatMap((p) => [...p.all, ...p.top])).map((w) => w.k);
  return [SETS[1].slice(0, 2)].some((l) => said.some((w) => l.includes(w.k) && !facts.includes(w.k) && l.some((x) => facts.includes(x)))) ? 'the facts say it of others' : '';
}
const MONEYS = re(`${W}(?:pay\\p{L}*|fee|money|kaffal\\p{L}*|pag\\p{L}*|paie\\p{L}*|pay\\p{L}*|zahl\\p{L}*|refund\\p{L}*)${E}|ከፍ|ክፈ|ክፍያ|ገንዘብ|تدفع|الدفع`);
function turned(answer, sources) {
  const all = strip(sources.join('\n')), said = strip(answer);
  for (const { name, a, b } of TURNS) if (a.test(said) && !b.test(said) && b.test(all) && !a.test(all) && (!name.startsWith('the') || MONEYS.test(said))) return `it says ${name}, or the other way round`;
  return '';
}
// A colour that no fact names, where the facts name the colours: "it comes in black too".
const COLOURS = ['black|gurraach\\p{L}*|negr[oa]s?|noire?s?|pret[oa]s?|schwarz\\p{L}*|ጥቁር\\p{L}*|أسود|سوداء', 'white|adii\\p{L}*|blanc[oa]s?|blanche?s?|branc[oa]s?|weiß\\p{L}*|ነጭ\\p{L}*|أبيض|بيضاء', 'red|diimaa\\p{L}*|roj[oa]s?|rouges?|vermelh[oa]s?|rot(?:e|en|er|es)?|ቀይ\\p{L}*|أحمر|حمراء', 'blue|cuquliis\\p{L}*|azul(?:es)?|bleue?s?|azuis|blau\\p{L}*|ሰማያዊ\\p{L}*|أزرق|زرقاء', 'green|magariis\\p{L}*|verdes?|verte?s?|grün\\p{L}*|አረንጓዴ\\p{L}*|أخضر|خضراء', 'yellow|keelloo\\p{L}*|amarill[oa]s?|jaunes?|amarel[oa]s?|gelb\\p{L}*|ቢጫ\\p{L}*|أصفر|صفراء', 'gr[ea]y|daalach\\p{L}*|gris\\p{L}*|cinza|grau\\p{L}*|ግራጫ\\p{L}*|رمادي', 'brown|bunnii|marr[oó]n(?:es)?|brun\\p{L}*|marrom|braun\\p{L}*|ቡናማ\\p{L}*|بني'].map((c) => re(`(?<![\\p{L}\\p{M}])[በየከለ]?(?:${c})${E}`));
function colour(answer, all) {
  const facts = all.join('\n'), have = COLOURS.filter((c) => c.test(facts)); if (have.length < 2) return '';
  for (const b of strip(answer).split(STOP).filter(Boolean).flatMap(small)) if (!NOT.test(b) && COLOURS.some((c) => c.test(b) && !have.includes(c))) return 'it names a colour that is not in the facts'; return '';
}
// "Until January 15 a netela is 550 birr": the price holds only until that day, so the day belongs to it.
function dated(answer, sources) {
  const mine = quantities(strip(answer)), money = mine.filter((q) => q[0] === 'm'); if (!money.length || mine.some((q) => q[0] === 't')) return '';
  const lines = sources.flatMap((f) => strip(f.slice(f.indexOf('\n') + 1)).split(STOP).filter(Boolean).map(quantities));
  for (const q of money) { const on = lines.filter((l) => l.includes(q)); if (on.length && on.every((l) => l.some((x) => x[0] === 't'))) return 'the price holds only on some days, and it does not name them'; } return '';
}
// "Free", where the facts have a price for it, and a price where they say free.
function free(answer, all) {
  const parts = all.flatMap(partsOf);
  for (const b of strip(answer).split(STOP).filter(Boolean).flatMap((l) => l.split(PART).filter((x) => x?.trim()))) {
    const gives = FREELY.test(b) && !NOT.test(b), cost = quantities(b).filter((q) => q[0] === 'm'); if (gives === cost.length > 0) continue;
    const my = words(b).filter((w) => w.k[0] !== '#'), of = (p) => my.filter((w) => has(p.own, w)).length, near = (p) => my.some((w) => has(p.own, w) || has(p.top, w)), best = Math.max(0, ...parts.map(of)); if (best < 1) continue;
    const top = parts.filter((p) => of(p) === best), isFree = (p) => FREELY.test(p.line) || p.q.includes('m0'), paid = (p) => quantities(p.line).some((q) => q[0] === 'm');
    if (gives && top.every((p) => !isFree(p) && paid(p)) && !parts.some((p) => isFree(p) && of(p))) return 'it says that something is free which has a price in the facts';
    if (!gives && top.every((p) => isFree(p) && !paid(p)) && !parts.some((p) => p.q.some((q) => cost.includes(q)) && near(p))) return 'it gives a price for something that is free in the facts';
  }
  return '';
}
// ---- "Behind the post office" for "next to": a word for how two things stand to each other that no fact has.
const STANDS = [`${W}(?:behind|duuba\\p{L}*|dugda\\p{L}*|detrás|derrière|atrás|hinter)${E}|ጀርባ|خلف`, `${W}(?:opposite|across from|facing|fuul\\s?dura\\p{L}*|fuula dura\\p{L}*|enfrente|en face|gegenüber|em frente)${E}|ፊት ?ለ ?ፊት|مقابل`, `${W}(?:next to|beside|cina\\p{L}*|maddii\\p{L}*|bira|al lado|junto a|à côté|ao lado|neben)${E}|አጠገብ|ጎን|بجانب`].map(re);
function stands(answer, all) {
  const facts = all.join('\n'), said = STANDS.filter((x) => x.test(answer)), have = STANDS.filter((x) => x.test(facts));
  return said.length === 1 && have.length > 0 && !have.includes(said[0]) ? 'the facts say in another way where that is' : '';
}
// "Except on holidays", where no fact makes such a difference.
const ONLYS = re(`${W}(?:only|qofa|solo|sólo|solamente|seulement|uniquement|só|somente|apenas|nur)${E}|ብቻ|فقط`);
function added(answer, all) {
  const facts = strip(all.join('\n'));
  return EXCEPT.test(strip(answer).replace(/(?<!\p{L})(?:al|por lo|pelo|ao) menos(?!\p{L})|وإلا/giu, ' ')) && !EXCEPT.test(facts) && !NOT.test(facts) && !ONLYS.test(facts) && !SHUT.test(facts) ? 'it makes an exception that is not in the facts' : '';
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
// The AI may name a fact that is not the one the answer speaks of. So the fact that shares the most words with the answer is looked at too.
function closest(answer, sources, all) {
  if (all.length <= sources.length) return sources;
  const my = words(strip(answer)).filter(useful), of = (f) => { const p = partsOf(f); return my.filter((w) => p.some((x) => has(x.own, w) || has(x.top, w))).length; }, n = all.map(of), best = Math.max(...n), first = Math.max(0, ...sources.map(of));
  return best > first && best > 1 ? [...sources, ...all.filter((f, i) => n[i] === best && !sources.includes(f))] : sources;
}
export function belongs(answer, sources, all = sources) { const near = closest(answer, sources, all); return beside(answer, near) || denied(answer, near, all) || turned(answer, all) || others(answer, all) || colour(answer, near) || colour(answer, all) || dated(answer, all) || free(answer, all) || stands(answer, all) || added(answer, all) || unlimited(answer, all) || wrongDay(answer, all.join('\n')); }
