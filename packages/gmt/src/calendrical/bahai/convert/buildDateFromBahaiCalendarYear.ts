import { buildBahaiDateFromYear } from "../../../internal/computedCalendar/bahai";

/**
 * Build the ISO 8601 date of a Baháʼí (Badíʿ) calendar year, month code and day.
 *
 * Temporal has no calendar id for the Baháʼí calendar, so the date comes back as ISO. A Badíʿ day
 * starts at sunset; the date is the ISO date on which that Badíʿ day ends.
 *
 * - `year` is the Badíʿ year, 172 to 361. `year` and `day` must be integers and `monthCode` a
 *   string; nothing is converted.
 * - `monthCode` must be `"M01"` to `"M19"` or `"M18L"` exactly. `"M18L"` is Ayyám-i-Há. `"M19L"`,
 *   `"M20"`, `"m01"` and `"M1"` give `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`). For example, no month has a day 20, and `"M18L"` has day 5 only in a 366-day year.
 * - Returns the `Temporal.PlainDate#toString()` form, or `""` outside 172 to 361 BE.
 * - Never throws. Cost: O(1).
 *
 * @param year Badíʿ year, 172 to 361
 * @param monthCode "M01" to "M19", or "M18L" for Ayyám-i-Há
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromBahaiCalendarYear(183, "M01", 1) // "2026-03-21"
 * @example buildDateFromBahaiCalendarYear(183, "M02", 13) // "2026-04-21" (the first day of Riḍván)
 * @example buildDateFromBahaiCalendarYear(174, "M18L", 5) // "2018-03-01"
 * @example buildDateFromBahaiCalendarYear(172, "M18L", 5) // "" (Ayyám-i-Há has 4 days in 172 BE)
 * @example buildDateFromBahaiCalendarYear(183, "M01", 20) // "" (a month has 19 days)
 * @example buildDateFromBahaiCalendarYear(171, "M01", 1) // "" (before 172 BE)
 */
export function buildDateFromBahaiCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildBahaiDateFromYear(year, monthCode, day);
  } catch {
    return "";
  }
}
