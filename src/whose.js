// Whose price is it? "Macchiato 60 birr. Burger 350 birr." holds the number 60, and still a burger does not cost 60 birr.
// This is plain code that finds the words that stand with each price, in the facts and in the answer, and compares them.
// It says no only when the words of the answer belong to another price. When it can't tell, it says nothing: then the second AI check decides.
import { even } from './clock.js';
import { FREE } from './claims.js';
import { guessLang } from './lang.js';
import { amounts } from './meaning.js';
import { CURRENCY } from './money.js';

// Words of shops that mean the same in English, Amharic and Afaan Oromo. Each group stands for one thing. Endings are left open with "*".
export const SAME = `
small|smaller|smallest|mini|s|ትንሽ|ትንሹ|ትንሿ|ትናንሽ|አነስተኛ|አነስ ያለ*|xiqq*|xinn*
medium|mid|middle|regular|m|መካከለኛ*|መለስተኛ*|giddu galees*|giddugale*|jiddu gale*
large|larger|largest|big|bigger|biggest|l|ትልቅ|ትልቁ|ትልቋ|ትላልቅ|gudd*
half|ግማሽ*|walakk*
full|whole|ሙሉ|ሙሉው|ሙሉውን|guutuu*
double|ደብል*|ባለ ሁለት አልጋ|ባለሁለት አልጋ|daabil*|dabal*|kutaan nama lamaa|kutaa nama lamaa|kutaan siree lamaa|kutaa siree lamaa
single|ነጠላ*|ባለ አንድ አልጋ|ባለአንድ አልጋ|qeenxee*|kutaan nama tokkoo|kutaa nama tokkoo|kutaan siree tokkoo|kutaa siree tokkoo|kutaan nama tokko|kutaa nama tokko
family|families|ቤተሰብ*|ለቤተሰብ|maatii*
coffee|ቡና*|buna|bunni|bunaa|bunni*
tea|ሻይ*|shaayii*|shaay*
beer|ቢራ*|biiraa*
soft drink|soft drinks|soda|ለስላሳ*|lallaafaa*
wine|ወይን*|ወይን ጠጅ|wayinii*
cheese|ቺዝ*|አይብ*|chiizii*|ayibii*
milk|ወተት*|aannan*
water|ውሃ*|ውኃ*|bishaan*
juice|ጁስ*|ጭማቂ*|juusii*|cuunf*
bread|ዳቦ*|ዳቦው|daabboo*|daabboon*
cake|cakes|ኬክ*|keek*
honey|ማር|ማሩ|damma|dammi|dammaa
butter|ቅቤ*|dhadhaa*
egg|eggs|እንቁላል*|hanqaaquu*|killee*
beef|የበሬ*|በሬ|foon loon*|loonii|loon
lamb|mutton|sheep|የበግ*|በግ|hoolaa*
goat|የፍየል*|ፍየል*|re'ee*
chicken|ዶሮ*|lukkuu*|handaaqqoo*
fish|ዓሳ*|አሳ*|ዓሣ*|አሣ*|qurxummii*
meat|ሥጋ*|ስጋ*|foon|foonii
rice|ሩዝ*|ruuz*
flour|ዱቄት*|daakuu*
teff|ጤፍ*|xaafii*
sugar|ስኳር*|sukkaara*
salad|ሰላጣ*|salaax*
soup|ሾርባ*|shorbaa*
breakfast|ቁርስ*|ciree*
lunch|ምሳ*|laaqana*
dinner|እራት*|ራት|irbaata*
shirt|shirts|ሸሚዝ*|ሸሚዞ*|shamiz*|shamiiz*
trousers|pants|ሱሪ*|surree*
dress|dresses|kemis|ቀሚስ*|ቀሚሶ*|wandaboo*|qamisii*
shoe|shoes|ጫማ*|kophee*
jacket|ጃኬት*|jaakkee*
suit|suits|ሙሉ ልብስ*|suufii*
skirt|ጉርድ*
sweater|ሹራብ*
hat|cap|ኮፍያ*|barneexaa*
bag|bags|ቦርሳ*|boorsaa*|korojoo*
belt|ቀበቶ*|sabbata*
sock|socks|ካልሲ*|kaalsii*
scarf|scarves|ሻርፕ*|ነጠላ*
sunglasses|የፀሐይ መነጽር*|የፀሀይ መነፅር*|የፀሐይ መነፅር*|fuullee aduu|burcuqqoo ijaa aduu
reading|የንባብ*|ንባብ*|dubbis*
lens|lenses|ሌንስ*|leensii*
eye|eyes|ዓይን*|የዓይን*|አይን*|የአይን*|ija|ijaa*
glasses|መነጽር*|መነፅር*
ring|rings|ቀለበት*|qubeelaa*
cut|haircut|trim|ቁረጥ*|መቁረጥ*|ቆረጣ*|ፀጉር መቆረጥ*|መቆረጥ*|ለመቆረጥ|muruu*|muraa*|mura|murachuu*
beard|shave|ጺም*|ፂም*|ጢም*|areed*
braid|braids|braiding|ሹሩባ*|shurrubbaa*|dhahannaa*
colour|color|colouring|dye|ቀለም*|halluu*
wash|washing|ማጠብ*|እጥበት*|መታጠብ*|ለማጠብ|dhiquu*|dhiqa*|dhiqannaa*|miicuu*
dry|drying|ማድረቅ*|gogsuu*
iron|ironing|ተኩስ*|መተኮስ*|ለመተኮስ|kaawiyyaa*
manicure|ማኒኪ*|ማኒክ*|maanikii*|manikii*|maanikiy*|manikiy*|maanikuur*|manikuur*
pedicure|ፔዲኪ*|ፔዲክ*|peedikii*|pedikii*|peedikiy*|pedikiy*|peedikuur*|pedikuur*
straightening|straighten|ማቅናት*|መስተካከል*|qajeelch*
nail|nails|ጥፍር*|qeensa*
face|facial|ፊት|የፊት|fuulaaf
massage|ማሳጅ*|masaajii*|sukkuumm*
makeup|make-up|ሜካፕ*|meekaappii*
hair|ጸጉር*|ፀጉር*|የፀጉር|የጸጉር|rifeens*
men|man|men's|mens|gents|ወንድ*|ወንዶች*|የወንድ*|dhiir*
women|woman|women's|womens|ladies|lady|ሴት*|የሴት*|ሴቶች|dubart*|durb*
child|children|children's|kid|kids|kid's|kids'|ልጅ*|ልጆች|ሕፃን*|ህፃን*|ሕፃናት|ህጻናት|daa'im*|ijoollee*|mucaa*
baby|babies|ጨቅላ*
adult|adults|አዋቂ*|ga'eess*|ga'eessa*
student|students|ተማሪ*|barat*
phone|phones|mobile|ስልክ*|ስልኮ*|bilbil*
screen|display|ስክሪን*|iskiriinii*|shaashaa*
battery|ባትሪ*|baatirii*
charger|chargers|ቻርጀር*|chaarjarii*
tv|television|televisions|smart tv|ቴሌቪዥን*|ቲቪ*|televizhinii*|televiziyoonii*|tiivii*
power bank|powerbank|power banks|ፓወር ባንክ*|ፓወር ባንኩ*|paawar baankii*
headphones|earphones|headphone|ማዳመጫ*
printer|printers|ፕሪንተር*|piriintarii*
fridge|refrigerator|ፍሪጅ*|firiijii*
camera|cameras|ካሜራ*|kaameeraa*
laptop|laptops|ላፕቶፕ*|laaptoop*
photo|photos|picture|ፎቶ*|suur*
passport|ፓስፖርት*|paaspoort*
wedding|bridal|bride|ሠርግ*|የሠርግ*|ሰርግ*|የሰርግ*|cidha|cidhaa*
birthday|ልደት*|የልደት*|guyyaa dhaloot*|dhalootaa*|dhalootaaf
door|doors|በር|በሩ|በሮች|balbal*
window|windows|መስኮት*|foddaa*
table|tables|ጠረጴዛ*|minjaala*|xarapheezaa*
chair|chairs|ወንበር*|teessoo*|barcuma*
bed|beds|አልጋ*|siree*
curtain|curtains|መጋረጃ*|golgaa*
carpet|carpets|rug|ምንጣፍ*|afaa|afaan mana*
mattress|mattresses|ፍራሽ*|firaash*
pillow|pillows|ትራስ*|boraatii*
blanket|blankets|ብርድ ልብስ*|ብርድልብስ*|uffata halkan*|bilaankeetii*
cupboard|wardrobe|closet|cabinet|ቁም ሳጥን*|ቁምሳጥን*|kabbaadii*|saanduqa uffataa
stove|cooker|ምድጃ*|istoovii*
lamp|light|lights|lighting|መብራት*|ibsaa*
sofa|sofas|ሶፋ*|soofaa*
install|installing|installation|fitting|መግጠም*|ገጠማ*|ለመግጠም|dhaabuu*|dhaabuun|fe'uu*
repair|fix|fixing|ጥገና*|መጠገን*|ለመጠገን|suphaa*|suphuu*
delivery|deliver|delivered|delivers|shipping|ship|send|sending|bring|bringing|brings|መላክ*|ማምጣት*|fiduu*|ማድረስ*|የማድረስ|ማድረሻ*|እናደርሳ*|ማጓጓዣ*|geess*|erguu*
return|returns|መመለስ*|deebis*
inside city|in the city|within the city|within city|ከተማ ውስጥ|በከተማው|በከተማ|magaalaa keess*
other cities|other city|other towns|outside addis*|outside the city|regional|regions|ክልል*|ሌሎች ከተሞች*|ሌላ ከተማ*|ከአዲስ አበባ ውጭ|ከአዲስ አበባ ውጪ|ከከተማ ውጭ|ከከተማ ውጪ|magaalaa biraa*|magaalota biraa*|finfinnee ala|finfinneen ala|magaalaan ala|magaalaa ala
outside|out of town|ውጭ*|ውጪ*|ala|alaa
elsewhere|everywhere else|anywhere else|other places|other areas|other place|ሌላ ቦታ*|ሌሎች ቦታዎች*|bakka biraa*|iddoo biraa*|bakkeewwan biraa*
around|outskirts|surroundings|nearby|naannoo*|አካባቢ*
addis ababa|addis|አዲስ አበባ*|በአዲስ አበባ|ለአዲስ አበባ|finfinnee*|addis ababaa
room|rooms|grade|grades|ክፍል*|ክፍሉ|kutaa*|kutaan
night|nights|ሌሊት*|አዳር*|halkan*
person|people|persons|guest|ሰው*|ሰዎች|nama|namaa*|namni
bus|አውቶቡስ*|አውቶብስ*|baas*|otobus*
ticket|tickets|ትኬት*|ቲኬት*|tikeet*
lesson|lessons|class|classes|course|courses|training|ትምህርት*|ሥልጠና*|ስልጠና*|ሰልጠና*|ኮርስ*|barnoot*|leenji*|koorsii*
maths|math|mathematics|ሒሳብ*|ሂሳብ*|herreg*
english|እንግሊዝኛ*|ingiliff*|ingiliz*
arabic|አረብኛ*|ዓረብኛ*|arabiff*
registration|register|ምዝገባ*|galmee*
certificate|ሰርተፍኬት*|ሰርቲፊኬት*
malaria|ወባ*|የወባ*|busaa
pregnancy|እርግዝና*|የእርግዝና*|ulfa*
blood sugar|የስኳር*|sukkaara dhiig*|dhukkuba sukkaar*
exam|test|testing|ምርመራ*|መመርመር*|ፈተና*|qorannoo*|qormaat*
blood pressure|የደም ግፊት*|dhiibbaa dhiig*
doctor|consultation|visit|ሐኪም*|ሀኪም*|ዶክተር*|hakiim*|doktar*|doktor*
injection|መርፌ*|lilmoo*
swimming|swim|ዋና|የዋና|daakkaa*
football|soccer|እግር ኳስ*|የእግር ኳስ*|kubbaa miilaa*
ball|balls|ኳስ*|kubbaa*
jersey|t-shirt|t-shirts|tshirt|ቲሸርት*|ማሊያ*|maaliyaa*|tii-sharti*
uniform|ዩኒፎርም*|yuuniifoormii*
school|ትምህርት ቤት*|የትምህርት ቤት*|mana barumsaa*|mana barnootaa*
pen|pens|እስክሪብቶ*|እስኪርብቶ*|biirroo*|qalama*
notebook|notebooks|exercise book|exercise books|ደብተር*|dabtara*
calculator|ካልኩሌተር*|herregduu*|kaalkuleetara*
computer|ኮምፒውተር*|ኮምፒዩተር*|kompiitar*|koompiitar*
seed|seeds|ዘር|ዘሮች|የዘር|sanyii*
maize|corn|በቆሎ*|boqqolloo*
wheat|ስንዴ*|qamadii*
barley|ገብስ*|garbuu*
tomato|tomatoes|ቲማቲም*|timaatim*
onion|onions|ሽንኩርት*|qullubbii*
potato|potatoes|ድንች*|dinnicha*|moosee*
banana|bananas|ሙዝ*|muuzii*
orange|oranges|ብርቱካን*|burtukaana*
yoghurt|yogurt|እርጎ*|ergoo*|itittuu*
dog|dogs|ውሻ*|የውሻ*|saree*
cat|cats|ድመት*|የድመት*|adurree*
vaccine|vaccination|vaccinations|ክትባት*|የክትባት*|talaallii*
hall|halls|አዳራሽ*|galma*
meeting|meetings|ስብሰባ*|የስብሰባ*|walga'ii*|walga'iif
rent|rental|hire|ኪራይ*|የኪራይ*|መከራየት*|kiraa*|kireeff*
perfume|perfumes|ሽቶ*|shittoo*|shittoon
shampoo|ሻምፖ*|ሻምፑ*|shaampoo*
cream|ክሬም*|kireemii*
lipstick|ሊፕስቲክ*|የከንፈር ቀለም*|liipistikii*
steam|እንፋሎት*|የእንፋሎት*|hurka|hurkaa*
foot|feet|leg|እግር|የእግር|miila|miilaa*
engine|motor|ሞተር*|የሞተር*|mootora*
car|cars|መኪና*|የመኪና*|makiinaa*|konkolaataa*
bicycle|bike|bicycles|bikes|ብስክሌት*|ሳይክል*|biskileetii*|saayikilii*
motorcycle|motorbike|ሞተር ሳይክል*|ሞተርሳይክል*|doqdoqqee*
tyre|tire|tyres|tires|ጎማ*|goommaa*
brake|brakes|ፍሬን*|fireenii*
solar|ሶላር*|የሶላር*|soolaarii*
town|in town|ከተማ|magaalaa|magaalaan
rural|countryside|ገጠር*|baadiyyaa*
cleaning|clean|ጽዳት*|ማጽዳት*|ፅዳት*|ማፅዳት*|qulqulleess*
business card|business cards|ቢዝነስ ካርድ*|kaardii hojii
banner|banners|ባነር*|baanarii*
page|pages|ገጽ*|ገፅ*|fuula|fuulaa*
tooth|teeth|dental|ጥርስ*|ilkaan*
pepper|berbere|በርበሬ*|barbare*
shiro|ሽሮ*|shiroo*
mitmita|ሚጥሚጣ*|mimmixa*|mimmixni
injera|እንጀራ*|buddeen*|biddeen*
oil|ዘይት*|zayitii*
soap|ሳሙና*|saamunaa*
paint|ቀለም ቅብ*|dibuu*
cement|ሲሚንቶ*|simintoo*
nailsteel|ምስማር*|mismaara*
membership|member|አባልነት*|የአባልነት*|miseensum*
daily|day pass|per day|a day|በቀን|የቀን|ለቀን|ዕለታዊ*|guyyaatti|guyyaa guut*|guyyaa tokko*|full day|whole day|ሙሉ ቀን*
weekly|a week|per week|በሳምንት|የሳምንት|ሳምንታዊ*|torbanitti|torban tokko*
monthly|a month|month|ji'aa|per month|one month|1 month|በወር|የወር|ወርሃዊ*|የአንድ ወር|ለአንድ ወር|ለ1 ወር|1 ወር|አንድ ወር|ji'aan|ji'atti|ji'a tokko*|ji'a 1
yearly|year|full year|one year|1 year|1 ዓመት|አንድ ዓመት|annual|annually|a year|per year|በዓመት|የዓመት|በአመት|የአመት|ዓመታዊ*|አመታዊ*|waggaatti|waggaa*
hourly|an hour|per hour|one hour|1 hour|ለ1 ሰዓት|1 ሰዓት|ለአንድ ሰዓት|አንድ ሰዓት|በሰዓት|የሰዓት|ለሰዓት|sa'aatitti|sa'aatii tokko*|sa'aatii 1
upfront|advance|in advance|deposit|first|ቅድሚያ*|ቀድመው|ቀድሞ|ቅድመ*|dursa*|dura
ondelivery|on delivery|on arrival|ሲረከቡ|ሲደርስ*|ሲረከብ*|yeroo gah*|yommuu fudhat*|yeroo fudhat*
both|together|አንድ ላይ|ሁለቱም|ሁለቱም|ሁለቱን*|በአንድ ላይ|አብረው|lamaan*|lachuu*|waliin
white|ነጭ*|adii*
black|ጥቁር*|gurraacha*|gurraatti
red|ቀይ*|diimaa*
blue|ሰማያዊ*|cuquliisa*
green|አረንጓዴ*|magariisa*
gold|golden|ወርቅ*|ወርቃማ*|warqee*
silver|የብር ቀለበት|የብር ጌጥ|meetii*
leather|ቆዳ*|የቆዳ*|gogaa*
cotton|ጥጥ*|የጥጥ*|jirbii*
insurance|insurances|insurer|ኢንሹራንስ*|inshuraans*|seguro|seguros|assurance|assurances|versicherung*|تأمين
fasting|ጾም*|ፆም*|የጾም*|የፆም*|sooma*|soomii*
alone|by itself|on its own|ብቻው*|ብቻዋን|ለብቻ*|kophaa*|qofaa isaa
bleach|በረኪና*|bilichii*
rose|roses|ጽጌረዳ*|ፅጌረዳ*|roozii*
wood|wooden|እንጨት*|የእንጨት*|muka|mukaa*
metal|iron door|ብረት*|የብረት*|sibiil*
used|second-hand|secondhand|ያገለገለ*|ያገለገሉ*|itti fayyadam*|fayyadame*
new|brand-new|አዲስ|አዲሱ|haaraa*|haara*
hot|ትኩስ*|ho'aa*
cold|iced|ቀዝቃዛ*|qorraa*
raw|ጥሬ*|dheedhii*
roasted|የተቆላ*|akaawwame*|waaddam*|waadam*|affeelam*
pot|pots|ጀበና*|jabana*|jebena*
basket|baskets|ቅርጫት*|ቅርጫቶ*|gaanbaa*|guuboo*
key|keys|furtuu*
grinding|mill|ወፍጮ*|መፍጨት*
flower|flowers|አበባ|አበቦች|abaaboo*|daraaraa*
book|books|መጽሐፍ*|መጻሕፍት|kitaab*
print|printing|ህትመት*|ሕትመት*|ፕሪንት*|maxxans*|piriintii*
copy|photocopy|copies|ኮፒ*|kooppii*|footookooppii*
colourprint|በቀለም|halluudhaan
lock|locks|padlock|padlocks|መቆለፊያ*|ጓጉንቸር*|ቁልፍ*|qulfii*
bulb|light bulb|አምፖል*|ampoolii*
shovel|spade|አካፋ*|akaafaa*
hammer|መዶሻ*|burrusaa*|madooshaa*
tank|ታንከር*|ታንኳ*|taankarii*
suite|ስዊት*|ስዊቱ|suwiitii*|suutii*
airport|ኤርፖርት*|አየር ማረፊያ*|buufata xiyyaar*
open|opens|opening|እንከፍታለን|ክፍት|የሚከፈት*|ይከፈታል|ban*
close|closes|closing|closed|እንዘጋለን|ዝግ|ይዘጋል|የሚዘጋ*|ስለምንዘጋ|cuf*
checkin|check-in|check in|መግቢያ*|መግባት*|ለመግባት|seenuu*|seensa*|seenuun
checkout|check-out|check out|መውጫ*|መውጣት*|ለመውጣት|ba'uu*|ba'iins*
pickup|pick up|pick-up|collection|collect|መረከብ*|መቀበያ*
kitchen|ወጥ ቤት*|ኩሽና*|kushiinaa*|mana nyaataa kushina
`.trim().split('\n').map((l) => l.split('|'));
// Words that say nothing about which thing is meant.
const EMPTY = new Set(`kg kilo kilos kilogram ኪሎ ኪሎግራም kiiloo gram grams ግራም giraama litre liter litres ሊትር liitira ml cm the a an is are was it its it's this that these those we you our your they their them he she i me my us and or but for of to in on at by with from per each every one any all some only just also too so if as be been will can could may would do does did have has had get gets got yes no not hi hello hey sure thanks thank please welcome happy glad help great good nice lovely morning afternoon evening today tomorrow now then here there more most less than about around up down over under into months years weeks days hours cost costs costing price prices priced pricing pay pays paid paying charge charges charged fee fees total comes come goes go going take takes want wants would like likes need needs buy buys order orders ordering available stock make makes offer offers sell sells give gives serve serves let know which what how much many when where who why while well very really still currently right exactly plus including included includes don't other rest same done within
ባለ ያለው ያላት የሆነ የሚሆን ነው ናቸው ነን ነሽ ነህ ነዎት ዋጋ ዋጋው ዋጋዋ ዋጋቸው የሚሸጠው ይሸጣል እንሸጣለን ብቻ እና ወይም ግን ደግሞ ሲሆን ይሆናል አለ አለን አሉ አሉን አላቸው አለው አለዎት ይችላሉ እንችላለን ይከፍላሉ መክፈል ይከፈላል ያስከፍላል እናስከፍላለን እባክዎ እባክዎን ሰላም አዎ አይ በ ለ ከ የ ወደ እስከ ስለ ላይ ውስጥ ጋር ቤት ይህ ያ ይሄ እኛ እርስዎ የእኛ የእኔ እርስዎን በጣም ጥሩ ከፈለጉ ቢፈልጉ ይፈልጋሉ ሲፈልጉ ይምጡ መምጣት ማዘዝ ይዘዙ ካዘዙ ከገዙ ሲገዙ መግዛት እያንዳንዱ እያንዳንዳቸው አንዱ አንድ አንዷ እንኳን እንኳ ዛሬ ነገ አሁን እዚህ እናመሰግናለን አመሰግናለሁ ፍሬ ክፍያ ክፍያው ያገኛሉ ማግኘት እንሰጣለን እናዘጋጃለን እናቀርባለን
dha ti jira jiru qaba qabna qabdu qabdan gatii gatiin gatiisaa gatiinsaa isaa ishee isaanii kan kana kun sun fi yookiin yookaan yookin garuu immoo ammoo yoo ta'a ta'u ta'e eeyyee lakki nagaa akkam baga gammaddan nagaan dhuftan maaloo galatoomaa isiniif isin keessan keenya nuti nu ni hin keessa keessatti irratti irraa hanga gara bira biratti wajjin tokko tokkoon tokkotti tokkoof hunda hundi qofa callaa har'a boru amma as kaffaltu kaffaltan kaffaltii kaffaluu kaffaltiin kaffaltiinsaa bituu bittan ajajuu ajaja ajajaa gurgurra gurguramu gurgurama kennina qopheessina argattu argachuu barbaaddu barbaaddan yommuu yeroo akka baay'ee gaarii dandeessu dandeessan dandeenya fudhata baasa baasaa`.split(/\s+/));
const UNIT = 'kg|kilos?|kilograms?|ኪሎ|ኪሎግራም|kiiloo|kiiloon|g|gm|gr|grams?|ግራም|giraama|ml|ሚ\\.?ሊ|ሚሊ ?ሊትር|l|lit(?:er|re)s?|ሊትር|liitira|liitirii|cm|ሴ\\.?ሜ|sm|m|met(?:er|re)s?|ሜትር|meetira|gb|ጂቢ|tb|inch(?:es)?|ኢንች|hours?|ሰዓት|days?|ቀን|weeks?|ሳምንት|months?|ወር|minutes?|min|ደቂቃ|pcs|pieces?|ፍሬ|persons?|people|ሰው';
const UNITS = [['kg', /^(?:kg|kilo|ኪሎ|kiiloo)/iu], ['ml', /^(?:ml|ሚ)/iu], ['g', /^(?:g|gm|gr|grams?|ግራም|giraama)$/iu], ['l', /^(?:l|lit|ሊትር|liitir)/iu], ['cm', /^(?:cm|ሴ|sm)/iu], ['gb', /^(?:gb|ጂቢ)/iu], ['mo', /^(?:month|ወር)/iu]];
const COUNT = { two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10, ሁለት: 2, ሦስት: 3, ሶስት: 3, አራት: 4, አምስት: 5, ስድስት: 6, አስር: 10, lama: 2, lamaaf: 2, sadii: 3, sadiif: 3, afur: 4, shan: 5, jaha: 6, kudhan: 10 };

