// Checks an AI answer against the facts it says it used. Plain code, not AI, so it can't be talked round.
// Every number, time, currency sign, link, email address and handle in the answer must stand in those facts.

const ETH = { '፩': 1, '፪': 2, '፫': 3, '፬': 4, '፭': 5, '፮': 6, '፯': 7, '፰': 8, '፱': 9, '፲': 10, '፳': 20, '፴': 30, '፵': 40, '፶': 50, '፷': 60, '፸': 70, '፹': 80, '፺': 90 };
function ethiopic(run) {
  let total = 0, part = 0;
  for (const c of run) {
    if (c === '፻') { total += (part || 1) * 100; part = 0; }
    else if (c === '፼') { total = ((total + part) || 1) * 10000; part = 0; }
    else part += ETH[c];
  }
  return total + part;
}
// Any script's digits become 0-9, so "٤٥٠" and "450" are the same number.
export function plainDigits(s) {
  return s.normalize('NFKC')
    .replace(/[፩-፼]+/g, (r) => ` ${ethiopic(r)} `)
    .replace(/\p{Nd}/gu, (d) => {
      const c = d.codePointAt(0);
      if (c < 128) return d;
      let zero = c;
      while (zero > c - 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1)) && c - (zero - 1) <= 9) zero--;
      return String(c - zero);
    })
    .replace(/[٫]/g, '.').replace(/[٬]/g, ',');
}
const clock = (h, m) => `t${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
// Each number gets every meaning it could have: "1.500" may be 1500 or 1.5.
function readings(tok) {
  const out = new Set();
  const add = (s) => { const n = Number(s); if (Number.isFinite(n)) out.add('n' + n); };
  if (!/[.,'\u00a0\u202f]/.test(tok)) { add(tok); return out; }
  const thousands = /^\d{1,3}([.,'\u00a0\u202f]\d{3})+([.,]\d{1,2})?$/.exec(tok);
  if (thousands) {
    const dec = thousands[2] || '';
    add(tok.slice(0, tok.length - dec.length).replace(/\D/g, '') + (dec ? '.' + dec.slice(1) : ''));
  }
  if (/^\d+[.,]\d+$/.test(tok)) add(tok.replace(',', '.'));
  if (!out.size) for (const p of tok.split(/\D+/)) if (p) add(p);
  return out;
}
const AMPM = '(?:\\s*([ap])\\.?\\s?m\\b\\.?)?';
const NUMBER = new RegExp(`(\\d{1,2})[:](\\d{2})(?!\\d)${AMPM}|(\\d+(?:[.,'\\u00a0\\u202f]\\d+)*)${AMPM}`, 'gi');
// asFact: a fact offers all its meanings; an answer that says "7 AM" only matches a fact that says 7 AM.
export function numbers(text, asFact = false) {
  const s = plainDigits(text).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0');
  const found = [];
  for (const m of s.matchAll(NUMBER)) {
    if (m[1] !== undefined) {
      const h = +m[1], min = +m[2], half = m[3]?.toLowerCase();
      const c = new Set();
      if (half) c.add(clock((h % 12) + (half === 'p' ? 12 : 0), min));
      else { c.add(clock(h, min)); if (h <= 12 && !asFact) c.add(`amb${h % 12}:${m[2]}`); }
      if (asFact) c.add(`amb${h % 12}:${m[2]}`);
      if (asFact && min === 0) c.add('n' + h);
      found.push({ text: m[0].trim(), any: c });
    } else {
      const half = m[5]?.toLowerCase(), whole = m[4];
      if (half && /^\d{1,2}$/.test(whole)) {
        const c = new Set([clock((+whole % 12) + (half === 'p' ? 12 : 0), 0)]);
        if (asFact) { c.add('n' + +whole); c.add(`amb${+whole % 12}:00`); }
        found.push({ text: m[0].trim(), any: c });
      } else found.push({ text: whole, any: readings(whole) });
    }
  }
  return found;
}
const LINKS = /(?:https?:\/\/|www\.)[^\s<>"'“”]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\w.])@\w{3,}|(?<![\w@.-])(?:[a-z0-9-]+\.)+(?:com|net|org|io|co|et|shop|store|app|dev|me|info|biz|uk|de|fr|es|eu|us|ca|in|ke|ng|za|ly|gg|ai|site|online|xyz)\b(?:\/[^\s<>"'“”]*)?/gi;
const links = (s) => (s.match(LINKS) || []).map((x) => x.toLowerCase().replace(/[.,;:!?)\]።፣]+$/, '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''));

export function clean(text) {
  return String(text || '').replace(/\*\*|__|`/g, '').replace(/^#+\s*/gm, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

// Returns '' when the text holds only details that stand in the sources, or the reason it does not.
export function unsupported(text, sources, alsoAllowed = '') {
  const src = sources.join('\n');
  const have = new Set(numbers(src, true).flatMap((n) => [...n.any]));
  for (const n of numbers(alsoAllowed, true)) for (const v of n.any) have.add(v);
  const body = String(text).replace(/^\s*\d{1,2}[.)]\s+/gm, '');
  const linkText = links(src);
  for (const l of links(body)) if (!linkText.some((x) => x === l || x.startsWith(l + '/'))) return `link or address not in the facts: ${l}`;
  const noLinks = body.replace(LINKS, ' ');
  for (const n of numbers(noLinks)) if (![...n.any].some((v) => have.has(v))) return `number not in the facts: ${n.text}`;
  for (const c of new Set(body.match(/\p{Sc}/gu) || [])) if (!src.includes(c)) return `currency not in the facts: ${c}`;
  return '';
}

// The full check on one answer. `reply` is what the AI returned.
export function checkAnswer(reply, facts, question, { allowQuestionNumbers }) {
  if (!reply || typeof reply.answer !== 'string' || !Array.isArray(reply.fact_ids)) return { ok: false, why: 'the AI reply had the wrong shape' };
  const text = clean(reply.answer);
  if (!text) return { ok: false, why: 'the answer was empty' };
  if (text.length > 1500) return { ok: false, why: 'the answer was too long' };
  const used = [...new Set(reply.fact_ids)].map((id) => facts.find((f) => `fact_${f.id}` === id));
  if (!used.length) return { ok: false, why: 'no fact was named' };
  if (used.some((f) => !f)) return { ok: false, why: 'it named a fact that does not exist' };
  if (/fact_\d+|visitor_question|shop_facts/i.test(text)) return { ok: false, why: 'it repeated its own instructions' };
  const bad = unsupported(text, used.map((f) => `${f.topic}\n${f.body}`), allowQuestionNumbers ? question : '');
  return bad ? { ok: false, why: bad } : { ok: true, text, used };
}
