// Notifications on the owner's phone: standard web push, straight to the service of the phone's own browser, with no other company and no cost.
// What is sent says only that something is new. It never holds a customer's name, number or words, and it travels encrypted for that one phone.
import crypto from 'node:crypto';
import { decrypt, encrypt, randomToken, sha256 } from './crypto.js';
import { N, T, withLang } from './i18n.js';
import { entitlement } from './plans.js';
import { localParts, validZone } from './time.js';

const MINUTE = 60000, HOUR = 60 * MINUTE, b64 = (b) => Buffer.from(b).toString('base64url'), bytes = (s) => Buffer.from(String(s || ''), 'base64url');
export const KINDS = ['question', 'request', 'payment'];
export const MOST_PHONES = 10;
// Only the services of real browsers. Without this list, somebody could make the app call any address on the internet, or inside the server.
const SERVICES = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^(?:[\w-]+\.)*push\.services\.mozilla\.com$/, /^(?:[\w-]+\.)*push\.apple\.com$/, /^(?:[\w-]+\.)*notify\.windows\.com$/];
export function goodAddress(s) {
  let u; try { u = new URL(s); } catch { return false; }
  return typeof s === 'string' && s.length <= 1000 && u.protocol === 'https:' && !u.port && !u.username && !u.password && SERVICES.some((re) => re.test(u.hostname));
}
// The two keys that the phone made. A point that is not on the curve is no key.
export function goodKeys(p256dh, auth) {
  const key = bytes(p256dh);
  if (key.length !== 65 || key[0] !== 4 || bytes(auth).length !== 16) return false;
  try { const e = crypto.createECDH('prime256v1'); e.generateKeys(); e.computeSecret(key); return true; } catch { return false; }
}

