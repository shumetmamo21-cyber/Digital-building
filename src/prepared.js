// Shops that the app's owner prepares for somebody who agreed to it. The shop belongs to the owner's account until it is taken, its chat is closed
// to the public, and only a secret link opens it. Nobody took it after 14 days: then everything in it is deleted.
import { HttpError } from './http.js';
import { decrypt, encrypt, randomToken, sha256 } from './crypto.js';
import { PLANS, entitlement } from './plans.js';

const DAY = 86400000;
export const READY_DAYS = 14, MOST_READY = 50, MOST_QUESTIONS = 60;
export function prepared(app) {
  const { db, config } = app;
  const self = {
    is: (shopId) => !!db.get('SELECT 1 FROM prepared WHERE shop_id=? AND taken_at IS NULL', shopId),
    // The room that the owner will have. A shop with more in it could not answer in their free trial.
    room: (shop, p) => (self.is(shop.id) ? PLANS.trial : p),
    get: (id) => (/^\d{1,15}$/.test(String(id)) ? db.get('SELECT * FROM prepared WHERE id=?', Number(id)) : null),
    list: () => db.all('SELECT p.*, a.email taker FROM prepared p LEFT JOIN accounts a ON a.id=p.account_id WHERE p.shop_id IS NOT NULL AND p.gone_at IS NULL ORDER BY p.taken_at IS NOT NULL, p.id DESC LIMIT 100'),
    link: (p) => { try { return `${config.baseUrl}/ready/${decrypt(config.secret, p.token)}`; } catch { return ''; } },
    // How many were prepared, opened, taken and paid. The rows stay for this, without a name, when a shop is gone.
    count: () => ({ ...db.get('SELECT count(*) made, count(opened_at) opened, count(taken_at) taken, count(paid_at) paid FROM prepared') }),
    // `agreed`: the app's owner says that the owner of the shop agreed. Without it, nothing is made.
    make(a, { name, trade, language, timezone, domain, email, color, agreed }) {
      if (agreed !== true) throw new HttpError(422, 'Tick that the owner of the shop agreed.');
      if (db.get('SELECT count(*) n FROM prepared WHERE shop_id IS NOT NULL AND taken_at IS NULL').n >= MOST_READY) throw new HttpError(422, `There can be ${MOST_READY} prepared shops at the same time. Delete one first.`);
      const now = app.now(), token = randomToken();
      return db.tx(() => {
        const shop = Number(db.run("INSERT INTO shops(account_id,key,name,domains,timezone,trade,language,step,color,chat_on,mail_questions,mail_report,created_at,notified_at) VALUES(?,?,?,?,?,?,?,'facts',?,0,0,0,?,?)", a.id, randomToken(12), name, JSON.stringify(domain ? [domain] : []), timezone, trade, language, color, now, now).lastInsertRowid);
        db.run('INSERT INTO prepared(shop_id,hash,token,email,agreed_at,made_at,ends_at) VALUES(?,?,?,?,?,?,?)', shop, sha256(token), encrypt(config.secret, token), email, now, now, now + READY_DAYS * DAY);
        return shop;
      });
    },
    // A new link ends the old one at once, also for somebody who signed up with it and has not confirmed yet, and gives 14 days again.
    renew: (p) => db.tx(() => { const token = randomToken(); self.forget(p); return db.run('UPDATE prepared SET hash=?, token=?, ends_at=? WHERE id=? AND taken_at IS NULL AND gone_at IS NULL', sha256(token), encrypt(config.secret, token), app.now() + READY_DAYS * DAY, p.id).changes > 0; }),
    // The pages that are open while a shop is prepared. Whatever would show it to customers, or connect it to somebody, waits for its owner.
    open: (rest) => /^\/(?:facts|products|start|try|photos|delivery)(?:\/|$)/.test(rest),
    // Returns { p, shop }, or nothing for a link that is wrong or over. A link of a shop that has its owner returns { p }.
    find(token) {
      if (!/^[\w-]{20,100}$/.test(token || '')) return null;
      const p = db.get('SELECT * FROM prepared WHERE hash=?', sha256(token)); if (!p || p.gone_at) return null;
      if (p.taken_at) return { p, taken: true };
      const shop = p.ends_at > app.now() && db.get('SELECT * FROM shops WHERE id=?', p.shop_id); return shop ? { p, shop } : null;
    },
    opened: (p) => db.run('UPDATE prepared SET opened_at=? WHERE id=? AND opened_at IS NULL', app.now(), p.id),
    // Accounts whose wish came too late. The page after the sign-up tells them.
    late: new Set(),
    // Accounts that got their shop with the sign-up, so the first page speaks of that shop.
    given: new Set(),
    forget(p) { for (const w of db.all('SELECT account_id id FROM prepared_wish WHERE prepared_id=?', p.id)) self.late.add(w.id); db.run('DELETE FROM prepared_wish WHERE prepared_id=?', p.id); },
    may: (p, email) => !p.email || p.email === email,
    // Somebody signs up with the link. The shop is theirs only when they have confirmed their email address, so the wish is kept until then.
    wish: (p, accountId) => db.run('INSERT INTO prepared_wish(account_id,prepared_id) VALUES(?,?) ON CONFLICT(account_id) DO UPDATE SET prepared_id=excluded.prepared_id', accountId, p.id),
    // Runs when an address was confirmed. Returns the shop, or 0 when there is none any more.
    confirmed(a) {
      const w = db.get('SELECT prepared_id id FROM prepared_wish WHERE account_id=?', a.id); if (!w) return 0;
      db.run('DELETE FROM prepared_wish WHERE account_id=?', a.id); const id = self.take(self.get(w.id), a); (id ? self.given : self.late).add(a.id); return id;
    },
    room4: (a) => db.get('SELECT count(*) n FROM shops WHERE account_id=? AND id NOT IN (SELECT shop_id FROM prepared WHERE shop_id IS NOT NULL AND taken_at IS NULL)', a.id).n < entitlement(a, app.now()).shops,
    // The shop goes over to its owner as a new one: what the app's owner tried in it is not theirs, and doesn't stay.
    take(p, a) {
      if (!p || !a?.verified_at || a.paused_at || !self.may(p, a.email) || !self.room4(a)) return 0;
      return db.tx(() => {
        // The one who prepared it is not the one it is for.
        if (db.get('SELECT 1 FROM shops WHERE id=? AND account_id=?', p.shop_id, a.id)) return 0;
        const now = app.now(); if (!db.run("UPDATE prepared SET taken_at=?, account_id=?, token='', email='' WHERE id=? AND taken_at IS NULL AND gone_at IS NULL AND ends_at>? AND shop_id IS NOT NULL", now, a.id, p.id, now).changes) return 0;
        db.run('DELETE FROM questions WHERE shop_id=?', p.shop_id); db.run('DELETE FROM chats WHERE shop_id=?', p.shop_id);
        db.run("UPDATE shops SET account_id=?, chat_on=1, mail_questions=1, mail_report=1, step='facts', tried_at=NULL, created_at=?, notified_at=? WHERE id=?", a.id, now, now, p.shop_id);
        const name = db.get('SELECT name FROM shops WHERE id=?', p.shop_id).name;
        for (const to of config.adminEmails) app.mail({ to, subject: `${config.appName}: ${name} has its owner now`, body: `${a.email} took the shop that you prepared, ${name}. Is this not the right person? Then pause the account at once, and write to the real owner:\n${config.baseUrl}/admin/account/${a.id}` });
        return p.shop_id;
      });
    },
    // Deletes a prepared shop with everything in it. Only the count stays.
    async drop(p) {
      if (p.taken_at || p.gone_at) return false;
      const shop = p.shop_id; if (shop) await app.bots.disconnect({ id: shop });
      const gone = db.tx(() => { if (!db.run("UPDATE prepared SET gone_at=?, email='', token='', hash='gone-'||id, shop_id=NULL WHERE id=? AND taken_at IS NULL AND gone_at IS NULL", app.now(), p.id).changes) return false; self.forget(p); if (shop) db.run('DELETE FROM shops WHERE id=?', shop); return true; });
      if (gone && shop) app.posts.dropShopPhotos(shop); return gone;
    },
    async work() {
      const now = app.now();
      db.run('UPDATE prepared SET paid_at=? WHERE paid_at IS NULL AND account_id IN (SELECT id FROM accounts WHERE paid_at IS NOT NULL)', now);
      // Nothing is deleted while the clock may be wrong, or in a copy that was brought back.
      if (app.held() || app.jobs?.unsure()) return;
      for (const p of db.all('SELECT * FROM prepared WHERE taken_at IS NULL AND gone_at IS NULL AND ends_at<=? LIMIT 20', now)) await self.drop(p);
    },
  };
  return self;
}
