// Reads pages of a shop's own website, so its facts can be taken from them.
// The address comes from a customer, so this never reaches anything but public websites that are on the shop's own list.
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { T } from './i18n.js';

const MAX_BYTES = 2e6, MAX_TEXT = 30000, ONE_MS = 12000, ALL_MS = 30000;
// Home networks, this machine, cloud control addresses and everything else that is not the open internet.
const blocked = new net.BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) blocked.addSubnet(a, n, 'ipv4');
const open6 = new net.BlockList();
open6.addSubnet('2000::', 3, 'ipv6');
for (const [a, n] of [['2001::', 32], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) blocked.addSubnet(a, n, 'ipv6');
export function isPublic(ip) {
  if (net.isIPv4(ip)) return !blocked.check(ip, 'ipv4');
  return net.isIPv6(ip) && open6.check(ip, 'ipv6') && !blocked.check(ip, 'ipv6');
}
// The address is checked at the moment of connecting, so a name that changes in between can't slip through.
const lookup = (host, opts, done) => dns.lookup(host, { ...opts, all: true }, (e, all) => {
  if (e) return done(e);
  if (!all.length || !all.every((x) => isPublic(x.address))) return done(Object.assign(new Error('not a public website'), { code: 'EPRIVATE' }));
  return opts.all ? done(null, all) : done(null, all[0].address, all[0].family);
});

export class PageError extends Error {}
export const get = (url, ms = ONE_MS, how = { lookup }) => new Promise((resolve, reject) => {
  const lib = url.protocol === 'https:' ? https : http;
  const req = lib.get(url, { ...how, agent: false, headers: { 'user-agent': 'Mozilla/5.0 (compatible; ShopFactsReader/1.0)', accept: 'text/html,text/plain', 'accept-encoding': 'identity' } }, (res) => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.destroy(); return resolve({ to: res.headers.location }); }
    if (res.statusCode !== 200) { res.destroy(); return reject(new PageError(T`Your website answered with an error (${res.statusCode}).`)); }
    const type = String(res.headers['content-type'] || '');
    if (!/^text\/(html|plain)/i.test(type)) { res.destroy(); return reject(new PageError(T('That address is not a normal web page.'))); }
    const parts = []; let size = 0;
    res.on('data', (c) => { size += c.length; if (size > MAX_BYTES) { res.destroy(); reject(new PageError(T('That page is too large to read. Paste its text instead.'))); } else parts.push(c); });
    res.on('end', () => resolve({ body: Buffer.concat(parts), type }));
    res.on('error', reject);
  });
  const timer = setTimeout(() => req.destroy(new PageError(T('Your website took too long to answer.'))), ms);
  // A website that answers with something else than a page, such as "let us change the line", ends here too.
  req.on('upgrade', (res, socket) => { socket.destroy(); });
  req.on('close', () => { clearTimeout(timer); reject(new PageError(T('Your website took too long to answer.'))); });
  req.on('error', reject);
});

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', euro: '€', pound: '£', yen: '¥', ndash: '-', mdash: '-', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', middot: '·', times: '×', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ntilde: 'ñ', ouml: 'ö', uuml: 'ü', auml: 'ä', szlig: 'ß' };
const HIDDEN = new Set(['script', 'style', 'noscript', 'svg', 'template', 'iframe', 'select', 'button']);
const NEW_LINE = new Set('p div br li ul ol h1 h2 h3 h4 h5 h6 tr table section article header footer main nav dt dd dl figure form hr blockquote address title'.split(' '));
// Goes through the page once, from start to end. A broken page can't make it slow, because it never goes back.
export function htmlToText(source) {
  const low = source.replace(/[A-Z]+/g, (m) => m.toLowerCase()), name = /<(\/?)([a-z][a-z0-9]{0,15})(?![a-z0-9-])/y, open = new Set(), out = [];
  for (let i = 0; i < low.length;) {
    const at = low.indexOf('<', i);
    out.push(source.slice(i, at < 0 ? undefined : at));
    if (at < 0) break;
    if (low.startsWith('<!--', at)) { const end = low.indexOf('-->', at + 4); if (end < 0) break; out.push(' '); i = end + 3; continue; }
    // A lone "<", as in "under < 5 kg", is text.
    if (!/[a-z/!?]/.test(low[at + 1] || '')) { out.push('<'); i = at + 1; continue; }
    const end = low.indexOf('>', at);
    if (end < 0) break;
    name.lastIndex = at;
    const [, close, tag] = name.exec(low) || [];
    i = end + 1;
    if (HIDDEN.has(tag) && !close && !open.has(tag)) {
      const to = low.indexOf(`</${tag}`, i);
      if (to < 0) { if (tag === 'script' || tag === 'style') break; open.add(tag); } else { const stop = low.indexOf('>', to); if (stop < 0) break; i = stop + 1; }
    }
    out.push(NEW_LINE.has(tag) ? '\n' : close && (tag === 'td' || tag === 'th') ? ' | ' : ' ');
  }
  return out.join('')
    .replace(/&#(x[0-9a-f]{1,6}|\d{1,7});/gi, (_, n) => { const c = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n); return c > 31 && c < 0x110000 && !(c >= 0xd800 && c < 0xe000) ? String.fromCodePoint(c) : ' '; })
    .replace(/&([a-z]{2,8});/gi, (m, n) => NAMED[n.toLowerCase()] ?? m)
    .replace(/[^\S\n]+/g, ' ').split('\n').map((l) => l.trim()).filter(Boolean).filter((l, i, all) => l !== all[i - 1] || /\p{N}/u.test(l)).join('\n').slice(0, MAX_TEXT);
}
// Reads one page. Returns its text, and for a web page its address and its source, so that its links can be followed.
async function openPage(address, hosts, fetchOne = get, until = Infinity, now = Date.now) {
  let url;
  try { url = new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`); } catch { throw new PageError(T('Please check the address of the page.')); }
  for (let i = 0; i < 5; i++) {
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password || !hosts.includes(host)) throw new PageError(i ? T('That page sends visitors to another website. Paste its text instead.') : T('That page is not on your own website. Add the website in Settings first, or paste the text instead.'));
    let r;
    // The time for everything counts, however often the page sends us on.
    const left = until - now();
    if (left <= 0) throw new PageError(T('Your website took too long to answer.'));
    try { r = await fetchOne(url, Math.min(ONE_MS, left)); } catch (e) {
      if (e instanceof PageError) throw e;
      throw new PageError(e.code === 'EPRIVATE' ? T('That address is not a public website.') : T('Your website could not be reached. Check the address, or paste the text instead.'));
    }
    if (r.to) { try { url = new URL(r.to, url); } catch { throw new PageError(T('That page sends visitors to an address that does not work.')); } continue; }
    const named = /charset=["']?([\w-]+)/i.exec(r.type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(r.body.subarray(0, 2048).toString('latin1'))?.[1] || 'utf-8';
    let decoder;
    try { decoder = new TextDecoder(named); } catch { decoder = new TextDecoder(); }
    const source = decoder.decode(r.body), plain = /^text\/plain/i.test(r.type);
    return { url, source: plain ? '' : source, text: plain ? source.slice(0, MAX_TEXT) : htmlToText(source) };
  }
  throw new PageError(T('That page keeps sending visitors on. Paste its text instead.'));
}
// "https://www.Example.com/shop" becomes "example.com".
export function cleanDomain(s) {
  try {
    const h = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`).hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    return /^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(h) ? h : '';
  } catch { return ''; }
}
const enough = (text) => { if (text.length < 80) throw new PageError(T('There is almost no text on that page. Some websites only show their text to a browser. Copy the text and paste it instead.')); return text; };
export const readPage = async (address, hosts, fetchOne, now = Date.now) => enough((await openPage(address, hosts, fetchOne, now() + ALL_MS, now)).text);

