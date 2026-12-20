import { ARMENIAN_CALENDAR } from "../../../internal/computedCalendar/armenian";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Armenian
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Armenian calendar is the unit system the amounts are counted in.
 * - The same as adding the negated amounts, as Temporal's `subtract` is. Intl era/monthCode
 *   order: the years first (keeping the month), then the months, then the day is regulated once
 *   (`constrain` clamps to the month's last day: 30, or 5 in month 13; `reject` returns `""`),
 *   then `7 * weeks + days`.
 * - A year is always 365 days, so `{ years: n }` lands where `{ days: 365 * n }` does.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Range: TC39 `ISODateWithinLimits`; a result outside it returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-18"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInArmenianCalendar("2027-08-19", { months: 1 }) // "2027-07-20" (1477 M01 30 -> 1476 M13 5, clamped)
 * @example subtractDateInArmenianCalendar("2027-08-19", { months: 1 }, { overflow: "reject" }) // ""
 * @example subtractDateInArmenianCalendar("2027-07-20", { months: 13 }) // "2026-07-20"
 * @example subtractDateInArmenianCalendar("2026-12-18", { days: 1 }) // "2026-12-17"
 * @example subtractDateInArmenianCalendar("2024-02-30", { days: 1 }) // ""
 */
export function subtractDateInArmenianCalendar(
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
  return addComputedDate(ARMENIAN_CALENDAR, value, units, options, -1);
}
