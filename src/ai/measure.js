// Measures how much room the largest allowed set of facts takes when it is written in Amharic, which needs far more tokens than English.
import { PLANS } from '../plans.js';
import { STRINGS } from '../lang.js';

// So many facts, with so many letters in all. Built from real Amharic sentences.
export function amharic(count, chars) {
  const each = Math.floor(chars / count), words = Object.values(STRINGS.am).join(' ').replace(/[a-z]/gi, '').split(/\s+/).filter(Boolean), out = [];
  let i = 0;
  for (let id = 1; id <= count; id++) {
    let text = '';
    while (text.length < each) text += `${words[i++ % words.length]} `;
    out.push({ id: 100000 + id, topic: text.slice(0, 10), body: text.slice(10, each) });
  }
  return out;
}
// As many as the largest plan allows.
export function largestAmharic() {
  const most = Object.values(PLANS).reduce((a, b) => (b.factChars > a.factChars ? b : a)), facts = amharic(most.facts, most.factChars);
  return { facts, chars: facts.reduce((n, f) => n + f.topic.length + f.body.length, 0) };
}
export async function measure(app) {
  const { facts, chars } = largestAmharic(), model = `${app.ai.name}/${app.config.ai.model}`, tokens = await app.ai.largest?.(facts);
  if (!tokens || app.closed) return null;
  const r = { at: app.now(), model, chars, facts: facts.length, tokens };
  app.db.run("INSERT INTO settings(name,value) VALUES('amharic_size',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", JSON.stringify(r));
  return r;
}
export const measured = (app) => { try { const r = JSON.parse(app.db.get("SELECT value FROM settings WHERE name='amharic_size'")?.value); return r.model === `${app.ai.name}/${app.config.ai.model}` ? r : null; } catch { return null; } };
