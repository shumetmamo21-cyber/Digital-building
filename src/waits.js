// "Tell me when it is back": for something that is sold out, a customer gets one message when it is there again, and nothing else.
// In Telegram they ask for it in their own chat. An email address has to be confirmed with a link first, so that nobody can put somebody else on the
// list. The address goes with the message, or after 90 days. The shop sees only how many wait.
import { hmac, safeEqual } from './crypto.js';
import { isDemo, isPaused } from './answer.js';
import { validEmail } from './auth.js';
import { withoutLinks } from './guard.js';
import { LANGS } from './lang.js';
import { fill, ow } from './order-words.js';
import { entitlement } from './plans.js';
import { currencyOf, nameOf, showPrice, withUnit } from './products.js';
import { UNDO_MS } from './undo.js';

const HOUR = 3600000, DAY = 24 * HOUR;
// How long an address waits, how long the link in the email works, and how long something has to be back before anybody hears of it: the owner may have
// pressed the wrong button.
export const KEEP_WAIT = 90 * DAY, LINK_MS = 2 * DAY, SETTLE = 2 * 60000;
// How many things one person waits for in one shop, and how many emails go out for the link: for one mailbox, and for one account in a day.
const MOST_MINE = 10, MOST_OPEN = 3, MOST_MAILS = 3, FROM = { trial: 10, paid: 100 };
const OURS = /\/wait\/off\?/;
export const isWaitMail = (m) => OURS.test(m.off_url || '');

