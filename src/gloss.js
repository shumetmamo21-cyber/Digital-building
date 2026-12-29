// The everyday words of a shop in Afaan Oromo, with their meaning in English. The AI mixed some of them up on 24 December 2026: it took
// Dilbata (Sunday) for Tuesday, "kennaa" (gift) for delivery, and did not know "xaafii" (teff). So it gets the meaning of the words that stand
// in a question. This is a dictionary for every shop. Nothing in it is about one question or one shop. Endings are left open with "*".
import { oneMark } from './digits.js';
import { guessLang, script } from './lang.js';
import { SAME } from './whose.js';
import { meanings } from './latin.js';

const OWN = `Sunday|dilbat*|sanbata guddaa|sanbataa guddaa
Monday|wiixat*|dafinoo*
Tuesday|kibxat*|facaasaa*
Wednesday|roobii*
Thursday|kamis*
Friday|jimaat*
Saturday|sanbat*
today|har'a*
tomorrow|bor|boru|boruu
yesterday|kaleess*
now|amma|ammaa
after, or later|booda|boodaa
morning|ganama*
noon|waaree*|guyyaa walakkaa
afternoon|waaree booda
evening|galgal*
night|halkan*
day|guyya*|guyyoota
week|torban*|torbee*
month|ji'a*|ji'oota
year|waggaa*|waggoota
hour, o'clock, or watch|sa'aat*
minute|daqiiqa*
time|yeroo*|yoomessa
how much, or how many|meeqa*|hammam*
what|maal|maali|maalii|maaliin|maal maal
which|kam|kamii|kamtu|isa kam
where|eessa*
when|yoom*
who|eenyu|eenyuu|eenyuuf|eenyutu
why|maaliif*
how|akkam|akkamitti|akkamiin|haala kamiin
is there, or do you have it|jira|jiraa|jiru|jiraayyuu
there is none|hin jiru|hin jirtu
do not have|hin qab*
not|hin
you have, or must|qabdu|qabduu|qabda|qabdaa|qabaattu*
we have, or must|qabna
can not|hin danda'*|hin dandeen*
can you|dandeess*
can, or is it possible|nan danda'a*|danda'a*|dandeenya*
do not want|hin barbaad*
want|barbaad*|fedha
price|gatii*|gatiin
pay, or payment|kaffal*
in instalments|hirphaan*|kutaa kutaan
cash|qarshii callaa|qarshii harkaa*|kaashii*
bank transfer|dabarsa baankii*
money, or birr|qarshi*
change, or money back|deebii qarshii
buy|bitu*|bitach*|bita|bitadh*|bitan*
sell|gurgur*
order|ajaj*
deliver, send or bring|geess*|geejjib*|ergi|ergaa|erguu*|ergit*|ergam*|fid*
free of charge|bilis*|tola|tolaan|bilaash*|kaffaltii malee
discount|hir'is*|hir'in*|gatii hir'*
expensive|qaalii*|mi'aa|mi'aadha
cheap|rakasa*|gatii laafaa*
give, or gift|kenna|kennaa|kennaan|kennaaf|kennaadhaaf
wrap|maruu*|maramuu*|ni mart*|ni mara*
all, or every|hunda|hundaa|hundi|mara|martuu
dark|dukkana*
light, not dark|ifa|ifaa
open|bana*|bantu*|banna*|banama*|banuu*
closed, or close|cuf*
sold out, or used up|dhumate*|dhumat*|dhumeera*|dhumee*
return, or give back|deebis*|deebi'*
answer|deebii|deebiin
exchange, or change|jijjiir*
receipt|nagahee*|naga'ee*
warranty|waarantii*|wabii*
repair|suphaa*|suphuu*|supham*|suphit*
broken|cabe*|cabaa*|cabs*|cabd*
new|haara*
old|moofa*|dullooma*
use, or used|itti fayyadam*|fayyadam*
before, or earlier|duraan*|dura|durii
was, or were|ture|turan*|turte
big|gudda*|gurgudd*
small|xiqq*|xinn*
the smallest, or very small|baay'ee xiqqaa|hundarra xiqqaa*|hunda caalaa xiqqaa*
size|hammi|guddina*|safar*
until, or up to|hanga|hamma
colour|halluu*|bifa
good|gaarii*|bareed*
better, or more|caala*
address, or seat|teessoo*
chair|barcuma*
place|bakka*|iddoo*
coffee pot (jebena)|jabana*|jebena*
near, around, or at|naannoo*|bira|biratti|dhiyoo*
next to, or beside|cina*|maddii*|bukkee*
opposite, or in front of|fuuldura*|fuula dura*
behind|duuba*
in, or inside|keessa|keessaa|keessatti|keessatii
on, or at|irra|irratti|gubbaa*
from|irraa|kaasee
between|gidduu*|jidduu*
found, or located|argam*
and|fi
or|yookiin|yookaan|ykn
but|garuu
only|qofa*
without, or except|malee
with, or together|waliin|wajjin*
our|keenya*
left side|bitaa|bitaatti
right side|mirga|mirgaa|mirgatti
street, or road|daandii*|karaa*
town, or city|magaala*|magaalota*
other|biraa|biroo|kaan
house, or home|mana|manatti
floor|darbii*
building|gamoo*
parking, or a place to stop a car|iddoo konkolaataa*|dhaabbii*|itti dhaab*
toilet|mana fincaanii*
airport|buufata xiyyaar*|dirree xiyyaaraa*
phone number|lakkoofs* bilbil*
appointment|beellam*
book, or reserve|qabsiis*|qabach*
work|hojii*|hojj*
make, or work|tolch*|hojjet*
how long it takes, take, or accept|fudhat*|fudhadh*
clothes, or dress|uffata*|uffanni*|uffannoota
food|nyaata*
drink|dhugaati*
fasting|sooma*|soom*
medicine|qoricha*|qorichi
illness, or pain|dhukkub*
head, or hair|mataa*
stomach|garaa|garaan
doctor's prescription|ajaja ogeess*|waraqaa ogeess*
item, or thing|meesha*|mi'a|mi'oota*|shaqaxa*
one|tokko*
two|lama|lamaa|lamaan
three|sadii*|sadi
four|afur|afurii
five|shan|shanii
six|jaha|ja'a
seven|torba
eight|saddeet|saddeetii
nine|sagal|sagalii
ten|kudhan|kudhanii
kilo|kiiloo*|kiilo
litre|liitir*
pair|cimdii*
pack|paakk*|paakeet*|pakeet*
thank you|galatoom*|galata
twenty|digdama*|digdamii*
thirty|soddoma*|soddomii*
forty|afurtama*|afurtamii*
fifty|shantama*|shantamii*
sixty|jaatama*|jaatamii*
seventy|torbaatama*
eighty|saddeettama*|saddeettamii*
ninety|sagaltama*
hundred|dhibba|dhibbaa
thousand|kuma|kumaa
money|maallaqa*|mallaqa*
bank|baankii*|bankii*
cost, or take out|baasii*|baasa|baasuu*
come|dhuf*
type, or kind|gosa*
long, or tall|dheeraa*
short|gabaabaa*
far|fagoo*
extra, or add|dabal*
account number|lakkoofs* herreg*
holiday|ayyaana*
shop|suuqii*|dukkaana*
quickly|dafee|ariifach*
double|daabil*|dachaa*
soft drink|dhugaatii lallaafaa*
eye|ija|ijaa|ijaaf
cut|muruu*|muraa|mura|murachuu*
lamp, light, or explain|ibsaa*
bus|otobus*|atoobis*
maths, bill or account|herreg*
pregnancy|ulfa|ulfaa|ulfaaf
hall|galma|galmaa|galmi
face, or page|fuula|fuulaa*
a year, or yearly|waggaatti
in advance|dursa*
on delivery|yeroo gahu*
both|lamaan*|lachuu*
child|daa'im*|ijoollee*|mucaa*|ilma*
cream|kireemii*
carpet|afaa
leather, skin, or dry|gogaa*
roasted|akaawwame*|waaddam*|waadam*
enter, entry, or check-in|seenuu*|seensa*
leave, exit, or check-out|ba'uu*|ba'iins*
room, or school grade|kutaa*
exam, or medical test|qorannoo*|qormaat*
install, put up, or stop|dhaabuu*`.split('\n').map((l) => l.split('|'));
const LATIN = /^[a-z]/i;
// The dictionary of the prices knows the products. Each line there has the English words first, then the Amharic ones, then Afaan Oromo.
const oromo = (l) => { const am = l.findLastIndex((w) => !LATIN.test(w)); return am < 0 ? l.slice(1).filter((w) => w.endsWith('*')) : l.slice(am + 1); };
const ALL = [...OWN, ...SAME.map((l) => [l[0], ...oromo(l)])];
const NOT = new Set(['s', 'm', 'l', 'ondelivery', 'nailsteel', 'colourprint', 'checkin', 'checkout', 'inside city', 'other cities', 'around', 'elsewhere', 'daily', 'weekly', 'monthly', 'yearly', 'hourly', 'open', 'close', 'delivery', 'return', 'person', 'double', 'soft drink', 'eye', 'cut', 'lamp', 'bus', 'maths', 'pregnancy', 'hall', 'page', 'face', 'upfront', 'both', 'leather', 'roasted', 'pot', 'room', 'exam', 'install', 'used', 'chair', 'child', 'straightening', 'carpet', 'registration', 'suite', 'repair', 'cream']);
const ENTRIES = ALL.flatMap(([en, ...list], i) => (i >= OWN.length && NOT.has(en) ? [] : list.map((w) => ({ en, own: i < OWN.length, w: w.replace(/\*/g, ''), re: w.split('*').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join("[\\p{L}']*") }))));
// Longer ones first, so that "sanbata guddaa" is Sunday and not Saturday.
ENTRIES.sort((a, b) => (b.w.includes(' ') ? 1 : 0) - (a.w.includes(' ') ? 1 : 0) || b.w.length - a.w.length);
const FIND = ENTRIES.map((e) => ({ ...e, re: new RegExp(`(?<![\\p{L}\\p{M}'])${e.re}(?![\\p{L}\\p{M}'])`, 'iu') }));

