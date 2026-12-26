import { BIKRAM_SAMBAT } from "../../../internal/computedCalendar/bikramSambat";
import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two dates, counted in the Bikram Sambat solar calendar of Nepal, as an
 * ISO 8601 duration from `date1` to `date2`.
 *
 * - `unit` is the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`, or the
 *   singular form.
 * - Calendar units follow Intl era/monthCode: whole years first, then whole months, then days.
 * - A month is counted only when the day is reached, so day 32 does not reach day 31.
 * - Both dates must lie from 1943-04-14 to 2123-04-15. Every date after 2027-04-13 is a
 *   prediction, and GMT found no official text stating the rule; see
 *   {@link convertDateToBikramSambatCalendar}.
 * - Costs O(1). Never throws.
 *
 * @param date1 ISO 8601 date
 * @param date2 ISO 8601 date
 * @param unit largest unit of the result
 * @returns the duration, or `""` on invalid input or a date outside the range
 *
 * @example diffDateAsDurationInBikramSambatCalendar("2025-04-14", "2026-04-14", "years") // "P1Y"
 * @example diffDateAsDurationInBikramSambatCalendar("2026-07-16", "2026-08-16", "months") // "P31D"
 * @example diffDateAsDurationInBikramSambatCalendar("2026-12-24", "2123-04-16", "days") // ""
 */
export function diffDateAsDurationInBikramSambatCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(BIKRAM_SAMBAT, date1, date2, unit);
}
