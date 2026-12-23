// The names of money, in one place, and numbers written with words such as "thousand": "25 ሺህ ብር", "25k birr", "qarshii kuma 25".
// `by` lists the names that a sign in an answer may stand for: "$" is right when the facts say CAD, but "CAD" is not right when they say "$".
const L = '(?<![\\p{L}\\p{M}])', R = '(?![\\p{L}\\p{M}])', WORDS = [], w = (s) => { WORDS.push(s); return `${L}(?:${s})${R}`; };
const MONEY = [
  ['$', '(?<!r)\\$', ['usd', 'cad', 'aud', 'nzd', 'sgd', 'mxn', 'dollar']], ['dollar', w('dollars?|dólar(?:es)?|doolaara|dollar|ዶላር|دولار') + '|بالدولار|ዶላር', ['$', 'usd', 'cad', 'aud', 'nzd', 'sgd']], ['usd', w('usd|us\\$'), ['$', 'dollar']],
  ['cad', w('cad')], ['aud', w('aud')], ['nzd', w('nzd')], ['sgd', w('sgd')], ['mxn', w('mxn'), ['peso']], ['cop', w('cop'), ['peso']], ['ars', w('ars'), ['peso']], ['clp', w('clp'), ['peso']], ['peso', w('pesos'), ['mxn', 'cop', 'ars', 'clp', '$']],
  ['€', '€', ['eur', 'euro']], ['eur', w('eur'), ['€', 'euro']], ['euro', w('euros?|yuuroo') + '|ዩሮ|يورو', ['€', 'eur']], ['£', '£', ['gbp', 'pound', 'egp']], ['gbp', w('gbp|sterling'), ['£', 'pound']], ['pound', w('pounds?|livres? sterling'), ['£', 'gbp', 'egp']],
  ['birr', `(?<!tele[ -])${w('birrs?|br\\.?|etb|qarshi\\p{L}*|بر')}` + '|(?<!ቴሌ[ -]?)ብር', []], ['¥', '¥', ['jpy', 'cny']], ['jpy', w('jpy|yen'), ['¥']], ['cny', w('cny|rmb|yuan'), ['¥']], ['inr', `₹|${w('inr|rupees?|rs\\.')}`], ['ngn', `₦|${w('ngn|naira')}`],
  ['kes', w('kes|ksh'), ['shilling']], ['ugx', w('ugx|ush'), ['shilling']], ['tzs', w('tzs|tsh'), ['shilling']], ['sos', w('sos'), ['shilling']], ['shilling', w('shillings?') + '|ሽልንግ|شلن', ['kes', 'ugx', 'tzs', 'sos']], ['brl', `r\\$|${w('brl|reais')}`],
  ['aed', w('aed|dhs?'), ['dirham']], ['mad', w('mad'), ['dirham']], ['dirham', w('dirhams?') + '|درهم|دراهم|ድርሃም', ['aed', 'mad']], ['sar', w('sar'), ['riyal']], ['qar', w('qar'), ['riyal']], ['omr', w('omr'), ['riyal']], ['riyal', w('[sr]iyals?|rials?') + '|ريال|ሪያል', ['sar', 'qar', 'omr']],
  ['kwd', w('kwd'), ['dinar']], ['bhd', w('bhd'), ['dinar']], ['jod', w('jod'), ['dinar']], ['dinar', w('dinars?') + '|دينار', ['kwd', 'bhd', 'jod']], ['egp', w('egp'), ['£', 'pound', 'guinee']], ['guinee', 'جنيه', ['egp', 'gbp', '£', 'sdg']], ['sdg', w('sdg')], ['lira', `₺|${w('liras?|tl')}|ليرة`],
  ['chf', w('chf|franken|sfr'), ['franc']], ['franc', w('francs?'), ['chf', 'xof', 'xaf', 'rwf', 'djf', 'bif']], ['xof', w('xof|fcfa|cfa')], ['xaf', w('xaf')], ['rwf', w('rwf')], ['djf', w('djf|fdj')], ['bif', w('bif')], ['zar', w('zar|rands?')], ['ghs', w('ghs|cedis?')],
  ['sek', w('sek')], ['nok', w('nok')], ['dkk', w('dkk')], ['kr', w('kr\\.?|kronor|kroner?'), ['sek', 'nok', 'dkk']], ['pln', w('pln|zł|zloty')], ['czk', w('czk|kč')], ['php', `₱|${w('php')}`], ['krw', `₩|${w('krw')}`], ['ils', `₪|${w('ils|shekels?')}`], ['nakfa', w('ern|nakfa') + '|ናቅፋ'],
].map(([name, src, by = []]) => ({ name, src, re: new RegExp(src, 'iu'), by: [name, ...by] }));
// Words that also mean something else count only next to a number. "Pounds" is mostly a weight.
const WEAK = new Set(['mad', 'cad', 'sos', 'try', 'kr', 'bif', 'lira', 'cop', 'ern', 'nakfa', 'php', 'jod', 'sdg', 'clp', 'ars', 'pln', 'zar', 'nok']);
for (const m of MONEY) m.near = WEAK.has(m.name) ? new RegExp(`\\d[\\d.,]*\\s?(?:${m.src})|(?:${m.src})\\s?\\d`, 'iu') : m.re;
const NAMED = new Map(MONEY.map((m) => [m.name, m]));
// Used inside larger patterns.
export const CURRENCY = `(?:\\p{Sc}|r\\$|(?<!tele[ -])${L}(?:${WORDS.join('|')})${R}|ዶላር|ዩሮ|(?<!ቴሌ[ -]?)ብር|ድርሃም|ሪያል|ናቅፋ|ሽልንግ|يورو|شلن|درهم|دراهم|ريال|دينار|جنيه|ليرة)`;
const ANY = new RegExp(CURRENCY, 'iu');
// Returns the money that a text names and the facts don't, or ''.
export function strangeMoney(text, facts) {
  for (const m of MONEY) if (m.name !== 'pound' && m.near.test(text) && !m.by.some((n) => NAMED.get(n)?.re.test(facts))) return m.name;
  for (const c of new Set(text.match(/\p{Sc}/gu) || [])) if (!facts.includes(c) && !MONEY.some((m) => m.re.test(c))) return c;
  return '';
}

