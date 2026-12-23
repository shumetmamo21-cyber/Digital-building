// Words that promise something: free, a discount, money back, a guarantee, paying later. And words that ask for a secret, such as a
// card number. Plain code looks for them in the answer. They stay only when the shop's own facts speak of the same thing.
// It also stops links that hide ("evil dot com"), and number signs that the number check can't read.
import { RULES, answerTask, checkTask } from './ai/prompts.js';

const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', re = (s) => new RegExp(s, 'iu');
export const FREE = `(?<!(?:feel|gluten|sugar|dairy|nut|lactose|fat|alcohol|caffeine|duty|tax|hands|smoke|cruelty|oil|egg|meat)[ -])(?<![\\p{L}-])free(?![\\p{L}-])|no charge|ነፃ|ነጻ|bilisa|tola|gratis|gratuit|offerte?s?|sin coste|ohne versandkosten|grátis|gratuito|kostenlos|kostenfrei|مجان`;
const DISCOUNT = `${W}(?:off|discount\\p{L}*|half[- ]price|rabatt\\p{L}*|descuentos?|descontos?|remises?|réductions?|hir'ina\\p{L}*|gatii walakkaa\\p{L}*|(?:mitad de|medio) precio|moitié prix|metade do preço|halber preis|zum halben preis)${E}|ቅናሽ|ግማሽ ዋጋ|በግማሽ ዋጋ|خصم|نصف السعر|تخفيض`;
const REFUND = `${W}(?:refund\\p{L}*|money[- ]back|reembols\\p{L}*|rembours\\p{L}*|rückerstatt\\p{L}*|geld zurück)${E}|ገንዘብ\\p{L}*\\s+(?:እንመልሳለን|ይመለሳል|ይመለስል\\p{L}*|እንመልስል\\p{L}*)|maallaq\\p{L}*\\s+(?:\\p{L}+\\s+)?(?:ni\\s+)?deebi\\p{L}*|استرداد|استرجاع`;
// What the answer may not say by itself, and the wider words by which the facts may say the same.
const KINDS = [
  ['that something is free', FREE, `without (?:any |an? )?(?:extra |additional )?(?:charge|cost|fee|payment|paying)|(?:do not|don't|no|never) (?:extra |delivery |shipping )?(?:charge|cost|fee)|for nothing|included|ያለ\\s?(?:ምንም )?(?:ተጨማሪ )?(?:ክፍያ|ዋጋ)|ክፍያ (?:የለ|አን)|ተካትቷል|kaffaltii (?:malee|hin)|osoo hin kaffal|sin (?:cost|cargo)|sans frais|inclus|incluid|incluíd|ohne (?:kosten|gebühr)|inklusive|inbegriffen|sem custo|بدون (?:مقابل|رسوم)|(?<!\\d)0 (?:birr|ብር)`],
  ['a discount', DISCOUNT, `%|percent|በመቶ|dhibbeentaa|prozent|cento|ciento|reduc|cheaper|${W}(?:sale|promo\\p{L}*|was|instead of|half|less|save|statt|antes|avant|lugar)${E}|ነበር|ፋንታ|ምትክ|ይልቅ|ቀን\\p{L}?ሷል|ይቀንስ|ግማሽ|duraan|irraa hir|walakkaa|بدلا|بدلاً|نصف`],
  ['money back', REFUND, 'return|exchange|መመለስ|ይመለስ|ይመልሱ|መልሰ|ተመላሽ|deebi|devol|retour|rückgabe|umtausch|إرجاع|ارجاع|إعادة'],
  ['a guarantee', `${W}(?:guarante\\p{L}*|warrant(?:y|ies)|garantie\\p{L}*|garantía\\p{L}*|garantia\\p{L}*|wabii)${E}|ዋስትና|ضمان`, ''],
  ['paying later', `${W}(?:pay (?:it |for it )?later|instal+ments?|on credit|buy now|dubee\\p{L}*|liqii\\p{L}*|a crédito|en cuotas|à crédit|en plusieurs fois|parcelad\\p{L}*|auf raten|ratenzahlung)${E}|ዱቤ|በኋላ (?:ይክፈሉ|መክፈል)|تقسيط`, 'after (?:delivery|you|it)|on delivery|deposit|ሲደርስ|በርክክብ|ቅድሚያ|yeroo (?:geessi|fuudh)|contra entrega|livraison|nachnahme|عند الاستلام'],
  ['a card number or a secret code', `${W}(?:(?:credit |debit |bank )?card (?:number|details?|info\\p{L}*)|your (?:bank |online )?(?:login|account number|bank details)|cvv|cvc|pin(?: code| number)?|one[- ]time (?:code|password)|otp|verification code|passwords?|passport|jecha (?:iccitii|darbii)|lakkoofsa (?:iccitii|kaardii)|número de (?:la |tu |su )?(?:tarjeta|cartão)|contraseña|numéro de (?:la |votre )?carte|mot de passe|kartennummer|passwort|número do cartão|senha)${E}|የካርድ\\p{L}* ቁጥር|የይለፍ ቃል|ፒን ቁጥር|የ?ሚስጥር\\p{L}* (?:ቁጥር|ኮድ)|رقم (?:ال)?بطاق|كلمة (?:ال)?(?:مرور|سر)|رمز التحقق`, ''],
].map(([what, said, more]) => ({ what, said: re(said), all: new RegExp(said, 'giu'), facts: re(more ? `${said}|${more}` : said) }));
const NOT = re(`${W}(?:not|no|never|cannot|can't|don't|doesn't|isn't|aren't|won't|without|miti|hin\\p{L}*|nicht|kein\\p{L}*|pas|aucun\\p{L}*|sin|não|sem|nunca|ليس|ليست|لا|غير|بدون)${E}|አይደል|የለ[ምንው]|የላ[ቸት]|አይ\\p{L}+ም|አን\\p{L}+ም|ያለ `);