export function waits(app) {
  const { db, config } = app;
  const key = (use, text) => hmac(config.secret, `wait-${use}`, String(text)), wordsOf = (lang) => ow(LANGS.includes(lang) ? lang : 'en');
  // What a trial sends to strangers holds no links of the shop's own.
  const safeFor = (shop) => (entitlement(db.get('SELECT * FROM accounts WHERE id=?', shop.account_id), app.now()).key === 'trial' ? (x) => withoutLinks(x, '…') : (x) => x);
  // `c` vouches for the shop in the link, so that nobody reads the names of other shops with a link of their own.
  const offLink = (shopId, mark, lang) => `${config.baseUrl}/wait/off?s=${shopId}&m=${mark}&k=${key('off', mark)}&lang=${lang}&c=${key('off-here', `${shopId}:${mark}`)}`;
  // Who stopped the emails of one shop only stands in the same list, with the number of that shop behind the mark.
  const hereOf = (mark, shopId) => `${mark}@${Number(shopId)}`;
  // Who pressed "stop" in Telegram in the last minutes. A product that was deleted a moment before can come back with everybody who waited for it.
  const stopped = new Map();
  // "me+2@gmail.com" and "m.e@gmail.com" are one mailbox, so they are one person here: a limit or a "never again" holds for all of them.
  const markOf = (email) => key('mail', app.auth.mailbox(email));
  const isYes = (id, k) => !!k && safeEqual(String(k), key('yes', id));
  const self = {
    // Whether customers of this shop can ask for it at all.
    open(shop) { if (!shop?.chat_on || isDemo(db, shop) || isPaused(db, shop)) return false; const a = db.get('SELECT * FROM accounts WHERE id=?', shop.account_id); return !!a?.verified_at && entitlement(a, app.now()).active; },
    // How the message can reach them: the link into the shop's bot without the number of the thing, and whether email works here.
    ways(shop) { const b = app.bots.get(shop.id); return { tg: b && !b.problem ? `https://t.me/${b.username}?start=back_` : '', mail: config.email.provider !== 'none' }; },
    can: (shop) => { if (!self.open(shop)) return false; const w = self.ways(shop); return !!(w.tg || w.mail); },
    kind(shop, id) { const k = db.get('SELECT k.*, p.name product, p.unit FROM kinds k JOIN products p ON p.id=k.product_id WHERE k.id=? AND p.shop_id=?', Number(id) || 0, shop.id); return k ? { ...k, full: nameOf({ name: k.product }, k) } : null; },
    // Everything that is sold out now, in the order of the shop's list.
    soldOut: (shop) => db.all('SELECT k.id, k.name, p.name product FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? AND k.stock=0 ORDER BY p.name COLLATE NOCASE, k.place, k.id', shop.id).map((k) => ({ id: k.id, name: nameOf({ name: k.product }, k) })),
    // What an answer of the chat called sold out.
    inAnswer(shop, r) {
      // The question went to the shop, and the customer heard that much: this is sold out. The answer has its name alone.
      if (r.status === 'passed' && r.sold) { const l = r.danger || !self.can(shop) ? [] : self.soldOut(shop).filter((k) => k.name.toLowerCase() === String(r.sold).toLowerCase()); return l.length === 1 ? l : []; }
      if (!['answered', 'partial'].includes(r.status) || !r.factIds?.length || !self.can(shop)) return [];
      return db.all('SELECT k.id, k.name, p.name product FROM facts f JOIN kinds k ON k.id=f.kind_id JOIN products p ON p.id=k.product_id WHERE f.shop_id=? AND k.stock=0 AND f.id IN (SELECT value FROM json_each(?)) ORDER BY k.id LIMIT 3', shop.id, JSON.stringify(r.factIds)).map((k) => ({ id: k.id, name: nameOf({ name: k.product }, k) }));
    },
    // How many wait for each thing. Only those who said yes count.
    counts: (shopId) => new Map(db.all('SELECT kind_id, count(*) n FROM waits WHERE shop_id=? AND yes_at IS NOT NULL GROUP BY kind_id', shopId).map((x) => [x.kind_id, x.n])),
    count: (shopId, kindId) => db.get('SELECT count(*) n FROM waits WHERE shop_id=? AND kind_id=? AND yes_at IS NOT NULL', shopId, kindId).n,

    // One computer can't fill a list, here and in all shops together. Many phones of one company share an address, so there is some room.
    mayAsk: (shop, ip) => app.limiter.ok(`wait:${shop.id}:${ip}`, 12, HOUR) && app.limiter.ok(`wait-ip:${ip}`, 40, DAY),
    // Both give { say } or { error }: the name of the words for the customer.
    byChat(shop, chat, id, lang) {
      const k = self.kind(shop, id);
      if (!self.open(shop)) return { error: 'shut' }; if (!k) return { error: 'tellGone' }; if (k.stock) return { error: 'tellThere' };
      const old = db.get('SELECT id FROM waits WHERE kind_id=? AND chat=? AND email=\'\'', k.id, chat);
      if (!old && db.get('SELECT count(*) n FROM waits WHERE shop_id=? AND chat=?', shop.id, chat).n >= MOST_MINE) return { error: 'tellMany' };
      const now = app.now(), wait = old?.id || Number(db.run("INSERT INTO waits(shop_id,kind_id,chat,email,lang,made_at,yes_at) VALUES(?,?,?,'',?,?,?)", shop.id, k.id, chat, lang, now, now).lastInsertRowid);
      return { say: 'tellOn', wait, name: k.full };
    },
    // Somebody types an address. It may not be theirs, so what they read is the same whatever became of it: whether this address waits already, never
    // wants such emails, or got enough of them today is nobody else's business.
    byMail(shop, typed, id, lang) {
      const email = String(typed || '').trim().toLowerCase(), k = self.kind(shop, id), l = LANGS.includes(lang) ? lang : 'en';
      if (!self.open(shop) || !self.ways(shop).mail) return { error: 'shut' }; if (!k) return { error: 'tellGone' }; if (k.stock) return { error: 'tellThere' }; if (!validEmail(email)) return { error: 'tellBad' };
      const safe = safeFor(shop), trial = safe('a.example') !== 'a.example';
      // Each ask counts for the shop, also one that sends nothing. Otherwise what is left of this number tells whether somebody waits already.
      if (!app.limiter.ok(`wait-from:${shop.account_id}`, trial ? FROM.trial : FROM.paid, DAY)) return { error: 'slow' };
      const mark = markOf(email), old = db.get("SELECT * FROM waits WHERE kind_id=? AND email=? AND chat=''", k.id, email), now = app.now(), said = { say: 'tellCheck', name: k.full };
      if (old?.yes_at || self.never(mark) || self.never(mark, shop.id)) return said;
      if (!old && (db.get('SELECT count(*) n FROM waits WHERE mark=? AND yes_at IS NULL', mark).n >= MOST_OPEN || db.get('SELECT count(*) n FROM waits WHERE mark=? AND shop_id=?', mark, shop.id).n >= MOST_MINE)) return said;
      // A finger that presses twice gets one email.
      if (old && Math.abs(now - old.made_at) < 30000) return said;
      if (!app.limiter.ok(`wait-mail:${mark}`, MOST_MAILS, DAY)) return said;
      db.tx(() => {
        // Asked once more: the same link, for two days from now.
        const wait = old?.id || Number(db.run("INSERT INTO waits(shop_id,kind_id,chat,email,mark,lang,made_at) VALUES(?,?,'',?,?,?,?)", shop.id, k.id, email, mark, l, now).lastInsertRowid), W = wordsOf(l), off = offLink(shop.id, mark, l);
        if (old) db.run('UPDATE waits SET made_at=?, lang=? WHERE id=?', now, l, old.id);
        app.mail({ shopId: shop.id, to: email, replyTo: null, subject: fill(W.tellAsk, safe(k.full)), offUrl: off, until: now + LINK_MS, body: [fill(W.tellWrote, safe(k.full), safe(shop.name)), `${W.tellPress}\n${config.baseUrl}/wait/yes?id=${wait}&k=${key('yes', wait)}&lang=${l}`, W.tellHow, `${W.tellNotYou} ${off}`].join('\n\n') });
      });
      return said;
    },
    // The wait behind a link from an email, as long as the link works.
    asked(id, k) { const w = /^\d{1,15}$/.test(String(id)) && isYes(id, k) ? db.get('SELECT * FROM waits WHERE id=?', Number(id)) : null; return w && (w.yes_at || w.made_at > app.now() - LINK_MS) ? w : null; },
    yes: (w) => db.run('UPDATE waits SET yes_at=? WHERE id=? AND yes_at IS NULL', app.now(), w.id),
    // Somebody in Telegram changed their mind.
    stop(shopId, chat, id) { const now = app.now(); for (const [k, at] of stopped) if (now - at > 2 * UNDO_MS) stopped.delete(k); stopped.set(`${shopId}:${chat}:${id}`, now); return db.run('DELETE FROM waits WHERE id=? AND shop_id=? AND chat=? AND chat!=\'\'', id, shopId, chat).changes > 0; },
    // Of those who come back with "Undo": whoever still wants to hear of it, and can.
    still: (w) => (w.chat ? !stopped.has(`${w.shop_id}:${w.chat}:${w.id}`) && !!app.bots.get(w.shop_id) : !self.never(w.mark) && !self.never(w.mark, w.shop_id)),
    offLink,
    isOff: (mark, k) => /^[\w-]{20,60}$/.test(String(mark)) && !!k && safeEqual(String(k), key('off', mark)),
    isHere: (mark, shopId, c) => /^\d{1,15}$/.test(String(shopId)) && !!c && safeEqual(String(c), key('off-here', `${shopId}:${mark}`)),
    never: (mark, shopId = 0) => !!db.get('SELECT 1 FROM waits_off WHERE mark=?', shopId ? hereOf(mark, shopId) : mark),
    // One press in any of these emails: the address goes from every list, and nobody can put it on one again.
    off(mark) { db.tx(() => { db.run('INSERT OR IGNORE INTO waits_off(mark,at) VALUES(?,?)', mark, app.now()); db.run('DELETE FROM waits WHERE mark=?', mark); self.wipe(`%/wait/off?%&m=${mark.replace(/_/g, '\\_')}&%`); }); },
    // The same for the emails of one shop.
    offHere(mark, shopId) { db.tx(() => { db.run('INSERT OR IGNORE INTO waits_off(mark,at) VALUES(?,?)', hereOf(mark, shopId), app.now()); db.run('DELETE FROM waits WHERE mark=? AND shop_id=?', mark, shopId); self.wipe(`%/wait/off?s=${Number(shopId)}&m=${mark.replace(/_/g, '\\_')}&%`); }); },
    // Allowed again counts for every shop, also for those that were stopped one by one.
    allow: (mark) => db.run('DELETE FROM waits_off WHERE mark=? OR substr(mark,1,?)=?', mark, mark.length + 1, `${mark}@`),
    // The list of sent emails holds addresses too. What was not sent yet goes, and the others lose the address.
    wipe(like) { db.run("DELETE FROM outbox WHERE status='waiting' AND off_url LIKE ? ESCAPE '\\'", like); db.run("UPDATE outbox SET to_addr='', off_url=NULL WHERE off_url LIKE ? ESCAPE '\\'", like); },
    forget(shopId) { db.run('DELETE FROM waits WHERE shop_id=?', shopId); self.wipe(`%/wait/off?s=${Number(shopId)}&%`); },
    // A bot that was taken away can't write to anybody any more.
    noBot: (shopId) => db.run("DELETE FROM waits WHERE shop_id=? AND chat!=''", shopId),
    // For the owner's own data. The addresses are not in it: they were given for one message, and the shop never sees them.
    data: (shopId) => db.all("SELECT k.name kind, p.name product, CASE WHEN w.chat!='' THEN 'telegram' ELSE 'email' END way, w.yes_at since FROM waits w JOIN kinds k ON k.id=w.kind_id JOIN products p ON p.id=k.product_id WHERE w.shop_id=? AND w.yes_at IS NOT NULL ORDER BY w.id", shopId).map((w) => ({ product: nameOf({ name: w.product }, { name: w.kind }), way: w.way, since: w.since })),

    // Once a minute: who can be told now? Nobody is told of something that was back for a moment only.
    work() {
      const now = app.now(); if (app.held()) return;
      // After the clock of the server jumped, nothing that only looks old is deleted.
      if (!app.jobs.unsure()) db.run('DELETE FROM waits WHERE (yes_at IS NULL AND made_at<?) OR made_at<?', now - LINK_MS, now - KEEP_WAIT);
      // "Undo" can bring back a product with everybody who waited for it, also somebody who said "never again" in between.
      db.run("DELETE FROM waits WHERE mark!='' AND (mark IN (SELECT mark FROM waits_off) OR mark||'@'||shop_id IN (SELECT mark FROM waits_off))");
      db.run("UPDATE outbox SET to_addr='', off_url=NULL WHERE status!='waiting' AND off_url LIKE '%/wait/off?%'");
      db.run('UPDATE waits SET back_at=NULL WHERE back_at IS NOT NULL AND (back_at>? OR kind_id IN (SELECT id FROM kinds WHERE stock=0))', now);
      db.run('UPDATE waits SET back_at=? WHERE back_at IS NULL AND yes_at IS NOT NULL AND kind_id IN (SELECT id FROM kinds WHERE stock=1)', now);
      for (const w of db.all('SELECT w.* FROM waits w JOIN shops s ON s.id=w.shop_id JOIN accounts a ON a.id=s.account_id WHERE w.back_at<=? AND w.yes_at IS NOT NULL AND s.chat_on=1 AND a.paused_at IS NULL ORDER BY w.id LIMIT 100', now - SETTLE)) db.tx(() => {
        // The address goes in the same moment in which the message is on its way, so nobody gets it twice.
        if (!db.run('DELETE FROM waits WHERE id=?', w.id).changes) return;
        const shop = db.get('SELECT * FROM shops WHERE id=?', w.shop_id), k = self.kind(shop, w.kind_id), W = wordsOf(w.lang), safe = w.email ? safeFor(shop) : (x) => x, price = k.price === null ? '' : fill(W.tellNow, withUnit(showPrice(k.price, currencyOf(shop), w.lang), k.unit)), text = [fill(W.tellBack, safe(k.full), safe(shop.name)), price && safe(price)].filter(Boolean).join('\n');
        if (w.chat) { if (app.bots.get(shop.id)) app.bots.queue(shop.id, w.chat, text, 'back', w.lang); return; }
        const off = offLink(shop.id, w.mark, w.lang);
        // After a day without an email service, it may be sold out again.
        app.mail({ shopId: shop.id, to: w.email, replyTo: null, subject: fill(W.tellBack.split(/[.።] /)[0], safe(k.full), safe(shop.name)), offUrl: off, until: now + DAY, body: `${text}\n\n${config.baseUrl}/c/${shop.key}\n\n${W.tellLast} ${off}` });
      });
    },
  };
  return self;
}
