// Two faults that the second AI check let through on 25 December 2026, each found by plain code since then.
import { once } from './once.js';

// ---- Next to, behind, opposite or inside. "We are next to Harbor Cafe" is no shop inside Harbor Cafe, though the name, the street and the floor
// all match. A name that the facts only use as a landmark has to keep a word of the same kind beside it.
const L = '(?<!\\p{L})', R = '(?!\\p{L})', alt = (en, am, om, more) => new RegExp(`${L}(?:${en}|${more})${R}|${am}|${L}(?:${om})`, 'iu');
const KINDS = {
  next: alt('next to|next door|beside|adjacent(?: to)?|neighbou?rs?', 'አጠገብ|ጎን|ጐን', "cina\\p{L}*|maddii\\p{L}*|bira(?!\\p{L}*saa)\\p{L}*", 'al lado|junto a|à côté|ao lado|neben|بجانب|بجوار'),
  near: alt('near(?:by)?|close to|close by|around|by|not far from', 'አካባቢ|አቅራቢያ|ቅርብ|አጠገብ', "naannoo\\p{L}*|dhi[yh]\\p{L}*|bira\\p{L}*", 'cerca|près|perto|nahe|bei|قرب|بالقرب'),
  opposite: alt('opposite|across(?: from)?|in front of|facing', 'ፊት ለፊት|ፊትለፊት|ትይዩ', "fuul\\s?dura\\p{L}*|fuula dura\\p{L}*|fuuldura\\p{L}*", '(?:en)?frente|en face|gegenüber|em frente|مقابل|أمام'),
  behind: alt('behind|at the back of', 'ጀርባ|በስተኋላ|ከኋላ', "duuba\\p{L}*|dugda\\p{L}*", 'detrás|derrière|atrás|hinter|خلف'),
};
const kindsIn = (s) => Object.keys(KINDS).filter((k) => KINDS[k].test(s));
const CAPS = "(?<![\\p{L}\\p{M}])\\p{Lu}[\\p{L}\\p{M}'’.-]{0,30}(?:\\s(?:\\p{Lu}[\\p{L}\\p{M}'’.-]{0,30}|of|and)(?=\\s\\p{Lu}|[\\s,.;)]|$)){0,4}";
const BEFORE = new RegExp(`${L}(next to|next door to|beside|near|close to|opposite|across from|in front of|facing|behind)\\s+(?:the\\s+)?(${CAPS})`, 'gu');
const AFTER_OM = new RegExp(`(${CAPS})\\s+(cina\\p{L}*|maddii\\p{L}*|bira\\p{L}*|fuul\\s?dura\\p{L}*|fuula dura\\p{L}*|duuba\\p{L}*)`, 'gu'), BEFORE_OM = new RegExp(`${L}(naannoo|cina|maddii)\\s+(${CAPS})`, 'gu');
const AFTER_AM = /(?<![\p{L}\p{M}])((?:[\p{L}\p{M}'’-]{1,30}\s){1,4})(አጠገብ|ጎን|ፊት ለፊት|ጀርባ|አካባቢ|አቅራቢያ)/gu;
const COMMON = /^(?:the|our|we|shop|building|mall|hotel|bakery|cafe|bank|school|church|mosque|street|road|square|tower|plaza|cent(?:er|re)|ሱቃችን|እኛ|ሕንፃ|ህንፃ|ሆቴል|ባንክ|ትምህርት|ቤት|ላይ|ውስጥ|ፎቅ|gamoo|suuqii\p{L}*|keenya|nuti)$/iu;
const parts = (name) => name.replace(/[.,]+$/, '').split(/\s+/).filter((w) => w.length > 2 && !COMMON.test(w)).map((w) => w.replace(/^[የከበለ](?=[\u1200-\u137f]{3})/u, '').toLowerCase());
// The landmarks of the facts: { names, kinds }. A name that also stands alone, such as in "inside Harbor Mall", is an address of its own.
const kept = new Map(), RELATED = new RegExp(Object.values(KINDS).map((r) => r.source).join('|'), 'iu');
const landmarks = once((joined) => findMarks(joined.split('\u0000')), 60);
function findMarks(facts) {
  // Few facts of a shop say where it is. The others are left out at once, because a shop can have hundreds.
  const near = facts.filter((f) => { let r = kept.get(f); if (r === undefined) { if (kept.size > 20000) kept.clear(); r = f.length < 5000 && RELATED.test(f); kept.set(f, r); } return r; }), out = []; if (!near.length) return out;
  for (const line of near.flatMap((f) => f.split(/(?<=[.!?።;])\s+|\n+/))) {
    const add = (name, rel) => { const names = parts(name); if (names.length) out.push({ names, kinds: kindsIn(rel) }); };
    for (const m of line.matchAll(BEFORE)) add(m[2], m[1]);
    for (const m of line.matchAll(AFTER_OM)) add(m[1], m[2]);
    for (const m of line.matchAll(BEFORE_OM)) add(m[2], m[1]);
    // In Amharic the name stands in front, and the last comma says where it begins.
    for (const m of line.matchAll(AFTER_AM)) add(m[1].trim().split(/\s+/).slice(-2).join(' '), m[2]);
  }
  const all = facts.join('\n').split(/(?<=[.!?።;,፣])\s+|\n+/);
  return out.filter((x) => !all.some((c) => x.names.some((n) => c.toLowerCase().includes(n)) && !kindsIn(c).length));
}
const SENT = /(?<!\p{L})(?:deliver|send|bring|ship|take you|geess|erg)|እናደርሳ|ማድረስ|እንልካ/iu;
export function movedPlace(answer, facts) {
  const marks = landmarks(facts.join('\u0000')); if (!marks.length) return '';
  for (const s of answer.split(/(?<=[.!?።;])\s+|\n+/)) {
    if (SENT.test(s)) continue;
    const low = s.toLowerCase();
    for (const m of marks) {
      const at = m.names.map((n) => low.indexOf(n)).filter((i) => i >= 0); if (!at.length) continue;
      const here = kindsIn(s.slice(Math.max(0, Math.min(...at) - 45), Math.max(...at) + 70));
      if (!here.length || !here.some((k) => m.kinds.includes(k) || k === 'near')) return 'it says that the shop is in or at another place than the facts do, such as inside a building that it only stands next to';
    }
  }
  return '';
}

// ---- A condition that the visitor speaks of. "I lost the label, can I bring it back?", and the facts want the label: "Yes, within 4 days" leaves out
// what decides it. That the visitor named the condition does not mean that they meet it, so the answer has to name it, or say no.
const TERMS = [
  /(?<!\p{L})(?:receipts?|invoice|proof of purchase|nagahee\p{L}*|naga'ee\p{L}*|recibo|reçu|ticket de caisse|quittung|kassenbon)(?!\p{L})|ደረሰኝ|ደረሰኙ|ደረሰኜ|إيصال|فاتورة/iu,
  /(?<!\p{L})(?:box(?:es)?|packag(?:e|ing)|wrapp\p{L}+|saanduqa?\p{L}*|kaartoonii\p{L}*|caja|boîte|caixa|verpackung)(?!\p{L})|ሳጥን|ካርቶን|ማሸጊያ|علبة/iu,
  /(?<!\p{L})(?:labels?|tags?|seal|sticker|etiqueta|étiquette|etikett)(?!\p{L})|መለያው|ታጉ|ምልክቱ/iu,
  /(?<!\p{L})(?:id|id card|identity card|passport|waraqaa eenyummaa\p{L}*|eenyummaa\p{L}*)(?!\p{L})|መታወቂያ|ፓስፖርት/iu,
  /(?<!\p{L})(?:prescriptions?|ajaja (?:ogeessa|doktora|hakiima)\p{L}*|receta|ordonnance|receita|rezept)(?!\p{L})|ማዘዣ|وصفة/iu,
  /(?<!\p{L})(?:licen[cs]es?|permits?|certificates?|hayyam\p{L}*|licencia|permis|licença|lizenz)(?!\p{L})|ፈቃድ|ፍቃድ|رخصة/iu,
  /(?<!\p{L})(?:book(?:ing|ed)?|appointments?|reserv\p{L}+|beellam\p{L}*|cita|rendez-vous|termin)(?!\p{L})|ቀጠሮ|موعد/iu,
  /(?<!\p{L})(?:deposit|advance|qabdii|dursa\p{L}*)(?!\p{L})|ቅድሚያ|ቀብድ/iu,
  /(?<!\p{L})(?:members?|membership|miseens\p{L}*)(?!\p{L})|አባል/iu,
];
// The word is a condition where the facts ask for it, and not where they only name it: "We sell boxes".
const ASKED_FOR = /(?<!\p{L})(?:with|without|only|need\p{L}*|must|require\p{L}*|unless|if|bring|show|keep|have to|has to|qofa|malee|yoo|qab\p{L}*|barbaach\p{L}*|wajjin|waliin|con|sin|avec|sans|com|sem|mit|ohne|nur)(?!\p{L})|ጋር|ብቻ|ካለ|ከሌለ|ያለ|ያስፈልጋል|አለበት|ያስፈል|ካልሆነ|مع|بدون|فقط/iu;
const DENIES = /(?<!\p{L})(?:no|not|cannot|can't|don't|doesn't|won't|without|isn't|aren't|miti|lakki|hin\p{L}*|pas|sans|sin|não|sem|nicht|kein\p{L}*|ohne)(?!\p{L})|አይ\p{L}*ም|አን\p{L}+ም|የለ\p{L}*|አይደለ|ያለ |لا|ليس|بدون/iu, POLITE = /no (?:problem|worries|doubt|need to worry)|don't worry|rakkoon hin jiru|hin yaaddoo\p{L}*|ችግር የለ\p{L}*|አይጨነቁ/giu;
export function unmet(question, answer, used) {
  if (!question || DENIES.test(answer.replace(POLITE, ' '))) return '';
  for (const t of TERMS) if (t.test(question) && !t.test(answer) && used.some((f) => f.split(/(?<=[.!?።;])\s+|\n+/).some((s) => t.test(s) && ASKED_FOR.test(s)))) return 'it leaves out a condition of the facts that the visitor asked about. That the visitor speaks of it does not mean that it is met';
  return '';
}