// The days of the week, as the facts and the answer may write them.
const DAYS = ['sundays?|sonntag\\p{L}*|domingos?|dimanches?|dilbata|sanbata guddaa|እሁድ|እሑድ|الأحد|الاحد', "mondays?|montag\\p{L}*|lunes|lundis?|segundas?(?:-feira)?|wiixata|dafinoo|ሰኞ|الاثنين|الإثنين", 'tuesdays?|dienstag\\p{L}*|martes|mardis?|terças?(?:-feira)?|kibxata|facaasaa|ማክሰኞ|الثلاثاء', 'wednesdays?|mittwoch\\p{L}*|miércoles|mercredis?|quartas?(?:-feira)?|roobii|ረቡዕ|ሮብ|الأربعاء|الاربعاء', 'thursdays?|donnerstag\\p{L}*|jueves|jeudis?|quintas?(?:-feira)?|kamisa|ሐሙስ|ሀሙስ|الخميس', 'fridays?|freitag\\p{L}*|viernes|vendredis?|sextas?(?:-feira)?|jimaata|ዓርብ|አርብ|الجمعة', 'saturdays?|samstag\\p{L}*|sonnabend\\p{L}*|sábados?|samedis?|sanbata(?! guddaa)|ቅዳሜ|السبت'].map((s) => re(`(?<!\\p{L}{2})(?:${s})`));
const OPEN = /\bopen(?!ing)|ክፍት|እንከፍታለን|እን[ሠሰ]ራለን|(?<!\p{L})(?:ni )?ban(?:aa|na|ama)|abiert|(?<!\p{L})ouvert|(?<!\p{L})abert|geöffnet|hojjenna|\bwe work\b|مفتوح|نفتح/iu, SHUT = /\bclosed\b|ዝግ|cufaa|cerrad|fermé|fechad|geschlossen|مغلق/iu, SHUTS = /\bcloses?\b|እንዘጋለን|(?<!\p{L})(?:ni )?cufn/iu, SPAN = /-|–|—|(?<!\p{L})(?:to|through|until|till|bis|a|al|à|au|hanga)(?!\p{L})|እስከ|إلى|الى/iu;
const clauses = (s) => s.replace(/(\d [AP]M) (?=[A-Z])/g, '$1. ').split(/[.!?።፣;؛,،\n]\s*|\s(?:and|but|except|ግን|እና|garuu|fi|pero|y|mais|et|aber|und|mas|e|لكن)\s/iu);
// What a text says about each day named by itself: 'open', 'shut' or both. "Monday to Saturday" says nothing about Sunday here.
function week(text) {
  const out = DAYS.map(() => new Set()); let last = '';
  for (const c of clauses(text)) {
    // "On Sunday we close at 10 PM" says that the shop is open.
    const o = OPEN.test(c), s = SHUT.test(c) || (SHUTS.test(c) && !/\d/.test(c)), no = NOT.test(c), how = o === s ? '' : o !== no ? 'open' : 'shut'; if (how) last = how;
    const named = DAYS.map((d, i) => (d.test(c) ? i : -1)).filter((i) => i >= 0);
    if (!named.length || !(how || last)) continue;
    let list = named;
    if (named.length === 2 && SPAN.test(c)) {
      // The one that stands first in the sentence is where it begins.
      const [a, b] = [...named].sort((x, y) => c.search(DAYS[x]) - c.search(DAYS[y])); list = []; for (let d = a, n = 0; n < 7; d = (d + 1) % 7, n++) { list.push(d); if (d === b) break; }
    }
    for (const d of list) out[d].add(how || last);
  }
  return out;
}
function wrongDay(text, facts) {
  if (![OPEN, SHUT, SHUTS].some((x) => x.test(text))) return '';
  const said = week(text), have = week(facts), at = said.findIndex((x, d) => x.size && have[d].size && ![...x].every((how) => have[d].has(how)));
  return at < 0 ? '' : 'the facts say something else about that day';
}

