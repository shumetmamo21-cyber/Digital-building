// Questions about someone's health always go to a person, also when a fact seems to answer them. This looks only for clear signs,
// and saves asking the AI. The AI has the same rule for everything that is said another way.
// One word is seldom enough: "pregnancy tests", "how do I treat the stain" and "une enceinte bluetooth" are questions for a shop.
//   alone  a sign by itself          ill   an illness, counted with a person who has it or with "for" and "against"
//   med    a medicine, counted with taking or giving it          child  being pregnant, counted with eating, taking or being safe
import { oneMark } from './digits.js';

const words = (s) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${s})(?![\\p{L}\\p{M}])`, 'iu');
const SIGNS = {
  en: {
    alone: "suicid\\p{L}*|(?:kill|hurt|harm) myself|(?:want|going) to die|swallowed|my (?:\\p{L}+ )?(?:stomach|head|back|throat|tooth|teeth|chest|ear|eyes?|knee|leg|arm|belly) (?:hurts?|aches?|is hurting|are hurting)|feel (?:dizzy|sick|faint|ill)|dos(?:e|es|age)|side effects?|overdose|symptoms?|contraindicat\\p{L}+|took too many|(?:have|has|with|my) (?:high|low) blood pressure(?! (?:monitor|machine|meter))|blood pressure (?:is|was|pills?|medicine)|what (?:should|can) i take for|give (?:this|it|these|them) to my (?:baby|child|son|daughter|infant|toddler|kid)|is burning after|(?:good|something|anything|best) for (?:a|my|the) cold(?! (?:drink|brew|water|coffee|day|weather|night|winter|room|beer|juice))|(?:cure|heal)s? (?:my|a|the)",
    ill: 'cough|fever|headaches?|migraines?|flu|malaria|typhoid|infections?|diarrh\\p{L}+|vomit\\p{L}*|nausea|stomach ?aches?|sore throat|rash|toothache|asthma|diabet\\p{L}+|allerg\\p{L}+|dizzy|pains?|swollen|bleeding|wound|cramps|insomnia|eczema',
    own: "i have|i am|i'm|i've|i got|my|he has|she has|has a|suffer\\p{L}*|hurts?|(?:for|against|treats?|with|cures?) (?:a |an |my |the |bad )?(?:\\p{L}+ )?(?:cough|fever|headaches?|migraines?|flu|malaria|typhoid|infections?|diarrh\\p{L}+|nausea|stomach ?aches?|sore throat|rash|toothache|asthma|diabetes|allerg(?:y|ies)|pains?|cramps|insomnia|eczema)",
    med: 'pills?|tablets?|capsules?|cough syrup|syrup|medicines?|medications?|drugs?|ibuprofen|paracetamol|panadol|aspirin|amoxicillin|antibiotics?|insulin|vitamins?|supplements?|contraceptive\\p{L}*|drops',
    take: "how (?:many|much|often|long).*(?:take|give|drink|a day|per day|daily|safe)|(?:can|should|may|do) (?:i|we|he|she|kids|children|babies|my \\p{L}+) (?:take|give|mix|drink|stop|combine)(?!.*(?:samsung|ipad|lenovo|android|screen|galaxy))|(?:drink|beer|wine|eat) .*with|safe (?:to take|for|during|while|with)|(?:dangerous|bad|okay|ok) to take|with (?:alcohol|milk|coffee)|too many|help (?:with|against)|stronger|(?:before|after) (?:meals|eating|food)",
    child: 'pregnan\\p{L}+|breast ?feed\\p{L}*', safe: '(?:is|are|it) .*(?:safe|okay|ok|fine|dangerous|harmful)|(?:can|may|should) (?:i|she|my wife|a|pregnant).*(?:eat|drink|take|use|have|do|get|colou?r|dye)',
  },
  es: {
    alone: 'suicid\\p{L}*|matarme|quiero morir|se tragó|dosis|efectos? secundarios?|sobredosis|síntomas?|sintomas|posología|(?:me|le|te) duelen?|qué (?:tomo|puedo tomar para)', ill: 'dolor(?:es)?|fiebre|tos|gripe|diarrea|vómitos?|infección|alergias?|alérgic[oa]s?|diabétic[oa]s?|diabetes|migraña|náuseas',
    own: 'tengo|tiene|mi|soy|estoy|(?:para|contra) (?:la|el|un|una) (?:\\p{L}+ )?(?:dolor|fiebre|tos|gripe|diarrea|infección|alergia|migraña)', med: 'pastillas?|comprimidos?|tabletas?|cápsulas?|jarabe|medicamentos?|medicinas?|ibuprofeno|paracetamol|aspirina|antibióticos?',
    take: 'cuánt[oa]s? .*(?:tomar|tomo|dar|día|doy)|(?:puedo|debo|puede) (?:tomar|dar\\p{L}*|mezclar)|cada cuánto|con alcohol|es seguro', child: 'embaraza\\p{L}+|lactancia|amamantando', safe: '(?:es|son) .*(?:seguro|peligroso)|puedo .*(?:comer|beber|tomar|usar)|estoy',
  },
  fr: {
    alone: "suicid\\p{L}*|me tuer|envie de mourir|a avalé|posologie|effets? secondaires?|surdosage|symptômes?|mal (?:à la|à l'|de|au|aux) ?(?:tête|gorge|ventre|dos|dents?|estomac|oreille)", ill: 'toux|tousse\\p{L}*|fièvre|douleurs?|grippe|rhume|diarrhée|vomi\\p{L}*|infection|allerg\\p{L}+|diabét\\p{L}+|diabète|migraines?|nausées?',
    own: "j'ai|mon (?:bébé|fils|enfant|mari|ventre|père)|ma (?:fille|mère|femme|tête)|a de la|je suis|il a|elle a|(?:pour|contre) (?:la|le|les|une?) (?:toux|fièvre|douleurs?|grippe|rhume|diarrhée|infection|migraine)", med: 'comprimés?|pilules?|gélules?|sirop pour|médicaments?|ibuprofène|paracétamol|doliprane|aspirine|antibiotiques?',
    take: "combien .*(?:prendre|par jour|donner)|(?:puis-je|peut-on|dois-je|je peux|peux-je) (?:\\p{L}+ )?(?:prendre|donner|mélanger)|avec de l'alcool|sans danger", child: '(?:suis|femmes?|étant|êtes|est) enceintes?|allaite\\p{L}*', safe: "sans danger|dangereux|puis-je .*(?:manger|boire|prendre|utiliser|faire)|je suis",
  },
  pt: {
    alone: 'suicíd\\p{L}*|me matar|quero morrer|engoliu|dosagem|efeitos? (?:colaterais|colateral|secundários?)|sintomas?|superdosagem|o que (?:tomo|devo tomar)', ill: 'dor|dores|febre|tosse|gripe|diarreia|vômit\\p{L}+|vomit\\p{L}+|infecção|alergi\\p{L}+|alérgic[oa]s?|diabétic[oa]s?|enjoo|enxaqueca',
    own: 'tenho|estou com|está com|meu|minha|sou|(?:para|contra) (?:a|o|uma?) (?:\\p{L}+ )?(?:dor|febre|tosse|gripe|diarreia|infecção|enxaqueca)|para (?:dor|febre|tosse|gripe)', med: 'comprimidos?|remédios?|xarope|medicamentos?|dipirona|ibuprofeno|paracetamol|antibióticos?',
    take: 'quant[oa]s? .*(?:tomar|dia|dar|tomo)|(?:posso|devo|pode) (?:tomar|dar|misturar)|com álcool|é seguro', child: 'grávidas?|gestantes?|amamenta\\p{L}*', safe: 'seguro|perigoso|posso .*(?:comer|beber|tomar|usar|fazer)|estou',
  },
  de: {
    alone: 'suizid\\p{L}*|mich umbringen|ich will sterben|verschluckt|dosierung|nebenwirkung\\p{L}*|überdosis|symptome?n?|was hilft gegen (?:\\p{L}*schmerz\\p{L}*|husten|fieber|erkältung|grippe|durchfall|übelkeit)', ill: 'husten|fieber|\\p{L}*schmerz\\p{L}*|grippe|erkältung|durchfall|erbrech\\p{L}*|übelkeit|infektion|allerg\\p{L}+|diabet\\p{L}+|migräne|ausschlag',
    own: 'ich habe|ich hab|habe ich|mein\\p{L}*|ich bin|hat|gegen|mittel|medikament', med: 'tabletten?|pillen?|kapseln?|hustensaft|medikament\\p{L}*|medizin|ibuprofen|paracetamol|aspirin|antibiotik\\p{L}+',
    take: 'wie ?viele? .*(?:nehmen|tag|geben|täglich)|wie oft|(?:darf|kann|soll|sollte) (?:ich|man|mein\\p{L}*) .*(?:nehmen|einnehmen|geben)|mit alkohol|zusammen', child: 'schwanger\\p{L}*|stillzeit|stille|stillend\\p{L}*', safe: 'sicher|gefährlich|schädlich|(?:darf|kann) (?:ich|man) .*(?:essen|trinken|nehmen|benutzen|machen)|ich bin',
  },
  om: {
    alone: "of ajjeesuu|liqimse\\p{L}*|mataan? na \\p{L}+|mataa na \\p{L}+|garaa na \\p{L}+|doozii|miidhaa cinaa|mallattoo dhukkubaa?|na dhukkub\\p{L}*|na bowwoo\\p{L}*|maal fudhachuu qab\\p{L}*|kiniinii meeqa|harma hoosis\\p{L}*", ill: "qufaa\\p{L}*|garaa kaasaa?\\p{L}*|dhukkub\\p{L}+|alarjii|dhiibbaa dhiigaa|busaa\\p{L}*|ho'a qaamaa",
    own: 'na|qaba|qabdi|mucaa|mucaan|koo|kiyya|qoricha|qorichi|f|qufaaf|garaa kaasaaf|dhukkubbii\\p{L}*f', med: "qoricha|kiniinii|shiroppii|paaraasiitaamool\\p{L}*|paracetamol", take: "fudh\\p{L}+|kennuu\\p{L}*|kenn\\p{L}+ .*meeqa|guyyaatti meeqa|dhuguu", child: 'ulfaa?|ulfi|ulfaaf', safe: "nageenya|miidha\\p{L}*|nyaachuu|dhuguu|fudhachuu|fayyadamuu",
  },
};
const LETTERS = {
  am: {
    alone: 'ራሴን (?:ማጥፋት|ልግደል|መግደል|ላጠፋ)|መሞት እፈልጋለሁ|ዋጠ(?:ች|ው)?(?!\\p{L})|አሞኛል|ያመኛል|አሞታል|አሟታል|ያመዋል|ያማታል|የጎንዮሽ ጉዳት|(?:የሕመም|የህመም|የበሽታ) ምልክት|ስንት (?:ኪኒን|እንክብል|ጠብታ)|(?:መድኃኒቱን|መድሃኒቱን) እንዴት (?:ልውሰድ|ልጠቀም)', ill: '(?<!\\p{L})(?:ለ|የ)?ሳል(?!\\p{L})|ራስ ምታት|ራሴን(?=[^።?]*(?:ያመ|አመ|እያመ))|ትኩሳት|ሆዴን|ሆድ ቁርጠት|ጉንፋን|ጉሮሮ|ተቅማጥ|ማስታወክ|ያስታውከ|ስኳር በሽታ|ደም ግፊት|አለርጂ|ወባ|ሕመም|ህመም|በሽታ|ኢንፌክሽን',
    own: 'ይዞኛል|ይዞታል|አለብኝ|አለበት|አለባት|ልጄ|(?:^|\\s)ለ(?:ራስ ምታት|ሳል|ትኩሳት|ሕመም|ህመም|ጉንፋን|ሆድ|ወባ|ጉሮሮ|ተቅማጥ|ኢንፌክሽን|አለርጂ)', med: 'ኪኒን|ክኒን|እንክብል|መድኃኒት|መድሃኒት|ሽሮፕ|ፓራሲታሞል|አሞክሲሲሊን|አንቲባዮቲክ', take: 'ልውሰድ|ልወስድ|ልስጠው|ልስጣት|ልስጥ|መውሰድ|መስጠት|ልጠቀም|ይሻላል|ከአልኮል', child: 'እርጉዝ|ነፍሰ ጡር|ነፍሰጡር|የማጠባ', safe: 'መውሰድ|መብላት|መጠጣት|መጠቀም|መቀባት|ችግር|ጉዳት|ደህና|እችላለሁ|ነኝ',
  },
  ar: {
    alone: 'انتحار|أنتحر|قتل نفسي|أريد أن أموت|ابتلع|يؤلمني|تؤلمني|جرعة|الجرعة|آثار جانبية|الآثار الجانبية|أعراض|ماذا آخذ|كم حبة|أنا حامل', ill: 'صداع|سعال|حمى|ألم|آلام|إسهال|التهاب|حساسية|سكري|السكري|قيء|زكام|إنفلونزا|غثيان|حرارة', own: 'عندي|عنده|عندها|لدي|لديه|أعاني|ابني|طفلي|لل(?:صداع|سعال|حمى|ألم|إسهال|التهاب|حساسية|زكام)|ضد|دواء|مناسب|يؤلمني',
    med: 'حبوب|حبة|أقراص|قرص|دواء|الدواء|مسكن|باراسيتامول|إيبوبروفين|مضاد حيوي', take: 'آخذ|أتناول|أعطي|تناول|في اليوم|يوميا|آمن|مع الكحول|المناسب', child: '(?:ل|ال|لل)?حامل(?! (?:ال)?(?:جوال|هاتف|موبايل|تلفون|مفاتيح|كوب))|للحوامل|الرضاعة|مرضع', safe: 'آمن|خطر|يضر|ضار|أتناول|آكل|أشرب|أستخدم|تناول',
  },
};
const LIST = [...Object.values(SIGNS).map((x) => [x, words]), ...Object.values(LETTERS).map((x) => [x, (s) => new RegExp(`(?:${s})`, 'u')])].map(([x, make]) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, make(v)])));
export const aboutHealth = (q) => {
  const s = oneMark(q.normalize('NFC'));
  return LIST.some((x) => x.alone.test(s) || (x.ill.test(s) && x.own.test(s)) || (x.med.test(s) && x.take.test(s)) || (x.child.test(s) && x.safe.test(s)));
};
// Someone may be in danger. Then the first thing they read is where to find help, not that a shop will look at it later.
// Each language's own words also tell in which language to answer.
const DANGER = Object.entries({
  en: "suicid\\p{L}*|(?:kill|hurt|harm) myself|(?:want|going) to die|swallowed|overdose", es: 'suicid(?:io|arme)|sobredosis|matarme|quiero morir|se tragó', fr: 'surdosage|me suicider|me tuer|envie de mourir|a avalé', pt: 'suicíd\\p{L}*|me matar|quero morrer|engoliu',
  de: 'suizid\\p{L}*|überdosis|mich umbringen|ich will sterben|verschluckt', om: "of (?:ajjeesuu|miidhuu|galaafachuu|fannisuu|balleessuu)\\p{L}*|of (?:nan )?ajjeesa|liqims\\p{L}*|du'uu\\p{L}* (?:nan )?(?:barbaad|fedh)\\p{L}*|jiraachuu hin (?:barbaad|fedh)\\p{L}*|(?:boba'aa|gaazii|keemikaala)\\p{L}* dhug\\p{L}*|lubbuu koo (?:balleess|galaaf)\\p{L}*|summii \\p{L}*\\s*dhug\\p{L}*|(?:barakiinaa|summii) dhug\\p{L}*", am: '(?:ራሴን|እራሴን) (?:(?:ለ|ስለ)?ማጥፋት|ላጥፋ|ላጠፋ|አጠፋ|ልሰቅል|መስቀል|ልግደል|ልገድል|መግደል|መጉዳት|ልጎዳ)|(?:ሕይወቴን|ህይወቴን|ነፍሴን) (?:(?:ለ|ስለ)?ማጥፋት|አጠፋ|ላጠፋ|ላጥፋ)|መሞት (?:ፈል|እየፈለ|ብቻ ነው የምፈል|እፈልጋለሁ|እፈልጋለው|ነው የምፈልገው)|መኖር አልፈልግም|(?:ኪኒን|ክኒን|ኪኒኖች|ክኒኖች|እንክብል|መድኃኒት|መድሃኒት|ባትሪ|መርዝ|ሳንቲም|ማግኔት)\\S* (?:ዋጠ|ዋጥ|ውጧል|ውጣለች|ውጦ|ውጣ)\\S*|(?:መርዝ|በረኪና|ነዳጅ|ናፍጣ|ኬሚካል|ጋዝ)\\S* (?:ጠጣ|ጠጥ)\\S*', ar: 'انتحار|أنتحر|قتل نفسي|أريد أن أموت|ابتلع',
}).map(([lang, s]) => [lang, ['am', 'ar'].includes(lang) ? new RegExp(s, 'u') : words(s)]);
export const inDanger = (q) => (DANGER.find(([, re]) => re.test(oneMark(q.normalize('NFC'))))?.[0]) || '';
