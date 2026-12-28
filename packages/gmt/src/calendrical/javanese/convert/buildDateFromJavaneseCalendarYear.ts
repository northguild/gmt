import { buildJavaneseDateFromYear } from "../../../internal/computedCalendar/javanese";
import type { JavaneseKurup } from "../../../types/javanese-calendar-date";

/**
 * Build the ISO 8601 date of a year, month code and day in the Javanese (Sultan Agung) calendar.
 *
 * No CLDR id exists for this calendar, so the date comes back as ISO.
 *
 * - `year` and `day` must be integers and `monthCode` a string; nothing is converted.
 * - `year` is Anno Javanico. `monthCode` is `"M01"` (Sura) to `"M12"` (Besar); no leap month
 *   exists.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`).
 * - `kurup` names the count. GMT has no default; a missing or unknown value gives `""`, and so does
 *   a date outside the kurup's range.
 *   - `"asapon"`: the Yogyakarta and Surakarta palaces, `1936-03-24` (1 M01 1867) to `2052-08-25`
 *     (29 M12 1986). The kurup drops 30 M12 1986.
 *   - `"aboge"`: the count some communities keep, one day later, from `1819-10-20` (1 M01 1747).
 *     Its dates before 1936 are not palace dates.
 * - A Javanese day starts at sunset. The ISO date returned is the one whose daylight the Javanese
 *   day holds.
 * - Never throws. Cost: O(1).
 *
 * @param year year, Anno Javanico
 * @param monthCode "M01" to "M12"
 * @param day day of the month, from 1
 * @param kurup "asapon" or "aboge"
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromJavaneseCalendarYear(1960, "M03", 12, "asapon") // "2026-08-26" (Garebeg Mulud)
 * @example buildDateFromJavaneseCalendarYear(1960, "M03", 12, "aboge") // "2026-08-27"
 * @example buildDateFromJavaneseCalendarYear(1986, "M12", 30, "asapon") // "" (the dropped day)
 */
export function buildDateFromJavaneseCalendarYear(
  year: number,
  monthCode: string,
  day: number,
  kurup: JavaneseKurup,
): string {
  try {
    return buildJavaneseDateFromYear(year, monthCode, day, kurup);
  } catch {
    return "";
  }
}
