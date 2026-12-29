import { readKalacakraDate } from "../../../internal/computedCalendar/kalacakraDates";
import { mongolianFieldsAt } from "../../../internal/computedCalendar/mongolian";
import type { MongolianCalendarDate } from "../../../types/mongolian-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Mongolian calendar.
 *
 * Temporal has no calendar id for this calendar, so the fields come from an ISO date and the
 * result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - The calendar is New Genden (Tögsbuyant), the one used in Mongolia. Inner Mongolia reportedly
 *   uses another, the "yellow system", which seems to be a version of the Chinese calendar (Janson,
 *   section A.11).
 * - The rule is that of Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285).
 * - A day runs from dawn to dawn and takes the number of the lunar day current at its dawn, so a
 *   number can be missing or printed on two days. The result is for the civil date whose dawn it
 *   is. A published almanac can differ by one day number when a lunar day ends close to dawn.
 * - A leap month takes the number of the month before it and comes after it: `M05`, then
 *   `M05L`. Almanacs print `M05L` as their leap sixth month.
 * - Evidence: New Years 1989-2026, a few dated days and Janson's calculated tables. No printed
 *   day-by-day almanac was found, so single day numbers are less well tested than New Years.
 * - `year` is the Gregorian year in which the calendar year starts, in all present use. The mean
 *   year is 365.2706 days (Janson section 12), so New Year drifts later by about a day in 35
 *   years; far in the future the two can part, and `year` is then a count.
 * - Range: `1747-02-10` (New Year 1747) to `+275760-09-13`; outside it, `null`.
 * - Checked against: Mongolian Wikipedia, _Цагаан сар_, New Years 1989 to 2025, and Janson,
 *   _Tibetan calendar mathematics_, Table 9. For 2026 the first lists 17 February; Janson and a
 *   Mongolian news report give the 18th, as GMT does.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2025-02-28"
 * @returns the date's Mongolian calendar fields, or null on invalid input
 *
 * @example convertDateToMongolianCalendar("2025-02-22") // { year: 2024, month: 13, monthCode: "M12", day: 24, repeatedDay: "second", dayOfYear: 379, daysInMonth: 30, daysInYear: 385, monthsInYear: 13, inLeapYear: true, rabjung: 17, yearInRabjung: 38 }
 * @example convertDateToMongolianCalendar("2025-03-01")?.day // 2 (New Year 2025; 1 is skipped)
 * @example convertDateToMongolianCalendar("2024-11-02")?.monthCode // "M10"
 * @example convertDateToMongolianCalendar("1747-02-09") // null (before the range)
 * @example convertDateToMongolianCalendar("2024-02-30") // null
 */
export function convertDateToMongolianCalendar(
  value: string,
): MongolianCalendarDate | null {
  try {
    return readKalacakraDate(mongolianFieldsAt, value);
  } catch {
    return null;
  }
}
