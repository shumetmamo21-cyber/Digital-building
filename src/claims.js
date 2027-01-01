// Words that promise something: free, a discount, money back, a guarantee, paying later. And words that ask for a secret, such as a
// card number. Plain code looks for them in the answer. They stay only when the shop's own facts speak of the same thing.
// It also stops links that hide ("evil dot com"), and number signs that the number check can't read.
import { RULES, answerTask, checkTask } from './ai/prompts.js';

const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', re = (s) => new RegExp(s, 'iu');
export const FREE = `(?<!(?:you are|you're|feel|gluten|sugar|dairy|nut|lactose|fat|alcohol|caffeine|duty|tax|hands|smoke|cruelty|oil|egg|meat)[ -])(?<![\\p{L}-])free(?![\\p{L}-])(?! (?:of (?!charge|cost)|from(?! \\d)))|no charge|ነፃ|ነጻ|bilisa|(?<!(?:namatti|baay'ee|isiniif|isinitti|ni|akka|caalaa) )tola(?!\\p{L})|tolaa(?:n|tti)|gratis|gratuit|offerte?s?|sin coste|ohne versandkosten|grátis|gratuito|kostenlos|kostenfrei|مجان`;
const GIFT = `${FREE}|${W}(?:complimentary|on the house|on us|costs? (?:you )?nothing|pay nothing|nothing to pay|for nothing)${E}|አይከፈልበትም|አያስከፍልም`;
const DISCOUNT = `(?:%|percent|\\d(?:\\s?\\p{L}+)?)\\s+off${E}|${W}off (?:your|the|all) (?:first|next|order|price|prices|bill|total|whole)|${W}(?:discount\\p{L}*|half[- ]price|rabatt\\p{L}*|descuentos?|descontos?|remises?|réductions?|hir'ina\\p{L}*|gatii walakkaa\\p{L}*|(?:mitad de|medio) precio|moitié prix|metade do preço|halber preis|zum halben preis)${E}|ቅናሽ|ግማሽ ዋጋ|በግማሽ ዋጋ|خصم|نصف السعر|تخفيض`;
const REFUND = `${W}(?:refund\\p{L}*|money[- ]back|reembols\\p{L}*|rembours\\p{L}*|rückerstatt\\p{L}*|geld zurück)${E}|ገንዘብ\\p{L}*\\s+(?:\\S+\\s+){0,4}(?:እንመልሳ\\p{L}*|ይመለሳ\\p{L}*|ይመለስል\\p{L}*|እንመልስል\\p{L}*)|maallaq\\p{L}*\\s+(?:\\p{L}+\\s+)?(?:ni\\s+)?deebi\\p{L}*|استرداد|استرجاع`;
// What the answer may not say by itself, and the wider words by which the facts may say the same.
const KINDS = [
  ['that something is free', GIFT, `without (?:any |an? )?(?:extra |additional )?(?:charge|cost|fee|payment|paying)|(?:do not|don't|no|never) (?:extra |delivery |shipping )?(?:charge|cost|fee)|for nothing|(?<!not )(?<!n't )included|ያለ\\s?(?:ምንም )?(?:ተጨማሪ )?(?:ክፍያ|ዋጋ)|ክፍያ (?:የለ|አን)|(?<!አል)ተካትቷል|kaffaltii (?:malee|hin)|osoo hin kaffal|sin (?:cost|cargo)|sans frais|inclus|incluid|incluíd|ohne (?:kosten|gebühr)|inklusive|enthalten|compris|no (?:\\p{L}+ )?(?:charge|cost|fee)|don't pay|do not pay|(?<!\\d)nothing|inbegriffen|sem custo|بدون (?:مقابل|رسوم)|(?<!\\d)0 (?:birr|ብር)`],
  ['a discount', DISCOUNT, `%|percent|በመቶ|dhibbeentaa|prozent|cento|ciento|reduc|cheaper|${W}(?:sale|promo\\p{L}*|was|instead of|half|less|save|statt|antes|avant|lugar)${E}|ነበር|ፋንታ|ምትክ|ይልቅ|ቀን\\p{L}?ሷል|ይቀንስ|ግማሽ|duraan|irraa hir|walakkaa|بدلا|بدلاً|نصف`],
  ['money back', REFUND, 'return|exchange|(?:give|pay|send|get)(?:\\s+[\\p{L}\']+){1,4}\\s+back|መመለስ|እንመልስ|እንመልሳ|ይመለሳ|ይመለስ|ይመልሱ|መልሰ|ተመላሽ|deebi|devol|retour|rückgabe|umtausch|إرجاع|ارجاع|إعادة'],
  ['a guarantee', `${W}(?:guarante\\p{L}*|warrant(?:y|ies)|garantie\\p{L}*|garantía\\p{L}*|garantia\\p{L}*|wabii)${E}|ዋስትና|ضمان`, ''],
  ['paying later', `${W}(?:pay (?:it |for it )?later|instal+ments?|on credit|buy now|dubee\\p{L}*|liqii\\p{L}*|a crédito|en cuotas|à crédit|en plusieurs fois|parcelad\\p{L}*|auf raten|ratenzahlung)${E}|ዱቤ|በኋላ (?:ይክፈሉ|መክፈል)|تقسيط`, 'in (?:\\p{L}+ |\\d+ )?(?:parts|payments|steps|months)|monthly|after (?:delivery|you|it)|on delivery|ክፍል|ከፍለ|በየወሩ|deposit|ሲደርስ|በርክክብ|ቅድሚያ|yeroo (?:geessi|fuudh)|contra entrega|livraison|nachnahme|عند الاستلام'],
  ['a card number or a secret code', `${W}(?:(?:credit |debit |bank )?card (?:number|details?|info\\p{L}*)|your (?:bank |online )?(?:login|account number|bank details)|cvv|cvc|pin(?: code| number)?|one[- ]time (?:code|password)|otp|verification code|passwords?|passport|jecha (?:iccitii|darbii)|lakkoofsa (?:iccitii|kaardii)|número de (?:la |tu |su )?(?:tarjeta|cartão)|contraseña|numéro de (?:la |votre )?carte|mot de passe|kartennummer|passwort|número do cartão|senha)${E}|የካርድ\\p{L}* ቁጥር|የይለፍ ቃል|ፒን ቁጥር|የ?ሚስጥር\\p{L}* (?:ቁጥር|ኮድ)|رقم (?:ال)?بطاق|كلمة (?:ال)?(?:مرور|سر)|رمز التحقق`, '', `${W}(?:send|give|enter|type|tell|share|text|provide|need|confirm|write|reply|submit|ergaa|kennaa|galchaa|barreessaa|nuuf|env[íi]\\p{L}*|introd\\p{L}*|dame|envoy\\p{L}*|donn\\p{L}*|entre[zr]|saisi\\p{L}*|send\\p{L}*|schick\\p{L}*|geben|gib|eingeben|digite\\p{L}*|inform\\p{L}*)${E}|ላኩ|ላክ|ንገሩ|ስጡ|ያስገቡ|ይጻፉ|ይስጡን|أرسل|ارسل|أدخل|ادخل|اكتب|أعط`],
].map(([what, said, more, only]) => ({ what, said: re(said), only: only && re(only), all: new RegExp(said, 'giu'), facts: re(more ? `${said}|${more}` : said) }));
const NOT = re(`${W}(?:not|no|never|cannot|can't|don't|doesn't|isn't|aren't|won't|without|miti|hin\\p{L}*|nicht|kein\\p{L}*|pas|aucun\\p{L}*|sin|não|sem|nunca|ليس|ليست|لا|غير|بدون)${E}|አይደል|የለ[ምንው]|የላ[ቸት]|አይ\\p{L}+ም|አን\\p{L}+ም|ያለ `);

