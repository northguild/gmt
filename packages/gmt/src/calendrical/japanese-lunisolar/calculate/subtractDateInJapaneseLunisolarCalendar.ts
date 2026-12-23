import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { japaneseLunisolarCalendarOf } from "../../../internal/computedCalendar/japaneseLunisolar";
import type { DateDurationUnit, Overflow } from "../../../types";
import type { JapaneseLunisolarResolution } from "../../../types/japanese-lunisolar-calendar-date";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Japanese
 * lunisolar calendar (kyūreki).
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Japanese lunisolar calendar is the unit system the amounts are counted in.
 * - The same as adding the negated amounts, as Temporal's `subtract` is. Intl era/monthCode
 *   §4.1.18 order: the years first (keeping the month code), then the months, then the day is
 *   clamped once (to the month's 29 or 30 days), then `7 * weeks + days`.
 * - Months count real months, leap months included: a leap year has 13 of them.
 * - Subtracting years from a leap month the target year lacks: `constrain` lands on the common
 *   month of that number, `reject` returns `""`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - `resolution` names the leap month of the winter of 2033-34, which the calendar's rule cannot
 *   decide. One resolution counts the whole operation; days and weeks never depend on it. A
 *   missing or unknown value returns `""` for every date.
 * - Range: `1888-02-12` to `2103-02-06`; a start or result outside it returns `""`.
 * - Cost: years, weeks and days O(1); months O(|months| / 12), at most the table's 215 years.
 *   Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-12-23"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param resolution "leap-month-11", "leap-month-7" or "leap-month-1"
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInJapaneseLunisolarCalendar("2034-01-20", { months: 1 }, "leap-month-11") // "2033-12-22"
 * @example subtractDateInJapaneseLunisolarCalendar("2036-07-23", { years: 3 }, "leap-month-11") // "2033-06-27" (2033 has no M06L, constrained)
 * @example subtractDateInJapaneseLunisolarCalendar("2036-07-23", { years: 3 }, "leap-month-11", { overflow: "reject" }) // ""
 * @example subtractDateInJapaneseLunisolarCalendar("2034-03-20", { months: 7 }, "leap-month-7") // "2033-08-25"
 * @example subtractDateInJapaneseLunisolarCalendar("1888-02-12", { days: 1 }, "leap-month-11") // ""
 */
export function subtractDateInJapaneseLunisolarCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  resolution: JapaneseLunisolarResolution,
  options?: {
    /**
     * What to do when the day or leap month does not exist in the target. `"constrain"` clamps it;
     * `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  const calendar = japaneseLunisolarCalendarOf(resolution);
  return calendar === null
    ? ""
    : addComputedDate(calendar, value, units, options, -1);
}
