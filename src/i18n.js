// The owner's pages, guides and emails in other languages. The words stay where they are, in English, in the pages.
// For another language, html`...` and T`...` look the same words up in src/words/<language>.js. What has no translation yet stays in English.
import { AsyncLocalStorage } from 'node:async_hooks';
import am from './words/am.js';
import om from './words/om.js';

export const UI = { en: 'English', am: 'አማርኛ', om: 'Afaan Oromoo' };
export const isUi = (l) => Object.hasOwn(UI, l || '');
const BOOKS = { am, om };
const now = new AsyncLocalStorage();
// For whoever reads it, not for whoever happens to be asking now. Somebody without a language yet gets English.
export const withLang = (l, fn) => now.run({ lang: isUi(l) ? l : 'en' }, fn);
// For the web server: one box for each request, filled once it is known who asks.
export const inBox = (fn) => now.run({ lang: 'en' }, fn);
// chosen: this person picked it themselves, with the menu or a link.
export const setLang = (lang, chosen = false) => { const s = now.getStore(); if (s) { s.lang = isUi(lang) ? lang : 'en'; s.chosen = chosen; } };
export const wasChosen = () => !!now.getStore()?.chosen;
// A sentence that is put together ends as its language does.
export const dot = () => (lang() === 'am' ? '።' : '.');
// A test can put every page into one language, whoever asks.
export const forTests = { lang: '' };
export const lang = () => forTests.lang || now.getStore()?.lang || 'en';
// Which language somebody gets: the one in the link, their own choice, or the first one of their browser that we have.
export function pickUi({ asked, account, cookie, browser }) {
  for (const l of [asked, account, cookie]) if (isUi(l)) return l;
  return String(browser || '').toLowerCase().split(',').map((x) => x.trim().split(/[-;]/)[0]).find(isUi) || 'en';
}
// Tests use the language "xx": each text that has a translation comes back in ⟦brackets⟧, so what is left out can be seen.
const look = (l, key) => (l === 'xx' ? (Object.hasOwn(am, key) ? `⟦${key}⟧` : undefined) : Object.hasOwn(BOOKS[l] || {}, key) ? BOOKS[l][key] : undefined);

