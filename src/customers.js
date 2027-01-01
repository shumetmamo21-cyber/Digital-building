// The customers of a shop, made from what is there anyway: requests, bookings, and the email addresses that people left in the chat. Nothing is stored
// for it but the owner's private note. Two requests belong to one customer only when the phone number is the same for certain, or the email address, and
// nothing speaks against it. A name alone joins nobody, and neither does an address that was written with two phone numbers: anybody can type the address
// of somebody else, and then one press would delete both. When the details of a request are deleted after its time, the customer goes from the list with them.
import { has, isPhone, sift, wordsOf } from './find.js';
import { plainDigits } from './digits.js';
import { currencyOf } from './products.js';
import { sha256 } from './crypto.js';

export const MOST_NOTE = 500;
// "0911 23 45 67", "+251 911 234567" and "251911234567" are one number. A number without its country is only the same as itself.
export function phoneKey(phone, zone = '') {
  const s = plainDigits(String(phone || '')).trim(), digits = s.replace(/\D/g, ''); if (digits.length < 7) return '';
  const abroad = s[0] === '+' || digits.startsWith('00'), whole = digits.replace(/^00/, ''), here = zone === 'Africa/Addis_Ababa';
  if (/^2510?[1-9]\d{8}$/.test(whole) && (abroad || here)) return `p:251${whole.slice(-9)}`;
  if (abroad) return `p:${whole}`;
  if (here && /^0?[1-9]\d{8}$/.test(digits)) return `p:251${digits.slice(-9)}`;
  return `p:here:${digits}`;
}
const mailKey = (email) => (email ? `e:${String(email).trim().toLowerCase()}` : '');

