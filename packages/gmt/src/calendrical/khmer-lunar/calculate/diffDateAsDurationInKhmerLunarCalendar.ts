import { KHMER_LUNAR_CALENDAR } from "../../../internal/computedCalendar/khmerLunar";
import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Khmer lunar calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - Months count real months, the leap month `M07L` included: a leap-month year has 13 of them.
 *   `M07L` sorts before `M08`, so `M07L` to `M08` of the next year is a whole year.
 * - The years counted are lunar years from day 1 of month 1, not the printed Buddhist year.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - An invalid date, a date before 1912-12-10 or after `+275760-09-13`, or a `unit` that is not
 *   a date unit returns `""`.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInKhmerLunarCalendar("2025-11-21", "2026-12-10", "years") // "P1Y"
 * @example diffDateAsDurationInKhmerLunarCalendar("2025-11-21", "2026-12-10", "months") // "P13M"
 * @example diffDateAsDurationInKhmerLunarCalendar("2026-12-10", "2025-11-21", "months") // "-P13M"
 * @example diffDateAsDurationInKhmerLunarCalendar("2026-06-29", "2027-07-18", "years") // "P1Y" (M07L 15 -> M08 15)
 * @example diffDateAsDurationInKhmerLunarCalendar("2026-06-14", "2026-06-30", "weeks") // "P2W2D"
 * @example diffDateAsDurationInKhmerLunarCalendar("2024-02-30", "2026-12-22", "days") // ""
 */
export function diffDateAsDurationInKhmerLunarCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(KHMER_LUNAR_CALENDAR, date1, date2, unit);
}
