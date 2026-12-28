import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { javaneseCalendarOf } from "../../../internal/computedCalendar/javanese";
import type { DateDurationUnit, Overflow } from "../../../types";
import type { JavaneseKurup } from "../../../types/javanese-calendar-date";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Javanese
 * calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Javanese calendar is the unit system the amounts are counted in.
 * - `kurup` names the count, `"asapon"` (the Yogyakarta and Surakarta palaces, `1936-03-24` to
 *   `2052-08-25`) or `"aboge"` (the count some communities keep, one day later, from `1819-10-20`),
 *   as in `convertDateToJavaneseCalendar`. GMT has no default; a missing or unknown value returns
 *   `""`.
 *   The date and the result are read with it; either one outside the kurup's range returns `""`.
 * - Intl era/monthCode `NonISODateAdd` order: the years first (keeping the month), then the months,
 *   then the day is regulated once (`constrain` clamps to the month's last day; `reject` returns
 *   `""`), then `7 * weeks + days`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `subtractDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-08-26"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param kurup "asapon" or "aboge"
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInJavaneseCalendar("2026-08-16", { months: 1 }, "asapon") // "2026-07-18"
 * @example subtractDateInJavaneseCalendar("2026-06-16", { years: 1 }, "asapon") // "2025-06-26" (30 Besar, clamped to 29)
 * @example subtractDateInJavaneseCalendar("2026-06-16", { years: 1 }, "asapon", { overflow: "reject" }) // ""
 * @example subtractDateInJavaneseCalendar("1936-03-24", { days: 1 }, "asapon") // "" (before the kurup)
 */
export function subtractDateInJavaneseCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  kurup: JavaneseKurup,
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
  const calendar = javaneseCalendarOf(kurup);
  return calendar === null
    ? ""
    : addComputedDate(calendar, value, units, options, -1);
}
