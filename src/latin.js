// Amharic in Latin letters: "suk yet nachihu", "seat sint tikeftalachihu". Many people type like this, and everybody spells it in their own way.
// The real AI did not understand such a question on 25 December 2026 and answered another one. So it gets the meaning of the words, as it does for
// Afaan Oromo. The words stand here in Ethiopic letters, and plain code makes a pattern from each that takes the common spellings.
// This is a dictionary for every shop. Nothing in it is about one question or one shop. Endings are left open with "*".
import { oneMark } from './digits.js';
import { SAME } from './whose.js';

// English meaning | words. Those in Latin letters are taken as they stand, with "*" for any ending. "+" in front: a word such as ye-, be-, le- or
// ke- may be joined to it.
const OWN = `hello|ሰላም*|selamta|tena yist*|tena yest*|tenaystil*
how are you|dehna nachu|dehna nachihu|dehna neh|dehna nesh|indemin*|endemn*|endemin*|endet nachu|endet neh
good morning|endemin aderk*|indemin aderk*|endemen aderk*
thank you|አመሰግና*|አመሰግን*|amesegin*|amesegen*|ameseginal*
please|እባክ*|እባካች*|ebak*|ibak*|ebakh|ebakih
can you help me, or can I get|liredu*|erdugn|irdugn|erdun
excuse me, or sorry|ይቅርታ*
yes|awo|aw|awon
no, or it is not|aydelem|aydel|aydelechim|aydelum
is there, or do you have it|ale|alle|alewu|alew|aleh|alesh|ala|alachew|alu
you have|አላችሁ*|alachihu*|alachu*|alacheu*|allachu*|alachiu*|alachuh*
there is none|yelem|yelm|yelewum|yelum|yellem|yelachihum*|yelachum*
you (the shop) are|nachihu|nachu|nachew|nacheu|nachiu|nachuh
is, or are|new|nw|naw|newu|nachew
was|neber|nebere|neberu
how much, or how many|sint|snt|sent|sintnew|sentnew|sintinew|sntnew|sintu|sntnw|sintnw|sintnaw|sntnaw|besint|besent|lesint|kesint|yesint|yesent|sintun
what|min|mn|mindin|minden|mindn|mindinew|mindnew|mendin|mndn|minalachihu
how, or how long|min yahil|mn yahl|min yakil|men yahil|min yahel|mnyahl
which|yetignaw*|yetegnaw*|yetgnaw*|yetinyaw*|yetnyaw*|beyetignaw*|yetu
where|yet|yetnew|yetinew|yetachihu|yetnachu|yetnachihu|yeti|yetga|yet ga|keyet|wedet|yetis
when|meche|mechie|metche|mechey|mechem|mechenaw|yemeche|mechenew|kemeche|eskemeche
who|man|manew|manachew
why, or for what|lemin|lemn|lemen|lemndn*|lemindin*
how|እንዴት*|endet*|indet*|endiet*|bemin
is it possible, or can one|yichalal*|ychalal*|yechalal*|yichal*|ychal*|yechalal|ይቻላል*
can I|echilalehu*|ichilalehu*|echlalew*|echlalehu*|ichlalehu*|echilalew*|መቻል*
can you|tichilal*|techilal*|tchilal*|tichlalachihu*|tichlal*|techlal*|tichalachihu*
I did not understand|algebagn*|algebany*|algebam*
to sew|masefat*|maseffat*|lasefa*|tisefalach*|sefi*
rainy season (summer)|kiremt*|keremt*|krmt*
foreigner|ferenj*
branch|kirnchaf*|kirinchaf*|krnchaf*|qrnchaf*
in instalments|kuteba*
on credit|dube|bedube
fabric|cherk*|chereq*
thin|qechin*|kechin*
thick|wefram*|weframu
next week|ketay samint*|yemiqetlew samint*|yemiketilew samint*
third|sostegna*
lunch|misa|mesa|lemisa*|lemesa*
without|yelelew*|yelelebet*|yeleleu*
change (money back), or answer|mels|melsu|melsun
student, or students|temari*
changed|tekeyr*|teqeyr*|altekeyer*
less, or lower|yanese*|yikens*|yiqens*|yikenes*|tikens*|tiqens*|tkenis*|tikenis*|mekenes*|meqenes*|yetekenes*|tekenese*
correct|tikikil*|tkkl*
wife|mishtu|mist|misttu|miste
I want|efelgalehu|ifeligalehu|efeligalehu|efelgalew|efelegalehu|felige*|felege*|efelg*|ifelg*|efeleg*|falagi*|እፈልጋ*
to look for, or to want|mefeleg*|mefelg*|yemifelig*|yemifeleg*
call me|dewlulgn*|dewlilgn*|dewlilign*|dewilulign*
talk to me|anagrugn*|anagrign*
tell me|negrugn*|nigerugn*|ngerugn*|nigeregn*|negeregn*|nigerign*|ngeregn*|asawkugn*|asawikugn*
give me|situgn*|sitelign*|sitelegn*|setelign*|stugn*|sitegn*|stegn*|setegn*
send me, or send|lilak*|lilk*|laku*|lakulign*|lakilign*|laklgn*|melak*|tilkal*|telkal*|yilakal*|yelakal*
show me|asayugn*|asayegn*|asayigni*
price|waga|wagaw*|wagacho*|wagachew*|wagachihu*|yewaga*|bewaga*|kewaga*|wega|wegaw*|wagga*
expensive|ውድ|wud|wedd
cheap, or cheapest|ርካሽ*|rikash*|rekash*|erkash*|irkash*
discount|ቅናሽ*|qinash*|kinash*|kenash*
free of charge|benetsa*|benesa*|netsa|nesa|benetza*|nexa|benexa|ነፃ*
money, or birr|birr*|bir|brr|bire|genzeb*|gnzeb*|ገንዘብ*
to pay, or payment|+ክፍያ*|መክፈል*|እከፍላ*|ይከፈላ*|ትከፍላ*|kefil*|bekifiya*|keflo*|kefye*
cash|bekash*|bejach*|begenzeb|cashu
bank transfer|bebank*|ማስተላለፍ*
receipt|ደረሰኝ*|deresegn*|deresen*|dereseny*
in instalments|bekits*|bekitse*|በየወሩ*
deposit, or in advance|ቅድሚያ*|kebd|qebd|qebdu|kebdu
to buy|መግዛት*|እገዛ*|gezche*|gezchalehu*|megzat*|megezat*|lemegzat*|ልገዛ*
to sell, or do you sell|ትሸጣ*|tishet*|teshet*|yishet*|yeshet*|lemeshet|sheyac*
order, or prescription|ማዘዝ*|ማዘዣ|azalehu*|azezku*|azize*|lazez*|lazz|izaz*|ezaz*|tizaz*|mazez*|tizaz|yale hakim tizaz|ትዕዛዝ*
deliver, send, or bring|ማድረስ*|ታደርሳ*|ታመጣ*|yidersal*|yedersal*|tadersalach*|tamet*|tadersu*|mamtat*|ታመጡ*|adirs*|adris*
open|kifit*|kift*|keft*|kifet*|kfit*|kft|ክፍት*|tikeft*|tkeft*|tekeft*|yikefet*|ykefet*|yekefet*|mekfet*|mikefet*|yemikefet*|yemtkeft*|yemtikeft*|tikefit*|ትከፍታ*|ይከፈታ*|የምትከፍቱ*|የሚከፈት*
closed, or close|zig|zg|zgi|zig new|tizega*|tzega*|tezega*|yizega*|yzega*|yezega*|mezgat*|yemizega*|yemtizeg*|yemtzeg*|ትዘጋ*|ይዘጋ*|የምትዘጉ*
hour, o'clock, or time|se'?at*|seat|seaat|saat|saat|sat|sehat*|seatu|seatun|beseat|kesent seat|keseat|eskeseat|ሰዓት*
opening hours|+የሥራ ሰዓት*|yesra seat*|yesira seat*|yesra saat*|yesira saat*|yesera seat*
time, or long|gize*|gizie*|ጊዜ*
day|qen|ken|qenu|kenu|kenat|kenatu|qenat|qenatu|beken|beqen
today|zare*|ዛሬ*
tomorrow|nege|nega|lenege|negee
yesterday|tilant*|tlant*|telant*|tinant*|tenant na
now|ahun*|አሁን*
morning|tewat*|tuwat*|twat*|ጠዋት*|ketewat*
afternoon|kesehat*|kesat behuala|kese'at behuala|keseat behuala|kesat*
evening, or night|mata|matta|lemata|bemata|yemata|kemata|leelit*|lelit*|ምሽት*|mishit*|mshet*
evening, or to sell|meshet
week|samint*|sament*|smnt*|ሳምንት*
month|wer|weru|werat*|bewer*
year|amet*|ametu|zemen*
Monday|segno*|sagno*|senyo*|segnno*|ሰኞ*
Tuesday|maksegno*|maksenyo*|makesegno*|maxegno*|maksagno*|ማክሰኞ*
Wednesday|rob|robe|irob*|erob*|reb'?u*|rebue*|ረቡዕ*
Thursday|hamus*|hamuse*|ሐሙስ*
Friday|arb|arib|arbe|arbi|arbun|yearb*|bearb*|kearb|eskearb
Saturday|kidame*|kdame*|qidame*|kidamie*|kedame*|qdame*|ቅዳሜ*
Sunday|ehud*|ehude*|ihud*|iud|eud|ehed|ihed|እሁድ*
every day|beyeqenu*|beyekenu*|behulum ken|hulu ken|hulum ken|በየቀኑ*
holiday|bea'?l*|beal*|be'al*|በዓል*
from, or beginning at|jemiro*|jemro*|yijemir*|yjemr*|yejemer*|ጀምሮ*
until, or up to|eske|iske|esk|isk|eskemech*
before|befit*|bifit*|kefit*
front, or before|fit|fitu
opposite|fit lefit|fitlefit*|fit le fit
after|behuala*|behwala*|bekuala*|buhala*|ከኋላ|በኋላ*
quickly|tolo*|befitnet*|bfitnet*
how long it takes|yifej*|yfej*|yefej*|ይፈጃ*|yiwesd*|ywesd*|yewesd*|ይወስዳ*
address|+አድራሻ*|adrash*|adirash*|aderash*
place, or area|+ቦታ*|bota*|akababi*|akebabi*|sefer*|sefere*|ሰፈር*|አካባቢ*
shop|+ሱቅ*|suk|suq|souk|sook|suku|suqu|suqachihu*|sukachihu*|sukachu*|suqachu*|suqachew|ሱቃችሁ*
you are found, or located|tigegnalachihu*|tigenyalachihu*|tgegnalachihu*|tegegnalachihu*|tigegnalachu*|tgegnalachu*|yigegnal*|ygegnal*|yegegnal*|yemitgegn*|yemtgegn*|yemtigegn*|yemigegn*|ትገኛ*|ይገኛ*|የምትገኙ*
to get, or to find|magegnet*|magnyet*|magnet*|agegnalehu*|agegnew*|magnyat*|lagegn*|lagign*
near, or beside|atgeb*|ategeb*|gon|kirb*|qirb*|kerb*|ቅርብ*|አጠገብ*
in, or inside|wist|wust|wistu|wustu|bewist*|bewust*|wusit*|wisit*|wuset
floor|foq*|fok|foku|foqu|ፎቅ*
building|hints*|hintsa*|hnts*|ሕንፃ*
to iron|lemetekos*|metekos*|yitekosal*|tekus*|lemetkes*
road|menged*|mengedu*|መንገድ*
come|memtat*|limta*|lmta*|imetalehu*|emetalehu*|metahu*|ልምጣ|lemta|lemeta|እመጣ*|limetu*
come back, come, or arrive|yimelesal*|ymelesal*|yemelesal*|temelis*|ይመለሳ*|yimetal*|ymetal*|yemetal*|ይመጣ*|yemimet*|yemimeles*
give back, or return a thing|melsulgn*|timelsalachihu*|memeles*|mames*|limelis*|limels*|lmels*|meless*|melse*|melsh*|melash*|መመለስ*|ልመልስ*|መልሼ*|memelles*
exchange, or change|meqeyer*|mekeyer*|meqyer*|likeyer*|lqeyr*|keyiru*|መቀየር*|ልቀይር*
phone|+silk*|slk*|selk*|silik*|sillk*|ስልክ*
number|+qutir*|qutr*|kutir*|kutr*|kuter*|quter*|qutur*|kutur*|ቁጥር*
phone number|sil kutir*|sil qutir*|silkutir*|silkutr*|silk kutir*|silk qutir*|silk qutr*|silk kutr*|slk qutr*|slk kutr*|silk quter*|silk kuter*|silik kutir*|sılk kutir*|yesilk kutir*|yesilk qutir*|silkachihu*|silkachu*
to call|medewel*|lidewil*|ldewl*|dewel*|dewil*|edewil*|idewil*|edewl*|ldewil*|ትደውላ*|መደወል*|ልደውል*|yemidewel*|yemdewl*
to write, or message|mets'?af*|litsaf*|lixaf*|tsafu*|mexaf*|melikt*|meliekt*|melekt*|መልእክት*|metsaf*
to talk, or contact|manager*|mananager*|lanagir*|lanagr*|lanageg*|magnegnet*|megenagnet*|ማነጋገር*|ማናገር*|መገናኘት*
stock, or in the shop|kemchit*|kimchit*|ክምችት*
sold out, or finished|alqual*|alkual*|alkwal*|alqwal*|alqo*|alko|aleqe*|aleke*|alkoal*|አልቋል*
big|tilik*|tiliq*|tlik*|tlq*|tliq*|telek*|telik*|teliq*|ትልቅ*|ትልቁ*
small|tinish*|tnish*|tinsh*|tenish*|tinnish*|anestegna*|anesteny*|ትንሽ*|አነስተኛ*|tinishu*
middle size|mekakelegna*|mekakeleny*|መካከለኛ*
size|mets'?en*|meten*|metenu*|liku|likke|lik|መጠን*|ልክ
long, or tall|rejim*|rezhim*|rejjim*|ረጅም*
short|achir*|achr*|acher*|አጭር*
colour|+qelem*|kelem*|keleme*|qelemu*|kelemat*|ቀለም*
red|qey|key|keyy|qeyy|qeyu
black|tikur*|tqur*|tiqur*|tkur*|tekur*|ጥቁር*
white|nech*|nechu*|netch*|ነጭ*
blue|semayawi*|semayawe*|ሰማያዊ*
green|arenguade*|arenguwade*|arengwade*|አረንጓዴ*
yellow, or only|bicha|bitcha|becha|bcha
yellow|bichaw*|bicha kelem*
type, or kind|ayinet*|aynet*|ainet*|አይነት*|ዓይነት*
new|addis|adis|adisu|addisu
old, or used|yeqoye*|yekoye*|arogi*|aroge*|አሮጌ*|yetetekem*|siko
good|tiru|tirunew|tirru|tru|turu|teru|ጥሩ*|arif
other|lela|lelaw|lelawn|leloch*|liela*|lelam
all|hulum*|hulu|hulun
only|bechaw|becha new
together|abro*|abrew*|andlay|and lay|አብሮ*
one|and
two|hulet*|hulett*|ሁለት*
three|sost*|sosit*|soset*|ሦስት*
four|arat|arati
five|amist*|amst*|amest*|አምስት*
six|sidist*|sdst*|sedest*|sidst*|ስድስት*
seven|sebat|sebatt|sebatu|besebat*
eight|simint|semint|smint|ስምንት
nine|zetegn*|zeteny*
twenty|haya|hiya
thirty|selasa|selassa
forty|arba
fifty|hamsa|amsa|hamsaa|amisa
sixty|silsa|sidsa|slsa
seventy|seba
eighty|semanya|semaniya|semania
ninety|zetena
hundred|meto|metto
thousand|shi|shih|shee
Nifas Silk (a district)|nifas silk*|nefas silk*
ten|asir|asser|asser
appointment, or booking|+qetero*|ketero*|qetaro*|ቀጠሮ*
to register|memezgeb*|mezgb*|limezgeb*|መመዝገብ*
to reserve|masyaz*|mastyaz*|liyaz*|lyaz*|yazulign*|yazilign*|yazlgn*|askemt*|asqemt*|ልያዝ*|ማስያዝ*
work, or make|sra|sira*|tiseralach*|tseralach*|teseralach*|yisera*|ysera*|yesera*|meserat*|tiseru*|ትሠራ*|ይሠራ*
broken|tesebr*|tesebir*|ተሰብ*
repair|tigena|tegena|metegen*|tetegin*|titegn*|teteginal*|ጥገና*|መጠገን*|tigena*|tegena*
warranty|wistina*|wstna*|wastina*|wastna*|ዋስትና*
child, or children|lij*|lej|leju|lejoch*|ldjoch*|ልጆች*|hitsan*|hisan*|hetsan*
woman, or women|yeset|yesiet|setoch*|yesetoch*|yeseat*|sietoch*
man, or men|yewend*|wendoch*|wend
people, or person|sew|sewoch*|lesew
house, or room|kifil*|kfl*|kfil*|bet
I paid|kefelku*|kefyalehu*|kefilku*|kefiyalehu*
braids|shuruba*|shurruba*|shrruba*|ሹሩባ*
netela (a white scarf)|netela*|netella*|ነጠላ*
bill, or account|hisab*|hesab*
go in, or be allowed in|yigebal*|ygebal*|megbat*|lemegbat*|ይገባል*
late, or delayed|zegeye*|yizegey*|yzegey*|tezegey*
pregnant|irguz*|ergiz*|erguz*|irgiz*
hot, or fresh|tikus*|tekus*|tkus*|ትኩስ*
brother|wendim*|wendme*|wendmoch*
key, or lock|qulf*|kulf*
garlic|nech shinkurt*|nech shnkurt*|nech shinkurit*
ID card|metawekiya*|metaweqia*|metawokia*|metawokiya*|metaweqiya*|metawekia*
weight|kibdet*|kebdet*|kbdet*
height|kumet*|qumet*
age|edme*|idme*|ዕድሜ*
food|migb*|mgb*|megeb*|ምግብ*
fasting|tsom*|yetsom*|xom*|som|yesom|ጾም*
water|wuha*|wiha*|wha
coffee pot (jebena)|ጀበና*
clothes|libs*|lbs*|lebs*|ልብስ*
shoes|chama*|ጫማ*
medicine|medhanit*|medanit*|medihanit*|medhanet*|መድኃኒት*
gift|sitota*|stota*|setota*|ስጦታ*
item, or thing|iqa*|eka*|eqa|eqaw|ekaw|ekawu|eqawu|iqaw*|ዕቃ*
photo, or picture|foto*|photo*|sieel|si'il*|se'el*
town, or city|ketema|kettema|ketemaw|ketemoch*|ketemachin*
country|ager|hager*|ageru
and|ena
or|weyis|weys|woyis|woys|weyim|weym
many, or a lot|bizu|bezu|bzu|ብዙ*
more|ተጨማሪ*
on|lay
do you give, or can I get|tisetalach*|tesetalach*|tsetalach*|tisetu*
if|kehone*|kalachihu*|kale
to, or towards|wede
with|gar
this|yih|yihe|yhe|yihen*|yhn|yihn|yichi
that|ya|yan|yachi
me, or for me|lene|ine|ene|ne|ኔ
for my child|lelije*|leleje*|lelje*`.split('\n').map((l) => l.split('|'));

