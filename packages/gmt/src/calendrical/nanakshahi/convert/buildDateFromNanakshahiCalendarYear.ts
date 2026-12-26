import { NANAKSHAHI_CALENDAR } from "../../../internal/computedCalendar/nanakshahi";
import { buildSolarDate } from "../../../internal/computedCalendar/solarMonths";

/**
 * Build the ISO 8601 date of a year, month code and day of the Nanakshahi calendar of 2003, also
 * called Mool Nanakshahi.
 *
 * Temporal has no calendar id for this calendar, so the date comes back as ISO.
 *
 * - `year` is the Nanakshahi year; year 1 starts on 1469-03-14, and 0 and negative years run back
 *   from it. `year` and `day` must be integers and `monthCode` a string; nothing is converted.
 * - `monthCode` must be `"M01"` (Chet) to `"M12"` (Phagun) exactly. `"M13"`, `"M01L"`, `"m01"`
 *   and `"1"` give `""`.
 * - `M01` to `M05` have 31 days and `M06` to `M12` 30. Phagun has 31 days when it holds 29
 *   February. A date that does not exist is `""`, never moved to a nearby day (Temporal
 *   `overflow: "reject"`).
 * - The calendar has been in official use since 2003. Some bodies replaced it in 2010 and others
 *   still keep it. Dates before 2003 are computed by the same rule. They do not match dates in
 *   historical Sikh documents, which use the Bikrami calendar.
 * - Another calendar has been published under this name since 2010. Its months start on other
 *   days, and GMT does not compute it.
 * - Returns the `Temporal.PlainDate#toString()` form, or `""` outside TC39 `ISODateWithinLimits`
 *   (`-271821-04-19` to `+275760-09-13`).
 * - Never throws. Cost: O(1).
 *
 * @param year Nanakshahi year
 * @param monthCode "M01" to "M12"
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromNanakshahiCalendarYear(558, "M01", 1) // "2026-03-14"
 * @example buildDateFromNanakshahiCalendarYear(555, "M12", 31) // "2024-03-13"
 * @example buildDateFromNanakshahiCalendarYear(554, "M12", 31) // ""
 */
export function buildDateFromNanakshahiCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildSolarDate(NANAKSHAHI_CALENDAR, year, monthCode, day);
  } catch {
    return "";
  }
}
