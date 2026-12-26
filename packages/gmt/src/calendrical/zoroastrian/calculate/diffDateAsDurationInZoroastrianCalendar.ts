import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { zoroastrianCalendarOf } from "../../../internal/computedCalendar/zoroastrian";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";
import type { ZoroastrianCalendarVariant } from "../../../types/zoroastrian-calendar-date";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in a
 * Zoroastrian calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - `variant` names the calendar, `"shahenshahi"`, `"kadmi"` or `"fasli"`, as in
 *   `convertDateToZoroastrianCalendar`.
 *   Both dates are read with the same variant. GMT has no default; a missing or unknown value
 *   returns `""`.
 * - `"fasli"` is the Fasli calendar of the Zoroastrians, not the Indian land-revenue "Fasli year".
 * - A month is one of the 13 parts of a year, so a year is `P13M` when the unit is months.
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
 * @param variant "shahenshahi", "kadmi" or "fasli"
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInZoroastrianCalendar("2026-08-15", "2027-08-15", "months", "shahenshahi") // "P13M"
 * @example diffDateAsDurationInZoroastrianCalendar("2027-08-10", "2027-08-15", "months", "shahenshahi") // "P1M"
 * @example diffDateAsDurationInZoroastrianCalendar("2027-08-15", "2026-08-15", "years", "shahenshahi") // "-P1Y"
 * @example diffDateAsDurationInZoroastrianCalendar("2024-03-20", "2025-03-20", "years", "fasli") // "P12M29D"
 * @example diffDateAsDurationInZoroastrianCalendar("2024-02-30", "2026-12-26", "days", "fasli") // ""
 */
export function diffDateAsDurationInZoroastrianCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
  variant: ZoroastrianCalendarVariant,
): string {
  const calendar = zoroastrianCalendarOf(variant);
  return calendar === null
    ? ""
    : diffComputedDate(calendar, date1, date2, unit);
}
