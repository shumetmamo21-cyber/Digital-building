// A new price list for a shop that has products already. A line that stands for a product which is there changes it, so that no product stands
// there twice with two prices, which would make the chat silent about both.
import { oneMark } from './digits.js';
import { MOST_KINDS, grouped, nameOf, unitOf } from './products.js';

const key = (s) => oneMark(String(s || '')).normalize('NFKC').toLowerCase().replace(/[\s\-–_.,:;'"()]+/gu, ' ').trim();
// "per kg" and "per cup" are two things, "kg" and "kilo" are one. A list that says nothing about it means the one that is there.
const SAME = [/^(?:kgs?|kilos?|kilo ?gram(?:me)?s?|በ?ኪሎ(?: ?ግራም)?|kiiloo?(?: ?giraamii)?)$/u, /^(?:l|lt|ltr|lit(?:er|re)s?|በ?ሊትር|liitira|liitirii)$/u];
const unitKey = (u) => { const k = key(u), i = SAME.findIndex((re) => re.test(k)); return k && !unitOf(String(u).trim()) ? 'one' : i < 0 ? k : `=${i}`; };
const sameUnit = (a, b) => !key(a) || !key(b) || unitKey(a) === unitKey(b);
// "Clay pot, small" is how the app itself writes the size "small" of "Clay pot", so a list can hold it in one piece.
const full = (name, kind) => key(`${name} ${kind || ''}`);

// `have` are the shop's products with their kinds, and `lines` what the list says. Gives back:
// changed: the products that are there, as they will be; fresh: the new ones; of: for each line, what happens to it:
// { is: 'new' | 'same' | 'price' | 'size' | 'name' | 'which', was: the price before, stock: 0 when it is sold out now, from and to: the name when it changes }
export function joinList(have, lines) {
  const now = have.map((p) => ({ ...p, key: key(p.name), kinds: p.kinds.map((k) => ({ ...k })) })), used = new Set(), changed = new Set(), rest = [];
  // A unit counts for the whole product. So a new one is only taken over when the list speaks of all its sizes.
  const units = new Map(), unitNow = (p) => p.unit || units.get(p) || '', near = (x) => (a, b) => (unitKey(unitNow(b)) === unitKey(x.unit)) - (unitKey(unitNow(a)) === unitKey(x.unit));
  const of = lines.map((x) => {
    const mine = now.filter((p) => p.key === key(x.name) && sameUnit(unitNow(p), x.unit)).sort(near(x)), at = (list, is) => list.flatMap((p) => p.kinds.filter((k) => is(p, k)).map((k) => [p, k]));
    const exact = at(mine, (p, k) => key(k.name) === key(x.kind)), hits = exact.length ? exact : at(now.filter((p) => sameUnit(unitNow(p), x.unit)).sort(near(x)), (p, k) => full(p.name, k.name) === full(x.name, x.kind));
    const about = (p) => { changed.add(p); if (x.unit && !p.unit) units.set(p, x.unit); if (x.about) p.about = x.about; };
    if (hits.length) {
      // The list says the same thing twice. With another price, the second one stays a product of its own, as in a first list.
      const free = hits.filter(([, k]) => !used.has(k)); if (!free.length) { if (x.price === null || hits.some(([, k]) => k.price === x.price)) return { is: 'same', was: x.price }; rest.push(x); return { is: 'new' }; }
      const was = free[0][1], other = free.some(([, k]) => x.price !== null && k.price !== x.price), before = { price: was.price, stock: was.stock };
      // Without a price in the list, the one that is there stays.
      for (const [p, k] of free) { used.add(k); about(p); if (x.price !== null) k.price = x.price; k.stock = x.stock; }
      return { is: other ? 'price' : 'same', was: before.price, stock: before.stock };
    }
    const p = mine[0]; if (!p) { rest.push(x); return { is: 'new' }; }
    const plain = p.kinds.find((k) => !k.name);
    if (!x.kind) return { is: 'which', kinds: p.kinds.map((k) => k.name) };
    // "Pot" becomes "Pot, small", so that no price without a size stays beside it. Not when another line of the list still speaks of the plain one.
    const spoken = plain && lines.some((y) => !y.kind && key(y.name) === p.key && sameUnit(unitNow(p), y.unit));
    if (plain && !spoken && !used.has(plain) && p.kinds.length === 1) { const was = plain.price; used.add(plain); about(p); plain.name = x.kind; if (x.price !== null) plain.price = x.price; plain.stock = x.stock; return { is: 'name', was, from: p.name, to: nameOf(p, plain) }; }
    if (plain || p.kinds.length >= MOST_KINDS) { rest.push(x); return { is: 'new' }; }
    const k = { id: 0, name: x.kind, price: x.price, stock: x.stock }; used.add(k); p.kinds.push(k); about(p); return { is: 'size' };
  });
  for (const [p, unit] of units) if (p.kinds.every((k) => used.has(k))) p.unit = unit;
  return { changed: [...changed].map(({ key: _, ...p }) => p), fresh: grouped(rest), of };
}
