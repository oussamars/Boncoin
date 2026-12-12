/**
 * Optimal-string-alignment Damerau-Levenshtein distance (insert, delete, substitute, swap two adjacent
 * letters), with an early exit once `max` is exceeded. Returns `max + 1` when the distance is larger.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prevPrev: number[] = new Array(b.length + 1).fill(0);
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prevPrev[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prevPrev.splice(0, prevPrev.length, ...prev);
    prev = cur;
  }
  return Math.min(prev[b.length], max + 1);
}

/** Typo budget by word length: none under 4 letters, 1 up to 6, 2 from 7. */
export function typoBudget(token: string): number {
  if (token.length < 4 || /\d/.test(token)) return 0;
  return token.length >= 7 ? 2 : 1;
}