export function customers(app) {
  const { db } = app;
  const self = {
    // Everybody, the newest first.
    all(shop) {
      const rows = [
        ...db.all('SELECT * FROM orders WHERE shop_id=? AND wiped_at IS NULL ORDER BY id DESC', shop.id).map((o) => ({ ref: `r${o.id}`, at: o.created_at, name: o.name, phone: o.phone, email: o.email, chat: o.chat_id, order: o })),
        ...db.all('SELECT id, contact, last_at FROM chats WHERE shop_id=? AND is_test=0 AND contact IS NOT NULL ORDER BY id DESC', shop.id).map((c) => ({ ref: `c${c.id}`, at: c.last_at, name: '', phone: '', email: c.contact, chat: c.id, order: null })),
      ];
      // The phone numbers that were written with each address. One is a person, and two may be two people.
      const phones = new Map(), inChat = new Map(); for (const r of rows) { r.tel = phoneKey(r.phone, shop.timezone); r.mail = mailKey(r.email); if (r.tel && r.mail) phones.set(r.mail, (phones.get(r.mail) || new Set()).add(r.tel)); if (r.tel && r.chat) inChat.set(r.chat, (inChat.get(r.chat) || new Set()).add(r.tel)); }
      // An address without a number that is not certain belongs to whoever ordered in the same chat, when that is one person.
      const sure = (mail) => (phones.get(mail)?.size || 0) < 2, one = (set) => (set?.size === 1 ? [...set][0] : ''), home = (r) => r.tel || (r.mail && (one(phones.get(r.mail)) || (!sure(r.mail) && one(inChat.get(r.chat))) || r.mail)) || `o:${r.ref}`;
      const notes = new Map(db.all('SELECT who, body FROM customer_notes WHERE shop_id=?', shop.id).map((n) => [n.who, n.body])), groups = new Map(), add = (list, x) => { if (x && !list.includes(x)) list.push(x); };
      for (const r of rows) {
        const t = home(r), g = groups.get(t) || { refs: [], keys: [t], names: [], phones: [], emails: [], chats: [], orders: [], at: 0 }; groups.set(t, g);
        // A note stands under what belongs to this customer alone.
        g.refs.push(r.ref); if (r.mail && sure(r.mail)) add(g.keys, r.mail); add(g.names, r.name); add(g.emails, r.email); add(g.chats, r.chat); g.at = Math.max(g.at, r.at);
        if (r.phone && !g.phones.some((p) => phoneKey(p, shop.timezone) === r.tel)) g.phones.push(r.phone);
        if (r.order) g.orders.push(r.order);
      }
      return [...groups.values()].map((g) => self.sums(shop, { ...g, id: g.refs[0], note: [...new Set(g.keys.map((k) => notes.get(k)).filter(Boolean))].join('\n') })).sort((a, b) => b.at - a.at);
    },
    // What is still unpaid: what the shop confirmed and nobody marked as paid, each currency on its own. `open`: how many of them have no certain amount.
    sums(shop, g) {
      const owed = new Map(); let open = 0, unpaid = 0;
      for (const o of g.orders) if (['confirmed', 'done'].includes(o.status) && !o.paid_at && (o.pay || o.kind === 'order')) { unpaid++; const due = app.orders.certain(o), c = o.currency || currencyOf(shop); if (due === null) open++; else owed.set(c, (owed.get(c) || 0) + due); }
      return { ...g, requests: g.orders.filter((o) => o.kind === 'order').length, bookings: g.orders.filter((o) => o.kind !== 'order').length, unpaid, open, owed: [...owed] };
    },
    // The other customers with the same address. They may be the same person with another number, or somebody typed the wrong address.
    alike: (shop, g) => (g.emails.length ? self.all(shop).filter((x) => x.id !== g.id && x.emails.some((e) => g.emails.some((y) => mailKey(y) === mailKey(e)))) : []),
    // What the owner saw when they were asked. Something that came in after it is not deleted unseen.
    seen: (g) => sha256([...g.refs].sort().join()).slice(0, 24),
    find: (shop, ref) => (/^[rc]\d{1,15}$/.test(String(ref)) && self.all(shop).find((g) => g.refs.includes(ref))) || null,
    async look(shop, { q, only }) {
      const all = self.all(shop).filter((g) => !only || (only === 'unpaid' ? g.unpaid > 0 : only === 'note' ? !!g.note : g.orders.some((o) => ['new', 'confirmed'].includes(o.status)))); if (!q) return all;
      const words = wordsOf(q), number = /^#?\d{1,7}$/.test(q) ? Number(q.replace('#', '')) : 0;
      return sift(all, (g) => g.note.length + g.orders.length * 60, (g) => g.orders.some((o) => o.number === number) || g.phones.some((p) => isPhone(q, p)) || has(words, ...g.names, ...g.emails, g.note, ...g.orders.map((o) => o.place)), () => app.closing);
    },
    // It stands under each phone number and address of that customer, so that it stays when the oldest request goes.
    note(shop, g, body) {
      db.tx(() => {
        for (const k of g.keys) db.run('DELETE FROM customer_notes WHERE shop_id=? AND who=?', shop.id, k);
        // From before somebody else gave the same address: this note must not turn up at them.
        for (const e of g.emails) if (!g.keys.includes(mailKey(e))) db.run('DELETE FROM customer_notes WHERE shop_id=? AND who=? AND instr(?,body)>0', shop.id, mailKey(e), g.note);
        if (body) for (const k of g.keys) db.run('INSERT INTO customer_notes(shop_id,who,body,changed_at) VALUES(?,?,?,?)', shop.id, k, body, app.now());
      });
    },
    // A note whose customer is in the list no more.
    clean() {
      for (const s of db.all('SELECT * FROM shops WHERE id IN (SELECT shop_id FROM customer_notes)')) db.tx(() => {
        const there = new Set();
        for (const g of self.all(s)) { for (const k of g.keys) there.add(k); if (g.note) self.note(s, g, g.note); }
        for (const n of db.all('SELECT who FROM customer_notes WHERE shop_id=?', s.id)) if (!there.has(n.who)) db.run('DELETE FROM customer_notes WHERE shop_id=? AND who=?', s.id, n.who);
      });
    },
    // Everything about one customer goes, for good: details, chats, questions, the note, what they wait for, and messages that were still on their way.
    // What was asked for and its value stay, without a name.
    remove(shop, g) {
      const others = new Set(self.alike(shop, g).flatMap((x) => x.emails.map(mailKey))), own = (e) => !others.has(mailKey(e));
      const account = db.get('SELECT * FROM accounts WHERE id=?', shop.account_id), ids = JSON.stringify(g.orders.map((o) => o.id)), mine = JSON.stringify(g.chats);
      db.tx(() => {
        const tgs = db.all('SELECT DISTINCT tg_chat t FROM chats WHERE shop_id=? AND id IN (SELECT value FROM json_each(?)) AND tg_chat IS NOT NULL', shop.id, mine).map((c) => c.t);
        const chats = db.all('SELECT id FROM chats WHERE shop_id=? AND (id IN (SELECT value FROM json_each(?)) OR tg_chat IN (SELECT value FROM json_each(?)))', shop.id, mine, JSON.stringify(tgs)).map((c) => c.id);
        // An email to the owner that could not go out yet can speak of them.
        // Our own links in it stay whole: somebody can be called "token".
        const links = new RegExp(`(${app.config.baseUrl.replace(/[^\w]/g, '\\$&')}/\\S+)`);
        const said = [...new Set(g.orders.flatMap((o) => [o.phone, own(o.email) && o.email, o.place, o.note, o.name, o.ref]))].filter((x) => x?.length > 1).sort((a, b) => b.length - a.length);
        for (const m of db.all("SELECT id, body FROM outbox WHERE status='waiting' AND to_addr=? AND body IS NOT NULL", account.email)) {
          const body = m.body.split(links).map((part, i) => (i % 2 ? part : said.reduce((t, x) => t.replaceAll(x, '…'), part))).join('');
          if (body !== m.body) db.run('UPDATE outbox SET body=? WHERE id=?', body, m.id);
        }
        app.orders.forget('id IN (SELECT value FROM json_each(?))', ids);
        for (const id of chats) {
          db.run('DELETE FROM questions WHERE id IN (SELECT question_id FROM askers WHERE chat_id=?) AND (SELECT count(*) FROM askers WHERE question_id=questions.id)=1', id);
          db.run('DELETE FROM chats WHERE id=?', id);
        }
        for (const t of tgs) { db.run('DELETE FROM waits WHERE shop_id=? AND chat=?', shop.id, t); db.run('DELETE FROM bot_out WHERE shop_id=? AND chat=?', shop.id, t); }
        // An address that another customer gave too stays theirs, with what they wait for and the emails to them. Only what was about these requests goes.
        for (const o of g.orders) app.orders.quiet(o);
        for (const e of g.emails) if (own(e)) {
          for (const w of db.all("SELECT mark FROM waits WHERE shop_id=? AND email=? AND email!=''", shop.id, e.toLowerCase())) { db.run('DELETE FROM waits WHERE shop_id=? AND mark=?', shop.id, w.mark); app.waits.wipe(`%/wait/off?s=${shop.id}&m=${w.mark.replace(/_/g, '\\_')}&%`); }
          db.run("DELETE FROM outbox WHERE status='waiting' AND to_addr=? AND reply_to=?", e, account.email);
          db.run("UPDATE outbox SET to_addr='' WHERE to_addr=? AND status!='waiting' AND to_addr NOT IN (SELECT email FROM accounts)", e);
        }
        self.note(shop, g, '');
      });
      app.undo.drop(shop.id);
    },
    data: (shopId) => { const shop = db.get('SELECT * FROM shops WHERE id=?', shopId); return self.all(shop).filter((g) => g.note).map((g) => ({ name: g.names[0] || '', phones: g.phones, emails: g.emails, note: g.note })); },
  };
  return self;
}
