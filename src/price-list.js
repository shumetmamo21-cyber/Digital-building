// A new price list for a shop that has products already. A line that stands for a product which is there changes it, so that no product stands
// there twice with two prices, which would make the chat silent about both.
import { oneMark } from './digits.js';
import { MOST_KINDS, grouped } from './products.js';

const key = (s) => oneMark(String(s || '')).normalize('NFKC').toLowerCase().replace(/[\s\-–_.,:;'"()]+/gu, ' ').trim();
// "per kg" and "per cup" are two things. A list that says nothing about it means the one that is there.
const sameUnit = (a, b) => !key(a) || !key(b) || key(a) === key(b);

// `have` are the shop's products with their kinds, and `lines` what the list says. Gives back:
// changed: the products that are there, as they will be; fresh: the new ones; of: for each line, what happens to it:
// { is: 'new' | 'same' | 'price' | 'size' | 'name' | 'which', was: the price before, stock: 0 when it is sold out now }
export function joinList(have, lines) {
  const now = have.map((p) => ({ ...p, key: key(p.name), kinds: p.kinds.map((k) => ({ ...k })) })), used = new Set(), changed = new Set(), rest = [];
  const of = lines.map((x) => {
    const mine = now.filter((p) => p.key === key(x.name) && sameUnit(p.unit, x.unit)).sort((a, b) => (key(b.unit) === key(x.unit)) - (key(a.unit) === key(x.unit)));
    const hits = mine.flatMap((p) => p.kinds.filter((k) => key(k.name) === key(x.kind)).map((k) => [p, k]));
    const about = (p) => { changed.add(p); if (x.unit) p.unit = x.unit; if (x.about) p.about = x.about; };
    if (hits.length) {
      // The list says the same thing twice. The second one stays a product of its own, as in a first list.
      const free = hits.filter(([, k]) => !used.has(k)); if (!free.length) { rest.push(x); return { is: 'new' }; }
      const was = free[0][1], other = free.some(([, k]) => x.price !== null && k.price !== x.price), before = { price: was.price, stock: was.stock };
      // Without a price in the list, the one that is there stays.
      for (const [p, k] of free) { used.add(k); about(p); if (x.price !== null) k.price = x.price; k.stock = x.stock; }
      return { is: other ? 'price' : 'same', was: before.price, stock: before.stock };
    }
    const p = mine[0]; if (!p) { rest.push(x); return { is: 'new' }; }
    const plain = p.kinds.find((k) => !k.name);
    if (!x.kind) return { is: 'which', kinds: p.kinds.map((k) => k.name) };
    // "Pot" becomes "Pot, small", so that no price without a size stays beside it.
    if (plain && !used.has(plain) && p.kinds.length === 1) { const was = plain.price; used.add(plain); about(p); plain.name = x.kind; if (x.price !== null) plain.price = x.price; plain.stock = x.stock; return { is: 'name', was }; }
    if (plain || p.kinds.length >= MOST_KINDS) { rest.push(x); return { is: 'new' }; }
    const k = { id: 0, name: x.kind, price: x.price, stock: x.stock }; used.add(k); p.kinds.push(k); about(p); return { is: 'size' };
  });
  return { changed: [...changed].map(({ key: _, ...p }) => p), fresh: grouped(rest), of };
}
