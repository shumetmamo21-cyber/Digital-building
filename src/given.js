// An answer that may be given again without the AI. Only one that plain code wrote itself, from the shop's facts, and that every check let through. And only
// for the very same question, letter by letter, at the start of a talk, on the same day, while nothing of the shop has changed.
// The key holds everything that the first answer was made of. Any change of a fact, a product, a price, the stock, an hour, a holiday, a switch, the AI or
// the code gives another key, so an old answer is never found again. Nothing is written to disk: a restart forgets all of it.
// The question is kept only as a code that nobody can read back.
import { createHash } from 'node:crypto';
import { MONTHS } from './calendar.js';
import { askedTimes } from './clear.js';
import { oneMark } from './digits.js';
import { answersCode, switches } from './fingerprint.js';
import { localParts } from './time.js';

const MOST = 5000, KINDS = new Set(['price', 'phone', 'place', 'payment', 'delivery', 'return', 'booking']);
// A question that is about now, about before, or about what this visitor has with the shop.
const WORDS = `now|today|tonight|tomorrow|yesterday|still|yet|already|soon|currently|moment|this|next|last|until|till|again|same|before|earlier|other|others|that|it|those|these|them|then|when|open|closed?|my|mine|our|ordered|bought|paid|booked|sent|order number|tracking|status
አሁን|አሁንም|ዛሬ|ዛሬም|ነገ|ትናንት|ገና|ቶሎ|መቼ|እስከ|ድጋሚ|እንደገና|ይህ|ይሄ|ያ|ያኛው|እሱ|እሷ|እነሱ|የኔ|የእኔ|ትዕዛዜ|ትእዛዜ|ያዘዝኩት|የገዛሁት|የከፈልኩት|ክፍት|ዝግ|ahun|zare|nege|tinant|meche|yene|yazezkut|yegezahut
amma|ammas|har'a|bor|boru|kaleessa|yoom|ammallee|hanga|sun|kana|kun|isa|ishee|kiyya|koo|kiyyaa|ajajee|ajajni koo|bite|kaffale|banaa|cufaa|banaadha|cufaadha
ahora|hoy|mañana|ayer|todavía|aún|ya|pronto|cuándo|cuando|hasta|este|esta|ese|esa|eso|esto|mi|mis|pedí|compré|pagué|abiert\\p{L}*|cerrad\\p{L}*|otra vez
maintenant|aujourd'hui|demain|hier|encore|déjà|bientôt|quand|jusqu\\p{L}*|ce|cet|cette|ces|ça|celui|celle|mon|ma|mes|commandé|acheté|payé|ouvert\\p{L}*|fermé\\p{L}*
agora|hoje|amanhã|ontem|ainda|já|logo|quando|até|esse|essa|isso|isto|meu|minha|meus|minhas|pedi|comprei|paguei|abert\\p{L}*|fechad\\p{L}*
jetzt|heute|morgen|gestern|noch|schon|bald|wann|bis|dies\\p{L}*|jene\\p{L}*|mein\\p{L}*|bestellt|gekauft|bezahlt|offen|geöffnet|geschlossen|wieder
الان|الآن|اليوم|غدا|غداً|أمس|امس|متى|حتى|بعد|هذا|هذه|ذلك|تلك|طلبي|طلبت|اشتريت|دفعت|مفتوح\\p{L}*|مغلق\\p{L}*`.split(/\n/).join('|');
const NOW = new RegExp(`(?<![\\p{L}\\p{M}\\d])(?:${WORDS})(?![\\p{L}\\p{M}])`, 'iu');
// A fact with a time, a date or a day in it may say another thing later on the same day.
const DATED = new RegExp(`\\d\\s?(?:am|pm)\\b|\\d:\\d\\d|\\b20\\d\\d\\b|\\b(?:${MONTHS.join('|')}|(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|tonight|now|until|till|week|holiday|sold out|offer|sale|discount)\\b|ሰዓት|ሰአት|እስከ|ዛሬ|ነገ|አሁን|ቅናሽ|አልቋል|sa'aatii|har'a|boru|hanga|amma|hir'ina|dhumat`, 'iu');
export const saidWrong = (db, shop) => (text) => !!db.get('SELECT 1 FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND m.helpful=0 AND m.body=?', shop.id, text);
// Whether this question may be answered that way at all. Any doubt says no, and then the AI is asked as always.
export const mayAsk = (question) => { const q = oneMark(question).normalize('NFKC').replace(/[’ʼ`´]/g, "'"); return question.length <= 300 && !NOW.test(q) && !DATED.test(q) && !askedTimes(question); };
const mayKeep = (r) => r.status === 'answered' && !r.missing && !r.reason && !r.again && ['code', 'quote'].includes(r.way) && KINDS.has(r.about) && r.used.length > 0 && r.used.every((f) => !DATED.test(oneMark(`${f.topic} ${f.body}`))) && !DATED.test(oneMark(r.text));

export function given() {
  // For each shop: what it was made of when its answers were kept, and the answers. When that is not the same any more, all of them go.
  const shops = new Map(), PASSING = ['seen_at', 'seen_origin', 'notified_at', 'reported_week', 'tried_at', 'live_at'], code = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
  // What somebody called wrong stays called wrong, also when that chat is deleted later.
  const bad = new Set(), sign = (shop, text) => createHash('sha256').update(`${shop}\n${text}`).digest('base64').slice(0, 24);
  let size = 0; const drop = (id) => { size -= shops.get(id)?.kept.size || 0; shops.delete(id); };
  return {
    key({ db, config, ai }, shop, own, question, uiLang, before, now) {
      const row = db.get('SELECT * FROM shops WHERE id=?', shop.id); if (!row) return null;
      for (const k of PASSING) delete row[k];
      const all = (sql) => db.all(sql, shop.id), rows = [row, own, all('SELECT * FROM products WHERE shop_id=? ORDER BY id'), all('SELECT k.* FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? ORDER BY k.id'), all('SELECT * FROM holidays WHERE shop_id=?'), all('SELECT * FROM areas WHERE shop_id=? ORDER BY id'), all('SELECT data FROM pay WHERE shop_id=?'), all('SELECT data FROM books WHERE shop_id=?'), all('SELECT p.* FROM pairs p JOIN facts f ON f.id=p.a WHERE f.shop_id=? ORDER BY p.a, p.b')];
      const state = code([answersCode(), ai.name, config.ai.model, switches(config.ai), rows, localParts(now, shop.timezone).date]);
      if (shops.has(shop.id) && shops.get(shop.id).state !== state) drop(shop.id);
      if (!shops.has(shop.id)) shops.set(shop.id, { state, kept: new Map() });
      return { shop: shop.id, state, q: code([question, uiLang, before]) };
    },
    // Somebody said that this answer is wrong. Then it is never given again by itself.
    find(key, byId, wrong = () => false) {
      const s = shops.get(key?.shop), k = s && s.state === key.state && s.kept.get(key.q); if (!k || !k.ids.every((id) => byId.has(id))) return null;
      if (bad.has(sign(key.shop, k.text)) || wrong(k.text)) { s.kept.delete(key.q); size--; return null; }
      return { status: 'answered', way: k.way, about: k.about, missing: '', text: k.text, lang: k.lang, factIds: [...k.ids], used: k.ids.map((id) => byId.get(id)), given: true };
    },
    keep(key, r, wrong = () => false) {
      const s = shops.get(key?.shop); if (!s || s.state !== key.state || !mayKeep(r) || bad.has(sign(key.shop, r.text)) || wrong(r.text)) return false;
      if (!s.kept.has(key.q)) size++; s.kept.set(key.q, { way: r.way, about: r.about, text: r.text, lang: r.lang, ids: [...r.factIds] });
      // Never more than so many: the shop that was asked first goes first.
      while (size > MOST) { const [id, old] = shops.entries().next().value; if (shops.size > 1) drop(id); else { old.kept.delete(old.kept.keys().next().value); size--; } }
      return true;
    },
    wrong(shop, text) { bad.add(sign(shop, text)); if (bad.size > MOST) bad.delete(bad.values().next().value); },
    get size() { return size; },
  };
}
