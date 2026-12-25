// A true answer that does not answer the question, so the owner would never hear of it: "It is available. The shop has not given a price", or
// "It is sold out right now" to somebody who asked when it comes back. The real test of 25 December 2026 showed both. Plain code stops them here.
import { FREE } from './claims.js';
import { oneMark } from './digits.js';
import { guessLang, script } from './lang.js';
import { amharicWords } from './latin.js';
import { CURRENCY } from './money.js';
import { placesIn } from './places.js';
import { SOLD } from './sold.js';

const L = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])';
const any = (...parts) => new RegExp(parts.join('|'), 'iu'), w = (s) => `${L}(?:${s})${E}`;
const read = (s) => oneMark(String(s || '')).replace(/[\u2018\u2019\u02bc\u02bb`]/g, "'");

// ---- 1. Talk about what the shop has not said. It is allowed where the shop's own facts talk like that, whatever the language of the answer.
const TOLD = 'given|said|listed|mentioned|specified|stated|provided|told|shared|published|written|indicated|noted|confirmed|named';
const ABOUT = 'price|prices|cost|costs|date|dates|time|times|amount|information|info|details?|answer';
const TALK = {
  said: any(
    w(`(?:has|have|had)(?:n't| not| never) (?:yet |been |yet been )?(?:${TOLD})`), w(`(?:do|does|did)(?:n't| not) (?:say|mention|list|specify|state|indicate|tell)`), w(`(?:do|does|did)(?:n't| not) (?:give|provide|include|show|have) (?:a |an |the |any |its |their |this |that )?(?:${ABOUT})`),
    w('(?:is|are|was|were)(?:n\'t| not) (?:yet )?(?:listed|mentioned|specified|stated|known|indicated)'), w(`(?:${ABOUT})[^.!?]{0,40} (?:is|are|was|were)(?:n't| not) (?:yet )?(?:${TOLD}|set|available|there)`), w(`no (?:exact |fixed |set |specific |further |more |other )?(?:${ABOUT}|mention)(?: [\\p{L}']+){0,4} (?:given|listed|mentioned|specified|stated|provided|available|known|set)`),
    w("(?:i|we)(?: really)? (?:don't|do not) know|(?:i am|i'm|we are|we're) not sure|(?:can't|cannot|can not|unable to) (?:say|tell|confirm)|unspecified"),
    'አል(?:ተ)?(?:ገለ|ጠቀ|ዘረዘ|ነገ|ናገ|ጻ|ፃ|መዘገ|ታወ|ቀመ)\\p{L}{1,3}ም', '(?:ዋጋ|ቀን|መረጃ)[^።?!]{0,40}አል(?:ተ)?ሰጠ?\\p{L}{0,3}ም', 'አናውቅም|አላውቅም|አይታወቅም|አይገልጽም|አይገልፅም|አይጠቅስም|አይናገርም',
    `${L}hin\\s?(?:ibs|him|tuq|eer|caqas|tarree|tarreef|barreef|beek)\\p{L}*`, `${L}(?:gatii|guyyaa|odeeffannoo)\\p{L}*[^.?!]{0,40} hin\\s?kenn\\p{L}*`,
    w('no (?:ha|han|se ha|está|ha sido) (?:dado|dicho|indicad[oa]|mencionad[oa]|especificad[oa]|publicad[oa])|no (?:indica|menciona|especifica|dice|figura|sé|sabemos)'),
    w("n'(?:a|ont|est|a été) (?:pas|rien|pas encore|pas été) (?:donné|dit|indiqué|précisé|mentionné|communiqué|connu)e?s?|ne (?:dit|précise|mentionne|donne|sais|savons) (?:pas|rien)"),
    w('não (?:informou|indicou|mencionou|disse|especificou|deu|diz|informa|menciona|indica|sei|sabemos)|não (?:foi|está|é) (?:informad[oa]|indicad[oa]|mencionad[oa]|especificad[oa]|conhecid[oa])'),
    w('(?:nicht|kein\\p{L}*(?: \\p{L}+)?) (?:angegeben|genannt|erwähnt|gesagt|mitgeteilt|bekannt)|weiß (?:ich |das )*nicht|wissen (?:wir )?(?:das )?nicht'),
    'لم (?:يذكر|يحدد|تذكر|تحدد|يعط|تعط|يقل|تقل|يتم ذكر|يتم تحديد)|غير (?:مذكور|محدد|معروف)|لا (?:أعرف|نعرف|يذكر|تذكر)',
  ),
  info: any(
    w("no (?:further |other |more |specific |exact )?(?:information|info|details?|data|mention)|(?:don't|do not|doesn't|does not) have (?:any |the |that |this |enough |further |more )?(?:information|info|details?|data)|without (?:any )?information"),
    'መረጃ[^።?!]{0,30}(?:የለ\\p{L}*|አል\\p{L}+ም|አይ\\p{L}+ም)', `${L}(?:odeeffannoo|ragaa)\\p{L}*[^.?!]{0,30} (?:hin|miti)`,
    w("(?:no hay|no tengo|no tenemos|sin) (?:ninguna )?información|(?:aucune|pas d')\\s?informations?|(?:não há|não tenho|não temos|sem) informaç(?:ão|ões)|keine (?:informationen|information|infos|angaben?)"), '(?:لا توجد|لا يوجد|لا تتوفر|ليس لدي|ليس لدينا|ليست لدي) (?:أي )?معلومات',
  ),
  facts: any(w("(?:the|these|those|our|my|your|given|shop's|provided|available) facts?(?! that)|according to facts|the (?:information|info|details) (?:i|we) (?:have|was given|were given)|(?:information|info) (?:provided|given)"), 'እውነታ\\p{L}*', `${L}(?:dhugaalee|ragaalee)\\p{L}*`, w('los hechos|les faits|os fatos|os factos|(?:die|den) fakten'), 'الحقائق'),
};
const talks = (s) => Object.keys(TALK).filter((k) => TALK[k].test(s));

// ---- 2. A price was asked for. "Meeqa" in Afaan Oromo and "ስንት" in Amharic ask for any number: hours, days, rooms, a phone number.
const OTHER_AM = 'ሰዓት|ሰአት|ቀን|ቀናት|ደቂቃ|ሳምንት|ወር|ዓመት|አመት|ዕድሜ|እድሜ|ቁጥር|ስልክ|ፎቅ|ሰው|ሰዎች|ክብደት|ርዝመት|ርቀት|ብዛት|መጠን|ጊዜ|ስፋት|ሜትር';
const OTHER_OM = "sa'aatii|guyyaa|daqiiqaa|torban|torbee|ji'a|ji'oota|waggaa|umrii|lakkoofs|bilbil|darbii|nama(?!\\s+(?:tokko|lama|sadii))|namoo|ulfaatin|dheerin|fageeny|baay'in|yeroo|meetira|balla";
const HOW_MUCH = /(?<!\p{L})how (?:much|mch|mutch)(?!\p{L})(?! (?:memory|storage|space|time|ram|weight|notice|luggage|baggage|water|sugar|salt|warranty|longer|earlier|later|bigger|smaller|of)(?!\p{L}))/iu;
const NOT_COST = /(?<!\p{L})(?:weighs?|hold|need(?! to pay)|left|in stock|do you have|does it have|fits?|safe|take with|give (?:to )?(?:my|a|him|her|them))(?!\p{L})/iu;
const YES_NO = /^\W*(?:do|does|did|is|are|was|were|can|could|will|would|may|have|has)(?!\p{L})/iu;
const PRICE = any(
  w("what(?:'s|s| is| are| was| were| will| would| does| do| did)?(?: [^?.!,]{0,60})? (?:prices?|costs?)(?! (?:include|depend|cover))|what do you charge|(?:prices?|costs?) (?:of|for|per)"), '^\\W*prices?(?!\\p{L})|(?<!\\p{L})(?:prices?|cost)(?: (?:pls|plz|please))?\\s*[?!.]*$',
  'ስንት\\s?ብር|ስንት (?:ያወጣ|ያስከፍ|ይከፈ|እከፍ)\\p{L}*|ዋጋ\\p{L}*[^?።፣]{0,30}(?:ስንት|ምን ያህል)|ዋጋ\\p{L}*\\s*[?？፧]?\\s*$', w('waga\\w*|sint (?:birr|bir)'),
  `${L}(?:gatii|gatiin)${E}[^?.,]{0,60}(?:meeqa|hammam|maal)|${L}gatii\\p{L}*\\s*[?]?\\s*$|${L}qarshii (?:isaa |ishee )?meeqa|${L}meeqa\\p{L}* (?:baas|kaffal|gurgur|bita)\\p{L}*`,
  w('cuánto (?:cuestan?|vale[n]?|es|son|cobran?)|cuanto (?:cuestan?|vale[n]?|es|cobran?)|precio (?:de|del|por)|qué precio|combien (?:coûte(?:nt)?|coute(?:nt)?|ça coûte|cela coûte|est-ce|pour)|(?:quel est le |le )?prix (?:de|du|des|pour)|quanto (?:custam?|é|são|fica)|qual (?:é )?o preço|preço (?:de|da|do)|(?:wie ?viel|was) kostet|(?:wie ?viel|was) kosten|preis (?:für|von|der|des)'),
  'كم (?:سعر|ثمن|يكلف|تكلف|تكلفة|السعر)|بكم|ما (?:سعر|هو سعر|ثمن)',
);
const COUNT_AM = new RegExp(`(?:${OTHER_AM})`, 'u'), COUNT_OM = new RegExp(`${L}(?:${OTHER_OM})`, 'iu');
// 'price': surely a price. 'number': a price or a count, and any number answers it. '' is another question.
function wantsPrice(q) {
  const s = read(q);
  if (HOW_MUCH.test(s) && !NOT_COST.test(s)) return 'price';
  if (PRICE.test(s) && !YES_NO.test(s)) return 'price';
  for (const m of s.matchAll(/(?<![\p{L}\p{M}])(?:ስንት (ነው|ነበር|ነዉ|ናቸው)|(?:sint|sent|snt) (?:new|nw|naw|nachew))(?![\p{L}\p{M}])/giu)) {
    const before = s.slice(0, m.index).split(/[.!?።፣,;]/).pop();
    if (!COUNT_AM.test(before) && !/(?<!\p{L})(?:se'?at|sehat|ken|kutir|qutir|silk)/iu.test(before)) return m[1] === 'ናቸው' ? 'number' : 'price';
  }
  const m = /(?<![\p{L}\p{M}'])meeqa(?: ?dha| ta'a| turte?)?\s*(?:[?.!,]|$)/iu.exec(s);
  return m && !COUNT_OM.test(s.slice(0, m.index).split(/[.!?,;]/).pop()) ? 'number' : '';
}
const NUM = '\\d[\\d.,]*', SCALE = '(?:\\s?(?:k|thousand|hundred|million|ሺህ|ሺ|መቶ|kuma|dhibba|mil|mille|tausend|ألف|آلاف))?';
const AMOUNT = new RegExp(`${NUM}${SCALE}\\s?(?:${CURRENCY})|(?:${CURRENCY})\\s?(?:kuma |dhibba )?${NUM}|(?:hundred|thousand|መቶ|ሺህ|ሺ|kuma|dhibba)[\\p{L}\\p{M} ]{0,20}(?:${CURRENCY})|(?:${CURRENCY})\\s?(?:kuma|dhibba)`, 'iu');
const SHARE = any('\\d\\s?%', w("(?:\\d+ )?per ?cent|half|(?:one|a) (?:third|quarter|fifth)|two thirds|walakkaa\\p{L}*|harka \\p{L}*|mitad|moitié|metade|hälfte|por ciento|pour cent|por cento|prozent"), 'ግማሽ|በመቶ|ፐርሰንት|ሩብ|نصف|بالمئة|بالمائة');
// A number that is a time, a size or a count is no price.
const UNITS = "am|pm|a\\.m|p\\.m|kgs?|kilos?|g|gm|gr|mg|ml|cl|l|lit(?:re|er)s?|cm|mm|m|km|gb|tb|mb|mah|w|v|inch(?:es)?|hz|days?|hours?|hrs?|minutes?|mins?|weeks?|months?|years?|people|persons?|guests?|pieces?|pcs|items?|rooms?|floors?|colou?rs?|kinds?|times?|jours?|heures?|días?|horas?|dias?|tage?|stunden?|uhr";
const NO_PRICE = new RegExp(`\\d{1,2}[:.]\\d{2}(?:\\s?[ap]\\.?m)?|(?:january|february|march|april|may|june|july|august|september|october|november|december) \\d{1,2}(?:,? \\d{4})?|${NUM} \\p{L}{3,}s${E}|${NUM}[ -]?(?:(?:${UNITS})${E}|(?:st|nd|rd|th)${E}|ኛ|ኪሎ|ግራም|ሊትር|ሚሊ|ቀን|ቀናት|ሰዓት|ሰአት|ደቂቃ|ሳምንት|ወር|ዓመት|አመት|ሰው|ሰዎች|ፎቅ|ክፍ|ሜትር|ساعة|يوم|أيام|دقيقة)|(?<!\\p{L})(?:sa'aatii|guyyaa|guyyoota|daqiiqaa|kiiloo|kg|liitira|torban|ji'a|darbii|waggaa|nama)\\s?${NUM}`, 'giu');
const WORDS = any(w("tokko|lama|sadii|afur|shan|jaha|ja'a|torba|saddeet|sagal|kudhan|digdama|soddoma|afurtama|shantama|dhibba"), 'አንድ|ሁለት|ሦስት|ሶስት|አራት|አምስት|ስድስት|ሰባት|ስምንት|ዘጠኝ|አሥር|አስር|ሃያ|ሰላሳ|መቶ');
const NOT_FREE = any(w("(?:not|isn't|aren't|never) (?:for )?free"), 'ነ[ፃጻ] አይደለ\\p{L}*', `${L}(?:bilisa|tola) miti`);
const GRATIS = any(FREE, w("included|complimentary|nothing to pay|(?:costs?|pay) nothing|no (?:extra |additional )?(?:cost|charge|fee)s?|incluid[oa]s?|inclus\\p{L}*|incluíd[oa]s?|inbegriffen|enthalten|gratis|gratuit\\p{L}*|kostenlos"), 'ተካቷል|ተካተዋል|ያካትታል|አይከፈል\\p{L}*|አያስከፍል\\p{L}*', `${L}(?:kaffaltii malee|keessatti argama|tola)`, 'مجان|مشمول');
// The shop does not do or sell this at all. That is the rule that decides the case, so it is a full answer. "Not right now" is not.
const NOW = any(w("right now|now|at the moment|currently|today|for now|temporarily|yet|amma|yeroo ammaa|ahora|por ahora|maintenant|actuellement|pour l'instant|agora|no momento|jetzt|derzeit|zurzeit"), 'አሁን|ለጊዜው|ዛሬ|حاليا|الآن');
const NEVER = any(
  w("(?:do not|don't|does not|doesn't|cannot|can't|no longer|never|not) (?:\\p{L}+ ){0,2}?(?:sell|sold|deliver|delivered|offer|offered|repair|fix|do|make|rent|carry|ship|send|accept|take|have|cover|buy|sew|serve|for sale)|we (?:do not|don't|never|no longer) (?!know|say|list|mention|give)\\p{L}+|only (?:deliver|sell|ship|repair|serve)|(?:deliver|sell|ship|repair|serve)\\p{L}* only|no delivery"),
  'አ(?:ን(?!ዱ)|ና(?!ው))\\p{L}{2,8}ም|አናደርስም|አናደርግም|የለንም|የለም|አይሸጥም|አይላክም|አይደርስም|ብቻ (?:ነው )?(?:የምንሸጠ|የምናደርስ|እንሸጣ|እናደርሳ)\\p{L}*', `${L}hin\\s?(?:gurgur|geess|erg|qabn|jir|kenn|suph|hojje|haaromsi|kireess)\\p{L}*|${L}qofa(?:tti|f)? (?:geess|gurgur|erg)\\p{L}*`,
  w("(?:no|não) \\p{L}+(?:amos|emos|imos)|(?:nous )?n[e'] ?\\p{L}+ons (?:pas|plus)|\\p{L}+en (?:wir )?(?:\\p{L}+ ){0,3}(?:nicht|kein\\p{L}*)"), 'لا ن\\p{L}+|لا يوجد',
);
const DEPENDS = any(w("depends?|depending|varies|vary|agree on|negotiable|depende|dépend|hängt|variab?le"), 'ይወሰናል|ይለያያል|እንደ\\p{L}+ (?:መጠን|ዓይነት|አይነት)|በስምምነት', `${L}(?:irratti hundaa\\p{L}*|garaagara|walii ?gal\\p{L}*)`, 'يعتمد|يختلف|حسب');
// Rules of the shop that end the question about a price: it is not allowed, it can not be returned, or the price is only said later. The facts have to
// say so too. "It is sold out right now" is no such rule.
const FORBID = any(
  w("(?:not|never) (?:be )?(?:allowed|permitted|possible|accepted|admitted)|(?:can not|cannot|can't|may not|could not) be \\p{L}+(?:ed|en|ought|old)|no (?:\\p{L}+ ){1,3}(?:allowed|permitted|accepted)|(?:do not|don't|does not|doesn't) (?:allow|permit)|forbidden|prohibited"),
  'አይ(?:ፈቀድ|ቻል|መለስ|ቀየር|ሸጥ|ገባ|ወሰድ)\\p{L}*|ክልክል|የተከለከለ|አንፈቅድ\\p{L}*', `${L}hin\\s?(?:hayyamam|eeyyamam|danda'am|deebi|deebifam|deebisn|jijjiiram)\\p{L}*|${L}dhorkaa\\p{L}*`,
  w("no (?:se )?(?:permit\\p{L}*|acept\\p{L}*|admit\\p{L}*|pueden?)|prohibid\\p{L}*|n[e']\\s?(?:sont|est|peuvent|peut) pas (?:être )?\\p{L}+|interdit\\p{L}*|não (?:são|é|se|podem|pode) (?:ser )?\\p{L}+|proibid\\p{L}*|nicht (?:erlaubt|gestattet|möglich|zurückg\\p{L}*|umgetauscht)|verboten"), 'غير مسموح|ممنوع|لا يمكن|لا يسمح|لا ترد|لا تسترد',
);
const LATER = any(
  w("(?:say|tell|give|know|set|quote|decide|agree on|agree)(?: \\p{L}+){0,2} (?:the |a |its |your )?(?:exact |final )?(?:price|cost)s? (?:when|after|once|at|on|by)(?: \\p{L}+){0,8}|(?:price|cost)s? (?:is |are )?(?:on request|after we see|when we see|once we see|at the shop)|(?:when|once|after) we (?:see|have seen|look at) (?:it|them|your|the)(?: \\p{L}+){0,6}"),
  'ዋጋ[^።]{0,40}(?:ስናይ|ካየን|አይተን|ሲታይ|ከታየ|እናሳውቅ|እንነግር)\\p{L}*|(?:ስናይ|ካየን|አይተን)\\p{L}*[^።]{0,40}ዋጋ', `${L}gatii\\p{L}*[^.]{0,50}(?:yeroo|yommuu|erga) (?:ilaal|arg)\\p{L}*|${L}(?:yeroo|yommuu|erga) (?:ilaal|arg)\\p{L}*[^.]{0,50}gatii`,
  w("precio[^.]{0,30} (?:al ver|cuando)[^.]{0,20}|prix[^.]{0,30} (?:en voyant|quand|après)[^.]{0,20}|preço[^.]{0,30} (?:ao ver|quando)[^.]{0,20}|preis[^.]{0,30} (?:wenn|nachdem|sobald)[^.]{0,20}"), 'السعر[^.]{0,30}(?:عند|بعد)',
);
const rules = (s, used) => [FORBID, LATER].some((r) => r.test(used) && sentences(s).some((x) => r.test(x) && !NOW.test(x) && !SOLD.test(x)));
const sentences = (s) => s.split(/(?<=[.!?።؟;])\s+|\n+/), denied = (s) => sentences(s).some((x) => NEVER.test(x) && !NOW.test(x) && !talks(x).length);
const freeIn = (s) => GRATIS.test(s.replace(new RegExp(NOT_FREE.source, 'giu'), ' '));
function pricesIt(kind, s, used) {
  if (AMOUNT.test(s) || SHARE.test(s) || freeIn(s) || denied(s) || (DEPENDS.test(s) && DEPENDS.test(used)) || rules(s, used)) return true;
  return /\d/.test(kind === 'number' ? s.replace(/\d{1,2}[:.]\d{2}(?:\s?[ap]\.?m)?|\d{1,2}\s?[ap]\.?m/giu, ' ') : s.replace(NO_PRICE, ' ')) || (kind === 'number' && WORDS.test(s));
}

// ---- 3. When does it come back? Only a time, a day or a date answers that, or that it never does.
const BACK = any(
  w('when(?: do| does| did| will| would| is| are| can| could|\'s|s) (?:[^?.!]{0,60} )?(?:back|again|restock\\p{L}*|in stock|available|arrive|arriving|refill\\p{L}*)|when(?: do| does| will| is| are|\'s) (?!i |we |you )(?:[^?.!]{0,60} )?(?:come|coming)|how (?:soon|long) (?:until|till|before) [^?.!]{0,60}(?:back|again|in stock|available|arrives?)|what (?:day|date) [^?.!]{0,60}(?:back|again|in stock|arrives?|come)'),
  'መቼ[^?።!]{0,40}(?:ይመጣ|ይመለሳ|ይገባ|ይኖራ|ይደርሳ|ታመጣ|ታስገባ|ትመልሳ|የሚመጣ|የሚገባ|የሚመለስ|የሚኖረ|እንደገና|ይገኛ|የሚገኘ)\\p{L}*', `${L}yoom[^?.!]{0,50}(?:dhuf|deebi|galu|gala|jiraat|argam|fidd|fida)\\p{L}*`,
  w("cuándo [^?.!]{0,50}(?:vuelven?|volverán?|llegan?|habrá|de nuevo|otra vez)|quand [^?.!]{0,50}(?:revien\\p{L}*|retour|de nouveau|arriv\\p{L}*|en stock)|quando [^?.!]{0,50}(?:voltam?|voltará|chegam?|terão|de novo)|wann [^?.!]{0,50}(?:wieder|zurück|kommt|kommen)"),
  'متى [^?؟]{0,50}(?:يعود|تعود|يتوفر|تتوفر|يرجع|يصل|تصل|سيتوفر)',
);
const TIMES = any(
  '\\d{1,2}:\\d{2}|\\d{1,2}\\s?[ap]\\.?m', w("(?:mon|tues|wednes|thurs|fri|satur|sun)days?|january|february|march|april|may|june|july|august|september|october|november|december|tomorrow|tonight|(?:days?|weeks?|weekends?|months?|years?|hours?|minutes?)|noon|midnight|morning|afternoon|evening|genna|gena|christmas|timkat|timket|epiphany|easter|fasika|meskel|enkutatash|new year|ramadan|eid|harvest|season|rains?|holidays?|daily"),
  'ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ሀሙስ|ዓርብ|አርብ|ቅዳሜ|እሁድ|ነገ|ቀን|ቀናት|ሳምንት|ወር|ዓመት|አመት|ሰዓት|ሰአት|ደቂቃ|ገና|ጥምቀት|ፋሲካ|መስቀል|እንቁጣጣሽ|ረመዳን|ኢድ|መኸር|ክረምት|በዓል', `${L}(?:wiixata|kibxata|roobii|kamisa|jimaata|sanbata|dilbata|boru|guyya|guyyoota|torban|torbee|ji'a|ji'oota|waggaa|sa'aatii|daqiiqaa|ayyaana|bona|ganna)\\p{L}*`,
  w('lunes|martes|miércoles|jueves|viernes|sábado|domingo|mañana|días?|semanas?|mes(?:es)?|horas?|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain|jours?|semaines?|mois|heures?|segunda|terça|quarta|quinta|sexta|amanhã|dias?|mês|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|morgen|tage?n?|wochen?|monate?n?|stunden?'),
  'غدا|يوم|أيام|أسبوع|شهر|ساعة|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت|الأحد',
);
// The hours of the shop say nothing about when a thing comes back.
const HOURS = any(w("open|opens|opening|close|closes|closed|abiert\\p{L}*|abrimos|ouvert\\p{L}*|aberto|geöffnet"), 'ክፍት|እንከፍታ|እንዘጋ|ዝግ', `${L}(?:bana|cufa|bannu|bana[am])\\p{L}*`, 'مفتوح|نفتح');
const GONE_FOR_GOOD = any(w("(?:won't|will not|not) (?:come|be|get|have)(?: \\p{L}+){0,3} (?:back|again)|(?:will )?never|no longer|not any ?more|discontinued|stopped selling|for good"), 'ከእንግዲህ|አይመጣም|አይመለስም|አቁመናል|አንሸጥም', `${L}(?:lammata|deebi'ee) hin\\p{L}*|${L}hin\\s?(?:deebi'u|dhufu|gurgurru)|${L}dhaabneerra`, w('ya no|nunca|ne \\p{L}+ plus|jamais|não mais|nie wieder|nicht mehr'), 'لن يعود|لن تعود');
const wantsBack = (q) => BACK.test(read(q));
// "When are you back?" and "When do you open again?" are about the shop itself, and there its hours do answer.
const SELF = any(HOURS.source, w("the (?:shop|store|salon|hotel|restaurant|owner|office)|(?:i|we|you)(?! (?:have|get|stock|bring|sell|restock))"));
const timesIt = (s, q) => GONE_FOR_GOOD.test(s) || sentences(s).some((x) => (!HOURS.test(x) || SELF.test(read(q))) && TIMES.test(x.replace(new RegExp(NOW.source, 'giu'), ' ')));

// ---- 4. How to reach the shop, where it is, and when it is open. Only a question that is clearly about one of these alone counts.
const ASK = '(?:hi|hello|hey|please|pls|excuse me|good \\p{L}+|selam|akkam|hola|bonjour|olá|hallo|ሰላም|እባክ\\p{L}*)', START = `^\\W*(?:${ASK}[\\s,.!፣።-]*){0,2}`, END = '\\W*(?:please|pls|now|exactly|today|እባክ\\p{L}*|maaloo)?\\W*$', SHOP = '(?:shop|store|place|office|branch|salon|hotel|guesthouse|restaurant|cafe|café|pharmacy|market|gym|business|studio|clinic|bakery)';
const whole = (...list) => new RegExp(list.map((x) => `${START}(?:${x})${END}`).join('|'), 'iu');
const REACH = {
  contact: any(
    w("(?:phone|telephone|mobile|contact|cell|whatsapp|telegram|shop'?s?) (?:number|no|details?|info|information)|(?:what(?:'s|s| is)|give me|send me|share|tell me)(?: me)? (?:your|the)(?: \\p{L}+)? (?:phone|number|e-?mail(?: address)?|whatsapp|telegram|contacts?)|how (?:can|do|could|should|may) (?:i|we) (?:contact|reach|call|phone|text|message|write to|talk to|speak to|speak with|get in touch with) (?:you|the \\p{L}+|someone|somebody|a person)"),
    'ስልክ ቁጥ\\p{L}*|ስልካችሁ\\p{L}*|ኢሜ[ይል]ላችሁ\\p{L}*|(?:እንዴት|በምን)[^?።]{0,25}(?:ላግኛችሁ|ላነጋግራችሁ|ማነጋገር|ልደውል|መደወል|መገናኘት)', `${L}lakkoofs\\p{L}* bilbil\\p{L}*|${L}bilbil\\p{L}* keessan\\p{L}*|${L}akkamitti[^?]{0,25}(?:quunnam|bilbil|dubbis|haasa)\\p{L}*`,
    w("(?:su|vuestro|el) (?:número|teléfono|correo|whatsapp)(?: de \\p{L}+)?|cómo (?:puedo )?(?:contactar|llamar|comunicar)\\p{L}*|votre (?:numéro|téléphone|e-?mail|contact)(?: de \\p{L}+)?|comment (?:puis-je |peut-on )?vous (?:contacter|joindre|appeler)|(?:seu|vosso|o) (?:número|telefone|e-?mail|whatsapp|contato|contacto)(?: de \\p{L}+)?|como (?:posso )?(?:contactar|contatar|ligar|falar)|(?:ihre|eure|deine) (?:telefon\\p{L}*|nummer|handynummer|e-?mail\\p{L}*)|wie (?:kann ich|erreiche ich) (?:sie|euch)(?: \\p{L}+)?"), 'رقم (?:ال)?(?:هاتف|تلفون|جوال|موبايل)\\p{L}*|كيف (?:أتواصل|اتواصل|أتصل|اتصل|يمكنني الاتصال)',
  ),
  place: whole(
    `(?:so )?where(?:'s| is| are| r)? (?:you|u|you guys|(?:your|the|this) (?:\\p{L}+ )?${SHOP}|it)(?: guys)?(?: (?:located|based|found|situated))?(?: (?:in|at) [\\p{L} ]{2,25})?`, `(?:what(?:'s|s| is)|can i (?:have|get)|give me|send me|tell me|share)?(?: me)? ?(?:your|the|this)?(?: (?:exact|full|shop|store|shop's|\\p{L}+'s))* ?(?:address|location)(?: of (?:your|the) ${SHOP})?`, `how (?:do|can) i (?:get to|find) (?:you|(?:your|the) ${SHOP})|where can i (?:find|visit) (?:you|(?:your|the) ${SHOP})`,
    '(?:(?:ሱቃችሁ|ሱቁ|መደብራችሁ|ቤታችሁ|ሆቴላችሁ|ሆቴሉ|አድራሻችሁ|አድራሻው|አድራሻ|ቦታችሁ|ቦታው|እናንተ)\\s*)?(?:የት|የት ቦታ|የት አካባቢ|የት ጋ)\\s*(?:ነው|ነዉ|ናችሁ|ትገኛላችሁ|ይገኛል|ነው የምትገኙት|ነው የሚገኘው|ነው ያላችሁት|ነው ያለው)', 'አድራሻ(?:ችሁ|ችሁን|ው|ውን|ዎ)?(?: (?:ምንድን|ምንድነው|ምን|የት|ንገሩኝ|ላኩልኝ))?(?: ነው)?',
    "(?:(?:suuqiin|suuqni|suuqii|dukkaanni|manni nyaataa|hoteelli|teessoon|teessoo|iddoon|bakki)(?: keessan\\p{L}*| isaa)?\\s*)?(?:eessa|eessatti|eessaa)(?: (?:jirtu\\p{L}*|jirtan\\p{L}*|jira\\p{L}*|dha|argam\\p{L}*))?", "teessoo(?:n)?(?: suuqii)? keessan(?:ii)?(?: maali\\p{L}*| eessa\\p{L}*)?",
    '[¿]?dónde (?:están|está|queda|se encuentra|quedan)(?: (?:la|su|el|ustedes|ubicad\\p{L}+|tienda|local|negocio))*', '[¿]?(?:cuál es )?(?:la|su)? ?dirección(?: de la tienda)?', "où (?:êtes[- ]vous|se trouve|est|se situe)(?: (?:le|votre|la|magasin|boutique|situés?))*|(?:quelle est )?(?:votre|l')? ?adresse", 'onde (?:fica|está|estão|vocês (?:ficam|estão)|ficam)(?: (?:a|o|vocês|sua|loja))*|(?:qual é )?(?:o|seu|vosso)? ?endereço', 'wo (?:ist|sind|finde ich|befindet sich|liegt)(?: (?:der|das|ihr|euer|sie|ihr|laden|geschäft))*|(?:wie ist )?(?:ihre|die|eure)? ?adresse', '(?:أين|اين|وين) (?:أنتم|انتم|يقع|المحل|المتجر|موقعكم|محلكم|متجركم)(?: (?:المحل|المتجر|محلكم|متجركم))?|(?:ما )?(?:هو )?(?:عنوانكم|عنوان المحل|موقعكم)',
  ),
  hours: any(
    w(`(?:what time|when|until when|till when|how late)(?: do| does| are| is| will)? (?:you|u|(?:your|the) ${SHOP})(?: guys)? (?:open|close|opened|closed|be open)|are you(?: guys)?(?: still)? (?:open|closed)|is (?:your|the) ${SHOP} (?:open|closed)|(?:opening|working|business|store|shop) (?:hours|times?)|your hours`),
    'ክፍት ናችሁ|ዝግ ናችሁ|ትከፍታላችሁ|ትዘጋላችሁ|(?:የምት|ም?ት)(?:ከፍቱ|ዘጉ)\\p{L}*|የ[ሥስ]ራ ሰዓ\\p{L}*', `${L}(?:bantu|cuftu|bantan|cuftan)\\p{L}*|${L}banaa ?(?:dhaa?|jirtu\\p{L}*)\\s*[?]|${L}sa'aatii hojii\\p{L}*`,
    w("(?:abren|cierran|están abiertos|horario(?: de \\p{L}+)?)|(?:ouvrez|fermez|êtes[- ]vous ouverts?|horaires(?: d'ouverture)?)|(?:abrem|fecham|estão abertos|horário(?: de \\p{L}+)?)|(?:geöffnet|öffnen|schließen|öffnungszeiten)"), 'تفتح\\p{L}*|تغلق\\p{L}*|ساعات (?:العمل|الدوام)|دوامكم',
  ),
};
// Any of these makes it a question about something else too, or about something else alone.
const ELSE = any(
  w("deliver\\p{L}*|shipp?\\p{L}*|prices?|costs?|how much|pay\\p{L}*|return\\p{L}*|orders?|ordered|book(?:ing)?|buy|refund|warranty|discount|sell|parking|cancel|kitchen|breakfast|lunch|dinner|because|if|made|from|but"),
  'ማድረስ|ታደርሳ|ዋጋ|ብር|መክፈል|ክፍያ|መመለስ|ማዘዝ|ትዕዛዝ|ቀጠሮ|መግዛት|ዋስትና|ቅናሽ|ቁርስ|ምሳ|እራት|ከሆነ', `${L}(?:geess|geejjib|gatii|qarshi|kaffal|deebis|ajaj|beellam|bitu|bitach|wabii|yoo)\\p{L}*`,
  w('enví\\p{L}*|entrega\\p{L}*|precio|pagar|livr\\p{L}*|prix|payer|preço|liefer\\p{L}*|preis|zahlen|desayuno|petit-déjeuner'), 'توصيل|سعر|دفع',
);
// Amharic in Latin letters goes by the meaning of its words. A word that is not known makes the question uncertain, and then the second check decides.
const EASY = /^(?:hello|please|how are you|good morning|thank you|is, or are|you \(the shop\) are|shop|what|where|when|how|how much, or how many|tell me|send me, or send|give me|this|that|now|today|tomorrow|to, or towards|with|is there, or do you have it|you have|place, or area|you are found|near|road|in, or inside|on|can I|is it possible|can you|I want|to look for|me, or for me|hour, o'clock|opening hours|open|closed|until|to begin|address|phone|number|to call|to talk|to write|every day|holiday|morning|afternoon|evening|day|\p{Lu}\p{L}+day|if|or|and|yes|only|exchange)/u;
const FILLER = /^(?:wey|woy|ebakih|eski|esti|ga|na|nat|be|le|ke|ye|the|shop|store|location|email|whatsapp|telegram|contact|username|lay|exact|number|phone|address|open|close|closed|ok|okay|hi|hey|hello|please|pls|\d+)$/;
function latinTopic(q) {
  const found = amharicWords(q), g = found.map((x) => x.en), has = (re) => g.some((x) => re.test(x)), said = ` ${q.toLowerCase()} `;
  if (g.some((x) => !EASY.test(x)) || ELSE.test(q)) return '';
  let rest = said; for (const x of found) rest = rest.replace(x.w, ' ');
  if ((rest.match(/[\p{L}\p{N}]+/gu) || []).some((x) => !FILLER.test(x))) return '';
  const contact = has(/^(?:phone number|to call|to talk)/) || (has(/^number/) && !has(/^(?:open|closed|hour)/)) || /\s(?:email|contact|whatsapp|telegram|phone number)\s/.test(said.replace(/[?!.,]/g, ' ')), hours = has(/^(?:open$|closed|opening hours)/), place = (has(/^where/) || has(/^address/)) && !has(/^(?:hour|when|how much)/);
  return [contact && 'contact', hours && 'hours', place && !contact && 'place'].filter(Boolean).join('+');
}
// 'contact', 'place', 'hours', or '' when it is another question, more than one, or not clear.
function topicOf(question) {
  const q = read(question); if (!q || q.length > 200) return '';
  if (script(q) === 'latin' && guessLang(q) === 'am') { const t = latinTopic(q); return REACH[t] ? t : ''; }
  const hit = Object.keys(REACH).filter((k) => REACH[k].test(q)); if (hit.length !== 1 || ELSE.test(q)) return '';
  // "Saturday and Sunday" is one question. Any other "and" may bring a second one.
  const one = q.replace(new RegExp(`(?:${TIMES.source})\\s*(?:,|and|or|&|እና|ወይም|fi|y|et|e|und|o|ou|oder)\\s*(?=(?:on )?(?:${TIMES.source}))`, 'giu'), ' ').replace(new RegExp(`${START}`, 'iu'), '').replace(/^[^,]{0,20},/, '');
  return /[?？፧؟].*[\p{L}]/u.test(one) || MORE.test(one.replace(/(?<!\p{L})o(?!\p{L})/giu, ' ')) ? '' : hit[0];
}
const CHANNEL = any('[\\w.+-]+@[\\w-]+\\.\\w+|(?<![\\w.])@\\w{3,}|https?://|(?<!\\p{L})(?:www\\.|t\\.me/)|(?<![\\p{L}\\p{N}])[\\p{L}\\d-]{2,}\\.(?:com|net|org|et|io|me|shop|example)(?!\\p{L})', w('telegram|whatsapp|viber|messenger|facebook|instagram|tiktok|e-?mail|chat'), 'ቴሌግራም|ዋትስ ?አፕ|ፌስቡክ|ኢንስታግራም|ቲክቶክ|ኢሜይል|ኢሜል|تيليجرام|تلغرام|واتساب|فيسبوك|انستغرام');
const DIAL = /\+?\(?\d[\d\s().-]{4,}\d|(?<![\d.,:])\d{3,6}(?![\d.,:]*\d)/;
const NOPHONE = any(w("no (?:phone|telephone|number|email)|without (?:a )?phone"), 'ስልክ የለ\\p{L}*', `${L}bilbil\\p{L}* hin\\p{L}*`);
const SPOT = any(
  w("near(?:by)?|next to|opposite|behind|beside|across|in front of|floor|street|st|road|rd|avenue|building|mall|square|plaza|centre|center|market|corner|station|airport|area|district|neighbou?rhood|around|online|map|block|gate|tower|town|city|branch|branches"),
  'አጠገብ|ፊት ለፊት|ጀርባ|ሕንፃ|ህንፃ|ፎቅ|አካባቢ|መንገድ|አደባባይ|ሰፈር|ውስጥ|ኦንላይን|ገበያ|ከተማ|ጎን|እንገኛለን|የምንገኘ|ይገኛል|ቅርንጫፍ', `${L}(?:cina|bira|fuul|duuba|gamoo|darbii|naannoo|daandii|magaala|gabaa|keessa|irratti|toora)\\p{L}*`,
  w('calle|avenida|cerca|frente|edificio|piso|plaza|rue|près|étage|immeuble|face|rua|perto|andar|prédio|straße|strasse|neben|stock|gebäude|nähe|en línea|en ligne'), 'شارع|بجانب|بجوار|قرب|مقابل|مبنى|الطابق|ميدان|حي|أونلاين',
);
// A name with a capital letter that does not begin the sentence, or "ቦሌ ነን" (we are in Bole).
const NAMED = /(?<=[\p{L}\p{M}\d,;:]\s+)(?!(?:AM|PM|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|I|We|Our|(?:Sanbat|Dilbat|Wiixat|Kibxat|Roob|Kamis|Jimaat)\p{L}*)(?!\p{L}))\p{Lu}[\p{L}'’-]{2,}/u, WE_ARE = /(?<!ክፍት|ዝግ|ሰዓት)(?<=\p{L})\s(?:ነን|ላይ ነው)/u;
const BARE = /^\W*(?:yes|no|yeah|yep|sure|አዎ|አይ|አይደለም|eeyyee|lakki|sí|si|oui|non|sim|não|ja|nein|نعم|لا)(?!\p{L})/iu;
const ALWAYS = any('24\\s?/\\s?7', w('always|any time|24 hours|around the clock|never closed|hours'), 'ሁልጊዜ|ሁል ጊዜ|በየቀኑ|ሙሉ ቀን', `${L}(?:yeroo hunda|guyyaa hunda)`, 'دائما');
const covers = {
  contact: (s, q) => CHANNEL.test(s) || DIAL.test(s.replace(new RegExp(AMOUNT.source, 'giu'), ' ').replace(NO_PRICE, ' ')) || NOPHONE.test(s) || denied(s) || (/reach|ላግኛችሁ/iu.test(q) && covers.place(s)),
  place: (s) => SPOT.test(s) || CHANNEL.test(s) || NAMED.test(s) || placesIn(s).size > 0 || WE_ARE.test(s),
  hours: (s, q) => TIMES.test(s) || HOURS.test(s) || ALWAYS.test(s) || CLOSED.test(s) || (YES_NO.test(q) || !/(?:what|when|how|ስንት|መቼ|sint|meche|meeqa|yoom)/iu.test(q) ? BARE.test(s) : false),
};
const CLOSED = any(w('closed|cerrad\\p{L}*|fermé\\p{L}*|fechad\\p{L}*|geschlossen'), 'ዝግ|ክፍት|እንዘጋ|እንከፍት', `${L}(?:cuf|ban)\\p{L}*`, 'مغلق|مفتوح');
const WHAT = { contact: 'it was asked how to reach the shop, and it gives no number, no address to write to and no link', place: 'it was asked where the shop is, and it names no place', hours: 'it was asked when the shop is open, and it gives no time, no day and not whether it is open or closed' };

// The part that goes to the owner is short, such as "the price" or "when it comes back".
const leftPrice = (m) => !!m && (!!wantsPrice(m) || any(w('prices?|costs?|how much|waga|sint|gatii\\p{L}*|meeqa|precio|prix|combien|cuánto|preço|quanto|preis|kostet'), 'ዋጋ|ስንት|سعر|بكم|ثمن').test(read(m)));
const leftBack = (m) => !!m && (wantsBack(m) || any(w("when|again|back|yoom|deebi\\p{L}*|cuándo|quand|quando|wann"), 'መቼ|እንደገና|متى').test(read(m)));

// What is wrong with this answer, or ''. `missing` is the part that goes to the owner, and nobody expects that part from the answer.
export function besideIt(question, answer, sources, missing = '') {
  const s = read(answer), used = read(sources.join('\n')), known = talks(used);
  if (talks(s).some((k) => !known.includes(k))) return 'it says what the shop has not said, or speaks of "the facts", and that answers nothing. When the facts do not hold what was asked, the question goes to the owner';
  const price = wantsPrice(question);
  if (price && !leftPrice(missing) && !pricesIt(price, s, used)) return 'it was asked for a price, and it gives none and does not say that it is free';
  if (wantsBack(question) && !leftBack(missing) && !timesIt(s, question)) return 'it was asked when something comes back or arrives, and it gives no time and no date';
  const topic = topicOf(question);
  if (topic && topicOf(missing) !== topic && !covers[topic](s, read(question))) return WHAT[topic];
  return '';
}
// A part goes to the owner, and what is left for the visitor answers nothing: the one thing that was asked is the part that goes. A question with
// more than one thing in it is left to the second check, because the other half may be answered.
const MORE = any('[?？፧؟][^?？፧؟]*[?？፧؟]', '[,;፣፤]|&|\\+', w('and|also|with|or|plus|fi|akkasumas|yookiin|moo|y|et|e|und|ou|o|oder'), 'እና|እንዲሁም|ወይም|ወይስ|(?<=\\s)و');
export function nothingAnswered(question, answer, missing, sources = []) {
  if (!missing || MORE.test(read(question))) return false;
  const s = read(answer), price = wantsPrice(question);
  const topic = topicOf(question);
  if (topic) return topicOf(missing) === topic && !covers[topic](s, read(question));
  return Boolean(price && leftPrice(missing) && !pricesIt(price, s, read(sources.join('\n')))) || (wantsBack(question) && leftBack(missing) && !timesIt(s, question));
}
export const asks = { wantsPrice, wantsBack, topicOf };
