// Places in Ethiopia, as each of the three languages writes them. "Adama", "Adaamaa" and "አዳማ" are one place, and Bole is a part of Addis Ababa.
// A customer who asks about one town must not hear the price or the days of another one.
import { once } from './once.js';
const L = (s, area) => s.trim().split('\n').map((l) => ({ area, names: l.split('|').map((x) => x.trim()) }));
const ADDIS = 'addis';
const ALL = [
  { id: ADDIS, names: ['Addis Ababa', 'Addis Abeba', 'Adis Abeba', 'Adis Ababa', 'Addis Abäba', 'Addis-Abeba', 'Addis', 'Finfinne', 'Finfinnee', 'አዲስ አበባ', 'አዲሳባ', 'አዲስ አባባ', 'ፊንፊኔ', 'أديس أبابا'] },
  ...L(`Bole|Boolee|Booleetti|ቦሌ
Piassa|Piazza|Piyassa|Piyaasaa|Piaassaa|ፒያሳ|ፒያሣ
Merkato|Mercato|Markato|Merkaatoo|Markaatoo|መርካቶ
Kazanchis|Kasanchis|Kazaanchiisi|Kazanchiisii|ካዛንቺስ|ካዛንችስ|ካሳንችስ|ካሳንቺስ
Mexico Square|ሜክሲኮ
Megenagna|Megenagnaa|Meganagna|Megenaanyaa|መገናኛ
CMC|ሲኤምሲ
Gerji|Garjii|Gerjii|ገርጂ
Sar Bet|Sarbet|ሳር ቤት
Saris|Saarisi|Saaris|ሳሪስ
Kality|Kaliti|Qaallittii|Qaalitii|ቃሊቲ
Ayat|Ayaat|አያት
Lideta|Lidataa|Liddataa|ልደታ
Arat Kilo|Aratt Kilo|4 Kilo|Arat Kiiloo|አራት ኪሎ|4 ኪሎ
Sidist Kilo|Siddist Kilo|6 Kilo|Sidist Kiiloo|ስድስት ኪሎ|6 ኪሎ
Amist Kilo|5 Kilo|አምስት ኪሎ|5 ኪሎ
Lebu|Labbuu|Laabuu|ለቡ
Jemo|Jamoo|Jeemoo|ጀሞ
Kolfe|Qolfee|Kolfee|ኮልፌ
Gullele|Gullalee|ጉለሌ
Haya Hulet|Hayahulet|ሃያ ሁለት|ሀያ ሁለት|22 ማዞሪያ
Gotera|Gooteraa|ጎተራ
Ayer Tena|Ayertena|አየር ጤና
Lafto|Laaftoo|ላፍቶ
Shiromeda|Shiro Meda|ሽሮ ሜዳ|ሽሮሜዳ
Entoto|Inxooxxoo|Enxooxxoo|እንጦጦ
Akaki|Aqaaqii|አቃቂ
Tor Hailoch|Torhailoch|ጦር ኃይሎች|ጦር ሃይሎች
Olympia|ኦሎምፒያ
Shola|ሾላ
Sebategna|Sebatenya
Kotebe|Kottebee|ኮተቤ
Goro|ጎሮ
Yeka|Yekka|የካ ክፍለ ከተማ`, true),
  ...L(`Adama|Adaamaa|Adaama|Nazret|Nazreth|አዳማ|ናዝሬት
Hawassa|Awassa|Awasa|Hawaasaa|Hawaasa|ሀዋሳ|ሃዋሳ|ሐዋሳ|አዋሳ
Mekelle|Mekele|Makale|Maqalee|Maqale|መቀሌ|መቐለ
Gondar|Gonder|Gondär|Gondor|Goondar|Gondaari|ጎንደር|ጐንደር
Bahir Dar|Bahirdar|Baahir Daar|Bahirdaar|Baahirdaar|ባሕር ዳር|ባህር ዳር|ባህርዳር|ባሕርዳር
Dire Dawa|Diredawa|Dirree Dhawaa|Dirre Dhawa|Dirree Dawaa|ድሬዳዋ|ድሬ ዳዋ
Jimma|Jimmaa|Jima|Jiima|ጅማ
Harar|Harer|Harari|Harargee|ሐረር|ሀረር|ሃረር
Bishoftu|Bishooftuu|Bishoftuu|Debre Zeit|Debrezeit|ቢሾፍቱ|ደብረ ዘይት|ደብረዘይት
Shashemene|Shashamane|Shashemenne|Shaashamannee|Shaashamanee|ሻሸመኔ
Dessie|Dese|Desse|Dassee|Dasee|ደሴ
Nekemte|Nekemt|Naqamtee|Naqamte|ነቀምቴ|ነቀምት
Arba Minch|Arbaminch|Arbaa Miincii|አርባ ምንጭ|አርባምንጭ
Jijiga|Jigjiga|Jijjigaa|ጅግጅጋ
Debre Berhan|Debre Birhan|Debreberhan|ደብረ ብርሃን|ደብረ ብርሀን|ደብረብርሃን
Debre Markos|Debremarkos|ደብረ ማርቆስ|ደብረማርቆስ
Wolaita Sodo|Walaita Sodo|ወላይታ ሶዶ|ሶዶ
Hosaena|Hossana|Hosanna|ሆሳዕና|ሆሳእና
Dilla|ዲላ
Asella|Assela|Asallaa|አሰላ
Ambo|Amboo|አምቦ
Kombolcha|Kombolchaa|ኮምቦልቻ
Woldia|Weldiya|Woldiya|ወልዲያ|ወልድያ
Lalibela|Laalibalaa|ላሊበላ
Axum|Aksum|አክሱም
Adigrat|አዲግራት
Gambella|Gambela|Gaambeellaa|ጋምቤላ
Assosa|Asosa|Asoosaa|አሶሳ
Semera|ሰመራ
Batu|Ziway|Baatuu|ዝዋይ|ባቱ
Sebeta|Sabbataa|ሰበታ
Burayu|Buraayyuu|ቡራዩ
Sululta|Sulultaa|ሱሉልታ
Holeta|Hoolotaa|ሆለታ
Mojo|Moojoo|ሞጆ
Dukem|ዱከም
Legetafo|ለገጣፎ
Metu|Mattuu
Bale Robe|Baalee Roobee|ባሌ ሮቤ
Debre Tabor|ደብረ ታቦር
Yirgacheffe|Yirga Chefe|Yirgachefe|ይርጋጨፌ|ይርጋ ጨፌ
Sidama|Sidamo|Sidaamaa|ሲዳማ|ሲዳሞ
Guji|Gujii|ጉጂ`, false),
].map((p, i) => ({ ...p, id: p.id || `p${i}` }));

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ETH = /[\u1200-\u137f]/;
const pattern = (names) => {
  const am = names.filter((n) => ETH.test(n)), other = names.filter((n) => !ETH.test(n)), long = (a) => [...a].sort((x, y) => y.length - x.length).map(esc).join('|');
  return new RegExp([other.length && `(?<![\\p{L}\\p{M}\\d])(?:${long(other)})(?:'s|a{0,2}(?:tti|titti|dhaa|dhaaf|f|n|s|rraa|irraa|irratti|tiif|tii))?(?![\\p{L}\\p{M}\\d])`, am.length && `(?<![\\p{L}\\p{M}\\d])(?:[በለከየ]|ወደ|እስከ|ስለ|እና)?(?:${long(am)})(?:ን|ም|ና|ስ|ው|ዎች|ዎቹ|ንም|ንና)?(?![\\p{L}\\p{M}\\d])`].filter(Boolean).join('|'), 'giu');
};
const LIST = ALL.map((p) => ({ ...p, re: pattern(p.names) }));

