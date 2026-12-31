import { readArmenianDate } from "../../../internal/computedCalendar/armenian";
import type { ArmenianCalendarDate } from "../../../types/armenian-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Armenian calendar.
 *
 * The Armenian calendar dates manuscripts, chronicles and inscriptions in Armenian, and Temporal
 * has no calendar id for it, so the fields come from an ISO date and the result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - Twelve months of 30 days (`M01` to `M12`), then `M13` with 5 days; every year has 365 days.
 * - Year 1 began on ISO `0552-07-13`; year 0 and negative years run back from it.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: Reingold and Dershowitz, _Calendrical Calculations_, Appendix C, 33 sample
 *   dates.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-18"
 * @returns the date's Armenian calendar fields, or null on invalid input
 *
 * @example convertDateToArmenianCalendar("2026-12-18") // { year: 1476, month: 6, monthCode: "M06", day: 1, dayOfYear: 151, daysInMonth: 30, daysInYear: 365, monthsInYear: 13, inLeapYear: false }
 * @example convertDateToArmenianCalendar("2027-07-20")?.monthCode // "M13"
 * @example convertDateToArmenianCalendar("0552-07-13")?.year // 1
 * @example convertDateToArmenianCalendar("0552-07-12")?.year // 0
 * @example convertDateToArmenianCalendar("2024-02-30") // null
 * @example convertDateToArmenianCalendar("2024-01-07T00:00") // null
 */
export function convertDateToArmenianCalendar(
  value: string,
): ArmenianCalendarDate | null {
  try {
    return readArmenianDate(value);
  } catch {
    return null;
  }
}
