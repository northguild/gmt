import { readKhmerLunarDate } from "../../../internal/computedCalendar/khmerLunar";
import type { KhmerLunarCalendarDate } from "../../../types/southeast-asian-lunar-date";

/**
 * Read an ISO 8601 date as a date in the Khmer lunar calendar.
 *
 * Temporal has no calendar id for the Khmer lunar calendar, so the fields come from an ISO date
 * and the result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - A month has 29 or 30 days, in turn: waxing days 1–14, full moon on 15, waning after, new moon
 *   on the last day.
 * - The month names are Migasir (`M01`), Boss, Meak, Phalkun, Chaet, Pisakh, Jesth, Asadh, Srap, Phatrabot,
 *   Assoch and Kadek (`M12`). In a leap-month year the first Asadh is `M07L` and the second `M08`.
 * - A leap-month year has 13 months and 384 days: it adds the 30-day month `M07L`, the first
 *   month 8, before `M08`. A leap-day year has 355 days: month 7 has 30. No year has both.
 * - `inLeapYear` is about the leap month only, so a 355-day year answers `false`.
 * - `year` is the lunar year, from day 1 of month 1, numbered by the solar New Year it contains;
 *   for years near the present that is the Buddhist year that begins in it. `buddhistYear` is the
 *   year number printed on that day. It changes on the day after the full moon of Pisakh (`M06`
 *   day 16). For years near the present it is CE + 544 from that day to 31 December, and CE + 543
 *   before it.
 * - Range: from 1912-12-10 (day 1 of month 1 of 2457) to `+275760-09-13`; outside it,
 *   `null`. The range starts with the lunar year that holds the first published date checked.
 * - Checked against: Tum, _Khmer Chhankitek Calendar_, the Data Verification table, 1913 to 2005.
 * - Some printed calendars start lunar years 2540 and 2541 one day before the rule. No official
 *   Cambodian date for those years was found, and this function follows the rule.
 * - Each country announces its own holy days. This result is not an official calendar.
 * - Future years follow the rule. A date announced later that differs needs a new release of this
 *   library.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-22"
 * @returns the date's Khmer lunar calendar fields, or null on invalid input
 *
 * @example convertDateToKhmerLunarCalendar("2026-12-22") // { year: 2571, month: 1, monthCode: "M01", day: 13, dayOfYear: 13, daysInMonth: 29, daysInYear: 354, monthsInYear: 12, inLeapYear: false, moonPhase: "waxing", fortnightDay: 13, buddhistYear: 2570 }
 * @example convertDateToKhmerLunarCalendar("2026-06-29")?.monthCode // "M07L"
 * @example convertDateToKhmerLunarCalendar("2024-05-23")?.buddhistYear // 2568 (M06 16)
 * @example convertDateToKhmerLunarCalendar("1912-12-09") // null (before the range)
 * @example convertDateToKhmerLunarCalendar("2024-02-30") // null
 */
export function convertDateToKhmerLunarCalendar(
  value: string,
): KhmerLunarCalendarDate | null {
  try {
    return readKhmerLunarDate(value);
  } catch {
    return null;
  }
}
