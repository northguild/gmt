import { REVISED_JULIAN_CALENDAR } from "../../../internal/computedCalendar/revisedJulian";
import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Revised Julian calendar (Milanković, adopted 1923; proleptic, years from January 1).
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - An invalid date, or a `unit` that is not a date unit, returns `""`.
 * - Cost: O(1) for any span. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @see diffDateAsDurationInJulianCalendar for the Julian calendar
 *
 * @example diffDateAsDurationInRevisedJulianCalendar("2900-02-28", "2901-02-28", "years") // "P11M30D" (not "P1Y")
 * @example diffDateAsDurationInRevisedJulianCalendar("2901-02-28", "2900-02-28", "months") // "-P11M28D"
 * @example diffDateAsDurationInRevisedJulianCalendar("2024-12-25", "2024-12-25", "days") // "PT0S"
 * @example diffDateAsDurationInRevisedJulianCalendar("2024-12-25", "2024-02-30", "days") // ""
 */
export function diffDateAsDurationInRevisedJulianCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(REVISED_JULIAN_CALENDAR, date1, date2, unit);
}
