import { LAO_LUNAR_CALENDAR } from "../../../internal/computedCalendar/laoLunar";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the Lao lunar
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Lao lunar calendar is the unit system the amounts are counted in.
 * - Intl era/monthCode order: the years first (keeping the month code), then the months, then
 *   the day is regulated once (`constrain` clamps to the month's last day: 29 or 30), then
 *   `7 * weeks + days`.
 * - Months count real months, the leap month `M07L` included: a leap-month year has 13 of them.
 * - Adding years from `M07L` to a year without it: `constrain` lands on `M08`, the same day;
 *   `reject` returns `""`.
 * - Adding years from month 7 day 30 to a year whose month 7 has 29 days: `constrain` gives
 *   day 29, `reject` returns `""`.
 * - The years counted are lunar years from day 1 of month 1, not the printed Buddhist year.
 * - Range: from 1954-11-26 to `+275760-09-13`; a start or result outside it returns `""`.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-22"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param options how a day or month past the end of the target is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInLaoLunarCalendar("2026-06-29", { years: 1 }) // "2027-07-18" (M07L 15 -> M08 15)
 * @example addDateInLaoLunarCalendar("2026-06-29", { years: 1 }, { overflow: "reject" }) // ""
 * @example addDateInLaoLunarCalendar("2025-06-25", { years: 1 }) // "2026-06-14" (M07 30 -> M07 29)
 * @example addDateInLaoLunarCalendar("2025-11-21", { months: 13 }) // "2026-12-10"
 * @example addDateInLaoLunarCalendar("1954-11-26", { days: -1 }) // "" (before the first day)
 * @example addDateInLaoLunarCalendar("2024-02-30", { days: 1 }) // ""
 */
export function addDateInLaoLunarCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  options?: {
    /**
     * What to do when the day or leap month does not exist in the target. `"constrain"` clamps
     * it; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  return addComputedDate(LAO_LUNAR_CALENDAR, value, units, options, 1);
}
