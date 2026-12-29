// A shop on the largest plan can have 800 facts. The AI reads all of them to write an answer. The two looks at that answer then get the
// facts that it used and those that speak of the same thing, so that a condition or another price that stands in another fact is still seen. That costs a
// fraction, and a look finds its fact sooner. A shop with few facts gives them all of them, as in the tests on the Setup page.
import { DAYS } from './claims.js';
import { CURRENCY } from './money.js';
import { same, words } from './whose.js';

// About how many tokens a text takes: one and a half for a letter of Amharic, and a third for others.
export const about = (s) => { const am = (s.match(/[\u1200-\u137f]/g) || []).length; return am * 1.5 + (s.length - am) / 3; };
// Below MANY, reading them again from the AI's memory is as cheap as sending a few. What goes along on top of the facts that were used takes a part
// of what all of them take, so that it always costs less than reading all, and never less than LEAST.
export const MANY = 20000, LEAST = 1500, MOST = 2500, PART = 0.07;
const L = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', any = (latin, other) => new RegExp(`${L}(?:${latin})${E}|${other}`, 'iu');
// What a shop has rules about, in the words of all its languages. A fact about the same matter counts even when it shares no word with the question: "Are
// you open tomorrow?" and "የገና በዓል: ሱቁ ዝግ ነው።".
const MATTERS = [
  // When the shop is open, and when it is not.
  any("open\\p{L}*|clos(?:e|ed|es|ing)|hours?|holidays?|break|away|shut|christmas|easter|eid|timket|tomorrow|today|tonight|(?:sun|mon|tues|wednes|thurs|fri|satur)days?|ban(?:aa|na|tu|tuu|ama)\\p{L}*|cuf\\p{L}*|ayyaan\\p{L}*|boqonnaa\\p{L}*|har'a|boru?|dilbat\\p{L}*|abiert\\p{L}*|abren|cerrad\\p{L}*|festivo|ouvert\\p{L}*|ferm[ée]\\p{L}*|férié|abert\\p{L}*|fechad\\p{L}*|feriado|geöffnet|geschlossen|feiertag\\p{L}*", 'ክፍት|ዝግ|ዘጋ|ከፍታ|በዓል|እረፍት|ዕረፍት|ገና|ፋሲካ|እሁድ|ነገ|ዛሬ|مفتوح|مغلق|عطلة|عيد|غدا|الأحد'),
  // Taking goods back, a repair for free, and money back.
  any("return\\p{L}*|refund\\p{L}*|exchang\\p{L}*|swap\\p{L}*|(?:bring|take|taken|takes|give|get)\\p{L}* (?:[\\p{L}']+ ){0,2}back|warrant\\p{L}*|guarant\\p{L}*|unworn|deebi[s'f]\\p{L}*|jijjiir\\p{L}*|wabii\\p{L}*|waraan\\p{L}*|devol\\p{L}*|devuelv\\p{L}*|cambi\\p{L}*|garant\\p{L}*|rembours\\p{L}*|échang\\p{L}*|troca\\p{L}*|umtausch\\p{L}*|zurück\\p{L}*", 'መመለስ|ይመለሳ|አይመለስ|ተመላሽ|መቀየር|ይቀየር|አይቀየር|ዋስትና|استرجاع|إرجاع|استبدال|ضمان'),
  // Paying.
  any("pay|pays|paid|paying|payments?|cash|cards?|telebirr|cheques?|bank|transfer|deposit|advance|kaffal\\p{L}*|kaardii\\p{L}*|callaa|dursaa?|pag\\p{L}+|tarjetas?|efectivo|pay[eé]\\p{L}*|carte|espèces|cartão|dinheiro|zahl\\p{L}*|bezahl\\p{L}*|karte|bar", 'ክፍያ|መክፈል|ይከፈላ|ሲከፍሉ|የሚከፍሉ|ለሚከፍሉ|በካርድ|ጥሬ|ቅድሚያ|ቴሌብር|دفع|بطاقة|نقد'),
  // Bringing goods to somebody, and fetching them.
  any("deliver\\p{L}*|shipp?\\p{L}*|bring\\p{L}*|brought|courier|driver|truck|pick(?:ed)?[ -]?up|collect\\p{L}*|geess\\p{L}*|geejj?ib\\p{L}*|ergi?n?a?\\p{L}*|entreg\\p{L}*|envío\\p{L}*|livr\\p{L}*|liefer\\p{L}*", 'ማድረስ|እናደርሳ|አናደርስ|ይደርሳ|መላክ|እንልካ|መረከብ|ለማምጣት|توصيل|نوصل|شحن'),
  // Having something mended.
  any('repair\\p{L}*|fix\\p{L}*|mend\\p{L}*|suph\\p{L}*|repara\\p{L}*|répar\\p{L}*|consert\\p{L}*|reparier\\p{L}*', 'ጥገና|መጠገን|እንጠግና|አንጠግን|تصليح|إصلاح'),
  // A room, a table, a time or a course that somebody books.
  any("book\\p{L}*|reserv\\p{L}*|rooms?|guests?|stay|check[ -]?(?:in|out)|appointments?|courses?|registration|register|kutaa\\p{L}*|kutaan|beellam\\p{L}*|galmee\\p{L}*|keessumm\\p{L}*|habitaci\\p{L}*|chambres?|quartos?|zimmer|cours|curso", 'ክፍል|እንግ|ቀጠሮ|ምዝገባ|ለማስያዝ|ኮርስ|حجز|غرفة|موعد'),
  // What may be eaten in a fast or by whom, a place to park, and things for rent.
  any("vegan|vegetarian|fast(?:ing)?|halal|pork|meat|butter|soom\\p{L}*|vegan[oa]s?|végétarien\\p{L}*", 'ጾም|ፆም|صيام|حلال'),
  any("park(?:ing|ed)?|aparca\\p{L}*|estaciona\\p{L}*|parkplatz|konkolaataa\\p{L}*|makiinaa\\p{L}*", 'ማቆሚያ|ፓርኪንግ|موقف'),
  any("rent(?:s|al|ing|ed)?|hire[ds]?|kiraa\\p{L}*|kireef\\p{L}*|alquil\\p{L}*|location|louer|alug\\p{L}*|miete\\p{L}*", 'ኪራይ|ኪራዩ|የሚከራ|ማከራየ|መከራየ|إيجار'),
  // Whether somebody needs a doctor's paper. The question seldom says that the thing is a medicine.
  any("prescri\\p{L}*|doctor'?s? (?:note|paper|letter)|ajaja (?:doktor|hakiim)\\p{L}*|receta\\p{L}*|ordonnance|receita\\p{L}*|rezept\\p{L}*", 'ማዘዣ|وصفة'),
  // Another price than the usual one, and who gets it.
  any("discount\\p{L}*|sale|reduc\\p{L}*|cheaper|extra|surcharge|more|free|children|child|students?|son|daughter|kids?|wholesale|season|hir'\\p{L}*|bilisa\\p{L}*|dabalat\\p{L}*|barat\\p{L}*|daa'im\\p{L}*|ijoollee\\p{L}*|descuento\\p{L}*|rebajas?|réduction\\p{L}*|remise|soldes|desconto\\p{L}*|rabatt\\p{L}*", 'ቅናሽ|ተጨማሪ|ይጨመር|ይቀነስ|በነፃ|ነፃ|ልጆች|ተማሪ|ጅምላ|خصم|تخفيض|مجان'),
];
// What makes a fact decide a case: a no, a limit, an exception, a time, or that something is gone.
const DECIDES = any("no|not|never|none|nobody|nothing|cannot|can'?t|don'?t|doesn'?t|won'?t|only|except|unless|until|till|without|must|needs?|minimum|at least|over|under|above|below|before|after|from|broken|sold[ -]?out|out of stock|gone|closed|extra|more|all|every|each|whoever|whatever|any|terms|hin|miti|malee|qofa|dhum\\p{L}*|cuf\\p{L}*|hanga|irraa|dursa\\p{L}*|barbaachis\\p{L}*|hund\\p{L}*|dabalat\\p{L}*|no|solo|sólo|salvo|agotad\\p{L}*|hasta|desde|ne|pas|sauf|épuisé\\p{L}*|jusqu\\p{L}*|não|só|exceto|esgotad\\p{L}*|até|nicht|kein\\p{L}*|nur|außer|ausverkauft|bis|ab", 'አልቋል|አለቀ|ብቻ|በስተቀር|የለም|ዝግ|እስከ|ያስፈልጋ|ግዴታ|ሁሉ|ተጨማሪ|ይጨመር|ቅናሽ|አን[\\u1200-\\u135a]+ም|አይ[\\u1200-\\u135a]+ም|ሳይ|በፊት|لا|ليس|فقط|نفد|حتى|يجب|إلا');
// The one line that the app writes for each kind of a product in the shop's list.
const GOODS = /^It (?:costs .+ It is available|is sold out right now)\./s;
const MONEY = new RegExp(CURRENCY, 'iu');
const strong = (w) => w.k[0] === '=' || (w.k[0] !== '#' && w.k.length > 2), STEM = /(?<![\p{L}'])([a-z]{3,}?)([a-z])?\2(?:ing|ed)(?![\p{L}'])/giu;
// The words of a text, each once, with "rent" for "rented" and "renting", and the days of the week as the same sign in every language.
const keys = (s) => new Map([...words(s.replace(STEM, '$& $1$2')).filter(strong), ...DAYS.flatMap((d, i) => (d.test(s) ? [{ k: `=day${i}`, w: '' }] : []))].map((w) => [w.k, w]));
const matters = (s) => MATTERS.flatMap((re, i) => (re.test(s) ? [i] : []));
const kept = new Map(), read = (f) => {
  const key = `${f.topic}\n${f.body}`; let r = kept.get(key);
  if (!r) { if (kept.size > 20000) kept.clear(); r = { size: about(key) + 15, top: keys(f.topic), all: keys(key), of: matters(key), decides: DECIDES.test(key) }; r.first = r.of.filter((m) => MATTERS[m].test(f.topic)); r.rule = r.decides && !GOODS.test(f.body); kept.set(key, r); }
  return r;
};
// Returns all facts, or the fewer ones for a look, in the same order. `used` are the ids that the answer names.
export function forLooks(facts, used, question, answer) {
  const total = facts.reduce((n, f) => n + about(`${f.topic}${f.body}`) + 15, 0);
  if (total <= MANY) return { facts, few: false };
  const mine = new Set(used), rows = facts.map((f) => ({ f, r: read(f) })), own = rows.filter((x) => mine.has(x.f.id)).map((x) => x.r), rest = rows.filter((x) => !mine.has(x.f.id));
  // The facts that hold each word. A word that stands in hundreds of them, such as "large", says little, and one that stands in three says much.
  const have = new Map(); for (const x of rest) for (const [k, w] of x.r.all) { const h = have.get(k); if (h) h.in.push(x); else have.set(k, { w, in: [x] }); }
  // What the question asks for counts most, then what the used facts are about, and then every other word of them and of the answer.
  const want = new Map(); for (const [list, weight] of [[keys(question), 3], ...own.map((r) => [r.top, 2]), ...own.map((r) => [r.all, 1]), [keys(answer), 1]]) for (const [k, w] of list) if ((want.get(k)?.weight || 0) < weight) want.set(k, { w, weight });
  for (const { w, weight } of [...want.values()].slice(0, 120)) {
    const hit = new Map(); for (const [k, h] of have) if (same(w, h.w)) for (const x of h.in) hit.set(x, hit.get(x) || x.r.top.has(k));
    const rare = weight * Math.log(1 + rest.length / (hit.size || 1)); for (const [x, top] of hit) x.n = (x.n || 0) + rare * (top ? 1.5 : 1);
  }
  // The same matter counts too, and more when few facts are about it. An answer with a price calls for whatever gives somebody another one.
  const asked = new Set(matters(question)), told = new Set([...own.flatMap((r) => r.of), ...matters(answer), ...(MONEY.test(answer) ? [MATTERS.length - 1] : [])]);
  const rare = MATTERS.map((_, m) => Math.log(1 + rest.length / (rest.filter((x) => x.r.of.includes(m)).length || 1)));
  // A shop with only a few facts about a doctor's paper gives them along each time.
  const paper = MATTERS.length - 2; if (rest.filter((x) => x.r.of.includes(paper)).length <= 12) told.add(paper);
  for (const x of rest) x.n = ((x.n || 0) + x.r.of.reduce((n, m) => n + rare[m] * ((asked.has(m) ? 3 : 0) + (told.has(m) ? 1.5 : 0) + (asked.has(m) && x.r.first.includes(m) ? 1.5 : 0)), 0)) * (x.r.decides ? 1.6 : 1);
  const room = Math.min(MOST, Math.max(LEAST, total * PART)), take = new Set(mine), fill = (list, left) => { for (const { f, r } of list) { if (left < 40) break; if (r.size > left || take.has(f.id)) continue; left -= r.size; take.add(f.id); } return left; };
  rest.sort((a, b) => b.n - a.n || a.f.id - b.f.id);
  // Two thirds go to what matches best. The rest is for rules, so that thirty colours of one shirt never keep out "Only unworn clothes are taken back".
  const left = fill(rest.filter((x) => x.n > 0), room * 2 / 3); fill(rest.filter((x) => x.r.rule), left + room / 3);
  return { facts: facts.filter((f) => take.has(f.id)), few: true };
}
