// How a shop is paid, and where it delivers. The app takes no money and can't look into any account, and says so everywhere.
// Plain code writes every word of it. Nothing here is a fact, so the AI never sees a payment number and can never pass one on or change one.
import { hasCard, isCard, cleanPhone } from './orders.js';
import { addFact, changeFact } from './facts.js';
import { T, withLang } from './i18n.js';
import { keepNumbers } from './bidi.js';
import { plainDigits } from './digits.js';
import { fill } from './order-words.js';
import { pw } from './pay-words.js';
import { randomToken } from './crypto.js';
import { currencyOf, showPrice } from './products.js';

const DELIVERY = /(?<!\p{L})(?:deliver|shipping|geess|geejjib)|ማድረስ|ማድረሻ|እናደርስ|እናደርሳ/iu;
export const MOST_BANKS = 3, MOST_AREAS = 40;
export const oneLine = (v, max) => (typeof v === 'string' ? v : '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max);
// A number of an account: digits with spaces or lines between them. Returns '' for anything else.
const accountNumber = (v) => { const s = plainDigits(oneLine(v, 40)); return /^[A-Z]{0,4}\d[\d\s-]*$/i.test(s) && s.replace(/\D/g, '').length >= 6 && s.replace(/\D/g, '').length <= 24 ? s.replace(/\s+/g, ' ') : ''; };
// Reads what the owner typed. Returns { ways, bad } with the names of the fields that are not right.
export function readWays(v, zone) {
  const bad = [], ways = { telebirr: null, banks: [], cash: !!v.cash }, raw = [v.telebirr, v.telebirrName, ...v.banks.flatMap((b) => [b.bank, b.number, b.name])];
  // A long number of an account can hold digits that would make a card by chance. So there, only the whole number counts.
  const isNumber = new Set(v.banks.map((b) => b.number)), tight = (x) => plainDigits(oneLine(x, 60)).replace(/\D/g, '');
  if (raw.some((x) => (isNumber.has(x) ? (tight(x).length > 13 && isCard(tight(x))) || (/^\s*\d{4}(?:[ -]\d{4}){3}/.test(plainDigits(oneLine(x, 60))) && isCard(tight(x).slice(0, 16))) : hasCard(String(x || ''))))) bad.push('card');
  const t = { number: oneLine(v.telebirr, 40), name: oneLine(v.telebirrName, 60) };
  if (t.number || t.name) { const n = cleanPhone(t.number, zone); if (!n) bad.push('telebirr'); if (!t.name) bad.push('telebirrName'); ways.telebirr = { number: n || t.number, name: t.name }; }
  v.banks.slice(0, MOST_BANKS).forEach((b, i) => {
    const x = { bank: oneLine(b.bank, 60), number: oneLine(b.number, 40), name: oneLine(b.name, 60) }; if (!x.bank && !x.number && !x.name) return;
    const n = accountNumber(x.number); if (!x.bank) bad.push(`bank${i}`); if (!n) bad.push(`number${i}`); if (!x.name) bad.push(`name${i}`); ways.banks.push({ ...x, number: n || x.number });
  });
  return { ways, bad };
}
export const anyWay = (w) => !!w && (!!w.telebirr || w.banks.length > 0 || w.cash);
// Cash is paid by hand, so it has no number.
export const onAccount = (w) => !!w && (!!w.telebirr || w.banks.length > 0);
const read = (s) => { try { const w = JSON.parse(s); return w && Array.isArray(w.banks) ? { telebirr: w.telebirr || null, banks: w.banks, cash: !!w.cash } : null; } catch { return null; } };
// The ways to pay, one line each, in the customer's language.
export const wayLines = (w, lang) => { const P = pw(lang); return [w.telebirr && `telebirr: ${w.telebirr.number} (${w.telebirr.name})`, ...w.banks.map((b) => `${b.bank}: ${P.account} ${b.number} (${b.name})`), w.cash && P.cash].filter(Boolean).map(keepNumbers); };
// The numbers that belong to those lines, for a button that copies one.
export const wayNumbers = (w) => [w.telebirr?.number, ...w.banks.map((b) => b.number)].filter(Boolean);

// The number of a payment, as telebirr and the banks write it. A card, a PIN and a code that came by message are turned away.
// phones: the numbers that stand on the same page, which are easily taken for the number of the payment.
export function readRef(v, phones = []) {
  const s = plainDigits(oneLine(v, 60)), tight = s.replace(/[^\p{L}\d]/gu, ''), digits = s.replace(/\D/g, '');
  const run = /^\d{14,18}$/.test(s);
  // The numbers of some banks hold nothing but digits. Then only the whole number can be a card, and not a part of it.
  if ((run ? isCard(digits) : hasCard(s) || (digits.length > 13 && isCard(digits))) || /(?:^|[^a-z])(?:pin|otp|cvv|cvc|password|passcode|code)(?![a-z])|ፒን|ሚስ[ጢጥ]ር|ምስ[ጢጥ]ር|ኮድ|(?<!\p{L})koodii|iccii?tii/iu.test(s) || /^\d{1,6}$/.test(tight)) return { error: 'secret' };
  if (digits.length >= 9 && digits.length <= 14 && !/\p{L}\d|\d\p{L}/u.test(s) && phones.some((p) => String(p || '').replace(/\D/g, '').slice(-9) === digits.slice(-9))) return { error: 'phoneRef' };
  return /^[\p{L}\d][\p{L}\d\s/_-]*$/u.test(s) && tight.length >= 6 && s.length <= 40 && /\d/.test(s) ? { ref: s } : { error: 'badRef' };
}

// Whether a message in a chat is nothing but such a number: one word of letters and digits as telebirr writes it, or a long number that is no phone number.
// `known` is what the shop sells and says, so that the name of a phone is not taken for one.
export function likeRef(text, known = '') {
  const s = plainDigits(String(text || '').trim()), digits = s.replace(/\D/g, '').length, word = /^[a-z]{4,}/i.exec(s)?.[0];
  if (!/^[a-z\d]{8,30}$/i.test(s) || !digits) return '';
  if (digits === s.length) return s.length > 8 && s.length < 21 && !/^(?:0|(?:00)?2510?)?[79]\d{8}$/.test(s) ? s : '';
  // "REDMI13PRO" and "A55256GB" are things somebody asks about, and not numbers.
  if ((/^[a-z]{4,}\d{1,4}[a-z]{0,5}$/i.test(s) && /[aeiou]/i.test(word)) || /(?:gb|tb|mah|pro|max|plus|ultra|mini|lite)$/i.test(s)) return '';
  return (s === s.toUpperCase() || digits > 2) && !known.toLowerCase().includes((word || s).toLowerCase()) ? s : '';
}

export function getPaid(app) {
  const { db, config } = app;
  // An older version of the app deletes what a customer left, and does not know of these three.
  db.run("UPDATE orders SET ref='', email='', said='' WHERE wiped_at IS NOT NULL AND (ref!='' OR email!='' OR said!='')");
  const self = {
    ways: (shopId) => { const r = db.get('SELECT data FROM pay WHERE shop_id=?', shopId); return r ? read(r.data) : null; },
    save(shopId, ways) { if (anyWay(ways)) db.run('INSERT INTO pay(shop_id,data,changed_at) VALUES(?,?,?) ON CONFLICT(shop_id) DO UPDATE SET data=excluded.data, changed_at=excluded.changed_at', shopId, JSON.stringify(ways), app.now()); else db.run('DELETE FROM pay WHERE shop_id=?', shopId); },
    areas: (shopId) => db.all('SELECT * FROM areas WHERE shop_id=? ORDER BY place, id', shopId),
    saveAreas(shopId, list, pickup) {
      self.along(shopId, () => db.tx(() => {
        const old = new Set(self.areas(shopId).map((a) => a.id)), keep = new Set();
        list.forEach((a, i) => { if (a.id && old.has(a.id)) { keep.add(a.id); db.run('UPDATE areas SET name=?, fee=?, free_from=?, no=?, place=? WHERE id=?', a.name, a.fee, a.free_from, a.no ? 1 : 0, i, a.id); } else db.run('INSERT INTO areas(shop_id,name,fee,free_from,no,place) VALUES(?,?,?,?,?,?)', shopId, a.name, a.fee, a.free_from, a.no ? 1 : 0, i); });
        for (const id of old) if (!keep.has(id)) db.run('DELETE FROM areas WHERE id=?', id);
        db.run('UPDATE shops SET pickup=? WHERE id=?', pickup ? 1 : 0, shopId);
      }));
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
    asFact(shop) {
      const all = self.areas(shop.id), cur = currencyOf(shop); if (!all.length) return null;
      const lang = ['am', 'om'].includes(shop.language) ? shop.language : 'en', money = (x) => showPrice(x, cur, lang);
      return withLang(lang, () => ({ topic: T('Delivery places and prices'), body: [...all.map((a) => (a.no ? T`We don't deliver to ${a.name}.` : a.fee === null ? T`We deliver to ${a.name}. We tell you the price of the delivery later.` : a.fee === 0 ? T`Delivery to ${a.name} is free.` : a.free_from !== null ? T`Delivery to ${a.name} costs ${money(a.fee)}. From ${money(a.free_from)} on, it is free.` : T`Delivery to ${a.name} costs ${money(a.fee)}.`)), shop.pickup && T('You can also pick it up at our shop.')].filter(Boolean).join(' ') }));
    },
    // How that fact stands: { now, fact, same, long, others }. `others` are the facts that the owner wrote about delivery on their own.
    facts(shop) {
      const now = self.asFact(shop), all = db.all('SELECT * FROM facts WHERE shop_id=? AND kind_id IS NULL ORDER BY id', shop.id), fact = all.find((f) => f.id === shop.area_fact) || (now && all.find((f) => f.body === now.body)) || null;
      return { now, fact, same: !!now && fact?.body === now.body, long: !!now && now.body.length > 1500, others: now ? all.filter((f) => f !== fact && DELIVERY.test(`${f.topic} ${f.body}`)) : [] };
    },
    // Adds the fact, or brings it up to date.
    tellChat(shop) {
      const { now, fact, same, long } = self.facts(shop); if (!now || same || long) return false;
      const id = fact ? (changeFact(db, shop, fact, now.topic, now.body, app.now()), fact.id) : addFact(db, shop, now.topic, now.body, app.now());
      db.run('UPDATE shops SET area_fact=? WHERE id=?', id, shop.id); return true;
    },
    // Does something that changes these places or how their prices are written. The fact goes along, unless the owner changed it by hand.
    along(shopId, change) {
      const get = () => db.get('SELECT * FROM shops WHERE id=?', shopId), was = self.facts(get()); change();
      if (!was.same || !was.fact) return; const shop = get(), now = self.asFact(shop); db.run('UPDATE shops SET area_fact=? WHERE id=?', now ? was.fact.id : null, shopId);
      if (!now) db.run('DELETE FROM facts WHERE id=?', was.fact.id); else if (now.body.length <= 1500 && now.body !== was.fact.body) changeFact(db, shop, was.fact, now.topic, now.body, app.now());
    },
    // The secret link of the summary. It holds no name, phone number or address, so that it can be passed on.
    link(o) { let t = o.token; if (!t) { t = randomToken(18); db.run('UPDATE orders SET token=? WHERE id=? AND token IS NULL', t, o.id); t = db.get('SELECT token FROM orders WHERE id=?', o.id).token; } return `${config.baseUrl}/r/${t}`; },
    byToken: (t) => (/^[\w-]{20,40}$/.test(String(t)) ? db.get('SELECT * FROM orders WHERE token=?', t) : null),
    snapshot: (o) => read(o.pay || ''),
    // Confirmed requests without their money that still show details from before the last change.
    // Whoever sent a number of a payment already is left alone, or they would pay a second time.
    older(shop) { const now = self.ways(shop.id); return now ? db.all("SELECT * FROM orders WHERE shop_id=? AND status='confirmed' AND paid_at IS NULL AND wiped_at IS NULL AND ref='' AND pay NOT IN ('',?) AND due>0 ORDER BY id DESC", shop.id, JSON.stringify(now)).filter((o) => JSON.stringify(self.snapshot(o)) !== JSON.stringify(now)) : []; },
    // What the customer is told when there is something to pay.
    how(o, w, lang) { const P = pw(lang), lines = wayLines(w, lang); return `${P.toPay}: ${showPrice(o.due, o.currency, lang)}\n${onAccount(w) ? `${fill(P.mark, o.number)}\n` : ''}\n${lines.length > 1 ? P.ways : P.way}\n${lines.map((l) => `• ${l}`).join('\n')}\n\n${P.direct}`; },
  };
  return self;
}
