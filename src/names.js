// Names of places, buildings, people, products and brands stay in the letters of the facts, also inside an Amharic sentence.
// The AI once wrote "Zefmesh Grand Mall" in Ethiopic letters of its own, and the result was a place that nobody knows.
// This finds an Ethiopic word that sounds like a name the facts write in Latin letters. Spellings that everybody uses are fine.
import { ETHIOPIC_NAMES, placesIn } from './places.js';

const ETH = /[\u1200-\u137f]/;
// The first letter of each row of the Ethiopic alphabet, with the sound it stands for.
const SOUND = { ሀ: 'h', ለ: 'l', ሐ: 'h', መ: 'm', ሠ: 's', ረ: 'r', ሰ: 's', ሸ: 'S', ቀ: 'k', ቈ: 'k', ቐ: 'k', ቘ: 'k', በ: 'b', ቨ: 'b', ተ: 't', ቸ: 'C', ኀ: 'h', ኈ: 'h', ነ: 'n', ኘ: 'n', አ: '', ከ: 'k', ኰ: 'k', ኸ: 'h', ዀ: 'h', ወ: 'w', ዐ: '', ዘ: 's', ዠ: 'S', የ: 'y', ደ: 'd', ዸ: 'd', ጀ: 'j', ገ: 'g', ጐ: 'g', ጘ: 'g', ጠ: 't', ጨ: 'C', ጰ: 'p', ጸ: 's', ፀ: 's', ፈ: 'f', ፐ: 'p' };
const VOWEL = ['e', 'u', 'i', 'a', 'e', '', 'o', 'a'];
const read = (w) => [...w].map((ch) => { const c = ch.codePointAt(0), row = String.fromCodePoint(0x1200 + Math.floor((c - 0x1200) / 8) * 8), k = SOUND[row]; return k === undefined ? '' : k + (k === '' && c % 8 === 0 ? 'a' : VOWEL[c % 8]); }).join('');
const hear = (w) => w.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/tch|ch|cz/g, 'C').replace(/sh|sch/g, 'S').replace(/gn|ny|ñ/g, 'n').replace(/ph/g, 'f').replace(/th|dh/g, 't').replace(/kh/g, 'h').replace(/ck|qu|q|c/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/v/g, 'b').replace(/ee|ea|ie/g, 'i').replace(/oo|ou/g, 'u');
const bones = (s) => s.replace(/[aeiouyw]/g, '').replace(/(?!^)h/g, '').replace(/(.)\1+/g, '$1');
const flat = (s) => s.replace(/(.)\1+/g, '$1').replace(/[iy]+/g, 'i').replace(/[uw]+/g, 'u');
function apart(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
// "Zefmesh" and "ዜፍመሽ". Short names have to sound the same in full, or half of all words would be like them.
function alike(name, word) {
  const a = bones(name), b = bones(word);
  if (a.length >= 4) return apart(a, b) <= 1;
  if (a.length === 3) return a === b && apart(flat(name), flat(word)) <= 3;
  return a.length > 0 && a === b && apart(flat(name), flat(word)) <= 1 && flat(name).length >= 3;
}

// Words that Amharic writes in its own letters every day: loan words, dishes, clothes, payment and big brands. They are no made-up spelling.
const DAILY = new Set(`አዲስ አዲሱ አዲሷ አዲሶች አዲሶቹ
ቴሌብር ቴሌ ብር ሲቢኢ ሲቢኢብር ሞባይል ባንክ ካርድ ቪዛ ማስተርካርድ ሂሳብ ኢንተርኔት ዋይፋይ ዋይ ፋይ ቴሌግራም ዋትስአፕ ዋትሳፕ ኢንስታግራም ፌስቡክ ቲክቶክ ኢሜይል ኢሜል ስልክ ኮምፒውተር ኮምፒዩተር ላፕቶፕ ስማርትፎን ቻርጀር ኬብል ባትሪ
ሳምሰንግ አይፎን ቴክኖ ኢንፊኒክስ ሁዋዌ ኖኪያ ሌኖቮ አፕል ናይክ አዲዳስ ቶዮታ ሱዙኪ ሃዩንዳይ ሀዩንዳይ ዶላር ዩሮ
ሆቴል ካፌ ሬስቶራንት ሞል ፕላዛ ታወር ሴንተር ሱቅ ሱፐርማርኬት ፋርማሲ ክሊኒክ ጂም ሳሎን ስቱዲዮ ጋራዥ ፓርክ ፓርኪንግ ታክሲ መኪና ባስ ሚኒባስ ሞተር ብስክሌት
ኬክ ኬኮች ኬኮቻችን በርገር በርገሮች ፒዛ ፓስታ ሳንድዊች ሳንድዊቾች ጁስ ሻይ ቡና ማኪያቶ ማኪያቶና ካፑቺኖ ላቴ ኤስፕሬሶ ቸኮሌት ቫኒላ ክሬም ዶናት ኩኪስ ኩኪዎች ሰላጣ ሩዝ ፓኬት ኪሎ ግራም ሊትር ሜትር ሴንቲሜትር ደርዘን
እንጀራ ሽሮ ክትፎ ጥብስ ዶሮ ወጥ በርበሬ ሚጥሚጣ ቅቤ ማር ጠጅ ጠላ ቆጮ ቂንጬ ቆሎ ዳቦ ምስር በያይነቱ ጾም ፆም ዱለት ጀበና ጀበናው ጀበናዎች ሲኒ ረከቦት መሶብ ሀበሻ ሐበሻ ሃበሻ ቀሚስ ቀሚሶች ነጠላ ነጠላዎች ጋቢ ጋቢዎች ኩታ ጥበብ ጥለት
ቲሸርት ቲሸርቶች ሸሚዝ ሹራብ ጃኬት ጃኬቶች ጂንስ ሱሪ ካልሲ ካልሲዎች ሻርፕ ሻርፖች ሶፋ ላምፕ ስኒከር ስኒከሮች ቦት ሳንዳል ቦርሳ ማሳጅ ሜካፕ ማኒኪውር ፔዲኪውር ሻምፑ ፓራሲታሞል አሞክሲሲሊን አሞክሳሲሊን ኢቡፕሮፌን ቫይታሚን ፓስፖርት ቪዲዮ ፎቶ ኮርስ ዲዛይን ፕሮግራም ሰርተፊኬት ኦንላይን ክፍል ዴሊቨሪ ዲሊቨሪ ሜኑ ዋስትና ጋራንቲ
ጃንዋሪ ጃንዩወሪ ጥር ፌብሩዋሪ ፌብሩወሪ ማርች ኤፕሪል ሜይ ጁን ጁላይ ኦገስት ሴፕቴምበር ኦክቶበር ኖቬምበር ዲሴምበር ሰላም ገና ፋሲካ ጥምቀት ሰባተኛ ጣይቱ ጎጃም ትግራይ ወሎ ሸዋ ኦሮሚያ አማራ አፋር ሶማሌ ወለጋ አርሲ ባሌ ኢትዮጵያ ኢትዮጵያዊ ኢትዮጵያውያን እንግሊዝኛ እንግሊዘኛ አማርኛ ኦሮምኛ`.split(/\s+/));
const HEADS = ['', 'በ', 'ከ', 'ለ', 'የ', 'እና', 'ስለ', 'እንደ', 'እስከ', 'ወደ'], TAILS = ['', 'ን', 'ም', 'ና', 'ንና', 'ንም', 'ው', 'ዎች', 'ዎቹ', 'ዎችን', 'ዎችና', 'ች', 'ቻችን', 'ኖች', 'ዋ', 'ችን'];
const everyday = (w) => HEADS.some((h) => w.startsWith(h) && TAILS.some((e) => w.endsWith(e) && DAILY.has(w.slice(h.length, w.length - e.length))));

const ADDRESS = /(?<!\p{L})(?:mall|building|tower|plaza|cent(?:er|re)|floor|street|road|square|church|mosque|hotel|station|roundabout|gamoo|darbii|bitootessa|fuula dura|cina|cinaa|near|next to|opposite|behind|in front of|across from)(?!\p{L})/iu;
const WHERE = /አካባቢ|አጠገብ|ፎቅ|ሕንፃ|ህንፃ|ህንጻ|ሕንጻ|ፊት ለፊት|ጀርባ|ጎን|እንገኛለን|ይገኛል|ሞል|መንገድ|አደባባይ|ሆቴል|ላይ ነን|ውስጥ ነን/u;
// "Zefmesh Grand Mall", "iPhone". A single word at the start of a sentence is mostly a common one, such as "Battery" or "Braids", so there
// it only counts when it is a place or a brand that is known, or when it stands somewhere else with a capital letter too.
const NAME = /(?<![\p{L}\p{M}\p{N}])(?:\p{Lu}[\p{L}\p{M}'’]+|\p{Ll}{1,2}\p{Lu}[\p{L}\p{M}]+)(?![\p{L}\p{M}])/gu;
const BRANDS = /^(?:puma|reebok|nike|adidas|fila|asics|vans|converse|jordan|zara|gucci|levi|levis|samsung|tecno|infinix|itel|xiaomi|redmi|huawei|nokia|oppo|vivo|realme|honor|apple|lenovo|dell|asus|acer|toshiba|sony|canon|epson|hisense|toyota|suzuki|hyundai|nissan|isuzu|kia|honda|yamaha|bajaj|mercedes|telebirr|ebirr|amole|cbe|awash|dashen|abyssinia|zemen|nivea|dove|loreal|garnier|colgate|ambi|cantu|lego|nescafe|nido|heineken|habesha|walia|bedele|dorze|konso|menen)$/iu;
const start = (s, i) => !/[\p{L}\p{N}]/u.test(s.slice(0, i)) || /[.!?:;•\n\-–|/(]\s*$/u.test(s.slice(0, i));
const latin = (s) => {
  const all = [...s.matchAll(NAME)].map((m) => ({ w: m[0].replace(/['’]s?$/, ''), first: start(s, m.index), next: s.slice(m.index + m[0].length) }));
  const inside = new Set(all.filter((x) => !x.first || /^ \p{Lu}\p{L}/u.test(x.next)).map((x) => x.w));
  return all.filter((x) => !/^\p{Lu}{1,3}$/u.test(x.w) && (inside.has(x.w) || BRANDS.test(x.w) || placesIn(x.w).size)).map((x) => x.w).filter((w) => !COMMON.test(w));
};
const COMMON = /^(?:In|On|At|To|From|For|With|By|And|Or|All|Any|Smart|Square|Special|New|Used|Small|Large|Big|We|Our|The|You|Your|It|Address|Location|Where|Near|Next|Opposite|Behind|Find|Shop|Open|Closed|Every|Free|No|Yes|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|Mon|Tue|Wed|Thu|Fri|Sat|January|February|March|April|May|June|July|August|September|October|November|December|Wiixata|Kibxata|Roobii|Kamisa|Jimaata|Sanbata|Dilbata|Floor|Ground|English|Amharic|Amaariffa|Afaan|Oromo|Oromoo|Ingiliffa|Arabic|French|Internet|Christmas|Easter|Genna|Meskel|Ethiopia|Ethiopian|Itoophiyaa|Birr|Bank|Sanb[a-z]+|Men|Women|Kids|Hall|Shoes?|Mall|Building|Tower|Hotel|Cafe|Street|Road|Certificate|Grand)$/iu;
// `used` are the facts of the answer, `all` every fact, `asked` the visitor's words.
export function garbled(text, used, all = used, asked = '') {
  if (!ETH.test(text)) return '';
  const facts = used.join('\n'), names = [...new Set(latin(facts))];
  if (!names.length) return '';
  // A word that another fact or the visitor writes this way was not made up by the AI.
  const known = `${all.join('\n')}\n${asked}`;
  let rest = text;
  for (const re of ETHIOPIC_NAMES) rest = rest.replace(re, ' ');
  for (const w of rest.match(/[\u1200-\u135f]+/gu) || []) {
    if (everyday(w)) continue;
    const cut = [w, ...HEADS.slice(1).filter((h) => w.startsWith(h) && w.length > h.length + 1).map((h) => w.slice(h.length))];
    const seen = cut.some((c) => c.length > 1 && known.includes(c));
    if (!seen && cut.some((c) => { const r = read(c); return names.some((n) => alike(hear(n), r) || (/(?:ን|ም|ና|ው)$/.test(c) && c.length > 2 && alike(hear(n), read(c.slice(0, -1))))); })) return 'it writes a name in other letters than the facts do';
  }
  // Says where the shop is, and holds no name of the address at all.
  const place = used.filter((f) => !ETH.test(f) && ADDRESS.test(f)).join('\n');
  if (place && !all.some((f) => ETH.test(f) && WHERE.test(f)) && WHERE.test(text) && latin(place).length) {
    const there = placesIn(place), here = placesIn(text), at = latin(place);
    if (at.length && !at.some((n) => text.includes(n)) && ![...there].some((id) => here.has(id))) return 'it leaves out the names of the address';
  }
  return '';
}
