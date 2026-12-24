// Whether a message holds nothing but a greeting or thanks. The AI may only answer with our set greeting when plain code sees this too:
// it once took "Dammi jiraa?" (is there honey?) for a hello, and the customer got a greeting for a question.
// What is taken out are whole phrases, never single words, because "how much" is made of the same words as "how are you" and "so much".
const PHRASES = `
hi|hello|hey|hiya|heya|howdy|yo|greetings|good (?:morning|afternoon|evening|day|night)|morning|how (?:are|r) (?:you|u)(?: all| guys| doing| today)*|how do you do|how is it going|how's it going|hows it going|what's up|whats up|nice to meet you|peace be (?:up)?on you
hi there|hello there|hey there|dear(?: sir| madam| all| team)?|sir|madam|ma'am|everyone|everybody|guys|team|my friend|friend|brother|sister|bro|sis
(?:ok(?:ay)?|alright|great|perfect|cool|nice|wonderful|awesome|excellent|super|lovely|got it|understood|i see|noted)
(?:many |big )?thanks?(?: you| u)?(?: (?:so|very) much| a lot| again| a million| in advance)*|thx|tnx|ty|thank you|i appreciate (?:it|that|your help)|much appreciated|appreciated|god bless(?: you)?|bless you
for (?:your|the|all your) (?:help|answer|reply|information|info|time|support|kindness|quick (?:answer|reply))|that's all|that is all|that was all|no thanks|no thank you
(?:good ?)?bye(?: bye)?|see (?:you|ya)(?: later| soon| tomorrow| then)?|take care|have a (?:nice|good|great|lovely) (?:day|evening|weekend|night|time|one)|you too|same to you|cheers|until later|later
ሰላም(?: ነ[ውህሽ]| ናችሁ| ነዎት| ለእናንተ| ለናንተ| ለ?ሁላችሁም?| ለሁላችሁ)?|ሠላም(?: ነ[ውህሽ]| ናችሁ| ነዎት)?|ሰላምታ|ሃይ|ሀይ|ሄሎ|ሄይ|ሃሎ|ሀሎ|ታዲያስ|ታድያስ|ጤና ይስጥልኝ|ጤናይስጥልኝ|ጤና ይስጥልን
እንደምን (?:አደር[ክሽ]|አደራችሁ|አደሩ|ዋል[ክሽ]|ዋላችሁ|ዋሉ|አመሸ[ህሽ]|አመሻችሁ|አመሹ|ነ[ህሽ]|ናችሁ|ነዎት|ከረማችሁ|ቆያችሁ)|እንዴት (?:አደር[ክሽ]|አደራችሁ|አደሩ|ዋል[ክሽ]|ዋላችሁ|ዋሉ|አመሸ[ህሽ]|አመሻችሁ|አመሹ|ነ[ህሽ]|ናችሁ|ነዎት|ከረማችሁ|ቆያችሁ|ኖት)|ደህና (?:ነ[ህሽ]|ናችሁ|ነዎት|ነኝ)|ምን አዲስ|ደህና
(?:በጣም )?(?:አመሰግናለሁ|አመሠግናለሁ|እናመሰግናለን|እናመሠግናለን|ምስጋና|አመሰግናለው)(?: በጣም)?|(?:እግዚአብሔር|እግዜር|አላህ|ፈጣሪ) (?:ይስጥልኝ|ይስጥህ|ይስጥሽ|ይስጣችሁ|ይስጥዎት|ይባርክ(?:ህ|ሽ|ዎት|ልኝ)?|ይባርካችሁ)|ተባረክ|ተባረኪ|ተባረኩ|ስለ ?(?:እርዳታችሁ|መልሳችሁ|መልሱ|ትብብራችሁ|ሁሉም|መረጃው)
እሺ|ገባኝ|ጥሩ|መልካም|አሪፍ|በጣም ጥሩ|ደህና (?:ሁ[ንኚኑ]|ሁኑልኝ|ዋሉ|እደሩ|ያምሹ|ያሳድራችሁ|አምሹ|ይሁኑ)|ደህና ዋል|ቻው(?: ቻው)?|ባይ|መልካም (?:ቀን|ምሽት|ሌሊት|ውሎ|አዳር|ጊዜ|ሥራ|ስራ)
selam(?: new| neh| nesh| nachu| new wey)?|salam|salaam|(?:as ?)?salaa?m[ua]? ?al[ae][iy]ku?m|wa ?al[ae][iy]ku?m (?:as ?)?salaa?m|tena ?yi?s(?:i)?t(?:i)?l(?:i)?gn|tenayistilign|tena yistilgn|(?:e?i?ndemin|indemn|endemn) (?:nachu|neh|nesh|aderachu|aderk|adersh|waluh?|walachu|amesheh|ameshachu)|(?:endet|indet) (?:nachu|neh|nesh|new|not|aderachu|aderk|adersh|walachu)|dehna(?: neh| nesh| nachu| hun| hugn| hunu| walu| ederu)?|(?:betam )?ameseg(?:i)?nal(?:l)?ehu(?: betam)?|enameseg(?:i)?nalen|eshi|ishi|eshy|chaw|ciao|chao
akkam(?: jirtu| jirta| jirtan| bultan| bultani| bulte| buluu| ooltan| oolte| oltan| jirtuu| jirtaa| jirtanii| nagaadha| nagaa)?|attam(?: jirtu| jirta| jirtan)?|ashamaa?|harka fuune|harka fuudhe|nagaa(?: dha| keessan| kee)?(?: jirtuu?| jirtaa?| jirtanii?)?|nagaa isiniif haa ta'uu?|fayyaa(?: dhaa?| keessan| jirtuu?| jirtaa?)?|fayyaadhaa|maali(?: haala)? ?haaraa|obboleessa|obboleettii
(?:baa?y'?[ie]*see |baa?yy?ee |baay'?ee |guddaa )?galatt?oomaa?(?: baa?y'?ee| baa?yy?ee| guddaa| hedduu)?|galata qabdu|galata qabda|galanni(?: keessan| kee| isiniif)? ?(?:guddaa dha)?|horaa bulaa|rabbi isin (?:haa eebbisu|haa eebbisuu)|deebii keessaniif|gargaarsa keessaniif
tole|eyyee?n? galatoomaa|gaarii(?: dha)?|baay'ee gaarii(?: dha)?|nagaatti|nagaan (?:oolaa|bulaa|turaa|jiraadhaa|ooli|buli|turi)|guyyaa gaarii|halkan gaarii
hola|buen[oa]s? (?:d[ií]as?|tardes?|noches?)|qué tal|que tal|cómo est[áa]s?|como est[áa]s?|(?:muchas |mil )?gracias(?: por (?:todo|su ayuda|tu ayuda|la ayuda|la información))?|adiós|adios|hasta (?:luego|pronto|mañana)|vale|perfecto|genial
bonjour|bonsoir|salut|coucou|comment (?:ça|ca) va|ça va|ca va|comment allez[- ]vous|(?:merci|un grand merci)(?: beaucoup| bien| d'avance| à vous)*|merci pour (?:votre|ton) (?:aide|réponse)|au revoir|bonne (?:journée|soirée|nuit)|à bientôt|d'accord|parfait|super
ol[áa]|oi|bom dia|boa (?:tarde|noite)|tudo bem|como vai|(?:muito )?obrigad[oa](?: pela ajuda| por tudo)?|valeu|tchau|até (?:logo|mais|breve)|perfeito
hallo|guten (?:tag|morgen|abend)|gute nacht|moin(?: moin)?|servus|grüß gott|grüezi|wie geht(?:'s| es ihnen| es dir)?|(?:vielen |herzlichen |besten )?dank(?:e)?(?: schön| sehr| für (?:ihre|die|deine) (?:hilfe|antwort))?|dankeschön|tschüss|tschüß|auf wiedersehen|schönen (?:tag|abend)(?: noch)?
مرحبا(?:ً)?|أهلا(?:ً)?(?: وسهلا(?:ً)?)?|اهلا(?: وسهلا)?|السلام عليكم(?: ورحمة الله(?: وبركاته)?)?|وعليكم السلام|سلام|صباح (?:الخير|النور)|مساء (?:الخير|النور)|كيف (?:حالك|حالكم|الحال)|شكرا(?:ً)?(?: جزيلا(?:ً)?| لك| لكم| جزيلاً)*|مع السلامة|إلى اللقاء|تمام|حسنا(?:ً)?|بارك الله (?:فيك|فيكم)|جزاك الله خيرا(?:ً)?
and|እና|fi|y|et|e|und|و
`.trim().split('\n').join('|');
// The whole message has to be made of such phrases. A long one is no greeting, and is not worth the time.
const ALL = new RegExp(`^[^\\p{L}\\p{N}]*(?:(?:${PHRASES})(?![\\p{L}\\p{M}\\p{N}'])[^\\p{L}\\p{N}]*)+$`, 'iu');

export function onlyGreeting(text, shopName = '') {
  let s = String(text).normalize('NFC').replace(/[’‘`´]/g, "'").replace(/[-\s]+/g, ' ').toLowerCase().trim();
  const name = shopName.toLowerCase().trim();
  if (name) s = s.replaceAll(name, ' ').trim();
  if (s.split(/\s+/).length > 16 || s.length > 160) return false;
  return ALL.test(s) || (!/[\p{L}\p{N}?]/u.test(s) && /\p{Extended_Pictographic}/u.test(s));
}
