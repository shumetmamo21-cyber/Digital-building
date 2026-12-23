// Counts recent tries in memory. It resets on a restart, and suits one running copy of the app.
// Tries at a password or a code are kept apart, so that a flood of other visitors never makes the app forget them.
const GUARDED = /^(?:login|second|setup|pw|forgot|reset|confirm|signup)/, MOST = 50000;
export class Limiter {
  hits = new Map();
  held = new Map();
  constructor(now) { this.now = now; }
  // True when this try is allowed: at most `max` within `ms`.
  ok(key, max, ms) {
    const t = this.now();
    const map = this.of(key);
    let h = map.get(key);
    // When the clock was put back, an old count would last for hours. It starts again.
    if (!h || t >= h.until || t < h.from) map.set(key, (h = { n: 0, from: t, until: t + ms }));
    h.n++;
    if (map.size > MOST) this.sweep();
    return h.n <= max;
  }
  of(key) { return GUARDED.test(key) ? this.held : this.hits; }
  used(key) { const h = this.of(key).get(key), t = this.now(); return h && t < h.until && t >= h.from ? h.n : 0; }
  sweep() {
    const t = this.now();
    for (const map of [this.hits, this.held]) {
      for (const [k, h] of map) if (t >= h.until || t < h.from) map.delete(k);
      if (map.size > MOST) for (const k of [...map.keys()].slice(0, MOST / 2)) map.delete(k);
    }
  }
}
