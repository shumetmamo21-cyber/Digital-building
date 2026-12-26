// Facts stay the same from one question to the next, and reading them takes a moment. So what was read is kept for a while: the last `most` texts.
// Only for functions whose result depends on nothing but this text, and is never changed by whoever asked.
export function once(read, most = 5000) {
  const kept = new Map();
  return (text) => {
    let r = kept.get(text); if (r !== undefined) return r;
    r = read(text); if (kept.size >= most) { let n = most / 5; for (const k of kept.keys()) { if (n-- < 1) break; kept.delete(k); } }
    kept.set(text, r); return r;
  };
}
