// The post planner. Its first rule: never say a post went out unless the network said so.
import fs from 'node:fs';
import path from 'node:path';
import { decrypt, randomToken } from './crypto.js';
import { TelegramError, whatWentWrong } from './telegram.js';
import { take, giveBack } from './usage.js';
import { nextWeekly, slotOf } from './time.js';
import { entitlement } from './plans.js';
import { T, later, withLang } from './i18n.js';

const TEXT_MAX = 4096, CAPTION_MAX = 1024;
export const LATE = 6 * 3600000;
// Telegram counts a character outside the basic plane, such as most emoji, as two.
const lengthOf = (s) => s.length;
export const NETWORKS = later({
  facebook: { name: 'Facebook', why: 'Facebook has to review an app before it may post for other people.' },
  instagram: { name: 'Instagram', why: 'Instagram needs the same review as Facebook, and a business account.' },
  linkedin: { name: 'LinkedIn', why: 'LinkedIn has to approve an app before it may post to company pages.' },
  tiktok: { name: 'TikTok', why: 'TikTok has to audit an app before its posts can be public.' },
  x: { name: 'X', why: 'X charges for each post an app makes.' },
  whatsapp: { name: 'WhatsApp', why: 'WhatsApp has no official way to post to a status or channel for you.' },
});
// Space for photos in each shop, in bytes.
export const photoRoom = (plan) => (plan === 'trial' ? 50e6 : 200e6);
export const STATUS = later({
  draft: 'Draft', planned: 'Planned', sending: 'Sending', mailing: 'Emailing the reminder', sent: 'Posted', reminded: 'Reminder emailed', mixed: 'Posted, and reminder emailed', partly: 'Partly posted', failed: 'Not posted', unsure: 'Check this one', missed: 'Missed',
});
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
function photoType(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return '';
}

