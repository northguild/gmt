import { readBahaiDate } from "../../../internal/computedCalendar/bahai";
import type { BahaiCalendarDate } from "../../../types/bahai-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Baháʼí (Badíʿ) calendar.
 *
 * Temporal has no calendar id for the Baháʼí calendar, so the fields come from an ISO date and the
 * result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - A Badíʿ day starts at sunset. The result is the Badíʿ day that ends at sunset on the given ISO
 *   date, so it is right for the daylight hours. After sunset, pass the next ISO date.
 * - Range: 172 to 361 BE, ISO `2015-03-21` to `2205-03-20`; any other date is `null`. Before 172 BE
 *   the Baháʼí communities of the East and the West kept different dates. From 222 BE the dates are
 *   computed, and the Baháʼí World Centre has not published them yet.
 * - Checked against: Baháʼí World Centre, _Badíʿ dates 172 to 221 BE_, Tables A and B.
 * - Each year starts on the day of the March equinox at Tehran, computed and not read from a table.
 * - Nineteen months of 19 days (`M01` to `M18`, then `M20`), with Ayyám-i-Há (`M19`, 4 or 5 days)
 *   between `M18` and `M20`. Each code holds the month's ordinal number.
 * - Ayyám-i-Há occurs every year, so it has a plain code, `M19`. The community counts ʿAláʾ as the
 *   19th month; its code here is `M20`, because Ayyám-i-Há has a code of its own.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-03-21"
 * @returns the date's Baháʼí calendar fields, or null on invalid input or a date outside the range
 *
 * @example convertDateToBahaiCalendar("2026-03-21") // { year: 183, month: 1, monthCode: "M01", day: 1, dayOfYear: 1, daysInMonth: 19, daysInYear: 365, monthsInYear: 20, inLeapYear: false }
 * @example convertDateToBahaiCalendar("2016-02-26")?.monthCode // "M19" (Ayyám-i-Há)
 * @example convertDateToBahaiCalendar("2016-03-01")?.month // 20 (ʿAláʾ, code "M20")
 * @example convertDateToBahaiCalendar("2015-03-20") // null (before 172 BE)
 * @example convertDateToBahaiCalendar("2024-02-30") // null
 * @example convertDateToBahaiCalendar("2026-03-21T10:00") // null
 */
export function convertDateToBahaiCalendar(
  value: string,
): BahaiCalendarDate | null {
  try {
    return readBahaiDate(value);
  } catch {
    return null;
  }
}
