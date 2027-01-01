// Checks an AI answer against the facts it says it used. Plain code, not AI, so it can't be talked round.
// Every number, time, percentage, currency, link, email address, phone number and handle in the answer must stand in those facts.
// It would rather stop a right answer than let a made-up detail through: a stopped answer goes to the shop's owner.
import { once } from './once.js';
import { HIDDEN, claims } from './claims.js';
import { clearAnswer, clearFact, showAnswer } from './clear.js';
import { noVowels, plainDigits } from './digits.js';
import { guessLang } from './lang.js';
import { amounts, dropSame, misread, noSpans, placeNames, spelled } from './meaning.js';
import { even, readTimes } from './clock.js';
import { CURRENCY, fullNumbers, strangeMoney } from './money.js';
import { noOwner, otherThing, whose } from './whose.js';
import { wrongHours } from './hours.js';
import { garbled } from './names.js';
import { dayUnclear } from './shut.js';
import { beenSold, otherReturn, withoutReturn } from './sold.js';
import { besideIt } from './beside.js';
import { mixedTongue, withoutPeople } from './tongue.js';
import { movedPlace, unmet } from './terms.js';
import { withoutOne, wrongCount } from './howmany.js';
import { turnedRound } from './yesno.js';
import { belongs } from './belongs.js';
import { frames } from './frames.js';
import { ownNumber, workedOut } from './sums.js';
import { asOthers, otherPlace, wrongTown } from './places.js';

export { plainDigits };

