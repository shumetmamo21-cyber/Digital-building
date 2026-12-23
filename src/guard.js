// Checks an AI answer against the facts it says it used. Plain code, not AI, so it can't be talked round.
// Every number, time, percentage, currency, link, email address, phone number and handle in the answer must stand in those facts.
// It would rather stop a right answer than let a made-up detail through: a stopped answer goes to the shop's owner.
import { clearAnswer, clearFact, showAnswer } from './clear.js';
import { plainDigits } from './digits.js';
import { guessLang } from './lang.js';
import { misread } from './meaning.js';

export { plainDigits };

// Number words, for facts such as "within seven days" and answers such as "fifty birr".
const list = (s, from = 1) => s.split(' ').map((w, i) => [w, from + i]);
const WORDS = new Map([
  ...list('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty', 2), ['one', 1], ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90], ['hundred', 100], ['thousand', 1000],
  ...list('dos tres cuatro cinco seis siete ocho nueve diez', 2), ['quince', 15], ['veinte', 20], ['treinta', 30], ['cincuenta', 50], ['cien', 100],
  ...list('deux trois quatre cinq six sept huit neuf dix', 2), ['quinze', 15], ['vingt', 20], ['trente', 30], ['cinquante', 50], ['cent', 100],
  ...list('dois três quatro cinco seis sete oito nove dez', 2), ['duas', 2], ['vinte', 20], ['trinta', 30], ['cinquenta', 50], ['cem', 100],
  ...list('zwei drei vier fünf sechs sieben acht neun zehn', 2), ['fünfzehn', 15], ['zwanzig', 20], ['dreißig', 30], ['fünfzig', 50], ['hundert', 100],
  ...list('አንድ ሁለት ሦስት አራት አምስት ስድስት ሰባት ስምንት ዘጠኝ አስር'), ['ሶስት', 3], ['አሥር', 10], ['ሃያ', 20], ['ሠላሳ', 30], ['ሰላሳ', 30], ['ሃምሳ', 50], ['መቶ', 100],
  ...list('tokko lama sadii afur shan jaha torba saddeet sagal kudhan'), ['digdama', 20], ['soddoma', 30], ['shantama', 50], ['dhibba', 100],
]);
const ORDINALS = new Map(list('first second third fourth fifth sixth seventh eighth ninth tenth'));
const EACH = /^(?:kilos?|kg|kiiloo|kiiloogiraama|ኪሎ|ኪሎግራም|met(?:er|re)s?|ሜትር|meetira|lit(?:er|re)|ሊትር|liitira|metro|mètre|litro|litre|quilo|cup|ሲኒ|pair|ጥንድ|pack|packet|ፓኬት|እሽግ|piece|ፍሬ|person|ሰው|nama|night|ሌሊት|አዳር|halkan|noche|nuit|noite|nacht)$/iu;
const JOINERS = new Set(['and', 'y', 'et', 'e', 'und', 'fi']);
// "one hundred and fifty" is 150, and "dhibba lama" (hundred two) is 200. Returns each number with the place of its last word.
function wordNumbers(words) {
  const out = [];
  let total = 0, cur = 0, at = -1, last = '';
  const flush = () => { if (at >= 0) out.push({ value: total + cur, first: at, end: endAt }); total = cur = 0; at = -1; last = ''; };
  let endAt = -1;
  words.forEach((w, i) => {
    const v = WORDS.get(w);
    if (v === undefined) { if (!(at >= 0 && JOINERS.has(w) && WORDS.has(words[i + 1]) && (cur || total) >= 20)) flush(); return; }
    if (v < 100) {
      if (last === 'dhibba' && v < 10) cur = cur - 100 + 100 * v;
      else {
        const low = cur % 100;
        if (at >= 0 && !(low === 0 && (cur || total)) && !(low >= 20 && low % 10 === 0 && v < 10)) flush();
        cur += v;
      }
    } else if (v === 100) { if (cur >= 100) flush(); cur = (cur || 1) * 100; } else { total += (cur || 1) * 1000; cur = 0; }
    if (at < 0) at = i;
    endAt = i; last = w;
  });
  flush();
  return out;
}
const CURRENCIES = [
  ['usd', /\$|\b(?:usd|dollars?|dólar(?:es)?|doolaara)\b|ዶላር|دولار/iu], ['eur', /€|\b(?:eur|euros?)\b|ዩሮ|يورو/iu], ['gbp', /£|\b(?:gbp|pounds? sterling|livres? sterling)\b/iu],
  ['etb', /\b(?:etb|birrs?|br|qarshi\w*)\b|ብር|بر(?!\p{L})/iu], ['jpy', /¥|\b(?:jpy|yen|cny|rmb|yuan)\b/iu], ['inr', /₹|\b(?:inr|rupees?)\b/iu], ['ngn', /₦|\b(?:ngn|naira)\b/iu], ['kes', /\b(?:kes|ksh|shillings?)\b/iu], ['brl', /\b(?:brl|reais)\b/iu],
];
const PERCENT = '(?:%|percent\\b|per cent\\b|por ciento\\b|por cento\\b|pour cent\\b|prozent\\b|በመቶ|dhibbeentaa\\b|في المئة|بالمئة)';
const UNIT = `(?:${PERCENT}|\\$|€|£|birrs?|br|dollars?|dólares|euros?|usd|qarshii|ብር|days?|weeks?|months?|years?|hours?|minutes?|días?|dias?|semanas?|meses|horas?|jours?|semaines?|mois|heures?|tage?n?|wochen?|monate?|stunden?|ቀን|ቀናት|ሳምንት|ወር|ሰዓት)`;
const clock = (h, m) => `t${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const either = (h, m) => `amb${h % 12}:${String(m).padStart(2, '0')}`;
const half = (h, letter) => (h % 12) + (letter.toLowerCase() === 'p' ? 12 : 0);
const digitsOf = (s) => s.replace(/\D/g, '');

// Splits a text into what it states: [{ text, any: Set of meanings }]. A fact offers every meaning its number could have.
// An answer has to match one of them, so an answer that says "7 AM" only matches a fact that says 7 AM.
export function numbers(text, asFact = false) {
  const found = [];
  let s = ` ${plainDigits(text)} `;
  const add = (t, ...any) => found.push({ text: t.trim(), any: new Set(any) });
  // Each kind is taken out of the text once read, so its digits are not read again as something else.
  const cut = (re, fn) => { s = s.replace(re, (...m) => { const keep = fn(...m); return keep === false ? m[0] : ' ¦ '; }); };

  // Phone numbers start with + or 0 and are only ever compared whole.
  cut(/(?<![\d.,:])(?:\+\s?\d|0\d)(?:[\s().-]{0,2}\d){5,}(?!\d)/g, (m) => { const d = digitsOf(m); if (d.length < 7) return false; add(m, 'tel' + d.replace(/^0+/, '')); });
  cut(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${PERCENT}`, 'giu'), (m, n) => { const v = Number(n.replace(',', '.')); add(m, 'p' + v); });
  // Opening hours such as "9 to 6 PM" and "9 bis 18 Uhr": the first hour gets its meaning from the second.
  cut(/(?<![\d.,:$€£])(\d{1,2})\s*(?:-|–|to|until|till|bis|à|a|às|as|hasta|and|und|et|y)\s*(\d{1,2})\s*(uhr\b|h\b|hrs?\b|o'clock|([ap])\.?\s?m\b\.?)/gi, (m, a, b, _, ap) => {
    if (+a > 24 || +b > 24) return false;
    if (ap) { add(a, either(+a, 0), clock(half(+a, 'a'), 0), clock(half(+a, 'p'), 0), 'n' + +a); add(m, clock(half(+b, ap), 0), ...(asFact ? ['n' + +b, either(+b, 0)] : [])); }
    else for (const h of [+a, +b]) add(String(h), clock(h, 0), ...(asFact ? ['n' + h, either(h, 0)] : []));
  });
  cut(/(?<![\d.,])(\d{1,2})\s*(?::|h|uhr)\s*(\d{2})(?!\d)(?:\s*([ap])\.?\s?m\b\.?)?(?:\s*uhr\b)?/gi, (m, h, min, ap) => {
    if (+h > 24 || +min > 59) return false;
    if (ap) add(m, clock(half(+h, ap), min), ...(asFact ? [either(+h, min)] : []));
    else add(m, clock(+h, min), ...(asFact || +h <= 12 ? [either(+h, min)] : []));
    if (asFact && +min === 0) found.at(-1).any.add('n' + +h);
  });
  cut(/(?<![\d.,])(\d{1,2})\s*(?:([ap])\.?\s?m\b\.?|uhr\b|h\b|o'clock)/gi, (m, h, ap) => {
    if (+h > 24) return false;
    add(m, clock(ap ? half(+h, ap) : +h, 0), ...(asFact ? ['n' + +h, either(+h, 0)] : []));
  });
  if (asFact) { if (/\b(?:noon|midday)\b/i.test(s)) add('noon', clock(12, 0), 'n12'); if (/\bmidnight\b/i.test(s)) add('midnight', clock(0, 0), 'n12'); }

  cut(/(?<![\d.,:])(\d{1,2})\s*(?:o'clock\s*)?in the (morning|afternoon|evening)\b|(?<![\d.,:])(\d{1,2})\s*(?:o'clock\s*)?at night\b/gi, (m, h, part, night) => {
    const x = +(h || night);
    if (!x || x > 12) return false;
    add(m, clock(half(x, part && /morning/i.test(part) ? 'a' : 'p'), 0), ...(asFact ? ['n' + x, either(x, 0)] : []));
  });

  // Groups of three split by spaces: one large number ("1 500") or a list of sizes ("100 200 500").
  cut(/(?<![\d.,])\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?![\d.,]\d|\d)/g, (m) => {
    const whole = 'n' + Number(digitsOf(m)), parts = m.trim().split(/\s/).map((x) => 'n' + Number(x));
    if (asFact) add(m, whole, ...parts); else add(m, whole);
  });
  cut(/(?<![\d])([$€£¥₹₦]\s?)?(\d+(?:[.,'’]\d+)*)/g, (m, money, tok) => {
    const any = new Set(), num = (x) => { const v = Number(x); if (Number.isFinite(v)) any.add('n' + v); };
    const th = /^(\d{1,3}(?:([.,'’])\d{3})(?:\2\d{3})*)([.,]\d{1,2})?$/.exec(tok);
    if (/^\d+$/.test(tok)) num(tok);
    else {
      if (th) num(digitsOf(th[1]) + (th[3] ? '.' + th[3].slice(1) : ''));
      // "1.500" can also mean one and a half. "1,500" is read only as a thousand and a half.
      if (/^\d+\.\d+$/.test(tok) || (!th && /^\d+,\d+$/.test(tok))) num(tok.replace(',', '.'));
      const c = /^(\d{1,2})\.(\d{2})$/.exec(tok);
      if (c && !money && +c[1] < 24 && +c[2] < 60) { any.add(clock(+c[1], c[2])); any.add(either(+c[1], c[2])); }
      if (!any.size) for (const p of tok.split(/\D+/)) if (p) num(p);
    }
    found.push({ text: tok, any });
  });
  const low = s.toLowerCase();
  const words = low.match(/[\p{L}\p{M}]+|[^\s\p{L}\p{M}]/gu)?.filter((w) => w !== '-') || [], said = wordNumbers(words);
  if (asFact) {
    for (const x of said) add(words[x.first], 'n' + x.value);
    for (const w of words) if (ORDINALS.has(w)) add(w, 'n' + ORDINALS.get(w));
  } else {
    // In an answer, a number word counts when it stands with a unit, so "the large one" is left alone.
    const unit = new RegExp(`^${UNIT}(?![\\p{L}\\p{M}])`, 'iu'), percent = new RegExp(`^${PERCENT}`, 'iu');
    for (const x of said) {
      // "One kilo is 900 birr" is another way to say "per kilo". src/meaning.js checks that the facts say per what.
      if (x.value === 1 && (EACH.test(words[x.first - 1] || '') || EACH.test(words[x.end + 1] || ''))) continue;
      const next = words.slice(x.end + 1, x.end + 3).join(' '), text = words.slice(x.first, x.end + 1).join(' ');
      if (unit.test(next)) add(text, (percent.test(next) ? 'p' : 'n') + x.value);
      else if (/^(?:qarshii|guyyaa|torban|birr|ብር)$/.test(words[x.first - 1] || '')) add(text, 'n' + x.value);
    }
  }
  return found;
}
const samePhone = (a, b) => a === b || (Math.min(a.length, b.length) >= 8 && (a.endsWith(b) || b.endsWith(a)));

const LINKS = /(?:https?:\/\/|www\.)[^\s<>"'“”،؛]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\w.])@\w{3,}|(?<![\w@.-])(?:[a-z0-9-]+\.)+(?:[a-z]{2,24}|[A-Z]{2,24})\b(?:\/[^\s<>"'“”،؛]*)?/giu;
const isLink = (x) => {
  if (/^(https?:\/\/|www\.)|@/i.test(x)) return true;
  const labels = x.split('/')[0].split('.');
  // "a.m." and "e.g." are not websites, and neither is a missing space after a full stop ("days.We").
  return labels.some((l) => l.length > 1) && !/^[A-Z][a-z]/.test(labels.at(-1)) && !labels.every((l) => /^\d+$/.test(l));
};
const links = (s) => (s.match(LINKS) || []).filter(isLink).map((x) => x.toLowerCase().replace(/[.,;:!?)\]።፣؟،]+$/, '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''));

export function clean(text) {
  return String(text || '').replace(/\*\*|__|`/g, '').replace(/^#+\s*/gm, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

// Returns '' when the text holds only details that stand in the sources, or the reason it does not.
export const unsupported = (text, sources) => reader(sources)(text);
// Reads the sources once, for checking many texts against them.
export function reader(sources) {
  // No price or phone number is 200 letters or digits long. Such a run only takes time to read.
  const src = plainDigits(sources.join('\n')).replace(/[a-z0-9]{200,}/gi, ' ');
  const have = new Set(numbers(src, true).flatMap((n) => [...n.any])), phones = [...have].filter((v) => v.startsWith('tel')).map((v) => v.slice(3)), linkText = links(src);
  return (text) => stands(text, src, have, phones, linkText);
}
function stands(text, src, have, phones, linkText) {
  let body = plainDigits(String(text));
  if ((body.match(/^\s*\d{1,2}[.)]\s+/gm) || []).length > 1) body = body.replace(/^\s*\d{1,2}[.)]\s+/gm, '');
  for (const l of links(body)) if (!linkText.some((x) => x === l || x.startsWith(l + '/'))) return `link or address not in the facts: ${l}`;
  for (const n of numbers(body.replace(LINKS, (x) => (isLink(x) ? ' ¦ ' : x)))) {
    if ([...n.any].some((v) => have.has(v) || (v.startsWith('tel') && phones.some((p) => samePhone(p, v.slice(3)))))) continue;
    return `number not in the facts: ${n.text}`;
  }
  for (const [name, re] of CURRENCIES) if (re.test(body) && !re.test(src)) return `currency not in the facts: ${name}`;
  for (const c of new Set(body.match(/\p{Sc}/gu) || [])) if (!src.includes(c) && !CURRENCIES.some(([, re]) => re.test(c) && re.test(src))) return `currency not in the facts: ${c}`;
  return '';
}

// The words of a fact that an answer may lean on. A subject that is a customer's question says nothing by itself: "Is it 500 birr?"
export const sourceOf = (f) => (/[?？፧؟]/.test(f.topic) ? f.body : `${f.topic}\n${f.body}`);
// For posts: the text says nothing that these sources don't say, and says each amount as they mean it.
export const wrongly = (text, sources) => unsupported(text, sources) || misread(text, sources);

// A post is written from facts too. The same checks hold, and the same clear form. Returns the text to use, or ''.
export function checkPost(text, facts, shop, extra = []) {
  const t = clean(text), lang = guessLang(t) || 'en', all = [...facts, ...extra.map((body, i) => ({ id: `idea${i}`, topic: '', body }))].map((f) => clearFact(f, shop));
  if (!t || t.length > 1000) return '';
  const c = clearAnswer(t, lang, all);
  return c.bad || wrongly(c.text.replaceAll(shop.name, ' '), all.map(sourceOf)) ? '' : showAnswer(c.text, lang, c.known);
}

// The full check on one answer. `reply` is what the AI returned. `text` is the answer in the clear form, and `shown` is what the customer sees.
export function checkAnswer(reply, all, shop = {}, lang = reply?.language) {
  const shopName = typeof shop === 'string' ? shop : shop.name || '', facts = all.map((f) => (f.clear === true ? f : clearFact(f, typeof shop === 'string' ? {} : shop)));
  if (!reply || typeof reply.answer !== 'string' || !Array.isArray(reply.fact_ids)) return { ok: false, why: 'the AI reply had the wrong shape' };
  let text = clean(reply.answer);
  if (!text) return { ok: false, why: 'the answer was empty' };
  if (text.length > 1500) return { ok: false, why: 'the answer was too long' };
  const used = [...new Set(reply.fact_ids)].map((id) => facts.find((f) => `fact_${f.id}` === id));
  if (!used.length) return { ok: false, why: 'no fact was named' };
  if (used.some((f) => !f)) return { ok: false, why: 'it named a fact that does not exist' };
  if (/fact_\d+|visitor_question|shop_facts/i.test(text)) return { ok: false, why: 'it repeated its own instructions' };
  const c = clearAnswer(text, String(lang || '').slice(0, 2), used);
  if (c.bad) return { ok: false, why: c.bad };
  text = c.text;
  // The shop's name is taken out first, so "Cafe 21" does not count as a number.
  const plain = shopName ? text.replaceAll(shopName, ' ') : text, sources = used.map(sourceOf);
  const bad = wrongly(plain, sources);
  return bad ? { ok: false, why: bad } : { ok: true, text, shown: showAnswer(text, String(lang || '').slice(0, 2), c.known), used };
}
