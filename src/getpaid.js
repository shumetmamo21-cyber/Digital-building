// How a shop is paid, and where it delivers. The app takes no money and can't look into any account, and says so everywhere.
// Plain code writes every word of it. Nothing here is a fact, so the AI never sees a payment number and can never pass one on or change one.
import { hasCard, isCard, cleanPhone } from './orders.js';
import { addFact, changeFact } from './facts.js';
import { T, withLang } from './i18n.js';
import { plainDigits } from './digits.js';
import { fill } from './order-words.js';
import { pw } from './pay-words.js';
import { randomToken } from './crypto.js';
import { currencyOf, showPrice } from './products.js';

export const MOST_BANKS = 3, MOST_AREAS = 40;
export const oneLine = (v, max) => (typeof v === 'string' ? v : '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max);
// A number of an account: digits with spaces or lines between them. Returns '' for anything else.
const accountNumber = (v) => { const s = plainDigits(oneLine(v, 40)); return /^[A-Z]{0,4}\d[\d\s-]*$/i.test(s) && s.replace(/\D/g, '').length >= 6 && s.replace(/\D/g, '').length <= 24 ? s.replace(/\s+/g, ' ') : ''; };
// Reads what the owner typed. Returns { ways, bad } with the names of the fields that are not right.
export function readWays(v, zone) {
  const bad = [], ways = { telebirr: null, banks: [], cash: !!v.cash }, raw = [v.telebirr, v.telebirrName, ...v.banks.flatMap((b) => [b.bank, b.number, b.name])];
  // A long number of an account can hold digits that would make a card by chance. So there, only the whole number counts.
  const isNumber = new Set(v.banks.map((b) => b.number)), tight = (x) => plainDigits(oneLine(x, 60)).replace(/\D/g, '');
  if (raw.some((x) => (isNumber.has(x) ? tight(x).length > 13 && isCard(tight(x)) : hasCard(String(x || ''))))) bad.push('card');
  const t = { number: oneLine(v.telebirr, 40), name: oneLine(v.telebirrName, 60) };
  if (t.number || t.name) { const n = cleanPhone(t.number, zone); if (!n) bad.push('telebirr'); if (!t.name) bad.push('telebirrName'); ways.telebirr = { number: n || t.number, name: t.name }; }
  v.banks.slice(0, MOST_BANKS).forEach((b, i) => {
    const x = { bank: oneLine(b.bank, 60), number: oneLine(b.number, 40), name: oneLine(b.name, 60) }; if (!x.bank && !x.number && !x.name) return;
    const n = accountNumber(x.number); if (!x.bank) bad.push(`bank${i}`); if (!n) bad.push(`number${i}`); if (!x.name) bad.push(`name${i}`); ways.banks.push({ ...x, number: n || x.number });
  });
  return { ways, bad };
}
export const anyWay = (w) => !!w && (!!w.telebirr || w.banks.length > 0 || w.cash);
const read = (s) => { try { const w = JSON.parse(s); return w && Array.isArray(w.banks) ? { telebirr: w.telebirr || null, banks: w.banks, cash: !!w.cash } : null; } catch { return null; } };
// The ways to pay, one line each, in the customer's language.
export const wayLines = (w, lang) => { const P = pw(lang); return [w.telebirr && `telebirr: ${w.telebirr.number} (${w.telebirr.name})`, ...w.banks.map((b) => `${b.bank}: ${P.account} ${b.number} (${b.name})`), w.cash && P.cash].filter(Boolean); };

// The number of a payment, as telebirr and the banks write it. A card, a PIN and a code that came by message are turned away.
export function readRef(v) {
  const s = plainDigits(oneLine(v, 60)), tight = s.replace(/[\s-]/g, '');
  if (hasCard(s) || /\b(?:pin|otp|cvv|cvc|password|code)\b|ፒን|የምስጢር|ኮድ|koodii|iccitii/iu.test(s) || (/^\d{3,6}$/.test(tight) && tight.length < 7)) return { error: 'secret' };
  return /^[\p{L}\d][\p{L}\d\s./_-]*$/u.test(s) && tight.length >= 6 && s.length <= 40 && /\d/.test(s) ? { ref: s } : { error: 'badRef' };
}

export function getPaid(app) {
  const { db, config } = app;
  const self = {
    ways: (shopId) => { const r = db.get('SELECT data FROM pay WHERE shop_id=?', shopId); return r ? read(r.data) : null; },
    save(shopId, ways) { if (anyWay(ways)) db.run('INSERT INTO pay(shop_id,data,changed_at) VALUES(?,?,?) ON CONFLICT(shop_id) DO UPDATE SET data=excluded.data, changed_at=excluded.changed_at', shopId, JSON.stringify(ways), app.now()); else db.run('DELETE FROM pay WHERE shop_id=?', shopId); },
    areas: (shopId) => db.all('SELECT * FROM areas WHERE shop_id=? ORDER BY place, id', shopId),
    saveAreas(shopId, list, pickup) {
      db.tx(() => {
        const old = new Set(self.areas(shopId).map((a) => a.id)), keep = new Set();
        list.forEach((a, i) => { if (a.id && old.has(a.id)) { keep.add(a.id); db.run('UPDATE areas SET name=?, fee=?, free_from=?, no=?, place=? WHERE id=?', a.name, a.fee, a.free_from, a.no ? 1 : 0, i, a.id); } else db.run('INSERT INTO areas(shop_id,name,fee,free_from,no,place) VALUES(?,?,?,?,?,?)', shopId, a.name, a.fee, a.free_from, a.no ? 1 : 0, i); });
        for (const id of old) if (!keep.has(id)) db.run('DELETE FROM areas WHERE id=?', id);
        db.run('UPDATE shops SET pickup=? WHERE id=?', pickup ? 1 : 0, shopId);
      });
    },
    // What the delivery costs for things worth this much. A fee that the shop tells later is open, like a thing without a price.
    // Returns { goes, area, fee, open } or { error }.
    delivery(shop, goes, worth) {
      const all = self.areas(shop.id); if (!all.length) return { goes: '', area: '', fee: null, open: 0 };
      if (goes === 'pickup' && shop.pickup) return { goes: 'pickup', area: '', fee: null, open: 0 };
      const a = all.find((x) => String(x.id) === String(goes ?? '')); if (!a) return { error: 'badGoes' };
      if (a.no) return { error: 'notThere' };
      return { goes: 'area', area: a.name, fee: a.fee === null ? null : a.free_from !== null && (worth || 0) >= a.free_from ? 0 : a.fee, open: a.fee === null ? 1 : 0 };
    },
    // For the chat box and for Telegram: each area with its price in words.
    choices(shop, cur, lang) {
      const P = pw(lang), money = (x) => showPrice(x, cur, lang);
      return self.areas(shop.id).map((a) => ({ id: a.id, no: !!a.no, fee: a.fee, from: a.free_from, name: a.name, shown: a.no ? fill(P.no, a.name) : `${a.name}: ${a.fee === null ? P.later : a.fee === 0 ? P.free : a.free_from !== null ? fill(P.freeFrom, money(a.fee), money(a.free_from)) : money(a.fee)}` }));
    },
    // The same places as a fact, in the shop's own language, so that the chat can answer "How much is delivery to Bole?".
    // Returns { topic, body, old } while no fact says it like this, or null. The facts are compared with each other as always.
    fact(shop) {
      const all = self.areas(shop.id), cur = currencyOf(shop); if (!all.length) return null;
      const lang = ['am', 'om'].includes(shop.language) ? shop.language : 'en', money = (x) => showPrice(x, cur, lang);
      const { topic, body } = withLang(lang, () => ({ topic: T('Delivery places and prices'), body: [...all.map((a) => (a.no ? T`We don't deliver to ${a.name}.` : a.fee === null ? T`We deliver to ${a.name}. We tell you the price of the delivery later.` : a.fee === 0 ? T`Delivery to ${a.name} is free.` : a.free_from !== null ? T`Delivery to ${a.name} costs ${money(a.fee)}. From ${money(a.free_from)} on, it is free.` : T`Delivery to ${a.name} costs ${money(a.fee)}.`)), shop.pickup && T('You can also pick it up at our shop.')].filter(Boolean).join(' ') }));
      if (body.length > 1500) return { long: true };
      const facts = db.all('SELECT * FROM facts WHERE shop_id=? AND kind_id IS NULL', shop.id); if (facts.some((f) => f.body === body)) return null;
      return { topic, body, old: facts.find((f) => f.topic === topic) || null };
    },
    tellChat(shop) { const f = self.fact(shop); if (!f || f.long) return false; if (f.old) changeFact(db, shop, f.old, f.topic, f.body, app.now()); else addFact(db, shop, f.topic, f.body, app.now()); return true; },
    // The secret link of the summary. It holds no name, phone number or address, so that it can be passed on.
    link(o) { let t = o.token; if (!t) { t = randomToken(18); db.run('UPDATE orders SET token=? WHERE id=? AND token IS NULL', t, o.id); t = db.get('SELECT token FROM orders WHERE id=?', o.id).token; } return `${config.baseUrl}/r/${t}`; },
    byToken: (t) => (/^[\w-]{20,40}$/.test(String(t)) ? db.get('SELECT * FROM orders WHERE token=?', t) : null),
    snapshot: (o) => read(o.pay || ''),
    // What the customer is told when there is something to pay.
    how(o, w, lang) { const P = pw(lang), lines = wayLines(w, lang); return `${P.toPay}: ${showPrice(o.due, o.currency, lang)}\n${fill(P.mark, o.number)}\n\n${lines.length > 1 ? P.ways : P.way}\n${lines.map((l) => `• ${l}`).join('\n')}\n\n${P.direct}`; },
  };
  return self;
}
