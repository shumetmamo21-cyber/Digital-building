// Every made-up shop with its questions.
import { APART } from './apart.js';
import { SEEN } from './formerly-apart.js';
import { FACTS, QUESTIONS, SHOP } from './questions.js';
import { MARKET } from './products.js';
import { SHOPS } from './shops.js';

// `apart` marks the ones that nothing is ever tuned for.
export const ALL = [{ kind: 'crafts', name: SHOP.name, timezone: SHOP.timezone, facts: FACTS, questions: QUESTIONS }, ...SHOPS, MARKET]
  .map((s) => ({ ...s, questions: [...s.questions, ...(SEEN[s.name] || []), ...(APART[s.name] || []).map((c) => ({ ...c, apart: true }))] }));
export const COUNT = ALL.reduce((n, s) => n + s.questions.length, 0);
