import { LAO_LUNAR_CALENDAR } from "../../../internal/computedCalendar/laoLunar";
import { buildMoonMonthsDate } from "../../../internal/computedCalendar/moonMonths";

/**
 * Build the ISO 8601 date of a Lao lunar calendar year, month code and day.
 *
 * Temporal has no calendar id for the Lao lunar calendar, so the date comes back as ISO.
 *
 * - `year` is the lunar year, as `convertDateToLaoLunarCalendar` gives it in `year`, not
 *   `buddhistYear`. The two differ from day 1 of month 1 until the day before solar New Year's
 *   Day (in mid-April for years near the present), when `buddhistYear` is one less.
 * - `monthCode` is `M01`–`M12`, or `M07L` (the first month 8) in a leap-month year. Any other
 *   code, or `M07L` in a year without it, returns `""`.
 * - `day` must exist in that month. It never clamps.
 * - `year` and `day` must be integers and `monthCode` a string; nothing is converted.
 * - A date before `1954-11-26` (day 1 of month 1 of 2498) or after `+275760-09-13`
 *   returns `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year lunar year, numbered by the solar New Year it contains
 * @param monthCode "M01" to "M12", or "M07L" for the first month 8 of a leap-month year
 * @param day day of the month, from 1
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromLaoLunarCalendarYear(2569, "M07L", 15) // "2026-06-29"
 * @example buildDateFromLaoLunarCalendarYear(2569, "M08", 15) // "2026-07-29"
 * @example buildDateFromLaoLunarCalendarYear(2568, "M07", 30) // "2025-06-25"
 * @example buildDateFromLaoLunarCalendarYear(2567, "M07", 30) // "" (month 7 has 29 days that year)
 * @example buildDateFromLaoLunarCalendarYear(2567, "M07L", 1) // "" (no leap month that year)
 * @example buildDateFromLaoLunarCalendarYear(2498, "M01", 1) // "1954-11-26"
 * @example buildDateFromLaoLunarCalendarYear(2540, "M07", 30) // "" (29 days)
 * @example buildDateFromLaoLunarCalendarYear(2497, "M12", 30) // "" (before the range)
 */
export function buildDateFromLaoLunarCalendarYear(
  year: number,
  monthCode: string,
  day: number,
): string {
  try {
    return buildMoonMonthsDate(LAO_LUNAR_CALENDAR, year, monthCode, day);
  } catch {
    return "";
  }
}
