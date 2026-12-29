import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { VIETNAMESE_CALENDAR } from "../../../internal/computedCalendar/vietnamese";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Vietnamese lunar calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - Months count real months, leap months included: a leap year has 13 of them. A year from a
 *   leap month the next year lacks ends early, so it reads as `"P12M"`.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - An invalid date, or a `unit` that is not a date unit, returns `""`.
 * - Months start at UTC+7. Northern Vietnam has counted this way since 1968 and all of Vietnam
 *   since 1976. Until then Southern Vietnam counted at UTC+8, so four of its months between 1968
 *   and 1975 start a day later, Tết of 1968 and 1969 among them. For those dates use the `chinese`
 *   calendar.
 * - Before 1968 the year, month and day are those of the Chinese calendar; calendars printed at the
 *   time can differ. Lunar 1967 ends with a 29-day month, so it has 354 days against China's 355.
 * - Range: `-271821-04-19` to `2103-02-06`, the last day of lunar 2102; a date outside it
 *   returns `""`.
 * - Cost: years, weeks and days O(1); months O(years between the dates), about 560 ms across the
 *   whole range. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInVietnameseCalendar("1985-01-21", "1986-02-09", "years") // "P1Y"
 * @example diffDateAsDurationInVietnameseCalendar("1985-01-21", "1986-02-09", "months") // "P13M"
 * @example diffDateAsDurationInVietnameseCalendar("2025-07-25", "2026-07-14", "years") // "P12M" (2025 M06L 1 -> 2026 M06 1)
 * @example diffDateAsDurationInVietnameseCalendar("1985-01-21", "1985-04-20", "weeks") // "P12W5D"
 * @example diffDateAsDurationInVietnameseCalendar("1985-03-21", "1985-01-21", "months") // "-P2M"
 * @example diffDateAsDurationInVietnameseCalendar("2103-02-06", "2103-02-07", "days") // ""
 * @example diffDateAsDurationInVietnameseCalendar("2024-02-30", "2026-12-20", "days") // ""
 */
export function diffDateAsDurationInVietnameseCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(VIETNAMESE_CALENDAR, date1, date2, unit);
}
