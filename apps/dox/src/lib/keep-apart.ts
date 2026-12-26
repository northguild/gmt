/**
 * Moves levels on a 0 to 100 scale apart so no two are closer than `gap`, keeping their order and
 * staying inside the scale: what a chart does to end labels that would meet. Deterministic: a
 * sort, one pass up and one pass down.
 */
export function keepApart(levels: readonly number[], gap: number): number[] {
  const order = levels
    .map((level, i) => ({ level, i }))
    .sort((a, b) => a.level - b.level || a.i - b.i);
  for (let k = 1; k < order.length; k++) {
    order[k]!.level = Math.max(order[k]!.level, order[k - 1]!.level + gap);
  }
  for (let k = order.length - 1; k >= 0; k--) {
    const next = order[k + 1];
    const ceiling = next === undefined ? 100 : next.level - gap;
    order[k]!.level = Math.min(order[k]!.level, ceiling);
  }
  const out = levels.map(() => 0);
  for (const o of order) out[o.i] = Math.round(o.level * 1000) / 1000;
  return out;
}
