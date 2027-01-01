// Shows that nothing which understands a question, gives facts to the AI or checks an answer changed after a commit.
//   node scripts/frozen.js 9cb4471
// It follows every file that the answers load, so that none is forgotten, and asks git about each.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { files } from '../src/fingerprint.js';

const since = process.argv[2] || '9cb4471', seen = files(['src/answer.js', 'src/guard.js', 'src/facts.js', 'src/products.js', ...fs.readdirSync('src/ai').map((f) => `src/ai/${f}`)]);
const changed = execFileSync('git', ['diff', '--stat', `${since}`, '--', ...seen, 'src/ai', 'eval'], { encoding: 'utf8' }).trim();
console.log(`${seen.length} files that the answers use, and the folders src/ai and eval, compared with ${since}:`);
console.log(changed || 'nothing changed');
console.log(seen.join(' '));
process.exitCode = changed ? 1 : 0;
