import { readThaiLunarDate } from "../../../internal/computedCalendar/thaiLunar";
import type { ThaiLunarCalendarDate } from "../../../types/southeast-asian-lunar-date";

/**
 * Read an ISO 8601 date as a date in the Thai lunar calendar.
 *
 * Temporal has no calendar id for the Thai lunar calendar, so the fields come from an ISO date
 * and the result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - A month has 29 or 30 days, in turn: waxing days 1–14, full moon on 15, waning after, new moon
 *   on the last day.
 * - The month names are Ai (`M01`), Yi (`M02`), then the months are numbered.
 * - A leap-month year has 13 months and 384 days: it adds the 30-day month `M07L`, the first
 *   month 8, before `M08`. A leap-day year has 355 days: month 7 has 30. No year has both.
 * - `inLeapYear` is about the leap month only, so a 355-day year answers `false`.
 * - `year` is the lunar year, from day 1 of month 1, numbered by the solar New Year it contains;
 *   for years near the present that is the Buddhist year that begins in it. `buddhistYear` is the
 *   year number printed on that day: CE + 543, changing on 1 January, the number Temporal's
 *   `buddhist` calendar gives.
 * - Range: from 1991-12-07 (day 1 of month 1 of 2535) to `+275760-09-13`; outside it,
 *   `null`. The range starts with the first lunar year that has a published holiday list to check
 *   against.
 * - Checked against: the Bank of Thailand's holiday lists for financial institutions, 1992 to 2027.
 * - In 1995, 1996 and 1997 the published Thai calendar starts the lunar year one day before the
 *   general rule, and GMT follows the published calendar.
 * - Each country announces its own holy days. This result is not an official calendar.
 * - Future years follow the rule. A date announced later that differs needs a new release of this
 *   library.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-22"
 * @returns the date's Thai lunar calendar fields, or null on invalid input
 *
 * @example convertDateToThaiLunarCalendar("2026-12-22") // { year: 2570, month: 1, monthCode: "M01", day: 13, dayOfYear: 13, daysInMonth: 29, daysInYear: 354, monthsInYear: 12, inLeapYear: false, moonPhase: "waxing", fortnightDay: 13, buddhistYear: 2569 }
 * @example convertDateToThaiLunarCalendar("2026-06-29")?.monthCode // "M07L"
 * @example convertDateToThaiLunarCalendar("2025-01-01")?.buddhistYear // 2568 (year 2568)
 * @example convertDateToThaiLunarCalendar("1991-12-06") // null (before the range)
 * @example convertDateToThaiLunarCalendar("2024-02-30") // null
 */
export function convertDateToThaiLunarCalendar(
  value: string,
): ThaiLunarCalendarDate | null {
  try {
    return readThaiLunarDate(value);
  } catch {
    return null;
  }
}
