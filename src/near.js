// A shop on the largest plan can have 800 facts. The AI reads all of them to write an answer. The two looks at that answer then only need the facts
// that it used and those that speak of the same thing, so that a condition or another price that stands in another fact is still seen. That costs a
// fraction, and a look finds its fact sooner. A shop with few facts gets all of them, as in the tests on the Setup page.
import { same, words } from './whose.js';

// About how many tokens a text takes: one and a half for a letter of Amharic, and a third for others.
export const about = (s) => { const am = (s.match(/[\u1200-\u137f]/g) || []).length; return am * 1.5 + (s.length - am) / 3; };
// Below this, reading them again from the AI's memory is as cheap as sending a few. FEW is what goes along on top of the facts that were used.
export const MANY = 20000, FEW = 900;
const kept = new Map(), read = (f) => { const key = `${f.topic}\n${f.body}`; let r = kept.get(key); if (!r) { if (kept.size > 20000) kept.clear(); r = { size: about(key) + 15, top: words(f.topic).filter(strong), all: words(key).filter(strong) }; kept.set(key, r); } return r; };
const strong = (w) => w.k[0] === '=' || (w.k[0] !== '#' && w.k.length > 2);
// Returns all facts, or the fewer ones for a look, in the same order. `used` are the ids that the answer names.
export function forLooks(facts, used, question, answer) {
  if (facts.reduce((n, f) => n + about(`${f.topic}${f.body}`) + 15, 0) <= MANY) return { facts, few: false };
  const mine = new Set(used), own = facts.filter((f) => mine.has(f.id)).map(read), ask = words(question).filter(strong), said = words(answer).filter(strong);
  // What the question asks for and what the used facts are about count most. Every other word in common counts a little.
  const most = [...ask, ...own.flatMap((r) => r.top)], less = [...said, ...own.flatMap((r) => r.all)], hits = (list, to) => list.filter((w) => to.some((x) => same(w, x))).length;
  const list = facts.filter((f) => !mine.has(f.id)).map((f) => { const r = read(f); return { f, r, n: 6 * hits(r.top, most) + 3 * hits(r.all, most) + hits(r.all, less) }; }).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.f.id - b.f.id);
  let left = FEW; const take = new Set(mine);
  for (const { f, r } of list) { if (r.size > left) continue; left -= r.size; take.add(f.id); if (left < 40) break; }
  return { facts: facts.filter((f) => take.has(f.id)), few: true };
}
