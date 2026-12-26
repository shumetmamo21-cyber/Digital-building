// Ready questions for each kind of shop: what customers ask there most. The owner answers the ones that fit, and each answer becomes a fact.
import { T, later } from './i18n.js';
import { oneMark } from './digits.js';
import { amounts } from './meaning.js';

export const TRADES = later({ crafts: 'Handmade things and gifts', clothes: 'Clothes and shoes', food: 'Food and drinks', salon: 'Hair and beauty', guesthouse: 'Guesthouse or hotel', electronics: 'Phones and electronics', pharmacy: 'Pharmacy', other: 'Something else' });
// The subject of the fact, the question, an example of an answer, and words that show that a shop has this already.
// A form names each question by its place in its own list, so new ones go at the end of one, and none is moved.
const EVERY = later([
  ['Opening hours', 'When are you open?', 'Monday to Saturday, 8:30 AM to 7 PM. Closed on Sunday.', /\bopen(?! (?:an?|another|our|the|new|up|your|it)\b)|\bclosed\b|^(?:our |shop |working )?hours\b|(?:opening|business|working) hours|ክፍት|ዝግ (?:ነ|ን)|cufaa|የሥራ ሰዓት|የስራ ሰዓት|banaa|sa'aatii hojii|horario|heures|öffnungs|horário|دوام|مفتوح/iu],
  ['Delivery', 'Do you deliver? Where, how fast, and for how much?', 'In the city in 1 to 2 days for $3. Other cities in 3 to 5 days for $6.', /(?<!cash on |pay on )deliver|shipping|ማድረ|እናደርሳ|መላክ|እንልካ|geess|geejjib|erg(?:na|uu)|env[ií]o|entrega|livraison|liefer|توصيل/iu],
  ['Returns', 'Can people return or swap something?', 'Yes, unused items within 7 days, with the receipt.', /\breturn|refund|(?<!currency |money |foreign )exchange|swap|መመለስ|መልሰው|መቀየር|deebis|jijjiir|devol|cambio|retour|échange|rückgabe|umtausch|troca|إرجاع|استبدال/iu],
  ['Ways to pay', 'How can people pay?', 'Cash, card or bank transfer. Cash on delivery only in the city.', /\bpay|payment|\bcash\b|ክፍያ|መክፈል|kaffal|pag(?:o|ar|amento)|paiement|payer|zahl|دفع/iu],
  ['Where we are', 'Where is your shop?', 'Bole Road, ground floor of the Selam Building, next to the bank.', /address|where we|located|location|\bfloor\b|አድራሻ|የት ነን|የምንገኘው|ፎቅ|teessoo|eessa|direcci[oó]n|adresse|endereço|العنوان|موقع/iu],
  ['How to reach us', 'What is your phone number or email for customers?', '+251 900 000 000, every day until 7 PM.', /^(?:tele)?phone\b|phone number|telephone|\bcall\b|contact|\+?\d[\d\s-]{8,}\d|email|whatsapp|ስልክ|ይደውሉ|bilbil|tel[eé]fono|téléphone|telefon|contato|هاتف|اتصل/iu],
  ['Main products and prices', 'What do you sell most, and what does it cost?', 'A small coffee pot is $8 and a large one is $12.', /price|product|menu|service|ዋጋ|ዕቃ|ምግብ|አገልግሎት|gatii|meeshaa|nyaata|tajaajila|precio|producto|prix|produit|preis|preço|produto|سعر|منتج/iu, 'subject'],
]);
const OWN = later({
  crafts: [
    ['Made to order', 'Do you make things to order? How long does it take?', 'Yes. A basket in your colors takes about 10 days. Half is paid first.', /to order|custom|በትዕዛዝ|ajajaan|a medida|sur mesure|nach maß|sob medida|حسب الطلب/iu],
    ['What it is made of', 'What are your things made of, and how should people look after them?', 'Our pots are clay. Wash them by hand, without soap.', /made of|material|wash|የተሠራ|ይታጠባል|irraa hojjet|miic|material|matière|حجم|مصنوع/iu],
    ['Gifts', 'Do you wrap gifts or add a card?', 'Gift wrap is $1, and a card is free.', /gift|wrap|ስጦታ|መጠቅለ|kennaa|marsaa|regalo|cadeau|geschenk|presente|هدية/iu],
  ],
  clothes: [
    ['Sizes', 'Which sizes do you have, and how do they fit?', 'Dresses from S to XL. They are a little small, so take one size more.', /\bsizes?\b|ልክ|መጠን|hamma|tallas?\b|taille|größe|tamanho|مقاس/iu],
    ['Changes to clothes', 'Can you make something shorter or change it?', 'Yes, trousers for $2, ready the next day.', /shorten|tailor|\balter(?:ations?|ed)?\b|ማሳጠር|ልክ ማስተካከል|gabaabs|arreglo|retouche|änder|ajuste|تعديل/iu],
    ['Fabric and washing', 'What is it made of, and how is it washed?', 'All cotton. Wash at 30 degrees and dry it in the shade.', /cotton|fabric|wash|ጥጥ|ጨርቅ|jirbii|miic|algod|coton|baumwolle|قطن/iu],
  ],
  food: [
    ['Fasting food', 'Do you have fasting food, or food without meat and milk?', 'Yes, every day. Shiro is $2 and a mixed plate is $3.', /fasting|vegan|vegetarian|ጾም|የጾም|soom|vegetarian|végéta|vegetar|نباتي|صيام/iu],
    ['What is in the food', 'What should people with an allergy know?', 'Our sauces hold nuts. Ask us before you order, and we tell you what is in each dish.', /allerg|\bnuts?\b|gluten|አለርጂ|ለውዝ|alarj|alergi|allergie|حساسية/iu],
    ['Tables and groups', 'Can people reserve a table, and how many can come?', 'Yes, for up to 20 people. Please ask one day before.', /\btables?\b|reserv|\bbook(?:ing|ed|s)?\b|ጠረጴዛ|ቦታ ማስያዝ|minjaala|qabach|mesas?\b|réserv|tisch|حجز|طاولة/iu],
    ['Food for events', 'Do you cook for parties and events?', 'Yes, from 20 people on. Please ask a week before.', /cater|event|party|ድግስ|ዝግጅት|ayyaana|cidha|fiesta|fête|feier|festa|حفل/iu],
  ],
  salon: [
    ['Appointments', 'Do people need an appointment, or can they just come?', 'Both. With an appointment you wait less.', /appointment|walk[- ]?in|ቀጠሮ|beellama|citas?\b|rendez|termine?\b|marcação|موعد/iu],
    ['How long it takes', 'How long does each thing take?', 'A cut takes 30 minutes, and braids take 2 to 4 hours.', /minutes|\btakes\b|ደቂቃ|ይወስዳል|daqiiqaa|fudhata|minutos|dure\b|dauert|demora|دقيقة/iu],
    ['Coming late', 'What happens when somebody comes late or can\'t come?', 'Please tell us 3 hours before. We keep your place for 15 minutes.', /\blate\b|cancel|ዘግይ|መሰረዝ|barfat|haq|tarde|cancel|retard|annul|spät|atras|تأخر/iu],
    ['At home', 'Do you come to people\'s homes, such as for a wedding?', 'Yes, in the city, from $40 on.', /at home|wedding|ቤት ድረስ|ሰርግ|mana keessan|cidha|domicilio|domicile|zu hause|casamento|منزل|زفاف/iu],
  ],
  guesthouse: [
    ['Rooms and prices', 'Which rooms do you have, and what does a night cost?', 'A single room is $20 and a double room is $30 a night, with breakfast.', /\brooms?\b|per night|a night|ክፍል|ለአንድ ሌሊት|kutaa|halkan|habitaci|chambre|zimmer|quarto|غرفة/iu],
    ['Arriving and leaving', 'From when can people come, and until when do they stay?', 'You can come from 1 PM and stay until 11 AM. We keep your bags before and after.', /check[- ]?in|check[- ]?out|arriv|መግቢያ|መውጫ|seensa|entrada|arrivée|anreise|chegada|الوصول|المغادرة/iu],
    ['Breakfast', 'Is there breakfast, and when?', 'Yes, from 7 to 10 AM. It is in the price.', /breakfast|ቁርስ|ciree|desayuno|petit[- ]déj|frühstück|pequeno-almoço|café da manhã|فطور|إفطار/iu],
    ['From the airport', 'Do you bring people from the airport?', 'Yes, for $8. Tell us your flight the day before.', /airport|pick[- ]?up|ኤርፖርት|አውሮፕላን|buufata xiyyaaraa|aeropuerto|aéroport|flughafen|aeroporto|مطار/iu],
    ['Cancelling', 'What if somebody has to cancel?', 'It is free until 2 days before. After that, one night is paid.', /cancel|መሰረዝ|ከሰረዙ|haq|annul|storn|إلغاء/iu],
    ['Internet, water and parking', 'Do you have internet, hot water and a place for a car?', 'Yes to all three. A guard looks after the cars at night.', /wi-?fi|internet|parking|hot water|ዋይፋይ|ኢንተርኔት|መኪና ማቆሚያ|ሙቅ ውሃ|konkolaataa|bishaan ho'aa|estacionamiento|parkplatz|estacionamento|إنترنت|موقف/iu],
  ],
  electronics: [
    ['Warranty', 'Is there a warranty, and what does it cover?', 'New phones have 12 months from the maker. Broken screens are not covered.', /warrant|guarantee|ዋስትና|wabii|garant|ضمان/iu],
    ['New or used', 'Are your things new, used or repaired?', 'Phones are new and sealed. Used laptops are marked, and we tell you their age.', /\bused\b|second[- ]?hand|sealed|refurbished|ያገለገለ|itti fayyadam|usado|occasion|gebraucht|مستعمل/iu],
    ['Repairs', 'Do you repair things? What does it cost?', 'Yes. We look at it for free. A new screen is from $25 on.', /repair|\bfix(?:ing)?\b|ጥገና|suph|repara|répar|reparatur|conserto|إصلاح/iu],
    ['Paying in parts', 'Can people pay in parts?', 'No, everything is paid when you buy it.', /install?ment|in parts|በየጊዜው መክፈል|ክፍያ በከፊል|kutaan|plazos|en plusieurs fois|raten|prestaç|تقسيط/iu],
  ],
  pharmacy: [
    ['Prescriptions', 'For what do people need a prescription?', 'For antibiotics and strong painkillers. Please bring the paper from your doctor.', /prescri|የሐኪም ማዘዣ|ajaja ogeessa|receta|ordonnance|rezept|receita|وصفة/iu],
    ['Ordering a medicine', 'Can you get a medicine that you don\'t have?', 'Often in 1 to 3 days. Half is paid first.', /order (?:it|a|medicine)|get it for you|እናስመጣ|በትዕዛዝ|fichisiis|encarg|commander|bestell|encomend|نطلب/iu],
    ['Insurance', 'Do you work with health insurance?', 'Not yet. You get a receipt for your insurance.', /insurance|መድን|ኢንሹራንስ|inshuraansii|seguro|assurance|versicherung|تأمين/iu],
    ['Checks in the shop', 'Do you measure blood pressure or blood sugar?', 'Yes, blood pressure for $1, without an appointment.', /blood pressure|blood sugar|የደም ግፊት|ስኳር|dhiibbaa dhiigaa|presi[oó]n|tension|blutdruck|pressão|ضغط/iu],
  ],
  other: [
    ['How it works', 'How does somebody buy or order from you?', 'Send us a message or come to the shop. We tell you when it is ready.', /how to (?:buy|order)|to order|እንዴት ማዘዝ|akkamitti ajaj|c[oó]mo (?:comprar|pedir)|comment commander|so bestellen|como (?:comprar|pedir)|كيف تطلب/iu],
    ['How long it takes', 'How long do people wait until it is ready?', 'Most things are ready on the same day.', /\bready\b|same day|\btakes\b|ዝግጁ|ይወስዳል|fudhata|\blisto|prêt|fertig|\bpronto|جاهز/iu],
  ],
});
export const isTrade = (t) => Object.hasOwn(TRADES, t);
// A word that begins in the middle of another one says nothing, such as "book" in "Facebook". Amharic puts small words in front, so there it may.
const START = new Map(), begins = (re) => { if (!START.has(re)) START.set(re, new RegExp(`(?<![a-zà-ÿ])(?:${re.source})`, 'iu')); return START.get(re); };
const show = (key, [topic, ask, sample, re, only]) => ({ key, topic: T(topic), ask: T(ask), sample: T(sample), re: begins(re), only, en: topic });
const base = () => EVERY.map((q, i) => show(`q${i}`, q)), own = (trade) => OWN[trade].map((q, i) => show(`q-${trade}-${i}`, q));
// The questions for one shop, in the reader's language. A shop from before has no kind, and gets the ones for everybody.
export const readyFor = (shop) => [...base(), ...(isTrade(shop.trade) ? own(shop.trade) : [])];
// All of them. A form that was opened before the kind of shop was changed still lands under the right questions.
export const everyQuestion = () => [...base(), ...Object.keys(OWN).flatMap(own)];
// Which of them the shop's facts say nothing about yet. Plain code looks at the words, so it can be wrong. Nothing is ever hidden because of it.
export function coverage(db, shop) {
  const facts = db.all('SELECT id, topic, body, kind_id FROM facts WHERE shop_id=? ORDER BY id', shop.id).map((f) => ({ ...f, name: oneMark(f.topic).toLowerCase().trim(), text: oneMark(`${f.topic}\n${f.body}`) }));
  const all = readyFor(shop).map((q) => ({ ...q, fact: facts.find((f) => f.name === q.topic.toLowerCase() || f.name === q.en.toLowerCase()) || facts.find((f) => (q.only ? f.kind_id || q.re.test(f.name) : q.re.test(f.text))) || null }));
  // What a shop sells: also two facts with a price that are about nothing else.
  for (const q of all) if (q.only && !q.fact) { const taken = new Set(all.map((x) => x.fact?.id)), priced = facts.filter((f) => !taken.has(f.id) && amounts(f.text).some((x) => x.kind === 'm')); if (priced.length > 1) q.fact = priced[0]; }
  return { have: all.filter((q) => q.fact), missing: all.filter((q) => !q.fact) };
}
