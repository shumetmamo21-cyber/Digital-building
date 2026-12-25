// A daily copy of everything, away from the server, in any storage that speaks S3 (Cloudflare R2, Backblaze B2, Amazon S3 and others).
// Each file is locked with a backup key before it leaves. The owner keeps that key: without it, nobody can read the copies.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { randomToken } from './crypto.js';
import { base32 } from './totp.js';
import { dayKey } from './plans.js';
import { fullBackup, takeBackup } from './restore.js';

const DAY = 86400000, KEEP = 7;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const mac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
const quote = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
class StorageError extends Error { constructor(m, status = 0) { super(m); this.status = status; } }

// ---- The lock. The name of each file is part of it, so files can't be swapped.
const newKey = () => base32(crypto.randomBytes(20)).match(/.{4}/g).join('-');
const keyOf = (k) => Buffer.from(crypto.hkdfSync('sha256', String(k).toUpperCase().replace(/[^A-Z2-7]/g, ''), 'shop-answers', 'outside-copy', 32));
export function seal(key, name, data) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', keyOf(key), iv);
  c.setAAD(Buffer.from(name));
  const body = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([Buffer.from('SC1'), iv, c.getAuthTag(), body]);
}
export function unseal(key, name, box) {
  if (box.subarray(0, 3).toString() !== 'SC1') throw new Error('Not one of our files');
  const d = crypto.createDecipheriv('aes-256-gcm', keyOf(key), box.subarray(3, 15));
  d.setAAD(Buffer.from(name)); d.setAuthTag(box.subarray(15, 31));
  return Buffer.concat([d.update(box.subarray(31)), d.final()]);
}