export function planner(app) {
  const { db, config } = app;
  const dir = (shopId) => path.join(config.dataDir, 'photos', String(shopId));
  const photoPath = (shopId, name) => (/^[\w-]{10,60}\.(jpg|png|webp)$/.test(name || '') ? path.join(dir(shopId), name) : null);
  const typeOf = (name) => Object.keys(TYPES).find((t) => TYPES[t] === name.split('.').pop());
  // Plans the next round of a weekly post, at the same time on the shop's own clock.
  const again = (postId) => {
    const p = db.get("SELECT p.*, s.timezone, s.account_id FROM posts p JOIN shops s ON s.id=p.shop_id WHERE p.id=? AND p.repeats='week' AND p.next_id IS NULL", postId);
    if (!p || !entitlement(db.get('SELECT * FROM accounts WHERE id=?', p.account_id), app.now()).active) return;
    // The weekday and time the owner chose, even when this round went out later than planned.
    const slot = p.repeat_at || slotOf(p.due_at, p.timezone);
    let due = nextWeekly(slot, p.due_at, p.timezone);
    // Never twice within a day or so, such as after the shop's time zone was changed.
    for (let n = 0; due && (due <= app.now() || due - p.due_at < 30 * 3600000) && n < 60; n++) due = nextWeekly(slot, due, p.timezone);
    const places = db.all('SELECT t.channel_id id FROM targets t JOIN channels c ON c.id=t.channel_id WHERE t.post_id=? AND c.removed_at IS NULL', postId);
    if (!places.length || !due || due <= app.now()) return;
    const id = Number(db.run("INSERT INTO posts(shop_id,body,photo,status,due_at,repeats,repeat_at,created_at,updated_at) VALUES(?,?,?,'planned',?,'week',?,?,?)", p.shop_id, p.body, p.photo, due, slot, app.now(), app.now()).lastInsertRowid);
    for (const c of places) db.run('INSERT INTO targets(post_id,channel_id,next_at) VALUES(?,?,?)', id, c.id, due);
    db.run('UPDATE posts SET next_id=? WHERE id=?', id, postId);
  };
  const settle = (postId) => {
    const all = db.all('SELECT status FROM targets WHERE post_id=?', postId).map((t) => t.status);
    if (!all.length) return null;
    const has = (s) => all.includes(s);
    const status = has('waiting') || has('sending') || has('mailing') ? 'planned' : has('unsure') ? 'unsure' : all.every((s) => s === 'sent') ? 'sent' : all.every((s) => s === 'reminded') ? 'reminded' : all.every((s) => s === 'sent' || s === 'reminded') ? 'mixed' : has('sent') || has('reminded') ? 'partly' : has('missed') ? 'missed' : 'failed';
    db.run('UPDATE posts SET status=?, updated_at=? WHERE id=?', status, app.now(), postId);
    if (status !== 'planned') again(postId);
    return status;
  };
  // What went wrong is kept in English and put into the owner's language when it is shown.
  const tell = (a, t, status, error) => withLang(a.lang, () => app.mail({
    to: a.email, subject: T`${t.shop_name}: a post needs you`,
    body: `${status === 'unsure' ? T`Your post to ${t.title} may or may not have gone out.` : T`Your post to ${t.title} did not go out.`}\n\n${whatWentWrong(error)}\n\n${T('The post:')}\n${t.body.slice(0, 300)}\n\n${T('Open it:')} ${config.baseUrl}/app/s/${t.shop_id}/posts/${t.post_id}`,
  }));
  const self = {
    photoBytes(shopId) {
      const d = dir(shopId);
      return fs.existsSync(d) ? fs.readdirSync(d).reduce((n, f) => n + fs.statSync(path.join(d, f)).size, 0) : 0;
    },
    // Returns the photo's name, null when it is not a photo, or '' when the shop has no room left.
    savePhoto(shopId, buf, room = Infinity) {
      const type = photoType(buf);
      if (!type) return null;
      // The oldest photos that were already posted make room first.
      for (const p of db.all("SELECT id, photo FROM posts WHERE shop_id=? AND photo IS NOT NULL AND status IN ('sent','reminded','mixed') AND photo NOT IN (SELECT photo FROM posts WHERE photo IS NOT NULL AND status IN ('draft','planned')) ORDER BY updated_at", shopId)) {
        if (self.photoBytes(shopId) + buf.length <= room) break;
        db.run('UPDATE posts SET photo=NULL WHERE id=?', p.id);
        self.dropPhoto(shopId, p.photo);
      }
      if (self.photoBytes(shopId) + buf.length > room) return '';
      fs.mkdirSync(dir(shopId), { recursive: true });
      const name = `${randomToken(16)}.${TYPES[type]}`;
      fs.writeFileSync(path.join(dir(shopId), name), buf, { mode: 0o600 });
      return name;
    },
    hasPhoto(shopId, name) { const p = photoPath(shopId, name); return !!p && fs.existsSync(p); },
    readPhoto(shopId, name) {
      const p = photoPath(shopId, name);
      if (!p || !fs.existsSync(p)) return null;
      return { data: fs.readFileSync(p), type: typeOf(name), name };
    },
    // A deleted photo comes back under the same name, when its delete is undone.
    putBack(shopId, name, data) { const p = photoPath(shopId, name); if (p && !fs.existsSync(p)) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data, { mode: 0o600 }); } },
    dropPhoto(shopId, name) {
      const p = photoPath(shopId, name);
      if (p && !db.get('SELECT 1 FROM posts WHERE shop_id=? AND photo=?', shopId, name) && !db.get('SELECT 1 FROM products WHERE shop_id=? AND photo=?', shopId, name) && !db.get('SELECT 1 FROM pages WHERE shop_id=? AND ? IN (logo, cover)', shopId, name)) fs.rmSync(p, { force: true });
    },
    dropShopPhotos(shopId) { fs.rmSync(dir(Number(shopId)), { recursive: true, force: true }); app.lists.drop(Number(shopId)); },

    problems({ text, photo, channels, due }) {
      const out = [];
      if (!text && !photo) out.push(T('Write some text or add a photo.'));
      const max = photo ? CAPTION_MAX : TEXT_MAX;
      if (lengthOf(text) > max) out.push(photo ? T`The text is ${lengthOf(text) - max} characters too long. With a photo, Telegram allows 1,024.` : T`The text is ${lengthOf(text) - max} characters too long. Telegram allows 4,096.`);
      if (due !== undefined) {
        if (due === null) out.push(T('That day or time does not exist. Please pick another.'));
        else if (due < app.now() - 60000) out.push(T('That time has passed. Pick a later one.'));
        else if (due > app.now() + 366 * 86400000) out.push(T('Pick a time within the next year.'));
        if (!channels.length) out.push(T('Pick at least one place to post.'));
      }
      return out;
    },
    save(shop, id, { text, photo, channels, due, repeats = null, idea = null, factId = null }) {
      const now = app.now();
      return db.tx(() => {
        const old = id ? db.get('SELECT * FROM posts WHERE id=? AND shop_id=?', id, shop.id) : null;
        if (id && !old) return null;
        if (old && !['draft', 'planned'].includes(old.status)) return null;
        if (old && db.get("SELECT 1 FROM targets WHERE post_id=? AND (status!='waiting' OR attempts>0)", old.id)) return null;
        const status = due === undefined ? 'draft' : 'planned', when = due ?? idea, slot = repeats && when ? slotOf(when, shop.timezone) : null;
        if (old) db.run('UPDATE posts SET body=?, photo=?, status=?, due_at=?, repeats=?, repeat_at=?, updated_at=? WHERE id=?', text, photo, status, when, repeats, slot, now, old.id);
        else id = Number(db.run('INSERT INTO posts(shop_id,body,photo,status,due_at,repeats,repeat_at,fact_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)', shop.id, text, photo, status, when, repeats, slot, factId, now, now).lastInsertRowid);
        db.run('DELETE FROM targets WHERE post_id=?', id);
        for (const c of channels) db.run('INSERT INTO targets(post_id,channel_id,next_at) SELECT ?, id, ? FROM channels WHERE id=? AND shop_id=? AND removed_at IS NULL', id, due ?? null, c, shop.id);
        if (old?.photo && old.photo !== photo) self.dropPhoto(shop.id, old.photo);
        return id;
      });
    },
    remove(shop, id) {
      const p = db.get('SELECT * FROM posts WHERE id=? AND shop_id=?', id, shop.id);
      if (!p || db.get("SELECT 1 FROM targets WHERE post_id=? AND status='sending'", id)) return false;
      db.run('DELETE FROM posts WHERE id=?', id);
      if (p.photo) self.dropPhoto(shop.id, p.photo);
      return true;
    },
    // Puts the failed places back in line. The person asked for it, so a "check this one" place is tried again too.
    retry(shop, id) {
      const p = db.get('SELECT * FROM posts WHERE id=? AND shop_id=?', id, shop.id);
      if (!p) return false;
      const now = app.now();
      const n = db.run("UPDATE targets SET status='waiting', error=NULL, attempts=0, next_at=? WHERE post_id=? AND status IN ('failed','unsure','missed') AND channel_id IN (SELECT id FROM channels WHERE removed_at IS NULL)", now, id).changes;
      if (!n) return false;
      db.run("UPDATE posts SET status='planned', due_at=? WHERE id=?", now, id);
      return true;
    },

    // Runs every few seconds. Claims one place at a time, so nothing is posted twice.
    run() {
      return (self.running = (self.running || Promise.resolve()).catch(() => {}).then(() => self.work()));
    },
    async work() {
      if (app.held()) return;
      for (let i = 0; i < 200 && !app.closing; i++) {
        const now = app.now();
        const t = db.tx(() => {
          const x = db.get(`SELECT t.*, p.shop_id, p.body, p.photo, p.due_at, p.repeats, c.kind, c.title, c.chat_id, c.token_enc, s.name shop_name, s.account_id
            FROM targets t JOIN posts p ON p.id=t.post_id JOIN channels c ON c.id=t.channel_id JOIN shops s ON s.id=p.shop_id JOIN accounts a ON a.id=s.account_id AND a.paused_at IS NULL
            WHERE t.status='waiting' AND p.status='planned' AND t.next_at<=? ORDER BY t.next_at, t.id LIMIT 1`, now);
          if (x) db.run("UPDATE targets SET status='sending', attempts=attempts+1 WHERE id=?", x.id);
          return x;
        });
        if (!t) return;
        await self.send(t, now);
      }
    },
    async send(t, now) {
      const account = db.get('SELECT * FROM accounts WHERE id=?', t.account_id);
      const end = (status, error = null, remote = null) => {
        db.tx(() => {
          db.run('UPDATE targets SET status=?, error=?, remote_id=?, done_at=? WHERE id=?', status, error, remote, app.now(), t.id);
          settle(t.post_id);
        });
        if (['failed', 'unsure', 'missed'].includes(status)) tell(account, t, status, error);
      };
      if (now - t.due_at > LATE && t.error) return end('failed', t.error);
      if (now - t.due_at > LATE) return end('missed', account.resumed_at > t.due_at ? later('Your account was paused at the planned time, so this post was held back. Post it now if it still makes sense.') : later('The app was not running at the planned time, so this post was held back. Post it now if it still makes sense.'));
      if (!take(db, account, 'posts', now)) return end('failed', entitlement(account, now).active ? later('Your plan has no posts left this month. See Plan and payments.') : t.repeats ? later('Your plan has ended. See Plan and payments. The weekly repeat has stopped too. It goes on when you press Try again after picking a plan.') : later('Your plan has ended. See Plan and payments.'));
      if (t.kind === 'reminder') {
        const net = NETWORKS[t.chat_id]?.name || t.title;
        const at = `${config.baseUrl}/app/s/${t.shop_id}/posts/${t.post_id}`;
        withLang(account.lang, () => app.mail({
          to: account.email, subject: T`Time to post on ${net}: ${t.shop_name}`, targetId: t.id,
          body: `${T`This is the post you planned for ${net}. ${config.appName} can't post there for you yet, so please post it by hand.`}\n\n${t.body}\n\n${t.photo ? T('The photo and the text are here:') : T('Copy it from here:')} ${at}\n`,
        }));
        // It only counts as sent once the email service took it. See reminded() below.
        return db.tx(() => { db.run("UPDATE targets SET status='mailing' WHERE id=?", t.id); settle(t.post_id); });
      }
      let remote;
      try {
        const photo = t.photo ? self.readPhoto(t.shop_id, t.photo) : null;
        if (t.photo && !photo) throw new TelegramError(later('The photo is missing. Add it again.'));
        remote = await app.telegram.post(decrypt(config.secret, t.token_enc), t.chat_id, t.body, photo);
      } catch (e) {
        giveBack(db, account.id, 'posts', now);
        if (!(e instanceof TelegramError)) { app.log('error', { where: 'post', error: String(e.message) }); return end('failed', later('Something went wrong on our side. Please try again.')); }
        if (!e.sure) return end('unsure', later('Telegram did not answer in time, so the post may or may not be in your channel. Look there first. If it is missing, press Try again.'));
        // No internet, so nothing was sent. It goes on trying for as long as the post still makes sense.
        const next = app.now() - t.due_at < 600000 ? 60000 : 600000;
        if (e.away && app.now() + next - t.due_at < LATE) { db.run("UPDATE targets SET status='waiting', attempts=?, next_at=?, error=? WHERE id=?", t.attempts, app.now() + next, e.message, t.id); return; }
        // This was try number attempts + 1. After the fifth, it gives up.
        if (e.temporary && t.attempts < 4) {
          const wait = e.retryAfter ? (e.retryAfter + 1) * 1000 : 60000 * 2 ** t.attempts;
          db.run("UPDATE targets SET status='waiting', next_at=?, error=? WHERE id=?", app.now() + wait, e.message, t.id);
          return;
        }
        return end('failed', e.message);
      }
      // It is in the channel now. If even that can't be written down, it stays as "sending", and recover() asks the owner to look.
      end('sent', null, remote);
    },
    reminded(targetId, ok) {
      const t = db.get(`SELECT t.id, t.post_id, p.body, p.shop_id, c.title, s.name shop_name, s.account_id FROM targets t JOIN posts p ON p.id=t.post_id JOIN channels c ON c.id=t.channel_id JOIN shops s ON s.id=p.shop_id WHERE t.id=? AND t.status='mailing'`, targetId);
      if (!t) return;
      db.tx(() => { db.run('UPDATE targets SET status=?, error=?, done_at=? WHERE id=?', ok ? 'reminded' : 'failed', ok ? null : later('The reminder email did not go through.'), app.now(), t.id); settle(t.post_id); });
      if (!ok) giveBack(db, t.account_id, 'posts', app.now());
    },
    // After a crash, a place left as "sending" may have been posted. It is never sent again by itself.
    recover() {
      for (const t of db.all("SELECT t.id, t.post_id, p.body, p.shop_id, c.title, s.name shop_name, a.email, a.lang FROM targets t JOIN posts p ON p.id=t.post_id JOIN channels c ON c.id=t.channel_id JOIN shops s ON s.id=p.shop_id JOIN accounts a ON a.id=s.account_id WHERE t.status='sending'")) {
        const why = later('The app stopped while sending this. Look in your channel first. If the post is missing, press Try again.');
        db.run("UPDATE targets SET status='unsure', error=?, done_at=? WHERE id=?", why, app.now(), t.id);
        settle(t.post_id);
        tell(t, t, 'unsure', why);
      }
      // A reminder that waited for its email, when that email has long gone out or given up.
      for (const t of db.all("SELECT id, (SELECT status FROM outbox WHERE target_id=targets.id ORDER BY id DESC LIMIT 1) mail FROM targets WHERE status='mailing' AND NOT EXISTS(SELECT 1 FROM outbox WHERE target_id=targets.id AND status='waiting')")) self.reminded(t.id, t.mail !== 'failed');
    },
    settle,
  };
  return self;
}
