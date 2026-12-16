import { REVISED_JULIAN_CALENDAR } from "../../../internal/computedCalendar/revisedJulian";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Revised Julian
 * calendar (Milanković, adopted 1923; proleptic, years from January 1).
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Revised Julian calendar is the unit system the amounts are counted in.
 * - The same as adding the negated amounts, as Temporal's `subtract` is. Intl era/monthCode
 *   order: the years first (keeping the month), then the months, then the day
 *   is regulated once (`constrain` clamps to the month's last day, `reject` returns `""`), then
 *   `7 * weeks + days`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Range: TC39 `ISODateWithinLimits`; a result outside it returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2800-01-31"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @see subtractDateInJulianCalendar for the Julian calendar
 *
 * @example subtractDateInRevisedJulianCalendar("2800-03-30", { months: 1 }) // "2800-02-28"
 * @example subtractDateInRevisedJulianCalendar("2901-02-28", { years: 1 }) // "2900-02-27"
 * @example subtractDateInRevisedJulianCalendar("2025-01-01", { weeks: 1 }) // "2024-12-25"
 * @example subtractDateInRevisedJulianCalendar("-271821-04-19", { days: 1 }) // ""
 */
export function subtractDateInRevisedJulianCalendar(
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
  return addComputedDate(REVISED_JULIAN_CALENDAR, value, units, options, -1);
}
