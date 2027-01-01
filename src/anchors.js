// What a rule of a shop is about, in the eight languages: insurance, paying in parts, what is part of the price. Facts often stand in another language than
// the answer, and then the same word is not there to compare. These words are, so a "yes" can be held against a "no" and a condition can be missed.
// "~" stands before a thing. It counts only where the answer also says that it is there, part of it or allowed.
// This is a dictionary for every shop. Nothing in it is about one question or one shop.
import { once } from './once.js';

const A = '(?<![\\p{L}\\p{M}])', Z = '(?![\\p{L}\\p{M}])';
export const LIST = `insurance|insurances?|inshuraans\\p{L}*|seguros?|assurances?|mutuelle|versicherung\\p{L}*|krankenversicherung\\p{L}*|ኢንሹራንስ|መድን|تأمين|التأمين
being part of it|includ\\p{L}*|part of the (?:price|fee)|dabalat\\p{L}*|dabalam\\p{L}*|inclu\\p{L}*|compris\\p{L}*|enthalten|inbegriffen|inklusive|ተካት|ካተት|مشمول|يشمل|متضمن
giving back|(?:be )?return(?:ed|s)?|give back|deebi\\p{L}*|devol\\p{L}*|devuel\\p{L}*|retourn\\p{L}*|rendre|repris\\p{L}*|zurückgeb\\p{L}*|zurückgegeben|መመለስ|ይመለስ|አይመለስ|ይመለሳ|أرجع|إرجاع
paying in parts|in (?:[\\p{L}\\d]+ )?parts|instal?lments?|monthly payments?|kutaa kutaa\\p{L}*|kaffaltii kutaa|plazos|cuotas|plusieurs fois|parcelas|prestações|raten|ratenzahlung|በክፍል|በክፍያ በክፍያ|በየወሩ መክፈል|بالتقسيط|تقسيط|أقساط
an appointment|appointments?|bookings?|beellam\\p{L}*|citas?|rendez-vous|marcaç\\p{L}*|hora marcada|termin|termine|terminen|ቀጠሮ|موعد
a prescription|prescriptions?|ajaja (?:hakiim|doktar)\\p{L}*|waraqaa (?:hakiim|ajaj)\\p{L}*|recetas?|ordonnances?|receita médica|rezepte?|ማዘዣ|وصفة
smoking|smok\\p{L}*|tamboo\\p{L}*|xuux\\p{L}*|fum\\p{L}*|rauch\\p{L}*|ማጨስ|ማጤስ|ሲጋራ|تدخين
installing|install\\p{L}*|instal\\p{L}*|installier\\p{L}*|መጫን|እንጭና|አንጭን|fe'\\p{L}*|تثبيت
a cheque|che(?:ques?|cks? payment)|cheekii\\p{L}*|chèques?|schecks?|ቼክ|شيك
~a driver|drivers?|konkolaachisaa\\p{L}*|chauffeurs?|conductor\\p{L}*|motorista|fahrer|ሹፌር|سائق
~bleach|bleach|barakiinaa|lejía|javel|bleichmittel|በረኪና|مبيض
~women|women's|women|ladies|dubart\\p{L}*|mujeres|femmes?|mulher\\p{L}*|frauen|ሴት|ሴቶች|للنساء|نساء
~towels|towels?|fooxaa\\p{L}*|toallas?|serviettes?|toalhas?|handtuch|handtücher|ፎጣ|منشفة|مناشف
~a receipt|receipts?|nagahee\\p{L}*|recibos?|reçus?|ticket de caisse|quittung\\p{L}*|kassenbon|ደረሰኝ|إيصال
~a mattress|mattress\\p{L}*|firaashii\\p{L}*|colch\\p{L}*|matelas|matratze\\p{L}*|ፍራሽ|مرتبة
~fuel|fuel|petrol|gasoline|gas is|boba'aa\\p{L}*|benziinii\\p{L}*|gasolina|combustible|essence|carburant|combustível|benzin|kraftstoff|ነዳጅ|ቤንዚን|وقود|بنزين
~the book|books?|textbooks?|kitaab\\p{L}*|libros?|livres?|livros?|buch|bücher|መጽሐፍ|መጽሐፉ|كتاب
~coffee|coffee|buna\\p{L}*|café|kaffee|ቡና|قهوة
trying it on|try (?:it |them )?on|fitting|yaal\\p{L}*|probar\\p{L}*|essay\\p{L}*|anprobieren|anprobe|መለካት|መሞከር|تجربة
exchanging|exchang\\p{L}*|swap\\p{L}*|jijjiir\\p{L}*|cambi\\p{L}*|échang\\p{L}*|troc\\p{L}*|umtausch\\p{L}*|መቀየር|መለወጥ|እንቀይራ|استبدال
cash back|(?:in|back in) cash|callaan deebi\\p{L}*|en efectivo|en espèces|em dinheiro|in bar|bar auszahl\\p{L}*|በጥሬ|نقدا
~alcohol|alcohol|wine|beer|dhugaatii alkoolii|biiraa|wayinii|vino|cerveza|vin|bière|vinho|cerveja|wein|bier|አልኮል|ወይን ጠጅ|ቢራ|كحول|نبيذ
~pictures|photos?|pictures?|suura\\p{L}*|fotos?|bilder|ፎቶ|صور
~homes|(?:your|at) home|home service|mana keessan\\p{L}*|a domicilio|à domicile|ao domicílio|hausbesuch\\p{L}*|ቤትዎ|ቤታችሁ|ቤት ድረስ|المنزل|منزلك`.split('\n');
// A text in Latin letters alone is held against those words only, and one in Amharic with no word in Latin letters but "birr" and "AM" against the others.
// That takes half the time.
const LOCAL = /[\u0600-\u06ff\u1200-\u137f]/, NO_WORD = /(?<!\p{L})(?:birr|[ap]m)(?!\p{L})/giu, LATIN = /\p{Script=Latin}/u;
export const inText = (text) => (!LOCAL.test(text) ? (a) => a.plain : LATIN.test(text.replace(NO_WORD, '')) ? (a) => a.re : (a) => a.local);
export const ANCHORS = LIST.map((l) => {
  const [name0, ...w] = l.split('|'), name = name0.replace('~', ''), local = w.filter((x) => /^[\u0600-\u06ff\u1200-\u137f]/.test(x)), latin = w.filter((x) => !local.includes(x));
  return { name, thing: name0[0] === '~', re: new RegExp(`${A}(?:${latin.join('|')})${Z}|(?:${local.join('|')})`, 'iu'), local: new RegExp(`(?:${local.join('|')})`, 'iu'), plain: new RegExp(`${A}(?:${latin.join('|')})${Z}`, 'iu') };
});

