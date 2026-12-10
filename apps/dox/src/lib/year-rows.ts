/**
 * The rows of a year tool's table (Leap-Day Birthday, Lunar Birthday): how many, and how they
 * are made from a run of consecutive years. Content-free: the tool passes the row it builds.
 */

/** How many consecutive years the table draws, starting at the chosen one. */
export const ROW_COUNT = 8;

/**
 * One row for each of `count` consecutive years from `start`. A `start` that is `NaN` (a typed
 * year that is no integer) reaches `rowOf` as `NaN` for every row, so the tool draws its
 * NO SIGNAL row for each.
 */
export function yearSpan<Row>(
  start: number,
  count: number,
  rowOf: (year: number) => Row,
): Row[] {
  return Array.from({ length: count }, (_, i) => rowOf(start + i));
}
