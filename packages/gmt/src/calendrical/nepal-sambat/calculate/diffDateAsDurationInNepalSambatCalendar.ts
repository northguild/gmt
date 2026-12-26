import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { NEPAL_SAMBAT_CALENDAR } from "../../../internal/computedCalendar/nepalSambat";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in Nepal
 * Sambat.
 *
 * - Both dates are strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural.
 * - Months count real months, the leap month Anala included.
 * - Years and months compare lunar days before any day is moved, so a difference can be days
 *   where adding one month lands on `date2`.
 * - No rounding. Equal dates give `"PT0S"`; a `date2` before `date1` gives a leading `-`.
 * - Range: `2025-04-14` to `2028-10-18`; an invalid date, a date outside the range or a `unit`
 *   that is not a date unit returns `""`. Every date after 2027-04-13 is a prediction, and GMT
 *   found no official text stating the rule; see {@link convertDateToNepalSambatCalendar}.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInNepalSambatCalendar("2025-10-22", "2026-11-10", "years") // "P1Y"
 * @example diffDateAsDurationInNepalSambatCalendar("2025-10-22", "2026-11-10", "months") // "P13M"
 * @example diffDateAsDurationInNepalSambatCalendar("2025-04-13", "2026-01-01", "days") // ""
 */
export function diffDateAsDurationInNepalSambatCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(NEPAL_SAMBAT_CALENDAR, date1, date2, unit);
}
