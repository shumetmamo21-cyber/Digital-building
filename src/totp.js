// The six-digit codes of an authenticator app (RFC 6238), and one-time recovery codes.
import crypto from 'node:crypto';
import { decrypt, encrypt, hmac, safeEqual } from './crypto.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', STEP = 30000;
export const base32 = (buf) => { let bits = '', out = ''; for (const b of buf) bits += b.toString(2).padStart(8, '0'); for (let i = 0; i < bits.length; i += 5) out += LETTERS[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]; return out; };
const unbase32 = (s) => { let bits = ''; for (const c of s.replace(/=+$/, '')) bits += LETTERS.indexOf(c).toString(2).padStart(5, '0'); return Buffer.from((bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2))); };
export function codeAt(secret, step) {
  const n = Buffer.alloc(8); n.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', unbase32(secret)).update(n).digest(), at = h[19] & 15;
  return String((h.readUInt32BE(at) & 0x7fffffff) % 1e6).padStart(6, '0');
}

export function twoStep(app) {
  const { db, config } = app;
  const plain = (code) => String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const hash = (id, code) => hmac(config.secret, 'recovery', `${id}:${plain(code)}`);
  // A phone's clock can be half a minute off. Returns the step that fits, or 0.
  const fits = (secret, code, after) => { const now = Math.floor(app.now() / STEP); for (const s of [now, now - 1, now + 1]) if (s > after && safeEqual(codeAt(secret, s), code)) return s; return 0; };
  const self = {
    on: (a) => !!a?.totp_enc,
    newSecret: () => base32(crypto.randomBytes(20)),
    link: (a, secret) => `otpauth://totp/${encodeURIComponent(config.appName)}:${encodeURIComponent(a.email)}?secret=${secret}&issuer=${encodeURIComponent(config.appName)}`,
    isRecovery: (typed) => plain(typed).length === 12,
    // True once for each code. A recovery code works once too.
    check(accountId, typed) {
      const code = plain(typed);
      return db.tx(() => {
        const a = db.get('SELECT * FROM accounts WHERE id=?', accountId);
        if (!self.on(a)) return false;
        if (/^\d{6}$/.test(code)) {
          const step = fits(decrypt(config.secret, a.totp_enc), code, a.totp_last);
          if (step) db.run('UPDATE accounts SET totp_last=? WHERE id=?', step, a.id);
          return !!step;
        }
        return self.isRecovery(code) && db.run('UPDATE recovery SET used_at=? WHERE account_id=? AND hash=? AND used_at IS NULL', app.now(), a.id, hash(a.id, code)).changes === 1;
      });
    },
    left: (a) => db.get('SELECT count(*) n FROM recovery WHERE account_id=? AND used_at IS NULL', a.id).n,
    // Ten new codes. The old ones stop working. They are shown once, and only a one-way form is kept.
    newCodes(a) {
      const codes = Array.from({ length: 10 }, () => base32(crypto.randomBytes(8)).slice(0, 12));
      db.tx(() => { db.run('DELETE FROM recovery WHERE account_id=?', a.id); for (const c of codes) db.run('INSERT INTO recovery(account_id,hash) VALUES(?,?)', a.id, hash(a.id, c)); });
      return codes.map((c) => c.match(/.{4}/g).join('-'));
    },
    // Turned on only after the first right code, so a mistake with the phone can't lock anyone out. Every other device is signed out.
    start(a, secret, code, keep, phone = 0) {
      const step = /^[A-Z2-7]{32}$/.test(secret) && fits(secret, plain(code), 0);
      if (!step) return null;
      return db.tx(() => {
        db.run('UPDATE accounts SET totp_enc=?, totp_last=? WHERE id=?', encrypt(config.secret, secret), step, a.id);
        db.run('DELETE FROM sessions WHERE account_id=? AND hash!=?', a.id, keep);
        app.push.onlyThis(a.id, phone);
        return self.newCodes(a);
      });
    },
    stop: (id) => db.tx(() => { db.run('UPDATE accounts SET totp_enc=NULL, totp_last=0 WHERE id=?', id); db.run('DELETE FROM recovery WHERE account_id=?', id); }),
    // The last way back in, for someone who lost the phone and the codes: the server's own settings.
    offFromServer() {
      const a = config.twoStepOff && db.get('SELECT * FROM accounts WHERE email=? AND totp_enc IS NOT NULL', config.twoStepOff);
      if (!a) return;
      self.stop(a.id);
      app.log('two_step_off', { note: 'Turned off by TWO_STEP_OFF in the server settings. Remove that setting now.' });
      app.mail({ to: a.email, subject: `${config.appName}: two-step sign-in is off`, body: `Two-step sign-in was turned off for your account, because TWO_STEP_OFF stands in your server's settings.\n\nRemove that setting, sign in, and turn two-step sign-in on again. If this wasn't you, somebody else can change your server. Change your password at your host at once.` });
    },
  };
  return self;
}
