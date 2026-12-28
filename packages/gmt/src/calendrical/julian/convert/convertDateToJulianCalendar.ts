import { JULIAN_CALENDAR } from "../../../internal/computedCalendar/julian";
import { readJulianFamilyDate } from "../../../internal/computedCalendar/julianFamily";
import type { JulianCalendarDate } from "../../../types/julian-calendar-date";

/**
 * Read an ISO 8601 date as a date in the proleptic Julian calendar.
 *
 * Julian dates matter for fixed feasts, historical records and astronomy before 1582, and
 * no Temporal or RFC 9557 form exists for them, so the result is a plain object.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - Years start on January 1 and year 0 is 1 BCE (`era: "bce"`, `eraYear: 1`).
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: Meeus, _Astronomical Algorithms_ (1998), Table 7.a and Example 7.b.
 * - Returns a fresh object each call and never throws.
 * - The Julian calendar is not the Julian Date; see `toJulianDate` for the day count.
 *
 * @param value ISO 8601 calendar date, such as "2024-01-07"
 * @returns the date's Julian calendar fields, or null on invalid input
 *
 * @example convertDateToJulianCalendar("2024-01-07") // { year: 2023, month: 12, monthCode: "M12", day: 25, dayOfYear: 359, daysInMonth: 31, daysInYear: 365, monthsInYear: 12, inLeapYear: false, era: "ce", eraYear: 2023 }
 * @example convertDateToJulianCalendar("1900-03-13")?.monthCode // "M02"
 * @example convertDateToJulianCalendar("1900-03-13")?.day // 29
 * @example convertDateToJulianCalendar("0000-12-29")?.era // "bce"
 * @example convertDateToJulianCalendar("0000-12-29")?.eraYear // 1
 * @example convertDateToJulianCalendar("2024-02-30") // null
 * @example convertDateToJulianCalendar("2024-01-07T00:00") // null
 */
export function convertDateToJulianCalendar(
  value: string,
): JulianCalendarDate | null {
  try {
    return readJulianFamilyDate(JULIAN_CALENDAR, value);
  } catch {
    return null;
  }
}
