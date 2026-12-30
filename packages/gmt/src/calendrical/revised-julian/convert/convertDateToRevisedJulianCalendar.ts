import { REVISED_JULIAN_CALENDAR } from "../../../internal/computedCalendar/revisedJulian";
import { readJulianFamilyDate } from "../../../internal/computedCalendar/julianFamily";
import type { RevisedJulianCalendarDate } from "../../../types/revised-julian-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Revised Julian calendar (Milanković, adopted 1923;
 * proleptic, years from January 1).
 *
 * No Temporal or RFC 9557 form exists for this calendar, so the result is a plain object. It equals the
 * Gregorian calendar from 1600-03-01 to 2800-02-28 and first differs at 2800-02-29.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - Years start on January 1 and year 0 is 1 BCE (`era: "bce"`, `eraYear: 1`).
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Computed by rule; no published table was compared.
 * - Returns a fresh object each call and never throws.
 *
 * @param value ISO 8601 calendar date, such as "2024-12-25"
 * @returns the date's Revised Julian calendar fields, or null on invalid input
 *
 * @see convertDateToJulianCalendar for the Julian calendar
 *
 * @example convertDateToRevisedJulianCalendar("2800-02-29") // { year: 2800, month: 3, monthCode: "M03", day: 1, dayOfYear: 60, daysInMonth: 31, daysInYear: 365, monthsInYear: 12, inLeapYear: false, era: "ce", eraYear: 2800 }
 * @example convertDateToRevisedJulianCalendar("2900-02-28")?.day // 29
 * @example convertDateToRevisedJulianCalendar("2900-02-28")?.inLeapYear // true
 * @example convertDateToRevisedJulianCalendar("2024-02-30") // null
 * @example convertDateToRevisedJulianCalendar("2024-12-25T00:00") // null
 */
export function convertDateToRevisedJulianCalendar(
  value: string,
): RevisedJulianCalendarDate | null {
  try {
    return readJulianFamilyDate(REVISED_JULIAN_CALENDAR, value);
  } catch {
    return null;
  }
}