// ---- From Ethiopic letters to the ways people type them.
export const ROWS = ['h', 'l', 'h', 'm', 's', 'r', 's', 'sh', 'q', 'qw', 'q', 'qw', 'b', 'v', 't', 'ch', 'h', 'hw', 'n', 'ny', "'", 'k', 'kw', 'h', 'hw', 'w', "'", 'z', 'zh', 'y', 'd', 'd', 'j', 'g', 'gw', 'g', 't', 'ch', 'p', 'ts', 'ts', 'f', 'p'];
const CONS = { h: 'h{0,2}', q: '(?:qu?|k|kk|qq|c)', k: '(?:k|kk|q|c)', sh: '(?:sh|ssh)', ch: '(?:t?ch|c)', ny: '(?:gn|ny|gny|nny|n)', ts: '(?:ts|tz|x|s)', zh: '(?:zh|j)', "'": "['h]?", qw: '(?:qu|kw|qw|ku|ko)', kw: '(?:ku|kw|qu)', gw: '(?:gu|gw|go)', hw: '(?:hu|hw|ku|kw)', j: '(?:j|jj|dj)', y: '(?:y|yy|i)', f: '(?:f|ff|ph)' };
const VOW = ['[ae]{1,2}', '[uo]{1,2}', '(?:[iey]|ee)', '(?:[ae]{1,2}h?)', '(?:i?ye|[ei]{1,2})', '[ieyu]?', '(?:[ou]{1,2}|w[oae])', 'w?[ua]{1,2}'];
const ETH = /[\u1200-\u1357]/, esc = (s) => s.replace(/[.+^${}()|[\]\\]/g, '\\$&');
function typed(word) {
  return [...word].map((ch, i, all) => {
    const c = ch.codePointAt(0) - 0x1200; if (c < 0 || c > 0x157) return ch === '*' ? "[a-z']*" : ch === ' ' ? '\\s*' : '';
    const row = ROWS[c >> 3], v = c & 7, last = i === all.length - 1; const base = (!i && row === 'h' ? 'h{1,2}' : CONS[row]) || `${row}{1,2}`;
    return base + (v === 5 && last ? '' : v === 5 && row === "'" ? '[ei]' : VOW[v]);
  }).join('');
}
const JOIN = "(?:(?:y|b|l|k|s?il|end|ind)[ei]'?)?";
const pattern = (w) => { const join = w[0] === '+', s = join ? w.slice(1) : w; return (join ? JOIN : '') + (ETH.test(s) ? typed(s) : s.split('*').map(esc).join("[a-z']*").replace(/\\\?/g, '?').replace(/ /g, '\\s+').replace(/'\?/g, "['h]?")); };
// The dictionary of the prices knows the products by their Amharic names. Very short ones would fit too many words.
const NOT = new Set(['s', 'm', 'l', 'ondelivery', 'nailsteel', 'colourprint', 'checkin', 'checkout', 'inside city', 'other cities', 'around', 'elsewhere', 'daily', 'weekly', 'monthly', 'yearly', 'hourly', 'open', 'close', 'delivery', 'return', 'person', 'used', 'night', 'birthday', 'maths', 'soup', 'single', 'men', 'evening', 'one', 'pot', 'new', 'both', 'small', 'big', 'child', 'repair', 'gift', 'cut', 'eye', 'page', 'face', 'install']);
const things = SAME.flatMap((l) => (NOT.has(l[0].replace(/\*/g, '')) ? [] : l.filter((w) => ETH.test(w) && w.replace(/[*\s]/g, '').length >= 3).map((w) => ({ en: l[0].replace(/\*/g, ''), w }))));
const LIST = [...OWN.flatMap(([en, ...list]) => list.map((w) => ({ en, w, own: true }))), ...things].filter((e) => e.w && (!e.own || !ETH.test(e.w) || e.w.replace(/[+*]/g, '').length > 1));
const len = (w) => w.replace(/[+*']/g, '').length * (ETH.test(w) ? 2 : 1), exact = (e) => (!ETH.test(e.w) && !/[*+]/.test(e.w) ? 1 : 0);
LIST.sort((a, b) => exact(b) - exact(a) || (b.own ? 1 : 0) - (a.own ? 1 : 0) || len(b.w) - len(a.w));
// Which letters a word can begin with. So only a few of the patterns are tried on each word, and only those are made ready.
const FIRST = { q: 'qkc', k: 'kqc', sh: 's', ch: 'ct', ny: 'gn', ts: 'tsx', zh: 'zj', "'": 'aeiouh', qw: 'qk', kw: 'kq', gw: 'g', hw: 'hk', j: 'jd', y: 'yi', f: 'fp' };
const firsts = (w) => { const join = w[0] === '+', s = join ? w.slice(1) : w, c = s.codePointAt(0) - 0x1200, own = c >= 0 && c <= 0x157 ? FIRST[ROWS[c >> 3]] || ROWS[c >> 3][0] : s[0]; return new Set([...own, ...(join ? 'yblksie' : '')]); };
const one = new Map(), many = [];
for (const e of LIST) { if (e.w.includes(' ')) many.push(e); else for (const f of firsts(e.w)) { if (!one.has(f)) one.set(f, []); one.get(f).push(e); } }
many.sort((a, b) => len(b.w) - len(a.w));
const ready = (e, whole) => (e.re ||= new RegExp(whole ? `^(?:${pattern(e.w)})$` : `(?<![a-z\\d'])(?:${pattern(e.w)})(?![a-z'])`));
const meaning = new Map();
function meaningOf(w) {
  if (meaning.has(w)) return meaning.get(w);
  const hit = ENGLISH.has(w) || w.length < 2 ? null : (one.get(w[0]) || []).find((e) => ready(e, true).test(w)) || null;
  if (meaning.size > 5000) meaning.clear(); meaning.set(w, hit); return hit;
}
// Everyday English words that a pattern above would take. In a mixed question they keep their own meaning.
const ENGLISH = new Set('course breakfast magnetic the a an i you we it is are was be do does did have has can will would and or but not no yes of in on at to for from with by how much many what where when who which why please thanks thank hello hi price cost open close closed delivery deliver order phone number address shop store free size color colour red black white blue big small large birr mini maxi set sets key keys code case cases table tables kids kid men women man woman ladies baby shirt shoes shoe dress dresses bag bags cream cake pizza burger coffee tea juice laptop charger cable card cash bank bus car room rooms single double time day week month monday tuesday wednesday thursday friday saturday sunday today tomorrow now nice good best sale model color colors pair kilo kg liter litre bed gold silver phone phones sim tv hd pro max plus box boxes same next last first machine lideta kebede metal ginger also just only one two three all any more some'.split(' '));

export function amharicWords(text) {
  let s = oneMark(String(text).normalize('NFKC')).toLowerCase().slice(0, 600); const out = [], keep = s;
  // Two words that belong together come first: "silk kutir" is a phone number.
  for (const e of many) {
    const m = ready(e, false).exec(s); if (!m) continue;
    out.push({ at: m.index, w: keep.slice(m.index, m.index + m[0].length), en: e.en, own: true }); s = `${s.slice(0, m.index)}${' '.repeat(m[0].length)}${s.slice(m.index + m[0].length)}`;
  }
  for (const m of s.matchAll(/(?<![\p{L}\p{M}\d'])[a-z][a-z']*(?![\p{L}\p{M}\d])/gu)) { const e = meaningOf(m[0]); if (e) out.push({ at: m.index, w: m[0], en: e.en, own: !!e.own }); }
  const seen = new Set(); return out.sort((a, b) => a.at - b.at).filter((x) => !seen.has(`${x.w} ${x.en}`) && seen.add(`${x.w} ${x.en}`));
}
// The meaning of the words of such a question: "suk" is shop.
export const meanings = (question) => amharicWords(question).map((x) => `"${x.w}" is ${x.en}.`).join(' ');
// Makes every pattern ready, a few at a time, so that no first visitor after a restart has to wait for it.
export function warmLatin(step) { const all = [...many.map((e) => [e, false]), ...[...one.values()].flat().map((e) => [e, true])]; const go = () => { for (const [e, whole] of all.splice(0, 40)) ready(e, whole).test('selam'); if (all.length) step(go); }; step(go); }
