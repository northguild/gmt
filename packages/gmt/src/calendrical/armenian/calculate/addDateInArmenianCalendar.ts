import { ARMENIAN_CALENDAR } from "../../../internal/computedCalendar/armenian";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the Armenian
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Armenian calendar is the unit system the amounts are counted in.
 * - Intl era/monthCode order: the years first (keeping the month), then the months, then
 *   the day is regulated once (`constrain` clamps to the month's last day: 30, or 5 in month 13;
 *   `reject` returns `""`), then `7 * weeks + days`.
 * - A year is always 365 days, so `{ years: n }` lands where `{ days: 365 * n }` does.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Range: TC39 `ISODateWithinLimits`; a result outside it returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-18"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInArmenianCalendar("2027-07-15", { months: 1 }) // "2027-07-20" (1476 M12 30 -> M13 5, clamped)
 * @example addDateInArmenianCalendar("2027-07-15", { months: 1 }, { overflow: "reject" }) // ""
 * @example addDateInArmenianCalendar("2027-07-18", { months: 1 }) // "2027-07-23" (M13 3 -> 1477 M01 3)
 * @example addDateInArmenianCalendar("2026-12-18", { weeks: 2, days: 1 }) // "2027-01-02"
 * @example addDateInArmenianCalendar("2024-02-30", { days: 1 }) // ""
 */
export function addDateInArmenianCalendar(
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
  return addComputedDate(ARMENIAN_CALENDAR, value, units, options, 1);
}
