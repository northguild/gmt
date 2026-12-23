/**
 * The weeks of a month page: the month's ISO dates placed in Monday-first rows of seven, with
 * `null` for a day of the month before or after. Always six rows, the most a month needs, so a
 * page never changes height. Pure: the caller says on which weekday the month starts and holds the
 * calendar; nothing here reads a date.
 */

const WEEK = 7;
const ROWS = 6;

/** A month page: six rows of seven ISO dates, Monday first, `null` where it has no day. */
export type MonthWeeks = readonly (readonly (string | null)[])[];

/** `firstWeekday` is the ISO weekday of the first date, 1 (Monday) to 7 (Sunday). */
export function monthWeeks(
  dates: readonly string[],
  firstWeekday: number,
): (string | null)[][] {
  const lead = firstWeekday - 1;
  return Array.from({ length: ROWS }, (_, week) =>
    Array.from({ length: WEEK }, (_, col) => {
      const index = week * WEEK + col - lead;
      return dates[index] ?? null;
    }),
  );
}
