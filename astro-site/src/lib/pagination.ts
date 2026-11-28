/**
 * The page numbers to show in a pagination bar: always the first and last
 * page, plus `radius` pages either side of the current one. A gap of more
 * than one page becomes 'gap' (rendered as an ellipsis); a gap of exactly one
 * page shows that page instead, since an ellipsis would hide nothing.
 *
 *   pageWindow(6, 13) -> [1, 'gap', 5, 6, 7, 'gap', 13]
 */
export function pageWindow(current: number, total: number, radius = 1): Array<number | 'gap'> {
  if (total <= 1) return [1];
  const keep = new Set<number>([1, total]);
  for (let n = current - radius; n <= current + radius; n++) {
    if (n >= 1 && n <= total) keep.add(n);
  }
  const sorted = [...keep].sort((a, b) => a - b);
  const out: Array<number | 'gap'> = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0) {
      const diff = sorted[i] - sorted[i - 1];
      if (diff === 2) out.push(sorted[i] - 1);
      else if (diff > 2) out.push('gap');
    }
    out.push(sorted[i]);
  }
  return out;
}
