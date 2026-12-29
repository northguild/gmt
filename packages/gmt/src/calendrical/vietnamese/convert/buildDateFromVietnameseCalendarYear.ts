import { buildVietnameseDateFromYear } from "../../../internal/computedCalendar/vietnamese";

/**
 * Build the ISO 8601 date of a Vietnamese lunar calendar year, month code and day.
 *
 * Temporal has no calendar id for the Vietnamese calendar, so the date comes back as ISO.
 *
 * - `year` is the ISO year in which the lunar year begins. `year` and `day` must be integers and
 *   `monthCode` a string; nothing is converted.
 * - `monthCode` is `"M01"` to `"M12"`, or the same with `L` for a leap month. A leap month the
 *   year does not have gives `""`: 1985 has `"M02L"`, 2026 has none. `"M13"`, `"m01"` and
 *   `"M1"` give `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`). For example, `M12` of 1967 has no day 30.
 * - Months start at UTC+7. Northern Vietnam has counted this way since 1968 and all of Vietnam
 *   since 1976. Until then Southern Vietnam counted at UTC+8, so four of its months between 1968
 *   and 1975 start a day later, Tết of 1968 and 1969 among them. For those dates use the `chinese`
 *   calendar.
 * - From 1900 to 1967 the year, month and day are those of the Chinese calendar; calendars printed at
 *   the time can differ. Lunar 1967 ends with a 29-day month, so it has 354 days against China's 355.
 * - Range: lunar years 1900 to 2102, ISO `1900-01-31` to `2103-02-06`; a date outside it is `""`.
 * - Returns the `Temporal.PlainDate#toString()` form.
 * - Never throws. Cost: O(1).
 *
 * @param year related ISO year of the lunar year
 * @param monthCode "M01" to "M12", or "M01L" to "M12L" for a leap month
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromVietnameseCalendarYear(2026, "M01", 1) // "2026-02-17"
 * @example buildDateFromVietnameseCalendarYear(1985, "M01", 1) // "1985-01-21"
 * @example buildDateFromVietnameseCalendarYear(1985, "M02L", 1) // "1985-03-21"
 * @example buildDateFromVietnameseCalendarYear(1967, "M12", 29) // "1968-01-28"
 * @example buildDateFromVietnameseCalendarYear(1967, "M12", 30) // "" (that month has 29 days)
 * @example buildDateFromVietnameseCalendarYear(2026, "M06L", 1) // "" (2026 has no leap month)
 * @example buildDateFromVietnameseCalendarYear(2103, "M01", 1) // ""
 */
export function buildDateFromVietnameseCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildVietnameseDateFromYear(year, monthCode, day);
  } catch {
    return "";
  }
}
