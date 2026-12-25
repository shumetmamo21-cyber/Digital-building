// A question goes to the owner, and it is about one product that is sold out. Then the visitor may hear that much, in a set line that plain code
// writes from the shop's own list or facts: "Sold out right now: Honey." It never holds a price, a date or a guess about when it comes back.
import { MONTHS, dayNumber, dayOf } from './calendar.js';
import { CURRENCY } from './money.js';
import { group, plain, same, thing, words } from './whose.js';

export const SOLD = /sold[ -]?out|out of stock|አልቋል|ያለቀ|አለቀ|dhumat|agotad|épuisé|esgotad|ausverkauft|نفد|نفذ/iu;
// "If it is sold out", "often sold out" and "never sold out" don't say that it is sold out now.
const MAYBE = /(?<!\p{L})(?:if|when|whenever|once|unless|until it|often|sometimes|usually|always|never|not|no|isn't|aren't|was|were|had|yesterday|last|soon|almost|nearly|quickly|fast|may|might|can|could|will|some|si|cuando|quand|wenn|yoo|yommuu|yeroo|hin|miti)(?!\p{L})|ካለቀ|ሲያልቅ|ከሆነ|አይደለም|አላ\p{L}*ም|አንዳንድ|ነበር/iu;
const FILL = /(?<!\p{L})(?:right now|now|at the moment|currently|temporarily|already|today|this week|until|till|and|it|they|he|she|this|these|is|are|has|have|been|amma|kan|jira|ahora|maintenant|zurzeit|gerade)(?!\p{L})|አሁን|ለጊዜው|ዛሬ|ነው|ናቸው|እስከ/giu;
const DATE = new RegExp(`(?:${MONTHS.join('|')})(?: \\d{1,2})?(?:,? \\d{4})?`, 'gu');
const IT = /^\s*(?:it|they|this|these|both|both are|inni|isheen|isaan|እሱ|እሷ|እነሱ|ይህ)(?!\p{L})|^\s*(?:sold|out of|አልቋል|አሁን አልቋል|amma dhumat|dhumat)/iu;
const names = (s) => words(s).filter((w) => w.k[0] !== '#'), sizes = (s) => words(s).filter((w) => /^#[\d.]+[a-z]+$/.test(w.k));
const has = (list, w) => list.some((x) => same(x, w));

// "Sold out" is none left. "It has been sold" says that somebody bought it, and a customer may take that for one piece, or for a thing that was
// never for sale to them. Amharic and Afaan Oromo have a word of their own for each, and the AI took the wrong one.
const BOUGHT = /ተሽጧል|ተሸጧል|ተሽጠዋል|ተሸጠዋል|ተሽጣለች|ተሸጧል|(?<!\p{L})gurguram(?:eera|teetti|teerti|aniiru|aniiruu|e)(?!\p{L})/iu;
export const beenSold = (text, sources) => (BOUGHT.test(text) && !SOLD.test(text) && sources.some((s) => SOLD.test(s)) && !sources.some((s) => BOUGHT.test(s)) ? 'it says "has been sold" where the facts say "sold out", which is አልቋል in Amharic and dhumateera in Afaan Oromo' : '');

// Whether this fact says now that its own subject is sold out. A date in it that has passed, or that has no year, makes that uncertain.
function gone(f, today) {
  const topic = names(f.topic);
  if (!topic.length || f.topic.length > 60 || /[?？፧؟]/.test(f.topic) || new RegExp(CURRENCY, 'iu').test(f.topic.replace(/\p{L}*[-/]\p{L}*/gu, '')) || !SOLD.test(f.body)) return false;
  if ((f.body.match(DATE) || []).some((d) => { const m = /^(\p{L}+) (\d{1,2}),? (\d{4})$/u.exec(d); return !m || dayNumber({ y: +m[3], m: MONTHS.indexOf(m[1]) + 1, d: +m[2] }) <= today; })) return false;
  const lines = f.body.split(/(?<=[.!?።])\s+|\n+/), at = lines.findIndex((l) => SOLD.test(l)), line = lines[at];
  if (MAYBE.test(line)) return false;
  const rest = names(line.replace(DATE, ' ').replace(new RegExp(`(?:${SOLD.source})[\\p{L}\\p{M}]*`, 'giu'), ' ').replace(FILL, ' '));
  if (rest.some((w) => !has(topic, w))) return false;
  // "It is sold out": what the fact spoke of before has to be its subject, and one thing only.
  if (rest.length) return true;
  if (!IT.test(line)) return false;
  const before = lines.slice(0, at).join(' '); if (!before) return true;
  return names(before).some((w) => has(topic, w)) && (before.match(/\d[\d,.]*/g) || []).length <= 3 && !/(?<!\p{L})(?:and|or|fi|other|another)(?!\p{L})|እና|ወይም|ሌላ/iu.test(before);
}
// The subject of the one sold out product that the question names, or ''. `facts` are in their clear form.
export function soldOut(question, facts, now) {
  const today = dayNumber(dayOf(now)), asked = words(question), out = facts.filter((f) => gone(f, today)).filter((f) => {
    const topic = names(f.topic);
    if (!topic.every((w) => has(asked, w))) return false;
    // "Honey, 1 kg" is sold out and "Honey, 5 kg" is not: the question has to say which one.
    const near = facts.filter((g) => g !== f && !gone(g, today) && names(g.topic).length && topic.every((w) => has(names(g.topic), w)));
    if (near.some((g) => sizes(g.topic).length) && !(sizes(f.topic).length && sizes(f.topic).every((w) => asked.some((x) => x.k === w.k)))) return false;
    // A question that names another product too is not about this one alone.
    return !asked.some((w) => !has(topic, w) && (thing(w) || (plain(w) && w.k.length > 3)) && facts.some((g) => g !== f && has(names(g.topic), w) && (thing(w) || group(w) < 0)));
  });
  return new Set(out.map((f) => f.topic)).size === 1 ? out[0].topic : '';
}
