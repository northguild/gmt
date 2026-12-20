import { ARMENIAN_CALENDAR } from "../../../internal/computedCalendar/armenian";
import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Armenian calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - Month 13 has 5 days, so one month from a day after the 5th of month 12 ends early in the next
 *   year.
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
 * @example diffDateAsDurationInArmenianCalendar("2027-07-15", "2027-07-21", "months") // "P1M1D" (1476 M12 30 -> 1477 M01 1)
 * @example diffDateAsDurationInArmenianCalendar("2027-07-20", "2027-07-25", "months") // "P1M"
 * @example diffDateAsDurationInArmenianCalendar("2026-07-21", "2027-07-21", "years") // "P1Y"
 * @example diffDateAsDurationInArmenianCalendar("2026-07-21", "2027-07-20", "days") // "P364D"
 * @example diffDateAsDurationInArmenianCalendar("2027-07-25", "2027-07-20", "months") // "-P1M"
 * @example diffDateAsDurationInArmenianCalendar("2024-02-30", "2026-12-18", "days") // ""
 */
export function diffDateAsDurationInArmenianCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(ARMENIAN_CALENDAR, date1, date2, unit);
}
