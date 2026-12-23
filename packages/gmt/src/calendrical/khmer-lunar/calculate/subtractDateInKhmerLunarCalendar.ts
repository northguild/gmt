import { KHMER_LUNAR_CALENDAR } from "../../../internal/computedCalendar/khmerLunar";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Khmer lunar
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Khmer lunar calendar is the unit system the amounts are counted in.
 * - The same as adding the negated amounts, as Temporal's `subtract` is. Intl era/monthCode
 *   order: the years first (keeping the month code), then the months, then the day is regulated
 *   once (`constrain` clamps to the month's last day: 29 or 30), then `7 * weeks + days`.
 * - Months count real months, the leap month `M07L` included: a leap-month year has 13 of them.
 * - Subtracting years from `M07L` to a year without it: `constrain` lands on `M08`, the same day;
 *   `reject` returns `""`.
 * - Subtracting years from month 7 day 30 to a year whose month 7 has 29 days: `constrain` gives
 *   day 29, `reject` returns `""`.
 * - The years counted are lunar years from day 1 of month 1, not the printed Buddhist year.
 * - Range: from 1912-12-10 to `+275760-09-13`; a start or result outside it returns `""`.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-22"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param options how a day or month past the end of the target is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInKhmerLunarCalendar("2027-07-18", { years: 1 }) // "2026-07-29" (M08 15 -> M08 15)
 * @example subtractDateInKhmerLunarCalendar("2026-06-29", { months: 1 }) // "2026-05-31" (M07L 15 -> M07 15)
 * @example subtractDateInKhmerLunarCalendar("2026-06-29", { years: 1 }) // "2025-07-10" (no M07L that year: M08 15)
 * @example subtractDateInKhmerLunarCalendar("2026-06-29", { years: 1 }, { overflow: "reject" }) // ""
 * @example subtractDateInKhmerLunarCalendar("2025-06-25", { years: 1 }) // "2024-07-05" (M07 30 -> M07 29)
 * @example subtractDateInKhmerLunarCalendar("1912-12-10", { days: 1 }) // "" (before the first day)
 * @example subtractDateInKhmerLunarCalendar("2024-02-30", { days: 1 }) // ""
 */
export function subtractDateInKhmerLunarCalendar(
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
  return addComputedDate(KHMER_LUNAR_CALENDAR, value, units, options, -1);
}
