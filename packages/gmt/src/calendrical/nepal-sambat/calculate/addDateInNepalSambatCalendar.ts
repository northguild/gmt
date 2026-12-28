import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { NEPAL_SAMBAT_CALENDAR } from "../../../internal/computedCalendar/nepalSambat";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in Nepal Sambat.
 *
 * - `value` is a strict ISO 8601 calendar date, and so is the result.
 * - Intl era/monthCode order: the years first (keeping the month code), then the months, then the
 *   day is regulated once. `7 * weeks + days` are then plain civil days.
 * - Years and months keep the lunar day, not the count of days into the month.
 * - Months count real months, Anala included: a year with it has 13 of them.
 * - A leap month `MnnL` the target year lacks becomes the common month after it
 *   under `constrain`.
 * - GMT rule: a lunar day the target month skips becomes the day before it under `constrain`, or
 *   the month's first day when there is none before it.
 * - GMT rule: of the two days with one lunar day, the target gives the first, or the second when
 *   the start was a second. A second whose target has one day becomes that day.
 * - `reject` returns `""` whenever the exact month, lunar day and (for a second) second day does
 *   not exist.
 * - Range: `2025-04-14` to `2028-10-18`; a start or result outside it returns `""`. Every date
 *   after 2027-04-13 is a prediction, and GMT found no official text stating the rule; see
 *   {@link convertDateToNepalSambatCalendar}.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param value ISO 8601 calendar date
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param options how a lunar day or month the target does not have is handled
 * @returns the ISO 8601 date, or "" on invalid input
 *
 * @example addDateInNepalSambatCalendar("2025-10-22", { years: 1 }) // "2026-11-10"
 * @example addDateInNepalSambatCalendar("2025-10-22", { months: 12 }) // "2026-10-11" (Anala counts)
 * @example addDateInNepalSambatCalendar("2026-05-17", { years: 1 }) // "2027-06-05" (no Anala: M08)
 * @example addDateInNepalSambatCalendar("2026-05-18", { months: 1 }) // "2026-06-16" (skipped: the day before)
 * @example addDateInNepalSambatCalendar("2026-05-18", { months: 1 }, { overflow: "reject" }) // ""
 * @example addDateInNepalSambatCalendar("2025-04-14", { years: 4 }) // "" (past the range)
 */
export function addDateInNepalSambatCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  options?: {
    /**
     * What to do when the lunar day or leap month does not exist in the target. `"constrain"`
     * moves a skipped lunar day to the day before it, or to the month's first day, and a missing
     * leap month to the common month after it; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  return addComputedDate(NEPAL_SAMBAT_CALENDAR, value, units, options, 1);
}
