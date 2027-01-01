// Any script's digits become 0-9.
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
      while (c - zero < 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--;
      return String(c - zero);
    })
    .replace(/٫/g, '.').replace(/٬/g, ',').replace(/٪/g, '%');
}
// People type the apostrophe of a word such as "danda'a" in many ways, as their keyboard gives it. All of them count as the same one.
// The small signs for vowels in Arabic, and the line that makes a word longer, say nothing: "بِرّ" is "بر", and "برًّا" behind a number is birr too, while elsewhere it says "over land". Hardly anybody types them, and the AI sometimes does.
export const noVowels = (s) => (/[\u0640\u064b-\u0652\u0670]/.test(s) ? s.replace(/(?<=(?:\p{Nd}|مئة|مائة|ألف|آلاف|مليون)\s*)ب\u0650?ر[\u064b\u0651]+ا(?!\p{L})/gu, 'بر').replace(/[\u0640\u064b-\u0652\u0670]/g, '') : s);
export const oneMark = (s) => noVowels(s).replace(/[\u2019\u02bc\u2018\u02bb\u02b9\u02c8\u2032\u00b4\u0060\uff07\ua78c]/g, "'");
// Without the questions in it. Most texts have none, and one look says so.
const ASKS = /[?？؟፧]/;
export const unasked = (s, to) => (ASKS.test(s) ? s.replace(/[^.!?።؟\n]*[?？؟፧]/gu, to) : s);
