// The words that the AI may use of its own. When it writes in any language but English, plain code looks at every word: it has to stand in the facts, in the
// question, in the shop's names, or here, in a list of everyday words with their meaning. A word that is none of these stops the answer, and the second
// try hears which word it was. "Dukkana" (dark) for closed, and a name that was garbled, are found this way.
// Endings are looked at too, not only how a word begins: "baname" is opened, and "bananii" is nothing.
// The lists are for every shop. Nothing in them is about one question or one shop. Which of them no native speaker has read stands in PLAN.md.
import { oneMark } from './digits.js';
import { MONTHS } from './calendar.js';
import { SAME } from './whose.js';
import { WORDS } from './everyday-words.js';

const LATIN = /^[a-z]/i, ETH = /[\u1200-\u135a]/, esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = (s) => oneMark(s).toLowerCase().normalize('NFKC').replace(/[’ʼ`´]/g, "'").replace(/\u0640|[\u064b-\u0652\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة(?![\p{L}])/gu, 'ه');

// ---- Amharic. A letter is a consonant and a vowel in one sign, and an ending changes the vowel: ሱቅ, ሱቁ, ሱቃችን. So each word is first written as
// consonants and vowels apart. Letters that sound the same are one: ሀ ሐ ኀ, ሰ ሠ, አ ዐ, ጸ ፀ.
const ROWS = 'h l H m S r s x q Q Q Q b v t c H H n N ? k K K K w ? z Z y d D j g G G T C P X X f p'.split(' '), VOWEL = 'euiaE_oW';
const ROW = (c) => ROWS[(c - 0x1200) >> 3] || '';
const cv = (w) => [...w].map((ch) => { const c = ch.codePointAt(0); if (c < 0x1200 || c > 0x135a) return ch; let r = ROW(c), v = VOWEL[c & 7]; r = { H: 'h', S: 's', K: 'k' }[r] || r; if ((r === 'h' || r === '?') && v === 'e') v = 'a'; return r + v; }).join('');
const tokens = (s) => s.split(' ');
// What may follow a noun: the, its, our, your, their, more than one, then the object, "and" and "also". One set for a base that ends in a consonant,
// and one for a base that ends in a vowel.
const TAIL = ['', 'n_', 'm_', 'n_m_', 'na', 'n_na', 's_', 'n_s_'], cross = (a) => a.flatMap((x) => TAIL.map((t) => x + t)), OWNER = ['u', 'W', 'E', 'ac_n_', 'ac_hu', 'ac_ew_', '_wo', '_?_wo', '_h_', '_x_'];
const AFTER_C = new Set(cross(['_', ...OWNER, 'itu', 'itW', 'awi', 'iya', 'oc_', ...OWNER.map((o) => `oc${o}`), 'it_', 'eNa', 'eNaw_', 'eNawa'])), AFTER_V = new Set(cross(['', 'w_', 'wa', 'W', 'yE', 'c_n_', 'c_hu', 'c_ew_', 'wo', '?_wo', 'h_', 'x_', 'yitu', 'yitW', 'yu', 'yW', 'wu', ...['woc', 'yoc'].flatMap((x) => [`${x}_`, ...OWNER.map((o) => x + o)])])), ENDS = new Set([...AFTER_C, ...AFTER_V]);
// Verbs: what stands before the root and after it.
const PRE_V = tokens("? y_ t_ ?_n_ ?_ ?a ?an_ ?ay_ ?at_ ?al_ l_ l_t_ s_ s_n_ s_t_ me mema yemi yem_ yem_n_ yem_t_ yema yema y_e te ?as_ yas_ tas_ ?_n_as_ ?anas_ yete ?_ye ?_yete ka ke kal_ kalte ?ina yal_ yalte bem_ bemi bem_t_ lem_ lemi lem_n_ yete y_te sil_ sile ya ta ?_na ?_nan_ ?anan_ ?aya ?ayan_ ?ata yal bey beme leme keme yeme ?_s_ti ?_n_di b_ b_t_ k_ k_t_ ?_st_ ?_nd_ ?_nd_t_ selem_ s_lem_ s_lemi s_lem_n_ tey_ yay tay ?al kaltes_ s_y_ mas_ yemas_ lemas_ bemas_ kemas_ lema bema kema yema sayi s_ay_ say_ sat_ san_ ?ayt_ ?aytes_ ?anit_ bete lete kete lete yalte ?_yas_ ?_ya ?_nas_ ?anas_ ?_n_te").map((x) => (x === '?' ? '' : x)), END_V = tokens("_ e u a i o E ec_ h_ hu hu_ en_ n_ ew_ w_ wa at_ u_t_ ut_ ew_n_ al_ alu alec_ aleh_ alehu alen_ alacw_ alachu alachuh_ achu achun_ acihu acih_ wo ow_ wot_ utal_ watal_ ewal_ etal_ n_al_ alwo otal_ wotal_ otalwo n_ew_ ew_al_ l_n_ l_wo l_wotal_ l_w_ l_acew_ l_acw_ l_h_ l_h_al_ ul_n_ um_ m_ em_ am_ om_ n_m_ hum_ achum_ wam_ ew_m_ al_m_ enal_ inal_ it_ na ena una ana b_t_ bet_ w_al_ wal_ oal_ ual_ ota otal ot_ oa ec_m_ h_m_ s_ ut_n_ t_n_ t_m_ ew_na ewna n_na un_ wn_ an_ in_ ihu ihun_ ihut_ uh_ un_al_ un_at_ uta ata eta alna al_na alun_ alb_n_ alec_na at_al_ al_ena al_en_ g_ bacew_ bacw_ b_acew_ b_acw_ b_wo l_wo n_n_ s_n_ s_wo b_n_ alb_at_ l_at_ b_at_ l_et_ b_et_ el_n_ el_w_ el_acew_ el_wo el_wotal_ ew_wal_ ewn_ y_e ye ya yo yow_ yu y_ y_al_ yal_ yalu yalen_ yalachu yalec_ y_tal_ yatal_ yotal_ yewal_ yetal_ y_en_ yen_ y_enal_ yenal_ yew_ y_ew_ at_wo at_?_wo at_ac_n_ at_u at_acew_ wo_n_ ot_n_ enat_ inat_").sort((a, b) => b.length - a.length);
const PRES = [...new Set(['', ...PRE_V])].map(esc).join('|'), ENDV = END_V.map(esc).join('|');
const PRES_N = ['be', 'ke', 'le', 'ye', '?_s_ke', 's_le', '?_n_de', 'wede', 'yale', '?_ye', 'beye', 'leye', 'keye', 'ya', 'ba', 'ka', 'la', '?_s_ka', 'kene', 'sile', 'bele', 'yebe', 'yele', 'kebe', 'kele', 'lebe', 'bale'];
// Inside a verb only two vowels change its sense no further: ከፈለ, ይክፈሉ, ከፍለው. With another vowel it is another word: ክፋት is evil.
const root = (r) => { const c = [...r].map(cv); return new RegExp(`^(?:${PRES})${c.slice(0, -1).map((x, i) => `${esc(x[0])}[${/[e_]/.test(x[1]) ? (c.length === 2 && !i ? 'e_a' : 'e_') : 'ou'.includes(x[1]) ? 'ouW' : x[1]}]`).join('')}${esc(c.at(-1)[0])}(?:${ENDV})$`); };
function amharic(list) {
  const nouns = new Set(), whole = new Set(), roots = [];
  for (const [, words] of list) for (const w of words) { if (w[0] === '√') roots.push(root(w.slice(1))); else if (w[0] === '=') whole.add(cv(w.slice(1))); else nouns.add(cv(w)); }
  const longest = Math.max(...[...nouns].map((b) => b.length));
  const asNoun = (w) => {
    for (let i = Math.min(longest, w.length); i > 1; i--) {
      const b = w.slice(0, i), rest = w.slice(i);
      if (nouns.has(b) && !b.endsWith('_') && AFTER_V.has(rest)) return true;
      if (/[^euiaEo_W]$/.test(b) && rest[0] === 'W' && nouns.has(`${b}o`) && AFTER_V.has(rest.slice(1))) return true;
      // The last vowel of the base gives way to the vowel of the ending: ደንበኛ, ደንበኞች.
      if (i > 2 && /[^euiaEo_W]$/.test(b) && ((nouns.has(`${b}_`) && AFTER_C.has(rest)) || (/^oc|^a?c_|^E|^u/.test(rest) && AFTER_C.has(rest) && 'aeiE'.split('').some((v) => nouns.has(b + v))))) return true;
    }
    return false;
  };
  const asWhole = (w) => TAIL.some((t) => w.endsWith(t) && whole.has(w.slice(0, w.length - t.length)));
  // A word that begins with "a" or "i" gives its first letter to the one that is joined in front: ለአገር and ላገር.
  const one = (w) => asWhole(w) || asNoun(w) || roots.some((re) => re.test(w));
  return (word) => { const w = cv(word); if (one(w)) return true; return PRES_N.some((p) => { if (!w.startsWith(p) || w.length < p.length + 4) return false; const r = w.slice(p.length); return asWhole(r) || asNoun(r) || (p.endsWith('a') && asNoun(`?a${r}`)) || (p.endsWith('e') && asNoun(`?_${r}`)); }); };
}

// ---- The languages with Latin letters, and Arabic. "~" leaves the ending open to those of the language, and "+" to those of a verb.
const ENDINGS = {
  om: { '~': "|n|ni|nis|nii|niif|niin|niidha|nidha|nif|f|fi|fis|s|tti|ttis|itti|tiin|titti|ti|ichi|icha|ichaa|ichaaf|ichaan|ichatti|ittii|ittiin|ittis|rra|irraa|irra|dha|dhaa|dhaaf|dhaan|dhas|oota|oonni|oonnis|ootaa|ootaaf|ootaan|oota|ota|otaaf|otni|wwan|wwanii|lee|leen|leef|leewwan|a|aa|aaf|aan|aaniin|as|atti|aatti|i|ii|iif|iin|iidhaan|itii|iitti|u|uu|uuf|uun|un|umti|o|oo|oof|oon|e|ee|een|eef|eetti|eenya|keessan|keenya|ffaa|ffaan|ffaatti|llee|le|'aa|'uu|ta|tuu|tu|taan|taaf|taatti|ttii|aani|anii|anis|aniif|aatii|adha|aadha|iidha|eedha|oodha|uudha", '+': "|a|aa|aaf|aan|na|nu|nna|nnu|nnaan|ne|nee|neerra|ta|tu|tan|taa|tti|te|teetti|tee|tanii|tani|tanu|u|uu|uuf|uudhaan|uun|uudhaaf|uudhaafi|uufi|e|ee|eera|eeraa|eef|i|ii|aniiru|aniiruu|aniiti|an|ani|anii|anis|ame|amee|ameera|ama|aman|amaa|amaniiru|amu|amuu|amti|amte|amteetti|amne|amneerra|amtu|amtuu|amuun|amuuf|amuufi|adhu|adhaa|adhaan|adhe|adheera|achuu|achuuf|achuun|achuudhaan|achuudhaaf|ata|attu|attuu|attan|attanii|attaniittu|anna|annu|annaan|anne|anneerra|atti|atte|atu|atuu|atan|atanii|isa|isaa|isaan|isu|isuu|isuuf|isuun|ise|isee|iseera|ifna|ifne|isna|isnu|ista|istu|istan|istanii|isan|isaniif|siisa|siisuu|siifna|siisna|dha|dhaa|dhu|dhuu|oo|eenya|umsa|umsi|umsaaf|umsaan|na'uu|'aa|'a|'uu|'e|'ee|'eera|'an|'ani|'anii|'na|'ne|'neerra|'ta|'te|'tu|'uuf|'uun|'uudhaan|'amuu|'ama|'ame" },
  es: { '~': '|s|es|a|as|o|os|mente|ito|ita|itos|itas', '+': '|o|a|as|an|amos|imos|ímos|áis|e|es|en|emos|í|i|ió|iera|ieron|ar|er|ir|ado|ada|ados|adas|ido|ida|idos|idas|ando|iendo|yendo|aba|aban|ía|ían|ará|arán|aremos|erá|erán|eremos|irá|irán|iremos|aría|ería|iría|arlo|arla|arlos|arlas|erlo|erla|irlo|irla|arse|erse|irse|arnos|ernos|arle|erle|irle|arles|é|ó|aron|aste|ad|ed|id|elo|ela|enos|anos|ame|enme' },
  fr: { '~': '|s|x|e|es|le|les|ne|nes|ment|ment|te|tes|se|ses', '+': "|e|es|ent|ons|ez|er|ir|re|é|ée|és|ées|i|ie|is|ies|it|u|ue|us|ues|ant|a|as|ais|ait|aient|ai|era|eras|erez|erons|eront|ira|irez|irons|iront|ra|rez|rons|ront|issons|issez|issent|t|s|d|ions|iez|erait|irait|rait" },
  pt: { '~': '|s|es|a|as|o|os|mente|inho|inha|is|ns|m', '+': '|o|a|as|am|amos|e|es|em|emos|i|iu|ar|er|ir|ado|ada|ados|adas|ido|ida|idos|idas|ando|endo|indo|ava|avam|ia|iam|ará|arão|aremos|erá|erão|eremos|irá|irão|iremos|aria|eria|iria|á-lo|á-la|ou|eu|aram|eram|iram|imos|arem|erem|irem|armos|se|ei' },
  de: { '~': '|e|en|er|es|em|n|s|ern|se|sen|innen|in|lich|liche|lichen', '+': '|e|en|t|st|est|et|te|ten|tet|n|end|ende|enden|bar|ung|ungen' },
  ar: { '~': '|ه|ها|هم|هما|كم|ك|نا|ي|ات|ان|ين|ون|تان|تين|ا|اً|ت|تنا|تكم|تها|ته|هن', '+': '|ت|نا|وا|ون|ين|ان|ه|ها|هم|كم|ك|ني|ي|ا|تم|ته|تها|نه|نها|ونه|ونها|هما' },
};
const AR_PRE = '(?:و|ف)?(?:ب|ل|ك|س)?(?:ال|لل)?';
function latin(lang, list) {
  const end = Object.fromEntries(Object.entries(ENDINGS[lang]).map(([k, v]) => [k, new Set(v.split('|'))])), whole = new Set(), open = { '~': new Set(), '+': new Set() };
  for (const [, words] of list) for (const w0 of words) { const w = plain(w0), k = w.at(-1); if (k === '~' || k === '+') open[k].add(w.slice(0, -1)); else whole.add(w); }
  const one = (w) => { if (whole.has(w)) return true; for (let i = w.length; i > 1; i--) { const a = w.slice(0, i), b = w.slice(i); if ((open['~'].has(a) && end['~'].has(b)) || (open['+'].has(a) && end['+'].has(b))) return true; } return false; };
  if (lang === 'ar') { const re = new RegExp(`^${AR_PRE}`); return (w) => one(w) || [w.replace(/^[وف]/, ''), w.replace(/^[وف]?[بلك]/, ''), w.replace(/^[وف]?[بك]?ال/, ''), w.replace(/^[وف]?لل/, ''), w.replace(re, ''), w.replace(/^[وف]?س/, '')].some((x) => x.length > 1 && x !== w && one(x)); }
  // German puts words together: "Lieferpreis". Both parts have to be known.
  if (lang === 'om') return (w) => one(w) || w.split('-').every((x) => one(x) || oromoNoun(x, open['~']) || oromoVerb(x, open['+']));
  if (lang === 'de') return (w) => { if (one(w)) return true; if (w.length > 45) return false; for (let i = 3; i < w.length - 2; i++) if ((one(w.slice(0, i)) || one(w.slice(0, i).replace(/s$/, ''))) && one(w.slice(i))) return true; return false; };
  if (['fr', 'es', 'pt'].includes(lang)) return (w) => one(w) || w.replace(/^(?:l|d|j|n|s|c|m|t|qu|jusqu|lorsqu|puisqu)'/, '').split(/[-']/).filter(Boolean).every((x) => one(x));
  return one;
}
// Afaan Oromo joins the, more than one, and small words to a noun in this order: gamoo, gamichi, gamichatti.
const OM_N = /^(?:(?:w?wan|lee|olee|oota|ota|een|yyii)?(?:ichi|icha|ichaa|ittii|ittiin|itti|ittin|aan|oonni|ootni|otni|oonni|onni)?(?:aa|a|ii|i|ee|e|oo|o|uu|u)?(?:n|ni|ti|nii|nni|lli|li|ri|rri|tti|f|dha|dhaa|dhaaf|dhaan|dhaafi|s|is|rra|irra|rraa|irraa|irraas|tiin|titti|tii|tiif|ttii|ttis|keenya|keessan|keenyatti|keessanii|keenyaa|keessaniif|niif|niin|nis|nifi|fi|ttiin|ttuu|uma|umaan|umatti)?s?)$/;
// A verb: who does it, and whether it is done, not done or being done. Before that may stand "to be" (-am-), "to let" (-siis-) and "for oneself" (-at-).
const OM_V = /^(?:iis|is|siis|s|eess|am|at|atam|isam|sifam|ifam|eeffam|adh)?(?:(?:n|nn|in|fn|ifn|siifn|mn|amn|t|tt|att|d|dd|st|ist|sift|ift|amt)?(?:a|aa|u|uu|e|ee|i|ii|an|ani|anii|aniiru|aniiru|aniittu|eetti|eera|eerra|eertu|eeraa|eettii)|(?:a|ach|adh|t|s)?(?:chuu|uu)(?:dhaan|dhaaf|dhaa|n|f|fi|s|dhaafi|dha)?|(?:chuu|achuu)(?:n|f|fi|s|dhaan|dhaaf)?)(?:n|f|fi|s|if|iif|ti|tti|dha|sa|saa|niif|nis|mmoo)?$/;
const oromoVerb = (w, open) => { for (let i = w.length; i > 1; i--) if (open.has(w.slice(0, i)) && OM_V.test(w.slice(i))) return true; return false; };
const oromoNoun = (w, open) => { for (let i = w.length; i > 1; i--) { const a = w.slice(0, i); if (!open.has(a)) continue; for (const b of [a, a.replace(/[aeiou]+$/, '')]) if (b.length > 2 && w.startsWith(b) && OM_N.test(w.slice(b.length))) return true; } for (const a of oromoCores(open).get(w.slice(0, 3)) || []) if (w.startsWith(a) && OM_N.test(w.slice(a.length))) return true; return false; };
let cores; const oromoCores = (open) => { if (!cores) { cores = new Map(); for (const a of open) { const b = a.replace(/[aeiou]+$/, ''); if (b.length > 2) { const k = b.slice(0, 3); cores.set(k, [...(cores.get(k) || []), b]); } } } return cores; };
let long; const slip = (w) => { if (!long) { long = new Map(); for (const [, ws] of WORDS.om) for (const x of ws) { const b = plain(x).replace(/[~+]$/, '').replace(/[aeiou]+$/, ''); if (b.length > 3) { const k = once(b); long.set(k.slice(0, 3), [...(long.get(k.slice(0, 3)) || []), k]); } } } const k = once(w); return (long.get(k.slice(0, 3)) || []).some((b) => k.startsWith(b) && OM_N.test(k.slice(b.length))); };
const goods = (lang) => SAME.map((l) => { const am = l.findLastIndex((w) => ETH.test(w)); return [l[0], lang === 'am' ? l.filter((w) => ETH.test(w)).map((w) => w.replace('*', '')).flatMap((w) => w.split(' ')) : am < 0 ? l.filter((w) => w.endsWith('*')).flatMap((w) => w.split(' ')).map((w) => w.replace('*', '~')) : l.slice(am + 1).flatMap((w) => w.split(' ')).map((w) => (w.endsWith('*') ? w.replace('*', '~') : w))]; });
const made = {};
function dictionary(lang) {
  if (!made[lang]) { const list = [...(WORDS[lang] || []), ...(['am', 'om'].includes(lang) ? goods(lang) : [])]; made[lang] = lang === 'am' ? amharic(list) : latin(lang, list); }
  return made[lang];
}
const WORD = /[\p{L}\p{M}][\p{L}\p{M}'’ʼ-]*[\p{L}\p{M}]|[\p{L}\p{M}]/gu, UNIT = /^(?:am|pm|mg|g|kg|gm|ml|l|cl|cm|mm|m|km|gb|tb|mb|mah|w|v|hz|spf|xs|s|xl|xxl|birr|etb|usd|eur|a|b|c|d|e|x|sms|whatsapp|telegram|online|ok)$/i;
const LINK = /\S+@\S+|(?:https?:\/\/|www\.)\S+|(?<![\p{L}\d])@\w+|(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/giu, MONTH = new Set(MONTHS.map((m) => m.toLowerCase()));
// Whether two words are one with another ending: a word of the facts may get an ending of the answer's language.
function sameStem(a, b, lang) {
  if (a === b) return true;
  if (ETH.test(a) !== ETH.test(b)) return false;
  if (ETH.test(a)) {
    const bare = (w) => { const c = cv(w); return [c, ...['be', 'ke', 'le', 'ye', 'beye'].filter((p) => c.startsWith(p) && c.length > p.length + 3).map((p) => c.slice(p.length))]; };
    return bare(a).some((x) => bare(b).some((y) => { let k = 0; while (k < x.length && x[k] === y[k]) k++; if (k < 3) return false; if (x === y) return true; for (let i = k; i > k - 3 && i > 2; i--) { const h = x.slice(0, i), rx = x.slice(i), ry = y.slice(i), set = /[euiaEoW]$/.test(h) ? AFTER_V : /_$/.test(h) ? null : AFTER_C; if (set && (set.has(rx) || (set === AFTER_C && /^[aeiE]$/.test(rx))) && (set.has(ry) || (set === AFTER_C && /^[aeiE]$/.test(ry)))) return true; } return false; }));
  }
  const [s, l] = a.length < b.length ? [a, b] : [b, a]; if (s.length < 3 || !l.startsWith(s.slice(0, Math.max(3, s.length - 1)))) return false;
  if (lang === 'om') return [s, s.replace(/[aeiou]+$/, '')].some((c) => c.length > 2 && l.startsWith(c) && OM_N.test(l.slice(c.length)));
  const ends = (ENDINGS[lang] || ENDINGS.es)['~'].split('|'), cut = [s, s.slice(0, -1)];
  return cut.some((c) => c.length > 2 && l.startsWith(c) && ends.includes(l.slice(c.length)));
}
// A name or a word such as "macchiato" that the facts write in another script or spelling: the consonants decide.
const ETH_C = { x: 'S', q: 'k', T: 't', C: 'c', P: 'p', X: 's', z: 's', Z: 's', N: 'n', D: 'd', v: 'b', '?': '' }, AR_C = { ب: 'b', ت: 't', ث: 's', ج: 'j', ح: 'h', خ: 'k', د: 'd', ذ: 's', ر: 'r', ز: 's', س: 's', ش: 'S', ص: 's', ض: 'd', ط: 't', ظ: 's', غ: 'g', ف: 'f', ق: 'k', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ي: 'y' };
const once = (s) => s.replace(/(.)\1+/g, '$1');
const bySound = (s) => s.replace(/cch/g, 'k').replace(/tch|ch/g, 'C').replace(/ph/g, 'f').replace(/sch|sh/g, 'S').replace(/dh/g, 'd').replace(/c(?=[eiy])/g, 's').replace(/c|q/g, 'k').replace(/x/g, 'ks').replace(/z/g, 's').replace(/v/g, 'b');
const sound = (w) => once((ETH.test(w) ? cv(w).replace(/[euiaEo_]/g, '').replace(/W/g, 'w').replace(/./g, (c) => ETH_C[c] ?? c) : /[\u0600-\u06ff]/.test(w) ? [...w].map((c) => AR_C[c] || '').join('') : bySound(w.normalize('NFD').replace(/[^a-z]/g, '')).replace(/[aeiou]/g, '')).replace(/[cC]/g, 'k'));
const soundOm = (w) => once(w.replace(/[^a-z]/g, '').replace(/sh/g, 'S').replace(/dh/g, 'd').replace(/ch|c|q/g, 'k').replace(/x/g, 't').replace(/z/g, 's').replace(/v/g, 'b').replace(/[aeiou]/g, ''));
const EAR_END = { om: /^(?:[ntfsrdk]|kt|kn|kf|tn|ts|ns)?$/, am: /^(?:[nmktw]|kn|kk|nm|w[nm])?$/, ar: /^$/ };
// "Coffee" and "milk" have a word of their own in every list, so only the other words of the facts are taken by their sound. For Amharic a slip in the
// vowels of an everyday word is no name either.
const COMMON = new Set([...SAME.map((l) => l[0]), ...WORDS.am.map((l) => l[0]), ...WORDS.es.map((l) => l[0]), 'birr', 'the', 'and', 'for', 'with', 'are', 'costs', 'cost'].flatMap((x) => x.toLowerCase().split(/[^a-z]+/)).filter(Boolean));
const bones = (w) => cv(w).replace(/[euiaEo_W]/g, '');
let amBones; const slipAm = (w) => { amBones ||= new Set([...WORDS.am, ...goods('am')].flatMap((l) => l[1]).map((x) => bones(x.replace(/^[=√]/, ''))).filter((x) => x.length > 1)); return [w, w.replace(/^[በከለየ]/, '')].some((x) => { const b = bones(x); return amBones.has(b) || (/[wnm]$/.test(b) && amBones.has(b.slice(0, -1))); }); };
// "ቦሌ" is Bole, vowels and all.
const NEAR_V = { e: 'ae', u: 'uo', i: 'ie', a: 'a', E: 'ea', _: 'eiu', o: 'o', W: 'uoa' };
function sameVowels(w, h) {
  const y = once(bySound(h).toLowerCase()).match(/[^aeiou]?[aeiou]*/g).filter(Boolean);
  return [w, w.replace(/^[በከለየ]/, '')].some((x) => { const a = cv(x).match(/../g) || []; return a.length === y.length && a.every(([c, v], i) => { const k = (ETH_C[c] ?? c).toLowerCase(), [, yc, yv] = /^([^aeiou]?)([aeiou]*)$/.exec(y[i]) || []; return yc !== undefined && k.replace('c', 'k') === yc.replace('c', 'k') && (yv ? NEAR_V[v]?.includes(yv[0]) : v === '_'); }); });
}
function byEar(w, have, lang) {
  if (lang === 'am' ? slipAm(w) : lang === 'om' && slip(w)) return have.some((h) => LATIN.test(h) && h.length > 3 && !COMMON.has(h) && (lang === 'am' ? sameVowels(w, h) : !dictionary('om')(h) && once(w).startsWith(once(h)) && OM_N.test(once(w).slice(once(h).length))));
  const mine = (ETH.test(w) ? [w, w.replace(/^[በከለየ]/, '')] : lang === 'ar' ? [w, w.replace(/^[وف]?[بلك]?(?:ال)?/, '')] : [w]).map((x) => (lang === 'om' ? soundOm(x) : sound(x))), soft = (x) => once(x.replace(/[wyh]/g, ''));
  return have.some((h) => { if (h.length < 3 || COMMON.has(h) || COMMON.has(h.replace(/s$/, '')) || (!LATIN.test(h) && !(lang === 'om' && ETH.test(h)))) return false; const y = sound(h); return mine.some((x) => [[x, y], [soft(x), soft(y)]].some(([a, b]) => b.length > 1 && a.startsWith(b) && (a === b || b.length > 2 || h.length > 3) && EAR_END[lang].test(a.slice(b.length)))); });
}
// Returns the words of an answer that nobody knows. `known` is all that the AI was given: the facts, the question, the shop's name.
export function strangeWords(answer, lang, known) {
  if (!ENDINGS[lang] && lang !== 'am') return [];
  const is = dictionary(lang), have = [...new Set((plain(known).match(WORD) || []))], set = new Set(have), local = lang === 'am' || lang === 'ar', out = [];
  const text = oneMark(String(answer)).replace(LINK, ' ');
  for (const m of text.matchAll(WORD)) {
    const raw = m[0]; let w = plain(raw); if (local) w = w.replace(/^[\u1200-\u135a\u0600-\u06ff]+(?=[a-z])/, '');
    // An ending that is joined to a number: 500ውን, 7tti.
    if (w.length < 6 && /[\d%]['’-]?$/.test(text.slice(0, m.index)) && (lang === 'am' ? ENDS.has(cv(w)) : lang === 'om' && OM_N.test(w))) continue;
    if (set.has(w) || UNIT.test(w) || MONTH.has(w)) continue;
    // In Latin letters inside Amharic or Arabic, nothing but a word of the facts may stand.
    if (local && LATIN.test(w)) { if (!have.some((h) => sameStem(h, w, 'es'))) out.push(raw); continue; }
    const ok = (x) => is(x) || set.has(x) || have.some((h) => sameStem(h, x, lang));
    if (ok(w) || (!local && lang !== 'om' && /['-]/.test(w) && w.split(/['-]/).filter(Boolean).every(ok))) continue;
    // A word that only differs from an everyday word by the length of a letter is a slip and never a name: "dukkana" (dark) for "dukkaana" (shop).
    if ((local || lang === 'om') && byEar(w, have, lang)) continue;
    out.push(raw);
  }
  return out;
}
export const strangeWord = (answer, lang, known) => strangeWords(answer, lang, known)[0] || '';
// Words that are right in some shops, and one letter away from a word that is right in all of them. They pass only where the facts or the question speak of that.
const NEED = {
  am: [[/(?<![\p{L}\p{M}])\p{L}{0,2}[ደድ]ር[ቃቅቀቆ]/u, /\bdry|dried|dries|laundr|ደረቅ|ማድረቅ|ይደርቃ|gogs/iu]],
  ar: [[/(?<!\p{L})[وبل]?(?:ال)?شعر(?!\p{L})/u, /hair|barber|braid|شعر|ፀጉር|ጸጉር|rifeens/iu]],
  om: [[/(?<!\p{L})bita(?:a|n|te|nii)?(?!\p{L})/iu, /\bb(?:uy|ought)|\bsell|\bleft\b|\bbit|ግዛ|ገዛ|ግራ/iu]],
};
export function wordNotKnown(text, lang, facts, question, shop) {
  if (lang === 'en') return '';
  const known = `${facts.map((f) => `${f.topic}\n${f.body}`).join('\n')}\n${question}\n${shop?.name || ''}`;
  return strangeWord(text, lang, known) || (NEED[lang] || []).map(([w, by]) => !by.test(known) && w.exec(text)?.[0].trim()).find(Boolean) || '';
}
