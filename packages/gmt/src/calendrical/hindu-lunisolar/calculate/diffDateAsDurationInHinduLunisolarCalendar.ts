import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { hinduLunisolarCalendarOf } from "../../../internal/computedCalendar/hinduLunisolar";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";
import type { HinduLunisolarReckoning } from "../../../types/hindu-lunisolar-calendar-date";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the Hindu
 * lunisolar calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Months are those of the reckoning: new moon to new moon, or full moon to full moon in
 *   `"vikram-purnimanta"`. There is no default; a missing or unknown `reckoning` returns `""`.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - The adhika month counts as a month. From it to the same tithi of the common month after it, a
 *   year on, is `P1Y`. In the dark half of `"vikram-purnimanta"` it is `P12M`: that half of the
 *   common month comes before the leap month, so a year from the leap month has not yet passed.
 * - Years and months compare tithis before any day is moved, so a difference can be days where
 *   adding one month lands on `date2`, as January 31 to February 29 is `P29D` in Temporal.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - Months and tithis are those of `convertDateToHinduLunisolarCalendar`. GMT uses one published
 *   method: the Indian Calendar Reform Committee's, with sunrise at its Central Station (82°30′ E,
 *   23°11′ N). Regional almanacs use other places and methods, so a printed date can differ by a
 *   day or a month.
 * - Range: `1983-04-14` to `2123-03-27`; an invalid date, a date outside the range or a `unit`
 *   that is not a date unit returns `""`.
 * - Cost: O(1) for every unit. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @param reckoning "shaka-amanta", "vikram-purnimanta" or "vikram-kartikadi"
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInHinduLunisolarCalendar("2025-10-22", "2026-11-10", "years", "shaka-amanta") // "P1Y"
 * @example diffDateAsDurationInHinduLunisolarCalendar("2025-10-22", "2026-11-10", "months", "shaka-amanta") // "P13M"
 * @example diffDateAsDurationInHinduLunisolarCalendar("2026-05-02", "2026-06-01", "years", "shaka-amanta") // "P1M"
 * @example diffDateAsDurationInHinduLunisolarCalendar("2026-03-20", "2027-04-07", "years", "shaka-amanta") // "P12M28D"
 * @example diffDateAsDurationInHinduLunisolarCalendar("1985-08-01", "1986-08-20", "years", "shaka-amanta") // "P1Y"
 * @example diffDateAsDurationInHinduLunisolarCalendar("1985-08-01", "1986-07-22", "years", "vikram-purnimanta") // "P12M"
 * @example diffDateAsDurationInHinduLunisolarCalendar("1985-08-01", "1986-08-20", "years", "vikram-purnimanta") // "P1Y1M"
 * @example diffDateAsDurationInHinduLunisolarCalendar("2026-03-28", "2026-03-20", "days", "shaka-amanta") // "-P8D"
 * @example diffDateAsDurationInHinduLunisolarCalendar("1983-04-13", "2026-01-01", "days", "shaka-amanta") // ""
 */
export function diffDateAsDurationInHinduLunisolarCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
  reckoning: HinduLunisolarReckoning,
): string {
  const calendar = hinduLunisolarCalendarOf(reckoning);
  return calendar === null
    ? ""
    : diffComputedDate(calendar, date1, date2, unit);
}