const found = (text, most = 600) => {
  let s = oneMark(String(text).normalize('NFC')).slice(0, most);
  // "3ffaa" is 3rd.
  const out = [...s.matchAll(/(?<![\p{L}\p{M}\d])(\d{1,3})[- ]?ff?aa?(?![\p{L}\p{M}])/giu)].map((m) => ({ at: m.index, w: m[0], en: `${m[1]}${/1[123]$/.test(m[1]) ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[m[1].at(-1)] || 'th'}` }));
  for (const e of FIND) {
    const m = e.re.exec(s);
    if (!m) continue;
    if (m[0].toLowerCase() !== e.en && Math.max(...m[0].split(' ').map((x) => x.length)) <= 25 && (m[0].match(/'/g) || []).length < 2) out.push({ at: m.index, w: m[0], en: e.en });
    s = `${s.slice(0, m.index)}${'¦'.repeat(m[0].length)}${s.slice(m.index + m[0].length)}`;
  }
  return out.sort((a, b) => a.at - b.at);
};
// The meaning of the words of an Oromo question, such as: "Dilbata" is Sunday, and of one in Amharic with Latin letters. '' for every other language.
export function wordsOf(question) {
  const lang = guessLang(question);
  if (lang === 'am' && script(question) === 'latin') return meanings(question);
  if (script(question) !== 'latin' || (lang && lang !== 'om')) return '';
  const list = found(question);
  // Without another sign of the language, one long vowel has to stand in a word that was found. "Cable" and "together" are English.
  if (!lang && !list.some((x) => /aa|ee|ii|oo|uu/i.test(x.w))) return '';
  return list.length ? list.map((x) => `"${x.w}" is ${x.en}.`).join(' ') : '';
}

// The same for the facts of a shop that are in Afaan Oromo: "bira" is near, "darbii" is floor. Without it, the AI once left these words standing in an
// Amharic answer. They stand with the facts, once each, so they cost little. Finding them takes a moment for each fact, so it is done once.
const kept = new Map(), MOST_WORDS = 300;
const inFact = (body) => {
  let list = kept.get(body); if (list) return list;
  const lang = script(body) === 'latin' ? guessLang(body) : 'none', all = ['', 'om'].includes(lang) ? found(body, 1500) : [];
  list = lang === 'om' || (all.length > 1 && all.some((x) => /aa|ee|ii|oo|uu/i.test(x.w))) ? all : [];
  if (kept.size > 5000) kept.clear(); kept.set(body, list); return list;
};
export function wordsInFacts(facts) {
  const seen = new Set(), out = [];
  for (const f of facts) for (const x of [...inFact(f.topic || ''), ...inFact(f.body)]) { const k = x.w.toLowerCase(); if (seen.has(k) || out.length >= MOST_WORDS) continue; seen.add(k); out.push(`"${x.w}" is ${x.en}.`); }
  return out.join(' ');
}
// The same for an answer in Afaan Oromo, for the third look at it. The AI once wrote that Sunday is "dukkana", dark, and meant closed. A word that stands
// neither here nor in the facts or the question is named, because it may be garbled.
export function wordsInAnswer(answer, known = '') {
  if (script(answer) !== 'latin' || guessLang(answer) !== 'om') return '';
  const list = found(answer, 1500), have = new Set(`${oneMark(known)} ${list.map((x) => x.w).join(' ')}`.toLowerCase().match(/[\p{L}']+/gu) || []), odd = [...new Set((oneMark(answer).match(/(?<![\p{L}\d@./-])\p{Ll}[\p{L}']{3,}(?![\p{L}\d@/])/gu) || []))].filter((w) => !have.has(w.toLowerCase()) && !EVERYDAY.some((e) => e.re.test(w))).slice(0, 8);
  return [...list.map((x) => `"${x.w}" is ${x.en}.`), odd.length ? `Not in the dictionary: ${odd.map((w) => `"${w}"`).join(', ')}.` : ''].filter(Boolean).join(' ');
}
// Whether a word is an everyday one of Afaan Oromo. Numbers and words that are also English are left out.
const EVERYDAY = ENTRIES.filter((e) => !e.w.includes(' ') && e.w.length > 2).map((e) => ({ own: e.own, re: new RegExp(`^${e.re}$`, 'iu') }));
const English = new Set('hammer shop total buna banana mara torban fida bora order lamp cream kilo litre pack bank jebena jabana injera teff'.split(' '));
const isIt = new Map();
// Returns 'small' for a word such as "bira", 'goods' for the name of a thing such as "kireemii", or ''.
export function oromoWord(w) { const k = w.toLowerCase(); if (!isIt.has(k)) { if (isIt.size > 5000) isIt.clear(); const hit = English.has(k) ? null : EVERYDAY.find((e) => e.re.test(k)); isIt.set(k, hit ? (hit.own ? 'small' : 'goods') : ''); } return isIt.get(k); }
