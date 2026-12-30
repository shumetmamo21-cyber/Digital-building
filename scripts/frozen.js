// Shows that nothing which understands a question, gives facts to the AI or checks an answer changed after a commit.
//   node scripts/frozen.js 831bf38
// It follows every file that the answers load, so that none is forgotten, and asks git about each.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const since = process.argv[2] || '831bf38', seen = new Set();
// What the answers only pass things on to: words for the owner's pages, the plan's limits, numbers and mail.
const OTHER = new Set(['src/i18n.js', 'src/html.js', 'src/crypto.js', 'src/usage.js', 'src/plans.js', 'src/words/am.js', 'src/words/om.js']);
const follow = (file) => {
  if (seen.has(file) || OTHER.has(file) || !fs.existsSync(file)) return;
  seen.add(file);
  for (const [, to] of fs.readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+)'/g)) follow(path.join(path.dirname(file), to));
};
for (const f of ['src/answer.js', 'src/guard.js', 'src/facts.js', 'src/products.js', ...fs.readdirSync('src/ai').map((f) => `src/ai/${f}`)]) follow(f);
const changed = execFileSync('git', ['diff', '--stat', `${since}`, '--', ...seen, 'src/ai', 'eval'], { encoding: 'utf8' }).trim();
console.log(`${seen.size} files that the answers use, and the folders src/ai and eval, compared with ${since}:`);
console.log(changed || 'nothing changed');
console.log([...seen].sort().join(' '));
process.exitCode = changed ? 1 : 0;
