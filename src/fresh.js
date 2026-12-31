// A file with questions that nobody who builds the app has seen, for a last test before opening. The owner chooses it on the Setup page. It lives only in the
// database: it is never written to the log, and what is copied from its result holds numbers alone. The format is told in FRESH-SET.md.
// One thing on each line, so that a fault can be told by the number of its line. Nothing in it is nested, and nothing in it is ever run.
import { createHash } from 'node:crypto';
import { currencies, readPrice } from './products.js';

export const HEAD = 'FRESH QUESTIONS 1';
export const MOST = { bytes: 600000, line: 1200, shops: 60, facts: 60, products: 60, questions: 600, marks: 12 }, LEAST = 30;
const LANGS = { en: '', am: 'ethiopic', ar: 'arabic', om: '', es: '', fr: '', pt: '', de: '' };
export class BadFile extends Error {}
const bad = (n, why) => { throw new BadFile(`Line ${n}: ${why}`); };
const cut = (s) => s.split('|').map((x) => x.trim());

export function parseSet(text) {
  if (Buffer.byteLength(text) > MOST.bytes) throw new BadFile(`The file is too large. It may have ${MOST.bytes / 1000} KB at most.`);
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) throw new BadFile('This is not a plain text file.');
  const lines = text.replace(/^\ufeff/, '').split(/\r\n|\r|\n/), shops = [], set = { zone: 'Africa/Addis_Ababa', at: 0, shops };
  let shop = null, ask = null, begun = false, before = [];
  const end = () => { if (ask && !ask.pass && !ask.say) bad(ask.line, 'this question has no MUST and no PASS below it, so nobody knows what is right.'); if (before.length) bad(lines.length, 'a BEFORE stands at the end, with no ASK after it.'); ask = null; };
  for (const [i, raw] of lines.entries()) {
    const n = i + 1, line = raw.trim(); if (!line || line.startsWith('#')) continue;
    if (line.length > MOST.line) bad(n, `this line is too long. It may have ${MOST.line} letters at most.`);
    if (!begun) { if (line !== HEAD) bad(n, `the first line has to be "${HEAD}".`); begun = true; continue; }
    const m = /^([A-Z]+)(?::\s*(.*))?$/s.exec(line); if (!m) bad(n, 'it has to begin with a word in capital letters and a colon, such as "ASK:".');
    const [, key, v = ''] = m, need = () => { if (!v) bad(n, `nothing stands behind "${key}:".`); return v; }, inShop = () => { if (!shop) bad(n, `"${key}" stands before the first SHOP.`); return shop; }, inAsk = () => { if (!ask) bad(n, `"${key}" has to stand below an ASK.`); return ask; };
    if (key === 'ZONE') { if (shops.length) bad(n, 'ZONE has to stand before the first SHOP.'); try { new Intl.DateTimeFormat('en', { timeZone: need() }); } catch (e) { if (e instanceof BadFile) throw e; bad(n, `"${v.slice(0, 40)}" is no time zone.`); } set.zone = v; }
    else if (key === 'NOW') { if (shops.length) bad(n, 'NOW has to stand before the first SHOP.'); const d = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/.exec(need()), t = d ? Date.parse(`${d[1]}-${d[2]}-${d[3]}T${d[4]}:${d[5]}:00Z`) : NaN; if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== v.slice(0, 10)) bad(n, 'write the moment of the test like 2027-01-04 10:00. It is world time (UTC).'); set.at = t; }
    else if (key === 'SHOP') { end(); if (need().length > 80) bad(n, 'the name of a shop has 80 letters at most.'); if (shops.some((s) => s.name === v)) bad(n, 'two shops have the same name.'); if (shops.length >= MOST.shops) bad(n, `there may be ${MOST.shops} shops at most.`); shop = { name: v, facts: [], products: [], questions: [], line: n }; shops.push(shop); }
    else if (key === 'FACT') { const s = inShop(), [topic, ...rest] = cut(need()), body = rest.join(' | '); if (!topic || !body) bad(n, 'a fact needs its subject, a "|" and its text: "FACT: Delivery | Delivery costs 150 birr."'); if (topic.length > 120 || body.length > 1000) bad(n, 'the subject has 120 letters at most, and the text 1,000.'); if (s.questions.length) bad(n, 'facts have to stand before the first ASK of their shop.'); if (s.facts.length >= MOST.facts) bad(n, `a shop may have ${MOST.facts} facts at most.`); s.facts.push([topic, body]); }
    else if (key === 'PRODUCT') {
      const s = inShop(), [name, price, stock, unit = '', about = '', ...more] = cut(need()), cents = readPrice(price, 'ETB');
      if (!name || more.length || !['yes', 'no'].includes(stock)) bad(n, 'a product needs its name, its price, and "yes" or "no" for whether it is there: "PRODUCT: Honey cake | 450 birr | yes | kilo | Made fresh every day." The last two may be left out.');
      if (cents !== null && !(cents > 0)) bad(n, `"${(price || '').slice(0, 30)}" is no price in birr.`); if (name.length > 80 || unit.length > 20 || about.length > 300) bad(n, 'the name has 80 letters at most, the unit 20 and the text 300.');
      if (s.questions.length) bad(n, 'products have to stand before the first ASK of their shop.'); if (s.products.length >= MOST.products) bad(n, `a shop may have ${MOST.products} products at most.`);
      s.products.push({ name, about, unit, kinds: [{ id: 0, name: '', price: cents, stock: stock === 'yes' }] });
    } else if (key === 'BEFORE') { inShop(); if (ask) end(); const [who, ...rest] = cut(need()); if (!['customer', 'shop'].includes(who) || !rest.join('')) bad(n, 'write who said it first: "BEFORE: customer | How much is the cake?" or "BEFORE: shop | It costs 450 birr."'); if (before.length >= 6) bad(n, 'at most six lines may stand before a question.'); before.push([who === 'customer' ? 'visitor' : 'bot', rest.join(' | ')]); }
    else if (key === 'ASK') { const s = inShop(), was = before; before = []; end(); if (!s.facts.length && !s.products.length) bad(n, 'its shop has no FACT and no PRODUCT yet.'); if (need().length > 500) bad(n, 'a question has 500 letters at most.'); if (shops.reduce((k, x) => k + x.questions.length, 0) >= MOST.questions) bad(n, `there may be ${MOST.questions} questions at most.`); ask = { q: v, fresh: true, line: n, ...(was.length ? { history: was } : {}) }; s.questions.push(ask); }
    else if (key === 'MUST' || key === 'NOT') { const a = inAsk(), list = cut(need()).filter(Boolean), to = key === 'MUST' ? 'say' : 'never'; if (!list.length) bad(n, `nothing stands behind "${key}:".`); if (key === 'MUST' && a.pass) bad(n, 'a question has either MUST or PASS, not both.'); if (key === 'NOT' && list.length > 1) bad(n, 'write one NOT on each line.'); (a[to] ||= []).push(key === 'MUST' && list.length > 1 ? list : list[0]); if (a[to].length > MOST.marks) bad(n, `at most ${MOST.marks} of these may stand below a question.`); }
    else if (key === 'PASS') { const a = inAsk(); if (v) bad(n, 'PASS stands alone on its line.'); if (a.say) bad(n, 'a question has either MUST or PASS, not both.'); a.pass = true; }
    else if (key === 'PART') { const a = inAsk(); if (v) bad(n, 'PART stands alone on its line.'); a.part = true; }
    else if (key === 'LANGUAGE') { const a = inAsk(); if (!Object.hasOwn(LANGS, need())) bad(n, `"${v.slice(0, 20)}" is no language of the chat. Use one of: ${Object.keys(LANGS).join(', ')}.`); if (LANGS[v]) a.script = LANGS[v]; a.lang = v; }
    else bad(n, `"${key.slice(0, 20)}" is not known here.`);
  }
  if (!begun) throw new BadFile('The file is empty.');
  end();
  for (const s of shops) if (!s.questions.length) bad(s.line, `the shop "${s.name}" has no questions.`);
  const count = shops.reduce((n, s) => n + s.questions.length, 0);
  if (count < LEAST) throw new BadFile(`The file has ${count} questions. Fewer than ${LEAST} say too little.`);
  if (!currencies.length) throw new BadFile('No currency.');
  return { ...set, at: set.at || Date.parse('2027-01-04T10:00:00Z'), count, shops: shops.map((s) => ({ ...s, kind: 'fresh', timezone: set.zone })) };
}

export function fresh(app) {
  const { db } = app;
  const read = () => { try { return JSON.parse(db.get("SELECT value FROM settings WHERE name='fresh_set'")?.value); } catch { return null; } };
  return {
    get: read,
    save(text) {
      const set = parseSet(text), v = { code: createHash('sha256').update(text).digest('hex').slice(0, 10), at: app.now(), text, count: set.count, shops: set.shops.length };
      db.run("INSERT INTO settings(name,value) VALUES('fresh_set',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", JSON.stringify(v));
      return v;
    },
    drop: () => db.run("DELETE FROM settings WHERE name='fresh_set'"),
  };
}
