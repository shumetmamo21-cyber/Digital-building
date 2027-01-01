// Yes for no, and no for yes: "Yes, you can pay by card", where the fact says that the shop takes no cards. No number is wrong in such an answer, so the
// other checks see nothing. This is plain code for the questions that every shop gets and that have only two answers: ways to pay, money back, animals, a
// prescription, breakfast, where the shop delivers, whether something is sold out, and whether it is open on a day, a holiday or in a break. It says no only
// when all facts that speak of the thing say one thing without a condition, and the answer says the other. All else is left to the two looks of the AI.
import { once } from './once.js';
import { ALL_WEEK, DAYS, EXCEPT, inPortuguese, OPEN, SHUT, SHUTS, SPAN, week } from './claims.js';
import { moreThanHours, sentences, tellsHours, weekIn } from './hours.js';
import { oneMark, plainDigits } from './digits.js';
import { placesIn as named } from './places.js';
import { SOLD } from './sold.js';
import { same, words } from './whose.js';

const W = '(?<![\\p{L}\\p{M}])', E = '(?![\\p{L}\\p{M}])', re = (s) => new RegExp(s, 'iu');
// Afaan Oromo writes Bole in two ways.
const placesIn = (s) => named(s.replace(/(?<!\p{L})bolee/giu, 'Boolee'));
// "No" in each language. "አይስክሬም" is ice cream, "አልጋም" is a bed too, and "አንድም" is one of them.
const NOT = re(`${W}(?:not|no|never|cannot|can't|don't|doesn't|isn't|aren't|won't|unable|miti|hin\\p{L}*|nicht|kein\\p{L}*|pas|aucun\\p{L}*|não|nunca|nem|n'[\\p{L}]+|ليس|ليست|لا|غير|لن)${E}|${W}no${E}|የለ[ምንውበ]|የላ[ቸት]|${W}(?!አይስክሬም|አልጋ|አልበም|አንድ|አንዳ|አልኮል|አንተም|አይብ|አናናስ|አያት|አላማ|አታክልት|አላስፈላጊ)አ[ንይልትናያላታ][\\p{L}\\p{M}]{1,9}ም${E}`);
const IF = re(`${W}(?:if|unless|except|when|only|just|until|within|after|over|above|under|depends?|sometimes|most|some|instead|rather|yoo|qofa|malee|booda|osoo|hanga|gari|tokko tokko|si|solo|sólo|salvo|cuando|sauf|seulement|quand|se|só|apenas|quando|exceto|wenn|nur|außer|statt)${E}|ብቻ|በስተቀር|ካል|ከሆነ|ፋንታ|ይልቅ|አንዳንድ|ውጭ|ውጪ|إذا|فقط|إلا|بعد`);
const NEED = re(`${W}(?:need\\p{L}*|must|have to|has to|requir\\p{L}*|necessary|barbaachis\\p{L}*|necesit\\p{L}*|necesari\\p{L}*|hace falta|nécessaire\\p{L}*|besoin|faut|obligatoire|precis\\p{L}*|necessári\\p{L}*|obrigatóri\\p{L}*|brauch\\p{L}*|nötig|erforderlich|notwendig)${E}|ያስፈልጋ|አያስፈልግ|ያስፈልግ|ግዴታ|يلزم|تحتاج|ضروري|مطلوب|يحتاج`);
// The small sentences of a text, each without its question. "Lakki," and "አዎ፣" stand alone, so they say nothing about the rest.
const CUT = /\n+|[.!።;:፤፣,،؛()]+(?:\s|$)|\s(?:but|so|because|since|while|garuu|kanaaf|sababiin|pero|porque|así que|mais|car|donc|mas|então|aber|denn|weil|also|لكن|ولكن|لأن)\s|\s(?:ግን|ነገር ግን|ስለዚህ|ስለዚህም)\s/iu;
const pieces = (s) => s.replace(/[^.!?።؟\n]*[?？؟፧]/gu, '\n').split(CUT).map((x) => (x || '').trim()).filter(Boolean);
const tidy = (s) => inPortuguese(plainDigits(oneMark(String(s || '')))).replace(/(?:no|not a) problem|no worries|ችግር የለም|rakkoon hin jiru/giu, ' '), tidied = once(tidy);

