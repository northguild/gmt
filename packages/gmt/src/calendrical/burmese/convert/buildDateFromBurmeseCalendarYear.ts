import { buildBurmeseDateFromYear } from "../../../internal/computedCalendar/burmese";

/**
 * Build the ISO 8601 date of a Burmese calendar year, month code and day.
 *
 * Temporal has no calendar id for the Burmese calendar, so the date comes back as ISO.
 *
 * - `year` is the lunar year, as `convertDateToBurmeseCalendar` gives it, not `solarYear`. To
 *   build a late Tagu day of ME 1385, pass year 1386. `year` and `day` must be integers and
 *   `monthCode` a string; nothing is converted.
 * - `monthCode` `M01`–`M12`, or `M03L` in a watat year; any other code, or `M03L` in a common
 *   year, returns `""`.
 * - `day` must exist in that month: Nayon 30 only in a big watat year. It never clamps.
 * - A date before `1855-04-15` (ME 1217 New Year's Day) or after `+275760-09-13` returns `""`.
 *   Every year below 1217 returns `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year lunar year, numbered as the ME year that begins in it
 * @param monthCode "M01" to "M12", or "M03L" for the intercalary month
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromBurmeseCalendarYear(1388, "M09", 12) // "2026-12-21"
 * @example buildDateFromBurmeseCalendarYear(1386, "M01", 8) // "2024-04-16"
 * @example buildDateFromBurmeseCalendarYear(1377, "M03L", 15) // "2015-07-01"
 * @example buildDateFromBurmeseCalendarYear(1388, "M03", 30) // "2026-06-14"
 * @example buildDateFromBurmeseCalendarYear(1386, "M03", 30) // "" (Nayon has 29 days)
 * @example buildDateFromBurmeseCalendarYear(1386, "M03L", 1) // "" (1386 is a common year)
 * @example buildDateFromBurmeseCalendarYear(1217, "M01", 28) // "" (before the range)
 */
export function buildDateFromBurmeseCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildBurmeseDateFromYear(year, monthCode, day);
  } catch {
    return "";
  }
}