const MARK = /\u0001(\d+)\u0001/g, LETTER = /\p{L}{2}/u;
const INLINE = /^<\/?(?:a|b|i|em|span|code|small|strong|abbr)\b/i, ATTR = /(\s(?:placeholder|aria-label|title|alt|data-wait|data-confirm)=")([^"]*)(")/g;
// Turns \u00014\u0001 into {1}, {2} and so on in the order they stand, and remembers which was which.
const named = (s, order) => s.replace(MARK, (_, i) => { let k = order.indexOf(i); if (k < 0) k = order.push(i) - 1; return `{${k + 1}}`; });
const unnamed = (s, order) => s.replace(/\{(\d+)\}/g, (all, k) => (order[k - 1] === undefined ? all : `\u0001${order[k - 1]}\u0001`));

// Finds the texts of one template. `swap` gets each one and gives back what should stand there, or nothing.
export function texts(parts, swap) {
  const all = parts.map((p, i) => (i ? `\u0001${i - 1}\u0001${p}` : p)).join('');
  // Only a piece of a tag, such as ` class="on"`.
  if (/^\s*[\w-]+=/.test(all) && !all.includes('<')) return all;
  const one = (s, order, quote) => { const to = swap(named(s, order)); return to === undefined ? null : unnamed(quote ? to.replace(/"/g, '&quot;') : to, order); };
  let out = '', group = [];
  const quiet = (s) => !LETTER.test(s.replace(/<[^>]*>/g, '').replace(MARK, '').replace(/&#?\w+;/g, ''));
  // What stands at the top: whole elements such as <b>Save</b>, and the words between them.
  const pieces = (s) => {
    const list = []; let deep = 0, now = '';
    for (const [x] of s.matchAll(/<[^>]*>|[^<]+/g)) {
      if (x[0] !== '<') { if (deep) now += x; else list.push(x); continue; }
      now += x; deep += x[1] === '/' ? -1 : 1;
      if (deep <= 0) { list.push(now); now = ''; deep = 0; }
    }
    if (now) list.push(now);
    return list;
  };
  const say = (whole) => {
    if (quiet(whole)) return whole;
    // Spaces, tags around the text and a picture in front of it stay as they are, so that "<b>Save</b>" and "Save" are one text.
    const [, a, s, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(whole), list = pieces(s);
    if (list.length === 1 && s[0] === '<') { const m = /^(<(\w+)[^>]*>)([\s\S]*)(<\/\2>)$/.exec(s); if (m) return a + m[1] + say(m[3]) + m[4] + z; }
    if (list.length > 1 && list[0][0] === '<' && quiet(list[0])) return a + list[0] + say(list.slice(1).join('')) + z;
    // A value that touches the words with no space between, such as a small picture, is not a part of them.
    const before = /^(\u0001\d+\u0001)(?=[<\p{L}])/u.exec(s)?.[1], after = /[\p{L}.!?>](\u0001\d+\u0001)$/u.exec(s)?.[1];
    if (before) return a + before + say(s.slice(before.length)) + z;
    if (after) return a + say(s.slice(0, -after.length)) + after + z;
    // Elements side by side, such as two buttons: each one is a text.
    if (list.filter((x) => x[0] === '<' && !quiet(x)).length > 1 && list.every((x) => x[0] === '<' || quiet(x))) return a + list.map(say).join('') + z;
    const tags = [], stack = [], key = s.replace(/<(\/?)(\w+)[^>]*>/g, (tag, close, name) => { if (close) { const k = stack.pop(); if (k === undefined) return tag; tags[k][1] = tag; return `</${k + 1}>`; } tags.push([tag, `</${name}>`]); stack.push(tags.length - 1); return `<${tags.length}>`; }).replace(/\s+/g, ' ');
    const got = one(key, []);
    return a + (got === null ? s : got.replace(/<(\/?)(\d+)>/g, (same, close, k) => tags[k - 1]?.[close ? 1 : 0] ?? same)) + z;
  };
  const flush = () => { if (group.length) out += say(group.join('')); group = []; };
  for (const [token] of all.matchAll(/<[^>]*>|[^<]+/g)) {
    if (token[0] !== '<') { group.push(token); continue; }
    const tag = token.replace(ATTR, (whole, a, v, z) => (LETTER.test(v.replace(MARK, '')) ? a + (one(v, [], true) ?? v) + z : whole));
    if (INLINE.test(token)) group.push(tag); else { flush(); out += tag; }
  }
  flush();
  return out;
}
// The pieces of a template in the language of now: texts, and the numbers of the values between them.
const ready = new WeakMap();
export function inWords(parts) {
  const l = lang();
  if (l === 'en') return null;
  let mine = ready.get(parts);
  if (!mine) ready.set(parts, (mine = {}));
  return (mine[l] ||= texts(parts, (key) => look(l, key)).split('\u0001').map((x, i) => (i % 2 ? Number(x) : x)));
}
// A text outside of a page's markup: T('Saved.') or T`${n} facts`. What isn't a string comes back as it is.
export function T(parts, ...values) {
  const l = lang();
  if (!Array.isArray(parts)) return typeof parts !== 'string' || l === 'en' || !LETTER.test(parts) ? parts : look(l, parts) ?? parts;
  if (l === 'en') return parts.reduce((s, p, i) => s + values[i - 1] + p);
  const key = parts.map((p, i) => (i ? `{${i}}${p}` : p)).join('');
  return (look(l, key) ?? key).replace(/\{(\d+)\}/g, (all, k) => (k <= values.length ? values[k - 1] : all));
}
// A text with a number in it: N(n, '{1} question', '{1} questions'). {1} is the number, and {2} and so on are the other values.
export function N(n, one, more, ...values) {
  const l = lang(), key = n === 1 ? one : more, all = [Number(n).toLocaleString('en-US'), ...values];
  return ((l === 'en' ? key : look(l, key)) ?? key).replace(/\{(\d+)\}/g, (same, k) => (k <= all.length ? all[k - 1] : same));
}
// Marks a text, or a table of texts, that is translated later, when somebody reads it. It changes nothing. scripts/words.js finds what stands in it.
export const later = (words) => words;
// The name of a language for the browser, and for dates.
export const pageLang = () => (lang() === 'xx' ? 'en' : lang());

// "a, b, c", with the comma of the language.
export const listed = (all) => all.join(lang() === 'am' ? '፣ ' : ', ');
