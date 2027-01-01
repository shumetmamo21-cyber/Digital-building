// Exact words: the AI only chooses which facts answer a question, and plain code writes the answer. Most wrong answers of the real tests were the AI's own
// wording: "Sunday is dark", a garbled address, a date left out. So the wording is taken away from it wherever the facts allow that:
//   code   a set sentence in the visitor's language, with values that plain code read in the facts with certainty
//   quote  the owner's own sentences, whole and unchanged, when the fact is in the visitor's language
//   ai     only when neither works, the AI writes in its own words
// Every one of these still goes through all checks of src/guard.js and both looks, because a true sentence can still be no answer.
import { DAYS, EXCEPT, FREE as FREELY, SHUT } from './claims.js';
import { leftOut } from './left.js';
import { showMinutes } from './clock.js';
import { MONTHS } from './calendar.js';
import { moreThanHours, weekIn } from './hours.js';
import { guessLang, script } from './lang.js';
import { showPrice, unitOf } from './products.js';
import { SOLD } from './sold.js';
import { SAME, same, thing, words } from './whose.js';

// What a question can be about. The AI picks one.
export const ABOUT = ['price', 'hours', 'open_on_day', 'phone', 'place', 'delivery', 'payment', 'booking', 'return', 'stock', 'other'];
export const WAYS = ['code', 'quote', 'ai'];

