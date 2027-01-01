// Lists every text of the owner's pages, guides and emails that needs a translation, by reading the source.
//   node scripts/words.js            how many there are, and which ones have no translation
//   node scripts/words.js --all      every text, as JSON
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { texts } from '../src/i18n.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
// Admin and setup are for the app's owner alone and stay in English.
export const FILES = ['pages/site.js', 'pages/owner.js', 'pages/extras.js', 'pages/shopping.js', 'pages/shop-page.js', 'pages/truth.js', 'truth.js', 'pages/phone.js', 'pages/trust.js', 'pages/write.js', 'support.js', 'push.js', 'pages/guides.js', 'pages/legal.js', 'pages/layout.js', 'pages/parts.js', 'pages/path.js', 'ready.js', 'tips.js', 'app.js', 'answer.js', 'auth.js', 'billing.js', 'bot.js', 'bot-order.js', 'bot-shop.js', 'waits.js', 'customers.js', 'pages/customers.js', 'pages/wait.js', 'orders.js', 'getpaid.js', 'pages/getpaid.js', 'pages/bookings.js', 'pages/holiday.js', 'bookings.js', 'jobs.js', 'plans.js', 'posts.js', 'clear.js', 'restore.js', 'notices.js', 'report.js', 'telegram.js', 'time.js', 'why.js', 'http.js', 'remove.js', 'webpage.js', 'hand.js', 'transfer.js', 'pages/transfer.js', 'pages/ready.js', 'pages/leaflet.js', 'invites.js', 'receipt.js', 'pages/kinds.js', 'usage.js', 'testers.js', 'pages/photo-list.js', 'hand-texts.js', 'paying.js'].filter((f) => fs.existsSync(path.join(ROOT, f)));
// Calls whose plain strings are read by a person.
const CALLS = new Set(['T', 'N', 'later', 'head', 'empty', 'stat', 'task', 'menu', 'meter', 'note', 'HttpError', 'step', 'link', 'dock', 'to', 'sheet', 'box', 'list', 'line', 'title', 'about', 'button', 'label', 'tab', 'press', 'pays', 'box']);

// These are only ever read by the app's owner or by another computer, and stay in English.
const ENGLISH = new Set(['This app has no web address yet. Set BASE_URL in the settings of your server.', 'Connect Polar first.', 'This token belongs to another Polar account, and you have customers who pay through the one you use now. Keep using that one, or end their plans in Polar first.', 'Invalid signature', 'Invalid payload', 'Not allowed', 'Invalid message', 'Starting again', 'Your app is open, so nobody needs a private link.', 'Admin', 'Your whole app']);
// A small reader of JavaScript: enough to tell strings, templates, comments and patterns apart.
export function read(src) {
  const found = [], stack = []; let i = 0, last = '';
  const inCall = () => stack.some((s) => s.call), quoted = (q) => { let s = ''; i++; while (src[i] !== q) { if (src[i] === '\\') { const c = src[++i]; if (c === 'n') s += '\n'; else if (c === 'u') { s += String.fromCharCode(parseInt(src.slice(i + 1, i + 5), 16)); i += 4; } else s += c; i++; } else s += src[i++]; } i++; return s; };
  const code = (end) => {
    let word = '';
    for (; i < src.length;) {
      const c = src[i];
      if (end && c === '}' && !stack.at(-1)?.brace) return;
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; continue; }
      if (c === '/' && /^$|[([{,;=:!&|?+\-*%<>~^]|\b(?:return|typeof|case)$/.test(last)) { let set = false; i++; while (src[i] !== '/' || set) { if (src[i] === '\\') i++; else if (src[i] === '[') set = true; else if (src[i] === ']') set = false; i++; } i++; while (/[a-z]/.test(src[i])) i++; last = 'x'; word = ''; continue; }
      if (c === "'" || c === '"') { const s = quoted(c), key = /^\s*:/.test(src.slice(i, i + 3)) && /[{,]$/.test(last); if (inCall() && !key) found.push({ s, sure: ['N', 'T', 'stat'].includes(stack.at(-1)?.call) }); last = 'x'; word = ''; continue; }
      if (c === '`') { template(word); last = 'x'; word = ''; continue; }
      if (/[\w$]/.test(c)) { let w = ''; while (/[\w$]/.test(src[i])) w += src[i++]; word = w; last = w; continue; }
      if (c === '(') { stack.push({ call: CALLS.has(word) && word }); } else if (c === '{') stack.push({ brace: true }); else if (c === '[') stack.push({}); else if (c === ')' || c === ']' || c === '}') stack.pop();
      if (!/\s/.test(c)) { last = c; if (c !== '`') word = ''; }
      i++;
    }
  };
  const template = (tag) => {
    const parts = ['']; i++;
    while (src[i] !== '`') {
      if (src[i] === '\\') { const c = src[i + 1]; parts[parts.length - 1] += c === 'n' ? '\n' : c; i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') { i += 2; const keep = stack.splice(0); code(true); stack.push(...keep); i++; parts.push(''); continue; }
      parts[parts.length - 1] += src[i++];
    }
    i++;
    if (tag === 'html') found.push({ parts }); else if (tag === 'T') found.push({ s: parts.map((p, k) => (k ? `{${k}}${p}` : p)).join('') }); else if (inCall()) found.push({ loose: parts.join('…') });
  };
  code(false);
  return found;
}
const human = (s) => /\p{L}{2}/u.test(s) && (/^[\p{Lu}"“]/u.test(s) || / /.test(s)) && !/^[\w./:?=&#%-]*[/=#][\w./:?=&#%-]*$/.test(s) && !/^(?:SELECT|UPDATE|INSERT|DELETE) /.test(s);
export function all() {
  const out = new Map(), loose = [];
  for (const f of FILES) for (const x of read(fs.readFileSync(path.join(ROOT, f), 'utf8'))) {
    const put = (k) => { if (!out.has(k) && !ENGLISH.has(k)) out.set(k, f); };
    if (x.parts) texts(x.parts, (k) => { put(k); }); else if (x.s !== undefined) { if (x.sure || human(x.s) || x.s === '{1}: {2}') put(x.s); } else if (human(x.loose)) loose.push(`${f}: ${x.loose}`);
  }
  return { keys: out, loose };
}
if (process.argv[1]?.endsWith('scripts/words.js')) {
  const { keys, loose } = all();
  if (process.argv.includes('--all')) console.log(JSON.stringify([...keys].map(([k, f]) => [f, k]), null, 1));
  else {
    console.log(`${keys.size} texts, ${[...keys.keys()].join(' ').split(' ').length} words. ${loose.length} are put together from pieces and can't be found.`);
    for (const x of loose.slice(0, 200)) console.log('  loose', x.slice(0, 160).replace(/\n/g, ' '));
    for (const l of ['am', 'om']) { const book = (await import(`../src/words/${l}.js`)).default, no = [...keys.keys()].filter((k) => !(k in book)), old = Object.keys(book).filter((k) => !keys.has(k)); console.log(`${l}: ${no.length} without a translation, ${old.length} no longer used`); for (const k of no.slice(0, Number(process.argv[2]) || 0)) console.log('   ', k); }
  }
}
