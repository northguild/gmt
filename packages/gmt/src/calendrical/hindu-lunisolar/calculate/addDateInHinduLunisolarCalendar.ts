import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { HINDU_LUNISOLAR_CALENDAR } from "../../../internal/computedCalendar/hinduLunisolar";
import type { DateDurationUnit, Overflow } from "../../../types";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the Hindu
 * lunisolar calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Hindu lunisolar calendar is the unit system the amounts are counted in.
 * - No reckoning is passed: every reckoning labels the same days, so the result is the same under
 *   each.
 * - Intl era/monthCode order: the years first (keeping the month code), then the months, then
 *   the day is regulated once. `7 * weeks + days` are then plain civil days.
 * - Years and months keep the tithi, not the count of days into the month.
 * - Months count real months, the adhika month included: a year with one has 13 of them.
 * - An adhika month `MnnL` the target year lacks becomes `Mnn` under `constrain`.
 * - GMT rule: a tithi the target month skips becomes the day before it under `constrain`, or the
 *   month's first day when there is none before it.
 * - GMT rule: of the two days with one tithi, the target gives the first, or the second when the
 *   start was a second. A second whose target has one day becomes that day.
 * - `reject` returns `""` whenever the exact month, tithi and (for a second) second day does not
 *   exist.
 * - Months and tithis are those of `convertDateToHinduLunisolarCalendar`: the rule of the Report
 *   of the Calendar Reform Committee (1955), for its Central Station. A regional almanac with its
 *   own sunrise can differ by one tithi, and a festival can fall on another day.
 * - Range: `1983-04-14` to `2123-03-27`; a start or result outside it returns `""`.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-05-02"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param options how a tithi or month the target does not have is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInHinduLunisolarCalendar("2025-10-22", { years: 1 }) // "2026-11-10"
 * @example addDateInHinduLunisolarCalendar("2025-10-22", { months: 12 }) // "2026-10-11" (an adhika month counts)
 * @example addDateInHinduLunisolarCalendar("2026-05-02", { months: 1 }) // "2026-06-01"
 * @example addDateInHinduLunisolarCalendar("2026-05-17", { years: 1 }) // "2027-06-05" (2027 has no M03L: M03)
 * @example addDateInHinduLunisolarCalendar("2026-05-17", { years: 1 }, { overflow: "reject" }) // ""
 * @example addDateInHinduLunisolarCalendar("2026-04-23", { months: 1 }) // "2026-05-22" (the tithi is skipped: the day before)
 * @example addDateInHinduLunisolarCalendar("1983-04-14", { days: -1 }) // "" (before the range)
 * @example addDateInHinduLunisolarCalendar("2026-02-30", { days: 1 }) // ""
 */
export function addDateInHinduLunisolarCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  options?: {
    /**
     * What to do when the tithi or adhika month does not exist in the target. `"constrain"` moves
     * a skipped tithi to the day before it, or to the month's first day, and a missing adhika
     * month to the common month of the same number; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  return addComputedDate(HINDU_LUNISOLAR_CALENDAR, value, units, options, 1);
}
