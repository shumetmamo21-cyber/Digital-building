// Plain code does the sum itself. "Three kilos of berbere come to 1,800 birr" names two numbers that stand in no fact, and it is right: the visitor asked for
// three kilos, and one costs 600 birr. Such an answer is looked at with "a kilo" and "600 birr" in their place, by every check there is. It happens only when
//   - the number of pieces, kilos, days or people is the visitor's own, and the fact gives the price for exactly one of them,
//   - the sum is right to the birr,
//   - no discount, bulk price, smallest or largest amount in the facts can change it.
// A total is taken out when it is exactly the sum of the prices before it. And the visitor's own number ("At 12 he can only rent with a parent") may be said
// again when a limit of the facts is there to decide it, and the answer stands on the right side of that limit. All else stays as it is, and is stopped.
import { inside, partsOfAll } from './frames.js';
import { gist } from './gist.js';
import { NUM, OM } from './howmany.js';
import { NOT } from './belongs.js';

const { numsIn, isThing, service, money } = inside, re = (s, f = 'iu') => new RegExp(s, f), W = '(?<![\\p{Script=Latin}\\p{Script=Arabic}\\p{M}\\d.,])', E = '(?![\\p{L}\\p{M}])';
const WORD = [...NUM.keys()].sort((a, b) => b.length - a.length).join('|'), OM_WORD = [...OM.keys()].sort((a, b) => b.length - a.length).join('|');
const val = (x) => (/^\d/.test(x) ? Number(x.replace(/,/g, '')) : NUM.get(x.toLowerCase()) ?? OM.get(x.toLowerCase()) ?? OM.get(x.toLowerCase().replace(/(?:iif|oof|aaf|f|n|tti)$/, '')) ?? NaN);
// The units that something is paid by: how they are written behind a number, before one (Afaan Oromo), and how "for one" is said.
const UNITS = Object.entries({
  kilo: ['kilos?|kgs?|kilograms?|kilogramos?|quilos?|ኪሎ\\p{L}*|كيلو', 'kiiloo|kg'], gram: ['grams?|gr?|gramos?|grammes?|gramm|ግራም\\p{L}*|جرام|غرام', 'giraama'], litre: ['lit(?:er|re|ro)s?|ሊትር\\p{L}*|لتر', 'liitira'],
  day: ['days?|d[ií]as?|jours?|tage?n?|ቀን\\p{L}*|ቀናት|يوم|أيام|ken', 'guyyaa'], hour: ['hours?|hrs?|horas?|heures?|stunden?|ሰዓት\\p{L}*|ساعة|ساعات', "sa'aatii|sa'aa"], night: ['nights?|noches?|nuits?|noites?|nächte?|ሌሊት\\p{L}*|አዳር\\p{L}*|ليلة|ليال', 'halkan'],
  week: ['weeks?|semanas?|semaines?|wochen?|ሳምንት\\p{L}*|أسبوع|أسابيع', 'torban'], month: ['months?|mes(?:es)?|mois|m[êe]s|monate?n?|ወር\\p{L}*|شهر|أشهر', "ji'a"],
  person: ['people|persons?|guests?|personas?|personnes?|pessoas?|personen|ሰው\\p{L}*|ሰዎች\\p{L}*|أشخاص|شخص', 'nama'], page: ['pages?|páginas?|seiten?|ገጽ\\p{L}*|صفحة|صفحات', 'fuula'], metre: ['met(?:er|re|ro)s?|mètres?|ሜትር\\p{L}*|متر|أمتار', 'meetira'],
}).map(([k, [a, b]]) => ({ k, behind: re(`${W}(\\d[\\d,]*(?:\\.\\d+)?|${WORD})[ -]?(?:${a})${E}`, 'giu'), before: re(`(?<![\\p{L}\\d])(?:${b}) (\\d+|(?:${OM_WORD})(?:iif|oof|aaf|f|n|tti)?|\\d+f)(?![\\p{L}\\d:])`, 'giu'),
  one: re(`(?<![\\p{L}\\d])(?:an?|per|each|every|the|one|1|por|cada|al|ao|par|le|la|pro|der|das|die|einen?|un|una|une|um|uma) ?(?:${a})${E}|(?<![\\p{L}\\d])(?:በ|ለአንድ |ለ1 |በአንድ |የአንድ |ለእያንዳንዱ |አንዱ? |ተጨማሪ )(?:${a})|(?:لل|بال|في ال|لكل )(?:${a})|(?<![\\p{L}\\d])(?:${b})(?:tti|itti| tokko\\p{L}*| 1(?!\\d))`) }));
