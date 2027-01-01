// One answer, one language. The AI once wrote an Amharic answer with "bira" and "darbii 3ffaa" of an Oromo fact in it, and nobody could read it. This finds
// everyday words of another language in an answer. Names of places, people, products and brands stay as they are, and so do units and what the visitor wrote.
import { MONTHS, OM_SHOW } from './calendar.js';
import { oneMark } from './digits.js';
import { oromoWord } from './gloss.js';
import { script } from './lang.js';
import { SAME } from './whose.js';

// Everyday English that nobody leaves standing in an answer in another language. Words that people borrow, such as "delivery" and "size", are not here.
const DAYS = 'monday tuesday wednesday thursday friday saturday sunday'.split(' ');
const ENGLISH = {
  all: [...'the and is are was were we you our your with within without from until every each only near next behind opposite open daily floor closed because please have has can not this that these those which when where days hours weeks months black white'.split(' '), ...DAYS],
  // Words that mean something in the language of the answer.
  // "Of keessatti" is "in itself" in Afaan Oromo.
  es: ['has'], fr: [], pt: ['has'], de: ['was', 'floor'], om: ['of'],
};
const SMALL = 'to for in on of at by'.split(' '), ownEnglish = (lang) => new Set([...ENGLISH.all, ...(['am', 'ar', 'om'].includes(lang) ? SMALL : [])].filter((w) => !(ENGLISH[lang] || []).includes(w)));
const KNOWN = ['en', 'am', 'om', 'es', 'fr', 'pt', 'de', 'ar'];
// The same for the other languages with Latin letters. Only words that stand in one of them alone, and never in a name.
const THEIRS = {
  es: 'lunes martes miércoles jueves viernes sábado domingo todos los días cerca junto abierto cerrado nuestro nuestra también gratis envío cuesta estamos calle hoy desde hasta'.split(' '),
  fr: 'lundi mardi mercredi jeudi vendredi samedi dimanche livraison gratuit gratuite ouvert ouverte fermé fermée près avec nous vous chaque jours est sont coûte'.split(' '),
  pt: 'segunda-feira terça-feira quarta-feira quinta-feira sexta-feira sábado domingo aberto fechado entrega grátis também perto nosso nossa todos dias custa estamos'.split(' '),
  de: 'montag dienstag mittwoch donnerstag freitag samstag sonntag geöffnet geschlossen lieferung kostenlos wir und oder nicht unser unsere jeden täglich kostet'.split(' '),
};
const foreign = (lang) => { const mine = new Set([...(THEIRS[lang] || []), ...ENGLISH.all, 'gratis', 'est', 'die', 'los', 'und']); return new Set(Object.entries(THEIRS).filter(([l]) => l !== lang && !(['es', 'pt'].includes(l) && ['es', 'pt'].includes(lang))).flatMap(([, w]) => w).filter((w) => !mine.has(w))); };
const LISTS = Object.fromEntries(KNOWN.map((l) => [l, { english: l === 'en' ? new Set() : ownEnglish(l), foreign: foreign(l) }]));
// A day or a month is never a name, although languages write it with a capital letter.
const CALENDAR = new Set([...DAYS, ...MONTHS.map((x) => x.toLowerCase()), ...OM_SHOW.map((x) => x.toLowerCase()), ...Object.values(THEIRS).flat()]), OM_DAY = /^(?:dilbat|wiixat|dafinoo|kibxat|facaasaa|roobii|kamis|jimaat|sanbat)/u;
// People have names that are also words: Tola is "free", Kuma is "thousand". Written with a capital letter, they are left alone where the facts have them.
const PLACES = new Set(['finfinnee', 'finfinneen', 'boolee', 'oromiyaa', 'adaamaa']);
const PEOPLE = { tola: 'ቶላ', tolaa: 'ቶላ', kuma: 'ኩማ', kumaa: 'ኩማ', galata: 'ገላታ|ገለታ', galataa: 'ገላታ|ገለታ', caalaa: 'ጫላ|ጫልቱ', bilisuma: 'ቢሊሱማ', bilisummaa: 'ቢሊሱማ', lama: 'ላማ', ture: 'ቱሬ', boru: 'ቦሩ', bona: 'ቦና', haara: 'ሐራ|ሃራ', tokkummaa: 'ቶኩማ', gammachu: 'ገመቹ', mirga: 'ሚርጋ', kenna: 'ቀና', ayyaana: 'አያና', ibsaa: 'ኢብሳ', galmaa: 'ገልማ' };
const person = (word, facts) => { const low = word.toLowerCase(), am = PEOPLE[low]; return Boolean(am) && /^\p{Lu}/u.test(word) && (new RegExp(`(?<![\\u1200-\\u135a])(?:[በከየለ])?(?:${am})`, 'u').test(facts) || new RegExp(`(?<=[\\p{L},] )${word[0]}${low.slice(1).replace(/a+$/, '')}a*(?!\\p{L})`, 'u').test(facts)); };
// Takes such names out of an answer, so that no other check reads a number or "free" in them.
export const withoutPeople = (text, lang, facts) => (lang === 'om' ? text : text.replace(/(?<=[\p{L},:] )(?:Tolaa?|Kumaa?|Lama)(?![\p{L}])/gu, (w) => (person(w, facts) ? '' : w)));
// Amharic words that are no name. The dictionary of the prices has the products, and these are the small words around them.
const AMHARIC = /^(?:በ|ከ|የ|ለ|እስከ|ስለ)?(?:ነው|ናቸው|ነን|አለ|አለን|አላቸው|የለም|የለንም|ብር|ሰዓት|ቀን|ቀናት|ሳምንት|ወር|ዓመት|ፎቅ|አጠገብ|አካባቢ|ፊት|ለፊት|ጀርባ|ጎን|ውስጥ|ላይ|እና|ወይም|ጀምሮ|ድረስ|ብቻ|ነፃ|ነጻ|ክፍት|ዝግ|አልቋል|ዋጋ|ዋጋው|ስልክ|ቁጥር|ሕንፃ|ህንፃ|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ሃሙስ|ዓርብ|አርብ|ቅዳሜ|እሁድ|እሑድ|ጠዋት|ከሰዓት|ማታ|ምሽቱ|ጠዋቱ|ቤት|ቤታችን|ሱቅ|ሱቃችን|ሁልጊዜ|በየቀኑ|ሁሉም|ዛሬ|ነገ|ጥሬ|ገንዘብ|ደረሰኝ|ደረሰኙ|ኪሎ|ኪሎው|ሊትር|ቁራጭ|ጥቁር|ነጭ|ቀይ|ትልቅ|ትንሽ|አዲስ|አዲሱ|እቃ|ዕቃ|ከተማ|ማድረስ|ክፍያ|ቀጠሮ|እባክዎ|ኬክ|ቡና|ልብስ|ጫማ|እንገኛለን|እንሠራለን|እንሰራለን|ይገኛል|እናደርሳለን|እንከፍታለን|እንዘጋለን)$/u;
// What a verb looks like: "ይደውሉ", "የተቆላ", "መክፈል ይቻላል". No name has these ends.
const VERB = /(?:አለ|ኣለ|ላል|ላለን|ላሉ|ናል|ችኋል|ዎታል|ነዋል|ባል|ታል)$|^(?:እን|አን|የሚ|የም|የማ|እየ|እንደ)[\u1200-\u135a]{3,}$|^የተ[\u1200-\u135a]{2,3}$|^ይ[\u1200-\u135a]{2,3}(?:ሉ|ዙ|ጡ|ሙ|ቁ|ኩ|ቡ|ዱ|ሱ|ሩ)$/u;
const GOODS = new Set(SAME.flatMap((l) => l.filter((w) => /[\u1200-\u137f]/.test(w) && !/[ *]/.test(w)))), good = (w) => GOODS.has(w) || GOODS.has(w.replace(/^[የበከለ]/u, '')) || GOODS.has(w.replace(/(?:ዎች|ዎችን|ው|ን|ና)$/u, ''));
const WORD = /[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu, UNIT = /^(?:am|pm|mg|g|kg|gm|ml|l|cl|cm|mm|m|km|gb|tb|mb|mah|w|v|inch|hz|spf|xs|s|xl|xxl)$/i;
const LINK = /\S+@\S+|(?:https?:\/\/|www\.)\S+|(?<![\p{L}\d])@\w+|(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/giu;
const CAP = /^\p{Lu}/u, NAME = "\\p{Lu}[\\p{L}\\p{M}\\d'’-]{0,40}", THING = "[\\p{L}\\d][\\p{L}\\p{M}\\d'’-]{1,24}";
// A name of several words may hold small ones: "Head and Shoulders", "The Alchemist", "fish and chips". Such names are taken out in one piece, when they
// stand the same way in the facts. Only then: "The black one and the red one" is no name.
const LONG = new RegExp(`${NAME}(?:[ \\t]+(?:and|of|the|for|by|&|to)(?:[ \\t]+the)?[ \\t]+${NAME}){1,6}|(?<![\\p{L}\\d])The(?:[ \\t]+(?:i|e)?${NAME}){1,4}|(?<![\\p{L}\\d])${THING} (?:and|&|of)(?: the)? ${THING}(?![\\p{L}\\d])`, 'gu');
const plainPair = (s) => { const w = s.toLowerCase().split(/\s+/), a = w[0], b = w.at(-1); return /^\p{Ll}/u.test(s) || /^\S+ (?:and|&|of)(?: the)? \p{Ll}/u.test(s) ? ![a, b].some((w) => ENGLISH.all.includes(w) && !['black', 'white'].includes(w)) && !CALENDAR.has(a) && !CALENDAR.has(b) && !oromoWord(b) : true; };
const PLAIN = new Set([...ENGLISH.all, ...SMALL, 'hours'].filter((w) => !['black', 'white'].includes(w)));
const DAY_NAME = new RegExp(`(?<=[\\p{L},] |^)(\\p{Lu}\\p{L}+) (?:${DAYS.map((d) => d[0].toUpperCase() + d.slice(1)).join('|')})(?!\\p{L})|(?:${DAYS.map((d) => d[0].toUpperCase() + d.slice(1)).join('|')}) (\\p{Lu}\\p{L}+)`, 'gmu');
const DAYED = (s) => s.toLowerCase().split(/\s+/).some((w) => CALENDAR.has(w));
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function longNames(facts) {
  const out = new Set(); for (const m of facts.matchAll(LONG)) if (!DAYED(m[0]) && plainPair(m[0])) out.add(m[0]);
  // "The Alchemist" where the facts have "the alchemist 500 birr" at the start of a line.
  for (const m of facts.matchAll(/(?:^|\n)(the [\p{L}\p{M}'’-]{2,30})/gu)) out.add(m[1]);
  // "Black Friday", "Sunday Special" and "Friday Market" are names, and "Open Monday" is none.
  for (const m of facts.matchAll(DAY_NAME)) if (!PLAIN.has((m[1] || m[2]).toLowerCase())) out.add(m[0]);
  // A short line is the name of a thing, and stays in one piece: "2 in 1 shampoo", "Black Forest Cake", "ጥቁር አንበሳ ቡና".
  for (const l of facts.split('\n')) { const w = l.trim().split(/\s+/); if (w.length > 1 && w.length < 7 && l.length < 60 && !/[.!?።:፦]/u.test(l) && !w.every((x) => PLAIN.has(x.toLowerCase()) || CALENDAR.has(x.toLowerCase()) || AMHARIC.test(x) || oromoWord(x) === 'small')) out.add(l.trim()); }
  return [...out].sort((a, b) => b.length - a.length).slice(0, 400);
}
// The words that the facts write with a capital letter although no sentence begins there.
function namesOf(facts) {
  const out = new Set();
  for (const m of facts.matchAll(/\p{Lu}[\p{L}\p{M}'’-]*/gu)) { const low = m[0].toLowerCase(); if (/[\p{L}\p{M}\d,)"”][ \t]+$/u.test(facts.slice(Math.max(0, m.index - 12), m.index)) && !CALENDAR.has(low) && !OM_DAY.test(low)) out.add(low); }
  return out;
}
// What is read from all facts of a shop takes a moment, and stays the same until a fact changes. So the last ones are kept.
const kept = new Map();
function readFacts(facts) {
  let r = kept.get(facts); if (r) return r;
  const known = oneMark(facts), lines = known.split('\n'), short = lines.filter((l) => l.trim().split(/\s+/).length <= 4), words = (l) => l.toLowerCase().match(WORD) || [];
  r = { known, low0: known.toLowerCase(), names: namesOf(known), long: longNames(known), short: short.map((l) => l.toLowerCase()), titles: new Set(short.flatMap(words)),
    // A shop whose English or Amharic fact uses such a word means it as the name of something: "Buna qalaa costs 60 birr".
    elsewhere: new Set(lines.filter((l) => script(l) !== 'latin' || /(?<!\p{L})(?:the|is|are|we|and|for|costs?|birr|you)(?!\p{L})/iu.test(l)).flatMap(words)) };
  if (kept.size >= 30) kept.delete(kept.keys().next().value); kept.set(facts, r); return r;
}
// Returns the words of another language, or [].
export function otherTongue(text, lang, facts, asked = '') {
  const { known, low0, names, long, short, titles, elsewhere } = readFacts(facts), mine = new Set((oneMark(asked).toLowerCase().match(WORD) || []));
  let s = oneMark(text).replace(LINK, ' '); const out = [], { english, foreign: others } = LISTS[lang] || { english: new Set(), foreign: new Set() };
  // What stands in brackets, the way the facts write it, is a name beside its translation: "Selam Building (ሰላም ሕንፃ)".
  s = s.replace(/\(([^()]{2,60})\)/gu, (m, x) => (low0.includes(x.trim().toLowerCase()) && !/\d/.test(x) && x.trim().split(/\s+/).length < 5 ? ' ' : m));
  const low = s.toLowerCase(); for (const n of long) if (low.includes(n.toLowerCase())) s = s.replace(new RegExp(`(?<![${/[\u1200-\u137f]/.test(n) ? '\\p{L}' : '\\p{Script=Latin}'}\\d])${escape(n)}(?![\\p{L}\\d])`, 'giu'), ' ');
  const all = [...s.matchAll(WORD)];
  // "Kireemii Nivea": a word beside a name, the way a short line of the facts writes both.
  const beside = (i) => { const w = all[i][0].toLowerCase(), n = all[i + 1]?.[0]; return Boolean(n) && CAP.test(n) && short.some((l) => l.includes(`${w} ${n.toLowerCase()}`)); };
  // When most of the answer is in the other language, it is written in that one, and the language that was named is wrong. Another check looks at that.
  const small = all.map((m) => m[0].toLowerCase()), count = (set) => small.filter((w) => set.has(w)).length, hits = count(others), theirs = hits > 0 && (lang === 'en' ? count(PLAIN) >= Math.max(1, hits - 1) : small.length >= 4 * hits);
  for (const [i, m] of all.entries()) {
    const w = m[0].replace(/[-'’]+$/, ''), low = w.toLowerCase();
    if (UNIT.test(w) || mine.has(low) || PLACES.has(low)) continue;
    if (/[\u1200-\u135a]/.test(w)) {
      // Letters of two alphabets in one word: "ከWiixata".
      const latin = /^[\u1200-\u135a]{1,3}([a-z][a-z'’-]+)$/iu.exec(w)?.[1];
      if (latin && lang === 'am') { const l = latin.toLowerCase(); if (DAYS.includes(l) || OM_DAY.test(l) || (!names.has(l) && english.has(l)) || (!names.has(l) && !elsewhere.has(l) && oromoWord(l) === 'small')) out.push(latin); continue; }
      if (lang !== 'am' && lang !== 'ar' && KNOWN.includes(lang || 'en') && /^[\u1200-\u135a]+$/u.test(w) && (AMHARIC.test(w) || good(w) || VERB.test(w) || !low0.includes(w))) out.push(w);
      continue;
    }
    if (lang !== 'om' && /^\d+-?ff?aa?$/i.test(w)) { out.push(w); continue; }
    if (!/^[\p{Script=Latin}][\p{Script=Latin}'’-]*$/iu.test(w)) continue;
    // A capital letter that the facts write too, in the middle of a sentence, makes it a name.
    if (CAP.test(w) && (names.has(low) || person(w, known))) continue;
    if (lang !== 'en' && english.has(low) && !(low === 'open' && CAP.test(w) && lang !== 'am' && lang !== 'om')) { out.push(w); continue; }
    if (lang && lang !== 'en' && ['free', 'included', 'sold', 'guests', 'rooms'].includes(low) && !CAP.test(w) && !titles.has(low)) { out.push(w); continue; }
    if (['am', 'ar'].includes(lang) && low === 'birr') { out.push(w); continue; }
    // "La Livraison" may be a name, and so may a street.
    if (others.has(low) && !CAP.test(w) && !titles.has(low) && theirs) { out.push(w); continue; }
    if (lang === 'om' || (elsewhere.has(low) && !OM_DAY.test(low))) continue;
    if (['es', 'pt', 'fr', 'de'].includes(lang) && ['lama', 'mana', 'bona', 'cina', 'mara', 'barata', 'tola', 'fida', 'bara', 'dura'].includes(low)) continue;
    // The name of a product may be Oromo: "Buna qalaa". It stands in a short line of the facts, and is left alone.
    const what = oromoWord(low); if (what && (OM_DAY.test(low) || (!beside(i) && (what === 'small' || !titles.has(low))))) out.push(w);
  }
  return [...new Set(out)];
}
export const mixedTongue = (text, lang, facts, asked) => { const list = otherTongue(text, lang, facts, asked); return list.length ? `everyday words of another language stand in it: ${list.slice(0, 6).join(', ')}. Write them in the language of the answer` : ''; };
