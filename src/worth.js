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
// "Do you have …?", "Can I get …?", "… አለ?", "… qabduu?": somebody looks for a thing. Only used to sort the owner's list. A place, a job, a refund or
// a talk with somebody is no product.
const WANTS = /\b(?:do you (?:have|sell|do|make|offer|stock|carry)|have you got|any .{1,60} (?:left|available)|is there|are there|available|looking for|can i (?:get|buy|order)|i (?:want|need) (?:to buy )?an?)\b|(?:አለ|አላችሁ|አለዎት|አለህ|አለሽ|አሉ|ትሸጣላችሁ|ይሸጣሉ|ይገኛል|እፈልጋለሁ)(?=[\s?፧።!]|$)|\b(?:qabdu{1,2}|qabdanii|gurgurtu{1,2}|gurgurtanii|jiraa|argamaa|barbaada)\b/iu;
const NO_THING = /\b(?:where|refund|return|money back|help|parking|toilet|wi-?fi|manager|owner|job|work|discount|deliver\w*|branch|to (?:know|ask|talk|speak|complain)|someone|somebody|a person)\b|የት|ማድረስ|ሥራ|ስራ|ቅናሽ|ቅርንጫፍ|መመለስ|እርዳታ|ማናገር|eessa|hojii|gargaarsa|geejjib|hir'is|dubbis/iu;
// Why a question went to the owner, when the reason is that nothing was found. A limit that was used up says nothing about the shop.
const NOTHING_FOUND = ['unknown', 'no_facts', 'partial'];
const add = (list, currency, n) => { const x = list.find((s) => s.currency === currency); if (x) x.total += n; else list.push({ currency, total: n }); };

