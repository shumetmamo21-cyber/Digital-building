// One answer, one language. The AI once wrote an Amharic answer with "bira" and "darbii 3ffaa" of an Oromo fact in it, and nobody could read it. This finds
// everyday words of another language in an answer. Names of places, people, products and brands stay as they are, and so do units and what the visitor wrote.
import { oneMark } from './digits.js';
import { oromoWord } from './gloss.js';
import { script } from './lang.js';
import { SAME } from './whose.js';

// Everyday English that nobody leaves standing in an answer in another language. Words that people borrow, such as "delivery" and "size", are not here.
const ENGLISH = { en: [],
  all: 'the and is are was were we you our your with without from until every each only near behind opposite floor closed because please have has can not this that these those which when where days hours weeks months'.split(' '),
  // Words that mean something in the language of the answer.
  es: ['has'], fr: [], pt: ['has'], de: ['was', 'floor'], om: [], am: [], ar: [],
};
// Amharic words that are no name. The dictionary of the prices has the products, and these are the small words around them.
const AMHARIC = /^(?:በ|ከ|የ|ለ|እስከ|ስለ)?(?:ነው|ናቸው|ነን|አለ|አለን|አላቸው|የለም|የለንም|ብር|ሰዓት|ቀን|ቀናት|ሳምንት|ወር|ዓመት|ፎቅ|አጠገብ|አካባቢ|ፊት|ለፊት|ጀርባ|ጎን|ውስጥ|ላይ|እና|ወይም|ጀምሮ|ድረስ|ብቻ|ነፃ|ክፍት|ዝግ|አልቋል|ዋጋ|ዋጋው|ስልክ|ቁጥር|ሕንፃ|ህንፃ|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ሃሙስ|ዓርብ|አርብ|ቅዳሜ|እሁድ|ጠዋት|ከሰዓት|ማታ|ቤት|ቤታችን|ሱቅ|ሱቃችን|እንገኛለን|እንሠራለን|እንሰራለን|ይገኛል|እናደርሳለን|እንከፍታለን|እንዘጋለን)$/u;
const GOODS = new Set(SAME.flatMap((l) => l.filter((w) => /[\u1200-\u137f]/.test(w) && !/[ *]/.test(w))));
const WORD = /[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu, UNIT = /^(?:am|pm|mg|g|kg|gm|ml|l|cl|cm|mm|m|km|gb|tb|mb|mah|w|v|inch|hz|spf|xs|s|xl|xxl)$/i;
const LINK = /\S+@\S+|(?:https?:\/\/|www\.)\S+|(?<![\p{L}\d])@\w+|(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/giu;
const CAP = /^\p{Lu}/u;
// A name of several words may hold small ones: "Head and Shoulders". Such names are taken out in one piece.
const LONG = /\p{Lu}[\p{L}\p{M}\d'’-]*(?:\s+(?:and|of|the|for|by|&)(?:\s+the)?\s+\p{Lu}[\p{L}\p{M}\d'’-]*)+/gu;
// The words that the facts write with a capital letter although no sentence begins there.
function namesOf(facts) {
  const out = new Set();
  for (const m of facts.matchAll(/\p{Lu}[\p{L}\p{M}'’-]*/gu)) if (/[\p{L}\p{M}\d,)"”]\s+$/u.test(facts.slice(Math.max(0, m.index - 12), m.index))) out.add(m[0].toLowerCase());
  return out;
}
// Returns the words of another language, or [].
export function otherTongue(text, lang, facts, asked = '') {
  const known = oneMark(facts), names = namesOf(known), mine = new Set((oneMark(asked).toLowerCase().match(WORD) || []));
  const s = [...known.matchAll(LONG)].reduce((x, m) => x.replaceAll(m[0], ' '), oneMark(text).replace(LINK, ' ')), out = [];
  // "Birr" is written so in every language with Latin letters. Of languages that the app doesn't know, some share small words with English.
  const english = new Set(ENGLISH[lang] ? [...ENGLISH.all.filter((w) => !ENGLISH[lang].includes(w)), ...(['am', 'ar'].includes(lang) ? ['birr'] : [])] : []);
  // A shop whose English or Amharic fact uses such a word means it as the name of something: "Buna qalaa costs 60 birr".
  const elsewhere = new Set(known.split('\n').filter((l) => script(l) !== 'latin' || /(?<!\p{L})(?:the|is|are|we|and|for|costs?|birr|you)(?!\p{L})/iu.test(l)).flatMap((l) => l.toLowerCase().match(WORD) || []));
  const titles = new Set(known.split('\n').filter((l) => l.trim().split(/\s+/).length <= 4).flatMap((l) => l.toLowerCase().match(WORD) || []));
  for (const m of s.matchAll(WORD)) {
    const w = m[0].replace(/[-'’]+$/, ''), low = w.toLowerCase();
    if (UNIT.test(w) || mine.has(low)) continue;
    if (/^[\u1200-\u135a]+$/u.test(w)) { if (lang !== 'am' && ENGLISH[lang || 'en'] !== undefined && (AMHARIC.test(w) || GOODS.has(w))) out.push(w); continue; }
    if (lang !== 'om' && /^\d+-?ff?aa?$/i.test(w)) { out.push(w); continue; }
    if (!/^[a-z][a-z'’-]*$/i.test(w)) continue;
    // A capital letter that the facts write too, in the middle of a sentence, makes it a name.
    if (CAP.test(w) && names.has(low)) continue;
    if (lang !== 'en' && english.has(low)) { out.push(w); continue; }
    if (lang === 'om' || elsewhere.has(low)) continue;
    // The name of a product may be Oromo: "Buna qalaa". It stands in a short line of the facts, and is left alone.
    const what = oromoWord(low); if (what === 'small' || (what === 'goods' && !titles.has(low))) out.push(w);
  }
  return [...new Set(out)];
}
export const mixedTongue = (text, lang, facts, asked) => { const list = otherTongue(text, lang, facts, asked); return list.length ? `everyday words of another language stand in it: ${list.slice(0, 6).join(', ')}. Write them in the language of the answer` : ''; };