// Every word of every name, for who looks for other names with a capital letter.
export const PLACE_WORDS = new Set(ALL.flatMap((p) => p.names).flatMap((n) => n.toLowerCase().split(/[\s-]+/)));
// Most texts name no place, and one look says so.
const ANY = new RegExp(ALL.flatMap((p) => p.names).sort((a, b) => b.length - a.length).map(esc).join('|'), 'iu');
// The places a text names, as ids.
export const placesIn = (s) => new Set(!ANY.test(s) ? [] : LIST.filter((p) => { p.re.lastIndex = 0; return p.re.test(s); }).map((p) => p.id));
// Their usual Ethiopic spellings, to take them out of a text.
export const ETHIOPIC_NAMES = LIST.map((p) => p.names.filter((n) => ETH.test(n))).filter((n) => n.length).map(pattern);
const areaOf = new Map(LIST.map((p) => [p.id, !!p.area]));
// Whether what is said about `b` can answer a question about `a`: the same place, or one that lies in the other.
const covers = (a, b) => a === b || (a === ADDIS && areaOf.get(b)) || (b === ADDIS && areaOf.get(a));

const ELSEWHERE = /(?<!\p{L})(?:other|another|any|all|every)\s+(?:\p{L}+\s+)?(?:cit(?:y|ies)|towns?|places?|areas?|regions?|parts?)|(?<!\p{L})(?:everywhere|anywhere|elsewhere|outside|nationwide|whole country|magaalota|magaalaa (?:biraa|kaan)|magaalaalee|bakka (?:biraa|hunda|kaan)|iddoo (?:biraa|hunda)|naannoo|naannolee|ala|alaa|biyya guutuu|otras? ciudad(?:es)?|autres? villes?|outras? cidades?|andere\p{L}* st(?:adt|ädte\p{L}*))(?!\p{L})|ሌላ|ሌሎች|ክልል|ክፍለ ሀገር|ክፍለ ሃገር|የትኛውም|ማንኛውም|ሁሉም ቦታ|በመላ|ውጭ|ውጪ|مدن أخرى|المدن الأخرى/iu;
const ONLY = /(?<!\p{L})(?:only|just|no|not|don't|do not|can't|cannot|qofa|hin \p{L}+|malee|solo|sólo|seulement|que|ne|nur|nicht|apenas|só|não)(?!\p{L})|ብቻ|አን\p{L}+ም|አይ\p{L}+ም|የለ[ምን]|فقط|لا /iu;
// Asked about one place, and answered about another. "We deliver only in Addis Ababa" does answer it, unless the facts say something for other places.
// "I live in Adama. Where is your shop?" can only be answered with the place of the shop.
const SEND = /deliver|shipp?(?:ing|ed)?(?!\p{L})|\bsend|\bbring|(?<!\p{L})(?:erg\p{L}+|geess\p{L}+|geejjib\p{L}*)|ማድረስ|ማድረሻ|ታደርሳ|እናደርስ|ይደርሳ|ለመላክ|ትልካ|እንልካ|env[ií]|livr|liefer|versand|entreg|توصيل/iu;
const SHOP_AT = /(?<!\p{L})(?:where|address|location|located|eessa\p{L}*|teessoo\p{L}*|dónde|où|onde|wo)(?!\p{L})|የት|አድራሻ|أين/iu;
export function otherPlace(question, answer, facts) {
  const asked = placesIn(question), said = placesIn(answer);
  if (SHOP_AT.test(question) && !SEND.test(question)) return '';
  if (!asked.size || !said.size || ELSEWHERE.test(answer)) return '';
  if ([...asked].some((a) => [...said].some((b) => covers(a, b)))) return '';
  // "We do not deliver to other areas" is no offer for other places.
  const offers = facts.split(/(?<=[.!?።])\s+|\n+/).some((s) => ELSEWHERE.test(s) && !ONLY.test(s));
  if (ONLY.test(answer) && !(offers || [...asked].some((a) => placesOf(facts).has(a)))) return '';
  return 'it speaks of another place than the one asked about';
}

