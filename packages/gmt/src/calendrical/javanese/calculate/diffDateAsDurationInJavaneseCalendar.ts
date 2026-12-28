import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { javaneseCalendarOf } from "../../../internal/computedCalendar/javanese";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";
import type { JavaneseKurup } from "../../../types/javanese-calendar-date";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the Javanese
 * calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - `kurup` names the count, `"asapon"` (the Yogyakarta and Surakarta palaces, `1936-03-24` to
 *   `2052-08-25`) or `"aboge"` (the count some communities keep, one day later, from `1819-10-20`),
 *   as in `convertDateToJavaneseCalendar`. GMT has no default; a missing or unknown value returns
 *   `""`.
 *   Both dates are read with it; either one outside the kurup's range returns `""`.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`, compared before a day is clamped. `unit` is the largest unit
 *   used, singular or plural, as in `diffDateAsDuration`.
 * - No rounding: the result is exact in the largest unit asked for. It counts from `date1`; equal
 *   dates give `"PT0S"` and a `date2` before `date1` gives a leading `-`.
 * - An invalid date, or a `unit` that is not a date unit, returns `""`.
 * - Cost: O(1) for any span. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @param kurup "asapon" or "aboge"
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInJavaneseCalendar("2025-06-27", "2026-08-26", "years", "asapon") // "P1Y2M11D"
 * @example diffDateAsDurationInJavaneseCalendar("2025-06-27", "2026-08-26", "months", "asapon") // "P14M11D"
 * @example diffDateAsDurationInJavaneseCalendar("2026-08-26", "2025-06-27", "years", "asapon") // "-P1Y2M11D"
 * @example diffDateAsDurationInJavaneseCalendar("1936-03-23", "2026-06-17", "days", "asapon") // "" (before the kurup)
 */
export function diffDateAsDurationInJavaneseCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
  kurup: JavaneseKurup,
): string {
  const calendar = javaneseCalendarOf(kurup);
  return calendar === null
    ? ""
    : diffComputedDate(calendar, date1, date2, unit);
}
