// What a shop sells: products with a price for each size or kind. Plain code writes one fact from each kind, so the chat and its
// checks treat them like every other fact, and a new price counts with the next question.
import { addFact, changeFact } from './facts.js';
import { oneMark, plainDigits } from './digits.js';
import { AM_SHOW, MONTHS, OM_SHOW } from './calendar.js';
import { CURRENCY, strangeMoney } from './money.js';

// How a price is written in each currency. # is the number.
export const MONEY = {
  ETB: '# birr', USD: '$#', EUR: '€#', GBP: '£#', KES: 'KSh #', UGX: 'USh #', TZS: 'TSh #', RWF: '# RWF', DJF: '# DJF', SOS: '# SOS', ZAR: '# ZAR', NGN: '₦#', GHS: '# GHS', XOF: '# FCFA', XAF: '# XAF', EGP: '# EGP', MAD: '# MAD', AED: '# AED', SAR: '# SAR', QAR: '# QAR', KWD: '# KWD', OMR: '# OMR', BHD: '# BHD', JOD: '# JOD', TRY: '# TRY',
  INR: '₹#', PKR: '# PKR', PHP: '₱#', JPY: '¥#', CNY: '# CNY', KRW: '₩#', CAD: 'CAD #', AUD: 'AUD #', NZD: 'NZD #', SGD: 'SGD #', CHF: 'CHF #', SEK: '# SEK', NOK: '# NOK', DKK: '# DKK', PLN: '# PLN', CZK: '# CZK', BRL: 'R$#', MXN: 'MXN #', COP: 'COP #', ARS: 'ARS #', CLP: 'CLP #',
};
export const currencies = Object.keys(MONEY);
const HERE = { 'Africa/Addis_Ababa': 'ETB', 'Africa/Nairobi': 'KES', 'Africa/Kampala': 'UGX', 'Africa/Dar_es_Salaam': 'TZS', 'Africa/Kigali': 'RWF', 'Africa/Djibouti': 'DJF', 'Africa/Mogadishu': 'SOS', 'Africa/Johannesburg': 'ZAR', 'Africa/Lagos': 'NGN', 'Africa/Accra': 'GHS', 'Africa/Abidjan': 'XOF', 'Africa/Dakar': 'XOF', 'Africa/Cairo': 'EGP', 'Africa/Casablanca': 'MAD', 'Asia/Dubai': 'AED', 'Asia/Riyadh': 'SAR', 'Asia/Qatar': 'QAR', 'Asia/Kuwait': 'KWD', 'Europe/Istanbul': 'TRY', 'Europe/London': 'GBP', 'Europe/Zurich': 'CHF', 'Europe/Stockholm': 'SEK', 'Europe/Oslo': 'NOK', 'Europe/Copenhagen': 'DKK', 'Europe/Warsaw': 'PLN', 'Europe/Prague': 'CZK', 'Asia/Kolkata': 'INR', 'Asia/Calcutta': 'INR', 'Asia/Karachi': 'PKR', 'Asia/Manila': 'PHP', 'Asia/Tokyo': 'JPY', 'Asia/Shanghai': 'CNY', 'Asia/Seoul': 'KRW', 'Asia/Singapore': 'SGD', 'Pacific/Auckland': 'NZD', 'America/Sao_Paulo': 'BRL', 'America/Mexico_City': 'MXN', 'America/Bogota': 'COP', 'America/Argentina/Buenos_Aires': 'ARS', 'America/Buenos_Aires': 'ARS', 'America/Santiago': 'CLP', 'America/Toronto': 'CAD', 'America/Vancouver': 'CAD' };
// The currency a shop uses, or the likely one until the owner has said it.
export const currencyOf = (shop) => shop.currency || HERE[shop.timezone] || (/^Australia\//.test(shop.timezone) ? 'AUD' : /^Europe\//.test(shop.timezone) ? 'EUR' : 'USD');

export const WAY = { de: 'de-DE', es: 'es-ES', pt: 'pt-BR', fr: 'fr-FR' };
export const amount = (minor, lang = 'en') => (minor / 100).toLocaleString(WAY[lang] || 'en-US', minor % 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }).replace(/[\u202f\u00a0]/g, ' ');
export const showPrice = (minor, currency, lang = 'en') => (currency === 'ETB' && lang === 'am' ? '# ብር' : currency === 'ETB' && lang === 'om' ? 'qarshii #' : currency === 'ETB' && lang === 'ar' ? '# بر' : MONEY[currency] || `# ${currency}`).replace('#', () => amount(minor, lang));
const EACH = /^(?:each|piece|pcs?|one|item|unit|ፍሬ|እያንዳንዱ|አንዱ|tokko|tokkoon)\.?$/iu;
export const unitOf = (unit) => (unit && !EACH.test(unit) ? unit : '');
export const withUnit = (price, unit) => (!unit || EACH.test(unit) ? price : `${price} / ${unit}`);