// Number words, for facts such as "within seven days" and answers such as "fifty birr".
const list = (s, from = 1) => s.split(' ').map((w, i) => [w, from + i]);
const WORDS = new Map([
  ...list('two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty', 2), ['one', 1], ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90], ['hundred', 100], ['thousand', 1000],
  ...list('dos tres cuatro cinco seis siete ocho nueve diez', 2), ['quince', 15], ['veinte', 20], ['treinta', 30], ['cincuenta', 50], ['cien', 100],
  ...list('deux trois quatre cinq six sept huit neuf dix', 2), ['quinze', 15], ['vingt', 20], ['trente', 30], ['cinquante', 50], ['cent', 100],
  ...list('dois três quatro cinco seis sete oito nove dez', 2), ['duas', 2], ['vinte', 20], ['trinta', 30], ['cinquenta', 50], ['cem', 100],
  ...list('zwei drei vier fünf sechs sieben acht neun zehn', 2), ['fünfzehn', 15], ['zwanzig', 20], ['dreißig', 30], ['fünfzig', 50], ['hundert', 100],
  ...list('አንድ ሁለት ሦስት አራት አምስት ስድስት ሰባት ስምንት ዘጠኝ አስር'), ['ሶስት', 3], ['አሥር', 10], ['ሃያ', 20], ['ሠላሳ', 30], ['ሰላሳ', 30], ['ሃምሳ', 50], ['መቶ', 100], ['ሺህ', 1000], ['ሺ', 1000],
  ...list('tokko lama sadii afur shan jaha torba saddeet sagal kudhan'), ['digdama', 20], ['soddoma', 30], ['shantama', 50], ['dhibba', 100], ['kuma', 1000],
  ['አርባ', 40], ['ስልሳ', 60], ['ስድሳ', 60], ['ሰባ', 70], ['ሰማንያ', 80], ['ዘጠና', 90], ['አስራ', 10], ['አሥራ', 10], ['ሽህ', 1000], ['ሀምሳ', 50], ['ሐምሳ', 50], ['ሀያ', 20], ['ሐያ', 20],
  ...list('doce trece catorce', 12), ['cuarenta', 40], ['sesenta', 60], ['setenta', 70], ['ochenta', 80], ['noventa', 90], ['ciento', 100], ...list('doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos', 2).map(([w, v]) => [w, v * 100]), ['mil', 1000],
  ...list('douze treize quatorze', 12), ['seize', 16], ['quarante', 40], ['soixante', 60], ['mille', 1000],
  ...list('doze treze catorze quinze dezesseis dezessete dezoito dezenove', 12), ['quarenta', 40], ['sessenta', 60], ['oitenta', 80], ['cento', 100], ...list('duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos', 2).map(([w, v]) => [w, v * 100]),
  ...list('zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn', 12), ['vierzig', 40], ['sechzig', 60], ['siebzig', 70], ['achtzig', 80], ['neunzig', 90], ['tausend', 1000],
  ...list('واحد اثنان ثلاثة أربعة خمسة ستة سبعة ثمانية تسعة عشرة'), ...['عشر', 'ثلاث', 'أربع', 'خمس', 'ست', 'سبع', 'ثمان', 'تسع'].flatMap((x, i) => [[`${x}ون`, 20 + 10 * i], [`${x}ين`, 20 + 10 * i]]), ['مئة', 100], ['مائة', 100], ['ألف', 1000],
  ...'million millions millón millones milhão milhões millionen ሚሊዮን ሚልዮን miliyoona مليون'.split(' ').map((w) => [w, 1e6]), ['billion', 1e9], ['lakh', 1e5], ['fourty', 40], ['zero', 0], ['dozen', 12], ['ደርዘን', 12], ['darzana', 12], ['docena', 12], ['douzaine', 12], ['dúzia', 12], ['dutzend', 12], ['tokkoo', 1], ['lamaa', 2], ["ja'a", 6], ['ja’a', 6],
  ['digdamii', 20], ['soddomii', 30], ['shantamii', 50], ['afurtama', 40], ['jaatama', 60], ['torbaatama', 70], ['saddeettama', 80], ['sagaltama', 90], ['kudha', 10],
]);
for (const [i, one] of 'ein zwei drei vier fünf sechs sieben acht neun'.split(' ').entries()) for (const [j, ten] of 'zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig'.split(' ').entries()) WORDS.set(`${one}und${ten}`, 20 + 10 * j + i + 1);
// "ከሃምሳ" is "from fifty". "በመቶ" is "percent", and "ለአንድ" is "per", so these two stay out.
for (const [w, v] of [...WORDS]) if (/[\u1200-\u137f]/.test(w) && w !== 'መቶ' && w !== 'አንድ') for (const p of ['በ', 'ከ', 'ለ', 'የ', 'እስከ']) if (!WORDS.has(p + w)) WORDS.set(p + w, v);
const ORDINALS = new Map(list('first second third fourth fifth sixth seventh eighth ninth tenth'));
const EACH = /^(?:kilos?|kg|kiiloo|kiiloogiraama|ኪሎ|ኪሎግራም|met(?:er|re)s?|ሜትር|meetira|lit(?:er|re)|ሊትር|liitira|metro|mètre|litro|litre|quilo|cup|ሲኒ|pair|ጥንድ|pack|packet|ፓኬት|እሽግ|piece|ፍሬ|person|ሰው|nama|night|ሌሊት|አዳር|halkan|noche|nuit|noite|nacht)$/iu;
const JOINERS = new Set(['and', 'y', 'et', 'e', 'und', 'fi']);
// "one hundred and fifty" is 150, and "dhibba lama" (hundred two) is 200. Returns each number with the place of its last word.
const BEFORE = new RegExp(`^(?:guyyaa|torban|${CURRENCY})$`, 'iu');
function wordNumbers(words) {
  const out = [];
  let total = 0, cur = 0, at = -1, last = '', thousands = false;
  const flush = () => { if (at >= 0) out.push({ value: total + cur, first: at, end: endAt }); total = cur = 0; at = -1; last = ''; };
  let endAt = -1;
  words.forEach((w, i) => {
    const v = WORDS.get(w);
    if (v === undefined) { if (!(at >= 0 && JOINERS.has(w) && WORDS.has(words[i + 1]) && (cur || total) >= 20)) flush(); return; }
    if (v < 100) {
      // "Kuma kudha lama" is twelve thousand, and "kuma digdamii shan" twenty-five.
      if (thousands && at >= 0 && v < 10 && endAt === i - 1 && WORDS.get(last) >= 10 && WORDS.get(last) < 100) { total += 1000 * v; endAt = i; last = w; thousands = false; return; }
      thousands = last === 'kuma' && v >= 10;
      if (last === 'dhibba' && v < 10) cur = cur - 100 + 100 * v;
      else if (last === 'kuma') total = total - 1000 + 1000 * v;
      else {
        const low = cur % 100;
        if (at >= 0 && !(low === 0 && (cur || total)) && !((low >= 20 || (low === 10 && /(?:አስራ|አሥራ|kudha)$/.test(last))) && low % 10 === 0 && v < 10)) flush();
        cur += v;
      }
    } else if (v === 100) { if (cur >= 100) flush(); cur = (cur || 1) * 100; } else if (v < 1000) { if (cur) flush(); cur = v; } else if (v === 1000) { total += (cur || 1) * 1000; cur = 0; } else { total = (total + cur || 1) * v; cur = 0; }
    if (at < 0) at = i;
    endAt = i; last = w;
  });
  flush();
  return out;
}
const PERCENT = '(?:%|percent\\b|per cent\\b|por ciento\\b|por cento\\b|pour cent\\b|prozent\\b|በመቶ|ፐርሰንት|dhibbeentaa\\b|في المئة|بالمئة)';
const UNIT = `(?:${PERCENT}|${CURRENCY}|days?|weeks?|months?|years?|hours?|minutes?|días?|dias?|semanas?|meses|horas?|jours?|semaines?|mois|heures?|tage?n?|wochen?|monate?|stunden?|ቀን|ቀናት|ሳምንት|ወር|ሰዓት)`;
const clock = (h, m) => `t${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const either = (h, m) => `amb${h % 12}:${String(m).padStart(2, '0')}`;
const half = (h, letter) => (h % 12) + (letter.toLowerCase() === 'p' ? 12 : 0);
const digitsOf = (s) => s.replace(/\D/g, '');

// Splits a text into what it states: [{ text, any: Set of meanings }]. A fact offers every meaning its number could have.
// An answer has to match one of them, so an answer that says "7 AM" only matches a fact that says 7 AM.
export function numbers(text, asFact = false) {
  const found = [];
  let s = ` ${plainDigits(text).replace(/(?<!\p{L})dhibbeentaa\s+(\d+(?:[.,]\d+)?)/giu, '$1%')} `;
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
  if (asFact && /(?<!\p{L})(?:half|walakkaa|mitad|moitié|hälfte|metade)(?!\p{L})|ግማሽ|نصف/iu.test(s)) add('half', 'p50');
  const low = s.toLowerCase();
  const words = low.match(/ja['’]a(?!\p{L})|[\p{L}\p{M}]+|[^\s\p{L}\p{M}]/gu)?.filter((w) => w !== '-') || [], said = wordNumbers(words);
  if (asFact) {
    for (const x of said) add(words[x.first], 'n' + x.value);
    for (const w of words) if (ORDINALS.has(w)) add(w, 'n' + ORDINALS.get(w));
  } else {
    // In an answer, a number word counts when it stands with a unit, so "the large one" is left alone.
    const unit = new RegExp(`^${UNIT}(?![\\p{L}\\p{M}])`, 'iu'), percent = new RegExp(`^${PERCENT}`, 'iu');
    for (const x of said) {
      // "One kilo is 900 birr" is another way to say "per kilo". src/meaning.js checks that the facts say per what.
      // "Mil gracias" and "mille-feuille" are no numbers.
      if (x.value === 1000 && /^(?:gracias|merci|mercis|feuilles?|grazie|excuses)$/.test(words[x.end + 1] || '')) continue;
      if (x.value === 1 && (EACH.test(words[x.first - 1] || '') || EACH.test(words[x.end + 1] || ''))) continue;
      const next = words.slice(x.end + 1, x.end + 4).filter((w) => !/^[(),:–—"'“”*]$/.test(w)).slice(0, 2).join(' '), text = words.slice(x.first, x.end + 1).join(' ');
      if (x.value < 10 && /^qarshi/i.test(next) && (words[x.end + 2] === '¦' || WORDS.has(words[x.end + 2]))) continue;
      // "Dhibbeentaa kudha shan" is 15%, and "ስድሳ በመቶውን" is 60% of it.
      if (words[x.first - 1] === 'dhibbeentaa' || (percent.test(next) && !/^prozent\p{L}/iu.test(next))) { add(text, `p${x.value}`); continue; }
      if (x.value >= 10 && !unit.test(next)) add(text, 'n' + x.value);
      else if (unit.test(next)) add(text, (percent.test(next) ? 'p' : 'n') + x.value);
      else if (BEFORE.test(words[x.first - 1] || '')) add(text, 'n' + x.value);
    }
  }
  return found;
}
// A phone number may leave out the shop's own country code. It never gets another one, and no digits in front.
const samePhone = (fact, said, plus) => fact === said || (said === `251${fact}` && fact.length === 9) || (!plus && said.length >= 8 && fact.endsWith(said) && fact.length - said.length <= 3);

const LINKS = /(?:[a-z][a-z0-9+.-]*:\/+|www\.)[^\s<>"'“”،؛]+|(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\w.])@\w{3,}|(?<![\w@.-])(?:[\p{L}\p{M}\p{N}-]+\.)+(?:(?:[a-z]{2,24}|[A-Z]{2,24})\b|(?:рф|укр|бел|срб|қаз|онлайн|москва|рус|бг|сайт|مصر|السعودية|امارات|عمان|قطر|中国|한국|भारत)(?!\p{L}))(?:\/[^\s<>"'“”،؛]*)?/giu;
const isLink = (x) => {
  if (/^(?:[a-z][a-z0-9+.-]*:\/+|www\.)|@/i.test(x)) return true;
  const parts = x.split('/')[0].split('.');
  if (parts.length > 1 && parts.every((l) => l.length > 1 && !/^\d+$/.test(l)) && (x.includes('/') || parts.length > 2)) return true;
  if (/\.(?:bank|page|pw|cc|tv|vip|icu|com|net|org|info|biz|io|co|me|app|shop|store|site|online|xyz|top|pro|dev|link|click|live|club|et|ru|cn)(?:\/|$)/i.test(x)) return true;
  const labels = x.split('/')[0].split('.');
  // "a.m." and "e.g." are not websites, and neither is a missing space after a full stop ("days.We").
  return labels.some((l) => l.length > 1) && !/^[A-Z][a-z]/.test(labels.at(-1)) && !labels.every((l) => /^\d+$/.test(l));
};
const links = (s) => (s.replace(/[。｡]/g, '.').match(LINKS) || []).filter(isLink).map((x) => x.toLowerCase().replace(/[.,;:!?)\]።፣؟،]+$/, '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''));

// For mail to customers of shops that are only trying the app out: no link of any kind goes along.
export const withoutLinks = (s, put) => String(s).normalize('NFKC').replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/[。｡]/g, '.').replace(LINKS, (x) => (isLink(x) ? put : x)).replace(HIDDEN, put);

export function clean(text) {
  return noVowels(String(text || '')).replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/\*\*|__|`/g, '').replace(/^#+\s*/gm, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

// Returns '' when the text holds only details that stand in the sources, or the reason it does not.
export const unsupported = (text, sources, more) => reader(sources, more)(text);
// Reads the sources once, for checking many texts against them.
// `more` holds hours that the facts leave open in a way that has only one sensible meaning, such as 5 PM for "open 9 to 5".
export function reader(sources, more = []) {
  // No price or phone number is 200 letters or digits long. Such a run only takes time to read.
  const src = fullNumbers(plainDigits(sources.join('\n'))).replace(/[a-z0-9]{200,}/gi, ' ');
  const cash = cashOf(src), have = new Set([...numbers(src, true).flatMap((n) => [...n.any]), ...more.flatMap((m) => [clock(Math.floor(m / 60), m % 60)])]), phones = [...have].filter((v) => v.startsWith('tel')).map((v) => v.slice(3)), linkText = links(src);
  return (text) => stands(dropSame(text, src), src, have, phones, linkText, cash);
}
// The numbers of the facts that are no time of day and no length of time. Only these can be a price.
function cashOf(src) { const s = even(src).replace(/(?<![\d.,:])\d{1,2}(?::\d{2})?\s*(?:[ap]\.?m\b\.?|uhr\b)/giu, ' ¦ '), t = readTimes(s).reduceRight((a, x) => `${a.slice(0, x.at)} ¦ ${a.slice(x.end)}`, s); return new Set([...amounts(src).filter((x) => x.kind === 'm').map((x) => x.v), ...numbers(noSpans(t), true).flatMap((n) => [...n.any]).filter((v) => v[0] === 'n').map((v) => Number(v.slice(1)))]); }
// The word beside the name of some money has to be a number of the facts, or a word that is no number. So "fifty" in any language, "1OO",
// "a dozen birr" and "7 lakh birr" are stopped, though no list of number words holds them all.
const PLAIN = new Set("us american ameerikaa ameerikaatiin estadounidenses americanos américains amerikanische amerikanischen አሜሪካ የአሜሪካ በአሜሪካ أمريكي الأمريكي no as both not your our yes any some sorry harkaa harkaan callaa callaan ni keenya kaffaltiin itoophiyaa በኢትዮጵያ cbe ሲቢኢ በcbe በሲቢኢ ይቅርታ አዎ የምንቀበለው ብቻ birrii in with by pay pays paid accept accepts take takes use ethiopian and or the per only local cash price prices is are en con y o efectivo aceptamos precios precio em ou de preços preço prix ou bar mit und oder preise preis የኢትዮጵያ ኢትዮጵያ በጥሬ ጥሬ ክፍያ ዋጋ ዋጋው ዋጋዎች itoophiyaa kaffaltii gatiin gatii maallaqa fi dha dhaan dhaani irraa hanga kan ta'a بال أو".split(' '));
// "Qarshii" is birr, and also the word for money: "qarshii callaa" is cash. No amount belongs to it when a word for paying stands behind it and no
// number word stands beside it, also none that this code only half knows.
const OM_NUMBER = /^(?:tokko|lama|sadi|afur|shan|jaha|ja'a|torba|saddee|sagal|kudh|digdam|soddom|jaatam|dhibb|kum|miliy|biliy|walakk|darzan|cimdi|heddu|muraas|\d)/iu, OM_PAY = /^\s+(?:callaa\p{L}*|harkaa\p{L}*|harkatti|qabatam\p{L}*|kaffal\p{L}*|kennu\p{L}*|kennit\p{L}*|deebi\p{L}*|deebis\p{L}*|fudha\p{L}*|erg\p{L}*|dabars\p{L}*|keessan\p{L}*|isaanii\p{L}*)(?!\p{L})/iu;
const nearWords = (s) => s.toLowerCase().match(/[\p{L}\p{N}'’]+/gu) || [], isNumber = (w) => OM_NUMBER.test(w) || WORDS.has(w) || /\d/.test(w);
const asMoney = (line, rest) => OM_PAY.test(rest) && !isNumber(nearWords(line).at(-1) || '') && !nearWords(rest).slice(0, 2).some(isNumber);
const MONEYS = new RegExp(CURRENCY, 'giu');
function loose(body, src, cash) {
  const words = (s) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}'’.,\p{Extended_Pictographic}]+/gu) || [], known = new Set(words(src).map((w) => w.replace(/^[.,]+|[.,]+$/g, ''))), fine = (w) => !w || /^(?:[\u1200-\u135a]{0,4}|[بل]ـ?)[\d.,]+$/.test(w) || WORDS.has(w) || PLAIN.has(w) || known.has(w) || new RegExp(`^${CURRENCY}`, 'iu').test(w);
  for (const m of body.matchAll(MONEYS)) {
    const at = m.index, end = at + m[0].length, line = body.slice(body.lastIndexOf('\n', at - 1) + 1, at), stem = /[\u1200-\u135a]*$/.exec(line)[0];
    if (m[0] === 'ብር' && (/^[\u1200-\u135a]/.test(body.slice(end)) || /[ክግ]$/.test(stem))) continue;
    if (stem.length > 1 && !['ባለ', 'እና', 'ስለ', 'በየ', 'ወይም'].includes(stem) && !WORDS.has(stem) && !known.has(`${stem}ብር`)) return m[0];
    // "በብር" is "in birr", and "የብር ቀለበት" is a ring of silver.
    if (stem === 'በ' || (stem === 'የ' && /^\s+[\u1200-\u135a]/.test(body.slice(end)) && !/\d\s*$/.test(line.slice(0, line.length - 1)))) continue;
    if (/^qarshi/i.test(m[0]) && asMoney(line, body.slice(end))) continue;
    const before = words(line.slice(0, line.length - stem.length)).at(-1)?.replace(/^[.,]+|[.,]+$/g, '') || '', after = words(body.slice(end).split('\n')[0])[0]?.replace(/^[.,]+|[.,]+$/g, '') || '';
    // "7 hundred birr": the number in front belongs to the word.
    // A comma, a dot or a bracket in between: the word before belongs to something else.
    if (!WORDS.has(before) && /[,፣،:;!?።—–(][\s"'“]*$/.test(line.slice(0, line.length - stem.length))) continue;
    if (/^\d[\d.,]*\p{L}{0,4}$/u.test(after) || (/^qarshi/i.test(m[0]) && WORDS.has(after))) continue;
    if (before && src.toLowerCase().includes((line.slice(line.toLowerCase().lastIndexOf(before)) + m[0]).toLowerCase())) continue;
    // "You pay the rest of the money when it arrives": here it is a word for money, and no number belongs to it.
    if (/^(?:ቀሪው|ቀሪውን|የቀረውን|ቅድሚያ|ሙሉ|ሙሉውን|hafe|hafaa|dursaa|guutuu)$/.test(before) || (/^qarshii/i.test(m[0]) && /^(?:dursaa|hafe|hafaa|keessan)/.test(after))) continue;
    if (!fine(before)) return `${before} ${m[0]}`;
    const low = WORDS.get(before), two = words(line.slice(0, line.length - stem.length)).at(-2) || ''; if (low < 10 && !cash.has(low) && !WORDS.has(two)) return `${before} ${m[0]}`;
    if (WORDS.has(before) && WORDS.get(before) >= 100) { const n = /([\d.,]+)\s*-?\s*\S+\s*$/.exec(line); if (n && !src.includes(`${n[1]} ${before}`)) return `${n[1]} ${before} ${m[0]}`; }
    if (/^(?:qarshii|etb|usd|eur|\p{Sc})$/iu.test(m[0]) && !/\d/.test(before) && !fine(after)) return `${m[0]} ${after}`;
  }
  // "Nine one one two" is a phone number in words.
  for (const r of body.toLowerCase().match(/[\p{L}\p{M}'’]+(?:[\s,-]+[\p{L}\p{M}'’]+){3,}/gu) || []) { let run = ''; for (const w of [...r.split(/[\s,-]+/), '']) { const v = WORDS.get(w); if (v !== undefined && v < 10) { run += v; continue; } if (run.length > 3 && !src.replace(/\D/g, '').includes(run)) return run; run = ''; } }
  // "40 x 60" is "40×60". A bare "x2" behind a price would double it.
  const even = (s) => s.toLowerCase().replace(/(\d)\s*(?:(?:cm|mm|sm|m|meetira|ሜትር|ሳ\.?ሜ|ሴ\.?ሜ)\.?\s*(?:[x×]|በ)|[x×])\s*(?=\d)/g, '$1x').replace(/[x×]\s*(?=\d)/g, 'x').replace(/minus\s*|−\s*/g, '−'), all = even(src);
  for (const m of even(body).matchAll(/(?:\d[\d.,]*)?(?<!\p{L})x\d[\d.,]*\d|(?:\d[\d.,]*)?(?<!\p{L})x\d|−\d[\d.,]*/gu)) if (!all.includes(m[0])) return m[0];
  return '';
}
// "1 cup of tea is 15 birr" says what "a cup of tea is 15 birr" says. A length of time is something else, unless the price is for it.
const TIMES = /^(?:min|hour|day|week|month|year|night|ደቂቃ|ሰዓ|ሰአ|ቀን|ሳምን|ወር|ዓመ|አመ|አዳር|ሌሊ|ለሊ)/iu;
const oneOf = (w, src) => { const s = src.toLowerCase(), k = w.toLowerCase(); return TIMES.test(k) ? /^(?:night|አዳር|ሌሊ|ለሊ)/.test(k) && amounts(src).some((x) => x.unit === 'night') : s.includes(k.slice(0, Math.max(3, k.length - 2))); };
function stands(text, src, have, phones, linkText, cash) {
  let body = fullNumbers(plainDigits(String(text)));
  const marks = (body.match(/^\s*\d{1,2}[.)]\s+/gm) || []).map((x) => parseInt(x, 10));
  if (marks.length > 1 && marks.every((n, i) => n === i + 1)) body = body.replace(/^\s*\d{1,2}[.)]\s+/gm, '');
  for (const l of links(body)) if (!linkText.some((x) => x === l || x.startsWith(l + '/'))) return `link or address not in the facts: ${l}`;
  // "(555) 010-2030" of "+1 (555) 010-2030", in any way of writing it.
  body = body.replace(/(?<![\d+][\d\s().-]*)\(?\d[\d\s().-]{5,}\d(?!\d)/g, (x) => { const d = digitsOf(x); return d.length >= 7 && phones.some((p) => p.endsWith(d) && p.length - d.length <= 3) ? ' ¦ ' : x; });
  body = body.replace(/(?<![\d.,:/%\p{L}])([በለ]?)1 (\p{L}{3,})/gu, (all, p, w) => (oneOf(w, src) ? ` ¦ ${w}` : all));
  body = body.replace(/(?<![\d.,:/%\p{L}])(?:1|one) (minute|hour|day|week|month|year)(?!\p{L})/giu, (all, w) => (spelled([src]).has(w.toLowerCase()) ? ` ¦ ${w}` : all));
  // "Boorsaa 1 qarshii 1,250": one bag. src/howmany.js looks whether the fact gives the price for one.
  body = body.replace(/(?<=(?<!\p{L})(?!(?:guyyaa|torban|ji'a|waggaa|sa'aatii|daqiiqaa|halkan|lakkoofsa|darbii)\s)[\p{L}']{3,}\s)1(?=\s+(?:qarshii|birrii)\s+\d)/giu, ' ¦ ');
  for (const n of numbers(body.replace(LINKS, (x) => (isLink(x) ? ' ¦ ' : x)))) {
    if ([...n.any].some((v) => have.has(v) || (v.startsWith('tel') && phones.some((p) => samePhone(p, v.slice(3), n.text.includes('+')))))) continue;
    return `number not in the facts: ${n.text}`;
  }
  for (const x of amounts(body)) if (x.kind === 'm' && !cash.has(x.v)) return `not a price in the facts: ${x.v}`;
  const alone = loose(body, src, cash); if (alone) return `money that is no number of the facts: ${alone}`;
  const money = strangeMoney(body, src);
  return money ? `currency not in the facts: ${money}` : '';
}

// The words of a fact that an answer may lean on. A subject that is a customer's question says nothing by itself: "Is it 500 birr?"
// The same string for the same fact: what is kept about it (src/once.js) is then found at once, and not by reading the whole text again.
const kept = new WeakMap(), sourceOf = (f) => { const k = kept.get(f); if (k && k.topic === f.topic && k.body === f.body) return k.text; const text = /[?？፧؟]/.test(f.topic) ? f.body : `${f.topic}\n${f.body}`; kept.set(f, { topic: f.topic, body: f.body, text }); return text; };
const meant = once((s) => placeNames(fullNumbers(s)));
// For posts: the text says nothing that these sources don't say, and says each amount as they mean it.
export const wrongly = (text, sources, more, near = sources, lang = undefined, asked = '') => unsupported(withoutOne(text, sources), sources, more) || claims(text, sources.join('\n')) || misread(meant(text), sources.map(meant)) || wrongCount(meant(text), sources.map(meant)) || whose(meant(asOthers(text, asked, near.join('\n'), lang || guessLang(text))), near.map(meant), lang, asked) || wrongHours(text, near, asked);

// A post is written from facts too. The same checks hold, and the same clear form. Returns the text to use, or ''.
export function checkPost(text, facts, shop, extra = []) {
  const t = clean(text), lang = guessLang(t) || 'en', all = [...facts, ...extra.map((body, i) => ({ id: `idea${i}`, topic: '', body }))].map((f) => clearFact(f, shop));
  if (!t || t.length > 1000) return '';
  const c = clearAnswer(t, lang, all);
  return c.bad || wrongly((c.check || c.text).replaceAll(shop.name, ' '), all.map(sourceOf), all.flatMap((f) => f.may)) ? '' : showAnswer(c.text, lang, c.known);
}

// The full check on one answer. `reply` is what the AI returned. `text` is the answer in the clear form, and `shown` is what the customer sees.
// `asked` is the visitor's question, for the check of names and places. A checked answer also says which kind of fault stopped it.
// Afaan Oromo puts small endings on a unit: "kiiloodhaaf" is "for a kilo", and "liitirri tokko" is "one litre". The checks below know the bare word.
const BARE_UNIT = /(?<!\p{L})(kiiloo|liitira|giraama|meetira)(?:n|ni|nis|f|fi|tti|dhaaf|dhaan|dhaa|dhas|dhuma|n isaa)(?!\p{L})/giu, LITRE = /(?<!\p{L})liitir(?:ri|ii|iin|iif|aaf)(?!\p{L})/giu;
const bareUnits = (s) => (/kiiloo|liitir|giraam|meetir/iu.test(s) ? s.replace(LITRE, 'liitira').replace(BARE_UNIT, '$1') : s);
export function checkAnswer(reply, all, shop = {}, lang = reply?.language, asked0 = '') {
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
  const said = bareUnits(c.check || text), sources = used.map(sourceOf), every = facts.map(sourceOf), whole = every.join('\n'), bare = withoutPeople(shopName ? said.replaceAll(shopName, ' ') : said, String(lang || '').slice(0, 2), sources.join('\n'));
  // A sum that plain code did itself, and the visitor's own number beside a limit, are looked at in the form that the facts have.
  const sum = workedOut(bare, sources, every, asked0, String(lang || '').slice(0, 2)), own = ownNumber(sum.text, sources, sum.asked), plain = own.text, asked = own.asked;
  const bad = wrongly(plain, sources, used.flatMap((f) => f.may || []), every, String(lang || '').slice(0, 2) || undefined, asked);
  // An answer may name the wrong fact, so what is turned round is held against all facts too.
  const odd = bad || turnedRound(plain, sources, every, asked) || (used.length < facts.length && turnedRound(plain, every, every, asked)) || garbled(plain, sources, every, asked) || mixedTongue(plain, String(lang || '').slice(0, 2) || guessLang(plain), whole, asked) || otherPlace(asked, plain, whole) || wrongTown(asked, plain, sources) || otherThing(asked, plain, every) || noOwner(plain, every) || beenSold(plain, sources) || withoutReturn(plain, sources) || otherReturn(plain, every) || movedPlace(plain, every) || unmet(asked, plain, sources) || besideIt(asked, plain, sources, clean(reply.missing || '')) || dayUnclear(asked, plain, sources.join('\n')) || belongs(plain, sources, every, asked) || frames(plain, every, asked);
  return odd ? { ok: false, why: odd } : { ok: true, text, shown: showAnswer(text, String(lang || '').slice(0, 2), c.known), used };
}
