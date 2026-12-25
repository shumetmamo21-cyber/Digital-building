// Finding things in the owner's lists. Big and small letters, accents and the Amharic letters that sound alike count as the same.
const SAME = [[0x1210, 0x1200, 7], [0x1280, 0x1200, 7], [0x1220, 0x1230, 8], [0x12d0, 0x12a0, 7], [0x1340, 0x1338, 7]], ALIKE = new Map([[0x1203, 0x1200], [0x12a3, 0x12a0]]);
for (const [from, to, n] of SAME) for (let i = 0; i < n; i++) ALIKE.set(from + i, ALIKE.get(to + i) || to + i);
export const fold = (s) => {
  let t = String(s ?? '').toLowerCase();
  // Plain Amharic has no accents to take away, and leaving that step out makes looking through many chats much faster.
  // NFD, not NFKD: some single signs would turn into a whole sentence there, and a chat full of them would hold everybody up.
  if (/[^\u0000-\u007f\u1200-\u137c\u2010-\u201d]/.test(t)) t = t.normalize('NFD').replace(/\p{M}+/gu, '').replace(/[\uff10-\uff19]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  if (/[\u1200-\u135a]/.test(t)) t = t.replace(/[\u1200-\u135a]/g, (c) => { const to = ALIKE.get(c.codePointAt(0)); return to ? String.fromCodePoint(to) : c; });
  return t.replace(/['’‘ʼ`´]/g, '').replace(/\s+/g, ' ').trim();
};
// The words somebody looks for. All of them have to be there. Signs that stand for nothing find nothing.
export const wordsOf = (q) => { const all = [...new Set(fold(q).split(' ').filter(Boolean))]; return all.length || !String(q ?? '').trim() ? all : ['\u0000']; };
// Looks through a long list in small steps, so that everybody else is served in between. `size` is about how much text one of them has.
export async function sift(list, size, fits, stop = () => false) {
  const hits = []; let done = 0;
  for (const x of list) {
    if (stop()) break;
    if (fits(x)) hits.push(x);
    done += size(x) + 200;
    if (done > 200000) { done = 0; await new Promise((r) => { setImmediate(r); }); }
  }
  return hits;
}
export const has = (words, ...texts) => { const all = fold(texts.filter(Boolean).join(' ')); return words.every((w) => all.includes(w)); };
// A phone number is written in many ways: 0911 23 45 67, +251 911 234567, or only its last four digits.
const digits = (s) => String(s ?? '').replace(/\D/g, '');
export function isPhone(typed, stored) {
  if (!/^[+\d\s()./-]+$/.test(typed)) return false;
  const want = digits(typed).replace(/^00(?=251)/, ''), raw = digits(stored), short = raw.replace(/^(?:00)?251(?=\d{9}$)|^0(?=\d{9}$)/, '');
  return want.length > 3 && [raw, `0${short}`, `251${short}`].some((x) => x.includes(want));
}
