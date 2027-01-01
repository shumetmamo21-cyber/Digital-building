// The shop is closed today: a holiday, or "Close for today" in Telegram. Its usual hours are still among the facts, so "We are open from 9 AM to 6 PM" is
// a true sentence of the shop and the wrong answer to "Are you open today?". Plain code knows the closed days, so it doesn't leave this to the AI.
import { OPEN, SHUT, SHUTS } from './claims.js';
import { tellsHours } from './hours.js';

const NOW = /(?<!\p{L})(?:today|tonight|now|right now|at the moment|currently|this (?:morning|afternoon|evening)|still open|zare|zarie|ahun|har'?a|amma|hoy|ahora|aujourd'hui|maintenant|ce soir|hoje|agora|heute|jetzt|gerade)(?!\p{L})|ዛሬ|አሁን|ዛሬም|اليوم|الآن|الان/iu;
const OTHER = /(?<!\p{L})(?:tomorrow|next (?:week|month)|nege|boru|mañana|demain|amanhã|morgen)(?!\p{L})|ነገ|غدا/iu;
// `away` is { from, to } of the closed days or null, and `today` the date where the shop is. It returns what is wrong with the answer, or ''.
export function openWhileClosed(question, answer, away, today) {
  if (!away || today < away.from || today > away.to || !NOW.test(question) || OTHER.test(question)) return '';
  if (SHUT.test(answer) || SHUTS.test(answer)) return '';
  return OPEN.test(answer) || tellsHours(answer) ? 'the shop is closed today, and the answer gives its usual hours. Say that it is closed, and until when' : '';
}
