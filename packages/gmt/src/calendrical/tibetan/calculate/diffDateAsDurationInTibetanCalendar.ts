import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { TIBETAN_CALENDAR } from "../../../internal/computedCalendar/tibetan";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Tibetan calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - Months count real months, the leap month included. A leap month sorts just after the month
 *   of its number.
 * - Years and months compare printed day numbers before any day is moved, so a difference can be
 *   days where adding one month lands on `date2`, as January 31 to February 29 is `P29D` in
 *   Temporal.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - The calendar is the Phugpa form, the most common of the versions in use inside and outside
 *   Tibet, not Tsurphu, Bhutanese or another Tibetan calendar. The rule is that of Svante Janson,
 *   "Tibetan calendar mathematics" (arXiv:1401.6285).
 * - Range: from 1447-01-26 (New Year 1447) to TC39 `ISODateWithinLimits`; an invalid date, a
 *   date outside the range or a `unit` that is not a date unit returns `""`.
 * - A published almanac can differ by one day number when a lunar day ends close to dawn.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInTibetanCalendar("2024-02-10", "2025-02-28", "years") // "P1Y"
 * @example diffDateAsDurationInTibetanCalendar("2024-02-10", "2025-02-28", "months") // "P13M"
 * @example diffDateAsDurationInTibetanCalendar("2024-07-06", "2024-08-05", "years") // "P1M" (M05L -> M06)
 * @example diffDateAsDurationInTibetanCalendar("2024-02-23", "2024-03-24", "years") // "P1M1D" (to the second 14)
 * @example diffDateAsDurationInTibetanCalendar("2024-02-13", "2024-03-13", "months") // "P29D"
 * @example diffDateAsDurationInTibetanCalendar("2025-02-28", "2024-02-10", "years") // "-P1Y"
 * @example diffDateAsDurationInTibetanCalendar("1447-01-25", "1447-01-27", "days") // ""
 */
export function diffDateAsDurationInTibetanCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
): string {
  return diffComputedDate(TIBETAN_CALENDAR, date1, date2, unit);
}
