// Arabic is written from right to left. A number that is written in groups, such as 0911 22 33 44 or 1000 1234 5678 9, would then show its groups in
// the wrong order, and somebody would call or pay a wrong number. Two marks that nobody sees keep it in one piece. Links stay as they are.
const ARABIC = /[\u0600-\u06ff]/, NUMBER = /https?:\/\/\S+|\+?\d(?:[ ()-]{0,2}\d){6,}/g;
export const keepNumbers = (s) => (ARABIC.test(s) ? String(s).replace(NUMBER, (x) => (/^\+?\d/.test(x) && /[ ()+-]/.test(x) ? `\u2066${x}\u2069` : x)) : s);
