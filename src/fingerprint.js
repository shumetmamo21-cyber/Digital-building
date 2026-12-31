// One short code for everything that makes and checks an answer: the files, the AI, and its switches. A test result counts only while its code is the same
// as now. A change of pages, colours or mail does not change it.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// What the answers only pass things on to: words for the owner's pages, the plan's limits, numbers and mail.
const OTHER = new Set(['src/i18n.js', 'src/html.js', 'src/crypto.js', 'src/usage.js', 'src/plans.js', 'src/words/am.js', 'src/words/om.js', 'src/ai/measure.js', 'src/ai/price.js', 'src/ai/standin.js']);
const START = ['src/answer.js', 'src/guard.js', 'src/facts.js', 'src/products.js', 'src/ai/index.js', 'src/ai/prompts.js'], TESTS = ['eval/run.js', 'eval/all.js', 'eval/second.js'];
export function files(from = START, root = ROOT) {
  const seen = new Set();
  const follow = (f) => {
    if (seen.has(f) || OTHER.has(f) || !fs.existsSync(path.join(root, f))) return;
    seen.add(f);
    for (const [, to] of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+)'/g)) follow(path.posix.join(path.posix.dirname(f), to));
  };
  for (const f of from) follow(f);
  return [...seen].sort();
}
const code = (list, root = ROOT) => { const h = createHash('sha256'); for (const f of list) h.update(f).update('\0').update(fs.readFileSync(path.join(root, f))).update('\0'); return h.digest('hex').slice(0, 10); };
let answers = '', questions = '';
export const answersCode = () => (answers ||= code(files()));
// The questions of the tests, and what a right answer must hold.
export const questionsCode = () => (questions ||= code(files(TESTS).filter((f) => f.startsWith('eval/')).concat(fs.existsSync(path.join(ROOT, 'eval/apart.json')) ? ['eval/apart.json'] : [], ['eval/second.json'])));
export const switches = (ai) => ({ exact: !!ai.exact, second: !!ai.doubleCheck, third: !!ai.thirdLook, effort: ai.effort });
// What a result was made with. `name` is the service, such as "anthropic".
export const fingerprint = (name, ai) => createHash('sha256').update(JSON.stringify([answersCode(), `${name}/${ai.model}`, switches(ai)])).digest('hex').slice(0, 10);