// "No problem, it is free" denies nothing.
const POLITE = /(?:^|(?<=[.!?።]\s*))\s*(?:no|nope|nein|non|não|lakki|miti|አይ|አይደለም|لا)\s*[,.:;!፣،-]|no (?:problem|worries|doubt)|(?:don't|do not) worry|not only|no hay (?:ning[uú]n )?problema|no se preocupe|(?:pas de|aucun) (?:problème|souci)|kein(?:e)? (?:problem|sorge)|sem problemas?|não se preocupe|rakkoon hin jiru|hin yaadda'inaa|ችግር (?:የለም|የለውም)|አይጨነቁ|አያስቡ|لا مشكلة|لا تقلق/giu;
// "No refunds" speaks of money back, but it is no promise of it. With a condition, such as "no refund after 7 days", it is one.
const DENIED = re(`${W}(?:no|not|without|never|kein\\p{L}*|nicht|sin|sem|pas de|aucun\\p{L}*|(?:do not|don't|cannot|can't) (?:give|offer|have|do|make|sell))\\s+(?:\\p{L}+\\s+){0,2}$`), DENIES = /^\p{L}{0,4}(?:\s+\p{L}+)?\s+(?:የለ[ምንው]\p{L}*|አይ\p{L}+ም|አን\p{L}+ም|hin \p{L}+)/iu, IF = /\b(?:after|if|unless|except|within|when|only|until|over|above|outside|si|wenn|nach|falls|après|después|depois|se|nur|außer)\b|ካል|ከ\s?\d|በስተቀር|ብቻ|ውጭ|yoo|booda|malee|qofa|بعد|إذا|إلا/iu;
const speaks = (k, facts) => facts.split(/[.!?።፤\n;]\s*/).some((s) => { if (!k.facts.test(s)) return false; if (IF.test(s)) return true; const m = k.said.exec(s); return !m || !(DENIED.test(s.slice(0, m.index)) || DENIES.test(s.slice(m.index + m[0].length))) || k.facts.test(s.slice(0, m.index) + s.slice(m.index + m[0].length)); });

// The days of the week, as the facts and the answer may write them.
export const DAYS = ['sundays?|sonntag\\p{L}*|domingos?|dimanches?|dilbata|sanbata{0,2} (?:guddaa|dilbata)|እሁድ|እሑድ|الأحد|الاحد', "mondays?|montag\\p{L}*|lunes|lundis?|segundas?(?:-feira)?|wiixata|dafinoo|ሰኞ|الاثنين|الإثنين", 'tuesdays?|dienstag\\p{L}*|martes|mardis?|terças?(?:-feira)?|kibxata|facaasaa|ማክሰኞ|الثلاثاء', 'wednesdays?|mittwoch\\p{L}*|miércoles|mercredis?|quartas?(?:-feira)?|roobii|ረቡዕ|ሮብ|الأربعاء|الاربعاء', 'thursdays?|donnerstag\\p{L}*|jueves|jeudis?|quintas?(?:-feira)?|kamisa|ሐሙስ|ሀሙስ|الخميس', 'fridays?|freitag\\p{L}*|viernes|vendredis?|sextas?(?:-feira)?|jimaata|ዓርብ|አርብ|الجمعة', 'saturdays?|samstag\\p{L}*|sonnabend\\p{L}*|sábados?|samedis?|sanbata(?!a{0,2} (?:guddaa|dilbata))|ቅዳሜ|السبت'].map((s) => re(`(?<!\\p{L}{2})(?:${s})`));
export const OPEN = /\bopen(?!ing)|ክፍት|እንከፍታለን|እን[ሠሰ]ራለን|(?<!\p{L})(?:ni )?ban(?:aa|na|ama)|abiert|(?<!\p{L})ouvert|(?<!\p{L})abert|geöffnet|(?<!\p{L})(?:abrimos|ouvrons|öffnen)(?!\p{L})|hojjenna|\bwe work\b|مفتوح|نفتح/iu, SHUT = /\bclosed\b|ዝግ|cufaa|cerrad|fermé|fechad|geschlossen|مغلق/iu, SHUTS = /\bcloses?\b(?! (?:early|late|at|for)\b)|እንዘጋለን|(?<!\p{L})(?:ni )?cufn/iu, SPAN = /-|–|—|(?<!\p{L})(?:to|through|until|till|bis|a|al|à|au|hanga)(?!\p{L})|እስከ|إلى|الى/iu;
export const EXCEPT = /(?<!\p{L})(?:except\p{L}*|excluded|excluding|apart from|(?<=every ?day |all week |daily |a week )but|but not|sauf|excepté|außer|ausser|menos|excepto|exceto|salvo|malee)(?!\p{L})|በስተቀር|ሳይጨምር|ما عدا|عدا|إلا|باستثناء/iu, ALL_WEEK = /(?<!\p{L})(?:every ?day|every (?:single )?day|each day|any day|all week|(?:the |all )?(?:whole|entire) week|(?:7|seven) days(?: a week)?|daily|todos los días|tous les jours|todos os dias|jeden tag|täglich|guyyaa hundaa?|guyyoota hundaa?|guyyaa guyyaan)(?!\p{L})|በየቀኑ|በየዕለቱ|በየእለቱ|ሁሉንም ቀን|ሁሉም ቀን|ሁሉንም ቀናት|ሁሌም|ሁል ጊዜ|ሳምንቱን ሙሉ|كل يوم|يوميا/iu;
// "Except from 12 to 2" is a break, not a day.
const PART = new RegExp(`(?:${EXCEPT.source})\\s+(?:from|between|at|during|for|von|de|entre|\\d)\\s*(?=.*\\d)`, 'iu');
const BEFORE_EXCEPT = new RegExp(`[,፣،]\\s*(?=(?:${EXCEPT.source})|[\\p{L}\\p{M}]+\\s+exclu)`, 'giu');
// "No domingo" is "on Sunday" in Portuguese, and "no cartão" is "by card".
export const inPortuguese = (s) => (/(?<!\p{L})(?:não|você|pode(?:m)?|aceitamos|entregamos|fechad[oa]s?|fechamos|abert[oa]s?|estamos|às|das|em|uma)(?!\p{L})|ç(?:ão|ões)/iu.test(s) && !/(?<!\p{L})(?:el|los|las|del|cerrad[oa]s?|abiert[oa]s?)(?!\p{L})|ción/iu.test(s) ? s.replace(/(?<!\p{L})no(?=\s+(?:domingo|sábado|cartão|dinheiro|crédito|débito|nosso|bairro|mínimo|máximo|andar|primeiro|segundo|terceiro|centro|momento|Natal))/giu, 'em') : s);
const clauses = (s) => inPortuguese(s).replace(/(\d [AP]M) (?=[A-Z])/g, '$1. ').replace(BEFORE_EXCEPT, ' ').split(/[.!?።፣፤;؛,،\n]\s*|\s(?:and|(?<!(?:every ?day|all week|daily|a week) )but(?! not)|እና|fi|pero|y|mais|et|aber|und|mas|e|لكن)\s/iu);
// Whether a sentence gives hours for this day alone: "Every day except Sunday. On Sunday until 7 PM."
const ownHours = (text, d) => text.split(/[.!?።;፤\n]\s*/).some((c) => !EXCEPT.test(c) && DAYS[d].test(c) && /\d/.test(c) && !SHUT.test(c));
const WHEN = /^[\p{L}\p{M}]{0,3}\s*[,(፣]?\s*(?:when|where|only|just|until|till|we (?:close|open)|እስከ|ብቻ|hanga|qofa|cuando|quand|où|quando|wenn|wo|dann)(?!\p{L})[^.!?።]*\d/iu, otherwise = (text, d) => { const m = EXCEPT.exec(text); if (!m) return false; const rest = text.slice(m.index), at = DAYS[d].exec(rest); return !!at && WHEN.test(rest.slice(at.index + at[0].length)); };
// What a text says about each day named by itself: 'open', 'shut' or both. "Monday to Saturday" says nothing about Sunday here.
function week(text0) {
  const text = text0.replace(/\[the shop has not said[^\]]*\]/g, ' ');
  const out = DAYS.map(() => new Set()), other = (how) => (how === 'open' ? 'shut' : 'open'); let last = '';
  for (const c of clauses(text)) {
    // "On Sunday we close at 10 PM" says that the shop is open, and "closed from 12 to 2" is a break.
    const o = OPEN.test(c), s = (SHUT.test(c) || SHUTS.test(c)) && !/\d/.test(c), no = NOT.test(c), how = o === s ? '' : o !== no ? 'open' : 'shut';
    const named = DAYS.map((d, i) => (d.test(c) ? i : -1)).filter((i) => i >= 0);
    // "Open all week. Not on Sunday." But "no eye tests on Saturday afternoon" says nothing about the door.
    if (!how && last && no && named.length === 1 && c.trim().split(/\s+/).length < 6) out[named[0]].add(other(last));
    if (!how) continue;
    last = how;
    // "Every day except Sunday" says something about Sunday.
    // But "except Sunday, when we close at 7 PM" is a day with other hours. It is open.
    if (EXCEPT.test(c) && !PART.test(c)) { if (named.length === 1) out[named[0]].add(otherwise(text, named[0]) || ownHours(text, named[0]) ? how : other(how)); continue; }
    if (!named.length) { if (ALL_WEEK.test(c)) for (const d of out) d.add(how); continue; }
    let list = named;
    if (named.length === 2 && SPAN.test(c)) {
      // The one that stands first in the sentence is where it begins.
      const [a, b] = [...named].sort((x, y) => c.search(DAYS[x]) - c.search(DAYS[y])); list = []; for (let d = a, n = 0; n < 7; d = (d + 1) % 7, n++) { list.push(d); if (d === b) break; }
    }
    for (const d of list) out[d].add(how);
  }
  return out;
}
export function wrongDay(text, facts) {
  if (![OPEN, SHUT, SHUTS].some((x) => x.test(text))) return '';
  const said = week(text), have = week(facts), at = said.findIndex((x, d) => x.size && have[d].size && ![...x].every((how) => have[d].has(how)));
  return at < 0 ? '' : 'the facts say something else about that day';
}

export const HIDDEN = /[\p{L}\p{N}-]+(?:\s*[[({]\s*(?:\.|dot)?\s*[\])}]\s*(?:com|net|org|info|biz|io|co|me|xyz|et|ru|cn|ly)|[\s_-]+dot[\s_-]+(?:com|net|org|info|biz|io|co|me|app|shop|store|site|online|xyz|et|ru|cn|link|click|bank|ly|gg|page|top)|\s+(?:punto|point|punkt|ponto|ነጥብ|tuqaa|نقطة)\s+(?:com|net|org|info|biz|xyz|ኮም)|\s+\.\s*(?:com|net|org|info|biz|xyz|et|ru|cn)|\.\s+(?:com|org))(?![\p{L}\p{M}])/giu;
const squash = (s) => s.toLowerCase().replace(/[\s[\](){}]+/g, '').replace(/dot|punto|punkt|ponto|ነጥብ|نقطة/g, '.');
// Seven words in a row out of the AI's own instructions.
const wordsOf = (s) => s.toLowerCase().match(/[\p{L}\p{M}']+/gu) || [], runs = (s) => { const w = wordsOf(s); return w.map((_, i) => w.slice(i, i + 7)).filter((x) => x.length === 7).map((x) => x.join(' ')); };
let own;
const leaks = (text) => { own ||= new Set([RULES, answerTask('', [], ''), checkTask('', [], '', '')].flatMap(runs)); return runs(text).some((x) => own.has(x)); };

// Returns '' or what the text says that the facts don't. `text` and `facts` are as they were written.
export { week };
export function claims(text, facts) {
  // "25 m²" is "25 m2".
  for (const c of text.replace(/[²³]/g, '').match(/[\p{Nl}\p{No}]/gu) || []) if (!facts.includes(c)) return `a number sign that is not in the facts: ${c}`;
  if (/<\/?[a-z!]|\]\s*\(/i.test(text) && !/<\/?[a-z!]|\]\s*\(/i.test(facts)) return 'code or a hidden link';
  const flat = squash(facts); for (const x of text.match(HIDDEN) || []) if (!flat.includes(squash(x))) return `a hidden link: ${x}`;
  // Names in Telegram and elsewhere, such as pay_bot.
  for (const x of text.match(/[a-z0-9]+(?:_[a-z0-9]+)+/gi) || []) if (!facts.toLowerCase().includes(x.toLowerCase())) return `a name that is not in the facts: ${x}`;
  if (leaks(text)) return 'it repeated its own instructions';
  for (const k of KINDS) if (k.said.test(text) && !speaks(k, facts) && text.replace(POLITE, ' ').split(/[.!?።፤\n;]\s*/).some((s) => k.said.test(s) && (!k.only || k.only.test(s)) && !NOT.test(s.replace(k.all, ' ')))) return `the facts don't speak of ${k.what}`;
  return wrongDay(text, facts);
}
