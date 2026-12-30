import { ARMENIAN_CALENDAR } from "../../../internal/computedCalendar/armenian";
import { buildComputedDate } from "../../../internal/computedCalendar/buildDate";

/**
 * Build the ISO 8601 date of an Armenian calendar year, month code and day.
 *
 * Temporal has no calendar id for the Armenian calendar, so the date comes back as ISO.
 *
 * - `year` is the arithmetic year (1 began on 13 July 552 in ISO terms, 11 July 552 Julian).
 *   `year` and `day` must be integers and `monthCode` a string; nothing is converted.
 * - `monthCode` must be `"M01"` to `"M13"` exactly. `"M13"` is the 5 days that close the year.
 *   `"M14"`, `"M05L"`, `"m05"` and `"M5"` give `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`). For example, `M13` has no day 6.
 * - Returns the `Temporal.PlainDate#toString()` form, or `""` outside TC39 `ISODateWithinLimits`
 *   (`-271821-04-19` to `+275760-09-13`).
 * - Never throws. Cost: O(1).
 *
 * @param year arithmetic Armenian year
 * @param monthCode "M01" to "M13"
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromArmenianCalendarYear(1476, "M06", 1) // "2026-12-18"
 * @example buildDateFromArmenianCalendarYear(1476, "M13", 5) // "2027-07-20"
 * @example buildDateFromArmenianCalendarYear(1, "M01", 1) // "0552-07-13"
 * @example buildDateFromArmenianCalendarYear(0, "M13", 5) // "0552-07-12"
 * @example buildDateFromArmenianCalendarYear(1476, "M13", 6) // "" (month 13 has 5 days)
 * @example buildDateFromArmenianCalendarYear(1476, "M14", 1) // ""
 */
export function buildDateFromArmenianCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildComputedDate(ARMENIAN_CALENDAR, year, monthCode, day);
  } catch {
    return "";
  }
}
