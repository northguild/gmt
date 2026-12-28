import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { TIBETAN_CALENDAR } from "../../../internal/computedCalendar/tibetan";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the
 * Tibetan calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Tibetan calendar is the unit system the amounts are counted in.
 * - Intl era/monthCode order: the years first (keeping the month code), then the months, then
 *   the day is regulated once.
 * - Years and months keep the printed lunar day number, not the count of days into the month.
 *   `7 * weeks + days` are then plain civil days.
 * - Months count real months, the leap month included: a year with one has 13 of them.
 * - A leap month `MnnL` the target year lacks becomes the common month after it
 *   under `constrain`.
 * - GMT rule: a number the target month skips becomes the day before it under `constrain`, or the
 *   month's first day when day 1 is skipped.
 * - GMT rule: the two days of a number printed twice are called `"first"` and `"second"`. A number
 *   the target month prints twice gives the first, or the second when the start was a second. A
 *   second whose target month prints the number once becomes that day.
 * - `reject` returns `""` whenever the exact month, number and (for a second) second day does not
 *   exist.
 * - The calendar is the Phugpa form, the most common of the versions in use inside and outside
 *   Tibet, not Tsurphu, Bhutanese or another Tibetan calendar. The rule is that of Svante Janson,
 *   "Tibetan calendar mathematics" (arXiv:1401.6285).
 * - Range: from 1447-01-26 (New Year 1447) to TC39 `ISODateWithinLimits`; a start or result
 *   outside it returns `""`.
 * - A published almanac can differ by one day number when a lunar day ends close to dawn.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2025-02-28"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param options how a day number or month the target does not have is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInTibetanCalendar("2025-02-28", { years: 1 }) // "2026-02-18" (2025 M01 1 -> 2026 M01 1)
 * @example addDateInTibetanCalendar("2024-02-13", { months: 1 }) // "2024-03-13" (M02 skips 4: day 3)
 * @example addDateInTibetanCalendar("2024-02-13", { months: 1 }, { overflow: "reject" }) // ""
 * @example addDateInTibetanCalendar("2024-12-01", { years: 1 }) // "2025-11-20" (a second 30 stays second)
 * @example addDateInTibetanCalendar("2024-07-06", { years: 1 }) // "2025-07-25" (2025 has no M05L: M06)
 * @example addDateInTibetanCalendar("1447-01-26", { days: -1 }) // "" (before the first day)
 * @example addDateInTibetanCalendar("2024-02-30", { days: 1 }) // ""
 */
export function addDateInTibetanCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  options?: {
    /**
     * What to do when the day number or leap month does not exist in the target. `"constrain"`
     * moves a skipped day number to the day before it, or to the month's first day, and a missing
     * leap month to the common month after it; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  return addComputedDate(TIBETAN_CALENDAR, value, units, options, 1);
}
