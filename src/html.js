// html`...` escapes every value put into it. Use raw() only for text this app wrote itself.
import { inWords } from './i18n.js';
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => MAP[c]);
class Html {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
export const raw = (s) => new Html(String(s));
const render = (v) => {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (v instanceof Html) return v.s;
  if (Array.isArray(v)) return v.map(render).join('');
  return esc(v);
};
export const html = (parts, ...values) => { const other = inWords(parts); return new Html(other ? other.map((x) => (typeof x === 'number' ? render(values[x]) : x)).join('') : parts.reduce((out, p, i) => out + render(values[i - 1]) + p)); };
