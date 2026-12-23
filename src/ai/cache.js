// The AI keeps a shop's facts ready for a while, so that the next question about them costs a tenth. Putting them there costs more than
// just sending them: 1.25 times the price for five minutes, or twice the price for an hour. Each use starts that time again.
// Read on 23 December 2026: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
export const WRITE_5M = 1.25, WRITE_1H = 2, READ = 0.1;
const MINUTE = 60000, REMEMBER = 20, ENOUGH = 4, FORGET = 2 * 86400000;

// What the facts of one question cost, compared with sending them once at the normal price, when the last question was `gap` ago.
const first = (gap, hour) => (gap < (hour ? 60 : 5) * MINUTE ? READ : hour ? WRITE_1H : WRITE_5M);
// True when the last pauses between a shop's questions would have been cheaper with the one-hour cache.
export const hourIsCheaper = (gaps) => gaps.length >= ENOUGH && gaps.reduce((n, g) => n + first(g, true) - first(g, false), 0) < -0.001;

// Remembers when each shop's last questions came. Only in memory: after a restart it starts with the five-minute cache, and learns again.
export function rhythm(most = 5000) {
  const shops = new Map();
  return {
    // Called with each question. Says which cache to use for it.
    next(shopId, now) {
      const times = [...(shops.get(shopId) || []).filter((t) => t <= now && now - t < FORGET), now].slice(-REMEMBER - 1);
      shops.delete(shopId);
      shops.set(shopId, times);
      if (shops.size > most) shops.delete(shops.keys().next().value);
      return hourIsCheaper(times.slice(1).map((t, i) => t - times[i]));
    },
  };
}
