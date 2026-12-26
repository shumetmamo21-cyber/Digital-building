// A small web server layer: routes, cookies, form and JSON bodies, safe headers.
import http from 'node:http';
import zlib from 'node:zlib';
import { T, inBox } from './i18n.js';

export class HttpError extends Error {
  // to: where the button of the error page leads, and what it says.
  constructor(status, message, to = null) { super(message); this.status = status; this.to = to; }
}
export const redirect = (to, headers = {}) => ({ status: 303, headers: { location: to, ...headers }, body: '' });
export const page = (body, status = 200, headers = {}) => ({ status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers }, body: String(body) });
export const json = (data, status = 200, headers = {}) => ({ status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }, body: JSON.stringify(data) });

// Polar's own addresses are allowed so that a plan form can lead to the payment page.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; manifest-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'self' https://polar.sh https://*.polar.sh; frame-ancestors 'none'; base-uri 'none'";

export function readBody(req, limit) {
  // Read already, to see whether the same form came twice.
  if (req.sent) return req.sent.length > limit ? Promise.reject(new HttpError(413, 'That is too large.')) : Promise.resolve(req.sent);
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const tooBig = () => { reject(new HttpError(413, 'That is too large.')); req.resume(); };
    if (Number(req.headers['content-length']) > limit) return tooBig();
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { req.removeAllListeners('data'); return tooBig(); }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
    req.on('aborted', () => reject(new HttpError(400, 'The request was cut off.')));
  });
}

export function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

// The last addresses in X-Forwarded-For are the ones our own proxies wrote; earlier ones can be made up by the visitor.
export const clientIp = (req, hops, header) => oneLine(realIp(req, hops, header));
// One home or phone has billions of new-style addresses, all with the same first half. That half is what tries are counted by.
function oneLine(raw) {
  let ip = raw.replace(/^\[(.+)\](?::\d+)?$/, '$1');
  const old = /^(?:0*:)*:?ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(ip);
  if (old) ip = `::ffff:${[old[1], old[2]].flatMap((x) => { const n = parseInt(x, 16); return [n >> 8, n & 255]; }).join('.')}`;
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [a, b] = ip.split('%')[0].split('::'), head = a ? a.split(':') : [], tail = b ? b.split(':') : [];
  const all = [...head, ...(b === undefined ? [] : Array(Math.max(0, 8 - head.length - tail.length)).fill('0')), ...tail];
  return `${all.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':')}::/64`;
}
function realIp(req, hops, header = '') {
  const named = header && String(req.headers[header] || '').trim();
  if (named && named.length <= 60) return named;
  if (hops > 0) {
    const seen = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (seen.length >= hops) return seen[seen.length - hops];
  }
  return req.socket.remoteAddress || 'unknown';
}

export class Router {
  routes = [];
  add(method, pattern, handler) {
    const names = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, n) => { names.push(n); return '([^/]+)'; }) + '$');
    this.routes.push({ method, re, names, handler, source: pattern });
    return this;
  }
  get(p, h) { return this.add('GET', p, h); }
  post(p, h) { return this.add('POST', p, h); }
  match(method, path) {
    let other = false;
    // The most exact address wins, so /facts/start is never read as the fact called "start".
    for (const r of (this.sorted ??= [...this.routes].sort((a, b) => a.names.length - b.names.length))) {
      const m = r.re.exec(path);
      if (!m) continue;
      if (r.method !== method) { other = true; continue; }
      try {
        return { handler: r.handler, params: Object.fromEntries(r.names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
      } catch { throw new HttpError(400, 'That address is not valid.'); }
    }
    throw new HttpError(other ? 405 : 404, other ? 'That is not possible here.' : 'There is no page at this address.');
  }
}

// Text travels packed, so that a page arrives in a third of the time on a slow phone. A public file is packed once and kept.
const TEXT = /^(?:text\/|application\/(?:json|manifest\+json|xml|javascript)|image\/svg)/;
export function pack(accept, type, body, file) {
  if (body.length < 900 || !TEXT.test(type || '')) return null;
  const br = file && /\bbr\b/.test(accept || '');
  if (!br && !/\bgzip\b/.test(accept || '')) return null;
  if (br) return { how: 'br', body: (file.br ||= zlib.brotliCompressSync(body)) };
  return { how: 'gzip', body: file ? (file.gz ||= zlib.gzipSync(body, { level: 9 })) : zlib.gzipSync(body, { level: 5 }) };
}

export function serve({ config, router, before, once = (ctx, run) => run(), errorPage, log }) {
  const server = http.createServer((req, res) => inBox(async () => {
    let out;
    const method = req.method === 'HEAD' ? 'GET' : req.method;
    let url, ctx;
    try {
      try { url = new URL(req.url, 'http://x'); } catch { throw new HttpError(400, 'That address is not valid.'); }
      ctx = { req, method, url, path: url.pathname, query: url.searchParams, ip: clientIp(req, config.trustProxyHops, config.ipHeader) };
      out = await before(ctx);
      if (!out) {
        const { handler, params } = router.match(method, url.pathname);
        ctx.params = params;
        out = await once(ctx, () => handler(ctx));
      }
      if (!out) throw new Error('A page gave no answer');
      out.headers = { ...ctx.extraHeaders, ...out.headers };
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      // The log keeps the path and the error, never what a visitor wrote.
      if (status === 500) log('error', { path: url?.pathname.replace(/^\/(ready|r)\/.*/, '/$1/…'), error: e.stack || String(e) });
      const message = status === 500 ? 'Something went wrong on our side. Please try again.' : e.message;
      out = url?.pathname.startsWith('/w/') || /json/.test(req.headers.accept || '') ? json({ error: T(message) }, status) : errorPage(status, message, ctx, e.to);
      Object.assign(out.headers, ctx?.extraHeaders);
    }
    // What anybody may keep a copy of never carries a sign-in or a choice of one visitor.
    if (/^public\b/.test(out.headers['cache-control'] || '')) delete out.headers['set-cookie'];
    const headers = {
      'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': CSP,
      'x-frame-options': 'DENY', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', ...out.headers,
    };
    if (config.production) headers['strict-transport-security'] = 'max-age=31536000';
    let body = Buffer.isBuffer(out.body) ? out.body : Buffer.from(out.body || '');
    // Admin pages repeat what was typed next to customers' addresses, so they are not packed.
    const packed = !headers['content-encoding'] && !url?.pathname.startsWith('/admin') && pack(req.headers['accept-encoding'], headers['content-type'], body, out.file);
    if (packed) { body = packed.body; headers['content-encoding'] = packed.how; }
    if (TEXT.test(headers['content-type'] || '')) headers.vary = [headers.vary, 'Accept-Encoding'].filter(Boolean).join(', ');
    headers['content-length'] = body.length;
    if (!req.complete) { headers.connection = 'close'; }
    res.writeHead(out.status, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  }));
  // Long enough for a photo or a backup over a slow connection.
  server.requestTimeout = 900000;
  server.headersTimeout = 15000;
  server.keepAliveTimeout = 65000;
  return server;
}