// ---- The storage. Requests are signed with AWS Signature Version 4, which all of these services use.
export function storage(cfg, fetchFn, now = Date.now) {
  const base = new URL(cfg.endpoint);
  async function call(method, key, { query = {}, body = Buffer.alloc(0) } = {}) {
    const stamp = new Date(now()).toISOString().replace(/[-:]|\.\d{3}/g, ''), day = stamp.slice(0, 8), hash = sha(body);
    const at = `${base.pathname.replace(/\/$/, '')}/${quote(cfg.bucket)}${key ? `/${key.split('/').map(quote).join('/')}` : ''}`;
    const q = Object.entries(query).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${quote(k)}=${quote(v)}`).join('&');
    const signed = 'host;x-amz-content-sha256;x-amz-date', scope = `${day}/${cfg.region}/s3/aws4_request`;
    const request = [method, at, q, `host:${base.host}`, `x-amz-content-sha256:${hash}`, `x-amz-date:${stamp}`, '', signed, hash].join('\n');
    const k = ['s3', 'aws4_request'].reduce(mac, mac(mac(`AWS4${cfg.secretKey}`, day), cfg.region));
    const signature = mac(k, ['AWS4-HMAC-SHA256', stamp, scope, sha(request)].join('\n')).toString('hex');
    let r;
    try {
      r = await fetchFn(`${base.origin}${at}${q ? `?${q}` : ''}`, { method, redirect: 'error', headers: { 'x-amz-date': stamp, 'x-amz-content-sha256': hash, authorization: `AWS4-HMAC-SHA256 Credential=${cfg.keyId}/${scope}, SignedHeaders=${signed}, Signature=${signature}` }, ...(method === 'PUT' ? { body } : {}), signal: AbortSignal.timeout(120000) });
    } catch { throw new StorageError('The storage could not be reached.'); }
    if (r.ok) return r;
    const code = /<Code>(\w{1,60})<\/Code>/.exec(await r.text().catch(() => ''))?.[1] || '';
    throw new StorageError(`The storage answered ${r.status}${code ? ` (${code})` : ''}.`, r.status);
  }
  return {
    put: (key, data) => call('PUT', key, { body: data }),
    get: async (key) => Buffer.from(await (await call('GET', key)).arrayBuffer()),
    del: (key) => call('DELETE', key),
    async list(prefix) {
      const out = [];
      for (let next = ''; ;) {
        const xml = await (await call('GET', '', { query: { 'list-type': '2', prefix, ...(next ? { 'continuation-token': next } : {}) } })).text();
        for (const m of xml.matchAll(/<Key>([^<]*)<\/Key>/g)) out.push(m[1].replace(/&amp;/g, '&'));
        next = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? (/<NextContinuationToken>([^<]*)</.exec(xml)?.[1] || '').replace(/&amp;/g, '&').replace(/&#43;/g, '+') : '';
        if (!next) return out;
      }
    },
  };
}
// Turns what the owner typed into settings, or says what is wrong.
export function readForm(v, production = true) {
  let endpoint;
  try { endpoint = new URL(/^https?:\/\//i.test(v.endpoint) ? v.endpoint : `https://${v.endpoint}`); } catch { return { bad: 'Please check the address of the storage. It looks like https://abc.r2.cloudflarestorage.com.' }; }
  if (production && endpoint.protocol !== 'https:') return { bad: 'The address of the storage must start with https://' };
  if (endpoint.search || endpoint.hash || endpoint.username) return { bad: 'Please check the address of the storage.' };
  if (!/^[a-z0-9][a-z0-9.-]{1,62}$/.test(v.bucket)) return { bad: 'Please check the name of the bucket. It has only small letters, numbers and hyphens.' };
  // Some services show the address with the bucket at its end, and most name the region in it.
  if (endpoint.pathname.replace(/\/$/, '') === `/${v.bucket}`) endpoint.pathname = '/';
  const region = v.region || /^s3[.-]([a-z0-9-]+)\.[a-z]/.exec(endpoint.hostname)?.[1] || 'auto';
  if (!/^[a-z0-9-]{2,40}$/.test(region)) return { bad: 'Please check the region. On Cloudflare R2 it is "auto".' };
  if (!v.keyId || !v.secretKey) return { bad: 'Please paste both keys of the storage.' };
  return { cfg: { endpoint: endpoint.href.replace(/\/$/, ''), region, bucket: v.bucket, keyId: v.keyId, secretKey: v.secretKey } };
}
const newFolder = () => `shop-app-${randomToken(6).replace(/[-_]/g, 'x').toLowerCase()}`;
const plain = (e) => (!(e instanceof StorageError) ? 'Something went wrong.' : e.status === 403 || e.status === 401 ? 'The storage does not accept these keys, or they may not read, write and delete in this bucket.' : e.status === 404 ? 'There is no bucket with this name at this address.' : e.message);

export function outside(app) {
  const { db, config } = app;
  const setting = (n) => db.get('SELECT value FROM settings WHERE name=?', n)?.value;
  const put = (n, v) => db.run('INSERT INTO settings(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value', n, String(v));
  const open = (cfg) => storage(cfg, (...a) => app.fetch(...a), app.now);
  const root = path.join(config.dataDir, 'photos');
  const photosHere = () => (fs.existsSync(root) ? fs.readdirSync(root).filter((d) => /^\d+$/.test(d)).flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => PHOTO.test(f)).map((f) => `${d}/${f}`)) : []);
  let retryAt = 0;
  const self = {
    settings: () => app.setup.get().outside || null,
    lastAt: () => Number(setting('outside_at') || 0),
    // Writes, lists, reads and deletes one small file, before anything is saved. Returns the problem, or ''.
    async tryOut(cfg) {
      const s = open(cfg), key = `shop-app-test/${randomToken(9)}`, data = crypto.randomBytes(64), lock = newKey();
      try {
        await s.put(key, seal(lock, key, data));
        const found = (await s.list(key)).includes(key), same = unseal(lock, key, await s.get(key)).equals(data);
        await s.del(key);
        return found && same ? '' : 'The storage did not give back the test file as it was.';
      } catch (e) { return plain(e); }
    },
    // The folder belongs to this app alone, so another app in the same bucket is never touched.
    save(cfg) {
      const old = self.settings();
      app.setup.save({ outside: { ...cfg, key: old?.key || newKey(), folder: old && !old.wait ? old.folder : newFolder(), since: app.now() } });
      app.alerts.close('copy_wait');
      db.run("DELETE FROM settings WHERE name IN ('outside_day','outside_at')");
      retryAt = 0;
    },
    // After a restore, the owner says that this is the real app now. It gets a folder of its own.
    go() { const o = self.settings(); if (o?.wait) self.save({ endpoint: o.endpoint, region: o.region, bucket: o.bucket, keyId: o.keyId, secretKey: o.secretKey }); },
    stop() { app.setup.save({ outside: null }); app.alerts.close('copy_wait'); db.run("DELETE FROM settings WHERE name IN ('outside_day','outside_at')"); app.alerts.close('copy'); app.alerts.close('copy_old'); },

    // Once a day. Photos go first, so that the newest copy of the data always finds its photos.
    async copy() {
      const o = self.settings();
      if (!o) return false;
      const s = open(o), day = dayKey(app.now()), name = `${o.folder}/data/${day}`, there = new Set(await s.list(`${o.folder}/photos/`)), here = photosHere();
      for (const p of here) {
        const key = `${o.folder}/photos/${p}`;
        if (there.has(key)) continue;
        let data;
        // A photo can be deleted while the copy runs.
        try { data = fs.readFileSync(path.join(root, p)); } catch { continue; }
        await s.put(key, seal(o.key, `photos/${p}`, data));
      }
      const data = fullBackup(app);
      await s.put(name, seal(o.key, `data/${day}`, data));
      // Read back and compared, so "copied" is only said when it is true.
      if (!unseal(o.key, `data/${day}`, await s.get(name)).equals(data)) throw new StorageError('The storage did not give the copy back as it was.');
      // The owner may have changed or stopped it while this one ran.
      if (self.settings()?.since !== o.since) return false;
      put('outside_at', app.now()); put('outside_day', day);
      // What was deleted here goes there too, and the seven newest days stay.
      const keep = new Set([...photosHere(), ...db.all('SELECT shop_id, photo FROM posts WHERE photo IS NOT NULL UNION SELECT shop_id, photo FROM products WHERE photo IS NOT NULL UNION SELECT shop_id, logo FROM pages WHERE logo IS NOT NULL UNION SELECT shop_id, cover FROM pages WHERE cover IS NOT NULL').map((p) => `${p.shop_id}/${p.photo}`)].map((p) => `${o.folder}/photos/${p}`));
      for (const key of there) if (!keep.has(key)) await s.del(key);
      const days = (await s.list(`${o.folder}/data/`)).filter((k) => /\/data\/\d{4}-\d\d-\d\d$/.test(k)).sort();
      for (const key of days.slice(0, -KEEP)) await s.del(key);
      return true;
    },
    // Called every minute or so. Copies once a day, tries again an hour after a problem, and never runs twice at once.
    work() {
      const o = self.settings(), now = app.now();
      if (!o || o.wait || self.running) return self.running;
      if (now - Math.max(self.lastAt(), o.since) > 7 * DAY) app.alerts.keep('copy_old', self.lastAt() ? `The last one is from ${dayKey(self.lastAt())}.` : 'None was made yet.'); else app.alerts.close('copy_old');
      if (setting('outside_day') === dayKey(now) || now < retryAt) return undefined;
      return (self.running = self.copy().then(() => { if (!app.closed) { retryAt = 0; app.alerts.close('copy'); app.alerts.close('copy_old'); } }, (e) => {
        if (app.closed || self.settings()?.since !== o.since) return;
        retryAt = app.now() + 3600000;
        app.log('outside_copy_failed', { error: e.message });
        app.alerts.raise('copy', plain(e));
      }).finally(() => { self.running = null; }));
    },
    again() { db.run("DELETE FROM settings WHERE name='outside_day'"); retryAt = 0; return self.work(); },

    // ---- On a new, empty app: brings everything back from the newest copy.
    restoring: null,
    restore(cfg, key, base) {
      const st = (self.restoring = { text: 'Looking for the newest copy…', error: '', done: false });
      return (async () => {
        try {
          const s = open(cfg), all = (await s.list('shop-app-')).filter((k) => /^shop-app-[a-z0-9]+\/data\/\d{4}-\d\d-\d\d$/.test(k)).sort((a, b) => (a.slice(-10) < b.slice(-10) ? 1 : -1));
          if (!all.length) throw new StorageError('There is no copy of this app in this storage.');
          let data, from;
          for (const k of all) { try { data = unseal(key, k.split('/').slice(1).join('/'), await s.get(k)); from = k; break; } catch (e) { if (e instanceof StorageError) throw e; } }
          if (!data) throw new StorageError('The backup key does not fit these copies. Type it exactly as it was shown to you.');
          const folder = from.split('/')[0], photos = (await s.list(`${folder}/photos/`)).map((k) => k.slice(folder.length + 8)).filter((p) => /^\d{1,15}\//.test(p) && PHOTO.test(p.split('/')[1]) && p.split('/').length === 2);
          let n = 0, broken = 0;
          for (const p of photos) {
            st.text = `Bringing back photo ${++n} of ${photos.length}…`;
            const file = path.join(root, p), box = await s.get(`${folder}/photos/${p}`).catch((e) => { if (e.status === 404) return null; throw e; });
            // One damaged photo must not hold back everything else.
            let body;
            try { body = unseal(key, `photos/${p}`, box); } catch { broken++; continue; }
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, body, { mode: 0o600 });
          }
          const bad = await takeBackup(app, [data], base);
          if (bad) throw new StorageError(bad);
          st.done = true; st.text = `The copy of ${from.slice(-10)} is in place, with ${photos.length - broken} ${photos.length - broken === 1 ? 'photo' : 'photos'}.${broken ? ` ${broken} more could not be read.` : ''} The app starts again now. Open this page again in a minute, then sign in.`;
          app.log('restore', { note: 'A copy from outside was put in place. The app starts again now.' });
          setTimeout(() => app.restart?.(), 3000).unref?.();
        } catch (e) { st.error = plain(e); if (!(e instanceof StorageError)) app.log('error', { where: 'restore', error: String(e.message) }); }
      })();
    },
  };
  return self;
}
const PHOTO = /^[\w-]{10,60}\.(?:jpg|png|webp)$/;