export function worth(app) {
  const { db } = app;
  const self = {
    // When the shop is open, as far as the owner has said it clearly: on the page, for bookings, or in the facts. `unknown` holds the days that nobody spoke of.
    hours(shop) {
      const p = app.pages.get(shop.id); if (p && p.is_on && p.shown.includes('hours') && hasHours(p)) return { ...p, unknown: new Set() };
      const said = self.saidHours(shop); if (said) return said;
      const b = app.bookings.get(shop.id); return b && b.hours.some(Boolean) ? { hours: b.hours, break_from: b.break?.[0] || '', break_to: b.break?.[1] || '', closed_from: '', closed_to: '', unknown: new Set() } : null;
    },
    // The hours as the facts tell them. Null when they are not clear.
    saidHours(shop) {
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
    // Requests that customers sent in these days and what those with a price are worth, without the cancelled ones. What was agreed later counts instead
    // of the first sum. Paid counts what the owner marked as paid in these days and did not give back, also for a booking that came by phone or whose customer did not come.
    // `sent`: only what customers sent here themselves, without orders that the owner wrote down.
    money(shopId, from, until, sent = false) {
      const asked = [], paid = [], live = db.all("SELECT * FROM orders WHERE shop_id=? AND created_at>=? AND created_at<=? AND status!='cancelled' AND idem NOT LIKE 'by-hand-%' ORDER BY id", shopId, from, until).filter((o) => !sent || !o.idem.startsWith('written-'));
      let priced = 0, bare = 0; for (const o of live) { const sum = o.due ?? (o.open_price ? null : o.total); if (sum > 0) { priced++; add(asked, o.currency, sum); } }
      const done = db.all("SELECT * FROM orders WHERE shop_id=? AND paid_at>=? AND paid_at<=? AND (status!='cancelled' OR missed_at IS NOT NULL) AND back_at IS NULL ORDER BY id", shopId, from, until);
      for (const o of done) { const sum = app.orders.certain(o); if (sum > 0) add(paid, o.currency, sum); else bare++; }
      return { requests: live.length, asked, priced, paidCount: done.length, paid, paidOpen: bare };
    },
    // What customers wanted and did not get. Each has one press that puts it right.
    missed(shop, from, until) {
      const now = app.now(), kinds = db.all('SELECT f.id fact, f.updated_at since, k.id kind, k.stock, k.name kname, p.id product, p.name FROM kinds k JOIN products p ON p.id=k.product_id JOIN facts f ON f.kind_id=k.id WHERE p.shop_id=?', shop.id);
      // Only what was asked after it had sold out was missed. The fact says since when: plain code writes it anew when the stock changes.
      const out = new Map(kinds.filter((r) => !r.stock).map((r) => [r.fact, { kind: r.kind, product: r.product, name: nameOf({ name: r.name }, { name: r.kname }), since: Math.max(from, r.since), times: 0 }])), there = new Map(kinds.filter((r) => r.stock).map((r) => [r.fact, r.product]));
      const count = db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", shop.id).n, open = db.all("SELECT * FROM questions WHERE shop_id=? AND status='open' ORDER BY times DESC, id DESC LIMIT 100", shop.id), gone = new Set();
      if (out.size) {
        const first = Math.min(...[...out.values()].map((x) => x.since));
        for (const m of db.all("SELECT m.fact_ids, m.created_at at FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial') AND m.created_at>=? AND m.created_at<=? AND m.fact_ids!='[]'", shop.id, first, until)) {
          // An answer that lists everything the shop has is not a question about one thing. And when another size is there, the customer could have that one.
          const ids = JSON.parse(m.fact_ids || '[]'); if (ids.length > 3) continue;
          for (const id of ids) { const x = out.get(id); if (x && m.at >= x.since && !ids.some((k) => there.get(k) === x.product)) x.times++; }
        }
        // The questions that nobody answered. Reading all facts for each takes long, so first a quick look whether the name can be in it at all.
        const near = [...out.keys()].map((id) => kinds.find((k) => k.fact === id)).flatMap((k) => `${k.name} ${k.kname}`.toLowerCase().split(/[^\p{L}\p{M}]+/u)).filter((w) => w.length > 2).map((w) => w.slice(0, 3)), may = open.filter((q) => NOTHING_FOUND.includes(q.reason) && near.some((w) => q.body.toLowerCase().includes(w))).slice(0, 40);
        if (may.length) {
          const facts = db.all('SELECT f.* FROM facts f JOIN kinds k ON k.id=f.kind_id JOIN products p ON p.id=k.product_id WHERE p.shop_id=?', shop.id).map((f) => clearFact(f, shop)), byTopic = new Map(facts.filter((f) => out.has(f.id)).map((f) => [f.topic, out.get(f.id)]));
          // A part of an answered question was counted with its answer.
          for (const q of may) { const x = byTopic.get(soldOut(q.body, facts, now)); if (x) { gone.add(q.id); if (q.reason !== 'partial' && q.created_at >= x.since && q.created_at <= until) x.times += q.times; } }
        }
      }
      const rest = open.filter((q) => !gone.has(q.id)), wish = (q) => NOTHING_FOUND.includes(q.reason) && WANTS.test(q.body) && !NO_THING.test(q.body);
      return { sold: [...out.values()].filter((x) => x.times > 0).sort((a, b) => b.times - a.times).slice(0, 5), wanted: rest.filter(wish).slice(0, 5), open: rest.filter((q) => !wish(q)).slice(0, 5), count };
    },
    // The real numbers of a whole account since it began, for the end of its free trial, or since a day.
    trial(a, from = a.created_at) {
      const now = app.now(), shops = db.all('SELECT * FROM shops WHERE account_id=? ORDER BY id', a.id), o = { answered: 0, passed: 0, closed: 0, requests: 0, asked: [], paid: [], days: 0 };
      for (const s of shops) {
        for (const m of db.all("SELECT m.status, count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.created_at>=? AND m.status IN ('answered','partial','passed') GROUP BY 1", s.id, from)) o[m.status === 'passed' ? 'passed' : 'answered'] += m.n;
        o.closed += self.whileClosed(s, from, now) || 0; const w = self.money(s.id, from, now, true); o.requests += w.requests; for (const x of w.asked) add(o.asked, x.currency, x.total); for (const x of w.paid) add(o.paid, x.currency, x.total);
      }
      const began = Math.min(...shops.map((s) => s.created_at), now); o.days = Math.max(1, Math.ceil((now - began) / DAY)); o.shops = shops.length;
      return o;
    },
    // The smallest plan on sale that holds what this account used in its free trial, counted over a month. Null when that can't be said: too few days,
    // a trial whose answers were used up, or no plan that is large enough.
    fits(a) {
      const shops = db.all('SELECT id, created_at FROM shops WHERE account_id=?', a.id), end = Math.min(app.now(), a.trial_ends_at || 0), days = shops.length ? Math.round((end - Math.min(...shops.map((s) => s.created_at))) / DAY) : 0; if (days < 3) return null;
      const u = db.get('SELECT coalesce(sum(answers),0) n, coalesce(max(answers),0) most, coalesce(max(posts),0) posts FROM usage WHERE account_id=?', a.id); if (u.most >= PLANS.trial.answers) return null;
      const month = Math.ceil((u.n / days) * 30), facts = Math.max(...shops.map((s) => db.get('SELECT count(*) n FROM facts WHERE shop_id=?', s.id).n)), channels = Math.max(...shops.map((s) => db.get('SELECT count(*) n FROM channels WHERE shop_id=?', s.id).n));
      // Without cards, only a plan with a price in birr can be bought.
      const sold = app.transfers.open && !app.billing.ready() ? app.transfers.plans() : app.sale.offered(a), key = PAID.filter((k) => sold.includes(k)).find((k) => { const p = PLANS[k]; return p.answers >= month && p.shops >= shops.length && p.facts >= facts && p.channels >= channels && p.posts >= u.posts; });
      return key ? { key, used: u.n, days } : null;
    },
  };
  return self;
}
