import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { japaneseLunisolarCalendarOf } from "../../../internal/computedCalendar/japaneseLunisolar";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";
import type { JapaneseLunisolarResolution } from "../../../types/japanese-lunisolar-calendar-date";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the
 * Japanese lunisolar calendar (kyūreki).
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode §4.1.19 `NonISODateUntil`: whole years, then months, then days, each the
 *   largest count that does not pass `date2`. `unit` is the largest unit used, singular or
 *   plural, as in `diffDateAsDuration`. Weeks and days are the same as `diffDateAsDuration`'s.
 * - Months count real months, leap months included: a leap year has 13 of them. A leap month
 *   sorts after the common month of its number (§4.1.17), so a year from a leap month to that
 *   common month reads as `"P12M"`.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - `resolution` names the leap month of the winter of 2033-34, which the calendar's rule cannot
 *   decide. One resolution counts the whole operation; days and weeks never depend on it. A
 *   missing or unknown value returns `""` for every date.
 * - Range: `1888-02-12` to `2103-02-06`; a date outside it returns `""`.
 * - An invalid date, or a `unit` that is not a date unit, returns `""`.
 * - Cost: years, weeks and days O(1); months O(years between the dates), at most the table's 215
 *   years. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @param resolution "leap-month-11", "leap-month-7" or "leap-month-1"
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInJapaneseLunisolarCalendar("2025-01-29", "2026-02-17", "years", "leap-month-11") // "P1Y"
 * @example diffDateAsDurationInJapaneseLunisolarCalendar("2025-01-29", "2026-02-17", "months", "leap-month-11") // "P13M"
 * @example diffDateAsDurationInJapaneseLunisolarCalendar("2025-07-25", "2026-07-14", "years", "leap-month-11") // "P12M" (2025 M06L 1 -> 2026 M06 1)
 * @example diffDateAsDurationInJapaneseLunisolarCalendar("2033-12-22", "2034-12-11", "years", "leap-month-7") // "P1Y"
 * @example diffDateAsDurationInJapaneseLunisolarCalendar("2034-03-20", "2033-08-25", "months", "leap-month-11") // "-P7M"
 * @example diffDateAsDurationInJapaneseLunisolarCalendar("1888-02-11", "2026-12-23", "days", "leap-month-11") // ""
 */
export function diffDateAsDurationInJapaneseLunisolarCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
  resolution: JapaneseLunisolarResolution,
): string {
  const calendar = japaneseLunisolarCalendarOf(resolution);
  return calendar === null
    ? ""
    : diffComputedDate(calendar, date1, date2, unit);
}
