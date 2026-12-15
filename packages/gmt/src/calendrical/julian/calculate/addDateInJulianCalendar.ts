import { JULIAN_CALENDAR } from "../../../internal/computedCalendar/julian";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the proleptic Julian
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Julian calendar is the unit system the amounts are counted in.
 * - Intl era/monthCode order: the years first (keeping the month), then the months, then the day
 *   is regulated once (`constrain` clamps to the month's last day, `reject` returns `""`), then
 *   `7 * weeks + days`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Range: TC39 `ISODateWithinLimits`; a result outside it returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2024-03-13"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInJulianCalendar("2024-03-13", { years: 1 }) // "2025-03-13" (Julian 2024-02-29 -> 2025-02-28)
 * @example addDateInJulianCalendar("2024-03-13", { years: 1 }, { overflow: "reject" }) // ""
 * @example addDateInJulianCalendar("1900-02-12", { months: 1 }) // "1900-03-13" (addDate gives "1900-03-12")
 * @example addDateInJulianCalendar("2024-01-07", { days: 10 }) // "2024-01-17"
 * @example addDateInJulianCalendar("2024-02-30", { days: 1 }) // ""
 */
export function addDateInJulianCalendar(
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
  return addComputedDate(JULIAN_CALENDAR, value, units, options, 1);
}
