// The small parts that every page is made of: icons, the logo, empty places, numbers and little charts.
// The private page /admin/design shows them all. Pages use these and the classes in public/app.css, and nothing of their own.
import { html, raw } from '../html.js';
import { N, T } from '../i18n.js';
import { guessLang } from '../lang.js';

// One set of icons, drawn for this app on a grid of 24, with lines of the same width.
const ICONS = {
  inbox: 'M4 13.5 6.5 5h11L20 13.5V19H4zM4 13.5h4.5l1.2 2.2h4.6l1.2-2.2H20',
  home: 'M4 11.2 12 4l8 7.2V20h-5.4v-5.6H9.4V20H4z', questions: 'M12 3.5 20.5 12 12 20.5l-1.6-1.6-4 1.6 1-4.2L3.5 12z', facts: 'M6 3.8h9.2L18.5 7v13.2H6zM9.3 10.5h6M9.3 14h6', posts: 'M20 4 3.8 10.6l6.2 3 3 6.4z M10 13.6 20 4', more: 'M5.5 12h.01M12 12h.01M18.5 12h.01',
  try: 'M8 5.5v13l10.5-6.5z', chats: 'M4 5.5h11v8.4H8.3L4 17zM18 9.5h2.2V20l-3.6-2.8H10', report: 'M4.5 19.5h15M7 16v-4.5M12 16V6M17 16v-7', share: 'M12 15V4M8 7.8 12 4l4 3.8M5 13v6.5h14V13', telegram: 'M20.5 4.5 3.5 11.3l5 1.8 2 6 3-3.6 4.4 3.3zM8.5 13.1l8-5.6', settings: 'M4.5 7.5h9M17.5 7.5h2M4.5 16.5h2M10.5 16.5h9M15.5 5.5v4M8.5 14.5v4',
  plan: 'M4 7.5h16v10H4zM4 11h16', account: 'M12 12a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6zM4.8 20c.6-3.6 3.6-5.6 7.2-5.6s6.6 2 7.2 5.6', admin: 'M12 3.6 19 6.4v5.2c0 4.4-2.9 7.3-7 8.8-4.1-1.5-7-4.4-7-8.8V6.4z', help: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM9.9 9.9a2.2 2.2 0 1 1 3.1 2c-.7.4-1 .8-1 1.5M12 16.2h.01', out: 'M14 4.5H5v15h9M10.5 12H20M16.5 8.5 20 12l-3.5 3.5',
  check: 'M5 12.6 9.8 17.2 19 7.5', plus: 'M12 5v14M5 12h14', warn: 'M12 4 21 19.5H3zM12 10v4.2M12 16.8h.01', bad: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 8v5M12 15.8h.01', clock: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5V12l3 2', arrow: 'M5 12h14M13.5 6.5 19 12l-5.5 5.5', edit: 'M5 19h3.5L19 8.5 15.5 5 5 15.5z', 
  copy: 'M9 9h10.5v10.5H9zM6 15H4.5V4.5H15V6', print: 'M7 9V4h10v5M7 17H4.5V9h15v8H17M7 14h10v6H7z', web: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17', spark: 'M12 3.5 14 10l6.5 2-6.5 2-2 6.5-2-6.5L3.5 12 10 10z', mail: 'M3.8 6h16.4v12.5H3.8zM4.5 7l7.5 6 7.5-6', channel: 'M4 10v4h3.5l7 4.5v-13L7.5 10zM17.5 9.5c1.4 1.4 1.4 3.6 0 5', moon: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', phone: 'M6.2 4h3.2l1.5 4-2 1.4a11.5 11.5 0 0 0 5.7 5.7l1.4-2 4 1.5v3.2A2.2 2.2 0 0 1 17.8 20 14 14 0 0 1 4 6.2 2.2 2.2 0 0 1 6.2 4z', bell: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.6 1.8H4.9zM10.2 20.3a2 2 0 0 0 3.6 0', mobile: 'M7.5 3.5h9v17h-9zM11 17.6h2', pin: 'M12 20.5s6.5-5.6 6.5-10.6a6.5 6.5 0 0 0-13 0c0 5 6.5 10.6 6.5 10.6zM12 12.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z', photo: 'M4 5.5h16v13H4zM4 16l4.8-4.6 3.6 3.4 2.6-2.3 5 4.5M15.5 9.4h.01', page: 'M4 4.5h16v15H4zM4 9h16M7.5 12.5h4v3.5h-4zM14 12.5h2.5M14 16h2.5', search: 'M10.8 17.1a6.3 6.3 0 1 0 0-12.6 6.3 6.3 0 0 0 0 12.6zM15.5 15.5 20 20', box: 'M4 8l8-4 8 4v8.5l-8 4-8-4zM4 8l8 4 8-4M12 12v8.5', bag: 'M5.5 8.5h13L20 20.5H4zM8.8 8.5V7a3.2 3.2 0 0 1 6.4 0v1.5',
};
export const ICON_NAMES = Object.keys(ICONS);
export const icon = (name, cls = '') => html`<svg class="i${cls && ' ' + cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'more' ? 3.4 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
export const mark = () => raw('<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8.5" fill="#0b5f49"/><path d="M14.4 6.2a2.3 2.3 0 0 1 3.2 0l7.7 7.7a2.3 2.3 0 0 1 0 3.2l-7.7 7.7a2.3 2.3 0 0 1-3.2 0l-1.1-1.1-4.6 2.6a.6.6 0 0 1-.9-.7l1.4-4.9-2.5-3.6a2.3 2.3 0 0 1 0-3.2z" fill="#fbf7ef"/><path d="M16 10.9l4.6 4.6-4.6 4.6-4.6-4.6z" fill="#e0a021"/><path d="M16 13.6l1.9 1.9-1.9 1.9-1.9-1.9z" fill="#0b5f49"/></svg>');
// The name of the thing goes with the word on its button, so that ten "Delete" buttons don't sound the same to a screen reader.
export const named = (label, name) => html` aria-label="${T`${T(label)}: ${String(name).slice(0, 120)}`}"`;
// The language of a text that somebody wrote, so that a screen reader says it in the right voice.
export const tongue = (s) => { const l = guessLang(String(s || '')); return l ? html` lang="${l}"` : ''; };
// Ties the message at the top of the page to the field it speaks about.
export const wrong = (yes) => yes ? raw(' aria-invalid="true" aria-describedby="said"') : '';
export const num = (x) => Number(x).toLocaleString('en-US');

// The top of a page: what it is, one line on what it is for, and what you can do here.
export const head = (title, about = '', actions = '') => html`<div class="head"><div><h1>${T(title)}</h1>${about && html`<p class="lead">${T(about)}</p>`}</div>${actions && html`<div class="row">${actions}</div>`}</div>`;
// Search above a list. `picks` is what else can be chosen: [name, words]. What was asked for stands in the address, so it works without scripts.
export const sought = (ctx, picks = []) => { const q = String(ctx.query.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 80), only = picks.some(([k]) => k === ctx.query.get('only')) ? ctx.query.get('only') : ''; return { q, only, on: !!(q || only) }; };
export const queryOf = (o) => { const s = new URLSearchParams(Object.entries(o).filter(([, v]) => v)).toString(); return s && `?${s}`; };
export const finder = (at, { q, only, on }, picks, label, found) => html`<form class="find wide" role="search" method="get" action="${at}"><label class="sr" for="find">${label}</label><input id="find" name="q" type="search" maxlength="80" autocomplete="off" value="${q}" placeholder="${label}"><label class="sr" for="only">What to show</label><select id="only" name="only"><option value="">Show all</option>${picks.map(([k, words]) => html`<option value="${k}"${k === only ? raw(' selected') : ''}>${words}</option>`)}</select><button>Search</button></form>${on && html`<p class="soft small found" role="status" data-said>${N(found, '{1} found.', '{1} found.')} <a href="${at}">Show all again</a></p>`}`;
// A very long list begins with its first part. `p` is the one that somebody comes back to, so the list is long enough to show it.
export const firstOf = (ctx, list, each) => { const p = Number(/^\d{1,15}$/.exec(ctx.query.get('p') || '')?.[0]) || 0, at = p ? list.findIndex((x) => x.id === p) + 1 : 0, n = Math.max(each, Math.min(2000, Number(/^\d{1,4}$/.exec(ctx.query.get('n') || '')?.[0]) || 0), Math.ceil(at / each) * each); return { list: list.slice(0, n), n, all: list.length }; };
export const showMore = (at, o, { n, all, list }, each, mark) => list.length < all && html`<p class="row"><a class="btn" href="${at}${queryOf({ ...o, n: n + each })}#${mark}">${T('Show more')}</a> <span class="soft small">${T`${num(list.length)} of ${num(all)}`}</span></p>`;
// A place with nothing in it yet says what will come here, and what to do first.
export const empty = (pic, title, about, action = '') => html`<div class="empty"><span class="tile">${icon(pic)}</span><h2>${T(title)}</h2><p>${T(about)}</p>${action}</div>`;
export const stat = (value, label, more = '') => html`<div class="stat"><b>${typeof value === 'number' ? num(value) : value}</b>${T(label)}${more && html`<small>${more}</small>`}</div>`;
// One thing to do, with the button that does it.
export const task = ({ pic, title, about, href, button, kind = '' }) => html`<li class="task ${kind}"><span class="tile">${icon(pic)}</span><div><b>${T(title)}</b>${about && html`<p>${T(about)}</p>`}</div><a class="btn${kind === 'first' ? ' go' : ''}" href="${href}">${T(button)}</a></li>`;
// A list of pages to open.
export const menu = (items) => html`<ul class="menu">${items.map(([href, label, about, pic]) => html`<li><a href="${href}">${pic && icon(pic)}<span><b>${T(label)}</b>${about && html`<small>${T(about)}</small>`}</span>${icon('arrow')}</a></li>`)}</ul>`;
export const meter = (used, all, label) => { const share = all ? Math.min(100, Math.round((used / all) * 100)) : 0; return html`<div class="meter${share >= 90 ? ' high' : ''}"><div><span>${T(label)}</span><b>${num(used)} <small>of ${num(all)}</small></b></div><progress max="100" value="${share}" aria-label="${T(label)}"></progress></div>`; };
// Two weeks of questions as bars: answered below, passed on top. The same numbers stand in words for screen readers.
export function bars(days) {
  const max = Math.max(4, ...days.map((d) => d.answered + d.passed)), W = 100 / days.length, H = 46;
  return html`<figure class="chart"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" role="img" aria-label="${days.map((d) => T`${d.label}: ${d.answered} answered, ${d.passed} passed on`).join('. ')}">${days.map((d, i) => { const a = (d.answered / max) * (H - 2), p = (d.passed / max) * (H - 2), gap = a && p ? Math.min(0.9, p / 3) : 0, x = i * W + W * 0.18, w = W * 0.64; return html`${a + p === 0 && html`<rect class="none" x="${x.toFixed(2)}" y="${H - 0.8}" width="${w.toFixed(2)}" height=".8"/>`}${a > 0 && html`<rect class="yes" x="${x.toFixed(2)}" y="${(H - a).toFixed(2)}" width="${w.toFixed(2)}" height="${a.toFixed(2)}"/>`}${p > 0 && html`<rect class="ask" x="${x.toFixed(2)}" y="${(H - a - p).toFixed(2)}" width="${w.toFixed(2)}" height="${(p - gap).toFixed(2)}"/>`}`; })}</svg><figcaption><span>${days[0].label}</span><span class="key"><b>${raw('<i class="yes"></i>')}${T`Answered ${num(days.reduce((n, d) => n + d.answered, 0))}`}</b> <b>${raw('<i class="ask"></i>')}${T`Passed to you ${num(days.reduce((n, d) => n + d.passed, 0))}`}</b></span><span>${days.at(-1).label}</span></figcaption></figure>`;
}
// The examples of answers are written with dollars. In Ethiopia, who reads English gets the sums that stand in the Amharic ones.
export const sampleFor = (text, currency) => (currency === 'ETB' ? text.replace(/\$(\d+)/g, (_, x) => `${(x * 50).toLocaleString('en-US')} birr`) : text);