// ---- Sounds. A borrowed word is written in its own way in each language: "macchiato", "ማኪያቶ", "maakiyaatoo".
const ROW = { 0: 'h', 1: 'l', 2: 'h', 3: 'm', 4: 's', 5: 'r', 6: 's', 7: 'sh', 8: 'k', 9: 'k', 10: 'k', 12: 'b', 13: 'v', 14: 't', 15: 'c', 16: 'h', 18: 'n', 19: 'n', 20: '', 21: 'k', 23: 'h', 25: 'w', 26: '', 27: 'z', 28: 'z', 29: 'y', 30: 'd', 31: 'd', 32: 'j', 33: 'g', 35: 'g', 36: 't', 37: 'c', 38: 'p', 39: 's', 40: 's', 41: 'f', 42: 'p' };
const VOWEL = ['a', 'u', 'i', 'a', 'e', '', 'o', 'a'];
const latin = (w) => [...w].map((c) => { const n = c.codePointAt(0) - 0x1200; return n < 0 || n > 0x15f ? c : (ROW[n >> 3] ?? '') + VOWEL[n & 7]; }).join('');
const sound = (w, ox = 'ks') => latin(w.toLowerCase()).normalize('NFD').replace(/[\u0300-\u036f']/g, '').replace(/x/g, ox).replace(/ph/g, 'f').replace(/tion/g, 'xn').replace(/sh/g, 'x').replace(/cch/g, 'k').replace(/tch|ch/g, 'ç').replace(/cc?(?=[eiy])/g, (m) => (m.length > 1 ? 'ç' : 's')).replace(/c|ck|q/g, 'k').replace(/ç/g, 'c').replace(/v/g, 'b').replace(/(?<=[^aeiou])e$/, '').replace(/y(?![aeiou])/g, 'i').replace(/(.)\1+/g, '$1');
const bones = (s) => s.replace(/[aeiouy]/g, '').replace(/z/g, 's').replace(/(.)\1+/g, '$1');
// The ways a word can be cut: prefixes and endings that Amharic and Afaan Oromo hang on it.
function cuts(w) {
  const out = new Set([w]);
  if (/[\u1200-\u137f]/.test(w)) {
    const heads = [w, ...(/^(?:የ|በ|ለ|ከ)/.test(w) && w.length > 2 ? [w.slice(1)] : []), ...(/^(?:ስለ|እንደ|ባለ|እስከ)/.test(w) && w.length > 4 ? [w.replace(/^(?:ስለ|እንደ|ባለ|እስከ)/, '')] : [])];
    for (const h of heads) for (const e of ['', 'ን', 'ው', 'ውን', 'ዋ', 'ና', 'ም', 'ስ', 'ዎች', 'ዎቹ', 'ች', 'ቹ', 'ዎችን', 'ያችን', 'ዎት', 'ኦ', 'ቻችን']) if (h.endsWith(e) && h.length - e.length >= 2) out.add(h.slice(0, h.length - e.length));
  } else if (w.length > 4) {
    for (const e of ["'s", 's', 'es', 'n', 'ni', 'ii', 'iin', 'iis', 'if', 'f', 'oota', 'ota', 'icha', 'ichi', 'tti', 'itti', 'dha', 'dhaan', 'an', 'een', 'oon', 'aan', 'aaf', 'oof', 'eef', 'uun', 'uu', 'aas', 'oos']) if (w.endsWith(e) && w.length - e.length >= 3) out.add(w.slice(0, w.length - e.length));
  }
  return [...out];
}
const near = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return false; let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length] <= max; };
const kept = new Map();
const forms = (w) => { let r = kept.get(w); if (!r) { if (kept.size > 20000) kept.clear(); r = [...new Set(cuts(w).flatMap((c) => [sound(c), ...(c.includes('x') ? [sound(c, 't')] : []), ...(/ee|ea|oo/.test(c) ? [sound(c.replace(/ee|ea/g, 'i').replace(/oo/g, 'u'))] : [])]))].filter((s) => s.length > 1).map((s) => ({ s, b: bones(s) })); kept.set(w, r); } return r; };
const local = (w) => /[\u1200-\u137f]/.test(w);
function alike(a, b) {
  if (a === b) return true;
  for (const x of forms(a)) for (const y of forms(b)) {
    if (x.s === y.s && x.s.length > 2) return true;
    const n = Math.min(x.b.length, y.b.length);
    if (n >= 3 && x.b === y.b && (local(a) !== local(b) || near(x.s, y.s, x.s.length > 6 ? 3 : 2))) return true;
    if (n === 2 && x.b === y.b && local(a) !== local(b) && near(x.s, y.s, 1)) return true;
    if (n >= 5 && near(x.b, y.b, 1) && x.b[0] === y.b[0]) return true;
  }
  return false;
}

