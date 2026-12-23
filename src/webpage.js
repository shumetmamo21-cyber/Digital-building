// Reads one page of a shop's own website, so its facts can be taken from it.
// The address comes from a customer, so this never reaches anything but public websites that are on the shop's own list.
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { T } from './i18n.js';

const MAX_BYTES = 2e6, MAX_TEXT = 30000;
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
const get = (url) => new Promise((resolve, reject) => {
  const lib = url.protocol === 'https:' ? https : http;
  const req = lib.get(url, { lookup, agent: false, headers: { 'user-agent': 'Mozilla/5.0 (compatible; ShopFactsReader/1.0)', accept: 'text/html,text/plain', 'accept-encoding': 'identity' } }, (res) => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.destroy(); return resolve({ to: res.headers.location }); }
    if (res.statusCode !== 200) { res.destroy(); return reject(new PageError(T`Your website answered with an error (${res.statusCode}).`)); }
    const type = String(res.headers['content-type'] || '');
    if (!/^text\/(html|plain)/i.test(type)) { res.destroy(); return reject(new PageError(T('That address is not a normal web page.'))); }
    const parts = []; let size = 0;
    res.on('data', (c) => { size += c.length; if (size > MAX_BYTES) { res.destroy(); reject(new PageError(T('That page is too large to read. Paste its text instead.'))); } else parts.push(c); });
    res.on('end', () => resolve({ body: Buffer.concat(parts), type }));
    res.on('error', reject);
  });
  const timer = setTimeout(() => req.destroy(new PageError(T('Your website took too long to answer.'))), 12000);
  req.on('close', () => clearTimeout(timer));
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
    .replace(/[^\S\n]+/g, ' ').split('\n').map((l) => l.trim()).filter(Boolean).filter((l, i, all) => l !== all[i - 1]).join('\n').slice(0, MAX_TEXT);
}
export async function readPage(address, hosts, fetchOne = get) {
  let url;
  try { url = new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`); } catch { throw new PageError(T('Please check the address of the page.')); }
  for (let i = 0; i < 5; i++) {
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password || !hosts.includes(host)) throw new PageError(i ? T('That page sends visitors to another website. Paste its text instead.') : T('That page is not on your own website. Add the website in Settings first, or paste the text instead.'));
    let r;
    try { r = await fetchOne(url); } catch (e) {
      if (e instanceof PageError) throw e;
      throw new PageError(e.code === 'EPRIVATE' ? T('That address is not a public website.') : T('Your website could not be reached. Check the address, or paste the text instead.'));
    }
    if (r.to) { try { url = new URL(r.to, url); } catch { throw new PageError(T('That page sends visitors to an address that does not work.')); } continue; }
    const named = /charset=["']?([\w-]+)/i.exec(r.type)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(r.body.subarray(0, 2048).toString('latin1'))?.[1] || 'utf-8';
    let decoder;
    try { decoder = new TextDecoder(named); } catch { decoder = new TextDecoder(); }
    const text = /^text\/plain/i.test(r.type) ? decoder.decode(r.body).slice(0, MAX_TEXT) : htmlToText(decoder.decode(r.body));
    if (text.length < 80) throw new PageError(T('There is almost no text on that page. Some websites only show their text to a browser. Copy the text and paste it instead.'));
    return text;
  }
  throw new PageError(T('That page keeps sending visitors on. Paste its text instead.'));
}
