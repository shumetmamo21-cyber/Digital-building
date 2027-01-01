// A stand-in for the AI, for tests and for trying the app without a key. It only matches words, and
// gives back a fact's own text. It is not intelligent, and the app will not use it in production by accident.
import { oneMark } from '../digits.js';
import { guessLang } from '../lang.js';
import { once } from '../once.js';

const STOP = new Set('the a an is are do does you your can i my me it to of in on for and or how much what where there we with have this that will if at be cost costs price one item anything when which any please tell about ነው ስንት ብር እቃ እችላለሁ meeqa meeshaa nan ni kana dha hanga keessatti qarshii guyyaa'.split(' '));
export const words = once((s) => oneMark(s.toLowerCase()).replace(/'/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w)), 20000);
const hit = (a, b) => {
  if (a === b) return 1;
  if (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a))) return 0.9;
  if (/[\u1200-\u137f]/.test(a) && a.length > 2 && b.length > 2 && a.slice(0, 3) === b.slice(0, 3)) return 0.8;
  return a.length > 5 && b.length > 5 && a.slice(0, 6) === b.slice(0, 6) ? 0.8 : 0;
};
export function standin(ms = 0) {
  const done = (data) => Promise.resolve({ data, cost: 0 });
  // Sometimes quicker and sometimes slower, as a real one is.
  const slow = (part, fn) => (!ms ? fn : (i) => new Promise((r) => { setTimeout(r, ms * part * (0.5 + Math.random())); }).then(() => fn(i)));
  const self = {
    name: 'standin',
    answer({ facts, question }) {
      const language = guessLang(question) || 'en';
      const base = { fact_ids: [], answer: '', missing: '', language };
      if (/^\s*(hi|hello|hey|selam|ሰላም|akkam|hola|bonjour|hallo|olá|مرحبا)[\s!.?።]*$/iu.test(question)) return done({ ...base, kind: 'greeting' });
      if (/^\s*(thanks?|thank you|bye|አመሰግናለሁ|galatoomaa?|gracias|merci|danke)[\s!.?።]*$/iu.test(question)) return done({ ...base, kind: 'thanks' });
      const asked = words(question);
      let best = null, top = 0;
      for (const f of facts) {
        const topic = words(f.topic), body = words(f.body);
        let s = 0;
        for (const a of asked) s += Math.max(0, ...topic.map((b) => hit(a, b)), ...body.map((b) => hit(a, b) * 0.4));
        if (s > top) { top = s; best = f; }
      }
      if (!best || top < 0.75) return done({ ...base, kind: 'unknown' });
      return done({ ...base, kind: 'answer', fact_ids: [`fact_${best.id}`], answer: best.body });
    },
    check: () => done({ supported: true, reason: 'stand-in' }),
    look: () => done({ wants: 'stand-in', decides: 'stand-in', says: 'stand-in', wrong: 'nothing', match: true }),
    post: ({ fact }) => done({ post: fact.body }),
    // One fact from each line, with its first words as the topic.
    facts: ({ text }) => done({ facts: text.split('\n').map((l) => l.trim()).filter((l) => l.length > 15).slice(0, 40).map((l) => { const m = /^([^:]{2,60}):\s+(.+)$/.exec(l); return m ? { topic: m[1], fact: m[2] } : { topic: l.split(' ').slice(0, 3).join(' '), fact: l }; }) }),
    write: ({ idea }) => done({ post: idea }),
  };
  return { ...self, answer: slow(1, self.answer), check: slow(0.75, self.check), look: slow(0.75, self.look) };
}
