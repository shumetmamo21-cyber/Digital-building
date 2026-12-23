import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, 32, COST);
  return `s1$${salt.toString('base64url')}$${key.toString('base64url')}`;
}
export async function checkPassword(password, stored) {
  const [v, salt, key] = String(stored).split('$');
  if (v !== 's1') return false;
  const got = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64url'), 32, COST);
  return crypto.timingSafeEqual(got, Buffer.from(key, 'base64url'));
}

// Two uses of the app secret get two separate keys.
const derive = (secret, use) => Buffer.from(crypto.hkdfSync('sha256', secret, 'shop-answers', use, 32));
export const hmac = (secret, use, text) => crypto.createHmac('sha256', derive(secret, use)).update(text).digest('base64url');

export function encrypt(secret, text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', derive(secret, 'encrypt'), iv);
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return ['e1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), body.toString('base64url')].join('.');
}
export function decrypt(secret, stored) {
  const [v, iv, tag, body] = String(stored).split('.');
  if (v !== 'e1') throw new Error('Unknown encrypted format');
  const d = crypto.createDecipheriv('aes-256-gcm', derive(secret, 'encrypt'), Buffer.from(iv, 'base64url'));
  d.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([d.update(Buffer.from(body, 'base64url')), d.final()]).toString('utf8');
}

// The same secret, written differently each time: random bytes, then the secret mixed with them.
const mix = (a, b) => Buffer.from(a.map((x, i) => x ^ b[i]));
export const masked = (text) => { const b = Buffer.from(text), pad = crypto.randomBytes(b.length); return Buffer.concat([pad, mix(b, pad)]).toString('base64url'); };
export const unmasked = (text) => { const b = Buffer.from(String(text), 'base64url'), half = b.length >> 1; return mix(b.subarray(half), b.subarray(0, half)).toString(); };
