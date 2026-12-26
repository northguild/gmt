import { BIKRAM_SAMBAT } from "../../../internal/computedCalendar/bikramSambat";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Subtract years, months, weeks and days from a date, counted in the Bikram Sambat solar calendar of
 * Nepal.
 *
 * - `value` is a plain ISO date (`YYYY-MM-DD`), and so is the result.
 * - Years keep the month code and day. Months step through the months, 12 to a year.
 * - Units are applied in Intl era/monthCode order: the years first, then the months, then
 *   `7 * weeks + days`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, all of one sign.
 * - `overflow` is `"constrain"` (the default) or `"reject"`, for a day the target month lacks.
 * - The start and the result must lie from 1943-04-14 to 2123-04-15. Every date after 2027-04-13
 *   is a prediction, and GMT found no official text stating the rule; see
 *   {@link convertDateToBikramSambatCalendar}.
 * - Costs O(1). Never throws.
 *
 * @param value ISO 8601 date
 * @param units the amounts to subtract
 * @param options how to treat a day the target month does not have
 * @returns the ISO date, or `""` on invalid input or a result outside the range
 *
 * @example subtractDateInBikramSambatCalendar("2026-04-14", { years: 1 }) // "2025-04-14"
 * @example subtractDateInBikramSambatCalendar("2026-07-16", { months: -1 }) // "2026-08-16" (day 32 to 31)
 * @example subtractDateInBikramSambatCalendar("2026-07-16", { months: -1 }, { overflow: "reject" }) // ""
 * @example subtractDateInBikramSambatCalendar("1943-04-14", { days: 1 }) // "" (before the range)
 */
export function subtractDateInBikramSambatCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  options?: {
    /**
     * What to do when the day does not exist in the target month. `"constrain"` clamps it to the
     * month's last day; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  return addComputedDate(BIKRAM_SAMBAT, value, units, options, -1);
}