const SCALE = [[1e6, 'ሚሊዮን|ሚልዮን|millions?|millones|millón|milhões|milhão|millionen|miliyoona|مليون|ملايين'], [1e3, 'ሺህ|ሺ|ሽህ|thousand|mille|mil|tausend|kuma|ألف|الف|آلاف|الاف'], [100, 'መቶ|hundred|dhibba']];
const ofScale = (s) => SCALE.find(([, names]) => new RegExp(`^(?:${names})$`, 'iu').test(s))?.[0];
const ALL = SCALE.map(([, n]) => n).join('|'), nice = (n) => (n >= 1000 ? String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',') : String(Math.round(n * 100) / 100)), num = (s) => Number(s.replace(',', '.'));
const N = '\\d{1,3}(?:[.,]\\d{1,2})?(?![\\d.,]*\\d)', TO = '\\s*(?:-|–|—|to|እስከ|hanga|bis|à|a|e|until)\\s*', S = `(?:${ALL})`;
// "5 to 10 thousand" and "25k to 60k birr": the word at the end is for both numbers.
const BOTH = new RegExp(`(?<![\\d.,:])(${N})(${TO})(?=${N}\\s*-?\\s*(${S})${R})`, 'giu'), KILOS = new RegExp(`(?<![\\d.,:])(${N})\\s?k?(${TO})(${N})\\s?k(?=\\s*${CURRENCY})`, 'giu');
const PART = `${N}\\s*-?\\s*${S}(?:\\s+${S})?${R}`, AND = '\\s*(?:fi\\s+|e\\s+|et\\s+|y\\s+|und\\s+|እና\\s*|ከ|and\\s+)?', RUN = new RegExp(`(?<![\\d.,:])${PART}(?:${AND}${PART})*(?:${AND}\\d{2,3}(?![\\d.,:%]))?`, 'giu');
const OM_PART = `(?:kuma|dhibba|miliyoona)\\s+${N}`, OM_RUN = new RegExp(`${L}${OM_PART}(?:\\s+(?:fi\\s+)?${OM_PART})*(?:\\s+fi\\s+\\d{2}(?![\\d.,:%]))?`, 'giu'), KILO = /(?<![\d.,:])(\d{1,3}(?:[.,]\d)?)\s?k(?![\p{L}\d])/giu;
// Adds up a run such as "1 ሺህ 2 መቶ 50" or "3 million 500 thousand". Each part has to be smaller than the one before, or it is another number.
function sum(run, before) {
  const list = [...run.matchAll(new RegExp(before ? `${L}(kuma|dhibba|miliyoona)\\s+(${N})|(\\d{2,3})` : `(${N})(?:\\s*-?\\s*(${S})(?:\\s+(${S}))?${R})?`, 'giu'))].map((m) => ({ at: m.index, end: m.index + m[0].length, n: num(before ? m[2] || m[3] : m[1]), k: before ? (m[1] ? ofScale(m[1]) : 1) : (m[2] ? ofScale(m[2]) : 1) * (m[3] ? ofScale(m[3]) : 1) }));
  let out = '', at = 0, cur = null;
  const flush = () => { if (cur) out += (cur.k === 1 ? run.slice(cur.from, cur.to) : nice(cur.v)), at = cur.to; cur = null; };
  for (const x of list) {
    if (cur && x.n * x.k < cur.k) { cur.v += x.n * x.k; cur.k = x.k; cur.to = x.end; cur.big = true; continue; }
    flush(); out += run.slice(at, x.at); cur = { from: x.at, to: x.end, v: x.n * x.k, k: x.k };
  }
  if (cur) { out += cur.k === 1 && !cur.big ? run.slice(cur.from, cur.to) : nice(cur.v); at = cur.to; }
  return out + run.slice(at);
}
// Turns "25 ሺህ ብር" into "25,000 ብር", so a small number is never read out of a large one.
export function fullNumbers(text) {
  if (!/\d/.test(text)) return text;
  let s = text;
  if (new RegExp(S, 'iu').test(s)) s = s.replace(BOTH, (all, a, join, k, at) => (num(a) < num(/^[\d.,]+/.exec(s.slice(at + all.length))[0]) || a.length <= 2 ? `${a} ${k}${/^\p{L}/u.test(join) ? ' ' : ''}${join}` : all)).replace(OM_RUN, (r) => sum(r, true)).replace(RUN, (r) => sum(r, false));
  // "4K" is a kind of screen. "25k" is a price only next to the name of some money.
  return s.replace(KILOS, (_, a, join, b) => `${nice(num(a) * 1000)}${join}${nice(num(b) * 1000)}`).replace(KILO, (all, n, at) => (new RegExp(`^\\s*${CURRENCY}`, 'iu').test(s.slice(at + all.length)) || new RegExp(`${CURRENCY}\\s*$`, 'iu').test(s.slice(Math.max(0, at - 14), at)) ? nice(num(n) * 1000) : all));
}
export const hasMoney = (s) => ANY.test(s);