export const HIDDEN = /[\p{L}\p{N}-]+\s*(?:[[({]\s*(?:\.|dot)?\s*[\])}]|\s(?:dot|punto|point|punkt|ponto|ነጥብ|tuqaa|نقطة)\s|\s+\.\s*|\.\s+(?=com\b))\s*(?:com|net|org|info|biz|io|co|me|app|shop|store|site|online|xyz|et|ru|cn|link|click)(?![\p{L}\p{M}])/giu;
const squash = (s) => s.toLowerCase().replace(/[\s[\](){}]+/g, '').replace(/dot|punto|punkt|ponto|ነጥብ|نقطة/g, '.');
// Seven words in a row out of the AI's own instructions.
const wordsOf = (s) => s.toLowerCase().match(/[\p{L}\p{M}']+/gu) || [], runs = (s) => { const w = wordsOf(s); return w.map((_, i) => w.slice(i, i + 7)).filter((x) => x.length === 7).map((x) => x.join(' ')); };
let own;
const leaks = (text) => { own ||= new Set([RULES, answerTask('', [], ''), checkTask('', [], '', '')].flatMap(runs)); return runs(text).some((x) => own.has(x)); };

// Returns '' or what the text says that the facts don't. `text` and `facts` are as they were written.
export { week };
export function claims(text, facts) {
  for (const c of text.match(/[\p{Nl}\p{No}]/gu) || []) if (!facts.includes(c)) return `a number sign that is not in the facts: ${c}`;
  if (/<\/?[a-z!]|\]\s*\(/i.test(text) && !/<\/?[a-z!]|\]\s*\(/i.test(facts)) return 'code or a hidden link';
  const flat = squash(facts); for (const x of text.match(HIDDEN) || []) if (!flat.includes(squash(x))) return `a hidden link: ${x}`;
  if (leaks(text)) return 'it repeated its own instructions';
  for (const k of KINDS) if (k.said.test(text) && !k.facts.test(facts) && text.split(/[.!?።\n;]\s*/).some((s) => k.said.test(s) && !NOT.test(s.replace(k.all, ' ')))) return `the facts don't speak of ${k.what}`;
  return wrongDay(text, facts);
}