// ---- The set sentences. Spanish, French, Portuguese, German and Arabic, Amharic and Afaan Oromo were not read by a native speaker.
const list = (l, and, comma = ', ') => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(comma)} ${and} ${l.at(-1)}`);
export const SAY = {
  en: { yes: 'Yes', no: 'No', and: 'and', days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], to: (a, b) => `${a} to ${b}`, all: 'every day',
    open: (d, a, b) => `We are open ${d} from ${a} to ${b}.`, on: (d) => `on ${d}`, round: (d) => `We are open 24 hours ${d}.`, shut: (d) => `We are closed on ${d}.`, pause: (a, b) => `We have a break from ${a} to ${b}.`,
    price: (n, p) => `${n} costs ${p}.`, per: (u) => ` per ${u}`, gone: (n) => `${n} is sold out right now.`, have: (n) => `We have ${n}.`, phone: (n) => `You can call us on ${n}.`,
    pay: (l) => `You can pay with ${list(l, 'or')}.`, nopay: (l) => `We do not accept ${list(l, 'or')}.`, back: (n, d) => `New ones arrive on ${d}.`, until: (n, d) => `${n} is sold out until ${d}.` },
  am: { yes: 'አዎ', no: 'አይ', and: 'እና', days: ['እሁድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'], to: (a, b) => `ከ${a} እስከ ${b}`, all: 'በየቀኑ',
    open: (d, a, b) => `${d} ከ${a} እስከ ${b} ክፍት ነን።`, on: (d) => d, round: (d) => `${d} 24 ሰዓት ክፍት ነን።`, shut: (d) => `${d} ዝግ ነን።`, pause: (a, b) => `ከ${a} እስከ ${b} እረፍት ነው።`,
    price: (n, p) => `${n[0] === 'የ' ? '' : 'የ'}${n} ዋጋ ${p} ነው።`, per: (u) => ` በ${u}`, gone: (n) => `${n} አሁን አልቋል።`, have: (n) => `${n} አለን።`, phone: (n) => `በ${n} ይደውሉልን።`,
    pay: (l) => `${list(l, 'ወይም', '፣ ')} መክፈል ይቻላል።`, nopay: (l) => `${list(l, 'እና', '፣ ')} አንቀበልም።`, back: (n, d) => `አዲስ ${d} ይመጣል።`, until: (n, d) => `${n} እስከ ${d} አልቋል።` },
  om: { yes: 'Eeyyee', no: 'Lakki', and: 'fi', days: ['Dilbata', 'Wiixata', 'Kibxata', 'Roobii', 'Kamisa', 'Jimaata', 'Sanbata'], to: (a, b) => `${a} hanga ${b}`, all: 'Guyyaa hunda',
    open: (d, a, b) => `${d} ${a} hanga ${b} banaa dha.`, on: (d) => d, round: (d) => `${d} sa'aatii 24 banaa dha.`, shut: (d) => `${d} cufaa dha.`, pause: (a, b) => `${a} hanga ${b} boqonnaa dha.`,
    price: (n, p) => `Gatiin ${n} ${p} dha.`, per: (u) => ` ${u}tti`, gone: (n) => `${n} amma dhumateera.`, have: (n) => `${n} qabna.`, phone: (n) => `Lakkoofsa ${n} irratti nuuf bilbilaa.`,
    pay: (l) => `${list(l, 'yookaan')} kaffaluu dandeessu.`, nopay: (l) => `${list(l, 'fi')} hin fudhannu.`, back: (n, d) => `Haaraan ${d} dhufa.`, until: (n, d) => `${n} hanga ${d} dhumateera.` },
  es: { yes: 'Sí', no: 'No', and: 'y', days: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], to: (a, b) => `de ${a} a ${b}`, all: 'todos los días',
    open: (d, a, b) => `Abrimos ${d} de ${a} a ${b}.`, on: (d) => `el ${d}`, round: (d) => `Abrimos ${d} las 24 horas.`, shut: (d) => `Cerramos el ${d}.`, pause: (a, b) => `Hacemos una pausa de ${a} a ${b}.`,
    price: (n, p) => `${n} cuesta ${p}.`, per: (u) => ` por ${u}`, gone: (n) => `${n} está agotado ahora.`, have: (n) => `Tenemos ${n}.`, phone: (n) => `Puede llamarnos al ${n}.`,
    pay: (l) => `Puede pagar con ${list(l, 'o')}.`, nopay: (l) => `No aceptamos ${list(l, 'ni')}.` },
  fr: { yes: 'Oui', no: 'Non', and: 'et', days: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], to: (a, b) => `du ${a} au ${b}`, all: 'tous les jours',
    open: (d, a, b) => `Nous sommes ouverts ${d} de ${a} à ${b}.`, on: (d) => `le ${d}`, round: (d) => `Nous sommes ouverts ${d} 24 heures sur 24.`, shut: (d) => `Nous sommes fermés le ${d}.`, pause: (a, b) => `Nous faisons une pause de ${a} à ${b}.`,
    price: (n, p) => `${n} coûte ${p}.`, per: (u) => ` par ${u}`, gone: (n) => `${n} est épuisé en ce moment.`, have: (n) => `Nous avons ${n}.`, phone: (n) => `Vous pouvez nous appeler au ${n}.`,
    pay: (l) => `Vous pouvez payer avec ${list(l, 'ou')}.`, nopay: (l) => `Nous n'acceptons pas ${list(l, 'ni')}.` },
  pt: { yes: 'Sim', no: 'Não', and: 'e', days: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], to: (a, b) => `de ${a} a ${b}`, all: 'todos os dias',
    open: (d, a, b) => `Estamos abertos ${d} das ${a} às ${b}.`, on: (d) => `${/feira/.test(d) ? 'na' : 'no'} ${d}`, round: (d) => `Estamos abertos ${d} 24 horas.`, shut: (d) => `Fechamos ${/feira/.test(d) ? 'na' : 'no'} ${d}.`, pause: (a, b) => `Fazemos uma pausa das ${a} às ${b}.`,
    price: (n, p) => `${n} custa ${p}.`, per: (u) => ` por ${u}`, gone: (n) => `${n} está esgotado neste momento.`, have: (n) => `Temos ${n}.`, phone: (n) => `Pode ligar para ${n}.`,
    pay: (l) => `Pode pagar com ${list(l, 'ou')}.`, nopay: (l) => `Não aceitamos ${list(l, 'nem')}.` },
  de: { yes: 'Ja', no: 'Nein', and: 'und', days: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], to: (a, b) => `von ${a} bis ${b}`, all: 'jeden Tag',
    open: (d, a, b) => `Wir haben ${d} von ${a} bis ${b} geöffnet.`, on: (d) => `am ${d}`, round: (d) => `Wir haben ${d} 24 Stunden geöffnet.`, shut: (d) => `Am ${d} haben wir geschlossen.`, pause: (a, b) => `Von ${a} bis ${b} machen wir Pause.`,
    price: (n, p) => `${n} kostet ${p}.`, per: (u) => ` pro ${u}`, gone: (n) => `${n} ist zurzeit ausverkauft.`, have: (n) => `Wir haben ${n}.`, phone: (n) => `Sie erreichen uns unter ${n}.`,
    pay: (l) => `Sie können mit ${list(l, 'oder')} bezahlen.`, nopay: (l) => `Wir nehmen ${l.length > 1 ? `keine ${list(l, 'und')}` : `keine ${l[0]}`}.` },
  ar: { yes: 'نعم', no: 'لا', and: 'و', days: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], to: (a, b) => `من ${a} إلى ${b}`, all: 'كل يوم',
    open: (d, a, b) => `نحن مفتوحون ${d} من ${a} إلى ${b}.`, on: (d) => `يوم ${d}`, round: (d) => `نحن مفتوحون ${d} 24 ساعة.`, shut: (d) => `نحن مغلقون يوم ${d}.`, pause: (a, b) => `لدينا استراحة من ${a} إلى ${b}.`,
    price: (n, p) => `سعر ${n} هو ${p}.`, per: (u) => ` لكل ${u}`, gone: (n) => `${n} نفد الآن.`, have: (n) => `لدينا ${n}.`, phone: (n) => `يمكنك الاتصال بنا على ${n}.`,
    pay: (l) => `يمكنك الدفع عبر ${list(l, 'أو')}.`, nopay: (l) => `لا نقبل ${list(l, 'أو')}.` },
};

const COMMA = { am: '፣', ar: '،' };