const PAY_VERB = re(`${W}(?:accept\\p{L}*|take|takes|taking|pay\\p{L}*|use|possible|welcome|fudha\\p{L}*|fudhann?\\p{L}*|kaffal\\p{L}*|danda'\\p{L}*|acept\\p{L}*|pagar|paga|puede\\p{L}*|payer|payez|prenons|prend|aceit\\p{L}*|pode\\p{L}*|nehmen|akzeptier\\p{L}*|\\p{L}*zahlen|möglich)${E}|ቀበል|ቀበላ|ክፈል|ከፈል|ከፍል|ክፈሉ|ይቻላ|ይቻል|نقبل|يقبل|الدفع|تدفع|ندفع|ادفع`), PAY_TOPIC = re(`${W}(?:pay\\p{L}*|kaffal\\p{L}*|pago\\p{L}*|paiement|pagament\\p{L}*|zahlung\\p{L}*)${E}|ክፍያ|الدفع`);
// Each way to pay: its words, and whether an answer may name it only when a fact does.
const WAYS = [
  ['cards', `${W}(?<!(?:business|gift|sim|memory|sd|id|identity|membership|library|greeting|invitation|birthday|wedding|wifi|wi-fi|loyalty|student) )(?:(?:credit|debit|bank|atm|visa) )?cards?${E}|${W}(?:visa|mastercard|kaardii(?!\\s+(?:hojii|eenyummaa|miseens\\p{L}*|cidhaa|afeerraa))\\p{L}*|kaardiin|tarjetas?|cartes? (?:bancaires?|de crédit|bleue)|par carte|carte(?! (?:de visite|cadeau|d'identité|sim|postale|de fidélité))|cartão|cartões|kreditkarten?|karten?|ec-karte)${E}|(?<!ቢዝነስ |መታወቂያ |ሲም |የጥሪ |የሠርግ |የልደት )(?<![\\p{L}]{3})ካርድ|ቪዛ|بطاق|فيزا`, true],
  ['telebirr', `${W}tele ?birr\\p{L}*${E}|ቴሌ ?ብር|تيليبر|تيلي ?بر|تلي ?بر`, true],
  ['cash', `${W}(?:cash|callaa\\p{L}*|harkaan|efectivo|espèces|liquide|dinheiro|bargeld|bar)${E}|ጥሬ ?ገንዘብ|በጥሬ|نقد|كاش`, false],
  ['dollars', `${W}(?:(?:us )?dollars?|usd|doolaar\\p{L}*|dólar\\p{L}*)${E}|ዶላር|دولار`, true],
].map(([name, s, listed]) => ({ name, is: re(s), listed }));
// What the small sentences of a text say about a thing: yes, no, or that there is a condition. "We take cash, not cards" has one of each.
// "We do not take cards or dollars" says no to both. In "cash and not cards" the no belongs to one of them.
const oneList = (p) => { const at = WAYS.flatMap((w) => { const m = w.is.exec(p); return m ? [[m.index, m.index + m[0].length]] : []; }).sort((a, b) => a[0] - b[0]); return at.every(([a], i) => !i || /^[\p{L}]{0,4}[\s,/]*(?:(?:or|and|nor|ወይም|እና|yookaan|yookiin|ykn|fi|ni|y|o|et|ou|e|oder|und|أو|و)\s*)?(?:by |in |us |with |በ|የ)?$/iu.test(p.slice(at[i - 1][1], a))); };
function paid(text, way, fact) {
  const out = []; let topic = false;
  if (fact) topic = PAY_TOPIC.test(text.split('\n')[0]);
  for (const p of pieces(text)) {
    if (!way.is.test(p) || (NEED.test(p) && !PAY_VERB.test(p.replace(NEED, ' ')))) continue;
    const no = NOT.test(p), bare = new RegExp(`^(?:and |or )?(?:no|not|kein\\p{L}*|pas de|não|sin)\\s+(?:${way.is.source})`, 'iu').test(p);
    if (!PAY_VERB.test(p) && !bare && !(topic && !no)) continue;
    if (EXCEPT.test(p) || (no && !oneList(p))) { out.push('?'); continue; }
    // "Telebirr only" says yes to telebirr. Any other condition leaves it open.
    out.push(IF.test(p.replace(/(?<!\p{L})(?:only|just|qofa|solo|sólo|seulement|só|apenas|nur)(?!\p{L})|ብቻ|فقط/giu, ' ')) || (no && IF.test(p)) ? '?' : no || bare ? 'no' : 'yes');
  }
  return out;
}
function payment(text, facts) {
  const all = facts.join('\n');
  for (const way of WAYS) {
    const said = paid(text, way); if (!said.length) continue;
    const have = facts.flatMap((f) => paid(f, way, true));
    if (way.listed && said.includes('yes') && !way.is.test(all) && PAY_TOPIC.test(all)) return `the facts don't name ${way.name} as a way to pay`;
    if (have.length && !have.includes('?') && new Set(have).size === 1 && said.some((x) => x !== '?' && x !== have[0])) return `the facts say ${have[0]} to paying with ${way.name}`;
  }
  return '';
}
// The other things: { name, is, verb }. A small sentence counts when it holds both.
const THINGS = [
  { name: 'giving money back', is: `${W}(?:money back|refunds?|refund\\p{L}*|maallaq\\p{L}*|reembols\\p{L}*|devolvemos el dinero|devolvemos o dinheiro|rembours\\p{L}*|geld zurück|erstatt\\p{L}*|rückerstatt\\p{L}*)${E}|money\\s(?:\\p{L}+\\s){0,2}back|ገንዘብ|استرداد|نعيد المال|نرد المال`, verb: `${W}(?:refund\\p{L}*|back|deebi\\p{L}*|reembols\\p{L}*|devolv\\p{L}*|rembours\\p{L}*|zurück|\\p{L}*erstatt\\p{L}*)${E}|መልስ|መልሳ|ይመለስ|ይመለሳ|አንመልስ|استرداد|نعيد|نرد` },
  { name: 'animals', is: `${W}(?:pets?|dogs?|cats?|animals?|bineens\\p{L}*|saree\\p{L}*|adurree\\p{L}*|mascotas?|perros?|gatos?|animaux|animal|chiens?|animais|cachorros?|cães|haustiere?|hunde?)${E}|እንስሳ|ውሻ|ድመት|حيوان|كلب|كلاب`, verb: `${W}(?:allow\\p{L}*|welcome|bring\\p{L}*|accept\\p{L}*|permitted|hayyam\\p{L}*|fiduu\\p{L}*|fid\\p{L}*|permit\\p{L}*|admit\\p{L}*|trae\\p{L}*|aceit\\p{L}*|accept\\p{L}*|autoris\\p{L}*|admis|erlaubt|willkommen|mitbring\\p{L}*)${E}|ፈቀድ|ፈቀዳ|ይዘው (?:መግባት|መምጣት|መግባትም)|ይዞ መግባት|ማምጣት|ያምጡ|مسموح|يسمح|إحضار|احضار` },
  { name: 'breakfast being part of the price', is: `${W}(?:breakfast|ciree\\p{L}*|desayuno|petit[- ]déjeuner|café da manhã|pequeno-almoço|frühstück)${E}|ቁርስ|الإفطار|الافطار|الفطور`, verb: `${W}(?:includ\\p{L}*|dabalat\\p{L}*|dabalam\\p{L}*|keessa(?:tti)? (?:jir\\p{L}*|qab\\p{L}*|argam\\p{L}*)|inclu\\p{L}*|compris\\p{L}*|incluíd\\p{L}*|inbegriffen|inklusive|enthalten)${E}|ተካት|አልተካተ|ያካት|አያካት|ይጨምራ|አይጨምር|مشمول|يشمل|شامل|متضمن`, without: `${W}(?:without|malee|sin|sans|sem|ohne)${E}|ያለ |بدون` },
].map((t) => ({ ...t, is: re(t.is), verb: re(t.verb), without: t.without && re(t.without) }));
const turn = (t, text) => pieces(text).flatMap((p) => { if (!t.is.test(p)) return []; if (t.without?.test(p)) return [NOT.test(p) ? '?' : 'no']; if (!t.verb.test(p)) return []; return [IF.test(p) || EXCEPT.test(p) ? '?' : NOT.test(p) ? 'no' : 'yes']; });
// The subject "Refund" alone promises nothing. "No refunds" does say something.
const said1 = (f) => { const i = f.indexOf('\n'); return i < 0 || NOT.test(f.slice(0, i)) || !f.slice(i).trim() ? f : f.slice(i + 1); };
// "No prescription is needed" and "you can buy it without one", where the fact says that it needs one.
const PAPER = re(`${W}(?:prescriptions?|ajaj(?:a|ni) (?:doktar\\p{L}*|hakiim\\p{L}*|ogeess\\p{L}*)|waraqaa (?:hakiim\\p{L}*|doktar\\p{L}*)|receta\\p{L}*|ordonnances?|receita\\p{L}*|rezept\\p{L}*)${E}|ማዘዣ|وصف[ةه]`), WITHOUT = re(`${W}(?:without|malee|sin|sans|sem|ohne)${E}|${W}ያለ(?:\\s|ሐ|ሀ|ማ)|بدون|بلا`), OM_PAPER = re(`${W}ajaj(?:a|ni)${E}`);
const paper = (text, known) => pieces(text).flatMap((p) => { if (!PAPER.test(p) && !((known || PAPER.test(text)) && OM_PAPER.test(p))) return []; const not = NOT.test(p.replace(WITHOUT, ' ')); if (WITHOUT.test(p)) return [not ? 'yes' : 'no']; if (NEED.test(p)) return [not ? 'no' : IF.test(p) ? '?' : 'yes']; return /(?<!\p{L})only with(?!\p{L})/iu.test(p) ? ['yes'] : []; });