const BULK = /%|percent|በመቶ|discount|ቅናሽ|hir'ina|cheaper|reduc|rabat|descuento|remise|desconto|خصم|half price/iu, LEAST = re(`${W}(?:at least|minimum|min\\.?|no less than|yoo xiqqaate|al menos|au moins|pelo menos|mindestens)${E}|ቢያንስ|على الأقل`), MOST = re(`${W}(?:at most|maximum|max\\.?|up to|no more than|hanga|hasta|jusqu'à|até|höchstens|bis zu)${E}|ቢበዛ|እስከ|حتى`), FROM = re(`${W}(?:from|over|above|more than|or more|starts?|ab|desde|à partir|a partir|über|ol|irraa|caal\\p{L}*)${E}|ጀምሮ|በላይ|ከ|من|أكثر`), TOTAL = re(`${W}(?:total|in all|altogether|together|sum|comes? to|so that(?:'s| is)|walumaa\\p{L}*|ida'ama\\p{L}*|en total|au total|ao todo|no total|insgesamt|zusammen|macht)${E}|በአጠቃላይ|ጠቅላላ|ድምር|በድምሩ|ሲደመር|የ?ሁሉም|المجموع|الإجمالي|إجمالي`);
// "ወርቁ 72,500 ብር" for five grams: for one of it that is "በግራም 14,500 ብር".
const SAID = { kilo: ['a kilo', 'በኪሎ', 'kiiloo tokkotti', 'por kilo', 'par kilo', 'por quilo', 'pro Kilo', 'للكيلو'], gram: ['a gram', 'በግራም', 'giraama tokkotti', 'por gramo', 'par gramme', 'por grama', 'pro Gramm', 'للجرام'], litre: ['a litre', 'በሊትር', 'liitira tokkotti', 'por litro', 'par litre', 'por litro', 'pro Liter', 'للتر'], day: ['a day', 'በቀን', 'guyyaa tokkotti', 'por día', 'par jour', 'por dia', 'pro Tag', 'في اليوم'], hour: ['an hour', 'በሰዓት', "sa'aatii tokkotti", 'por hora', 'par heure', 'por hora', 'pro Stunde', 'في الساعة'], night: ['a night', 'በአዳር', 'halkan tokkotti', 'por noche', 'par nuit', 'por noite', 'pro Nacht', 'لليلة'], week: ['a week', 'በሳምንት', 'torbanitti', 'por semana', 'par semaine', 'por semana', 'pro Woche', 'في الأسبوع'], month: ['a month', 'በወር', "ji'atti", 'por mes', 'par mois', 'por mês', 'pro Monat', 'في الشهر'], person: ['per person', 'ለአንድ ሰው', 'nama tokkoof', 'por persona', 'par personne', 'por pessoa', 'pro Person', 'للشخص'], page: ['a page', 'በገጽ', 'fuula tokkotti', 'por página', 'par page', 'por página', 'pro Seite', 'للصفحة'], metre: ['a metre', 'በሜትር', 'meetira tokkotti', 'por metro', 'par mètre', 'por metro', 'pro Meter', 'للمتر'] }, LANGS = ['en', 'am', 'om', 'es', 'fr', 'pt', 'de', 'ar'];
const show = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// "Three kilos of coffee" and "three bags of coffee" are no three coffees.
const PACK = re(`${W}(?:bags?|box(?:es)?|packs?|packets?|sacks?|trays?|bottles?|jars?|dozens?|cartons?|crates?|sets?|pairs?|baag\\p{L}*|saanduqa|qaruuraa|bolsas?|cajas?|paquetes?|botellas?|sacs?|boîtes?|bouteilles?|sacos?|caixas?|garrafas?|beutel|kisten?|flaschen?|säcke?)${E}|ከረጢት|ሳጥን|ካርቶን|ፓኬት|ጠርሙስ|ደርዘን|ጆንያ|ጥንድ|كيس|أكياس|صندوق|علبة|زجاجة`);
const measured = (s) => UNITS.some((u) => { u.behind.lastIndex = 0; const m = u.behind.exec(s); u.behind.lastIndex = 0; return m?.index === 0; });
// What the visitor asked for, with its number: { n, unit } or { n, things }.
function wanted(asked) {
  const out = []; for (const u of UNITS) { for (const m of [...asked.matchAll(u.behind), ...asked.matchAll(u.before)]) out.push({ n: val(m[1].replace(/^(\d+)f$/, '$1')), unit: u }); }
  for (const m of asked.matchAll(re(`${W}(\\d{1,4}|${WORD})\\s+((?:[\\p{L}'’-]+\\s*){1,3})`, 'giu'))) { const things = [...gist(m[2]).keys()].filter((x) => isThing(x) && !service(x)); if (things.length && !measured(m[0]) && !PACK.test(m[2])) out.push({ n: val(m[1]), things }); }
  for (const m of asked.matchAll(re(`([\\p{L}'’-]{3,})\\s+(\\d{1,4}|${OM_WORD})(?![\\p{L}\\d:])`, 'giu'))) { const things = [...gist(m[1]).keys()].filter((x) => isThing(x) && !service(x)); if (things.length) out.push({ n: val(m[2]), things }); }
  return out.filter((x) => x.n > 1 && x.n < 10000);
}
const price = (p) => Math.min(...p.q.filter(money).map((x) => Number(x.slice(1))));
// Nothing in the facts says another price for so many. Parts that speak of another thing by name do not count.
function certain(n, unit, part, parts) {
  const mine = [...part.main].filter((x) => isThing(x));
  return parts.every((p) => {
    const its = [...p.main].filter((x) => isThing(x)), same = !its.length || p.fact === part.fact && p.line === part.line || its.some((x) => mine.includes(x)); if (!same) return true;
    if (p === part) return !BULK.test(p.text) && !FROM.test(p.text.replace(/በ\p{L}+|ከነ\p{L}*/gu, ' ')) && !MOST.test(p.text) && !LEAST.test(p.text) && !p.hard;
    const at = []; for (const u of unit ? [unit] : []) for (const m of [...p.text.matchAll(u.behind), ...p.text.matchAll(u.before)]) at.push(val(m[1]));
    const k = at.find((x) => x > 1);
    // "80 birr an hour or 400 birr a day": for six hours the day costs less, so nobody knows which of them the shop takes.
    if (unit && LENGTH[unit.k] && p.q.some(money) && UNITS.some((u) => LENGTH[u.k] > LENGTH[unit.k] && u.one.test(p.text)) && n * price(part) >= price(p)) return false;
    if (k === undefined) return !BULK.test(p.text) && !(unit ? false : p.hard && p.q.some(money)) ;
    return LEAST.test(p.text) ? n >= k : MOST.test(p.text) ? n <= k : FROM.test(p.text) ? n < k : false;
  });
}
const PRICE = /(?<![\d.,:])(\d[\d,.]*\d|\d)(\s*(?:birr|ብር|etb|بر)(?!\p{L}))|((?:qarshii|etb)\s*)(\d[\d,.]*\d|\d)(?![\d:])/giu;
const number = (s) => Number(/^\d{1,3}(?:\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s.replace(/,/g, ''));
// The answer as it would be for one of each, or the answer itself when there is nothing to work out.
export function workedOut(answer, sources, all, asked, lang = 'en') {
  const as = (text, q = asked) => ({ text, asked: q });
  if (!asked || !/\d/.test(answer) || !(/\d/.test(asked) || re(`${W}(?:${WORD}|${OM_WORD})${E}`).test(asked) || TOTAL.test(answer))) return as(answer);
  const want = wanted(asked); if (!want.length && !TOTAL.test(answer)) return as(answer);
  const parts = partsOfAll(sources), every = partsOfAll(all), have = new Set(parts.flatMap((p) => numsIn(p.text)).map(Number)); let text = answer, q = asked; const done = [];
  const prices = [...answer.matchAll(PRICE)].map((m) => ({ v: number(m[1] || m[4]), at: m.index + (m[3] || '').length, raw: m[1] || m[4] })), strange = prices.filter((p) => !have.has(p.v)), put = [];
  const extra = (w) => { const out = [w]; // "For the two others": people above the number that the price is for.
    for (const p of parts) if (w.unit && p.own.has('per extra') && p.q.some(money)) for (const o of parts) if (o.fact === p.fact && MOST.test(o.text)) for (const m of [...o.text.matchAll(w.unit.behind), ...o.text.matchAll(w.unit.before)]) { const k = val(m[1]); if (k < w.n) out.push({ n: w.n - k, unit: w.unit, over: p }); } return out; };
  for (const s of strange) for (const w of want.flatMap(extra)) {
    if (put.some((x) => x.s === s)) break;
    const c = parts.find((p) => p.q.filter(money).length === 1 && Number(p.q.find(money).slice(1)) * w.n === s.v && !p.no && !p.sold && (w.over ? p === w.over : w.unit ? w.unit.one.test(p.text) : w.things.some((x) => p.own.has(x)) && numsIn(p.text).length === 1 && !PACK.test(p.text) && !UNITS.some((u) => u.one.test(p.text))) && (w.over || certain(w.n, w.unit, p, every)));
    if (c) put.push({ s, w, p: c.q.find(money).slice(1) });
  }
  // A total of exactly what stands before it.
  for (const s of strange) if (!put.some((x) => x.s === s)) { const before = prices.filter((p) => p.at < s.at), from = answer.slice(before.at(-1)?.at ?? 0, s.at + 30); if (before.length > 1 && before.length < 6 && before.every((p) => have.has(p.v) || put.some((x) => x.s === p)) && before.reduce((a, p) => a + p.v, 0) === s.v && TOTAL.test(from) && !every.some((p) => BULK.test(p.text) && p.q.every((x) => !money(x)) && ![...p.main].some(isThing))) put.push({ s, total: true }); }
  if ((strange.length && put.length < strange.length) || (put.some((x) => !x.total) && gist(answer).has('include'))) return as(answer);
  const named = (u) => [u.behind, u.before, u.one].some((r) => { r.lastIndex = 0; const k = r.test(answer); r.lastIndex = 0; return k; });
  for (const x of [...put].sort((a, b) => b.s.at - a.s.at)) {
    const unit = !x.total && x.w.unit && !named(x.w.unit) ? SAID[x.w.unit.k][LANGS.indexOf(lang)] || '' : '', rest = text.slice(x.s.at + x.s.raw.length), coin = /^\s*(?:birr|ብር|etb|بر)/iu.exec(rest)?.[0] || '';
    text = `${text.slice(0, x.s.at)}${unit && lang === 'am' ? `${unit} ` : ''}${x.total ? '¦' : show(x.p)}${coin}${unit && lang !== 'am' ? ` ${unit}` : ''}${rest.slice(coin.length)}`; if (!x.total) done.push(x.w); }
  // A total says no price of its own, so its "birr" goes too.
  text = text.replace(/(?:qarshii|etb)\s*¦|¦\s*(?:birr|ብር|etb|بر)(?!\p{L})/giu, ' ');
  for (const w of done) { text = single(text, w); q = single(q, w, 'one'); }
  return as(text, q);
}
// "Three kilos" becomes "one kilo", and "fünf Hemden" loses its number.
function single(text, w, one = '1') {
  const is = (x) => val(x.replace(/^(\d+)f$/, '$1')) === w.n;
  if (w.unit) return text.replace(w.unit.behind, (m, x) => (is(x) ? m.replace(x, /[\u1200-\u137f]/.test(m) ? 'አንድ' : one) : m)).replace(w.unit.before, (m, x) => (is(x) ? `${m.slice(0, -x.length)}tokko${/f$/.test(x) ? 'of' : ''}` : m));
  return text.replace(re(`${W}(\\d{1,4}|${WORD})(?=\\s+[\\p{L}])`, 'giu'), (m, x) => (is(x) ? ' ' : m)).replace(re(`(?<=[\\p{L}'’-]{3,}\\s)(\\d{1,4}|${OM_WORD})(?![\\p{L}\\d:])`, 'giu'), (m, x) => (is(x) ? ' ' : m));
}

// ---- The visitor's own number, said again beside a limit that decides it.
const LENGTH = { hour: 1, day: 24, night: 24, week: 168, month: 720 }, UNDER = re(`${W}(?:under|below|less than|younger than|before|up to|within|at most|until|gadi|hanga|keessatti|menos de|hasta|moins de|jusqu'à|até|unter|bis|innerhalb)${E}|በታች|እስከ|ውስጥ|أقل|حتى|خلال`), OVER = re(`${W}(?:over|above|more than|older than|from|at least|ol|caal\\p{L}*|irraa|más de|desde|a partir|plus de|à partir|mais de|ab|über|mindestens)${E}|በላይ|ጀምሮ|ቢያንስ|أكثر|على الأقل|من`);
export function ownNumber(answer, sources, asked) {
  const as = { text: answer, asked }; if (!asked || !/\d/.test(asked) || !/\d/.test(answer)) return as;
  const parts = partsOfAll(sources), have = new Set(parts.flatMap((p) => numsIn(p.text)).map(Number)); let text = answer, q = asked;
  const own = []; for (const u of UNITS) for (const m of [...asked.matchAll(u.behind), ...asked.matchAll(u.before)]) own.push({ n: val(m[1]), u });
  const age = /(?<!\p{L})(?:son|daughter|child|kid|he|she|i am|i'm|hij[oa]|fils|fille|filh[oa]|sohn|tochter|mucaa\p{L}*|ilma\p{L}*|intala\p{L}*)(?: \p{L}+)?(?: is| a| ist| tem)? (\d{1,2})(?![\d:.,%]|\s*(?:birr|kg|kilo))|(?:ልጄ|ልጅ\p{L}*) (\d{1,2})(?!\s*(?:ኪሎ|ብር|ሰዓት))/iu.exec(asked); if (age) own.push({ n: Number(age[1] || age[2]), age: true });
  for (const o of own) {
    if (!(o.n > 0) || (o.age ? have.has(o.n) : parts.some((p) => [...p.text.matchAll(o.u.behind), ...p.text.matchAll(o.u.before)].some((m) => val(m[1]) === o.n)))) continue;
    // Each part of the facts with a limit of this kind: the numbers of it, and whether the visitor's number keeps to it.
    const limits = []; for (const p of parts) {
      let at = []; if (o.age) at = p.q.some((q) => q[0] === 'g') ? p.q.filter((q) => q[0] === 'g').map((q) => Number(q.slice(1))) : /(?<!\p{L})(?:children|child|kids?|ijooll\p{L}*|niños|enfants|crianças|kinder)(?!\p{L})|ልጆች/iu.test(p.text) ? numsIn(p.text).filter((x) => x < 30).map(Number) : [];
      else for (const u of UNITS) if (u === o.u || (LENGTH[u.k] && LENGTH[o.u.k])) for (const m of [...p.text.matchAll(u.behind), ...p.text.matchAll(u.before)]) at.push(val(m[1]) * (u === o.u ? 1 : LENGTH[u.k] / LENGTH[o.u.k]));
      const range = o.age || !o.u ? null : /(\d+)\s*(?:to|-|–|a|à|bis|hanga|እስከ)\s*(\d+)/u.exec(p.text); if (range && at.includes(Number(range[2]))) limits.push({ p, ok: o.n >= Number(range[1]) && o.n <= Number(range[2]), range: true });
      else if (at.length === 1) { const u = UNDER.test(p.text), v = OVER.test(p.text); if (u !== v) limits.push({ p, ok: u ? o.n <= at[0] : o.n >= at[0] }); else if (!u) return as; } }
    if (!limits.length) continue;
    const say = o.age ? [new RegExp(`(?<![\\d.,:])${o.n}(?![\\d:%]|[.,]\\d|\\s*(?:birr|ብር|kg|kilo|[ap]m))`, 'giu')] : [o.u.behind, o.u.before], lines = text.split(/(?<=[.!?።؟])\s+/); let fine = true;
    // "From 12 years on they can" makes a limit of the visitor's number, and no fact has that one.
    const LIM = re(`(?:${W}(?:under|below|over|above|from|until|up to|within|before|at least|at most|older than|younger than|hanga|desde|hasta|dès|jusqu'à|até|ab|bis|unter|über) (?:the age of )?|ከ|እስከ)${o.n}(?!\\d)|(?<!\\d)${o.n}(?: \\p{L}+)? (?:on|and (?:up|over|older|under)|or (?:more|older|less|younger)|በላይ|በታች|ጀምሮ|ol|gadi)${E}`); if (LIM.test(answer)) return as;
    const next = lines.map((l) => { let hit = false; const r = o.age ? l.replace(say[0], () => { hit = true; return ' '; }) : say.reduce((t, x) => t.replace(x, (m, n) => (val(n) === o.n ? ((hit = true), ' ') : m)), l); if (!hit) return l;
      const good = limits.filter((x) => x.ok), range = limits.some((x) => x.range);
      // In a range: the one it falls into has to be the one that the answer names. Else a limit that is kept goes with a yes, and one that is broken with a no.
      if (range ? good.length !== 1 || !numsIn(answer.replace(say[1] || say[0], ' ')).some((n) => numsIn(good[0].p.text).includes(n) && Number(n) !== o.n) : limits.length !== 1 || (limits[0].ok ? NOT.test(l) && !limits[0].p.no : !NOT.test(l))) fine = false; return r; });
    if (fine && next.some((l, i) => l !== lines[i])) { text = next.join(' '); q = say.reduce((t, x) => t.replace(x, (m, n) => (o.age || val(n) === o.n ? ' ' : m)), q); }
  }
  return { text, asked: q };
}
