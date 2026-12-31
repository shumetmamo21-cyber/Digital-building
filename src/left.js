// Whether a text leaves out something that a question names.
import { oneMark } from './digits.js';
import { DAYS } from './claims.js';
import { placesIn } from './places.js';
import { group, same, thing, words } from './whose.js';

// "How much is delivery to Adama and to Jimma?", and only Jimma is left: nearly all words are the same, but Adama was answered. So a name, a
// product, a place, a day or a number of the question that the left part does not hold says that something was answered. A word such as "it" can
// stand for the only product.
const IT = /(?<!\p{L})(?:it|its|they|them|this|that|one|ones|inni|isheen|isaan|isa|ishee)(?!\p{L})|እሱ|እሷ|እነሱ|ይህ/iu;
const NAMES = /(?<=[\p{L}\p{M}\d,;:]\s+)\p{Lu}[\p{L}\p{M}'-]{2,}/gu;
export function leftOut(question, missing) {
  const q = words(question), m = words(missing), gone = (list) => list.some((w) => !m.some((x) => same(x, w)));
  const days = (s) => DAYS.flatMap((d, i) => (d.test(s) ? [i] : [])), there = placesIn(missing), low = missing.toLowerCase();
  if ([...placesIn(question)].some((p) => !there.has(p)) || days(question).some((d) => !days(missing).includes(d))) return true;
  if ((oneMark(question).match(/\d+(?:[.,:]\d+)*/g) || []).some((n) => !oneMark(missing).includes(n))) return true;
  const things = q.filter(thing), kinds = new Set(things.map(group)).size;
  if (gone(things) && !(kinds === 1 && IT.test(missing))) return true;
  return (question.match(NAMES) || []).some((n) => !low.includes(n.toLowerCase().slice(0, Math.max(3, n.length - 2))) && !m.some((x) => words(n).some((w) => same(w, x))) && !placesIn(n).size && !days(n).length);
}
