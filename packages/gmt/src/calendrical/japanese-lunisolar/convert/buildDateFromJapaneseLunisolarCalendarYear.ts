import { buildJapaneseLunisolarDateFromYear } from "../../../internal/computedCalendar/japaneseLunisolar";
import type { JapaneseLunisolarResolution } from "../../../types/japanese-lunisolar-calendar-date";

/**
 * Build the ISO 8601 date of a Japanese lunisolar (kyūreki) year, month code and day.
 *
 * Temporal has no calendar id for this calendar, so the date comes back as ISO. Japan
 * abolished the calendar from 1873-01-01 and official calendars printed its dates until 1909. No
 * public body decides it now.
 *
 * - `year` is the ISO year in which the lunar year begins, 1888 to 2102. `year` and `day` must be
 *   integers and `monthCode` a string; nothing is converted.
 * - `monthCode` is `"M01"` to `"M12"`, or the same with `L` for a leap month. A leap month the
 *   year does not have gives `""`. `"M13"`, `"m01"` and `"M1"` give `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`).
 * - A month starts on the civil day of the new moon at UTC+9, so the results run from
 *   `1888-02-12` to `2103-02-06`. The range starts in 1888 because lunar 1888 is the first year
 *   wholly on the UTC+9 civil day, Japan's from 1888-01-01.
 * - `resolution` names the leap month of the winter of 2033-34, which the calendar's rule cannot
 *   decide. Every date takes one, although only lunar 2033 and 2034 depend on it. The National
 *   Astronomical Observatory of Japan gives the three and chooses none; the Japan Association for
 *   Calendars and Culture Promotion, a private body, recommends `"leap-month-11"`. A missing or
 *   unknown value gives `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year related ISO year of the lunar year
 * @param monthCode "M01" to "M12", or "M01L" to "M12L" for a leap month
 * @param day day of the month, from 1
 * @param resolution "leap-month-11", "leap-month-7" or "leap-month-1"
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromJapaneseLunisolarCalendarYear(2026, "M01", 1, "leap-month-11") // "2026-02-17"
 * @example buildDateFromJapaneseLunisolarCalendarYear(2025, "M06L", 29, "leap-month-11") // "2025-08-22"
 * @example buildDateFromJapaneseLunisolarCalendarYear(2033, "M11", 1, "leap-month-11") // "2033-11-22"
 * @example buildDateFromJapaneseLunisolarCalendarYear(2033, "M11", 1, "leap-month-7") // "2033-12-22"
 * @example buildDateFromJapaneseLunisolarCalendarYear(2025, "M06L", 30, "leap-month-11") // "" (that month has 29 days)
 * @example buildDateFromJapaneseLunisolarCalendarYear(1887, "M01", 1, "leap-month-11") // ""
 */
export function buildDateFromJapaneseLunisolarCalendarYear(
  year: number,
  monthCode: string,
  day: number,
  resolution: JapaneseLunisolarResolution,
): string {
  try {
    return buildJapaneseLunisolarDateFromYear(year, monthCode, day, resolution);
  } catch {
    return "";
  }
}