// ---- The hours of the week
const EVERY = [1, 2, 3, 4, 5, 6, 0];
// A meal, a break or another place has hours of its own, and they are not the hours of the shop.
const OWN_HOURS = /lunch|breakfast|dinner|brunch|happy|kitchen|\bpool\b|\bgym\b|check|class|course|delivery|online|branch|ምሳ|ቁርስ|እራት|ኩሽና|ቅርንጫፍ|ማድረስ|laaqan|ciree|irbaata|kushiin|damee/iu;
const FEAST = /holiday|በዓል|ayyaan|feriado|festivo|férié|feiertag|عطلة/iu, DATED = new RegExp(`(?<!\\p{L})(?:${MONTHS.join('|')})(?!\\p{L})`, 'u');
// The week that one fact tells, or null when anything in it is not hours or is not certain.
export function weekOf(f) {
  const told = `${/[?？፧؟]/.test(f.topic) ? '' : `${f.topic}. `}${f.body}`;
  if (f.open || OWN_HOURS.test(told) || FEAST.test(told) || DATED.test(told) || moreThanHours(f.body) || moreThanHours(f.topic.replace(/[?？፧؟]/g, ''))) return null;
  const w = weekIn(told); if (w.odd || w.lone) return null;
  const days = w.days.map((d) => (d === undefined ? w.rest || undefined : d));
  // Nothing is said about a day: then the week is not known, and nobody is told that it is closed or open.
  return days.some((d) => Array.isArray(d)) ? { days, pause: w.pause } : null;
}
const span = (t, [a, b]) => [showMinutes(a), showMinutes(b), t];
const isRound = (x) => x[0] === x[1];
// Days with the same hours, in the order of the week: [{ days, hours }].
function groups(days) {
  const out = [];
  for (const d of EVERY) { const h = days[d]; if (h === undefined) continue; const g = out.find((x) => String(x.hours) === String(h)); if (g) g.days.push(d); else out.push({ days: [d], hours: h }); }
  return out;
}
function dayNames(t, days) {
  if (days.length === 7) return t.all;
  const run = days.every((d, i) => !i || EVERY.indexOf(d) === EVERY.indexOf(days[i - 1]) + 1), n = days.map((d) => t.days[d]);
  return run && days.length > 2 ? t.to(n[0], n.at(-1)) : list(n.map((x, i) => (i && t !== SAY.en ? x : x)), t.and, t === SAY.am ? '፣ ' : ', ');
}
// "When do you open on Saturday?" is not answered by yes.
const WHEN = /(?<!\p{L})(?:when|what time|what hours?|which hours?|how (?:late|early|long)|until|till|from what|wat time|sa'aatii? meeqa\p{L}*|sa'aa meeqa\p{L}*|yoom|hanga|qué hora|cuándo|cuando|quand|quelle heure|quelles heures|wann|wie lange|que horas|quando|horas?)(?!\p{L})|ስንት ሰዓት|ስንት ሰአት|መቼ|እስከ|متى|كم الساعة|ساعة/iu;
// "Yes" and "no" stand in front only when the AI said so too, and only when the question asks for the whole day and for "open". "Are you closed on Sunday?" and
// "Are you open on Saturday afternoon?" get the hours or the closed day alone, which are true whatever was asked.
const PART = /(?<!\p{L})(?:clos\p{L}*|shut|morning|noon|midday|after ?noon|evening|night|midnight|all day|whole day|full day|half|early|late\p{L}*|lunch|only|cuf\p{L}*|ganama|waaree|galgala|halkan|guutuu|qofa|cerr\p{L}*|mañana|mediod[ií]a|tarde|noche|todo el día|solo|sólo|ferm\p{L}*|matin|midi|après-midi|soir|nuit|toute la|seulement|fech\p{L}*|manhã|meio-dia|noite|todo o dia|só|apenas|geschlossen|zu|vormittag\p{L}*|morgens?|mittag\p{L}*|nachmittag\p{L}*|abend\p{L}*|nacht\p{L}*|ganz\p{L}*|nur|zig|tewat|kesiat|mata|lelit|mulu)(?!\p{L})|(?:samstag|sonntag|montag|dienstag|mittwoch|donnerstag|freitag)(?:vormittag|morgen|mittag|nachmittag|abend|nacht)|ዝግ|ትዘጋ|ይዘጋ|ጠዋት|ጥዋት|ከሰዓት|ከሰአት|ማታ|ምሽት|ሌሊት|ለሊት|ሙሉ|ቀትር|ግማሽ|ብቻ|مغلق|تغلق|صباح|ظهر|عصر|مساء|ليل|طوال|كامل|فقط/iu;
export function sayWeek(w, lang, day = -1, question = '', yes = w.days[day] === null ? 'no' : 'yes') {
  const t = SAY[lang];
  if (day >= 0) {
    const h = w.days[day], name = t.on(t.days[day]); if (h === undefined) return '';
    const cap = (s) => s[0].toUpperCase() + s.slice(1), said = h === null ? t.shut(t.days[day]) : isRound(h) ? t.round(name) : t.open(name, ...span(t, h).slice(0, 2));
    if (WHEN.test(question)) return `${cap(said)}${h && w.pause ? ` ${cap(t.pause(...w.pause.map(showMinutes)))}` : ''}`;
    if (yes !== (h === null ? 'no' : 'yes') || PART.test(question)) return `${cap(said)}${h && w.pause ? ` ${cap(t.pause(...w.pause.map(showMinutes)))}` : ''}`;
    return `${h === null ? t.no : t.yes}${COMMA[lang] || ','} ${lang === 'om' ? said : said[0].toLowerCase() + said.slice(1)}${h && w.pause ? ` ${cap(t.pause(...w.pause.map(showMinutes)))}` : ''}`;
  }
  const out = groups(w.days).sort((a, b) => (a.hours === null) - (b.hours === null)).map((g) => { const name = dayNames(t, g.days); return g.hours === null ? g.days.map((d) => t.shut(t.days[d])).slice(0, g.days.length > 2 ? 0 : 2).join(' ') || t.shut(name) : isRound(g.hours) ? t.round(name) : t.open(g.days.length < 3 ? t.on(name) : name, showMinutes(g.hours[0]), showMinutes(g.hours[1])); });
  if (w.pause) out.push(t.pause(...w.pause.map(showMinutes)));
  return out.join(' ');
}

