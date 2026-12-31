import { wetonAt } from "../../../internal/computedCalendar/javaneseWeton";
import { epochDayOfDate } from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { JavaneseWeton } from "../../../types/javanese-calendar-date";

/**
 * Read the Javanese weton of an ISO 8601 date: its weekday and its day in the five-day market week
 * (pasaran).
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - `dayOfWeek` is the ISO number, Monday 1 to Sunday 7.
 * - `pasaran` is 1 Legi (also Manis), 2 Pahing (also Paing), 3 Pon, 4 Wage, 5 Kliwon.
 * - The pair is the weton and comes back every 35 days. It does not depend on the count (kurup) of
 *   the Javanese calendar, so there is no kurup argument.
 * - A Javanese day starts at sunset, and the result is the day whose daylight the ISO date holds. A
 *   person born after sunset has the next day's weton: pass the next date.
 * - To find a date with a given weton, use `buildDateFromJavaneseWetonOnOrBefore` or
 *   `buildDateFromJavaneseWetonOnOrAfter`.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Computed by rule; no published table was compared.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "1945-08-17"
 * @returns the date's weekday and pasaran, or null on invalid input
 *
 * @example convertDateToJavaneseWeton("1945-08-17") // { dayOfWeek: 5, pasaran: 1 } (Friday Legi)
 * @example convertDateToJavaneseWeton("2026-06-17") // { dayOfWeek: 3, pasaran: 5 } (Wednesday Kliwon)
 * @example convertDateToJavaneseWeton("2026-02-30") // null
 */
export function convertDateToJavaneseWeton(
  value: string,
): JavaneseWeton | null {
  try {
    const date = plainDateOf(value);
    return date === null ? null : wetonAt(epochDayOfDate(date));
  } catch {
    return null;
  }
}