// The price and the days of one place given for another: "How much to Hawassa?" and then the 150 birr of Addis Ababa, also when the answer names
// no place at all. The facts are cut into pieces, and each piece belongs to the place it names, or to the one named before it in the same fact.
const OUT = /(?<!\p{L})(?:other|another)\s+(?:\p{L}+\s+)?(?:cit(?:y|ies)|towns?|places?|areas?|regions?)|(?<!\p{L})(?:elsewhere|outside|regional|regions|(?:magaalota|magaalaa|bakka|iddoo|naannoo)\s+(?:biraa|kaan)\p{L}*|naannolee|ala|alaa)(?!\p{L})|(?:ሌላ|ሌሎች)\s*(?:ከተማ|ከተሞች|ቦታ|አካባቢ|ክልል)|ክልል|ክፍለ ሀገር|ክፍለ ሃገር|(?:ውጭ|ውጪ)(?!\p{L})/iu;
const NUM = /\d[\d,]*(?:\.\d+)?/g, nums = (s) => (s.match(NUM) || []).map((x) => x.replace(/,/g, ''));
function pieces(text) {
  const out = [];
  let at = null, open = [];
  for (const s of text.split(/[.!?;።፤\n](?!\d)|,(?!\d)|፣|\s(?:and|እና|fi|but|while)\s/iu)) {
    // "We do not deliver to other areas. It takes 45 minutes": the 45 minutes are not for the other areas.
    if (OUT.test(s) && ONLY.test(s) && !/\d/.test(s) && !placesIn(s).size) continue;
    const named = [...placesIn(s)], here = OUT.test(s) ? ['out'] : named.length ? named : null, n = nums(s);
    // "Addis Ababa and Adama cost 100 birr": the number is for both.
    if (here) { at = here; if (n.length) { at = [...open, ...here]; open = []; } else open.push(...here); } else if (n.length) { if (open.length) at = [...open]; open = []; }
    if (n.length) out.push({ at, n });
  }
  return out;
}
export function wrongTown(question, answer, facts) {
  const asked = placesIn(question);
  if (asked.size !== 1) return '';
  const [a] = asked, all = facts.filter((f) => SEND.test(f) || OUT.test(f)).flatMap(pieces), names = all.some((p) => p.at?.includes(a)), area = areaOf.get(a);
  if (!all.some((p) => p.at)) return '';
  const mine = (p) => !p.at || p.at.includes(a) || (a === ADDIS && p.at.some((x) => areaOf.get(x))) || (area && p.at.includes(ADDIS)) || (!names && p.at.includes('out') && !(area && all.some((q) => q.at?.includes(ADDIS))) && a !== ADDIS);
  const fits = new Set(all.filter(mine).flatMap((p) => p.n)), others = new Set(all.filter((p) => !mine(p)).flatMap((p) => p.n));
  // A piece of the answer that names another place says itself whom its number is for.
  const said = pieces(answer).filter((p) => !p.at || p.at.includes(a) || (!names && p.at.includes('out')));
  return said.some((p) => p.n.some((x) => others.has(x) && !fits.has(x))) ? 'it speaks of another place than the one asked about' : '';
}
// For the check of whose price it is: Hawassa is one of the "other cities" of the facts, when they don't name it themselves.
const OTHERS = { am: 'ሌሎች ከተሞች', om: 'magaalota biraa' };
const speaksOut = once((facts) => OUT.test(facts), 60), placesOf = once((facts) => placesIn(facts), 60);
export function asOthers(text, asked, facts, lang) {
  if (!speaksOut(facts)) return text;
  const word = OTHERS[lang] || 'other cities', known = placesOf(facts), far = (id) => id !== ADDIS && !areaOf.get(id) && !known.has(id);
  let s = text;
  const said = [...placesIn(text)];
  for (const p of LIST) if (said.includes(p.id) && far(p.id)) { p.re.lastIndex = 0; s = s.replace(p.re, ` ${word} `); }
  const [a, ...more] = [...placesIn(asked)];
  return a && !more.length && far(a) && !said.length && !OUT.test(text) ? `${word}: ${s}` : s;
}
