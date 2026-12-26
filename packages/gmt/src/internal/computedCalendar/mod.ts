/** `a` modulo `b` with the sign of `b`, so a negative `a` still lands in `0` to `b - 1`. */
export function mod(a: number, b: number): number {
  return ((a % b) + b) % b;
}