// Everyday things and services that have a price, an hour or a rule of their own.
export const GOODS = `breakfast|breakfasts?|ciree\\p{L}*|desayunos?|petit[- ]déjeuner|café da manhã|pequeno-almoço|frühstück|ቁርስ\\p{L}*|فطور|إفطار
lunch|lunch\\p{L}*|laaqan\\p{L}*|almuerzos?|déjeuner|almoços?|mittagessen|ምሳ|غداء
dinner|dinners?|irbaat\\p{L}*|cenas?|dîner|jantar\\p{L}*|abendessen|እራት|ራት|عشاء
coffee|coffee|buna\\p{L}*|café|kaffee|ቡና\\p{L}*|قهوة
macchiato|mac?chiato|maakiyaatoo\\p{L}*|ማኪያቶ\\p{L}*|ماكياتو
tea|tea|shaayii\\p{L}*|té|thé|chá|tee|ሻይ\\p{L}*|شاي
juice|juices?|cuunfaa\\p{L}*|zumos?|jugos?|jus|sucos?|sumos?|\\p{L}*saft|ጭማቂ\\p{L}*|ጁስ\\p{L}*|عصير
soft drinks|soft drinks?|sodas?|lallaafaa\\p{L}*|refrescos?|boissons? gazeuses?|refrigerantes?|limonade|ለስላሳ\\p{L}*|مشروبات غازية
water|water|bishaan\\p{L}*|agua|eau|água|wasser|ውሃ|ውኃ|ماء
cake|cakes?|keekii\\p{L}*|pasteles|pastel|tartas?|gâteaux?|bolos?|kuchen|torten?|ኬክ\\p{L}*|كعكة|كيك
bread|breads?|loa(?:f|ves)|daabboo\\p{L}*|pan|panes|pains?|pão|pães|brote?s?|ዳቦ\\p{L}*|خبز|رغيف|الرغيف
fasting food|fasting\\p{L}*(?: food| dish)?|soom\\p{L}*|ayuno|jeûne|jejum|fasten\\p{L}*|የጾም|የፆም|صيام|صيامي
burger|burgers?|hamburgers?|baargarii\\p{L}*|በርገር\\p{L}*|برغر
pizza|pizzas?|piizaa\\p{L}*|ፒዛ\\p{L}*|بيتزا
chicken|chicken|lukkuu\\p{L}*|pollo|poulet|frango|hähnchen|huhn|ዶሮ|دجاج
fish|fish|qurxummii\\p{L}*|pescado|poisson|peixe|fisch|ዓሣ|ዓሳ|አሳ|سمك
ink|inks?|toners?|cartridges?|qalama \\p{L}+|tintas?|encres?|tinte|patrone\\p{L}*|ቀለሙ|የፕሪንተር ቀለም|حبر
printer|printers?|piriint\\p{L}*|impresoras?|imprimantes?|impressoras?|drucker|ፕሪንተር\\p{L}*|طابعة
screen|screens?|iskiriin\\p{L}*|shaashaa\\p{L}*|pantallas?|écrans?|te(?:la|las)|ecrã|bildschirm\\p{L}*|display|ስክሪን\\p{L}*|شاشة
battery|batter(?:y|ies)|baatirii\\p{L}*|baterías?|batteries?|baterias?|akkus?|ባትሪ\\p{L}*|بطارية
charger|chargers?|chaarjarii\\p{L}*|cargador\\p{L}*|chargeurs?|carregador\\p{L}*|ladegerät\\p{L}*|ቻርጀር\\p{L}*|شاحن
laptop|laptops?|laaptoop\\p{L}*|portátil\\p{L}*|ordinateurs? portables?|ላፕቶፕ\\p{L}*|لابتوب
copy|(?:photo)?cop(?:y|ies)|(?:footoo)?kooppii\\p{L}*|(?:foto)?copias?|(?:photo)?copies?|cópias?|\\p{L}*kopien?|ኮፒ\\p{L}*|نسخة|نسخ
shirt|shirts?|shamiz\\p{L}*|shamiza\\p{L}*|camisas?|chemises?|hemd\\p{L}*|ሸሚዝ\\p{L}*|قميص
trousers|trousers|pants|surree\\p{L}*|kofoo\\p{L}*|pantalon\\p{L}*|pantalón|calças?|hosen?|ሱሪ\\p{L}*|بنطلون
dress|dress|dresses|wandaboo\\p{L}*|vestidos?|robes?|kleid|kleider|ቀሚስ\\p{L}*|فستان
shoes|shoes?|kophee\\p{L}*|zapatos?|chaussures?|sapatos?|schuhe?n?|ጫማ\\p{L}*|حذاء|أحذية
suit|suits?|suufii\\p{L}*|trajes?|costumes?|ternos?|anz[uü]ge?|ሱፍ|ሙሉ ልብስ|بدلة
jacket|jackets?|jaakkeet\\p{L}*|chaquetas?|vestes?|jaquetas?|casacos?|jacken?|ጃኬት\\p{L}*|سترة
netela|netelas?|naxalaa\\p{L}*|ነጠላ\\p{L}*
haircut|hair ?cuts?|rifeensa mur\\p{L}*|cortes? de (?:pelo|cabello)|coupes?(?: de cheveux)?|cortes? de cabelo|haarschnitt\\p{L}*|ፀጉር (?:መቁረጥ|መቆረጥ|ቆረጣ)|ጸጉር (?:መቁረጥ|መቆረጥ)|قص الشعر
beard|beards?|shav\\p{L}*|areed\\p{L}*|barbas?|barbe|rasur|bart|ጺም\\p{L}*|ፂም\\p{L}*|لحية
braids|braid\\p{L}*|shurrubb\\p{L}*|trenzas?|tresses?|tranças?|zöpfe|ሹሩባ\\p{L}*|ضفائر
manicure|manicures?|maanikii\\p{L}*|manicura|manucure|maniküre|ማኒኪ\\p{L}*|ማኒክ\\p{L}*|مانيكير
pedicure|pedicures?|peedikii\\p{L}*|pedicura|pédicure|pediküre|ፔዲኪ\\p{L}*|ፔዲክ\\p{L}*|باديكير
gel|gel|jeelii\\p{L}*|ጄል|جل
massage|massages?|masaajii\\p{L}*|masajes?|massagen?|massagens?|ማሳጅ\\p{L}*|مساج|تدليك
sauna|saunas?|saawunaa\\p{L}*|ሳውና\\p{L}*|ساونا
gym|gyms?|jiim\\p{L}*|gimnasio|salle de sport|academia|ginásio|fitness\\p{L}*|ጂም\\p{L}*|صالة رياضية|جيم
pool|(?:swimming )?pools?|daakkaa\\p{L}*|piscinas?|piscines?|schwimmb\\p{L}*|pool|መዋኛ\\p{L}*|مسبح
yoga|yoga|yoogaa\\p{L}*|ዮጋ\\p{L}*|يوغا
aerobics|aerobics?|eeroobiksii\\p{L}*|aeróbic\\p{L}*|aérobic|ኤሮቢክስ\\p{L}*|أيروبيك
single room|single(?: rooms?)?|nama tokkoo|individual\\p{L}*|simples?|chambre simple|solteiro|einzelzimmer|ነጠላ ክፍል|ለአንድ ሰው|غرفة مفردة
double room|double(?: rooms?)?|nama lamaa|dobles?|chambre double|casal|doppelzimmer|ድርብ|ለሁለት ሰው|غرفة مزدوجة
extra bed|extra bed|siree dabalataa|cama (?:extra|adicional)|lit supplémentaire|zustellbett|ተጨማሪ አልጋ|سرير إضافي
minibus|minibus\\p{L}*|miniibaasii\\p{L}*|minibús|ሚኒባስ\\p{L}*|حافلة صغيرة
small car|small cars?|konkolaataa xiqqaa|coche pequeño|petite voiture|carro pequeno|kleine[sr]? auto|ትንሹ መኪና|ትንሽ መኪና|سيارة صغيرة
rose|roses?|roozii\\p{L}*|rosas?|rosen?|ጽጌረዳ\\p{L}*|ورد|وردة
card|greeting cards?|kaardii (?:baga|nagaa)\\p{L}*|tarjeta de felicitación|cartes? de vœux|cartão de felicitações|grußkarten?|የመልካም ምኞት ካርድ\\p{L}*|بطاقة تهنئة
chocolate|chocolates?|chokoleetii\\p{L}*|chocolats?|schokolade\\p{L}*|ቸኮሌት\\p{L}*|ቾኮሌት\\p{L}*|شوكولاتة
wine|wines?|wayinii\\p{L}*|vinos?|vins?|vinhos?|weine?|ወይን|نبيذ
sofa|sofas?|soofaa\\p{L}*|sofás?|canapés?|ሶፋ\\p{L}*|أريكة|كنبة
table|tables?|minjaal\\p{L}*|xarapheez\\p{L}*|mesas?|tisch|tische|ጠረጴዛ\\p{L}*|طاولة
chair|chairs?|teessoo\\p{L}*|barcum\\p{L}*|sillas?|chaises?|cadeiras?|stuhl|stühle|ወንበር\\p{L}*|كرسي
bed|beds?|siree\\p{L}*|camas?|lits?|bett|betten|አልጋ\\p{L}*|سرير
mattress|mattress\\p{L}*|firaashii\\p{L}*|colch\\p{L}*|matelas|matratzen?|ፍራሽ\\p{L}*|مرتبة
thermometer|thermometers?|teermoomeetirii\\p{L}*|termómetros?|thermomètres?|termômetros?|ቴርሞሜትር\\p{L}*|የሙቀት መለኪያ|ميزان حرارة
sugar meter|(?:blood )?(?:sugar|glucose) meters?|safartuu sukkaaraa|glucómetros?|glucomètres?|lecteurs? de glycémie|glicosímetros?|medidor de glicose|blutzucker\\p{L}*|የስኳር መለኪያ|جهاز السكر
honey|honey|damm\\p{L}*|miel|mel|honig|ማር|عسل
butter|butter|dhadhaa\\p{L}*|mantequilla|beurre|manteiga|ቅቤ|زبدة
milk|milk|aannan\\p{L}*|leche|lait|leite|milch|ወተት|حليب
egg|eggs?|hanqaaquu\\p{L}*|killee\\p{L}*|huevos?|œufs?|ovos?|eier?|እንቁላል\\p{L}*|بيض
oil|oil|zayita\\p{L}*|aceite|huile|óleo|azeite|öl|ዘይት\\p{L}*|زيت
book|books?|kitaab\\p{L}*|libros?|livres?|livros?|buch|bücher|መጽሐፍ\\p{L}*|كتاب
exam|exams?|(?:level )?tests?|qormaat\\p{L}*|exámen(?:es)?|pruebas?|examens?|provas?|testes?|prüfung\\p{L}*|ፈተና\\p{L}*|امتحان|اختبار
certificate|certificates?|waraqaa ragaa\\p{L}*|certificados?|certificats?|zertifikat\\p{L}*|ሰርተፍኬት\\p{L}*|የምስክር ወረቀት|شهادة
course|courses?|koorsii\\p{L}*|leenjii\\p{L}*|cursos?|cours|kurse?|ኮርስ\\p{L}*|ስልጠና\\p{L}*|دورة
washing|wash\\p{L}*|miicuu\\p{L}*|lavad\\p{L}*|lavage|lavagem|wäsche|waschen|እጥበት|ማጠብ|እናጥባ\\p{L}*|ይታጠባ\\p{L}*|غسيل
ironing|iron\\p{L}*|kaawiyyaa\\p{L}*|planch\\p{L}*|repassage|passar|bügeln|ተኩስ|መተኮስ|كي
sewing|sew\\p{L}*|tailor\\p{L}*|hodh\\p{L}*|hodhaa\\p{L}*|cos(?:er|tura)|coutures?|costura|nähen|ስፌት|መስፋት|خياطة
shortening|short\\p{L}*|gabaabs\\p{L}*|acort\\p{L}*|raccourc\\p{L}*|encurt\\p{L}*|kürz\\p{L}*|ማሳጠር|ማሳጠሪያ|تقصير
looking at it|look\\p{L}* at|check(?:ing|s)?|diagnos\\p{L}*|ilaaluu\\p{L}*|revis\\p{L}*|diagnostic|regarder|avaliaç\\p{L}*|diagnose|ansehen|ማየት|ምርመራ|ማየቱ|فحص
henna|henna|hinnaa\\p{L}*|hené|henné|ሂና|حناء
make-up|make-?up|meekaappii\\p{L}*|maquillaje|maquillage|maquiagem|ሜካፕ\\p{L}*|مكياج
locker|lockers?|lookarii\\p{L}*|taquillas?|casiers?|armários?|schließfach\\p{L}*|ሎከር\\p{L}*|خزانة
towel|towels?|fooxaa\\p{L}*|toallas?|serviettes?|toalhas?|handt[uü]ch\\p{L}*|ፎጣ\\p{L}*|منشفة
meeting room|meeting rooms?|(?:galma|kutaa) walga'ii\\p{L}*|sala de reuni\\p{L}*|salle de réunion|besprechungsraum|የስብሰባ (?:ክፍል|አዳራሽ)\\p{L}*|قاعة اجتماعات
workshop|workshops?|woorkishooppii\\p{L}*|talleres|taller|ateliers?|oficinas?|werkstatt|ወርክሾፕ\\p{L}*|ورشة
showroom|showrooms?|sala de exposici\\p{L}*|salle d'exposition|ausstellungsraum|የማሳያ ክፍል\\p{L}*|ሾውሩም\\p{L}*|معرض
wifi|wi-?fi|waayifaay\\p{L}*|internet|wlan|ዋይፋ[ይዩ]\\p{L}*|واي ?فاي
parking|parking|paarkii\\p{L}*|aparcamiento|estacionamiento|stationnement|estacionamento|parkplatz|parken|ፓርኪንግ\\p{L}*|መኪና ማቆሚያ\\p{L}*|موقف
delivery|deliver\\p{L}*|geess\\p{L}*|geejjib\\p{L}*|entreg\\p{L}*|env[ií]o\\p{L}*|livrais\\p{L}*|livr(?:er|ons|ez|é)|liefer\\p{L}*|ማድረስ\\p{L}*|ማድረሻ\\p{L}*|توصيل
deposit|deposits?|qabdii\\p{L}*|depósitos?|acomptes?|cautions?|sinal|anzahlung|kaution|ቀብድ|ማስያዣ|عربون
adults|adults?|ga'eess\\p{L}*|adultos?|adultes?|erwachsene\\p{L}*|አዋቂ\\p{L}*|للكبار|البالغين
children|child(?:ren)?|kids?|ijooll\\p{L}*|daa'im\\p{L}*|niñ[oa]s?|enfants?|crianças?|kind|kinder|ልጅ|ልጆች|ለልጆች|የልጆች|ሕፃናት|ህፃናት|أطفال|للأطفال
students|students?|barat\\p{L}*|estudiantes?|étudiants?|estudantes?|studenten?|studierende|ተማሪ\\p{L}*|طلاب|طالب
members|members?|miseens\\p{L}*|miembros?|socios?|membres?|membros?|mitglied\\p{L}*|አባል\\p{L}*|አባላት|أعضاء
guests|guests?|keessum\\p{L}*|huéspedes|huésped|clients de l'hôtel|hóspedes?|gäste|እንግዳ\\p{L}*|እንግዶች|نزلاء|ضيوف
used|used|second-?hand|old|moofa\\p{L}*|fayyadam\\p{L}*|usad[oa]s?|segunda mano|occasion|gebrauchte?[nrs]?|አሮጌ|ያረጀ|ያገለገለ\\p{L}*|ያገለገሉ|مستعمل
small|small(?:er)?|little|xiqq\\p{L}*|pequeñ\\p{L}*|petite?s?|pequen\\p{L}*|kleine?[nrs]?|ትንሽ|ትንሹ|ትንሿ|አነስተኛ|صغير|صغيرة
large|large|big|gudd\\p{L}*|grandes?|groß\\p{L}*|ትልቅ|ትልቁ|ትልቋ|كبير|كبيرة
new|new|brand-new|haara\\p{L}*|nuev\\p{L}*|nouve\\p{L}*|nov[oa]s?|neue?[nrs]?|አዲስ|አዲሱ|አዳዲስ|جديد|جديدة
men|men|men's|dhiir\\p{L}*|hombres?|hommes?|homens?|männer|herren|ወንድ|ወንዶች|رجال|للرجال
women|women|women's|ladies|dubart\\p{L}*|mujer\\p{L}*|femmes?|mulher\\p{L}*|frauen|damen|ሴት|ሴቶች|نساء|للنساء
wood|wood\\p{L}*|muk\\p{L}*|madera|bois|madeira|holz|እንጨት|خشب
fabric|fabrics?|cloth|huccuu\\p{L}*|uffata|tela|tissu|tecido|stoff|ጨርቅ|قماش
visa cards|visa|viizaa\\p{L}*|ቪዛ|فيزا
canvas|canvas|lienzo|toile|leinwand|ካንቫስ\\p{L}*|كانفاس
carpets|carpets?|rugs?|afaa\\p{L}*|alfombras?|moquettes?|tapis|tapetes?|teppiche?n?|ምንጣፍ\\p{L}*|ስጋጃ|سجادة|سجاد
blankets|blankets?|uffata halkanii|birdilibsi\\p{L}*|mantas?|cobijas?|couvertures?|cobertor\\p{L}*|decken?|ብርድ ልብስ\\p{L}*|ብርድልብስ|بطانية
curtains|curtains?|golgaa\\p{L}*|cortinas?|rideaux?|vorhänge?|መጋረጃ\\p{L}*|ستارة|ستائر
medicine|medicines?|drugs?|qorich\\p{L}*|medicinas?|medicamentos?|médicaments?|remédios?|medikamente?|ማዳኛ|መድኃኒት\\p{L}*|መድሃኒት\\p{L}*|መድሀኒት|دواء|أدوية
milk powder|(?:baby )?milk powder|formula|aannan daakuu\\p{L}*|leche en polvo|lait en poudre|leite em pó|milchpulver|የዱቄት ወተት|የሕፃን ወተት|حليب بودرة
silver|silver|meetii\\p{L}*|plata|prata|silber\\p{L}*|የብር (?:ጌጥ|አምባር|ቀለበት|መስቀል|ሐብል|ሀብል)\\p{L}*|فضة|الفضة|فضي|فضية
gold|gold|warqee\\p{L}*|oro|ouro|ወርቅ\\p{L}*|ذهب|ذهبي
bicycle|bi(?:cy|)cles?|bikes?|biskileet\\p{L}*|bicicletas?|vélos?|fahrr[aä]d\\p{L}*|ሳይክል\\p{L}*|ብስክሌት\\p{L}*|دراجة|دراجات
motorbike|motor ?(?:bikes?|cycles?)|mootor(?:saayikil|bisikileet)\\p{L}*|doqdoqqee\\p{L}*|motos?|motocicletas?|motorr[aä]d\\p{L}*|ሞተር ?ሳይክል\\p{L}*|ሞተርሳይክል|دراجة نارية
electric things|electric|elektirikii\\p{L}*|eléctric[oa]s?|électriques?|elétric[oa]s?|elektro\\p{L}*|elektrisch\\p{L}*|የኤሌክትሪክ|ኤሌክትሪክ|كهربائية|كهربائي
diesel|diesel|naaftaa\\p{L}*|diésel|gasóleo|ናፍጣ\\p{L}*|ዲዝል|ዲዜል|ديزل
television|televisions?|tvs?|televizhiinii\\p{L}*|televisor\\p{L}*|téléviseurs?|televisões|fernseher\\p{L}*|ቴሌቪዥን\\p{L}*|ቲቪ|تلفزيون
guarantee|guarantees?|warrant\\p{L}*|wabii\\p{L}*|garant[ií]a\\p{L}*|garanties?|garantie\\p{L}*|ዋስትና\\p{L}*|ጋራንቲ|ضمان|كفالة
small lamp|lamps?|ampulii\\p{L}*|lámparas?|lampes?|lâmpadas?|lampen?|መብራት\\p{L}*|مصباح|مصابيح
cats|cats?|kittens?|adurree\\p{L}*|gat[oa]s?|chats?|katzen?|ድመት\\p{L}*|قطة|قطط
dogs|dogs?|pupp(?:y|ies)|saree\\p{L}*|perr[oa]s?|chiens?|cachorr[oa]s?|hunde?n?|ውሻ\\p{L}*|ውሾች|كلب|كلاب
cows|cows?|cattle|farm animals?|loon\\p{L}*|sa'a|beeylad\\p{L}*|vacas?|vaches?|k[uü]he?|ላም\\p{L}*|ከብት\\p{L}*|بقرة|ماشية
male|male|kormaa|macho|mâle|männlich\\p{L}*|kater|ተባዕት|ذكر
female|female|dhalaa|hembra|femelle|fêmea|weiblich\\p{L}*|እንስት|أنثى
ring|rings?|qubeelaa\\p{L}*|anillos?|bagues?|anel|anéis|ringe|ቀለበት\\p{L}*|خاتم
necklace|necklaces?|amartii\\p{L}*|collar(?:es)?|colliers?|colar(?:es)?|halskette\\p{L}*|ሐብል\\p{L}*|ሀብል\\p{L}*|قلادة|عقد
bracelet|bracelets?|bitawoo\\p{L}*|pulseras?|pulseiras?|armb[aä]nd\\p{L}*|አምባር\\p{L}*|سوار
earrings|ear ?rings?|loottii\\p{L}*|pendientes|aretes|boucles d'oreilles?|brincos?|ohrring\\p{L}*|የጆሮ ጌጥ\\p{L}*|أقراط|حلق
cross|cross|crosses|fannoo\\p{L}*|cru(?:z|ces|zes)|croix|kreuz\\p{L}*|መስቀል\\p{L}*|صليب|الصليب
watch|wrist ?watch(?:es)?|relojes|montres?|relógios?|armbanduhr\\p{L}*|የእጅ ሰዓት\\p{L}*|ساعة يد
bag|bags?|boorsaa\\p{L}*|bolsos?|sacs?|bolsas?|taschen?|ቦርሳ\\p{L}*|حقيبة
lenses|(?:contact )?lens(?:es)?|leensii\\p{L}*|lentillas|lentilles?|kontaktlinsen?|ሌንስ\\p{L}*|عدسات
frames|(?:glasses )?frames?|fireemii\\p{L}*|monturas?|montures?|armaç\\p{L}*|gestelle?|ፍሬም\\p{L}*|إطار
tyre|ty?[iy]res?|goommaa\\p{L}*|neumáticos?|pneus?|reifen|ጎማ\\p{L}*|إطارات
diapers|diapers?|napp(?:y|ies)|daayipparii\\p{L}*|pañales|couches|fraldas?|windeln?|ዳይፐር\\p{L}*|حفاضات
stroller|strollers?|prams?|cochecitos?|poussettes?|carrinhos?|kinderwagen|የሕፃን ጋሪ|የልጅ ጋሪ|عربة أطفال
doll|dolls?|boneecas?|boonbee\\p{L}*|muñecas?|poupées?|bonecas?|puppen?|አሻንጉሊት\\p{L}*|دمية
pump|pumps?|paampii\\p{L}*|bombas?|pompes?|pumpen?|ፓምፕ\\p{L}*|مضخة
generator|generators?|jenereetar\\p{L}*|generador\\p{L}*|générateurs?|geradores|gerador|ጀነሬተር\\p{L}*|ጄኔሬተር\\p{L}*|مولد
solar panel|(?:solar )?panels?|paaneel\\p{L}*|paanelii\\p{L}*|paneles|panel solar|panneaux?|painel|painéis|solarmodule?|ፓኔል\\p{L}*|ፓነል\\p{L}*|لوح|ألواح`.split('\n');
// Days, and what is done on them, count only where a fact says no to them: "no home visits on Saturday".
export const ALSO = `sending abroad|abroad|overseas|outside (?:of )?ethiopia|dubai|kenya|nairobi|djibouti|sudan|saudi\\p{L}*|(?:biyya )?alaatti|itoophiyaan ala|al extranjero|à l'étranger|(?:ao|para o) exterior|ins ausland|ውጭ ሀገር|ውጭ አገር|ከኢትዮጵያ ውጪ|ከኢትዮጵያ ውጭ|ዱባይ|ኬንያ|خارج|دبي
picking up|pick(?:ed|ing)?[- ](?:them |it |your \\p{L}+ )?up|collect\\p{L}*|recog\\p{L}*|abhol\\p{L}*|መጥተን|استلام
eye test|eye tests?|sight tests?|qorannoo ijaa|(?:examen|exámenes) de la vista|examen de la vue|exames? de vista|sehtests?|የዓይን ምርመራ|የአይን ምርመራ|فحص النظر
home visit|home visits?|mana keenya|mana keessan(?:itti)?|visitas? a domicilio|visites? à domicile|visitas? ao domicílio|hausbesuch\\p{L}*|ቤትዎ (?:መጥተን|ድረስ)|زيارة منزلية|زيارات منزلية
Sunday|sundays?|sanbata (?:guddaa|dilbataa?)|dilbata|domingos?|dimanches?|sonntag\\p{L}*|እሁድ|እሑድ|الأحد
Saturday|saturdays?|sanbata (?:duraa|xiqqaa)|sábados?|sabados?|samedis?|samstag\\p{L}*|ቅዳሜ|السبت
Friday|fridays?|jimaata|viernes|vendredis?|sextas?|freitag\\p{L}*|ዓርብ|አርብ|الجمعة
Monday|mondays?|wiixata|lunes|lundis?|segundas?|montag\\p{L}*|ሰኞ|الاثنين|الإثنين
afternoon|afternoons?|waaree booda|por la tarde|de la tarde|après-midi|à tarde|da tarde|nachmittag\\p{L}*|ከሰዓት በኋላ|ከሰአት በኋላ|بعد الظهر`.split('\n');
const thing = (l) => {
  const [name, ...w] = l.split('|'), local = w.filter((x) => /^[\u0600-\u06ff\u1200-\u137f]/.test(x)), latin = w.filter((x) => !local.includes(x));
  return { name, re: new RegExp(`${A}(?:${latin.join('|')})${Z}|(?<![\\p{L}\\p{M}])(?:የ|በ|ለ|ከ|ስለ|ال|وال|بال|لل|ل|ب)?(?:${local.join('|') || '@@'})(?:ዎች|ዎቹ|ዎ|ው|ን|ዋ|ና|ም|ስ)?${Z}`, 'iu'), local: new RegExp(`(?<![\\p{L}\\p{M}])(?:የ|በ|ለ|ከ|ስለ|ال|وال|بال|لل|ل|ب)?(?:${local.join('|') || '@@'})(?:ዎች|ዎቹ|ዎ|ው|ን|ዋ|ና|ም|ስ)?${Z}`, 'iu'), plain: new RegExp(`${A}(?:${latin.join('|')})${Z}`, 'iu') };
};
export const THINGS = GOODS.map(thing), REFUSED = ALSO.map(thing);
// Which of them a text names. "Café da manhã" is breakfast and no coffee, so the longer word wins.
// "10x15" and "A4" are things too, in every language.
const CODE = /(?<![\p{L}\d])(?:\d{1,3} ?[x×] ?\d{1,3}|a[0-6])(?![\p{L}\d])/giu;
export const thingsIn = once((text) => {
  const hits = [], re = inText(text); for (const t of THINGS) { const m = re(t).exec(text); if (m) hits.push({ n: t.name, at: m.index, end: m.index + m[0].length }); }
  return new Set(hits.filter((h) => !hits.some((o) => o !== h && o.at <= h.at && o.end >= h.end && o.end - o.at > h.end - h.at)).map((h) => h.n).concat((text.match(CODE) || []).map((c) => `#${c.toLowerCase().replace(/ /g, '').replace('×', 'x')}`)));
});
