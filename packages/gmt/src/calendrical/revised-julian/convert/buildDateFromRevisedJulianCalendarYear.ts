import { REVISED_JULIAN_CALENDAR } from "../../../internal/computedCalendar/revisedJulian";
import { buildJulianFamilyDateFromYear } from "../../../internal/computedCalendar/julianFamily";

/**
 * Build the ISO 8601 date of a Revised Julian calendar year, month code and day.
 *
 * The Revised Julian calendar (Milanković, adopted 1923; proleptic, years from January 1) has no
 * Temporal or RFC 9557 form, so the date comes back as ISO. It equals the Gregorian calendar from
 * 1600-03-01 to 2800-02-28 and first differs at 2800-02-29.
 *
 * - `year` is the arithmetic year (0 is 1 BCE). `year` and `day` must be integers and
 *   `monthCode` a string; nothing is converted.
 * - `monthCode` is `"M01"` to `"M12"` exactly; `"M13"`, `"M02L"`, `"m02"` and `"M2"` are `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow: "reject"`).
 * - Returns the `Temporal.PlainDate#toString()` form, or `""` outside TC39 `ISODateWithinLimits`
 *   (`-271821-04-19` to `+275760-09-13`).
 *
 * @param year arithmetic Revised Julian year, 0 for 1 BCE
 * @param monthCode "M01" to "M12"
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @see buildDateFromJulianCalendarYear for the Julian calendar
 *
 * @example buildDateFromRevisedJulianCalendarYear(2900, "M02", 29) // "2900-02-28"
 * @example buildDateFromRevisedJulianCalendarYear(1500, "M02", 29) // "1500-03-01"
 * @example buildDateFromRevisedJulianCalendarYear(2800, "M02", 29) // "" (not a leap year)
 * @example buildDateFromRevisedJulianCalendarYear(2024, "M13", 1) // ""
 */
export function buildDateFromRevisedJulianCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildJulianFamilyDateFromYear(
      REVISED_JULIAN_CALENDAR,
      year,
      monthCode,
      day,
    );
  } catch {
    return "";
  }
}
