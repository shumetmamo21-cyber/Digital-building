// What the app brought a shop, in its own real numbers: requests and what they are worth, what was paid, what was answered while the shop was
// closed, and what customers wanted and did not get. Plain counting, nothing guessed: a number that can't be known is left out.
import { readyFor } from './ready.js';
import { clearFact } from './clear.js';
import { hasHours, openNow } from './shop-page.js';
import { sentences, weekIn } from './hours.js';
import { soldOut } from './sold.js';
import { nameOf } from './products.js';
import { PAID, PLANS } from './plans.js';
import { localParts } from './time.js';

const DAY = 86400000, NOT_THE_SHOP = /deliver|kitchen|breakfast|lunch|dinner|holiday|feast|branch|online|call|phone|ማድረስ|ምሳ|ቁርስ|በዓል|ስልክ|ayyaan|bilbil|geess/iu;
// "Do you have …?", "Is there …?", "… አለ?", "… qabduu?": somebody looks for a thing. Only used to sort the owner's list.
const WANTS = /\b(?:do you (?:have|sell|do|make|offer|stock|carry)|have you got|any .+ (?:left|available)|is there|are there|available|looking for|i (?:want|need) (?:to buy )?an?)\b|(?:አለ|አላችሁ|አለዎት|አለህ|አለሽ|አሉ|ትሸጣላችሁ|ይሸጣሉ|ይገኛል)(?=[\s?፧።!]|$)|\b(?:qabdu{1,2}|qabdanii|gurgurtu{1,2}|gurgurtanii|jiraa|argamaa)\b/iu;
const add = (list, currency, n) => { const x = list.find((s) => s.currency === currency); if (x) x.total += n; else list.push({ currency, total: n }); };

