// A true answer that does not answer the question, so the owner would never hear of it: "It is available. The shop has not given a price", or
// "It is sold out right now" to somebody who asked when it comes back. The real test of 25 December 2026 showed both. Plain code stops them here,
// and only where it is sure what was asked. Every other question is left to the second AI check.
import { FREE } from './claims.js';
import { oneMark, plainDigits } from './digits.js';
import { guessLang, script } from './lang.js';
import { warmDanger } from './danger.js';
import { amharicWords, warmLatin } from './latin.js';
import { CURRENCY } from './money.js';
import { placesIn } from './places.js';
import { SOLD } from './sold.js';

const L = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', NL = '[^\\p{L}\\p{M}\\p{N}]';
const any = (...parts) => new RegExp(parts.join('|'), 'iu'), w = (s) => `${L}(?:${s})${E}`;
const read = (s) => plainDigits(oneMark(String(s || ''))).replace(/[\u2018\u2019\u02bc\u02bb`]/g, "'");
const ASK = `(?:hi|hello|hey|please|pls|excuse me|good \\p{L}+|dear \\p{L}+|selam|akkam|hola|buenos \\p{L}+|bonjour|olá|hallo|guten \\p{L}+|ሰላም\\p{L}*|እባክ\\p{L}*|مرحبا|السلام عليكم)`, START = `^${NL}*(?:${ASK}${E}${NL}*){0,2}`, END = `${NL}*(?:${w('please|pls|plz|now|exactly|today|maaloo|por favor|bitte')}|s'il vous plaît|እባክ\\p{L}*)?${NL}*$`;
const whole = (...list) => new RegExp(list.map((x) => `${START}(?:${x})${END}`).join('|'), 'iu'), HELLO = new RegExp(START, 'iu');

// ---- 1. Talk about what the shop has not said. It is allowed where the shop's own facts talk like that, whatever the language of the answer.
const TOLD = 'given|said|listed|mentioned|specified|stated|provided|told|shared|published|written|indicated|noted|named|fixed|decided';
const ABOUT = 'price|prices|cost|costs|date|dates|time|times|amount|information|info|details?|answer';
const TALK = {
  said: any(
    w(`(?:has|have|had)(?:n't| not| never) (?:yet |been |yet been )?(?:${TOLD})`), w(`(?:do|does|did)(?:n't| not) (?:say|mention|list|specify|state|indicate|tell)`), w(`(?:do|does|did)(?:n't| not) (?:give|provide|include|have) (?:a |the |its |their |this |that )?(?:price|cost|date|answer)`),
    w('(?:is|are|was|were)(?:n\'t| not) (?:yet )?(?:listed|mentioned|specified|stated|known|indicated)'), w(`(?:${ABOUT})(?: (?:of|for) [^.,!?]{1,40})? (?:is|are|was|were)(?:n't| not) (?:yet )?(?:${TOLD}|set|available|there)`), w(`no (?:exact |fixed |set |specific |further |more |other )?(?:${ABOUT}|mention)(?: [\\p{L}']+){0,4} (?:given|listed|mentioned|specified|stated|provided|available|known|set)`),
    w("(?<!if )(?:i|we)(?: really)? (?:don't|do not) know(?! your| yet,? but)|(?:i am|i'm|we are|we're) not sure|(?:can't|cannot|can not|unable to) (?:say|tell)(?! you to)(?!(?: \\p{L}+){0,3} (?:without|before|until))|(?:can't|cannot|can not|unable to) confirm (?:that|if|whether|this|the)|unspecified|(?:could|can) ?not find (?:that|this|it|any)|couldn't find (?:that|this|it|any)|not that i know"),
    'አል(?:ተ)?(?:ገለ|ጠቀ|ዘረዘ|ነገ|ናገ|ጻ|ፃ|መዘገ|ታወ|ቀመ)\\p{L}{1,3}ም', '(?:ዋጋ|ቀን|መረጃ)[^።?!]{0,40}አል(?:ተ)?ሰጠ?\\p{L}{0,3}ም', 'አናውቅም|አላውቅም|አይታወቅም|አይገልጽም|አይገልፅም|አይጠቅስም|አይናገርም',
    `(?<!yoo [^.?!]{0,30})${L}hin\\s?(?:ibsam|ibsine|ibsinu|himam|himne|tuqam|eer|caqas|tarree|tarreef|barreef|beek)\\p{L}*`, `${L}(?:gatii|guyyaa|odeeffannoo)\\p{L}*[^.?!]{0,40} hin\\s?kennam\\p{L}*`,
    w('(?:no|todavía no) está (?:fijad[oa]|decidid[oa])|steht (?:noch )?nicht fest|no (?:lo )?(?:ha|han|se ha|está|ha sido) (?:dado|dicho|indicad[oa]|mencionad[oa]|especificad[oa]|publicad[oa])|no (?:lo )?(?:indica|menciona|especifica|dice|figura|sé|sabemos)|no (?:tengo|tenemos) (?:ese|este|el) dato'),
    w("n'(?:a|ont|est|a été) (?:pas|rien|pas encore|pas été) (?:dit|indiqué|précisé|mentionné|communiqué|connu)e?s?|n'(?:a|ont) (?:pas|pas encore) donné|ne (?:le |la )?(?:dit|précise|mentionne|donne|sais|savons) (?:pas|rien)"),
    w('não (?:informou|indicou|mencionou|disse|especificou|deu|diz|informa|menciona|indica|sei|sabemos)|não (?:foi|está|é) (?:informad[oa]|indicad[oa]|mencionad[oa]|especificad[oa]|conhecid[oa])'),
    w('(?:nicht|kein\\p{L}*(?: \\p{L}+)?) (?:angegeben|genannt|erwähnt|gesagt|mitgeteilt|bekannt)|weiß (?:ich |das )*nicht|wissen (?:wir )?(?:das )?nicht'),
    'لم (?:يذكر|يحدد|تذكر|تحدد|يعط|تعط|يقل|تقل|يتم ذكر|يتم تحديد)|غير (?:مذكور|محدد|معروف)|لا (?:أعرف|أعلم|اعلم|نعرف|نعلم|يذكر|تذكر)',
  ),
  info: any(
    w("no (?:further |other |more |specific |exact )?(?:information|info|mention)(?! (?:is |are )?(?:needed|required))|no (?:further |more |other |specific |exact )?details?(?! (?:is |are )?(?:needed|required))|(?:don't|do not|doesn't|does not) have (?:any |the |that |this |enough |further |more )?(?:information|info|details?)|without (?:any )?information"),
    'መረጃ[^።?!]{0,30}(?:የለ\\p{L}*|አል(?!ሰጥ)\\p{L}+ም|አይገኝም|አይታወቅም)', `${L}(?:odeeffannoo|ragaa)n?\\p{L}{0,3} (?:\\p{L}+ ){0,3}hin\\s?(?:jir|qabn|argam)\\p{L}*`,
    w("(?:no hay|no tengo|no tenemos|sin) (?:ninguna )?información|(?:aucune|pas d')\\s?informations?|(?:não há|não tenho|não temos|sem) informaç(?:ão|ões)|keine (?:informationen|information|infos|angaben?)"), '(?:لا توجد|لا يوجد|لا تتوفر|ليس لدي|ليس لدينا|ليست لدي) (?:أي )?معلومات',
  ),
  facts: any(w("(?:the|these|those|our|my|your|given|shop's|provided|available) facts?(?! that)|according to facts|the (?:information|info|details) (?:i|we) (?:have|was given|were given)|(?:information|info) (?:provided|given)"), 'እውነታ\\p{L}*', `${L}dhugaalee\\p{L}*`, w('los hechos|les faits|os fatos|os factos|(?:die|den) fakten'), 'الحقائق'),
};
const talks = (s) => Object.keys(TALK).filter((k) => TALK[k].test(s));

// ---- 2. A price was asked for. "Meeqa" in Afaan Oromo and "ስንት" in Amharic ask for any number: hours, days, rooms, a phone number.
const OTHER_AM = 'ሰዓ|ሰአ|ቀን|ቀና|ደቂቃ|ሳምን|ወር|ዓመ|አመ|ዕድሜ|እድሜ|ቁጥ|ስልክ|ፎቅ|ሰው|ሰዎ|ክብደ|ርዝመ|ርቀ|ብዛ|መጠ|ጊዜ|ስፋ|ሜትር|ቁመ|ልክ|ዋስት|ባትሪ|ሙቀ|ሜሞሪ|ሳይዝ|ፍጥነ|ስንቱ|ደረጃ|ኪሎው|የከረጢ|ግራሙ|ግፊ|ውጤ|ነጥ|ኃይ|ስቶሬ|ፐርሰ|ልምድ|ልምዳ|ዝቅተኛ|ተማሪ|ሊትሩ|ቮል|ዋቱ|ጂቢ|ራሙ|ኢንቹ|ፒኑ|ክፍሎ';
const OTHER_OM = "sa'aatii|guyyaa|daqiiqaa|torban|torbee|ji'a|ji'oota|waggaa|umrii|lakkoofs|bilbil|darbii|nama(?!\\s+(?:tokko|lama|sadii))|namoo|ulfaatin|dheerin|fageeny|baay'in|yeroo|meetira|balla|safar|wabii";
const COSTS = "(?:cost|costs|pay|charge|be|owe|come to|sell|ask)";
const HOW_MUCH = new RegExp(`${L}how (?:much|mch|mutch)(?:${E}\\s*(?:$|[?.!,]|(?:is|are|r|was|were|for|per|it|this|that|these|those|the|a|an|your|ur|pls|plz|please|each|one|to|\\d+)${E}(?! (?:in|left|needed|enough)${E}))|\\s+(?:does|do|did|will|would|should|must)${E}[^?.!]{0,60}\\s${COSTS}${E})`, 'iu');
const NOT_COST = /(?<!\p{L})(?:weighs?|hold|need(?! to pay)|left|in stock|do you have|does it have|fits?|safe|carry|warranty|discount|minimum|maximum|width|height|length|thick\p{L}*|weight|speed|wait|time|age|experience|pressure|class size|temperature|percentage|dose|better|difference|distance|volume|capacity|power|able|give (?:to )?(?:my|a|him|her|them)|take)(?!\p{L})/iu;
const YES_NO = /^[^\p{L}]*(?:do|does|did|is|are|was(?! kost)|were|can|could|will|would|may|have|has)(?!\p{L})/iu;
const PRICE = any(
  w("what(?:'s|s| is| are| was| were| will| would)?(?: be)?(?: (?:the|your|its|his))?(?: (?!included|get|in|for|from|about)[\\p{L}'-]+){0,3} (?:prices?|costs?)(?! (?:include|depend|cover))|what (?:does|do|did|will|would)(?: [^?.!,]{1,60})? cost|what do you charge|(?:tell|give) me the (?:price|cost)|know the price"), `${START}(?:the )?(?:prices?|cost) (?:of|for|per|pls|please)${E}`,
  'ስንት\\s?ብር|ስንት (?:ያወጣ|ያስከፍ|ይከፈ|እከፍ)\\p{L}*|ዋጋ\\p{L}*[^?።፣]{0,30}(?:ስንት|ምን ያህል)|ዋጋ\\p{L}*\\s*[?？፧]?\\s*$',
  `${L}(?:gatii|gatiin)${E}[^?.,]{0,60}(?:meeqa|hammam|maal${E}(?! of))|${L}gatii\\p{L}*\\s*[?]?\\s*$|${L}qarshii (?:isaa |ishee )?meeqa|(?<!(?:yeroo|ji'a|guyyaa|sa'aatii|nama) )${L}meeqa\\p{L}* (?:baas|kaffal|gurgur|bita)\\p{L}*`,
  w('cuánto (?:cuestan?|vale[n]?|es|son|cobran?)|cuanto (?:cuestan?|vale[n]?|es|cobran?)|precio (?:de|del|por)|(?:cuál|cual) es (?:el|su) precio|qué precio|combien (?:coûte(?:nt)?|coute(?:nt)?|ça coûte|cela coûte|est-ce|pour)|quel est (?:le|votre) prix|prix (?:de|du|des|pour)|quanto (?:custam?|é|são|fica)|qual (?:é )?o preço|preço (?:de|da|do)|(?:wie ?viel|was) kostet|(?:wie ?viel|was) kosten|preis (?:für|von|der|des)'),
  'كم (?:سعر|ثمن|يكلف|تكلف|تكلفة|السعر)|بكم|ما (?:سعر|هو سعر|ثمن)',
);
// "Wash and dry, price?" asks for one. "Best price?" and "I love your prices" don't.
const PRICE_END = /(?<!\p{L})(?:prices?|cost)(?: (?:pls|plz|please|per \p{L}+(?: (?:pls|please))?))?[^\p{L}]*$/iu, NOT_END = /(?<!\p{L})(?:best|fixed|last|final|good|fair|better|lower|low|wholesale|special|same|right|included|love|like|i|is|are|do|does|at|this|that|which|who)(?!\p{L})/iu;
const COUNT_AM = new RegExp(`(?:${OTHER_AM})`, 'u'), COUNT_OM = new RegExp(`${L}(?:${OTHER_OM})`, 'iu');
// Amharic in Latin letters goes by the meaning of its words.
const latinAm = (q) => script(q) === 'latin' && guessLang(q) === 'am';
const MEASURE = /^(?:hour|day|week|month|year|size|number|phone|people|warranty|long|short|time|opening|floor|how long|in advance|deposit)/, LOWER = /^(?:discount|changed|less|correct|student|thin|thick|cheap|is it possible|can you|can I|you have|is there|exchange)/;
function latinPrice(q) {
  const g = amharicWords(q).map((x) => x.en); if (/(?<![a-z])(?:kumet|edme|kibdet|kebdet|memory|battery|size|saat|sat|seat|liku|[mty]i?ken[ei]?s)/i.test(q)) return '';
  if (g.some((x) => MEASURE.test(x)) || g.some((x) => LOWER.test(x))) return '';
  if ((q.match(/[\p{L}\p{N}]+/gu) || []).length > g.length + 2) return '';
  const many = g.some((x) => /^how much/.test(x)), is = g.some((x) => /^is, or are/.test(x)), money = g.some((x) => /^(?:price|money|to pay)/.test(x));
  return many && !money && (is || /(?:sint|sent|snt)i?n?[ea]?w(?![a-z])/i.test(q)) ? 'number' : (many && money) || (g.some((x) => /^price/.test(x)) && (g.some((x) => /^(?:tell me|what|send me)/.test(x)) || g.length <= 2)) ? 'price' : '';
}
// Why a price changed, what it includes, or whether it is the same: these speak of a price and don't ask for one.
const ABOUT_PRICE = any(w("why|what (?:if|happens|makes|changes|affects|currency|time)|hidden|includ\\p{L}*|pourquoi|comprend\\p{L}*|por qu[eé]|porque|incluye\\p{L}*|inclui\\p{L}*|warum|gleich|enthält|mínimo|minimum|maximum|pèse|pesa"), 'ለምን|ያካትታ|ይቀንሳ|ይለያያ|ቋሚ|من الوقت', `${L}(?:maaliif|qabata|garaagara|dhaabbataa|hammam tur)\\p{L}*`);
// 'price': surely a price. 'number': a price or a count, and any number answers it. '' is another question.
function wantsPrice(q) {
  const s = read(q), bare = s.replace(HELLO, '');
  if (latinAm(s)) return latinPrice(s);
  if (ABOUT_PRICE.test(s) && !/(?<!\p{L})how much(?!\p{L})/iu.test(s)) return '';
  if (/(?<!\p{L})(?:tell me|give me|know) the price(?!\p{L})/iu.test(s)) return 'price';
  if (HOW_MUCH.test(s) && !NOT_COST.test(s)) return 'price';
  if (!YES_NO.test(bare) && (PRICE.test(s) || (PRICE_END.test(bare) && !NOT_END.test(bare)))) return 'price';
  for (const m of s.matchAll(/(?<![\p{L}\p{M}])ስንት (ነው|ነበር|ነዉ|ናቸው)(?![\p{L}\p{M}])/giu)) {
    const before = s.slice(0, m.index).split(/[.!?።፣,;]/).pop(), after = s.slice(m.index + m[0].length).split(/[.!?።፣,;]/)[0];
    if (!COUNT_AM.test(before) && !COUNT_AM.test(after)) return 'number';
  }
  const m = /(?<![\p{L}\p{M}'])meeqa(?: ?dha| ta'a| turte?)?\s*(?:[?.!,]|$)/iu.exec(s);
  return m && !COUNT_OM.test(s.slice(0, m.index).split(/[.!?,;]/).pop()) ? 'number' : '';
}
const NUM = '\\d[\\d.,]*', SCALE = '(?:\\s?(?:k|thousand|hundred|million|ሺህ|ሺ|መቶ|kuma|dhibba|mil|mille|tausend|ألف|آلاف))?';
const NUMBER_WORD = `${w("twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|ten|five|hundred|thousand|digdama|soddoma|afurtama|shantama|jaatama|torbaatama|saddeettama|sagaltama|kudhan|shan|dhibba|kuma|cien|ciento|\\p{L}*cient[oa]s|mil|veinte|treinta|cincuenta|cent|cents|mille|vingt|trente|cinquante|cem|\\p{L}*cent[oa]s|vinte|trinta|cinquenta|\\p{L}*hundert\\p{L}*|\\p{L}*tausend\\p{L}*|\\p{L}*zig|zehn")}|መቶ|ሺህ|ሺ(?!\\p{L})|አምሳ|ሃምሳ|ሃያ|ሰላሳ|አርባ|ስልሳ|ስድሳ|ሰባ(?!ት)|ሰማንያ|ዘጠና|አሥር|አስር|مئة|مائة|ستمائة|\\p{L}*مائة|ألف|عشر\\p{L}*|خمس\\p{L}*`;
const AMOUNT = new RegExp(`${NUM}${SCALE}\\s?(?:${CURRENCY})|(?:${CURRENCY})\\s?(?:kuma |dhibba )?${NUM}|(?:${NUMBER_WORD})[\\p{L}\\p{M} ]{0,25}(?:${CURRENCY})|(?:${CURRENCY})\\s?(?:[\\p{L}]+ )?(?:${NUMBER_WORD})`, 'iu');
const HUNDREDS = any(w('hundred|thousand|dhibba|kuma|\\p{L}*cient[oa]s|\\p{L}+hundert'), 'መቶ|ሺህ|مائة|مئة|ألف');
const SHARE = any('\\d\\s?%', w("(?:\\d+ )?per ?cent|half(?! made)|(?:one|a) (?:third|quarter|fifth)|two thirds|(?:the )?(?:full|whole|total) (?:amount|price)|everything|full payment|(?:the )?price of (?:one|1|a) \\p{L}+|(?:the )?same (?:price|as)|no deposit|twice|double (?:the|that|of)|(?:is|costs?) double|(?:no|not a) difference|(?:the )?customers? pays?|dachaa|wal\\s?qix\\p{L}*|maamil(?:li|atu)[^.]{0,30} kaffala|el doble|le double|o dobro|das doppelte|doppelt|igual|même tarif|pareil|genauso viel|walakkaa\\p{L}*|guutuu(?: isaa)?|harka \\p{L}*|mitad|moitié|metade|hälfte|por ciento|pour cent|por cento|prozent|mismo (?:precio|que)|même prix|mesmo preço|gleiche preis"), 'ግማ[ሽሹ]\\p{L}*|በመቶ|ፐርሰንት|ሩብ|ሙሉ(?:ውን|ው)?(?!\\p{L})|(?:ተመሳሳይ|አንድ ዓይነት|እኩል) ዋጋ|እጥፍ|እኩል ነው|ጋር አንድ ነው|ልዩነት የለ\\p{L}*|ደንበኛው[^።]{0,30}ይከፍላል|نصف|ضعف|هو نفسه|بالمئة|بالمائة|نفس (?:ال)?سعر');
// A number that is a time, a size or a count is no price.
const UNITS = "am|pm|a\\.m|p\\.m|kgs?|kilos?|g|gm|gr|mg|ml|cl|l|lit(?:re|er)s?|cm|mm|m|km|gb|tb|mb|mah|w|v|inch(?:es)?|hz|days?|hours?|hrs?|minutes?|mins?|weeks?|months?|years?|people|persons?|guests?|pcs|items?|rooms?|floors?|colou?rs?|kinds?|times?|left|jours?|heures?|días?|horas?|dias?|tage?|stunden?|uhr";
const NO_PRICE = new RegExp(`(?<!\\d)(?:\\+?\\d[\\d\\s().-]{6,}\\d)(?!\\d)|(?<=\\p{L})-?\\d+|\\d{1,2}[:.]\\d{2}(?:\\s?[ap]\\.?m)?(?!\\d)|(?:january|february|march|april|may|june|july|august|september|october|november|december) \\d{1,2}(?:,? \\d{4})?|(?<!\\d)(?:in|since) (?:19|20)\\d{2}(?!\\d)|${NUM} (?!birrs?${E}|dollars?${E}|euros?${E}|plus${E})\\p{L}{3,}s${E}|${NUM}[ -]?(?:(?:${UNITS})${E}|(?:st|nd|rd|th)${E}|ኛ|ኪሎ|ግራም|ሊትር|ሚሊ|ቀን|ቀናት|ሰዓት|ሰአት|ደቂቃ|ሳምንት|ወር|ዓመት|አመት|ሰው|ሰዎች|ፎቅ|ክፍ|ሜትር|ساعة|يوم|أيام|دقيقة)|(?<!\\p{L})(?:sa'aatii|guyyaa|guyyoota|daqiiqaa|kiiloo|kg|liitira|torban|ji'a|darbii|waggaa|nama|size|no|number|lakkoofsa)\\.?\\s?${NUM}|ቁጥር ${NUM}`, 'giu');
// "It is 450." and "450 per kilo", and not "iPhone 13 is there".
const LONE = new RegExp(`${NUM}\\s*(?:[;:!?)/-]|$|(?:per|for|a|an|each|and|or|to|only|with|plus|from|including|ነው|ናቸው|ነበር|dha|ti|par|por|pro|pour|para|für|y|et|e|und|la|le|el|al)${E}|\\n)`, 'iu');
const WORDS = any(w("tokko|lama|sadii|afur|shan|jaha|ja'a|torba|saddeet|sagal|kudhan|digdama|soddoma|afurtama|shantama|dhibba"), 'አንድ|ሁለት|ሦስት|ሶስት|አራት|አምስት|ስድስት|ሰባት|ስምንት|ዘጠኝ|አሥር|አስር|ሃያ|ሰላሳ|መቶ');
const NOT_FREE = any(w("(?:not|isn't|aren't|never) (?:for )?free"), 'ነ[ፃጻ] አይደለ\\p{L}*', `${L}(?:bilisa|tola) miti`);
const GRATIS = any(FREE, w("included|complimentary|(?:part of|covered by|in) the (?:\\p{L}+ )?(?:fee|price|cost)|(?:fee|price)(?: already)? covers|(?:do not|don't) pay (?:anything|any more|more|extra)|without (?:pay|paying|payment)|taken off (?:the|your) (?:\\p{L}+ )?bill|(?:forma )?parte del precio|no se paga|sin cobrar|partie du prix|sans rien|(?:payez|paie) rien|dans le prix|parte do preço|não paga|gehört zum|im \\p{L}*preis|ohne bezahlung|on us|on the house|nothing(?: to pay| at all)?|in the price|part of the price|comes with (?:the|your|every|each)|(?:costs?|pay) (?:you )?nothing|no (?:extra |additional )?(?:cost|charge|fee)s?|incluid[oa]s?|inclus\\p{L}*|incluíd[oa]s?|compris\\p{L}*|inbegriffen|enthalten|gratis|gratuit\\p{L}*|kostenlos|no cuesta nada|sin (?:costo|coste|cargo)|sans (?:frais|supplément)|ne coûte rien|não custa nada|sem (?:custo|taxa)|kostet nichts|nichts"), 'ተካቷል|ተካተዋል|ያካትታል|አይከፈል\\p{L}*|አያስከፍል\\p{L}*|(?:ምንም )?ክፍያ (?:የለ\\p{L}*|አይጠየቅ\\p{L}*)|ያለ (?:ምንም )?ክፍያ|አይከፍሉ\\p{L}*|(?:ዋጋ|ክፍያ)(?:ው)? ውስጥ|ጋር (?:አብሮ|አንድ ላይ) ይሰጣል|ከ\\p{L}+ ጋር ይሰጣል|ላይ ይቀነሳል|ላይ ይታሰባል', `${L}(?:kaffaltii (?:malee|hin qab\\p{L}*)|hin\\s?kaffal\\p{L}*|hammatam\\p{L}*|dabalat[aiu]\\p{L}*|hin\\s?gaafann\\p{L}*|irraa (?:ni )?hir'\\p{L}*|keessatti argama|tola)`, 'مجان|مشمول|ضمن|جزء من سعر|بدون (?:رسوم|مقابل)|بلا مقابل');
// The shop does not do or sell this at all. That is the rule that decides the case, so it is a full answer. "Not right now" is not.
const NOW = any(w("right now|now|at the moment|currently|today|for now|temporarily|yet|amma|yeroo ammaa|ahora|por ahora|maintenant|actuellement|pour l'instant|agora|no momento|jetzt|derzeit|zurzeit"), 'አሁን|ለጊዜው|ዛሬ|حاليا|الآن');
const NEVER = any(
  w("(?:do not|don't|does not|doesn't|cannot|can't|no longer|never|not) (?:\\p{L}+ ){0,2}?(?:sell|sold|deliver|delivered|offer|offered|repair|fix|do|make|rent|carry|ship|send|accept|take|have|cover|buy|sew|serve|for sale)|we (?:do not|don't|never|no longer) (?!know|say|list|mention|give)\\p{L}+|we (?:give|have|offer|do|make|take|sell) no \\p{L}+|(?:have |has )?stopped (?:selling|making|offering|doing)|only (?:deliver|sell|ship|repair|serve)|(?:deliver|sell|ship|repair|serve)\\p{L}* only|no delivery"),
  'አ(?:ን(?!ዱ)|ና(?!ው))\\p{L}{2,8}ም|አናደርስም|አናደርግም|የለንም|የለም|አይሸጥም|አይላክም|አይደርስም|(?:መሸጥ|መሥራት|መስራት) አቁመናል|ብቻ (?:ነው )?(?:የምንሸጠ|የምናደርስ|እንሸጣ|እናደርሳ)\\p{L}*', `${L}hin\\s?(?:gurgur|geess|erg|qabn|jir|kenn|suph|hojje|haaromsi|kireess)\\p{L}*|${L}qofa(?:tti|f)? (?:geess|gurgur|erg)\\p{L}*`,
  w("(?:no|não) \\p{L}+(?:amos|emos|imos)|no hay \\p{L}+|não há \\p{L}+|il n'y a pas|(?:nous )?n[e'](?:n )? ?(?:en )?\\p{L}+ons (?:pas|plus)|\\p{L}+n (?:wir )?(?:\\p{L}+ ){0,3}(?:nicht|kein\\p{L}*)"), 'لا ن\\p{L}+|لا يوجد',
);
const DEPENDS = any(w("depends?|depending|varies|vary|agree on|negotiable|depende|dépend|hängt|variab?le"), 'ይወሰናል|ይለያያል|እንደ\\p{L}{1,15} (?:መጠን|ዓይነት|አይነት)|በስምምነት', `${L}(?:irratti hundaa\\p{L}*|garaagara|walii ?gal\\p{L}*)`, 'يعتمد|يختلف|حسب');
// Rules of the shop that end the question about a price: it is not allowed, it can not be returned, or the price is only said later. The facts have to
// say so too. "It is sold out right now" is no such rule.
const FORBID = any(
  w("(?:not|never) (?:be )?(?:allowed|permitted|possible|accepted|admitted)|(?:can not|cannot|can't|may not|could not) be \\p{L}+(?:ed|en|ought|old)|no (?:\\p{L}+ ){1,3}(?:allowed|permitted|accepted)|(?:do not|don't|does not|doesn't) (?:allow|permit)|forbidden|prohibited"),
  'አይ(?:ፈቀድ|ቻል|መለስ|ቀየር|ሸጥ|ገባ|ወሰድ)\\p{L}*|ክልክል|የተከለከለ|አንፈቅድ\\p{L}*', `${L}hin\\s?(?:hayyamam|eeyyamam|danda'am|deebi|deebifam|deebisn|jijjiiram)\\p{L}*|${L}dhorkaa\\p{L}*`,
  w("no (?:se )?(?:permit\\p{L}*|acept\\p{L}*|admit\\p{L}*|pueden?)|prohibid\\p{L}*|n[e']\\s?(?:sont|est|peuvent|peut) pas (?:être )?\\p{L}+|interdit\\p{L}*|não (?:são|é|se|podem|pode) (?:ser )?\\p{L}+|proibid\\p{L}*|nicht (?:erlaubt|gestattet|möglich|zurückg\\p{L}*|umgetauscht)|verboten"), 'غير مسموح|ممنوع|لا يمكن|لا يسمح|لا ترد|لا تسترد',
);
const LATER = any(
  w("(?:before|until|without|after|first|need to|have to|must) (?:we |you )?(?:see|seeing|check|test|the test|look at)(?: \\p{L}+){0,4}|agree on (?:it|the price)|we agree|(?:say|tell|give|know|set|quote|decide|agree on|agree)(?: \\p{L}+){0,2} (?:the |a |its |your )?(?:exact |final )?(?:price|cost)s?|(?:will|can|then) quote(?: you)?|(?:price|cost)s? (?:is |are )?(?:on request|after we see|when we see|once we see|at the shop)|(?:when|once|after) we (?:see|have seen|look at) (?:it|them|your|the)(?: \\p{L}+){0,6}"),
  '(?:ማየት|መመልከት) አለብን|ሳናይ|ከማየታችን|እንስማማ\\p{L}*|ዋጋ[^።]{0,40}(?:ስናይ|ካየን|አይተን|ሲታይ|ከታየ|እናሳውቅ|እንነግር|ይነገር)\\p{L}*|(?:ስናይ|ካየን|አይተን)\\p{L}*[^።]{0,40}(?:ዋጋ|እንነግር)', `${L}gatii\\p{L}*[^.]{0,50}(?:yeroo|yommuu|erga) (?:ilaal|arg)\\p{L}*|${L}(?:yeroo|yommuu|erga) (?:ilaal|arg)\\p{L}*[^.]{0,50}(?:gatii|himna)|${L}(?:osoo|dura)[^.]{0,40} (?:argin|ilaalin|arguu|ilaaluu)|${L}walii? ?gal\\p{L}*`,
  w("precio[^.]{0,30} (?:al ver|cuando|después)[^.]{0,20}|prix[^.]{0,30} (?:en voyant|quand|après)[^.]{0,20}|preço[^.]{0,30} (?:ao ver|quando|depois)[^.]{0,20}|preis[^.]{0,30} (?:wenn|nachdem|sobald)[^.]{0,20}|(?:il faut|faut) d'abord[^.]{0,40}|primero[^.]{0,20} ver[^.]{0,20}|zuerst[^.]{0,30} sehen|vor dem ansehen"), 'أن نرى|السعر[^.]{0,30}(?:عند|بعد)',
);
const sentences = (s) => s.split(/(?<=[.!?።؟;])\s+|\n+/), denied = (s) => sentences(s).some((x) => NEVER.test(x) && !NOW.test(x) && !talks(x).length);
const rules = (s, used) => [FORBID, LATER].some((r) => r.test(used) && sentences(s).some((x) => r.test(x) && !NOW.test(x) && !SOLD.test(x)));
const freeIn = (s) => GRATIS.test(s.replace(new RegExp(NOT_FREE.source, 'giu'), ' '));
// A sentence that begins with another subject answers nothing about this one: "Delivery is free" says no price of a basket.
const ASIDE = [
  [new RegExp(`^${NL}*(?:and |also |we (?:do not |don't |can |also )?deliver|deliver\\p{L}*|ማድረስ|በነፃ እናደርሳ|geessuun|geejjib|livraison|entrega|lieferung)`, 'iu'), any(w('deliver\\p{L}*|ship\\p{L}*|send|bring\\p{L}*|arriv\\p{L}*|come|coming|orders?|transport\\p{L}*|drop|to|llega\\p{L}*|cheg\\p{L}*|komm\\p{L}*|livr\\p{L}*|env[ií]\\p{L}*|entrega\\p{L}*|liefer\\p{L}*'), 'ማድረስ|ደርስ|ደርሳ|መላክ|ልትልኩ|ለማምጣ|ይመጣ|ወደ|توصيل|يصل|تصل', `${L}(?:geess|geejjib|erg|gara|fidu|dhuf)\\p{L}*`)],
  [new RegExp(`^${NL}*(?:and |also )?(?:you can (?:return|exchange|bring back)|returns?|refunds?|መመለስ|deebisuun)${E}`, 'iu'), any(w('return\\p{L}*|refund\\p{L}*|exchang\\p{L}*|(?:bring|give|take|send) (?:it |them |this |\\p{L}+ )?back'), 'መመለስ|ልመልስ|መቀየር', `${L}(?:deebi|jijjiir)\\p{L}*`)],
  [new RegExp(`^${NL}*(?:and |also )?(?:you can pay|payment|we (?:accept|take) (?:cash|cards?|telebirr))${E}`, 'iu'), any(w('pay\\p{L}*|cash|card|telebirr'), 'መክፈል|ክፍያ', `${L}kaffal\\p{L}*`)],
];
const onTopic = (s, q) => { const list = ASIDE.filter(([, own]) => !own.test(q)); return list.length ? sentences(s).filter((x) => !list.some(([re]) => re.test(x))).join('\n') : s; };
function pricesIt(kind, said, used, q = '') {
  // "60 percent first" is what somebody pays.
  const PART = /\d\s*(?:%|percent|በመቶ|por ciento|pour cent|por cento|prozent)|dhibbeentaa\s*\d/iu; if (PART.test(String(said.text || said)) && PART.test(String(used.text || used))) return true;
  const s = sentences(said).filter((x) => onTopic(x, q) || (ASIDE[2][0].test(x) && AMOUNT.test(x))).join('\n');
  if (AMOUNT.test(s) || HUNDREDS.test(s) || SHARE.test(s) || freeIn(s) || denied(s) || (DEPENDS.test(s) && DEPENDS.test(used)) || rules(s, used)) return true;
  if (kind === 'number') return /\d/.test(s.replace(/\d{1,2}[:.]\d{2}(?:\s?[ap]\.?m)?|\d{1,2}\s?[ap]\.?m/giu, ' ')) || WORDS.test(s);
  return LONE.test(s.replace(NO_PRICE, ' ').replace(/[.,](?!\d)/g, ' ; '));
}

// ---- 3. When does it come back? Only a time, a day or a date answers that, or that it never does, or that it is there again.
const BACK = any(
  w("when(?: do| does| did| will| would| is| are| can| could|'s|s) (?:[^?.!]{0,60} )?(?:back|again|restock\\p{L}*|in stock|arrive|arriving|refill\\p{L}*)|when will (?:[^?.!]{0,60} )?be available|when(?: do| does| will| is| are|'s) (?!i |we |you )(?:[^?.!]{0,60} )?(?:come|coming)|how (?:soon|long) (?:until|till|before) [^?.!]{0,60}(?:back|again|in stock|available|arrives?)|what (?:day|date) [^?.!]{0,60}(?:back|again|in stock|arrives?|come)"),
  'መቼ[^?።!]{0,40}(?:ይመጣ|ይመለሳ|ይገባ|ይኖራ|ይደርሳ|ታመጣ|ታስገባ|የሚመጣ|የሚገባ|የሚመለስ|የሚኖረ|እንደገና|ይገኛ|የሚገኘ)\\p{L}*', `${L}yoom[^?.!]{0,50}(?:dhuf(?!uu)|deebi|galu|gala|jiraat|argam|fidd|fida)\\p{L}*`,
  w("cuándo [^?.!]{0,50}(?:vuelven?|volverán?|llegan?|habrá|de nuevo|otra vez)|quand [^?.!]{0,50}(?:revien\\p{L}*|de nouveau|arriv\\p{L}*|en stock)|quando [^?.!]{0,50}(?:voltam?|voltará|chegam?|terão|de novo)|wann [^?.!]{0,50}(?:wieder|kommt|kommen)"),
  'متى [^?؟]{0,50}(?:يعود|تعود|يتوفر|تتوفر|يرجع|يصل|تصل|سيتوفر)',
);
// The customer's own way back, money or call is another matter.
const OWN_BACK = any(w("i|me back|money|refund|send|call|deposit|people|customers|need|shrink|remboursement|dinero|dinheiro|geld"), 'ገንዘ|ልመልስ|መልሼ', `${L}(?:maallaqa|qarshi)\\p{L}*`);
const MONTHS = any(
  w("january|february|march|april|june|july|august|september|october|november|december|(?:in|of|by|from|until|early|late|mid|this|next) may|may \\d+|\\d+ may|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|janvier|février|mars|avril|juin|juillet|août|septembre|octobre|novembre|décembre|janeiro|fevereiro|março|maio|junho|julho|setembro|outubro|novembro|dezembro|januar|februar|märz|mai|juni|juli|oktober|dezember|meskerem|tikimt|hidar|tahsas|yekatit|megabit|miazia|ginbot|sene|hamle|nehase|pagume"),
  'መስከረም|ጥቅምት|[ኅህሕ]ዳር|ታ[ኅህሕ][ሣሳ][ሥስ]|ጥር|የካቲት|መጋቢት|ሚያዝያ|ሚያዚያ|ግንቦት|ሰኔ|[ሐሀ]ምሌ|ነ[ሐሀ]ሴ|ጳጉሜ', `${L}(?:amajji|guraandhal|bitoote|eebil|ebla|caamsaa|waxabajji|adoolees|adoolessa|hagayya|fulbaan|onkolole|sadaasa|muddee)\\p{L}*`, 'يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر',
);
const TIMES = any(
  '\\d{1,2}:\\d{2}|\\d{1,2}\\s?[ap]\\.?m|\\d{1,2}\\s?(?:h|uhr)(?!\\p{L})|\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}', w("(?:mon|tues|wednes|thurs|fri|satur|sun)days?|mon|tue|wed|thu|fri|tomorrow|tonight|(?:days?|weeks?|weekends?|weekdays?|months?|years?|hours?|hrs?|minutes?|mins?)|noon|midnight|morning|afternoon|evening|spring|summer|autumn|winter|genna|gena|christmas|timkat|timket|epiphany|easter|fasika|meskel|enkutatash|new year|ramadan|eid|harvest|season|rains?|holidays?|daily"),
  MONTHS.source, 'ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ሀሙስ|ዓርብ|አርብ|ቅዳሜ|እሁድ|ነገ|ቀን|ቀናት|ሳምንት|ወር|ዓመት|አመት|ሰዓት|ሰአት|ደቂቃ|ጠዋት|ከሰዓት|ማታ|ምሽት|ሌሊት|ገና|ጥምቀት|ፋሲካ|መስቀል|እንቁጣጣሽ|ረመዳን|ኢድ|መኸር|ክረምት|በዓል', `${L}(?:wiixata|kibxata|roobii|kamisa|jimaata|sanbata|dilbata|boru|guyya|guyyoota|torban|torbee|ji'a|ji'oota|waggaa|sa'aatii|daqiiqaa|ganama|galgala|ayyaana|bona|ganna)\\p{L}*`,
  w('lunes|martes|miércoles|jueves|viernes|sábado|domingo|mañana|noche|tarde|días?|semanas?|mes(?:es)?|horas?|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain|matin|soir|après-midi|jours?|semaines?|mois|heures?|segunda|terça|quarta|quinta|sexta|amanhã|noite|dias?|mês|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|morgen|abend|tage?n?|wochen?|monate?n?|stunden?|uhr|primavera|verano|printemps|été|frühling|sommer'),
  'غدا|يوم|أيام|أسبوع|شهر|ساعة|صباح|مساء|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت|الأحد',
);
const TODAY = any(w("today|this (?:week|morning|afternoon|evening)|hoy|aujourd'hui|ce soir|cet après-midi|hoje|heute|har'a"), 'ዛሬ|اليوم'), NEG = any(w("not|no|n't|isn't|aren't|don't|doesn't|won't|out|miti|hin\\p{L}*|pas|plus|ne|não|sin|nicht|kein\\p{L}*"), 'አይ\\p{L}*ም|አል\\p{L}*ም|የለ|አልቋል|አለቀ|لا|ليس|نفد|نفذ');
const THERE = any(w("(?:is|are|it's|they're) (?:back|here|in stock|available|there)(?: again)?|(?:have|got) (?:it|them) (?:again|back)|(?:already|again) (?:in stock|available|here)|(?:vuelve a estar|está|hay) (?:disponible|en stock)|(?:est|sont) (?:de nouveau )?(?:disponible|là|en stock)s?|(?:já )?(?:está|estão) disponíve(?:l|is)|(?:ist|sind) (?:wieder )?(?:da|verfügbar|vorrätig)"), 'አሁን አለ|አለን|መጥቷል|ገብቷል', `${L}(?:ni jira|dhufeera|galeera)`, 'متوفر');
// "When 12 students have registered" and "right after you pay" say when, without a date.
const COND = any(w("(?:after|when|once|as soon as|until|as long as|right after|immediately after|depends on when) (?:you|we|the|it|they|your|all|\\d+|\\p{L}+ing)|immediately|by appointment|(?:después de|cuando|tan pronto como|hasta que) \\p{L}+|(?:après|dès que|quand|jusqu'à ce que|sur rendez-vous) ?\\p{L}*|(?:depois de|quando|assim que) \\p{L}+|(?:nach|sobald|wenn|bis) (?:ihrer|der|dem|die|sie|wir|\\d+)"), '(?<!\\p{L})ሲ\\p{L}{2,}|(?<!\\p{L})እንደ\\p{L}+ (?:ወዲያ|ይ|እ)|ወዲያ\\p{L}*|[ከካ]\\p{L}+ በኋላ|እስኪ\\p{L}+|በቀጠሮ', `${L}(?:erga|akkuma|yommuu|yeroo|battalu\\p{L}*)${E}`, 'بعد|عندما|حين'), TELL = any(w("(?:tell|call|text|write|inform|notify) you|let you know"), 'እናሳውቅ|እንነግር|እንደውል', `${L}isin(?:itti)? (?:himna|bilbil|beeksi)\\p{L}*`);
// The hours of the shop say nothing about when a thing comes back.
const HOURS = any(w("open|opens|opening|close|closes|closed|abiert\\p{L}*|abrimos|ouvert\\p{L}*|aberto|geöffnet"), 'ክፍት|እንከፍታ|እንዘጋ|ዝግ', `${L}(?:bana|cufa|bannu|bana[am])\\p{L}*`, 'مفتوح|نفتح');
const GONE_FOR_GOOD = any(w("(?:won't|will not|not) (?:come|be|get|have|coming|getting|having)(?: \\p{L}+){0,3} (?:back|again)|not (?:coming|be) back|(?:will )?never|no longer|not any ?more|discontinued|(?:do not|don't) plan to|stopped selling|for good|last (?:batch|one|ones|piece|pieces)|(?:we )?(?:do not|don't) (?:\\p{L}+ ){0,2}?(?:have|sell|offer) (?:a|an|any)?|we have no"), 'ከእንግዲህ|አይመጣም|አይመለስም|አቁመናል|አንሸጥም|የመጨረሻ\\p{L}* ነ', `${L}(?:lammata|deebi'ee) hin\\p{L}*|${L}hin\\s?(?:deebi'u|dhufu|gurgurru)|${L}dhaabneerra`, w('ya no|nunca|no volverán?|ne \\p{L}+ plus|ne reviendr\\p{L}+ pas|jamais|não mais|não voltar\\p{L}+|nie wieder|nicht mehr'), 'لن يعود|لن تعود');
const wantsBack = (q) => { const s = read(q); if (latinAm(s)) { const g = amharicWords(s).map((x) => x.en); return g.some((x) => /^when/.test(x)) && g.some((x) => /^come back/.test(x)) && !g.some((x) => /^money/.test(x)); } return BACK.test(s) && !OWN_BACK.test(s); };
// "When are you back?" and "When do you open again?" are about the shop itself, and there its hours do answer.
const SELF = any(HOURS.source, w("the (?:shop|store|salon|hotel|restaurant|owner|office)|(?:i|we|you)(?! (?:have|get|stock|bring|sell|restock))"));
const timesIt = (said, q) => { const s = onTopic(said, q); return (GONE_FOR_GOOD.test(s) && !talks(s).length) || sentences(s).some((x) => (!HOURS.test(x) || SELF.test(read(q))) && (TIMES.test(x.replace(new RegExp(NOW.source, 'giu'), ' ')) || (!SOLD.test(x) && !NEG.test(x) && (TODAY.test(x) || THERE.test(x))) || (COND.test(x) && !SOLD.test(x) && !TELL.test(x)) || /(?:from|von|de|ከ)\s?\d{1,2} (?:to|until|bis|a|à|እስከ) \d{1,2}/iu.test(x))); };

// ---- 4. How to reach the shop, where it is, and when it is open. Only a question that is clearly about one of these alone counts.
const PLACE = '(?:shop|store|place|office|branch|salon|hotel|guesthouse|restaurant|cafe|café|pharmacy|market|gym|business|studio|clinic|bakery)', THE = '(?:shop|store|office|branch|salon|pharmacy|guesthouse)';
const DAYS = `(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|mon|tue|wed|thu|fri|sat|sun|on|at|in|the|this|until|till|from|to|and|or|today|now|tomorrow|tonight|every ?day|every|public|holidays?|weekends?|weekdays?|week|days?|morning|afternoon|evening|night|noon|midnight|late|early|also|still|a\\.?m|p\\.?m|o'clock|genna|gena|christmas|easter|fasika|timkat|meskel|eid|ramadan|new year|january|february|march|april|may|june|july|august|september|october|november|december|\\d[\\d:.]*(?:st|nd|rd|th|am|pm)?)`;
const REACH = {
  contact: whole(
    "(?:(?:what(?:'s|s| is| was)|can i (?:have|get)|could i (?:have|get)|may i (?:have|get)|do you have|give me|send me|share|tell me|i need|i want)(?: me)?(?: please)? ?)?(?:(?:your|ur|the|a|any)(?: shop's| shop| store's| store)? ?)?(?:(?:contact|whatsapp|telegram|mobile|phone|telephone|cell|viber) ?)*(?:number|no\\.?|contacts?|contact (?:details?|info(?:rmation)?)|e-?mail(?: address)?|whatsapp|telegram(?: username| channel| address)?)(?: (?:of|for) the shop)?", "(?:what(?:'s|s| is) )?(?:your|ur) (?:phone|telephone|mobile)",
    "how (?:can|do|could|should|may) (?:i|we) (?:contact|reach|call|phone|text|message|write to|talk to|speak to|speak with|get in touch with) (?:you|u|the (?:shop|owner|store)|someone|somebody|a person)(?: (?:on|by|over|via) (?:the )?(?:phone|whatsapp|telegram))?",
    '(?:የሱቁ|የሱቃችሁ|የናንተ|የእናንተ)?\\s*(?:ስልክ\\s?ቁጥር(?:ችሁ|ዎ|ዎት|ው|ን)?|ስልክ\\s?ቁጥራ(?:ችሁ|ችሁን)|ስልካችሁ(?:ን)?|ስልክዎ|ኢሜ[ይል]ላችሁ(?:ን)?|ቁጥራችሁ(?:ን)?)(?:\\s(?:ስንት|ምንድን|ምንድነው|ምን|ነው|ነዉ|ላኩልኝ|ንገሩኝ|ስጡኝ|አላችሁ|አለ|እባካችሁ|እባክዎ|እባክዎን))*', '(?:በምን|እንዴት)(?:\\s(?:ነው|አድርጌ|ብዬ|ስልክ|ልታገኙኝ))*\\s(?:ላግኛችሁ|የማገኛችሁ|ላገኛችሁ|ላነጋግራችሁ|ማነጋገር|ልደውል|ልደውልላችሁ|መደወል|መገናኘት|ላናግራችሁ)(?:\\s(?:እችላለሁ|ይቻላል|እንችላለን|የምችለው|ነው))*',
    `lakkoofs\\p{L}* bilbil\\p{L}*(?: (?:keessan\\p{L}*|suuqichaa|suuqii|isaa|meeqa\\p{L}*|maal\\p{L}*|naaf|nuuf|ergaa|himaa|kennaa|qabdu\\p{L}*|dha))*`, `bilbil\\p{L}* keessan\\p{L}*(?: (?:meeqa\\p{L}*|maal\\p{L}*|naaf|himaa|dha))*`, `akkamitti(?: isin| suuqii)? (?:quunnam|bilbil|dubbis|haasof)\\p{L}*(?: danda\\p{L}*)?`,
    "(?:cuál es |cual es |me da |tienen |tiene )?(?:(?:su|el|un|vuestro) )?(?:número de (?:teléfono|contacto|whatsapp)|(?:su|vuestro) (?:teléfono|número|correo|whatsapp)|correo electrónico)(?: de (?:la tienda|contacto))?|cómo (?:puedo )?(?:contactar|llamar|comunicar)\\p{L}*(?: con ustedes| con la tienda)?", "(?:quel est |quelle est |avez-vous )?(?:un |le |votre )(?:numéro(?: de téléphone)?|téléphone|e-?mail|adresse e-?mail|contact)|comment (?:puis-je |peut-on )?vous (?:contacter|joindre|appeler)",
    "(?:qual é |qual )?(?:o )?(?:(?:seu|vosso) (?:número|telefone|e-?mail|whatsapp|contato|contacto)(?: de \\p{L}+)?|número de (?:telefone|contato|contacto|whatsapp))|como (?:posso )?(?:contactar|contatar|ligar|falar)(?: (?:com|para) (?:vocês|a loja))?", '(?:wie (?:ist|lautet) )?(?:ihre|eure|deine|die) (?:telefon(?:nummer)?|nummer|handynummer|e-?mail(?:-?adresse)?)|wie (?:kann ich|erreiche ich|können wir) (?:sie|euch)(?: \\p{L}*(?:erreichen|kontaktieren|anrufen))?', '(?:ما )?(?:هو )?(?:رقم (?:ال)?(?:هاتف|تلفون|جوال|موبايل)\\p{L}*|رقمكم)|كيف (?:أتواصل|اتواصل|أتصل|اتصل|يمكنني الاتصال)(?: معكم| بكم)?',
  ),
  place: whole(
    `(?:so )?where(?:'s| is| are| r)? (?:you|u|you guys|(?:your|ur) (?:(?:main|new|nearest|physical|actual|other) )?${PLACE}|(?:the|this) ${THE})(?: guys)?(?: (?:located|based|found|situated))?(?: (?:in|at) (?!the)[\\p{L} ]{2,25})?`, `(?:(?:what(?:'s|s| is)|can i (?:have|get)|give me|send me|tell me|share)(?: me)? ?)?(?:your|ur|the|this)?(?: (?:exact|full|shop|store|shop's|\\p{L}+'s))* ?(?:address|location)(?: of (?:your|the) ${PLACE})?`, `how (?:do|can) i (?:get to|find) (?:you|(?:your|the) ${THE})|where can i (?:find|visit) (?:you|(?:your|the) ${THE})`,
    '(?:(?:ሱቃችሁ|ሱቁ|መደብራችሁ|ሆቴላችሁ|ሆቴሉ|አድራሻችሁ|አድራሻው|አድራሻ|እናንተ)\\s*)?(?:የት|የት ቦታ|የት አካባቢ|የት ጋ)\\s*(?:ናችሁ|ትገኛላችሁ|ነው የምትገኙት|ነው ያላችሁት)|(?:ሱቃችሁ|ሱቁ|መደብራችሁ|ሆቴላችሁ|ሆቴሉ|አድራሻችሁ|አድራሻው|አድራሻ|ቦታችሁ)\\s*(?:የት|የት ቦታ|የት አካባቢ|የት ጋ)\\s*(?:ነው|ነዉ|ይገኛል|ነው የሚገኘው|ነው ያለው)?', 'አድራሻ(?:ችሁ|ችሁን|ው|ውን|ዎ)?(?: (?:ምንድን|ምንድነው|ምን|የት|ንገሩኝ|ላኩልኝ))?(?: ነው)?',
    "(?:(?:suuqiin|suuqni|suuqii|dukkaanni|hoteelli|teessoon|teessoo)(?: keessan\\p{L}*| isaa)?\\s*)(?:eessa|eessatti|eessaa)(?: (?:jira\\p{L}*|dha|argam\\p{L}*))?|(?:isin )?eessa(?:tti)? (?:jirtu\\p{L}*|jirtan\\p{L}*|argamtu\\p{L}*)", 'teessoo(?:n)?(?: suuqii)? keessan(?:ii)?(?: maali\\p{L}*| eessa\\p{L}*)?',
    'dónde (?:están|está|queda|se encuentra|quedan)(?: (?:la|su|el|ustedes|ubicad\\p{L}+|tienda|local|negocio))*|(?:cuál es )?(?:la|su) dirección(?: de la tienda)?', "où (?:êtes[- ]vous|se trouve|est|se situe)(?: (?:le|votre|la|magasin|boutique|situés?))*|(?:quelle est )?votre adresse", 'onde (?:fica|está|estão|vocês (?:ficam|estão)|ficam)(?: (?:a|vocês|sua|loja))*|(?:qual é )?(?:o seu|o vosso|o) endereço', 'wo (?:ist|sind|seid|finde ich|befindet sich|liegt)(?: (?:der|das|ihr|euer|sie|laden|geschäft))*|(?:wie ist )?(?:ihre|eure) adresse', '(?:أين|اين|وين) (?:أنتم|انتم|المحل|المتجر|موقعكم|محلكم|متجركم|يقع (?:المحل|المتجر|محلكم|متجركم))|(?:ما )?(?:هو )?(?:عنوانكم|عنوان المحل|موقعكم)',
  ),
  hours: whole(
    `(?:(?:what time|when|until when|till when|how late|from when)(?: do| does| are| is| will| did)? (?:you|u|(?:your|the) ${THE}|your ${PLACE})(?: guys)?(?: still)? (?:open|close|opened|closed|be open)|are (?:you|u)(?: guys)?(?: still)? (?:open|closed)|is (?:your ${PLACE}|the ${THE}) (?:open|closed)|(?:what (?:are|is) )?(?:your |the )?(?:opening|working|business|store|shop) (?:hours|times?)|(?:what are )?your (?:hours|timings?))(?:[ ,/-]+${DAYS})*`,
    "(?:(?:abren|cierran|están abiertos)|(?:ouvrez[- ]vous|fermez[- ]vous|êtes[- ]vous ouverts?)|(?:abrem|fecham|estão abertos)|(?:haben sie|habt ihr|sind sie|seid ihr) (?:am \\p{L}+ )?(?:geöffnet|offen|auf))(?:[ ,]+(?:el|los|la|le|les|o|a|os|as|am|an|um|de|do|du|no|aos?|en|y|et|e|und|hoy|hoje|heute|aujourd'hui|\\p{L}*(?:day|tag|abend)|lunes|martes|miércoles|jueves|viernes|sábados?|domingos?|festivos|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|segunda|terça|quarta|quinta|sexta|feriados?))*", "(?:(?:a qué hora|cuándo|hasta qué hora) (?:abren|cierran)|(?:cuál es )?(?:el|su) horario|horario(?: de \\p{L}+)?|(?:à quelle heure|quand)(?: est-ce que vous)? (?:ouvrez|fermez)[- ]?(?:vous)?|(?:quels sont )?(?:vos|les) horaires(?: d'ouverture)?|(?:a que horas|quando) (?:abrem|fecham)|(?:qual é )?o horário(?: de \\p{L}+)?|(?:wann|bis wann) (?:haben|habt|öffnen|schließen|sind)(?: sie| ihr)?(?: geöffnet| offen| auf)?|(?:wie sind )?(?:ihre|eure|die) öffnungszeiten|ist (?:\\p{L}+ ){0,3}geöffnet)", '(?:متى )?(?:تفتحون|تغلقون|تفتح|تغلق|مفتوحون|مفتوح)(?: (?:اليوم|يوم|ال\\p{L}+))*|(?:ما (?:هي )?)?(?:ساعات (?:العمل|الدوام)|دوامكم|أوقات العمل)',
  ),
};
// For Amharic and Afaan Oromo each word has to belong to a question about the hours, so "how do you open the box" is none.
const HOUR_AM = /^(?:ክፍት|ዝግ|ናችሁ|ነው|ነዉ|አላችሁ|(?:ት|የምት)(?:ከፍታ|ዘጋ)ላችሁ|(?:የም)?ት(?:ከፍቱ|ዘጉ)\p{L}*|ስንት|ከስንት|እስከ|በስንት|መቼ|ሰዓት|ሰዓቱ|ሰዓታችሁ|ሰአት|የ[ሥስ]ራ|ላይ|ጀምሮ|ድረስ|ዛሬ|ነገ|አሁን|ማታ|ጠዋት|ከሰዓት|በኋላ|ምሽት|ሌሊት|ቀን|ቀኖች|በየትኛው|በየትኞቹ|በየቀኑ|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ሀሙስ|ዓርብ|አርብ|ቅዳሜ|እሁድ|እና|ወይ|ወይም|ወይስ|ሱቁ|ሱቃችሁ|በዓል|በበዓል|የበዓል|ገና|በገና|ፋሲካ|ጥምቀት|ሰላም|እባካችሁ|እባክዎ|ምንድን|የ?ከ?በ?(?:ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ዓርብ|ቅዳሜ|እሁድ)|\d[\d:.]*)$/u, OPEN_AM = /ክፍት ናችሁ|ዝግ ናችሁ|ትከፍታላችሁ|ትዘጋላችሁ|የምት(?:ከፍቱ|ዘጉ)|የ[ሥስ]ራ ሰዓ/u;
const HOUR_OM = /^(?:guyyaa\p{L}*|guyyoota|dilbat\p{L}*|sanbat\p{L}*|wiixat\p{L}*|kibxat\p{L}*|roobii\p{L}*|kamis\p{L}*|jimaat\p{L}*|sa'aati\p{L}*|meeqa\p{L}*|yoom|hanga|irraa|eegalee|kam|bantu\p{L}*|cuftu\p{L}*|bantan\p{L}*|cuftan\p{L}*|banaa|cufaa|dha\p{L}*|jirtu\p{L}*|hojii\p{L}*|keessan\p{L}*|har'a|boru|amma|galgala\p{L}*|ganama\p{L}*|ayyaana\p{L}*|fi|ykn|suuqiin|suuqni|maaloo|\d[\d:.]*)$/iu, OPEN_OM = /(?<!\p{L})(?:bantu|cuftu|bantan|cuftan|banaa|sa'aatii hojii)/iu;
const only = (q, re) => (q.match(/[\p{L}\p{M}\p{N}':.]+/gu) || []).every((x) => re.test(x.replace(/[:.]+$/, '')));
// Any of these makes it a question about something else too, or about something else alone.
const ELSE = any(
  w("deliver\\p{L}*|shipp?\\p{L}*|prices?|costs?|how much|pay\\p{L}*|return\\p{L}*|orders?|ordered|book(?:ing)?|buy|refund|warranty|discount|sell|parking|cancel|kitchen|breakfast|lunch|dinner|because|if|made|from where|but|my|mine|(?:shop|store) number"),
  'ማድረስ|ታደርሳ|ዋጋ|ብር(?!\\p{L})|መክፈል|ክፍያ|መመለስ|ማዘዝ|ትዕዛዝ|ቀጠሮ|መግዛት|ዋስትና|ቅናሽ|ቁርስ|ምሳ|እራት|ከሆነ|ቁጥሬ|ስልኬ', `${L}(?:geess|geejjib|gatii|qarshi|kaffal|deebis|ajaj|beellam|bitu|bitach|wabii|yoo(?!m)|koo(?!\\p{L}))\\p{L}*`,
  w('enví\\p{L}*|entrega\\p{L}*|precio|pagar|livr\\p{L}*|prix|payer|preço|liefer\\p{L}*|preis|zahlen|desayuno|petit-déjeuner'), 'توصيل|سعر|دفع',
);
// A word that is not known makes a question in Latin letters uncertain, and then the second check decides.
const EASY = /^(?:hello|please|how are you|good morning|thank you|is, or are|you \(the shop\) are|shop|what|where|when|how(?! long)|how much, or how many|tell me|send me, or send|give me|this|that|now|today|tomorrow|to, or towards|with|place, or area|you are found|near|road|in, or inside|on|can I|is it possible|can you|I want|to look for|me, or for me|hour, o'clock|opening hours|open|closed|until|to begin|address|phone|number|to call|to talk|to write|every day|holiday|morning|afternoon|evening|day|\p{Lu}\p{L}+day|or|and|yes|only)/u;
const FILLER = /^(?:wey|woy|ebakih|eski|esti|ga|na|nat|be|le|ke|ye|the|shop|store|location|email|whatsapp|telegram|contact|username|lay|exact|number|phone|address|open|close|closed|ok|okay|hi|hey|hello|please|pls)$/;
function latinTopic(q) {
  const found = amharicWords(q), g = found.map((x) => x.en), has = (re) => g.some((x) => re.test(x)), said = ` ${q.toLowerCase()} `;
  if (g.some((x) => !EASY.test(x)) || ELSE.test(q)) return '';
  let rest = said; for (const x of found) rest = rest.replace(x.w, ' ');
  if ((rest.match(/[\p{L}\p{N}]+/gu) || []).some((x) => !FILLER.test(x))) return '';
  const hours = has(/^(?:open$|closed|opening hours)/), when = has(/^(?:hour|when)/), contact = has(/^(?:phone number|to call|to talk)/) || (has(/^number/) && !hours && !when && !has(/^day/)) || /\s(?:email|contact|whatsapp|telegram|phone number)\s/.test(said.replace(/[?!.,]/g, ' ')), place = (has(/^where/) || has(/^address/)) && !when && !has(/^how much/);
  return [contact && 'contact', hours && 'hours', place && !contact && 'place'].filter(Boolean).join('+');
}
// 'contact', 'place', 'hours', or '' when it is another question, more than one, or not clear.
function topicOf(question) {
  const q = read(question).trim(); if (!q || q.length > 200) return '';
  if (latinAm(q)) { const t = latinTopic(q); return REACH[t] ? t : ''; }
  if (ELSE.test(q)) return '';
  if ((OPEN_AM.test(q) && only(q, HOUR_AM)) || (OPEN_OM.test(q) && only(q, HOUR_OM))) return 'hours';
  if (/^[^\p{L}]*(?:do you have|i need|i want|can i (?:have|get))(?!\p{L})/iu.test(q) && !/(?<!\p{L})(?:your|ur|phone|telephone|mobile|contact (?:number|details?|info\p{L}*)|whatsapp|telegram|viber|e-?mail|address|location)(?!\p{L})/iu.test(q)) return '';
  const hit = Object.keys(REACH).filter((k) => REACH[k].test(q)); return hit.length === 1 ? hit[0] : '';
}
const CHANNEL = any('[\\w.+-]+@[\\w-]+\\.\\w+|(?<![\\w.])@\\w{3,}|https?://|(?<!\\p{L})(?:www\\.|t\\.me/)|(?<![\\p{L}\\p{N}])[\\p{L}\\d-]{2,}\\.(?:com|net|org|et|io|me|shop|example|gl)(?!\\p{L})', w('telegram|whatsapp|viber|messenger|facebook|instagram|tiktok|e-?mail|chat|p\\.?o\\.? box'), 'ቴሌግራም|ዋትስ ?አፕ|ፌስቡክ|ኢንስታግራም|ቲክቶክ|ኢሜይል|ኢሜል|ፖ\\.?ሳ\\.?ቁ|تيليجرام|تلغرام|واتساب|فيسبوك|انستغرام');
// Seven to twelve digits that are no amount of money are a phone number. A short one needs a word such as "call" beside it.
const dial = (s) => (s.replace(new RegExp(AMOUNT.source, 'giu'), ' ; ').match(/\+?\(?\d[\d\s().,/-]{4,}\d/g) || []).some((x) => { const n = x.replace(/\D/g, '').length; return n >= 7 && n <= 13 && (n < 13 || x.startsWith('+')); }) || (/(?<!\d)\d{3,6}(?!\d)/.test(s.replace(new RegExp(AMOUNT.source, 'giu'), ' ; ')) && any(w('call|dial|phone|number|ring|llame|appelez|ligue|rufen'), 'ይደውሉ|ደውሉ|ስልክ|መደወ', `${L}bilbil\\p{L}*`, 'اتصل').test(s));
const NOPHONE = any(w("no (?:phone|telephone|number|email)|(?:don't|do not) have (?:a |any )?(?:phone|telephone|number|email|whatsapp|telegram)|without (?:a )?phone|no tenemos (?:teléfono|número)|pas de (?:téléphone|numéro)|não temos (?:telefone|número)|kein(?:e)? (?:telefon\\p{L}*|nummer)"), 'ስልክ(?: ቁጥር)? የለ\\p{L}*', `${L}bilbil\\p{L}* hin\\p{L}*`, 'ليس (?:لدينا|عندنا) (?:رقم )?هاتف|لا يوجد هاتف');
const HERE = any(w("(?:write|ask|message|text|leave|send|contact|talk)(?: (?:to )?(?:us|it|me|your \\p{L}+|a message|your question))?(?: \\p{L}+){0,2} here|right here|this chat|come (?:by|to|in|and see)|visit us|aquí|ici|aqui|hier"), 'እዚህ|እዚሁ|ይምጡ|ብቅ ይበሉ', `${L}(?:asitti|as irratti|kottaa|koottaa)`, 'هنا');
const NOSHOP = any(w("(?:come|drive|go) to (?:you|your|the customer)|no fixed (?:place|address|location)|vamos (?:nosotros )?(?:a|até) (?:a )?(?:su|sua|você)|chez vous|(?:lugar|sitio) fijo|lugar fixo|(?:kommen|fahren) zu (?:ihnen|euch)|no (?:physical |walk-in )?(?:shop|store|premises|address)|(?:don't|do not) have (?:a |any )?(?:physical )?(?:shop|store|address|premises)|(?:only )?(?:online|internet)(?: only)?|tienda física|loja física|pela internet|por internet|sur internet|en ligne|en línea"), 'ሱቅ የለ\\p{L}*|ቋሚ ቦታ የለ\\p{L}*|እንመጣለን|ኦንላይን|በኢንተርኔት|በኢንተርኔት', `${L}(?:suuqii hin qabn\\p{L}*|bakka dhaabbataa hin\\p{L}*|(?:ni )?dhufna|toora interneetii\\p{L}*|onlaayinii\\p{L}*)`, 'أونلاين|نأتي إل\\p{L}*|مكان ثابت|عبر الإنترنت|ليس لدينا محل');
const SPOT = any(
  w("near(?:by)?|next to|next door|opposite|behind|beside|across|in front of|by the|at the|close to|facing|under|inside|above|between|(?:to the )?(?:left|right) of|from the|on foot|upstairs|downstairs|roof|floor|street|st|road|rd|avenue|building|mall|square|plaza|centre|center|corner|station|airport|area|district|neighbou?rhood|around the|around (?:\\p{Lu}\\p{L}+)|map|block|gate|tower|town|city|branch|branches|kebele|woreda|subcity|sub-city|house (?:no\\.?|number|\\d+)|merkato|piass?a|\\d+\\.\\d{3,}, ?\\d+\\.\\d{3,}"),
  'አጠገብ|ፊት\\s?ለፊት|ጀርባ|ሕንፃ|ህንፃ|ሕንጻ|ህንጻ|ፎቅ|አካባቢ|መንገድ|አደባባይ|ሰፈር|ገበያ|ከተማ|ጎን|ቀጥሎ|ኋላ|ስር|ቀበሌ|ወረዳ|ክፍለ ከተማ|እንገኛለን|የምንገኘ|ይገኛል|ቅርንጫፍ', `${L}(?:cina|bira|fuul|duuba|gamoo|darbii|naannoo|daandii|magaala|gabaa|keessa(?!n)|jala|gubbaa|aanee|ganda|aanaa)\\p{L}*`,
  w('calle|avenida|cerca|frente|edificio|piso|plaza|junto|al lado|detrás|rue|près|étage|immeuble|face|côté|derrière|rua|perto|andar|prédio|ao lado|atrás|straße|strasse|neben|gegenüber|hinter|\\d+\\. stock|gebäude|nähe'), `شارع|بجانب|بجوار|قرب|مقابل|مبنى|الطابق|ميدان|خلف|أمام|${L}حي${E}|${L}في \\p{L}+`,
);
// A name with a capital letter that does not begin the sentence, "we are in yirgalem", or "ቦሌ ነን" (we are in Bole).
const NAMED = /(?<=[\p{L}\p{M}\d,;:]\s+)(?!(?:AM|PM|Mon|Tues|Wednes|Thurs|Fri|Satur|Sun|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|January|February|March|April|May|June|July|August|September|October|November|December|I|We|Our|You|The|Telebirr|CBE|Telegram|Visa|Mastercard|(?:Sanbat|Dilbat|Wiixat|Kibxat|Roob|Kamis|Jimaat)\p{L}*)(?!\p{L}))\p{Lu}[\p{L}'’-]{2,}/u, WE_ARE = /(?<!ክፍት|ዝግ|ሰዓት|ዝግጁ)(?<=\p{L})\s(?:ነን|ላይ ነው|ላይ ነን|ውስጥ ነን|ውስጥ ነው)|(?<!\p{L})(?:we are|we're|we sit|find us|located|(?:shop|store|place|it) is) (?:in|at|on|near|by) \p{L}+/iu;
const short = (s) => (s.match(/[\p{L}\p{N}'-]+/gu) || []).length <= 3 && !TIMES.test(s) && !HOURS.test(s) && !AMOUNT.test(s) && !BARE.test(s) && !/^\P{L}*(?:we|it|i|our|you)(?!\p{L})/iu.test(s);
const BARE = any(w("yes|no|yeah|yep|sure|of course|certainly|not (?:now|today)|we are|eeyyee|eyyee|eyyen|lakki|miti|sí|si|claro|por supuesto|lamentablemente|oui|bien sûr|non|malheureusement|sim|não|infelizmente|ja|nein|natürlich|leider"), 'አዎ(?:ን)?(?!\\p{L})|(?<!\\p{L})አይ(?!\\p{L})|አይደለ\\p{L}*|አን(?:ከፍት|ዘጋ)ም', `(?<!\\p{L})(?:نعم|لا|بالتأكيد|طبعا)(?!\\p{L})`);
const ALWAYS = any('24\\s?/\\s?7', w("always|any ?time|24 hours|around the clock|never closed|by appointment|appointment only|cita previa|con cita|sur rendez-vous|nach vereinbarung|com hora marcada|siempre|toujours|sempre|immer"), 'ሁልጊዜ|ሁል ጊዜ|ሁሌም|በየቀኑ|ሙሉ ቀን|በማንኛውም ጊዜ|በቀጠሮ', `${L}(?:yeroo hunda|guyyaa hunda|yeroo barbaaddan\\p{L}*|beellam\\p{L}*)`, 'دائما|في أي وقت|بموعد');
// "From 9 to 6", "9-18", "at nine" and "ጠዋት 3" are hours, and so is every small number that is no money, day count or size.
const CLOCK = (s) => /(?<![\d.,])(?:[01]?\d|2[0-4])(?:[:.h]\d{2})?(?![\d]|[.,]\d)/u.test(s.replace(new RegExp(AMOUNT.source, 'giu'), ' ').replace(/\d+ ?(?:days?|weeks?|months?|years?|%|kg|ቀን|ሳምንት|guyyaa|días|jours|tage|dias|أيام)(?!\p{L})|(?:within|in) \d+ \p{L}+/giu, ' ')) || any(w("(?:at|from|until|till|by) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)|o'clock"), 'التاسعة|الثامنة|السابعة|السادسة|العاشرة|الخامسة').test(s);
const CLOSED = any(w('(?:open|closed)(?! to )|cerrad\\p{L}*|abiert\\p{L}*|abrimos|cerramos|fermé\\p{L}*|ouvert\\p{L}*|fechad\\p{L}*|abert\\p{L}*|geschlossen|geöffnet|offen|zu'), 'ዝግ|ክፍት|እንዘጋ|እንከፍት', `${L}(?:cuf|ban)\\p{L}*`, 'مغلق|مفتوح|نفتح|نغلق');
const NUMBER_ASKED = any(w('number|phone|telephone|mobile|e-?mail|número|teléfono|correo|numéro|téléphone|telefone|telefon\\p{L}*|nummer|silk\\p{L}*|slk\\p{L}*|[kq]u?t[iue]?r\\p{L}*'), 'ቁጥር|ቁጥራ|ስልክ|ስልካ|ኢሜ', `${L}(?:lakkoofs|bilbil\\p{L}* keessan)\\p{L}*`, 'رقم');
const covers = {
  contact: (s, q) => CHANNEL.test(s) || dial(s) || NOPHONE.test(s) || HERE.test(s) || (/^[^\p{L}]*(?:do|have|አላችሁ|አለ)|አላችሁ|qabdu/iu.test(q) && BARE.test(s)) || (!NUMBER_ASKED.test(q) && (covers.place(s, q) || denied(s))),
  place: (said, q) => { const s = onTopic(said, q); return SPOT.test(s) || CHANNEL.test(s) || NAMED.test(s) || NOSHOP.test(said) || placesIn(s).size > 0 || WE_ARE.test(s) || (short(said) && s.length > 0); },
  hours: (said, q) => { const s = onTopic(said, q); return (TIMES.test(s) || HOURS.test(s) || ALWAYS.test(s) || CLOSED.test(s) || CLOCK(s) || (COND.test(s) && !TELL.test(s)) || /(?<!\p{L})(?:gone|dhumu|acaban|weg)(?!\p{L})/iu.test(s)) || (!/(?:what|when|how|hours|ስንት|መቼ|sint|meche|meeqa|yoom|cuándo|qué|quand|quelle|quando|que horas|wann|متى)/iu.test(q) && BARE.test(s)); },
};
const WHAT = { contact: 'it was asked how to reach the shop, and it gives no number, no address to write to and no link', place: 'it was asked where the shop is, and it names no place', hours: 'it was asked when the shop is open, and it gives no time, no day and not whether it is open or closed' };

// The part that goes to the owner is short, such as "the price", "when it comes back" or "where the shop is".
const leftPrice = (m) => !!m && (!!wantsPrice(m) || any(w('prices?|costs?|how much|waga|sint|gatii\\p{L}*|meeqa|precio|prix|combien|cuánto|preço|quanto|preis|kostet'), 'ዋጋ|ስንት|سعر|بكم|ثمن').test(read(m)));
const leftBack = (m) => !!m && (wantsBack(m) || any(w("when|again|back|date|day|yoom|deebi\\p{L}*|guyyaa|cuándo|fecha|quand|date|quando|data|wann|datum"), 'መቼ|እንደገና|ቀን|متى|تاريخ').test(read(m)));
const LEFT = {
  contact: any(w('phone|number|contacts?|e-?mail|telegram|whatsapp|silk\\p{L}*|k?q?utir\\p{L}*|teléfono|número|téléphone|numéro|telefone|telefon\\p{L}*'), 'ስልክ|ቁጥር|ኢሜ|هاتف|رقم', `${L}bilbil\\p{L}*`), place: any(w('where|address|location|dónde|dirección|où|adresse|onde|endereço|wo|yet|adrash\\p{L}*'), 'የት|አድራሻ|أين|عنوان', `${L}(?:eessa|teessoo|iddoo)\\p{L}*`),
  hours: any(w('hours|open\\p{L}*|clos\\p{L}*|horario|horaires|horário|öffnungszeiten|kift|seat'), 'ሰዓት|ክፍት|ከፍት|ዘጋ|ዝግ|ساعات', `${L}(?:ban|cuf|sa'aatii)\\p{L}*`),
};
const left = (m, topic) => !!m && (topicOf(m) === topic || LEFT[topic].test(read(m)));

// What is wrong with this answer, or ''. `missing` is the part that goes to the owner, and nobody expects that part from the answer.
export function besideIt(question, answer, sources, missing = '') {
  const s = read(answer), used = read(sources.join('\n')), said = talks(s);
  if (said.length && !(LATER.test(s) && LATER.test(used))) { const known = talks(used); if (said.some((k) => !known.includes(k))) return 'it says what the shop has not said, or speaks of "the facts", and that answers nothing. When the facts do not hold what was asked, the question goes to the owner'; }
  const q = read(question), price = wantsPrice(question);
  // The shop's own facts say that it is not known yet. Then that is the answer, and there is no better one.
  if (said.length) return '';
  if (price && !leftPrice(missing) && !pricesIt(price, s, used, q)) return 'it was asked for a price, and it gives none and does not say that it is free';
  if (wantsBack(question) && !leftBack(missing) && !timesIt(s, q)) return 'it was asked when something comes back or arrives, and it gives no time and no date';
  const topic = topicOf(question);
  if (topic && !left(missing, topic) && !covers[topic](s, q)) return WHAT[topic];
  return '';
}
// A part goes to the owner, and what is left for the visitor answers nothing: the one thing that was asked is the part that goes. A question with
// more than one thing in it is left to the second check, because the other half may be answered.
const MORE = any('[?？፧؟][^?？፧؟]*[?？፧؟]', '[,;፣፤]|&|\\+', w('and|also|with|or|plus|fi|akkasumas|yookiin|moo|y|et|e|und|ou|o|oder'), 'እና|እንዲሁም|ወይም|ወይስ|(?<=\\s)و');
export function nothingAnswered(question, answer, missing, sources = []) {
  if (!missing) return false;
  const s = read(answer), q = read(question), topic = topicOf(question);
  if (topic) return left(missing, topic) && !covers[topic](s, q);
  if (MORE.test(q)) return false;
  const price = wantsPrice(question);
  return Boolean(price && leftPrice(missing) && !pricesIt(price, s, read(sources.join('\n')), q)) || (wantsBack(question) && leftBack(missing) && !timesIt(s, q));
}
export const asks = { wantsPrice, wantsBack, topicOf };
// Makes the patterns ready in small steps after a start, so that no first visitor has to wait for them.
export function warm(step = (f) => { setImmediate(f).unref?.(); }) {
  warmDanger(step);
  warmLatin(step);
  const list = [['How much is it?', 'It is there.'], ['When will it be back?', 'It is sold out.'], ['Where are you?', 'We sell pots.'], ['What is your phone number?', 'We sell pots.'], ['When are you open?', 'We sell pots.'], ['ዋጋው ስንት ነው?', 'አለን።'], ['selam suk yet nachihu', 'አለን።'], ['Gatiin meeqa?', 'Ni jira.']];
  const go = () => { const [q, a] = list.shift(); besideIt(q, a, ['x']); nothingAnswered(q, a, q); if (list.length) step(go); }; step(go);
}