// "We do not deliver to Bole", where the fact names Bole. And "other areas", where it says that the shop goes nowhere else.
const DELIVER = re(`${W}(?:(?:we|not|don't) come to|deliver\\p{L}*|ship|ships|send|geess\\p{L}*|geeny\\p{L}*|erg(?:n|i|u)\\p{L}*|entreg\\p{L}*|env[ií]\\p{L}*|livr\\p{L}*|envoy\\p{L}*|liefer\\p{L}*)${E}|እናደርሳ|አናደርስ|ናደርስ|ማድረስ|እንልካ|አንልክ|نوصل|توصيل|نرسل`), OTHER = re(`${W}(?:other (?:areas?|towns?|cities|places?)|elsewhere|anywhere else|(?:naannoo|naannolee|iddoo|bakka|magaalaa|magaalota)\\p{L}* biraa\\p{L}*|otras (?:zonas|ciudades)|d'autres (?:villes|quartiers|zones)|outras (?:cidades|zonas|áreas)|andere\\p{L}* (?:städte|orte|gebiete|gegenden))${E}|ሌ(?:ላ|ሎች) (?:አካባቢ|ቦታ|ከተማ|ከተሞች)|مدن أخرى|مناطق أخرى|أماكن أخرى`);
const WHAT = /\d|(?<!\p{L})(?:medicine|food|cake|cakes|furniture|large|heavy|prescription|qorich\p{L}*|sunday|dilbata)(?!\p{L})|መድኃኒት|መድሃኒት|እሁድ/iu;
// "No delivery fee" denies the fee.
const BEYOND = re(`${W}(?:outside|beyond|fuera|en dehors|hors|au-delà|fora|außerhalb|ala|alatti)${E}|خارج`), FEE = re(`${W}(?:fees?|charges?|costs?|extra|kaffaltii\\p{L}*|gatii\\p{L}*|baasii\\p{L}*|coste|cargo|frais|taxa|custo|gebühr\\p{L}*|kosten)${E}|ክፍያ|ዋጋ|رسوم`);
const HERE = re(`${W}(?:we are|we're|located|find us|our (?:shop|store|office|address)|jirra|argamna|argama|estamos|nous sommes|wir sind|ficamos)${E}|ነን|እንገኛ|ይገኛል|አድራሻ|ሱቃችን|نحن في|موقعنا|يقع`);
// "In Bole, Kazanchis and Gerji" is one list, and what is said holds for each place in it.
const oneRow = (s) => s.replace(/[,፣،]\s*(?=([^,፣،.!።\n]*))/gu, (m, next) => (placesIn(next).size && !DELIVER.test(next) && !NOT.test(next) && !HERE.test(next) && !IF.test(next) ? ' and ' : m));
const goes = (text, fact) => pieces(oneRow(text)).flatMap((p) => { if (!DELIVER.test(p) || BEYOND.test(p) || (NOT.test(p) && FEE.test(p)) || (IF.test(p) && !fact)) return []; const no = NOT.test(p), to = [...placesIn(p)].map(String); if (OTHER.test(p)) to.push('other'); if (no && fact && WHAT.test(p)) return to.map((x) => [x, '?']); return IF.test(p.replace(/(?<!\p{L})(?:only|qofa)(?!\p{L})|ብቻ/giu, ' ')) ? to.map((x) => [x, '?']) : to.map((x) => [x, no ? 'no' : 'yes']); });
const goesIn = once((f) => goes(f, true));
function delivery(text, facts) {
  const said = goes(text); if (!said.length) return '';
  const have = facts.flatMap(goesIn);
  return said.some(([p, how]) => { const h = have.filter(([x]) => x === p).map(([, y]) => y); return h.length && !h.includes('?') && new Set(h).size === 1 && h[0] !== how; }) ? 'the facts say the opposite about delivery to that place' : '';
}
// "Yes, we have the power bank", where the fact says that it is sold out.
const HAVE = re(`${W}(?:(?:yes,? )?we (?:do )?have|available|in stock|qabna|ni jira|ni jiru|ni argama\\p{L}*|argachuu dandeess\\p{L}*|hay|tenemos|disponibles?|en stock|nous avons|temos|disponíve(?:l|is)|wir haben|verfügbar|vorrätig|auf lager)${E}|${W}አለ${E}|${W}አለን${E}|አሉ${E}|ይገኛል|ያገኛሉ|متوفر|لدينا|موجود`), LATER = re(`${W}(?:again|soon|back|from|will|until|irraa|deebi\\p{L}*|dhuf\\p{L}*|haaraa|new|arriv\\p{L}*)${E}|ይመጣ|እንደገና|አዲስ|ጀምሮ|سيعود|قريبا`);
const OFTEN = re(`${W}(?:often|sometimes|usually|never|not|if|when|was|were|yoo|yeroo|hin)${E}|ካለቀ|ሲያልቅ`);
function gone(text, facts) {
  if (SOLD.test(text) || !HAVE.test(text)) return '';
  const lost = facts.filter((f) => SOLD.test(f) && !/\d\s*(?:ml|kg|g|l|cm|gb)(?!\p{L})/iu.test(f.split('\n')[0]));
  for (const p of pieces(text)) {
    if (!HAVE.test(p) || NOT.test(p) || LATER.test(p)) continue;
    const said = words(p).filter((w) => w.k[0] !== '#');
    for (const f of lost) {
      // The name of the thing that is sold out is the subject of its fact. When another fact speaks of the same thing, it may be the other one that is there.
      let lone = false, top = words(f.split('\n')[0]).filter((w) => w.k[0] !== '#');
      // "Stock: the atlas is sold out": here the line itself names it.
      const line = f.split(/\n+|[.!።;]+\s/u).find((l) => SOLD.test(l)) || '', lead = OFTEN.test(line) ? [] : words(line.slice(0, SOLD.exec(line)?.index)).filter((w) => w.k[0] !== '#');
      if (lead.length && lead.length < 4 && (!top.length || lead.length > top.length || !top.every((w) => said.some((x) => same(x, w))))) { top = lead; lone = true; }
      if (!top.length || top.length > 4 || f.split('\n').length < 2) continue;
      if (top.every((w) => said.some((x) => same(x, w))) && !facts.some((o) => o !== f && top.every((w) => words(o).some((x) => same(x, w)))) && (lone || !(f.match(/\d[\d,.]*\s*(?:birr|ብር)|qarshii\s*\d/giu)?.length > 1))) return 'it says that something is there which is sold out in the facts';
    }
  }
  return '';
}
// Days and hours. "Sunday 2 PM to 6 PM" holds no word for open, and "we are closed on Sunday" is wrong beside it.
const TIME = '(\\d{1,2}(?::\\d\\d)? ?[AP]\\.?M)', RANGE = new RegExp(`${TIME}\\s*(?:-|–|—|to|until|till|እስከ|hanga|a|à|às|bis|إلى|الى)\\s*${TIME}`, 'giu'), mark = (s) => s.toUpperCase().replace(/[ .]/g, '').replace(/^(\d+)(?=[AP])/, '$1:00');
const ranges = once((text) => pieces(text.replace(/([AP])\.M\./giu, '$1M')).flatMap((p) => { const shut = SHUT.test(p) || SHUTS.test(p), open = OPEN.test(p); return shut === open || NOT.test(p) ? [] : [...p.matchAll(RANGE)].map((m) => [`${mark(m[1])}-${mark(m[2])}`, shut ? 'shut' : 'open']); }));
function days(text, facts) {
  const said = week(text);
  if (said.some((x) => x.size === 1 && x.has('shut'))) {
    const have = week(facts.join('\n')), told = facts.map((f) => sentences(f).filter((s) => tellsHours(s) && !moreThanHours(s) && !EXCEPT.test(s)).join('. ')).filter(Boolean).join('. ');
    const open = told ? weekIn(told).days : [];
    if (said.some((x, d) => x.size === 1 && x.has('shut') && !have[d].size && Array.isArray(open[d]))) return 'the facts give opening hours for that day';
  }
  const mine = ranges(text), theirs = facts.flatMap(ranges);
  return mine.some(([r, how]) => { const h = theirs.filter(([x]) => x === r).map(([, y]) => y); return h.length && !h.includes(how); }) ? 'the facts say open for closed or closed for open in those hours' : '';
}
const FEASTS = ['ገና|(?<!\\p{L})(?:genna|gena|ethiopian christmas|christmas|qillee|navidad|noël|natal|weihnachten)(?!\\p{L})|عيد الميلاد', 'ጥምቀት|(?<!\\p{L})(?:timk[ae]t|epiphany|cuuphaa)(?!\\p{L})', 'ፋሲካ|(?<!\\p{L})(?:fasika|easter|faasikaa|pascua|pâques|páscoa|ostern)(?!\\p{L})', 'መስቀል በዓል|(?<!\\p{L})(?:finding of the true cross|masqalaa|meskel(?! (?:square|flower)))(?!\\p{L})', 'እንቁጣጣሽ|አዲስ ዓመት|(?<!\\p{L})(?:enkutatash|new year\\p{L}*|bara haaraa)(?!\\p{L})', '(?<![\\p{L}\\p{M}])ኢድ|(?<!\\p{L})(?:eid|iid)(?!\\p{L})'].map(re);
const feast = (f, text, fact) => pieces(text.replace(/[()]/g, ' ')).flatMap((p) => { if (!f.test(p) || (/\d\s*(?:AM|PM)/i.test(p) && !(fact && OPEN.test(p) && !SHUT.test(p) && !SHUTS.test(p))) || IF.test(p)) return []; const shut = SHUT.test(p) || SHUTS.test(p), open = OPEN.test(p); return shut === open ? [] : [(shut !== NOT.test(p)) ? 'shut' : 'open']; });
function holidays(text, facts) {
  // "Guyyaa Qillee dukkana dha" says that the day is dark. See src/shut.js for the days of the week.
  if (pieces(text).some((p) => FEASTS.some((f) => f.test(p)) && !SHUT.test(p) && !OPEN.test(p) && /(?<!\p{L})(?:dukkan|gurraach)\p{L}*\s+(?:dha|ta'a)|(?:ጨለማ|ጥቁር) (?:ነው|ነን)/iu.test(p))) return 'it does not say in a clear word whether the shop is open or closed on that holiday';
  for (const f of FEASTS) { if (!f.test(text)) continue; const said = feast(f, text), have = facts.flatMap((x) => (f.test(x) ? feast(f, x, true) : [])); if (said.length && have.length && new Set(have).size === 1 && said.some((x) => x !== have[0])) return 'the facts say something else about that holiday'; }
  return '';
}
// "Only served on Saturday and Sunday", and "every day". Hours are read by src/hours.js, so a sentence with a time in it is left out here.
const ONLY = re(`${W}(?:only|qofa|solo|sólo|solamente|seulement|uniquement|só|somente|apenas|nur)${E}|ብቻ|فقط`), daysOf = (p) => DAYS.flatMap((d, i) => (d.test(p) ? [i] : []));
const BLANK = re(`^(?:every|day|days|daily|all|only|serve[sd]?|open|sell|make|available|qofa|guyyaa|guyyoota|hunda|hundaa?|dhiyaat\\p{L}*|dhiyees\\p{L}*|የሚ\\p{L}+|ይቀርባል|ብቻ|በየቀኑ)$`);
// "Saturday and Sunday" and "Monday to Friday" stay in one piece.
const lines = (s) => s.replace(/[^.!?።؟\n]*[?？؟፧]/gu, '\n').split(/\n+|[.!።;፤]+(?:\s|$)/u).filter((p) => p && !/\d\s*(?:[ap]\.?m)/iu.test(p) && !NOT.test(p) && !SPAN.test(p));
const weekly = once((f) => lines(f.slice(f.indexOf('\n') + 1)).map((p) => ({ p, f })).filter(({ p }) => ALL_WEEK.test(p) || (ONLY.test(p) && daysOf(p).length)));
function served(text, facts) {
  const every0 = facts.flatMap(weekly);
  if (!every0.length) return '';
  for (const p of lines(text)) {
    // With several facts, only those count that speak of the same thing.
    const mine = words(p).filter((w) => w.k[0] !== '#' && !daysOf(w.w).length && !BLANK.test(w.w)), told = every0.filter(({ p: q, f }) => facts.length < 2 || words(`${f.slice(0, f.indexOf('\n'))} ${q}`).some((x) => !BLANK.test(x.w) && mine.some((w) => same(x, w))));
    if (!told.length) continue;
    const every = told.filter(({ p }) => ALL_WEEK.test(p) && !EXCEPT.test(p)), some = told.filter(({ p }) => !ALL_WEEK.test(p)), have = new Set(some.flatMap(({ p }) => daysOf(p)));
    const d = daysOf(p);
    if (some.length && !every.length && !EXCEPT.test(p) && (ALL_WEEK.test(p) || (d.length && !d.some((x) => have.has(x))))) return 'the facts name other days for it';
    if (every.length && !some.length && ONLY.test(p) && d.length) return 'the facts say that it is so every day';
  }
  return '';
}
// "On the third floor", where the facts say the second. Digits are read elsewhere, and words for them are read here.
const FLOORS = [['ground', 'lafaa', 'ምድር', 'baja', 'chaussée', 'térreo', 'erdgeschoss', 'الأرضي'], ['first', '1st', 'tokkoffaa', 'duraa', 'አንደኛ', 'የመጀመሪያ', 'primer', 'primera', 'primero', 'premier', 'première', 'primeiro', 'ersten', 'الأول'], ['second', 'lammaffaa', 'lammaffaarra', 'ሁለተኛ', 'segundo', 'segunda', 'deuxième', 'zweiten', 'الثاني'], ['third', 'sadaffaa', 'sadeeffaa', 'ሦስተኛ', 'ሶስተኛ', 'tercer', 'tercera', 'troisième', 'terceiro', 'dritten', 'الثالث'], ['fourth', 'afraffaa', 'afuraffaa', 'አራተኛ', 'cuarto', 'cuarta', 'quatrième', 'quarto', 'vierten', 'الرابع'], ['fifth', 'shanaffaa', 'አምስተኛ', 'quinto', 'quinta', 'cinquième', 'fünften', 'الخامس'], ['sixth', 'jahaffaa', "ja'affaa", 'ስድስተኛ', 'sexto', 'sixième', 'sechsten', 'السادس'], ['seventh', 'torbaffaa', 'ሰባተኛ', 'séptimo', 'septième', 'sétimo', 'siebten', 'السابع']];
const FLOOR = '(?:floor|darbii|darbiin|abbaa darbii|ፎቅ|piso|planta|étage|andar|stock|stockwerk|etage|طابق|الطابق|الدور)', FLOOR_WORD = new RegExp(`(?:^|[^\\p{L}])(?:በ|ከ|የ)?(${FLOORS.flat().join('|')})\\s+${FLOOR}|${FLOOR}\\s+(${FLOORS.flat().join('|')})(?!\\p{L})`, 'giu'), FLOOR_DIGIT = new RegExp(`(?<!\\d)(\\d{1,2})\\s*(?:st|nd|rd|th|ኛ|er|e|º|ª|°|\\.|ème|o|a)?\\s+${FLOOR}|${FLOOR}\\s+(\\d{1,2})(?!\\d)`, 'giu');
const floors = (s) => [...[...s.matchAll(FLOOR_WORD)].map((m) => FLOORS.findIndex((l) => l.includes((m[1] || m[2]).toLowerCase()))), ...[...s.matchAll(FLOOR_DIGIT)].map((m) => Number(m[1] || m[2]))];
const floorsIn = once(floors);
const floor = (text, facts) => { const have = facts.flatMap(floorsIn), said = have.length ? floors(text) : []; return said.some((n) => !have.includes(n)) ? 'the facts name another floor' : ''; };
// "We are in Bole", where the facts say Piassa and never name Bole, and nobody asked about it.
// Which places each fact names. It is remembered, because it takes a moment and the facts are the same for each question.
const NAMED = new Map();
const namedIn = (f) => { let p = NAMED.get(f); if (!p) { if (NAMED.size > 5000) NAMED.clear(); NAMED.set(f, p = placesIn(f)); } return p; };
function elsewhere(text, all, asked) {
  // A shop can have 800 facts, so they are only read when the answer does say that the shop is somewhere.
  if (!HERE.test(text) || !placesIn(text).size) return '';
  const known = new Set(all.flatMap((f) => [...namedIn(f)])); if (!known.size) return '';
  const mine = placesIn(asked);
  for (const p of text.replace(/[^.!?።؟\n]*[?？؟፧]/gu, '\n').split(/\n+|[.!።]+(?:\s|$)/u)) if (HERE.test(p) && !NOT.test(p) && !DELIVER.test(p) && !/\d{2}/.test(p)) for (const x of placesIn(p)) if (!known.has(x) && !mine.has(x)) return 'it names a place that is not in the facts';
  return '';
}
// "Pay 2,000 birr first": that is no price of the thing.
const NUMBER = '(\\d{1,3}(?:,\\d{3})+|\\d+)', MONEY = '(?:birr|ብር|qarshii|etb)', FIRST = re(`${W}(?:first|deposit\\p{L}*|advance|upfront|up front|down payment|before\\p{L}*|half|rest|remaining|balance|part|dursa\\p{L}*|dura|qabdii|anticipo|adelantado|señal|depósito|resto|acompte|avance|caution|sinal|adiantado|adiantamento|anzahlung|vorher|kaution|zuerst|im voraus)${E}|ቅድሚያ|ቅድመ|ቀድመ|ቀድሞ|አስቀድ|በፊት|መጀመሪያ|ያስያዙ|ማስያዝ|ለመያዝ|በቅድሚያ|ቀሪ|ማስያዣ|ቀብድ|مقدم|عربون|تأمين|مسبق|أولا`);
const PART_FIRST = new RegExp(`(?<!\\p{L})(?:pay|deposit(?: of| is)?)\\s+(?:a deposit of\\s+)?${NUMBER}\\s*${MONEY}(?:\\s+(?:first|in advance|upfront|before\\p{L}*))|(?<!\\p{L})deposit(?: of| is)?\\s+${NUMBER}\\s*${MONEY}|${NUMBER}\\s*ብር\\s+(?:በቅድሚያ|ቅድሚያ|ቀብድ)|(?:ቅድሚያ|ቀብድ)\\S*\\s+${NUMBER}\\s*ብር|qarshii\\s+${NUMBER}\\s+(?:dursaa|dursee|dursee?\\p{L}*)`, 'giu');
const partsIn = once((f) => [...f.matchAll(PART_FIRST)].map((m) => m.slice(1).find(Boolean).replace(/,/g, '')));
function onlyFirst(text, facts, asked) {
  if (FIRST.test(text) || FIRST.test(asked)) return '';
  // What is paid first is read once for each fact: a shop can have 800 of them, and fifty people can ask at the same time.
  const parts = facts.flatMap(partsIn).filter((n) => text.includes(n) || /\d,\d/.test(text)); if (!parts.length) return '';
  const all = facts.join('\n'), count = (s, n) => [...s.matchAll(new RegExp(`(?<![\\d,.])${NUMBER}(?![\\d]|,\\d)`, 'g'))].filter((m) => m[1].replace(/,/g, '') === n).length;
  for (const n of parts) { if (count(text, n) && count(all, n) === 1) return `${n} is only the part that is paid first`; }
  return '';
}
const paperIn = once((f) => paper(f));
// Returns '' or what is turned round. `sources` are the facts that the answer names, each with its subject in the first line.
export function turnedRound(text0, sources, all = sources, asked = '') {
  const text = tidy(text0), facts = sources.map(tidied);
  const pay = payment(text, facts); if (pay) return pay;
  for (const t of THINGS) { const said = turn(t, text.replace(/(?<!\p{L})within \d+ (?:days?|hours?|weeks?)(?!\p{L})/giu, '')); if (!said.length) continue; const have = facts.flatMap((f) => turn(t, said1(f))); if (have.length && !have.includes('?') && new Set(have).size === 1 && said.some((x) => x !== '?' && x !== have[0])) return `the facts say ${have[0]} to ${t.name}`; }
  const have = facts.flatMap(paperIn), said = have.length ? paper(text, true) : []; if (have.length && !have.includes('?') && new Set(have).size === 1 && said.some((x) => x !== '?' && x !== have[0])) return `the facts say ${have[0] === 'yes' ? 'that a prescription is needed' : 'that no prescription is needed'}`;
  return delivery(text, facts) || gone(text, facts) || days(text, facts) || holidays(text, facts) || served(text, facts) || floor(text, facts) || onlyFirst(text, facts, tidy(asked)) || elsewhere(text, all, tidy(asked));
}
