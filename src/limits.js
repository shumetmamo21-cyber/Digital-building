// Counts recent tries in memory. It resets on a restart, and suits one running copy of the app.
export class Limiter {
  hits = new Map();
  constructor(now) { this.now = now; }
  // True when this try is allowed: at most `max` within `ms`.
  ok(key, max, ms) {
    const t = this.now();
    let h = this.hits.get(key);
    if (!h || t >= h.until) this.hits.set(key, (h = { n: 0, until: t + ms }));
    h.n++;
    if (this.hits.size > 50000) this.sweep();
    return h.n <= max;
  }
  used(key) { const h = this.hits.get(key); return h && this.now() < h.until ? h.n : 0; }
  sweep() {
    const t = this.now();
    for (const [k, h] of this.hits) if (t >= h.until) this.hits.delete(k);
    if (this.hits.size > 50000) for (const k of [...this.hits.keys()].slice(0, 25000)) this.hits.delete(k);
  }
}