// RFC 8291: only the phone that made the two keys can read it. `own` and `salt` are fixed only by the test with the example of the standard.
export function seal(text, p256dh, auth, { own = null, salt = crypto.randomBytes(16) } = {}) {
  const to = bytes(p256dh), e = crypto.createECDH('prime256v1'); if (own) e.setPrivateKey(own); else e.generateKeys();
  const mine = e.getPublicKey(), hkdf = (key, s, info, n) => Buffer.from(crypto.hkdfSync('sha256', key, s, info, n));
  const base = hkdf(e.computeSecret(to), bytes(auth), Buffer.concat([Buffer.from('WebPush: info\0'), to, mine]), 32);
  const c = crypto.createCipheriv('aes-128-gcm', hkdf(base, salt, 'Content-Encoding: aes128gcm\0', 16), hkdf(base, salt, 'Content-Encoding: nonce\0', 12));
  const size = Buffer.alloc(5); size.writeUInt32BE(4096, 0); size[4] = mine.length;
  return Buffer.concat([salt, size, mine, c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}

export const isQuiet = (d, now) => {
  if (!d.quiet_from || !d.quiet_to || d.quiet_from === d.quiet_to) return false;
  const t = localParts(now, d.zone).time;
  return d.quiet_from < d.quiet_to ? t >= d.quiet_from && t < d.quiet_to : t >= d.quiet_from || t < d.quiet_to;
};

export function push(app) {
  const { db, config } = app;
  // One pair of keys for the whole app says who sends. With another secret for the app, the old pair can't be read, and the phones have to be turned on again.
  let pair = null;
  const keys = () => {
    if (pair) return pair;
    const saved = db.get("SELECT value FROM settings WHERE name='push_keys'")?.value;
    if (saved) try { pair = JSON.parse(decrypt(config.secret, saved)); return pair; } catch { db.run('DELETE FROM phones'); }
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), j = publicKey.export({ format: 'jwk' });
    pair = { open: b64(Buffer.concat([Buffer.from([4]), bytes(j.x), bytes(j.y)])), jwk: privateKey.export({ format: 'jwk' }) };
    db.run("INSERT INTO settings(name,value) VALUES('push_keys',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", encrypt(config.secret, JSON.stringify(pair)));
    return pair;
  };
  const passes = new Map();
  // RFC 8292: a signed note for each service, good for some hours.
  const pass = (origin) => {
    const now = Date.now(), had = passes.get(origin);
    if (had && had.until > now) return had.text;
    const part = (x) => b64(JSON.stringify(x)), body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: config.supportEmail ? `mailto:${config.supportEmail}` : config.baseUrl })}`;
    const text = `vapid t=${body}.${b64(crypto.sign('sha256', Buffer.from(body), { key: crypto.createPrivateKey({ key: keys().jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }))}, k=${keys().open}`;
    passes.set(origin, { text, until: now + 6 * HOUR });
    return text;
  };
  const busy = new Set();
  // Sends one notification. Returns true when the service took it. A phone that is gone is forgotten.
  const send = async (d, kind, data) => {
    if (!goodAddress(d.endpoint)) { db.run('DELETE FROM phones WHERE id=?', d.id); return false; }
    try {
      const r = await (app.fetchPush || fetch)(d.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { ttl: String(12 * 3600), urgency: kind === 'payment' ? 'normal' : 'high', topic: kind, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', authorization: pass(new URL(d.endpoint).origin) }, body: seal(JSON.stringify(data), d.p256dh, d.auth) });
      r.body?.cancel?.().catch(() => {});
      if (r.status >= 200 && r.status < 300) { db.run('UPDATE phones SET fails=0, next_at=0, sent_at=? WHERE id=?', app.now(), d.id); return true; }
      // 404 and 410: the owner turned it off in the browser, or the app was removed from the phone. 401 and 403: it belongs to other keys.
      if ([401, 403, 404, 410].includes(r.status)) { db.run('DELETE FROM phones WHERE id=?', d.id); app.log('phone_gone', { status: r.status }); return false; }
      throw new Error(`status ${r.status}`);
    } catch (e) {
      app.log('push_failed', { error: String(e.message).slice(0, 100) });
      // Longer and longer breaks. After ten days without a single success it is given up.
      const n = d.fails + 1; if (n > 40) db.run('DELETE FROM phones WHERE id=?', d.id); else db.run('UPDATE phones SET fails=?, next_at=? WHERE id=?', n, app.now() + Math.min(6 * HOUR, 2 ** Math.min(n, 12) * MINUTE), d.id);
      return false;
    }
  };
  const inLang = (d, fn) => withLang(d.lang || db.get('SELECT lang FROM accounts WHERE id=?', d.account_id)?.lang, fn);

  const self = {
    openKey: () => keys().open,
    all: (accountId) => db.all('SELECT * FROM phones WHERE account_id=? ORDER BY id', accountId),
    mine: (ctx, accountId) => { const t = /(?:^|;\s*)phone=([\w-]{20,60})(?:;|$)/.exec(ctx.req.headers.cookie || '')?.[1]; return (t && db.get('SELECT * FROM phones WHERE cookie_hash=? AND account_id=?', sha256(t), accountId)) || null; },
    // Turns it on for one phone. Returns the secret that this phone's browser keeps, or an error. Only what comes from now on is told.
    turnOn(account, v, lang) {
      if (!goodAddress(v.endpoint) || !goodKeys(v.p256dh, v.auth)) return { error: 'address' };
      const now = app.now(), token = randomToken(24), top = (t) => db.get(`SELECT coalesce(max(id),0) n FROM ${t}`).n;
      return db.tx(() => {
        // The same browser, also when another account used it before: it belongs to whoever is signed in now.
        const old = db.get('SELECT * FROM phones WHERE endpoint=?', v.endpoint), same = old?.account_id === account.id ? old : null;
        if (!same && db.get('SELECT count(*) n FROM phones WHERE account_id=?', account.id).n >= MOST_PHONES) return { error: 'many' };
        if (old) db.run('DELETE FROM phones WHERE id=?', old.id);
        const paid = account.plan_status === 'past_due' ? account.past_due_at || 0 : 0;
        const id = Number(db.run('INSERT INTO phones(account_id,cookie_hash,endpoint,p256dh,auth,name,lang,zone,kinds,quiet_from,quiet_to,told_question,told_request,told_payment,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          account.id, sha256(token), v.endpoint, v.p256dh, v.auth, v.name, lang, validZone(v.zone) ? v.zone : 'UTC', v.kinds.join(','), v.quiet_from, v.quiet_to, same?.told_question ?? top('questions'), same?.told_request ?? top('orders'), same?.told_payment ?? paid, same?.created_at ?? now).lastInsertRowid);
        return { id, token };
      });
    },
    change: (accountId, id, v) => db.run('UPDATE phones SET kinds=?, quiet_from=?, quiet_to=? WHERE id=? AND account_id=?', v.kinds.join(','), v.quiet_from, v.quiet_to, id, accountId).changes > 0,
    turnOff: (accountId, id) => db.run('DELETE FROM phones WHERE id=? AND account_id=?', id, accountId).changes > 0,
    // Signing out on a phone ends its notifications too. After a new password, only the phone that changed it keeps them.
    signedOut(ctx) { const t = /(?:^|;\s*)phone=([\w-]{20,60})(?:;|$)/.exec(ctx.req.headers.cookie || '')?.[1]; if (t) db.run('DELETE FROM phones WHERE cookie_hash=?', sha256(t)); },
    onlyThis: (accountId, id = 0) => db.run('DELETE FROM phones WHERE account_id=? AND id!=?', accountId, id),
    test: (d) => inLang(d, () => send(d, 'test', { title: config.appName, body: T('It works. New questions and requests will show like this.'), url: '/app/phone', tag: 'test' })),

    // What is new for one phone, said without any detail about a customer.
    news(d) {
      const kinds = d.kinds.split(','), out = [], one = (rows) => (new Set(rows.map((r) => r.shop_id)).size === 1 ? rows[0] : null);
      if (kinds.includes('question')) {
        const rows = db.all("SELECT q.id, q.shop_id, s.name FROM questions q JOIN shops s ON s.id=q.shop_id WHERE s.account_id=? AND q.status='open' AND q.id>? ORDER BY q.id", d.account_id, d.told_question), shop = one(rows);
        if (rows.length) out.push({ kind: 'question', upTo: rows.at(-1).id, title: shop?.name || config.appName, body: N(rows.length, 'A customer has a new question for you.', '{1} new questions are waiting for you.'), url: shop ? `/app/s/${shop.shop_id}/questions` : '/app' });
      }
      if (kinds.includes('request')) {
        const rows = db.all("SELECT o.id, o.shop_id, s.name FROM orders o JOIN shops s ON s.id=o.shop_id WHERE s.account_id=? AND o.status='new' AND o.id>? ORDER BY o.id", d.account_id, d.told_request), shop = one(rows);
        if (rows.length) out.push({ kind: 'request', upTo: rows.at(-1).id, title: shop?.name || config.appName, body: N(rows.length, 'There is a new request from a customer.', '{1} new requests are waiting for you.'), url: shop ? `/app/s/${shop.shop_id}/requests` : '/app' });
      }
      if (kinds.includes('payment')) {
        const a = db.get("SELECT * FROM accounts WHERE id=? AND free=0 AND plan_status='past_due' AND past_due_at>?", d.account_id, d.told_payment);
        // Somebody who also paid another way loses nothing now.
        if (a && !entitlement(a, app.now()).handEnds) out.push({ kind: 'payment', upTo: a.past_due_at, title: config.appName, body: T('Your last payment did not go through. Please look at your plan.'), url: '/app/billing' });
      }
      return out;
    },
    // Looks at one account at once, or at all of them each minute. What came in the quiet hours is told together when they are over.
    async run(accountId = null) {
      if (app.held() || app.closing) return;
      const now = app.now();
      for (const { id } of db.all(`SELECT p.id FROM phones p JOIN accounts a ON a.id=p.account_id WHERE a.paused_at IS NULL AND p.next_at<=? ${accountId ? 'AND p.account_id=?' : ''} ORDER BY p.id`, ...[now, accountId].filter((x) => x !== null))) {
        if (busy.has(id) || app.closing) continue;
        busy.add(id);
        try {
          const d = db.get('SELECT * FROM phones WHERE id=?', id);
          if (!d || isQuiet(d, now)) continue;
          for (const x of inLang(d, () => self.news(d))) {
            // Many questions in one minute are one notification, not twenty.
            if (now - (d[`${x.kind}_at`] || 0) < 2 * MINUTE && now >= (d[`${x.kind}_at`] || 0)) continue;
            const { kind, upTo, ...data } = x;
            if (!(await send(d, kind, { ...data, tag: `${kind}${data.url}` }))) break;
            db.run(`UPDATE phones SET told_${kind}=?, ${kind}_at=? WHERE id=?`, upTo, now, id);
          }
        } finally { busy.delete(id); }
      }
    },
    // Called when something new has just come. It never holds up the customer.
    soon(shopId) { const a = db.get('SELECT s.account_id id FROM shops s WHERE s.id=? AND EXISTS(SELECT 1 FROM phones WHERE account_id=s.account_id)', shopId); if (a) setImmediate(() => { if (!app.closed) self.run(a.id).catch((e) => app.log('error', { error: String(e) })); }); },
  };
  return self;
}
