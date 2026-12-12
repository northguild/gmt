import { JULIAN_CALENDAR } from "../../../internal/computedCalendar/julian";
import { buildJulianFamilyDateFromYear } from "../../../internal/computedCalendar/julianFamily";

/**
 * Build the ISO 8601 date of a Julian calendar year, month code and day.
 *
 * Julian dates matter for fixed feasts, historical records and astronomy before 1582, and
 * no Temporal or RFC 9557 form exists for them, so the date comes back as ISO.
 *
 * - `year` is the arithmetic year (0 is 1 BCE). `year` and `day` must be integers and
 *   `monthCode` a string; nothing is converted.
 * - `monthCode` is `"M01"` to `"M12"` exactly; `"M13"`, `"M02L"`, `"m02"` and `"M2"` are `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow: "reject"`).
 * - Returns the `Temporal.PlainDate#toString()` form, or `""` outside TC39 `ISODateWithinLimits`
 *   (`-271821-04-19` to `+275760-09-13`).
 * - The Julian calendar is not the Julian Date; see `toJulianDate` for the day count.
 *
 * @param year arithmetic Julian year, 0 for 1 BCE
 * @param monthCode "M01" to "M12"
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromJulianCalendarYear(2023, "M12", 25) // "2024-01-07"
 * @example buildDateFromJulianCalendarYear(1900, "M02", 29) // "1900-03-13"
 * @example buildDateFromJulianCalendarYear(-4712, "M01", 1) // "-004713-11-24"
 * @example buildDateFromJulianCalendarYear(1901, "M02", 29) // "" (not a leap year)
 * @example buildDateFromJulianCalendarYear(2024, "M13", 1) // ""
 */
export function buildDateFromJulianCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildJulianFamilyDateFromYear(JULIAN_CALENDAR, year, monthCode, day);
  } catch {
    return "";
  }
}
