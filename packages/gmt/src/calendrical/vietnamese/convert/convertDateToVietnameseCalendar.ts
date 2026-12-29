import { readVietnameseDate } from "../../../internal/computedCalendar/vietnamese";
import type { VietnameseCalendarDate } from "../../../types/vietnamese-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Vietnamese lunar calendar.
 *
 * The Vietnamese calendar sets its months by the new moon, and Temporal has no calendar id for it, so
 * the fields come from an ISO date and the result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - A month starts on the day of the new moon and has 29 or 30 days.
 * - A leap month repeats the number of the month before it, with an `L`: `M02L` follows `M02`.
 * - Tết, the new year, is `M01` day 1.
 * - Months start at UTC+7. Northern Vietnam has counted this way since 1968 and all of Vietnam
 *   since 1976. Until then Southern Vietnam counted at UTC+8, so four of its months between 1968
 *   and 1975 start a day later, Tết of 1968 and 1969 among them. For those dates use the `chinese`
 *   calendar.
 * - From 1900 to 1967 the year, month and day are those of the Chinese calendar; calendars printed at
 *   the time can differ. Lunar 1967 ends with a 29-day month, so it has 354 days against China's 355.
 * - Range: `1900-01-31` to `2103-02-06`, lunar 1900 to lunar 2102; a date outside it is
 *   `null`.
 * - Checked against: Ho Ngoc Duc's table of lunar 1900 to 2102, and Aslaksen, _The Mathematics of
 *   the Chinese Calendar_, for 1968 to 1975. Of the table's 2,511 months, 5 start a day apart from
 *   GMT's: 1906 `M04`, 1925 `M01`, 2054 `M04`, 2077 `M10` and 2085 `M09`. In the last three the new
 *   moon falls within two minutes after midnight at UTC+7.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-20"
 * @returns the date's Vietnamese calendar fields, or null on invalid input
 *
 * @example convertDateToVietnameseCalendar("2026-12-20") // { year: 2026, month: 11, monthCode: "M11", day: 12, dayOfYear: 307, daysInMonth: 30, daysInYear: 354, monthsInYear: 12, inLeapYear: false }
 * @example convertDateToVietnameseCalendar("1985-01-21")?.monthCode // "M01"
 * @example convertDateToVietnameseCalendar("1985-03-21")?.monthCode // "M02L"
 * @example convertDateToVietnameseCalendar("1985-01-20")?.year // 1984
 * @example convertDateToVietnameseCalendar("1900-01-30") // null (before the first day)
 * @example convertDateToVietnameseCalendar("2103-02-07") // null (after the last day)
 * @example convertDateToVietnameseCalendar("2024-02-30") // null
 * @example convertDateToVietnameseCalendar("2024-01-07T00:00") // null
 */
export function convertDateToVietnameseCalendar(
  value: string,
): VietnameseCalendarDate | null {
  try {
    return readVietnameseDate(value);
  } catch {
    return null;
  }
}
