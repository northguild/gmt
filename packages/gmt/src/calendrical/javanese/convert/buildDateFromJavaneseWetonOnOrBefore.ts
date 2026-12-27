import { buildDateFromWeton } from "../../../internal/computedCalendar/javaneseWeton";
import type { JavaneseWeton } from "../../../types/javanese-calendar-date";

/**
 * Find the latest ISO 8601 date on or before `onOrBefore` that has a given Javanese weton: a weekday
 * and a day of the five-day market week (pasaran).
 *
 * - `weton.dayOfWeek` is the ISO number, Monday 1 to Sunday 7. `weton.pasaran` is 1 Legi, 2 Pahing,
 *   3 Pon, 4 Wage, 5 Kliwon. Each must be an integer; nothing is converted. Any other value gives
 *   `""`.
 * - A result of `convertDateToJavaneseWeton` passes straight back in. A function carrying the
 *   properties counts as an object; each property is read once and other properties are ignored.
 * - `onOrBefore` itself counts. A pair comes back every 35 days. For a match strictly before a
 *   date, pass the day before it.
 * - `onOrBefore` is an ISO 8601 date (`"2026-12-27"`). A date-time, an annotation, a zone or a value
 *   that is not a string gives `""`.
 * - A match before `-271821-04-19` (TC39 `ISODateWithinLimits`) gives `""`, never another match.
 * - A Javanese day starts at sunset the evening before. The ISO date returned is the one whose
 *   daylight the Javanese day holds.
 * - A weton does not depend on the count (kurup) of the Javanese calendar, so there is no kurup
 *   argument.
 * - Never throws. Cost: O(1).
 *
 * @param weton weekday and pasaran
 * @param onOrBefore ISO 8601 date the result is on or before
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromJavaneseWetonOnOrBefore({ dayOfWeek: 2, pasaran: 5 }, "2026-12-27") // "2026-11-24" (Tuesday Kliwon)
 * @example buildDateFromJavaneseWetonOnOrBefore({ dayOfWeek: 3, pasaran: 5 }, "2026-06-17") // "2026-06-17" (the date counts)
 * @example buildDateFromJavaneseWetonOnOrBefore({ dayOfWeek: 2, pasaran: 6 }, "2026-12-27") // ""
 * @example buildDateFromJavaneseWetonOnOrBefore({ dayOfWeek: 2, pasaran: 4 }, "-271821-04-19") // "" (match is out of range)
 */
export function buildDateFromJavaneseWetonOnOrBefore(
  weton: JavaneseWeton,
  onOrBefore: string,
): string {
  try {
    return buildDateFromWeton(weton, onOrBefore, -1);
  } catch {
    return "";
  }
}
