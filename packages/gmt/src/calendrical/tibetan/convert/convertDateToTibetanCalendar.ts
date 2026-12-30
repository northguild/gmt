import { readKalacakraDate } from "../../../internal/computedCalendar/kalacakraDates";
import { tibetanFieldsAt } from "../../../internal/computedCalendar/tibetan";
import type { TibetanCalendarDate } from "../../../types/tibetan-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Tibetan calendar.
 *
 * Temporal has no calendar id for this calendar, so the fields come from an ISO date and the
 * result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - The calendar is the Phugpa form, the most common of the versions in use inside and outside
 *   Tibet (Janson, section 1). The Men-Tsee-Khang almanacs follow it. Tsurphu, Bhutanese and the
 *   other Tibetan calendars are different, and GMT does not compute them.
 * - The rule is that of Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285).
 * - A day runs from dawn to dawn and takes the number of the lunar day current at its dawn, so a
 *   number can be missing or printed on two days. The result is for the civil date whose dawn it
 *   is. A published almanac can differ by one day number when a lunar day ends close to dawn.
 * - A leap month takes the number of the month before it and comes after it: `M05`, then
 *   `M05L`. Almanacs print `M05L` as their leap sixth month.
 * - Evidence: the rule matches a page of a printed 2003 almanac and 1,823 of 1,826 days of a
 *   published calendar for 2022-2026. No printed almanac from before 2003 was checked; earlier
 *   dates rest on the rule and on the starting values of texts from 1681, 1687 and 1927.
 * - `year` is the Gregorian year in which the calendar year starts, in all present use. The mean
 *   year is 365.2706 days (Janson section 12), so New Year drifts later by about a day in 35
 *   years; far in the future the two can part, and `year` is then a count.
 * - Range: `1447-01-26` (New Year 1447) to `+275760-09-13`; outside it, `null`.
 * - Checked against: a page of a printed almanac of 2003, the FPMT Tibetan calendar, 2022 to 2026,
 *   and Janson, _Tibetan calendar mathematics_, Tables 1 and 9.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2025-02-28"
 * @returns the date's Tibetan calendar fields, or null on invalid input
 *
 * @example convertDateToTibetanCalendar("2025-11-20") // { year: 2025, month: 9, monthCode: "M09", day: 30, repeatedDay: "second", dayOfYear: 266, daysInMonth: 30, daysInYear: 355, monthsInYear: 12, inLeapYear: false, rabjung: 17, yearInRabjung: 39, royalYear: 2152 }
 * @example convertDateToTibetanCalendar("2024-02-10")?.royalYear // 2151 (Losar, New Year of 2024)
 * @example convertDateToTibetanCalendar("2000-02-06")?.monthCode // "M00L" (New Year in a leap month)
 * @example convertDateToTibetanCalendar("2025-11-10")?.day // 21 (20 is skipped)
 * @example convertDateToTibetanCalendar("1447-01-25") // null (before the range)
 * @example convertDateToTibetanCalendar("2024-02-30") // null
 */
export function convertDateToTibetanCalendar(
  value: string,
): TibetanCalendarDate | null {
  try {
    return readKalacakraDate(tibetanFieldsAt, value);
  } catch {
    return null;
  }
}