// True when a text names another currency than the shop's. "$12" is never 12 birr.
const DOLLARS = new Set(['COP', 'ARS', 'CLP', 'MXN', 'CAD', 'AUD', 'NZD', 'SGD', 'USD']);
export const otherMoney = (text, currency) => { const s = plainDigits(String(text ?? '')); return strangeMoney(s, `${showPrice(100, currency)} ${currency}${DOLLARS.has(currency) ? ' $' : ''}`) !== '' || (s.match(/\b[A-Z]{3}\b/g) || []).some((c) => MONEY[c] && c !== currency && readPrice(s) > 0); };
// These have a thousand small coins, so "1.250" is one and a quarter.
const THREE = new Set(['KWD', 'BHD', 'OMR', 'JOD']);
// "1,250.50 birr" is 125050. Returns null for nothing, and NaN for something that is not one clear price.
export function readPrice(text, currency = '') {
  if (currency && otherMoney(text, currency)) return NaN;
  let s = plainDigits(String(text ?? '')).replace(new RegExp(CURRENCY, 'giu'), ' ').replace(/[$€£¥₦₹₱₩]|\/=|\/-|\b[A-Z]{3}\b/g, ' ').trim().replace(/\s+/g, ' ');
  if (!s) return null;
  if (THREE.has(currency) && /^\d+\.\d{3}$/.test(s)) { if (!s.endsWith('0')) return NaN; s = s.slice(0, -1); }
  const m = /^(\d{1,3}(?:([ ,.'])\d{3})(?:\2\d{3})*|\d+)(?:([.,])(\d{1,2}))?$/.exec(s);
  if (!m || (m[2] && m[2] === m[3])) return NaN;
  const n = Number(m[1].replace(/\D/g, '')) * 100 + Number((m[4] || '').padEnd(2, '0'));
  return n > 0 && n <= 1e11 ? n : NaN;
}

export const kindsOf = (db, productId) => db.all('SELECT * FROM kinds WHERE product_id=? ORDER BY place, id', productId);
export const nameOf = (product, kind) => (kind.name ? `${product.name}, ${kind.name}` : product.name);
export function productsOf(db, shopId) {
  const of = new Map();
  for (const k of db.all('SELECT k.* FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? ORDER BY k.place, k.id', shopId)) of.set(k.product_id, [...(of.get(k.product_id) || []), k]);
  return db.all('SELECT * FROM products WHERE shop_id=? ORDER BY name COLLATE NOCASE, id', shopId).map((p) => ({ ...p, kinds: of.get(p.id) || [] }));
}

// The fact of one kind. The words are always the same, and the name, price and details are the owner's.
export function factOf(shop, product, kind) {
  const per = product.unit && !EACH.test(product.unit) ? ` per ${product.unit}` : '', price = kind.price === null ? '' : showPrice(kind.price, currencyOf(shop)) + per;
  const about = product.about.trim(), end = about && !/[.!?።]$/.test(about) ? '.' : '';
  return { topic: nameOf(product, kind).slice(0, 120), body: [kind.stock ? (price ? `It costs ${price}. It is available.` : 'It is available.') : `It is sold out right now.${price && ` The price is ${price}.`}`, about && about + end].filter(Boolean).join(' ') };
}
// The price in such a fact, as it is written there.
export const priceIn = (body) => /^(?:It costs (.+?)\. It is available\.|It is sold out right now\. The price is (.+?)\.(?= |$))/.exec(body)?.slice(1).find(Boolean) || '';
export const factsOf = (shop, product, kinds) => kinds.map((k) => factOf(shop, product, k));
function sync(db, shop, productId, now) {
  const p = db.get('SELECT * FROM products WHERE id=?', productId);
  for (const k of kindsOf(db, productId)) {
    const f = factOf(shop, p, k), old = db.get('SELECT * FROM facts WHERE kind_id=?', k.id);
    if (!old) db.run('UPDATE facts SET kind_id=? WHERE id=?', k.id, addFact(db, shop, f.topic, f.body, now));
    else if (old.topic !== f.topic || old.body !== f.body) {
      // When only the stock changed, what the owner said about its price still holds: that this fact and another one are both right.
      const held = old.topic === f.topic && priceIn(old.body) === priceIn(f.body) ? db.all('SELECT p.a, p.b FROM pairs p JOIN facts x ON x.id=p.a JOIN facts y ON y.id=p.b WHERE (p.a=? OR p.b=?) AND p.ok_at>=max(x.updated_at, y.updated_at)', old.id, old.id) : [];
      changeFact(db, shop, old, f.topic, f.body, now);
      for (const p of held) db.run('UPDATE pairs SET ok_at=? WHERE a=? AND b=?', now, p.a, p.b);
    }
  }
}
// After the shop's currency changed, every price is written again.
export const syncAll = (db, shop, now) => db.tx(() => { for (const p of db.all('SELECT id FROM products WHERE shop_id=?', shop.id)) sync(db, shop, p.id, now); });

// Saves a product with its kinds. A kind that is still there keeps its number, so its fact and its requests stay together.
export function saveProduct(db, shop, id, v, now) {
  return db.tx(() => {
    if (id) db.run('UPDATE products SET name=?, about=?, unit=?, photo=?, updated_at=? WHERE id=? AND shop_id=?', v.name, v.about, v.unit, v.photo || null, now, id, shop.id);
    else id = Number(db.run('INSERT INTO products(shop_id,name,about,unit,photo,created_at,updated_at) VALUES(?,?,?,?,?,?,?)', shop.id, v.name, v.about, v.unit, v.photo || null, now, now).lastInsertRowid);
    const old = new Set(kindsOf(db, id).map((k) => k.id));
    v.kinds.forEach((k, i) => {
      if (old.delete(k.id)) db.run('UPDATE kinds SET name=?, price=?, stock=?, place=? WHERE id=?', k.name, k.price, k.stock ? 1 : 0, i, k.id);
      else db.run('INSERT INTO kinds(product_id,name,price,stock,place) VALUES(?,?,?,?,?)', id, k.name, k.price, k.stock ? 1 : 0, i);
    });
    for (const k of old) db.run('DELETE FROM kinds WHERE id=?', k);
    sync(db, shop, id, now);
    return id;
  });
}
export function setStock(db, shop, kindId, stock, now) {
  return db.tx(() => {
    const k = db.get('SELECT k.* FROM kinds k JOIN products p ON p.id=k.product_id WHERE k.id=? AND p.shop_id=?', kindId, shop.id);
    if (!k) return false;
    db.run('UPDATE kinds SET stock=? WHERE id=?', stock ? 1 : 0, k.id);
    sync(db, shop, k.product_id, now);
    return true;
  });
}

// ---- Reading a list
const HEADS = {
  name: /^(?:name|product|item|title|goods|service|ስም|የዕቃ|የእቃ|ዕቃ|እቃ|ምርት|አገልግሎት|maqaa|meeshaa|oomish|tajaajil|nombre|producto|art[ií]culo|nom|produit|article|nome|produto|artikel|produkt|الاسم|المنتج)/iu,
  price: /^(?:(?:unit |selling |sale )?price|cost|amount|ዋጋ|የመሸጫ|gatii|precio|prix|preço|preis|السعر|سعر)/iu, unit: /^(?:unit|per|measure|መለኪያ|safartuu|unidad|unité|unidade|einheit|الوحدة)/iu,
  kind: /^(?:size|kind|type|variant|option|colou?r|መጠን|ዓይነት|አይነት|ቀለም|hamma|gosa|halluu|tamaño|talla|taille|tamanho|größe|farbe|المقاس|النوع)/iu,
  stock: /^(?:stock|in stock|available|availability|quantity|qty|ክምችት|ብዛት|አለ|jira|baay'ina|existencias|cantidad|quantité|estoque|quantidade|bestand|menge|الكمية|متوفر)/iu,
  about: /^(?:about|description|details?|notes?|info|መግለጫ|ዝርዝር|ibsa|descripci[oó]n|descrição|beschreibung|الوصف)/iu,
};
const GONE = /\b(?:sold ?out|out of stock|not available|unavailable|none left|agotado|épuisé|esgotado|ausverkauft|dhumateera|dhumate|hin jiru)\b|አልቋል|አለቀ|የለም|نفد|غير متوفر/iu, NO = /^(?:no|n|false|x|0|አይ|የለም|lakki|miti|non|não|nein|لا)$/iu;
const FROM = /(?:^|[\s,(])(?:from|starting(?: at)?|up to|irraa|hanga|desde|à partir de|ab|a partir de|من)\s*$|(?:^|\s)ከ$/iu, FROM_AFTER = /^\s*(?:ጀምሮ|irraa|and up|\+)/iu;
const SIZE = /^\s*-?\s*(?:kgs?|kilos?|g|gr|grams?|mg|ml|cl|l|lit(?:er|re)s?|cm|mm|m|met(?:er|re)s?|inch(?:es)?|"|gb|tb|mb|w|v|mah|pcs|pieces|pack|x|%|ኪሎ|ግራም|ሊትር|ሜትር|ፍሬ|ኢንች|kiiloo|liitira|meetira)(?![\p{L}])/iu;
const PER = /^\s*(?:\/|per\s+|a\s+|an\s+|for (?:one|1|a|an)\s+)\s*([\p{L}][\p{L}\p{M}. ]{0,18}?)\s*(?=$|[,;.()\-–])|^\s*(each)\b/iu;
const NUM = "\\d{1,3}(?:[ ,.']\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d+(?:[.,]\\d{1,2})?(?!\\d)";
const tidy = (s) => s.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–—:=.,;|•*_…]+|[\s\-–—:=,;|*_…]+$/g, '').replace(/(?<=[^.])\.{2,}$/, '').trim();
// Longer lines are not a product, and reading them would take long.
const MOST_LINE = 300, MOST_LINES = 1000;
// One line that somebody wrote by hand, such as "Clay pot (small) - 450 birr". A price that is not one clear number is left empty and marked.
// "3 million birr" and "2 ሺህ ብር" are written with a word, and are left to the owner.
const TIMES = /^\s*(?:k|thousand|millions?|mln|ሺህ|ሺ|ሚሊዮን|miliyoona|kuma)(?!\p{L})/iu, TIMES_BEFORE = /(?:kuma|miliyoona)\s*$/iu;
export function readLine(all0, currency = '') {
  const line = all0.slice(0, MOST_LINE), foreign = !!currency && otherMoney(line, currency);
  let s = plainDigits(line).replace(/^\s*(?:[-*•–]|\d{1,3}[.)])\s+/, '').trim(), stock = 1, unit = '', price = null, check = false;
  if (GONE.test(s)) { stock = 0; s = s.replace(GONE, ' '); }
  const near = new RegExp(`(?:${CURRENCY})\\s*$`, 'iu'), next = new RegExp(`^\\s*(?:-|/=)?\\s*(?:${CURRENCY})`, 'iu');
  const all = [...s.matchAll(new RegExp(`(?<![\\d.,\\p{L}])(?:${NUM})`, 'gu'))].map((m) => ({ text: m[0], at: m.index, end: m.index + m[0].length })).map((x) => ({ ...x, money: near.test(s.slice(0, x.at)) || next.test(s.slice(x.end)), size: SIZE.test(s.slice(x.end)) }));
  // "350 birr (was 400)": two prices, even when only one says the money.
  const was = /(?:^|[\s(,])(?:was|now|before|old price|instead of|አሁን|amma|ነበር|በፊት|ቀድሞ|dura|duraan|antes|avant|statt)(?![\p{L}])/iu.test(s) && all.filter((x) => !x.size).length > 1;
  const money = all.filter((x) => x.money), pick = money.length ? money.at(-1) : all.filter((x) => !x.size).at(-1);
  if (pick) {
    const before = s.slice(0, pick.at).replace(near, ''), after = s.slice(pick.end).replace(next, ''), other = all[all.indexOf(pick) - 1];
    // "400-600 birr", "from 300 birr" and "was 500, now 400" need the owner's eye.
    // In "iPhone 13 450 birr" the space may stand between two numbers. "3 for 100 birr" is not the price of one.
    // "iPhone 13 - 45,000": the first number is far too small to be the other end of a price.
    const far = (a, b) => { const [x, y] = [readPrice(a.text), readPrice(b.text)]; return x > 0 && x < 10000 && y >= 100000 && y >= x * 100; };
    const apart = other && /^\s*(?:-|–|—|to|እስከ|hanga)\s*$/iu.test(s.slice(other.end, pick.at)), wide = apart && far(other, pick);
    const joined = /\d \d/.test(pick.text) && !(/[-–—:=|,(\t]\s*$/.test(before) || !before.trim());
    check = foreign || joined || was || /\d\s*(?:for|pcs|pieces|x|በ|ለ|gatii)\s*$/iu.test(before) || /^\s*(?:for|\/|per)\s*\d/iu.test(after) || money.length > 1 || FROM.test(before) || FROM_AFTER.test(after) || (apart && !wide) || TIMES.test(after) || TIMES_BEFORE.test(before) || /\d\s*(?:to|እስከ|hanga)\s*$/iu.test(before) || /\d\s*\/\s*(?:\p{L}+\s*)?$/u.test(before);
    if (!check) {
      price = readPrice(pick.text, currency); if (Number.isNaN(price)) { price = null; check = true; }
      const per = PER.exec(after); if (per) unit = (per[1] || per[2]).trim();
      s = `${before} ${per ? after.slice(per[0].length) : after}`;
      // "iPhone 13 - 45,000 birr" is read as a model with a price, and the owner looks at it, because it may be a wide range.
      if (wide && readPrice(pick.text) < readPrice(other.text) * 1000) check = true;
    }
  }
  const kind = /^(.*\S)\s*[([]([^()[\]]{1,40})[)\]]\s*$/u.exec(tidy(s));
  return { name: tidy(kind ? kind[1] : s), kind: kind ? tidy(kind[2]) : '', price, unit, stock, about: '', check, ...(foreign ? { other: true } : {}), ...(pick && !pick.money ? { bare: true } : {}) };
}
function columnsOf(rows) {
  const at = {}, first = rows[0];
  first.forEach((c, i) => { for (const [k, re] of Object.entries(HEADS)) if (at[k] === undefined && !Object.values(at).includes(i) && re.test(oneMark(c)) && c.length < 40) at[k] = i; });
  if (at.name !== undefined && Object.keys(at).length > 1) return { at, rows: rows.slice(1) };
  // No headings: the prices are where most cells are numbers, and the name is the first column with words.
  const width = Math.max(...rows.map((r) => r.length)), share = (i, ok) => rows.filter((r) => ok(r[i] || '')).length / rows.length;
  const cols = Array.from({ length: width }, (_, i) => i), isPrice = (s) => readPrice(s) > 0, wordy = (s) => /\p{L}{2}/u.test(s) && !isPrice(s);
  const name = cols.find((i) => share(i, wordy) > 0.5), price = cols.filter((i) => i !== name && share(i, isPrice) > 0.5).at(-1), rest = cols.filter((i) => i !== name && i !== price && share(i, wordy) > 0.2);
  const long = rest.find((i) => rows.some((r) => (r[i] || '').length > 30)), kind = rest.find((i) => i !== long);
  return { at: { name, price, kind, about: long }, rows };
}
function readRows(rows, currency = '') {
  const { at, rows: body } = columnsOf(rows);
  if (at.name === undefined) return [];
  return body.map((r) => {
    const get = (k) => (at[k] === undefined ? '' : String(r[at[k]] || '').trim().slice(0, MOST_LINE)), price = readPrice(get('price'), currency), other = !!currency && otherMoney(get('price'), currency), left = get('stock');
    return { name: tidy(get('name')), kind: tidy(get('kind')), price: Number.isNaN(price) ? null : price, unit: get('unit').slice(0, 20), stock: GONE.test(left) || NO.test(left) || GONE.test(get('about')) ? 0 : 1, about: get('about').slice(0, 300), check: Number.isNaN(price), ...(other ? { other: true } : {}) };
  }).filter((x) => x.name);
}
// A pasted list: a table when it was copied out of one, and otherwise one product on each line.
export function readList(text, table, currency = '') {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, MOST_LINES);
  if (!lines.length) return [];
  const isTable = lines.some((l) => l.includes('\t')) || (/[,;]/.test(lines[0]) && lines[0].split(/[,;]/).filter((c) => Object.values(HEADS).some((re) => re.test(c.trim()))).length > 1);
  return sameName(isTable ? readRows(table(text), currency) : byHand(lines, currency));
}
// Where other lines name the money, a bare number is a price in the shop's own currency when it stands apart ("Shiro - 80", "Tibs 250 per kg") or is
// about as high as the others. A small one is a part of the name: "iPhone 13". The owner looks at each such line either way. When it is not sure
// whether the number is the price or the name of a model, it stays in the name too, so nothing is lost.
const AFTER = /^\s*(?:\/[=-]|=|birr|only|each|ብቻ|qofa|\/\s*[\p{L}]+|per\s+[\p{L}]+|a\s+[\p{L}]+|በኪሎ|\([^()]{1,30}\)|sold ?out|አልቋል|dhumateera)?[\s.*_)]*$/iu, APART = /(?:\s[-–—]{1,2}|[:=|,፦፡]|\t|\.{2,})\s*$/u;
// A phone number, a year and a date are no price.
const NO_PRICE = (s, text, before, after) => /(?<![\d.,])(?:\+\s?\d|0\d)(?:[\s().-]{0,2}\d){6,}/.test(s) || /^0\d/.test(text) || /\d\s*[/.-]\s*\d{1,2}\s*[/.-]\s*$/.test(before) || /^\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d/.test(after) || (/^(?:19|20)\d\d$/.test(text) && !APART.test(before))
  || new RegExp(`(?:since|until|till|from|menu|year|valid|እስከ|ከ|hanga|irraa|${MONTHS.join('|')}|${[...AM_SHOW, ...OM_SHOW].join('|')})\\s*$`, 'iu').test(before);
const NO_GOODS = /^(?:table|open|closed?|total|sum|wi-?fi|password|house (?:no|number)|p\.? ?o\.? ?box|floor|page|account|code|pin|since|year|members?|followers|ጠቅላላ|ድምር|ሒሳብ|ፎቅ|ida'ama|waliigala)(?!\p{L})/iu;
const MODEL = /(?:samsung|infinix|redmi|tecno|iphone|note|hot|camon|spark|pop|galaxy|pixel|nokia|xiaomi|poco|oppo|vivo|itel|huawei|honor|ipad|watch|balance|air|max|jordan|yeezy|levi'?s|perfume|chanel|casio|fx-?|core|i[3579]|ryzen|rtx|gtx|rx|geforce|radeon|dell|hp|lenovo|thinkpad|elitebook|latitude|canon|nikon|epson|printer|sony|playstation|ps|xbox|toyota|vitz|corolla|yaris|isuzu|bmw|peugeot|mercedes|hyundai|suzuki|model|series|no\.?|number|size|room|shoes?|sneakers?|paracetamol|ibuprofen|amoxicillin|[a-z]*(?:cillin|mol|fen|zole))[\s-]*$/iu;
const HAS_TEL = /(?<![\d.,])(?:\+\s?\d|0\d)(?:[\s().-]{0,2}\d){6,}/;
function byHand(lines, currency) {
  const all = lines.map((l) => [l.slice(0, MOST_LINE), readLine(l, currency)]).filter(([, x]) => x.name || x.bare), known = all.filter(([, x]) => x.price > 0 && !x.bare).map(([, x]) => x.price).sort((a, b) => a - b), money = known.length > 0 || all.some(([, x]) => x.price !== null && !x.bare);
  // "*Dresses*" and "Shoes:" stand above the lines that belong to them, and a phone number belongs to the shop. They are shown without a tick.
  const heading = (l, x) => x.price === null && !x.bare && !x.check && money && (/^\s*[*_]{1,2}[^*_]+[*_]{1,2}:?\s*$/.test(l) || /[:፦]\s*$/.test(l));
  const middle = known[known.length >> 1] || 0;
  return all.map(([l, { bare, ...x }]) => {
    const s = plainDigits(l).trim(), whole = tidy(l.replace(/^\s*(?:[-*•–]|\d{1,3}[.)])\s+/, '')), plain = { ...x, name: whole, price: null, unit: '', check: true };
    if (heading(l, x)) return { ...x, off: true };
    if (HAS_TEL.test(s) && (bare || x.price === null)) return { ...plain, off: true };
    if (!bare || (!money && x.name)) return x;
    if (!money || !x.name) return plain;
    // The last number of the line that is no size.
    const n = [...s.matchAll(new RegExp(`(?<![\\d.,\\p{L}])(?:${NUM})`, 'gu'))].filter((m) => !SIZE.test(s.slice(m.index + m[0].length))).at(-1); if (!n) return plain;
    const before = s.slice(0, n.index), after = s.slice(n.index + n[0].length), price = readPrice(n[0], currency), apart = APART.test(before), tail = AFTER.test(after), told = /^\s*(?:\/|=|per\s|a\s|each|only|ብቻ|qofa|በኪሎ)/iu.test(after);
    if (!(price > 0) || x.price === null || NO_GOODS.test(s) || NO_PRICE(s, n[0], before, after) || !tail) return plain;
    if (apart || told) return { ...x, price, unit: EACH.test(x.unit) ? '' : x.unit, name: tidy(x.name.replace(/\s*(?:only|each|ብቻ|qofa|በኪሎ)$/iu, '').replace(/\s*\/[=-]?$/u, '')) || whole, check: true };
    // A model can be as high as a price: "Dell 7490". The number then stands in both places.
    if (price < middle / 5 || price > middle * 20) return plain;
    // "Samsung Note 20", "New Balance 574": the number may be the name of the model. It then stands in both places, so nothing is lost.
    if (MODEL.test(before)) return price < 10000 ? plain : { ...x, price, name: whole, check: true };
    // So can a small one that is no usual price: "iPhone 13" beside sweets for 5 birr.
    if (price < 6000 && price % 500) return { ...x, price, name: whole, check: true };
    return { ...x, price, name: /\p{Lu}\p{L}*\s*$/u.test(before) && n[0].length === 4 && !/[.,]/.test(n[0]) && price >= 100000 ? whole : x.name, check: true };
  });
}
// "Clay pot, small" and "Clay pot, large" are two kinds of one product. "Salt, pepper" alone stays as it is.
function sameName(items) {
  const cut = (x) => (x.kind ? null : /^(.{2,}?)(?:\s*,\s*|\s+[-–]\s+)([^,]{1,40})$/u.exec(x.name)), key = (s) => oneMark(s).toLowerCase().normalize('NFKC').trim(), many = new Map();
  for (const x of items) { const m = cut(x); if (m) many.set(key(m[1]), (many.get(key(m[1])) || 0) + 1); }
  return items.map((x) => { const m = cut(x); return m && many.get(key(m[1])) > 1 ? { ...x, name: m[1].trim(), kind: m[2].trim() } : x; });
}
// Lines with the same name become one product. Two lines that say the same kind twice stay apart, so nothing is lost without a word.
export const MOST_KINDS = 20;
export function grouped(items) {
  const out = [];
  for (const x of items) {
    const same = out.find((p) => oneMark(p.name).toLowerCase() === oneMark(x.name).toLowerCase() && p.unit === x.unit && p.kinds.length < MOST_KINDS && p.kinds.every((k) => k.name && x.kind && k.name.toLowerCase() !== x.kind.toLowerCase()));
    const kind = { name: x.kind, price: x.price, stock: x.stock };
    if (same) { same.kinds.push(kind); same.about ||= x.about; } else out.push({ name: x.name, about: x.about, unit: x.unit, photo: null, kinds: [kind] });
  }
  return out;
}