// ---- Words. Each word becomes a sign: "=12" for a group above, "#50ml" for a measure, or the word itself.
const GROUPS = SAME.flatMap((l, i) => l.map((w) => ({ i, open: w.endsWith('*'), w: w.replace('*', '') }))), PHRASES = GROUPS.filter((g) => g.w.includes(' ')).sort((a, b) => b.w.length - a.w.length), LONE = GROUPS.filter((g) => !g.w.includes(' ')), EXACT = new Map(LONE.filter((g) => !g.open).map((g) => [g.w, g.i])), OPEN = LONE.filter((g) => g.open).sort((a, b) => b.w.length - a.w.length);
const at = (w) => SAME.findIndex((l) => l[0] === w), KIN = [['small', 'medium', 'large'], ['daily', 'weekly', 'monthly', 'yearly', 'hourly'], ['double', 'single'], ['men', 'women', 'child'], ['half', 'full']].map((l) => l.map(at));
const HALF = at('half'), RIVAL = new Map(KIN.flatMap((l) => l.map((x) => [x, l])));
const groupOf = (w) => { for (const c of cuts(w)) { if (EXACT.has(c)) return EXACT.get(c); } for (const c of local(w) ? cuts(w) : [w]) { const g = OPEN.find((x) => c.startsWith(x.w) && c.length - x.w.length <= (local(c) ? 4 : 7)); if (g) return g.i; } return -1; };
const phraseRe = new RegExp(`(?<![\\p{L}\\p{M}\\d])(?:${PHRASES.map((g) => `(${g.w.replace(/[.]/g, '\\.')}${g.open ? '[\\p{L}\\p{M}]*' : ''})`).join('|')})(?![\\p{L}\\p{M}\\d])`, 'giu');
const MONEYS = new RegExp(CURRENCY, 'giu'), MEASURE = new RegExp(`(?<![\\d.,])(\\d+(?:[.,]\\d+)?)[\\s-]*(?:(${UNIT})(?![\\p{L}\\p{M}]))?`, 'giu');
const NUMS = Object.keys(COUNT).join('|'), COUNTED = new RegExp(`(?<![\\p{L}\\p{M}])(?:(${NUMS})\\s+(?=(?:${UNIT})(?![\\p{L}\\p{M}]))|(kiiloo|liitira|giraama|ji'a|meetira) (${NUMS})(?![\\p{L}\\p{M}]))`, 'gu');
const ORDERS = /(?<!\p{L})(?:small|smaller|smallest|large|larger|big|bigger|lower|higher)\s+(?:orders?|purchases?|amounts?|sums?|baskets of goods)(?!\p{L})/giu;
export function words(text) {
  // "Smaller orders" are orders for less money, and no small product.
  const out = []; let s = text.toLowerCase().replace(ORDERS, ' ').replace(MONEYS, ' ');
  s = s.replace(COUNTED, (m, n, a, b) => (n ? `${COUNT[n]} ` : `${a} ${COUNT[b]}`));
  // Afaan Oromo says "kilo 2" where others say "2 kilos".
  s = s.replace(/(?<![\p{L}\d])(kiiloo|liitira|giraama|ji'a|meetira|ml|cm|sm|kg|gm) (\d+(?:[.,]\d+)?)(?![\d.,]*\d|\p{L}{4})/gu, (m, u, n) => { out.push({ k: `#${Number(n.replace(',', '.'))}${u === "ji'a" ? 'mo' : UNITS.find(([, r]) => r.test(u))?.[0] || ''}`, w: m }); return ' '; });
  s = s.replace(phraseRe, (m, ...g) => { out.push({ k: `=${PHRASES[g.findIndex((x) => x !== undefined)].i}`, w: m }); return ' '; });
  s = s.replace(MEASURE, (m, n, u) => { out.push({ k: `#${Number(n.replace(',', '.'))}${u ? UNITS.find(([, r]) => r.test(u))?.[0] || '' : ''}`, w: m }); return ' '; });
  for (const w of s.match(/[\p{L}\p{M}][\p{L}\p{M}'-]*/gu) || []) {
    if (COUNT[w]) { out.push({ k: `#${COUNT[w]}`, w }); continue; }
    if (EMPTY.has(w)) continue;
    const g = groupOf(w); if (g >= 0) { out.push({ k: `=${g}`, w }); if (w.startsWith('haircut')) out.push({ k: `=${at('hair')}`, w }); } else if (w.length > 1 && !cuts(w).some((c) => EMPTY.has(c))) out.push({ k: w, w });
  }
  return out;
}
const letters = (k) => k[0] !== '=' && k[0] !== '#';
export const same = (a, b) => a.k === b.k || (letters(a.k) && letters(b.k) && alike(a.k, b.k));

// ---- Which words belong to which price.
const BREAK = /[,;፣፤،:(]\s+(?!\d+\s*(?:ml|g)\b)|\n|\s(?:and|or|but|while|whereas|with|plus|እና|ወይም|ግን|ሲሆን|fi|yookiin|yookaan|yoo ta'u)\s/giu, STOP = /(?<=[.!?።])\s+|\n+/u;
// Cuts a text into its prices. Each has `sure`, the words that belong to it, and `maybe`, those that could.
function prices(text0, kinds) {
  const text = even(text0), list = [];
  let last = -1, group = null;
  for (const x of amounts(text)) {
    if (!kinds.includes(x.kind)) continue;
    if (group && x.lo !== undefined && group.hi === x.v) { group.v.push(x.v); group.end = x.end; group.hi = x.hi; last = x.end; continue; }
    group = { at: x.at, end: x.end, v: [x.v], hi: x.hi, x, kind: x.kind }; list.push(group); last = x.end;
  }
  if (last < 0) return [];
  // The sentences, each with the prices in it.
  const ends = [...text.matchAll(new RegExp(STOP.source, 'gu'))].map((m) => m.index), from = (p) => Math.max(0, ...ends.filter((e) => e < p)), to = (p) => Math.min(text.length, ...ends.filter((e) => e >= p));
  list.forEach((g, i) => {
    const a = from(g.at), b = to(g.end), p = list[i - 1], n = list[i + 1], left = p && p.end > a ? p.end : a, right = n && n.at < b ? n.at : b;
    g.first = left === a; g.lastOne = right === b;
    g.before = text.slice(left, g.at); g.after = text.slice(g.end, right); g.sentence = a; g.text = text;
    // The sentence in front, when it holds no price itself.
    const c = from(Math.max(0, a - 1)); g.context = a > 0 && !list.some((o) => o !== g && o.at >= c && o.at < a) ? text.slice(c, a) : '';
  });
  return list;
}
const parts = (s) => s.split(BREAK).map((x) => x || '');
function owned(list, known) {
  list.forEach((g, i) => {
    const b = parts(g.before), a = parts(g.after);
    g.b = { own: words(g.first ? b.filter((p) => !(b.length > 1 && givesFree(p))).join(' ') : b.at(-1)), rest: g.first ? [] : words(b.slice(1, -1).join(' ')), lone: !g.first && b.length === 1 };
    g.a = { own: words(a[0]), rest: words(a.slice(1, g.lastOne ? undefined : -1).join(' ')), lone: !g.lastOne && a.length === 1 };
  });
  const hit = (l) => l.some((w) => !known || known(w));
  list.forEach((g, i) => {
    const p = list[i - 1], n = list[i + 1];
    // Does the name stand in front of the price or behind it? The first price of the sentence tells.
    g.way = g.first ? (hit(g.b.own) ? 'b' : hit(g.a.own) ? 'a' : '') : p.way;
    if (!g.first && g.way === 'a' && !hit(g.a.own) && hit(g.b.own) && !g.b.lone) g.way = 'b';
    if (!g.first && g.way === 'b' && !hit(g.b.own) && hit(g.a.own) && !(n && !g.lastOne && g.a.lone)) g.way = 'a';
  });
  list.forEach((g) => {
    const front = g.way !== 'a'; g.sure = front ? g.b.own : g.a.own;
    g.maybe = [...(front ? g.a.own : g.b.own), ...g.b.rest, ...g.a.rest];
    if (!hit(g.sure)) { const c = words(g.context); if (!g.sure.length && g.first && hit(c)) g.sure = c; else g.maybe.push(...c); }
  });
  return list;
}
export const plain = (w) => w.k[0] !== '=' && w.k[0] !== '#', group = (w) => (w.k[0] === '=' ? Number(w.k.slice(1)) : -1);
// "Per hour" and "a night" tell the unit of a price, and seldom which thing it is for.
const WEAK = new Set([...KIN[1], at('night'), at('person')]), weak = (w) => WEAK.has(group(w));
const OUT = new Set(['other cities', 'outside', 'elsewhere', 'around'].map(at)), away = (l) => l.some((w) => OUT.has(group(w)));
const SIZE = (w) => w.k[0] === '#' || KIN[0].some((x) => w.k === `=${x}`) || w.k === `=${HALF}`;
// "The gold one": a word that tells which of the same things is meant.
const SERVED = /^(?:plates?|portions?|dish|dishes|servings?|saahinii|saanii|ሳህን|ሰሃን)$/iu, QUALITY = new Set(['white', 'black', 'red', 'blue', 'green', 'gold', 'silver', 'used', 'new', 'leather', 'cotton', 'wood', 'metal', 'roasted', 'raw', 'double', 'single'].map(at));
// Afaan Oromo is told by its long vowels, also in a list with few words.
const langOf = (s) => guessLang(s) || (/qarshi|(?:aa|ii|uu)\p{L}*[^\p{L}].*(?:aa|ii|uu|oo|ee)/iu.test(s) ? 'om' : 'en');
const FREELY = new RegExp(FREE, 'iu'), IF = /(?<!\p{L})(?:if|when|with|for|over|above|yoo|si|wenn|quand)(?!\p{L})|(?<!\p{L})(?:ከ|ሲ|ካ)\p{L}+/iu;
// "Free in Adama" names a place or a thing that costs nothing. "Free when you buy glasses" does not.
const givesFree = (p) => FREELY.test(p) && !/\d/.test(p) && !IF.test(p);
const seen = new Map();
function factPrices(src) {
  const old = seen.get(src); if (old) return old;
  const cut = src.indexOf('\n'), topic = cut < 0 ? '' : src.slice(0, cut), body = cut < 0 ? src : src.slice(cut + 1), out = [];
  const list = owned(prices(body, ['m', 'p'])), top = words(topic).filter((w) => w.k[0] !== '#' || /[a-z]/.test(w.k));
  // "Spices and honey: ... 480 birr for honey": here "honey" names one of the prices, not all of them.
  const head = list.length < 2 ? top : top.filter((w) => { const n = list.filter((g) => g.sure.some((x) => same(w, x))).length; return !n || n === list.length; });
  let noun = [];
  list.forEach((g, n) => { const next = [list[n - 1], list[n + 1]].flatMap((x) => (x ? x.sure : [])); g.maybe = g.maybe.filter((w) => !next.some((x) => x.k === w.k)); });
  for (const g of list) {
    const own = list.length === 1 ? [...g.b.own, ...g.a.own, ...words(g.context)] : g.sure, prev = out.at(-1);
    // "Now 1,900 birr, before 2,400 birr": one thing with two prices.
    if (prev && prev.kind === g.kind && (!own.length || (prev.x.old !== g.x.old && prev.sentence === g.sentence))) { prev.v.push(...g.v); prev.also.push(...own, ...g.maybe); continue; }
    // "Shirts: small 500 birr, large 700 birr": the second one is a shirt too.
    const inherit = own.length && own.every((w) => SIZE(w) || QUALITY.has(group(w))) ? noun : []; if (!inherit.length) noun = own.filter((w) => !SIZE(w) && !WEAK.has(group(w)) && !QUALITY.has(group(w)));
    out.push({ v: [...g.v], kind: g.kind, x: g.x, words: [...own, ...inherit, ...head], name: list.length < 2 ? [...own, ...head] : own, also: [...g.maybe], inherit, sentence: g.sentence, src, lang: langOf(src), over: g.x.over });
  }
  // "Free in Adama, other towns 500 birr": for Adama the price is nothing, so 500 birr is not the price for Adama.
  if (out.length) for (const p of body.split(STOP).flatMap(parts)) if (givesFree(p)) { const own = words(p.replace(FREELY, ' ')); if (own.length) out.push({ v: [0], kind: 'm', x: {}, words: [...own, ...head], name: own, also: [], src, lang: langOf(src) }); }
  if (seen.size > 20000) seen.clear();
  seen.set(src, out);
  return out;
}
const measureOnly = (v, all) => { let n = 0; for (const s of all) for (const m of s.matchAll(MEASURE)) if (Number(m[1].replace(',', '.')) === v) { if (!m[2] && !/(?:kiiloo|liitira|giraama|meetira)\s*$/iu.test(s.slice(0, m.index))) return false; n++; } return n > 0; };
// Groups that are no product: sizes, times, places, ways to get or to pay.
const NO_THING = new Set([...KIN.flat(), ...OUT, ...WEAK, ...['delivery', 'return', 'inside city', 'town', 'rural', 'addis ababa', 'open', 'close', 'checkin', 'checkout', 'pickup', 'upfront', 'ondelivery', 'both', 'white', 'black', 'red', 'blue', 'green', 'gold', 'silver', 'used', 'new', 'hot', 'cold', 'raw', 'install', 'repair', 'men', 'women', 'child', 'baby', 'adult', 'student', 'person', 'family'].map(at)]);
export const thing = (w) => group(w) >= 0 && !NO_THING.has(group(w));
// Models: "A15", "Galaxy S24", "iPhone 11", "Spark 20". The name in front of the number has to be a name, so months, sizes and rooms are left out.
const NO_MODEL = /^(?:sizes?|rooms?|ages?|numbers?|nr|no|shop|from|for|over|under|than|about|until|till|and|with|only|costs?|spf|day|days|table|floor|orders?|birr|etb|usd|eur|kiiloo|liitira|guyyaa|torban|umrii|hanga|qarshii|sa'aatii|jan\p{L}*|feb\p{L}*|mar\p{L}*|apr\p{L}*|may|june?|july?|aug\p{L}*|sep\p{L}*|oct\p{L}*|nov\p{L}*|dec\p{L}*|\p{L}+day)$/iu;
const models = (s) => [...[...s.matchAll(/(?<![\p{L}\d])([a-z]{1,4})-?(\d{1,4})([a-z]{0,2})(?![\p{L}\d])/giu)].map((m) => ({ base: '', code: `${m[1]}${m[2]}${m[3]}`.toLowerCase() })), ...[...s.matchAll(/(?<![\p{L}\d])([a-z]{3,}) (\d{1,4})(?![\d,.:]*\d|\p{L})/giu)].filter((m) => !NO_MODEL.test(m[1])).map((m) => ({ base: m[1].toLowerCase(), code: `${m[1]}${m[2]}`.toLowerCase() }))];
function otherModel(question, answer, all) {
  const want = models(question); if (!want.length) return false;
  const said = models(answer), facts = new Set(all.flatMap(models).map((m) => m.code));
  if (!said.length || said.some((m) => want.some((w) => w.code === m.code)) || want.some((w) => w.base && words(answer).some((x) => x.k === w.base) && facts.has(w.code) && !said.some((m) => m.base === w.base))) return false;
  return said.some((m) => facts.has(m.code) && want.some((w) => w.base === m.base));
}
// "The big bottle", where the product list has 1 litre and 5 litres, each as a fact of its own. "Big" is the 5 litres then. The answer has to give
// its price. It may give the other one too, when each price stands with its own size: "5 litres 1,350 birr, 1 litre 290 birr".
const BIG = { l: ['ml', 1000], kg: ['g', 1000] }, measure = (w) => { const m = /^#([\d.]+)([a-z]+)$/.exec(w.k); if (!m) return null; const [u, k] = BIG[m[2]] || [m[2], 1]; return { u, n: Number(m[1]) * k }; };
const LARGE = at('large'), SMALL = at('small'), SEVERAL = /(?<!\p{L})(?:sizes|both|all|each|every|difference|compare|or|which|cheaper|hundaa?|lamaan\p{L}*|yookiin|yookaan|kamtu)(?!\p{L})|ወይስ|ወይም|ሁለቱ|ሁሉ|የትኛው/iu;
function otherSize(question, asked, given, items) {
  if (SEVERAL.test(question)) return '';
  const way = [LARGE, SMALL].filter((s) => asked.some((w) => group(w) === s)), exact = asked.map(measure).filter(Boolean);
  if (way.length + exact.length !== 1) return '';
  const sized = items.filter((i) => i.kind === 'm' && i.src.includes('\n')).map((i) => { const top = words(i.src.slice(0, i.src.indexOf('\n'))), m = top.map(measure).filter(Boolean); return { i, size: m.length === 1 ? m[0] : null, name: top.filter((w) => w.k[0] !== '#') }; }).filter((x) => x.size && x.name.length);
  for (const x of sized) {
    const line = sized.filter((y) => y.size.u === x.size.u && y.name.length === x.name.length && y.name.every((w) => x.name.some((z) => same(w, z)))).sort((a, b) => a.size.n - b.size.n);
    if (line[0] !== x || line.length < 2 || !x.name.some((w) => asked.some((q) => same(q, w)))) continue;
    // With three sizes or more, only the ends are "the big one" and "the small one", so the one in the middle is left to the second check.
    const want = exact.length ? line.find((y) => y.size.u === exact[0].u && y.size.n === exact[0].n) : way[0] === LARGE ? line.at(-1) : line[0]; if (!want) continue;
    const priceOf = (y) => given.filter((g) => g.v.some((v) => y.i.v.includes(v) && !want.i.v.includes(v))), rest = line.filter((y) => y !== want && (exact.length || y === line[0] || y === line.at(-1)));
    const sizeOf = (y) => (w) => { const m = measure(w); return m ? m.u === y.size.u && m.n === y.size.n : group(w) === (y === line.at(-1) ? LARGE : y === line[0] ? SMALL : -2); };
    const mine = given.filter((g) => g.v.some((v) => want.i.v.includes(v))), clear = mine.length > 0 && line.every((y) => y === want || priceOf(y).every((g) => g.sure.some(sizeOf(y)))) && mine.every((g) => !line.some((y) => y !== want && g.sure.some(sizeOf(y))) || g.sure.some(sizeOf(want)));
    if (rest.some((y) => priceOf(y).length) && !clear) return `it gives the price of another size than the one asked about, which is ${want.i.src.slice(0, want.i.src.indexOf('\n'))}`;
  }
  return '';
}
// "It is 290 or 1,350 birr": two prices of the facts, and nobody can tell which is for what.
const EITHER = new RegExp(`(?<![\\d.,])(\\d[\\d,.]*\\d|\\d)\\s*(?:${CURRENCY})?\\s*(?:or|ወይም|ወይስ|yookiin|yookaan|ykn|o|ou|oder|أو)\\s*(?:${CURRENCY})?\\s*(\\d[\\d,.]*\\d|\\d)(?!\\d)`, 'giu'), num = (x) => Number(x.replace(/,/g, ''));
export function noOwner(answer, all) {
  const items = all.flatMap(factPrices).filter((i) => i.kind === 'm');
  for (const m of answer.matchAll(EITHER)) {
    const [a, b] = [num(m[1]), num(m[2])], A = items.filter((i) => i.v.includes(a)), B = items.filter((i) => i.v.includes(b));
    if (a === b || !A.length || !B.length || A.some((i) => i.v.includes(b))) continue;
    const near = words(answer.slice(Math.max(0, m.index - 80), m.index + m[0].length + 60).replace(m[0], ' ')), only = (X, Y) => near.some((w) => X.some((i) => i.name.some((x) => same(x, w))) && !Y.some((i) => i.name.some((x) => same(x, w))));
    if (!only(A, B) || !only(B, A)) return 'it gives two prices, and does not say what each of them is for';
  }
  return '';
}
// Words that only ask.
const ASKS = /^(?:how|much|many|what|which|when|where|who|does|have|there|tell|know|show|give|cheap\p{L}*|expensive|price\p{L}*|please|meeqa\p{L}*|maal\p{L}*|eessa\p{L}*|yoom|akkam\p{L}*|kam\p{L}*|natti|naaf|himaa\p{L}*|ስንት\p{L}*|ምን\p{L}*|የት\p{L}*|መቼ|እንዴት|የቱ|ንገሩኝ|አላችሁ\p{L}*|ይሸጣል|ይሸጣሉ|ሽያጭ|ዋጋ\p{L}*)$/iu;
// Asked for the price of teff, and given the price of coffee. Or asked for one phone of a fact, and given the price of the other one. It only
// speaks up when the facts have a price for what was asked, the answer never names it, and the price in the answer stands with something else.
export function otherThing(question, answer, all) {
  const given = prices(answer, ['m']); if (!given.length || !question) return '';
  const OTHER = 'it gives the price of another product than the one asked about';
  if (otherModel(question, answer, all)) return OTHER;
  // The dictionary knows English, Amharic and Afaan Oromo.
  const items = all.flatMap(factPrices), asked = words(question);
  if (!items.length || !['', 'en', 'am', 'om'].includes(guessLang(question)) || asked.some((w) => group(w) === at('delivery'))) return '';
  const said = words(answer), names = (i, w) => i.name.some((x) => same(w, x)), about = (i, w) => i.words.some((x) => same(w, x)), mineOf = (g) => items.filter((i) => i.kind === 'm' && g.v.some((v) => i.v.includes(v)));
  // "The large pot" and "5 litres": the price of the small one, or of 1 litre, is no answer when the answer never says the asked size.
  const sized = asked.filter((w) => ((RIVAL.has(group(w)) && !weak(w)) || /^#[\d.]+[a-z]+$/.test(w.k)) && !said.some((x) => x.k === w.k));
  if (sized.some((w) => given.every((g) => { const mine = mineOf(g); return mine.length && mine.every((i) => !names(i, w) && !i.inherit?.some((x) => same(w, x)) && items.some((o) => o !== i && names(o, w) && (o.src === i.src || o.name.some((x) => (thing(x) || plain(x)) && names(i, x))))); }))) return 'it gives the price of another size or kind than the one asked about';
  const size = otherSize(question, asked, owned(prices(answer, ['m']), (w) => !!measure(w) || [LARGE, SMALL].includes(group(w))), items); if (size) return size;
  const want = asked.filter((w) => (thing(w) || (plain(w) && w.k.length > 3)) && items.some((i) => about(i, w)));
  if (!want.length || said.some((w) => want.some((x) => same(x, w)))) return '';
  const told = said.filter((w) => w.k[0] !== '#' && !weak(w)), top = (src) => words(src.includes('\n') ? src.slice(0, src.indexOf('\n')) : '');
  // A fact that speaks of the right product somewhere may be the right one: "Coffee: ... roasted beans 900 birr per kilo." But when another price of
  // the same fact stands with the asked name, and the subject doesn't hold it, this price belongs to something else: "Tecno 14,500, Samsung 21,900".
  const fits = (i) => want.some((w) => about(i, w) || (words(i.src).some((x) => same(w, x)) && (top(i.src).some((x) => same(w, x)) || !items.some((o) => o !== i && o.src === i.src && names(o, w)))));
  // "What does it cost to have a dress sewn?" asks for something that stands in no price here under that name. The second check looks at it.
  const open = asked.some((w) => plain(w) && w.k.length > 3 && !ASKS.test(w.k) && !items.some((i) => about(i, w)));
  // "A car is 3,500 birr per day. Per week 21,000 birr.": the second price names no thing of its own, so it belongs to the car.
  const bare = (i) => !i.name.some((w) => (thing(w) || plain(w)) && !said.some((x) => same(x, w))) && items.some((o) => o !== i && o.src === i.src && names(o, want[0])) && asked.some((w) => w.k[0] === '=' && names(i, w) && said.some((x) => same(x, w)));
  return given.some((g) => {
    const mine = mineOf(g);
    if (!mine.length || mine.some(fits) || mine.some(bare)) return false;
    return !told.length || told.some((w) => (thing(w) || (plain(w) && !open)) && mine.some((i) => about(i, w)));
  }) ? OTHER : '';
}
// Returns '' or whose price it is. `all` are the facts it is held against, also those that the AI did not name.
export function whose(text, all, lang = guessLang(text) || 'en', asked = '') {
  const said = prices(text, ['m', 'p']); if (!said.length) return '';
  const items = all.flatMap(factPrices); if (!items.length) return '';
  const question = words(asked), inside = (w, list) => list.some((x) => same(w, x)), known = (w) => items.some((i) => inside(w, i.words));
  for (const g of owned(said, known)) {
    if (g.x.over || g.x.old || g.x.upto) continue;
    const mine = items.filter((i) => i.kind === g.kind && g.v.some((v) => i.v.includes(v)));
    // "20 litres of water, 120 birr": 20 is a measure, and no price.
    if (!mine.length && g.kind === 'm' && measureOnly(g.x.v, all)) return `${g.x.v} is no price in the facts`;
    if (!mine.length || mine.some((i) => i.over)) continue;
    const others = items.filter((i) => i.kind === g.kind && !i.over && !g.v.some((v) => i.v.includes(v))); if (!others.length) continue;
    const strong = g.sure.filter((w) => !weak(w)), sets = strong.length < g.sure.length && strong.some(known) ? [strong, g.sure] : [g.sure], far = away([...g.sure, ...g.maybe]);
    const wrong = mine.every((i) => {
      // Another size or another time than the one this price is for.
      if (g.sure.some((w) => { const l = RIVAL.get(group(w)); return l && !i.words.some((x) => x.k === w.k) && i.words.some((x) => l.includes(group(x)) || (l === KIN[1] && /^#(?!1mo)\d+mo$/.test(x.k))); })) return true;
      // "The gold scarf" is not the plain one, and "half a kitfo" is not the whole one, when the same fact has a price for the gold one and for the half.
      if (g.sure.some((w) => (SIZE(w) && w.k[0] === '=' || QUALITY.has(group(w))) && !inside(w, [...i.words, ...i.also]) && others.some((o) => o.src === i.src && inside(w, o.name) && o.name.every((x) => x === w || same(x, w) || SERVED.test(x.k) || inside(x, [...i.words, ...g.sure]))))) return true;
      // "A visit for a dog is 400 birr, for a cat 300 birr": the cat is named beside the other price, and the dog beside this one.
      if (g.sure.some((w) => group(w) >= 0 && !weak(w) && !inside(w, [...i.words, ...i.also]) && others.some((o) => o.src === i.src && o.sentence === i.sentence && o.sentence !== undefined && inside(w, o.name) && o.name.every((x) => inside(x, [...i.words, ...g.sure])))) && !i.name.some((x) => group(x) === at('both')) && i.name.some((x) => group(x) >= 0 && !weak(x) && !inside(x, g.sure) && !inside(x, g.maybe) && !inside(x, question))) return true;
      // "Shiro 120 birr, special shiro with meat 190 birr": 190 birr is no price for shiro alone. Every word of the answer has to be known, or it may be the word for "special".
      if (g.sure.length && [...g.sure, ...g.maybe].every((w) => !weak(w)) && others.some((o) => o.src === i.src && o.name.length > 0 && !o.x.from && !i.x.unit && o.name.every((x) => inside(x, i.name)) && [...g.sure, ...g.maybe].every((w) => inside(w, o.name)) && i.name.some((x) => !inside(x, o.name) && !inside(x, question)) && question.every((w) => !plain(w) || ASKS.test(w.k) || inside(w, o.name)))) return true;
      // "Outside Jimma 600 birr" is no price for Jimma.
      const own0 = !far && away(i.words) ? (w) => !plain(w) : () => true, more = [...i.words, ...i.also], maybe = g.maybe.filter((w) => own0(w) && inside(w, more));
      return sets.some((sure) => others.some((o) => {
        // "A full plate" is not the half plate.
        if (sure.some((w) => { const l = RIVAL.get(group(w)); return l && !o.words.some((x) => x.k === w.k) && o.words.some((x) => l.includes(group(x))); })) return false;
        // "Coffee 35 birr a cup, roasted beans 900 birr per kilo": the kilo tells which one is meant.
        if (i.x.unit && i.x.unit !== o.x.unit && (i.x.unit === g.x.unit || (o.x.unit && g.sure.some((w) => weak(w) && inside(w, i.words) && !inside(w, o.words))))) return false;
        const own = sure.filter((w) => own0(w) && inside(w, more)), theirs = sure.filter((w) => inside(w, o.words));
        // The subject of a whole list, such as "Flowers", does not tell which of its prices is meant.
        if (!theirs.some((w) => inside(w, o.name)) || theirs.every((w) => own.includes(w)) || own.some((w) => !theirs.includes(w) && !inside(w, o.also)) || maybe.some((w) => !inside(w, [...o.words, ...o.also]))) return false;
        // "One hour 80 birr": in another fact, the hour tells enough.
        if (sure !== g.sure && o.src !== i.src && g.sure.some((w) => weak(w) && inside(w, i.words) && !inside(w, o.words))) return false;
        // "Hair and beard together": the words point to more than one of the prices.
        if (sure.some((w) => !theirs.includes(w) && others.some((p) => p.src === o.src && inside(w, p.name)))) return false;
        // A word that this code does not know may be the name of the right thing in the other language.
        return !(sure.some((w) => plain(w) && !known(w)) && i.lang !== lang && i.name.some((x) => plain(x) && !inside(x, sure) && !inside(x, o.words)) && !o.name.every((x) => inside(x, sure)));
      }));
    });
    if (wrong) return `${g.x.v} is the price of something else`;
  }
  return '';
}
