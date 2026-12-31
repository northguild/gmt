import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { hinduLunisolarCalendarOf } from "../../../internal/computedCalendar/hinduLunisolar";
import type { DateDurationUnit, Overflow } from "../../../types";
import type { HinduLunisolarReckoning } from "../../../types/hindu-lunisolar-calendar-date";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in the Hindu
 * lunisolar calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Hindu lunisolar calendar is the unit system the amounts are counted in.
 * - Months are those of the reckoning: new moon to new moon, or full moon to full moon in
 *   `"vikram-purnimanta"`. There is no default; a missing or unknown `reckoning` returns `""`.
 * - `"shaka-amanta"` and `"vikram-kartikadi"` have the same months, so the same result.
 * - Intl era/monthCode order: the years first (keeping the month code), then the months, then
 *   the day is regulated once. `7 * weeks + days` are then plain civil days.
 * - Years and months keep the tithi, not the count of days into the month.
 * - Months count real months, the adhika month included: a year with one has 13 of them.
 * - An adhika month `MnnL` the target year lacks becomes the common month after it
 *   under `constrain`, in the same half.
 * - GMT rule: a tithi the target month skips becomes the day before it under `constrain`, or the
 *   month's first day when there is none before it.
 * - GMT rule: of the two days with one tithi, the target gives the first, or the second when the
 *   start was a second. A second whose target has one day becomes that day.
 * - `reject` returns `""` whenever the exact month, tithi and (for a second) second day does not
 *   exist.
 * - Months and tithis are those of `convertDateToHinduLunisolarCalendar`. GMT uses one published
 *   method: the Indian Calendar Reform Committee's, with sunrise at its Central Station (82°30′ E,
 *   23°11′ N). Regional almanacs use other places and methods, so a printed date can differ by a
 *   day or a month.
 * - Range: `1983-04-14` to `2123-03-27`; a start or result outside it returns `""`.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-05-02"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param reckoning "shaka-amanta", "vikram-purnimanta" or "vikram-kartikadi"
 * @param options how a tithi or month the target does not have is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInHinduLunisolarCalendar("2025-10-22", { years: 1 }, "shaka-amanta") // "2026-11-10"
 * @example addDateInHinduLunisolarCalendar("2025-10-22", { months: 12 }, "shaka-amanta") // "2026-10-11" (an adhika month counts)
 * @example addDateInHinduLunisolarCalendar("2026-05-02", { months: 1 }, "shaka-amanta") // "2026-06-01"
 * @example addDateInHinduLunisolarCalendar("2026-05-17", { years: 1 }, "shaka-amanta") // "2027-06-05" (2027 has no M02L: M03)
 * @example addDateInHinduLunisolarCalendar("2026-05-17", { years: 1 }, "shaka-amanta", { overflow: "reject" }) // ""
 * @example addDateInHinduLunisolarCalendar("2026-04-23", { months: 1 }, "shaka-amanta") // "2026-05-22" (the tithi is skipped: the day before)
 * @example addDateInHinduLunisolarCalendar("1985-08-01", { years: 1 }, "vikram-purnimanta") // "1986-07-22" (leap krishna 1 to M05 krishna 1)
 * @example addDateInHinduLunisolarCalendar("1984-01-19", { years: 1 }, "vikram-purnimanta") // "1985-01-08" (krishna 1 is skipped: krishna 2)
 * @example addDateInHinduLunisolarCalendar("1984-01-19", { years: 1 }, "shaka-amanta") // "1985-01-07" (the day before, in the bright half)
 * @example addDateInHinduLunisolarCalendar("1983-04-14", { days: -1 }, "shaka-amanta") // "" (before the range)
 * @example addDateInHinduLunisolarCalendar("2026-02-30", { days: 1 }, "shaka-amanta") // ""
 */
export function addDateInHinduLunisolarCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  reckoning: HinduLunisolarReckoning,
  options?: {
    /**
     * What to do when the tithi or adhika month does not exist in the target. `"constrain"` moves
     * a skipped tithi to the day before it, or to the month's first day, and a missing adhika
     * month to the common month after it; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  const calendar = hinduLunisolarCalendarOf(reckoning);
  return calendar === null
    ? ""
    : addComputedDate(calendar, value, units, options, 1);
}