// ---- Ways to pay. The whole fact has to be understood, or nothing of it is used.
const METHODS = [
  ['telebirr', /^(?:tele ?birr|ቴሌ ?ብር)$/iu, { am: 'በቴሌብር', om: 'Telebirriin', en: 'telebirr' }, 'telebirr'],
  ['cbe', /^(?:cbe ?birr|ሲቢኢ ?ብር)$/iu, { am: 'በCBE Birr', om: 'CBE Birriin', en: 'CBE Birr' }, 'CBE Birr'],
  ['cash', /^(?:cash|ጥሬ ?ገንዘብ|callaa|qarshii callaa|callaan)$/iu, { am: 'በጥሬ ገንዘብ', om: 'callaan', en: 'cash', es: 'efectivo', fr: 'des espèces', pt: 'dinheiro', de: 'Bargeld', ar: 'النقد' }],
  ['bank', /^(?:(?:by |a )?bank(?: transfer)?|የ?ባንክ ዝውውር|ባንክ|dabarsa baankii(?:n|tiin)?)$/iu, { am: 'በባንክ ዝውውር', om: 'dabarsa baankiitiin', en: 'bank transfer', es: 'transferencia bancaria', fr: 'un virement bancaire', pt: 'transferência bancária', de: 'Überweisung', ar: 'التحويل البنكي' }],
  ['cards', /^(?:(?:by |a |bank |credit |debit )?cards?|ካርድ|ካርዶች|kaardii)$/iu, { am: 'በካርድ', om: 'kaardiin', en: 'card', es: 'tarjeta', fr: 'une carte bancaire', pt: 'cartão', de: 'Karte', ar: 'البطاقة' }],
];
const REFUSED = { cards: { en: 'cards', am: 'ካርድ', om: 'kaardii', es: 'tarjetas', fr: 'les cartes', pt: 'cartões', de: 'Karten', ar: 'البطاقات' } };
const PAY_YES = [/^(?:you can pay|we (?:accept|take)|pay|payment (?:is )?|paying is possible)(?: us)?(?: with| by| in| only)*\s+(.+)$/iu, /^(.+?) መክፈል (?:ይቻላል|ይችላሉ)$/u, /^(.+?) (?:እንቀበላለን)$/u, /^(.+?) kaffaluu? (?:dandeess\p{L}*|ni danda'ama)$/iu, /^(.+?) (?:ni )?fudhanna$/iu];
const PAY_NO = [/^(?:but )?(?:we )?(?:do not|don't|cannot) (?:accept|take) (.+)$/iu, /^no (.+)$/iu, /^(.+?) አንቀበልም$/u, /^(.+?) hin fudhannu$/iu];
function methods(s) {
  const out = [];
  for (const raw of s.split(/\s*(?:,|፣|&)\s*|\s+(?:and|or|እና|ወይም|fi|yookaan|yookiin|ykn)\s+/iu)) { const x = raw.trim().replace(/^(?:with|by|in|or|and)\s+/iu, '').replace(/^በ(?=[\u1200-\u135a])/u, '').replace(/^telebirriin$/iu, 'telebirr').replace(/^kaardiin$/iu, 'kaardii'); if (!x) continue; const m = METHODS.find(([, re]) => re.test(x)); if (!m) return null; out.push(m[0]); }
  return out.length ? out : null;
}
export function payOf(f) {
  const yes = [], no = [];
  for (const s of f.body.split(/[.!።]+(?:\s+|$)|\s*[,;]\s+(?=but\b)/u).map((x) => x.trim()).filter(Boolean)) {
    const n = PAY_NO.map((re) => re.exec(s)?.[1]).find(Boolean), y = !n && PAY_YES.map((re) => re.exec(s)?.[1]).find(Boolean), got = methods(n || y || ''); if (!got) return null;
    (n ? no : yes).push(...got);
  }
  return yes.length || no.length ? { yes: [...new Set(yes)], no: [...new Set(no)] } : null;
}
const ASKED_WAY = [['telebirr', /tele ?birr|ቴሌ ?ብር|تيلي ?بر|تلي ?بر/iu], ['cbe', /cbe|ሲቢኢ/iu], ['cash', /\bcash\b|ጥሬ|callaa|efectivo|espèces|dinheiro|bargeld|نقد/iu], ['bank', /bank|ባንክ|baanki|banco|virement|überweis|تحويل/iu], ['cards', /\bcards?\b|\bvisa\b|mastercard|ካርድ|kaardii|tarjeta|\bcarte|cart(?:ão|ões)|karte|بطاق/iu]];
// "Do I have to pay in cash?" and "Can I pay with a gift card?" name a way, but ask something else than whether it is taken.
const MUST = /(?<!\p{L})(?:have to|has to|must|need to|only|just|not|don't|without|gift|loyalty|foreign|dollars?|euros?|fee|charge|extra|more|less|discount|part|half|all|qofa|dirqama|hin\p{L}*|malee|solo|sólo|tengo que|hay que|obligat\p{L}*|sin|regalo|dois|faut|seulement|uniquement|sans|cadeau|tenho|só|apenas|sem|presente|muss|müssen|nur|ohne|geschenk\p{L}*)(?!\p{L})|ብቻ|ግዴታ|የግድ|አለብኝ|ያለ|ስጦታ|ዶላር|فقط|يجب|لازم|بدون|هدية|دولار/iu;
export function sayPay(p, lang, question, yes) {
  const t = SAY[lang], name = (k, no) => { const m = METHODS.find(([x]) => x === k); return no ? REFUSED[k]?.[lang] : m[2][lang] || m[3]; };
  const y = p.yes.map((k) => name(k)), n = p.no.map((k) => name(k, true)); if ([...y, ...n].some((x) => !x)) return '';
  const ways = ASKED_WAY.filter(([, re]) => re.test(question)).map(([k]) => k), one = ways.length === 1 ? ways[0] : '', says = [y.length && t.pay(y), n.length && t.nopay(n)].filter(Boolean);
  // The deciding sentence first.
  if (one && p.no.includes(one)) says.reverse();
  const sure = (x) => (yes === undefined || yes === x) && !MUST.test(question), first = one && p.no.includes(one) && sure('no') ? t.no : one && !p.no.includes(one) && p.yes.includes(one) && sure('yes') ? t.yes : '';
  return `${first ? `${first}${lang === 'am' ? '።' : '.'} ` : ''}${says.map((x) => x.replace(/^\p{Ll}/u, (y) => y.toUpperCase())).join(' ')}`;
}

// ---- A phone number, when it is the only one and nothing is said about when or for what to use it
// A number for messages is no number to call.
const CHAT = /whats ?app|telegram|viber|imo|sms|\btext\b|\bwrite\b|message|ዋትስአፕ|ቴሌግራም|መልእክት|መልዕክት|ይጻፉ|ይፃፉ|barreess/iu, TALK = /\bcall|phone|\btel\b|mobile|ስልክ|ደውሉ|bilbil/iu;
const PHONE = /(?<![\d.,:])(?:\+\s?\d|0\d)(?:[\s().-]{0,2}\d){6,}(?!\d)/g;
const CALL = /(?<![\p{L}\p{M}])(?:call|us|on|phone|telephone|tel|mobile|number|our|is|at|or|and|write|to|email|e-mail|mail|website|web|site|contact|reach|you|can|the|shop|whatsapp|telegram|ስልክ|ስልካችን|ቁጥር|ቁጥራችን|ነው|ይደውሉ|ይደውሉልን|በ|እና|ወይም|ኢሜይል|አድራሻ|bilbil\p{L}*|lakkoofs\p{L}*|keenya|dha|nuuf|irratti|yookaan|fi|quunnam\p{L}*)(?![\p{L}\p{M}])/giu;
export function phoneOf(f) {
  const all = f.body.match(PHONE) || []; if (all.length !== 1 || (CHAT.test(f.body) && !TALK.test(f.body))) return '';
  const rest = `${/[?？፧؟]/.test(f.topic) ? '' : f.topic} ${f.body}`.replace(PHONE, ' ').replace(/\S+@\S+|(?:https?:\/\/|www\.)\S+|(?<!\p{L})@\w+|(?<!\p{L})[\w-]+\.[a-z]{2,}\S*/giu, ' ').replace(CALL, ' ');
  return /[\p{L}\d]{2}/u.test(rest) ? '' : all[0].trim();
}

// ---- One price for one thing with a name that plain code can say in the visitor's language
const MONEY = '(\\d[\\d,]*(?:\\.\\d{1,2})?) birr', PRICE = [new RegExp(`^(?:the |a |an |our |one )?([\\p{L}\\d][\\p{L}\\d' -]{1,40}?) (?:is|are|costs?) ${MONEY}$`, 'iu'), new RegExp('^(?:የ)?([\\p{L}\\d][\\p{L}\\d -]{1,40}?)(?: ዋጋ| ዋጋው)? (\\d[\\d,]*(?:\\.\\d{1,2})?) ብር ነው$', 'u'), new RegExp("^(?:gatiin )?([\\p{L}\\d][\\p{L}\\d' -]{1,40}?) (?:qarshii|birrii) (\\d[\\d,]*(?:\\.\\d{1,2})?) (?:dha|ti)$", 'iu')];
const bareWord = (w) => w.replace(/\*$/, ''), IN = { en: /^[a-z]/i, am: /^[\u1200-\u135a]/, om: /^[a-z]/i };
// The name in another language, from the dictionary of goods, when exactly one line holds it.
export function nameIn(name, lang, question = '') {
  const low = name.toLowerCase(), at = SAME.filter((l) => l.some((w) => bareWord(w).toLowerCase() === low)); if (at.length !== 1) return '';
  const l = at[0], am = l.findLastIndex((w) => IN.am.test(w)), mine = lang === 'en' ? l.slice(0, l.findIndex((w) => IN.am.test(w))) : lang === 'am' ? l.filter((w) => IN.am.test(w)) : lang === 'om' ? l.slice(am + 1) : [];
  // The visitor's own word for it goes first.
  return (mine.map(bareWord).find((w) => question.toLowerCase().includes(w.toLowerCase())) || bareWord(mine[0] || '')).trim();
}
export function priceOf(f) {
  const s = f.body.split(/[.።!]+(?:\s+|$)/u).filter(Boolean); if (s.length !== 1) return null;
  for (const re of PRICE) { const m = re.exec(s[0].trim()); if (m) return { name: m[1].trim(), price: Number(m[2].replace(/,/g, '')) }; }
  return null;
}

// ---- The owner's own sentences
const LONGEST = 420;
export const langOfText = (s) => { const w = script(s); return w === 'ethiopic' ? 'am' : w === 'arabic' ? 'ar' : guessLang(s); };
// A short English sentence shows its language only by its small words. Without one of them, it is not taken for English.
const EN = /(?<![\p{L}\p{M}])(?:the|is|are|we|you|your|our|it|and|or|for|with|from|to|of|in|on|at|per|not|no|do|can|have|has|costs?|open|closed|free|shop|days?|hours?|each|only|yes|by|sold|call|near|next|floor|street)(?![\p{L}\p{M}])/iu;
const isIn = (s, lang) => { const l = langOfText(s); return l === lang || (!l && lang === 'en' && script(s) === 'latin' && EN.test(s)); };
// Amharic says no with a small word in front and an ending: አንቀበልም, አናደርስም, አያስፈልግም, አልተካተተም.
const NO_AM = '(?<![\\p{L}\\p{M}])(?:እንደማ|ስለማ|የማ|ማ)?አ[ነ-ኗየ-ዯለ-ሏተ-ቷ][\\p{L}\\p{M}]{1,10}ም';
const NOT = new RegExp(/(?<![\p{L}\p{M}])(?:not|no|never|cannot|can't|don't|doesn't|won't|miti|hin\p{L}*|nicht|kein\p{L}*|pas|aucun\p{L}*|não|nunca|only|if|unless|when|within|before|after|until|over|above|under|at least|up to|must|need\p{L}*|requir\p{L}*|depends?|but|however|minimum|maximum|first|advance|deposit|please|half|bring|show|book\p{L}*|tax\p{L}*|vat|fees?|charge\p{L}*|added|add|extra|double\p{L}*|twice|triple|everything|everyone|all|every|have to|has to|along|refus\p{L}*|reject\p{L}*|forbid\p{L}*|forbidden|prohibit\p{L}*|ban|banned|exclud\p{L}*|against|away|dursaa|gibira|dabalata\p{L}*|hunda\p{L}*|dacha\p{L}*|didna|dhorkaa|qofa|yoo|malee|garuu|hanga|si|solo|sólo|salvo|sauf|seulement|se|só|apenas|wenn|nur|außer)(?![\p{L}\p{M}])|ብቻ|በስተቀር|ከሆነ|ግን|በቅድሚያ|ቅድሚያ|ግማሽ|በላይ|በታች|እስከ|ታክስ|ቫት|ግብር|ተጨማሪ|ይጨመር|እጥፍ|ሁሉ|ክልክል|አለበት|አለብ|የለ|فقط|إلا|إذا|لا |ليس|لم |لن |غير|ممنوع|نرفض|ضريبة|إضاف|كل /iu.source + '|' + NO_AM, 'iu');
const HANGS = /^(?:it|they|both|this|that|these|those|there|each|all|the (?:first|second|other|rest)|its|their|he|she|half|እሱ|እሷ|ሁለቱም|ይህ|እነዚህ|inni|isheen|isaan|lamaanuu|kun|sun|él|ella|ambos|il|elle|ils|elles|les deux|ele|ela|er|sie|es|beide|dies\p{L}*)(?!\p{L})/iu;
const told = (s) => s.split(/(?<=[.!።؟?])\s+(?=[\p{Lu}\p{Lo}\d"'“(])|\n+/u).map((x) => x.trim()).filter(Boolean);
// The words of a question that say what it is about. The words for asking are no part of it.
const ASKING = new Set('how much many what which when where who why does did you your can could would will have has had there any some the and are for with get got need want like please price prices cost costs pay long take takes tell about know give from this that these those them they its his her our out all not now just only also buy sell offer offers open close closed much money birr hello hi hey dear sir madam okay ok thanks thank more less good is it do my me we us to of in on at by or if be an a i u r ur pls plz ነው ነው? ስንት ምን የት መቼ እንዴት አለ አላችሁ አለህ ብር ዋጋ ዋጋው ይቻላል እችላለሁ እና ወይም ናቸው ያስፈልጋል እባክዎ ሰላም meeqa maal eessa yoom akkam jira jiraa gatii gatiin dha qabdu qabduu ni kan fi nan maaloo'.split(' '));
const asksFor = (q) => [...new Set((q.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\d]+(?:['’][\p{L}]+)?/gu) || []).filter((w) => (w.length > 2 || /\d/.test(w)) && !ASKING.has(w)))];
// The dictionary of goods knows "honey", "ማር" and "damma" as one thing.
const known = new Map(), asThing = (w) => { let x = known.get(w); if (!x) { if (known.size > 20000) known.clear(); known.set(w, (x = words(w)[0] || { k: w })); } return x; };
const like = (a, b) => a === b || same(asThing(a), asThing(b)) || (Math.min(a.length, b.length) > 3 && a.slice(0, Math.max(4, Math.min(a.length, b.length) - 2)) === b.slice(0, Math.max(4, Math.min(a.length, b.length) - 2)));
const ELSE = /(?<![\p{L}\p{M}])(?:other\p{L}*|others|otherwise|else|rest|instead|besides|extra|more|biraa|kaan|hafe|otr\p{L}*|autres?|outr\p{L}*|ander\p{L}*)(?![\p{L}\p{M}])|ሌላ|ሌሎች|የቀረ|ተጨማሪ|أخرى/iu;
// A sentence may be left out only when it speaks of something else than the question for certain: every word of the question that says what it is about stands
// in the fact, this sentence holds none of those that tell the sentences apart, and it holds no condition and no "other". All else stays, so that no
// condition, exception or limit is ever cut off.
export function ofFact(f, question) {
  const all = told(f.body); if (all.length < 2) return all;
  const q = asksFor(question), of = all.map((s) => (s.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\d]+(?:['’][\p{L}]+)?/gu) || [])), top = f.topic.toLowerCase().match(/[\p{L}\p{M}\d]+/gu) || [];
  const hits = q.map((w) => of.map((ws) => ws.some((x) => like(w, x))));
  if (!q.length || hits.some((h, i) => !h.includes(true) && !top.some((x) => like(q[i], x)))) return all;
  const apart = hits.filter((h) => h.includes(true) && h.includes(false)); if (!apart.length) return all;
  // What is left out has to name a thing of its own, as "Honey is 350 birr" does. "On Fridays everything costs double" belongs to all of it.
  const own = (s) => words(s).some((w) => thing(w) && !words(question).some((x) => same(x, w))) && !DAYS.some((d) => d.test(s)) && !/%|percent|ፐርሰንት|በመቶ|dhibbantaa/iu.test(s);
  const keep = all.map((s, i) => apart.some((h) => h[i]) || !own(s) || NOT.test(s) || EXCEPT.test(s) || SOLD.test(s) || SHUT.test(s) || ELSE.test(s) || FREE.test(s));
  // "It is made by hand" goes with the sentence before it, and "Both are new" with all of them.
  for (let i = 0; i < all.length; i++) if (HANGS.test(all[i])) { if (BOTH.test(all[i])) { if (keep[i]) return all; keep[i] = !keep.slice(0, i).includes(false); } else keep[i] = i > 0 ? keep[i - 1] || keep[i] : true; if (keep[i] && i > 0) keep[i - 1] = true; }
  return all.filter((_, i) => keep[i]);
}
const BOTH = /^(?:both|these|those|they|all|each|ሁለቱም|እነዚህ|lamaanuu|ambos|les deux|beide)/iu, FREE = /(?<!\p{L})(?:free|gratis|gratuit\p{L}*|kostenlos|bilisa\p{L}*|tola)(?!\p{L})|ነፃ|ነጻ|مجان/iu;
// "Free over 3,000 birr" and somebody who spends 4,000: which side holds is for the AI to say, in its own words.
const LIMIT = /(?:over|above|under|below|within|up to|from|at least|more than|less than|minimum|maximum|or more|and up|older|younger|after|before|until|በላይ|በታች|እስከ|ከ|ውስጥ|olii?f?|gadi|hanga|keessatti|más de|plus de|mehr als|über|unter|bis|até|mais de)/iu;
const numbersIn = (x) => (x.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []), takesSides = (question, body) => { const have = numbersIn(body); return have.length > 0 && LIMIT.test(body) && numbersIn(question).some((n) => !have.includes(n)); };
// A fact such as "Bole, next to the bank" is no sentence. Its subject stands in front of it.
const VERB = /(?<![\p{L}\p{M}])(?:is|are|was|were|has|have|can|do|does|will|costs?|takes?|open|closed|accept|deliver|sell|repair|give|make|offer|need|must|call|pay|come|ask|start\p{L}*|dha|dhaa|ti|jira|jirra|qabna|qaba|danda\p{L}*|es|son|está\p{L}*|est|sont|é|são|ist|sind|kostet|cuesta|coûte|custa)(?![\p{L}\p{M}])|(?:ነው|ናቸው|ነን|አለ|አለን|አሉ|ይቻላል|ላል|ላለን|ላሉ|ም|ናል|ቋል|ታል|ባል)(?![\p{L}\p{M}])/iu;
// "Yes" or "no" stands first when somebody asked that, but only where plain code sees it in the owner's sentence too: a "no" beside a sentence that denies
// something, and a "yes" beside one without any condition, that names all that the question names.
const DENIES = new RegExp(/(?<![\p{L}\p{M}])(?:not|no|never|cannot|can't|don't|doesn't|won't|miti|hin\p{L}*|nicht|kein\p{L}*|pas|aucun\p{L}*|não|nunca)(?![\p{L}\p{M}])|የለ|ليس|لا |غير/iu.source + '|' + NO_AM, 'iu');
// Each word that says what the question is about stands in the owner's sentence too: "outside", "free" and "blue" are easily overlooked.
const names = (question, text) => { const of = (text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\d]+(?:['’][\p{L}]+)?/gu) || []); return new RegExp(FREELY, 'iu').test(question) <= new RegExp(FREELY, 'iu').test(text) && asksFor(question).every((w) => of.some((x) => like(w, x))); };
export function yesOrNo(said, text, question, lang) {
  const t = SAY[lang], first = told(text)[0] || '', put = (w) => `${w}${lang === 'am' ? '።' : '.'} ${text}`;
  if (said === 'no' && told(text).length === 1 && (DENIES.test(first) || SOLD.test(first)) && !EXCEPT.test(first) && !/(?<!\p{L})(?:if|unless|only|without|yoo|qofa|malee|si|wenn|se)(?!\p{L})|ከሆነ|ብቻ|ያለ/iu.test(first)) return put(t.no);
  if (said === 'yes' && !NOT.test(text) && !EXCEPT.test(text) && !SOLD.test(text) && !SHUT.test(text) && !/\d/.test(question) && !PART.test(question) && !MUST.test(question) && !leftOut(question, text) && names(question, text)) return put(t.yes);
  return text;
}
export function quoteOf(f, question) {
  if (takesSides(question, f.body)) return '';
  const s = ofFact(f, question).join(' ').trim(); if (!s) return '';
  const end = /[.!?።؟]$/.test(s) ? s : `${s}${script(s) === 'ethiopic' ? '።' : '.'}`;
  if (VERB.test(s) || /^(?:we|you|it|they|there|our|your|the|all|every|please|no|yes)\s/iu.test(s) || /[?？፧؟]/.test(f.topic) || !f.topic) return end;
  return `${f.topic}: ${end}`;
}

// ---- One answer
const dayAsked = (q) => { const d = DAYS.flatMap((re, i) => (re.test(q) ? [i] : [])); return d.length === 1 && !/\d|holiday|በዓል|ayyaan/iu.test(q) ? d[0] : -1; };
// `kindOf` gives the product behind a fact, or null. Returns a list of ways to say it, the best first: [{ way, text }]. None of them has been checked yet.
export function exact({ facts, ids, about, yes = '', question, lang, kindOf = () => null, currency = '' }) {
  const used = ids.map((id) => facts.find((f) => f.id === id)).filter(Boolean), t = SAY[lang]; if (!used.length || used.length > 3 || !t || used.some((f) => f.open)) return [];
  const byCode = (f) => {
    const k = kindOf(f.id);
    if (k) {
      // "The price is for rent", "second-hand, without a charger": plain code can't tell what matters in the owner's words about it, so all of them go out, or none.
      if (k.about && !isIn(k.about, lang)) return '';
      const more = k.about ? ` ${k.about}${/[.!?።]$/.test(k.about) ? '' : lang === 'am' ? '።' : '.'}` : '';
      if (about !== 'price' && about !== 'stock' && !more) return '';
      const name = k.name, price = k.price === null ? '' : showPrice(k.price, currency, lang) + (unitOf(k.unit) ? t.per(k.unit) : '');
      if (!k.stock) return t.gone(name) + (about === 'price' && price ? ` ${t.price(name, price)}` : '') + more;
      return about === 'price' ? (price ? t.price(name, price) + more : '') : yes !== 'yes' || MUST.test(question) || SOLD.test(question) || leftOut(question, `${name} ${k.about || ''}`) ? '' : `${t.yes}${COMMA[lang] || ','} ${lang === 'de' ? 'wir haben' + t.have(name).slice(9) : t.have(name)[0].toLowerCase() + t.have(name).slice(1)}`.replace(new RegExp(`(?<=[,፣] )${name[0].toLowerCase()}(?=${name.slice(1, 4).replace(/[^\p{L}]/gu, '.')})`, 'u'), name[0]) + (price ? ` ${t.price(name, price)}` : '') + more;
    }
    if (about === 'hours' || about === 'open_on_day') { const w = weekOf(f); if (w) return sayWeek(w, lang, about === 'open_on_day' && used.length === 1 ? dayAsked(question) : -1, question, yes); }
    if (about === 'payment') { const p = payOf(f); if (p) return sayPay(p, lang, question, yes); }
    if (about === 'phone') { const n = phoneOf(f); if (n) return t.phone(n); }
    if (about === 'price' && !isIn(f.body, lang)) { const p = priceOf(f), name = p && nameIn(p.name, lang, question); if (name) return t.price(lang === 'en' ? name[0].toUpperCase() + name.slice(1) : name, showPrice(p.price * 100, 'ETB', lang)); }
    return '';
  };
  const byOwner = (f) => (!kindOf(f.id) && isIn(f.body, lang) ? quoteOf(f, question) : '');
  const out = [], put = (way, parts) => { if (parts.some((x) => !x)) return; const text = [...new Set(parts)].join(' '); if (text.length <= LONGEST) out.push({ way, text }); };
  const code = used.map(byCode), own = used.map(byOwner);
  put('code', code);
  // One fact by code and another in the owner's words, when a question needs both.
  if (used.length > 1 && !out.length) put(code.some(Boolean) ? 'code' : 'quote', code.map((x, i) => x || own[i]));
  if (own.length === 1 && own[0]) { const more = yesOrNo(yes, own[0], question, lang); if (more !== own[0]) put('quote', [more]); }
  put('quote', own);
  return out.filter((x, i) => out.findIndex((y) => y.text === x.text) === i);
}
