import { readLaoLunarDate } from "../../../internal/computedCalendar/laoLunar";
import type { LaoLunarCalendarDate } from "../../../types/southeast-asian-lunar-date";

/**
 * Read an ISO 8601 date as a date in the Lao lunar calendar.
 *
 * Temporal has no calendar id for the Lao lunar calendar, so the fields come from an ISO date
 * and the result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - A month has 29 or 30 days, in turn: waxing days 1–14, full moon on 15, waning after, new moon
 *   on the last day.
 * - The month names are Chiang (`M01`), Nyi (`M02`), then the months are numbered.
 * - A leap-month year has 13 months and 384 days: it adds the 30-day month `M07L`, the first
 *   month 8, before `M08`. A leap-day year has 355 days: month 7 has 30. No year has both.
 * - `inLeapYear` is about the leap month only, so a 355-day year answers `false`.
 * - `year` is the lunar year, from day 1 of month 1, numbered by the solar New Year it contains;
 *   for years near the present that is the Buddhist year that begins in it. `buddhistYear` is the
 *   year number printed on that day. It changes on solar New Year's Day. For years near the
 *   present that is in mid-April: CE + 543 from that day to 31 December, and CE + 542 before it.
 * - Range: from 1954-11-26 (day 1 of month 1 of 2498) to `+275760-09-13`; outside it,
 *   `null`. The range starts with the lunar year that holds the first published date checked.
 * - Checked against: the printed calendars of 1955, 1956 and 1967 that Dupertuis reproduces (_Le
 *   calcul du calendrier laotien_), and dated reports of 2015, 2019 and 2022 to 2026.
 * - Each country announces its own holy days. This result is not an official calendar.
 * - Future years follow the rule. A date announced later that differs needs a new release of this
 *   library.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-22"
 * @returns the date's Lao lunar calendar fields, or null on invalid input
 *
 * @example convertDateToLaoLunarCalendar("2026-12-22") // { year: 2570, month: 1, monthCode: "M01", day: 13, dayOfYear: 13, daysInMonth: 29, daysInYear: 354, monthsInYear: 12, inLeapYear: false, moonPhase: "waxing", fortnightDay: 13, buddhistYear: 2569 }
 * @example convertDateToLaoLunarCalendar("2026-06-29")?.monthCode // "M07L"
 * @example convertDateToLaoLunarCalendar("2024-04-15")?.buddhistYear // 2566 (year 2567)
 * @example convertDateToLaoLunarCalendar("1954-11-25") // null (before the range)
 * @example convertDateToLaoLunarCalendar("2024-02-30") // null
 */
export function convertDateToLaoLunarCalendar(
  value: string,
): LaoLunarCalendarDate | null {
  try {
    return readLaoLunarDate(value);
  } catch {
    return null;
  }
}
