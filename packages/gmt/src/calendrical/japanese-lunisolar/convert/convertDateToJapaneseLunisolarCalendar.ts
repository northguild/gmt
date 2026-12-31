import { readJapaneseLunisolarDate } from "../../../internal/computedCalendar/japaneseLunisolar";
import type {
  JapaneseLunisolarCalendarDate,
  JapaneseLunisolarResolution,
} from "../../../types/japanese-lunisolar-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Japanese lunisolar calendar (kyūreki).
 *
 * Temporal has no calendar id for it, so the fields come from an ISO date and the result is a plain
 * object. Japan abolished the calendar from 1873-01-01 and official calendars printed its dates
 * until 1909. No public body decides it now.
 *
 * - `value` is a strict ISO 8601 calendar date. A date-time, an annotation, a zone or a value that
 *   is not a string is `null`.
 * - A month starts on the civil day of the new moon at UTC+9 and has 29 or 30 days. A leap month
 *   repeats the number of the month before it, with an `L`: `M06L` follows `M06`.
 * - Range: `1888-02-12` to `2103-02-06`; a date outside it is `null`. It starts in 1888 because
 *   lunar 1888 is the first year wholly on the UTC+9 civil day, Japan's from 1888-01-01; before
 *   that a date depends on the meridian chosen.
 * - Checked against: National Astronomical Observatory of Japan, _暦Wiki_, month 8 day 15 of the
 *   years it lists, 2011 to 2050, and the month starts of 1984-85 and 2014-15; and the almanac of
 *   1908, _明治四十一年略本暦_.
 * - `resolution` names the leap month of the winter of 2033-34, which the calendar's rule cannot
 *   decide. Every date takes one, although only lunar 2033 and 2034 depend on it. The National
 *   Astronomical Observatory of Japan gives the three and chooses none; the Japan Association for
 *   Calendars and Culture Promotion, a private body, recommends `"leap-month-11"`. A missing or
 *   unknown value is `null`.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-12-23"
 * @param resolution "leap-month-11", "leap-month-7" or "leap-month-1"
 * @returns the date's Japanese lunisolar calendar fields, or null on invalid input
 *
 * @example convertDateToJapaneseLunisolarCalendar("2026-12-23", "leap-month-11") // { year: 2026, month: 11, monthCode: "M11", day: 15, dayOfYear: 310, daysInMonth: 30, daysInYear: 355, monthsInYear: 12, inLeapYear: false }
 * @example convertDateToJapaneseLunisolarCalendar("2025-07-25", "leap-month-11")?.monthCode // "M06L"
 * @example convertDateToJapaneseLunisolarCalendar("2033-08-25", "leap-month-7")?.monthCode // "M07L"
 * @example convertDateToJapaneseLunisolarCalendar("2033-08-25", "leap-month-11")?.monthCode // "M08"
 * @example convertDateToJapaneseLunisolarCalendar("1888-02-11", "leap-month-11") // null
 * @example convertDateToJapaneseLunisolarCalendar("2026-02-17T00:00", "leap-month-11") // null
 */
export function convertDateToJapaneseLunisolarCalendar(
  value: string,
  resolution: JapaneseLunisolarResolution,
): JapaneseLunisolarCalendarDate | null {
  try {
    return readJapaneseLunisolarDate(value, resolution);
  } catch {
    return null;
  }
}
