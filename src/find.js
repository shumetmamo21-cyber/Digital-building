// Finding things in the owner's lists. Big and small letters, accents and the Amharic letters that sound alike count as the same.
const SAME = [[0x1210, 0x1200, 7], [0x1280, 0x1200, 7], [0x1220, 0x1230, 8], [0x12d0, 0x12a0, 7], [0x1340, 0x1338, 7]], ALIKE = new Map([[0x1203, 0x1200], [0x12a3, 0x12a0]]);
for (const [from, to, n] of SAME) for (let i = 0; i < n; i++) ALIKE.set(from + i, ALIKE.get(to + i) || to + i);
export const fold = (s) => {
  let t = String(s ?? '').toLowerCase();
  if (/[^\u0000-\u007f]/.test(t)) t = t.normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[\u1200-\u135a]/g, (c) => { const to = ALIKE.get(c.codePointAt(0)); return to ? String.fromCodePoint(to) : c; });
  return t.replace(/['’‘ʼ`´]/g, '').replace(/\s+/g, ' ').trim();
};
// The words somebody looks for. All of them have to be there.
export const wordsOf = (q) => [...new Set(fold(q).split(' ').filter(Boolean))].slice(0, 6);
export const has = (words, ...texts) => { const all = fold(texts.filter(Boolean).join(' ')); return words.every((w) => all.includes(w)); };
// A phone number is written in many ways: 0911 23 45 67, +251 911 234567.
export const digitsOf = (s) => String(s ?? '').replace(/\D/g, '').replace(/^(?:00)?251(?=\d{9}$)|^0+/, '');