// ---- Several pages in one go
const MOST_PAGES = 6;
// Pages where a shop says what customers ask about, and pages that never do.
const USEFUL = [[5, /pric|tarif|menu|cost|ዋጋ|gatii|preis|precio|prix|preço|سعر|أسعار/iu], [5, /deliver|shipping|ማድረስ|መላኪያ|geess|env[ií]o|entrega|livraison|versand|liefer|توصيل|شحن/iu], [4, /return|refund|exchange|መመለስ|deebis|devol|retour|rückgabe|troca|إرجاع/iu], [4, /faq|question|help|ጥያቄ|gaaffi|ayuda|preguntas|aide|hilfe|ajuda|perguntas|أسئلة/iu], [4, /contact|hours|location|find[- ]us|visit|አድራሻ|ያግኙን|qunnam|teessoo|contacto|horario|kontakt|öffnung|contato|اتصل|موقعنا/iu], [3, /product|shop|store|catalog|collection|service|room|treatment|ዕቃ|ምርት|አገልግሎት|ክፍል|meeshaa|oomish|tajaajil|kutaa|producto|servicio|habitac|produit|chambre|produkt|leistung|zimmer|produto|serviço|quarto|منتجات|خدمات|غرف/iu], [2, /about|ስለ እኛ|waa'ee|nosotros|quienes|propos|über|sobre|من نحن/iu], [2, /pay|warrant|size|book|policy|ክፍያ|ዋስትና|kaffalt|pago|garant|paiement|zahlung|pagamento|دفع/iu]];
// Whole parts of an address, so that /baskets and /cookies of a shop that sells them are still read.
const USELESS = /(?:^|\/)(?:log[-_]?in|sign[-_]?(?:in|up)|register|(?:my[-_]?)?account|(?:shopping[-_]?)?cart|checkout|basket|wishlist|privacy(?:[-_]policy)?|cookies?[-_]policy|tag|author|feed|search|wp-[^/]*)(?:\.\w+)?(?:[/?]|$)|\?.*(?:sort|filter|add-to)|\.(?:pdf|jpe?g|png|gif|webp|svg|zip|mp4|mp3|docx?|xlsx?|css|js|xml|ico)$/i;
// The links of a page to other pages of the same website, the most useful first. It goes through the page once.
export function linksOf(source, base, hosts) {
  const low = source.replace(/[A-Z]+/g, (m) => m.toLowerCase()), found = new Map(), here = pathOf(base);
  for (let at = low.indexOf('<a'), n = 0; at >= 0 && n < 2000; at = low.indexOf('<a', at + 2), n++) {
    if (!/\s/.test(low[at + 2] || '')) continue;
    const end = low.indexOf('>', at);
    if (end < 0) break;
    const href = /\shref\s*=\s*(?:"([^"]{1,500})"|'([^']{1,500})'|([^\s"'>]{1,500}))/i.exec(source.slice(at, Math.min(end + 1, at + 3000)));
    if (!href) continue;
    let url;
    try { url = new URL((href[1] ?? href[2] ?? href[3]).replace(/&amp;/g, '&'), base); } catch { continue; }
    if (!/^https?:$/.test(url.protocol) || url.port || url.username || !hosts.includes(url.hostname.toLowerCase().replace(/^www\./, ''))) continue;
    url.hash = '';
    const k = pathOf(url), close = low.slice(end, end + 600).indexOf('</a'), says = close < 0 ? '' : untag(source.slice(end + 1, end + close));
    if (k === here || USELESS.test(k)) continue;
    let path = k; try { path = decodeURIComponent(k); } catch { /* stays as it is */ }
    const worth = Math.max(0, ...USEFUL.filter(([, re]) => re.test(says) || re.test(path)).map(([w]) => w)) + (path.split('/').length < 4 ? 0.5 : 0);
    if (!found.has(k) || found.get(k).worth < worth) found.set(k, { url, worth });
  }
  return [...found.values()].filter((x) => x.worth >= 2).sort((a, b) => b.worth - a.worth).map((x) => x.url);
}
const untag = (s) => { let out = '', tag = false; for (const c of s) { if (c === '<') { tag = true; out += ' '; } else if (c === '>') tag = false; else if (!tag) out += c; } return out; };
const pathOf = (url) => (url.pathname.replace(/\/+$/, '') || '/') + url.search;
// Reads the page at this address, and up to five more that look useful. Each page keeps the limits of a single one, and all
// together take no more than half a minute. A page that can't be read is left out. A whole sentence without
// numbers that stands on several pages counts once. Short lines all stay: "80 birr" can be the price of three things.
export async function readSite(address, hosts, fetchOne = get, now = Date.now) {
  const until = now() + ALL_MS, first = await openPage(address, hosts, fetchOne, until, now), pages = [], seen = new Set();
  let room = MAX_TEXT;
  const add = ({ url, text }) => {
    const lines = text.split('\n').filter((l) => !(pages.length && l.length >= 40 && !/\p{N}/u.test(l) && seen.has(l)));
    for (const l of lines) seen.add(l);
    const fresh = lines.join('\n').slice(0, room);
    if (fresh.length >= 15 || !pages.length) { pages.push({ path: shown(url), text: fresh }); room -= fresh.length; }
  };
  add(first);
  for (const url of linksOf(first.source, first.url, hosts).slice(0, MOST_PAGES + 2)) {
    if (pages.length >= MOST_PAGES || room < 200 || now() >= until) break;
    try { add(await openPage(String(url), hosts, fetchOne, until, now)); } catch (e) { if (!(e instanceof PageError)) throw e; }
  }
  enough(pages.map((p) => p.text).join('\n'));
  return pages;
}
// An address as people read it.
const shown = (url) => { const p = pathOf(url); try { return decodeURIComponent(p); } catch { return p; } };
// Websites that many people share. A page there can be somebody's shop, but the website is not theirs.
export const isShared = (host) => /(?:^|\.)(?:facebook|fb|instagram|tiktok|linkedin|youtube|twitter|x|telegram|whatsapp|pinterest|google|goo|linktr|t|wa|bit|tinyurl|amazon|ebay|etsy|jiji|wikipedia)\.(?:com|org|me|ee|ly|gle|et|co|net|be|gl)$/.test(host) && !/^sites\.google\.com$/.test(host);
