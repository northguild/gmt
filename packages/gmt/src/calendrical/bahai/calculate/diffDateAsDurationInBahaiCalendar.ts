import { BAHAI_CALENDAR } from "../../../internal/computedCalendar/bahai";
import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the Baháʼí
 * (Badíʿ) calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - Ayyám-i-Há (`M18L`) counts as a month, and a year is always 20 months. The unclamped day is
 *   compared, so day 5 of `M18L` to day 4 a year later is 19 months and 18 days, not one year.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - Range: 172 to 361 BE, ISO `2015-03-21` to `2205-03-20`. An invalid date, a date outside the
 *   range (even when both are equal), or a `unit` that is not a date unit, returns `""`.
 * - Cost: O(1) for any span. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInBahaiCalendar("2026-03-21", "2026-12-20", "months") // "P14M8D"
 * @example diffDateAsDurationInBahaiCalendar("2016-02-25", "2016-03-01", "months") // "P1M1D" (M18 19 -> M19 1, through Ayyám-i-Há)
 * @example diffDateAsDurationInBahaiCalendar("2018-03-01", "2019-03-02", "years") // "P1Y1D"
 * @example diffDateAsDurationInBahaiCalendar("2018-03-01", "2019-03-01", "years") // "P19M18D"
 * @example diffDateAsDurationInBahaiCalendar("2018-03-02", "2018-02-25", "months") // "-P1M"
 * @example diffDateAsDurationInBahaiCalendar("2014-06-01", "2014-06-01", "days") // ""
 */
export function diffDateAsDurationInBahaiCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(BAHAI_CALENDAR, date1, date2, unit);
}