export function worth(app) {
  const { db } = app;
  const self = {
    // When the shop is open, as far as the owner has said it clearly: on the page, for bookings, or in the facts. `unknown` holds the days that nobody spoke of.
    hours(shop) {
      const p = app.pages.get(shop.id); if (p && hasHours(p)) return { ...p, unknown: new Set() };
      const b = app.bookings.get(shop.id); if (b && b.hours.some(Boolean)) return { hours: b.hours, break_from: b.break?.[0] || '', break_to: b.break?.[1] || '', closed_from: '', closed_to: '', unknown: new Set() };
      const re = readyFor(shop).find((q) => q.key === 'q0')?.re, facts = re ? db.all('SELECT * FROM facts WHERE shop_id=? AND kind_id IS NULL ORDER BY id', shop.id).filter((f) => re.test(f.topic) && !NOT_THE_SHOP.test(f.topic)).map((f) => clearFact(f, shop)) : [];
      if (!facts.length || facts.some((c) => c.open)) return null;
      const w = weekIn(facts.flatMap((c) => sentences(c.body)).filter((s) => !NOT_THE_SHOP.test(s)).join('. ')); if (w.odd || w.lone) return null;
      const said = w.days.some((d) => d !== undefined), days = w.days.map((d) => (d === undefined ? (!said && w.rest ? w.rest : undefined) : d)); if (!days.some(Boolean)) return null;
      const clock = (m) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      return { hours: days.map((d) => (d ? d.map(clock) : null)), break_from: w.pause ? clock(w.pause[0]) : '', break_to: w.pause ? clock(w.pause[1]) : '', closed_from: '', closed_to: '', unknown: new Set(days.map((d, i) => (d === undefined ? i : -1)).filter((i) => i >= 0)) };
    },
    // How many questions the chat answered while the shop was closed. Null when the hours are not known.
    whileClosed(shop, from, until) {
      const p = self.hours(shop); if (!p) return null;
      let n = 0;
      for (const m of db.all("SELECT m.created_at/900000*900000 at, count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial') AND m.created_at>=? AND m.created_at<=? GROUP BY 1", shop.id, from, until)) {
        const day = new Date(`${localParts(m.at, shop.timezone).date}T00:00:00Z`).getUTCDay(); if (p.unknown.has(day)) continue;
        if (openNow(p, m.at, shop.timezone)?.open === false) n += m.n;
      }
      return n;
    },
    // Requests of these days and what those with a price are worth, without the cancelled ones. Paid counts only what the owner marked as paid in these days.
    money(shopId, from, until) {
      const asked = [], paid = [], all = db.all('SELECT status, total, currency FROM orders WHERE shop_id=? AND created_at>=? AND created_at<=? ORDER BY id', shopId, from, until), live = all.filter((o) => o.status !== 'cancelled');
      for (const o of live) if (o.total > 0) add(asked, o.currency, o.total);
      const done = db.all("SELECT * FROM orders WHERE shop_id=? AND paid_at>=? AND paid_at<=? AND status!='cancelled' ORDER BY id", shopId, from, until);
      let bare = 0; for (const o of done) { const sum = app.orders.certain(o); if (sum > 0) add(paid, o.currency, sum); else bare++; }
      return { requests: live.length, all: all.length, asked, priced: live.filter((o) => o.total > 0).length, paidCount: done.length, paid, paidOpen: bare };
    },
    // What customers wanted and did not get. Each has one press that puts it right.
    missed(shop, from, until) {
      const now = app.now(), out = new Map(db.all('SELECT f.id fact, f.topic, k.id kind, k.name kname, p.id product, p.name FROM kinds k JOIN products p ON p.id=k.product_id JOIN facts f ON f.kind_id=k.id WHERE p.shop_id=? AND k.stock=0', shop.id).map((r) => [r.fact, { kind: r.kind, product: r.product, name: nameOf({ name: r.name }, { name: r.kname }), times: 0 }]));
      const open = db.all("SELECT * FROM questions WHERE shop_id=? AND status='open' ORDER BY times DESC, id DESC LIMIT 200", shop.id), rest = [];
      if (out.size) for (const m of db.all("SELECT m.fact_ids FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial') AND m.created_at>=? AND m.created_at<=? AND m.fact_ids!='[]'", shop.id, from, until)) {
        const ids = JSON.parse(m.fact_ids || '[]'); // An answer that lists everything the shop has is not a question about one thing.
        if (ids.length <= 3) for (const id of ids) if (out.has(id)) out.get(id).times++;
      }
      const facts = out.size ? db.all('SELECT * FROM facts WHERE id IN (SELECT f.id FROM facts f JOIN kinds k ON k.id=f.kind_id JOIN products p ON p.id=k.product_id WHERE p.shop_id=?)', shop.id).map((f) => clearFact(f, shop)) : [], byTopic = new Map([...out].map(([id, x]) => [facts.find((f) => f.id === id)?.topic, x]));
      for (const q of open) { const hit = facts.length && q.reason !== 'wrong' && q.reason !== 'danger' ? byTopic.get(soldOut(q.body, facts, now)) : null; if (hit) hit.times += q.times; else rest.push(q); }
      // Somebody in danger, and an answer that was marked as wrong, are no wishes. They stand under the other questions.
      const wish = (q) => !['wrong', 'danger'].includes(q.reason) && WANTS.test(q.body);
      return { sold: [...out.values()].filter((x) => x.times > 0).sort((a, b) => b.times - a.times).slice(0, 5), wanted: rest.filter(wish).slice(0, 5), open: rest.filter((q) => !wish(q)).slice(0, 5), count: open.length };
    },
    // The real numbers of a whole account since it began, for the end of its free trial.
    trial(a) {
      const now = app.now(), shops = db.all('SELECT * FROM shops WHERE account_id=? ORDER BY id', a.id), from = a.created_at, o = { answered: 0, passed: 0, closed: 0, requests: 0, asked: [], paid: [], days: 0 };
      for (const s of shops) {
        for (const m of db.all("SELECT m.status, count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial','passed') GROUP BY 1", s.id)) o[m.status === 'passed' ? 'passed' : 'answered'] += m.n;
        o.closed += self.whileClosed(s, from, now) || 0; const w = self.money(s.id, from, now); o.requests += w.requests; for (const x of w.asked) add(o.asked, x.currency, x.total); for (const x of w.paid) add(o.paid, x.currency, x.total);
      }
      const began = Math.min(...shops.map((s) => s.created_at), now); o.days = Math.max(1, Math.ceil((now - began) / DAY)); o.shops = shops.length;
      return o;
    },
    // The smallest plan on sale that holds what this account used, counted over a month. Null when none is on sale or none is large enough.
    fits(a) {
      const now = app.now(), shops = db.all('SELECT id, created_at FROM shops WHERE account_id=?', a.id); if (!shops.length) return null;
      const used = db.get('SELECT coalesce(sum(answers),0) n FROM usage WHERE account_id=?', a.id).n, days = Math.max(7, Math.ceil((now - Math.min(...shops.map((s) => s.created_at))) / DAY)), month = Math.ceil((used / days) * 30);
      const facts = Math.max(...shops.map((s) => db.get('SELECT count(*) n FROM facts WHERE shop_id=?', s.id).n)), channels = db.get("SELECT count(*) n FROM channels c JOIN shops s ON s.id=c.shop_id WHERE s.account_id=?", a.id).n;
      const key = PAID.filter((k) => app.sale.offered(a).includes(k)).find((k) => { const p = PLANS[k]; return p.answers >= month && p.shops >= shops.length && p.facts >= facts && p.channels >= channels; });
      return key ? { key, used, days, month } : null;
    },
  };
  return self;
}
