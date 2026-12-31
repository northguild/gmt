import { pawukonAt } from "../../../internal/computedCalendar/pawukon";
import { epochDayOfDate } from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { BalinesePawukonDate } from "../../../types/balinese-pawukon-date";

/**
 * Read an ISO 8601 date as a day of the Balinese Pawukon.
 *
 * - The cycle has 210 days, 30 wuku of seven days, and ten weeks of 1 to 10 days that run
 *   together. It has no year number, so each result repeats every 210 days.
 * - Two breaks: the 4- and 8-day weeks hold one day for three days (Sunday to Tuesday of wuku 11),
 *   and the 9-day week holds its first day for four (Sunday to Wednesday of wuku 1).
 * - Every week counts from 1, and no names are returned; spellings differ between sources. The
 *   1-day week has one day, Luang: `ekawara` is `null` on a date without it. `dasawara` 10 is
 *   Raksasa.
 * - `dayOfWeek` is the ISO number, Monday 1 to Sunday 7: Soma 1, Anggara 2, Buda 3, Wraspati 4,
 *   Sukra 5, Saniscara 6, Redite 7. A wuku starts on Sunday, so `7` is its first day, not its last.
 * - The Balinese day starts at sunrise. This function names the civil date: the result is the
 *   Balinese day that begins at sunrise on `value`. For a moment between midnight and sunrise, pass
 *   the date before. GMT does not compute the sunrise.
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - Checked against: _Kalender Bali_, the month pages of 2026.
 * - Returns a fresh object each call and never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date, such as "2026-06-17"
 * @returns the day's place in the cycle and in each of its ten weeks, or null on invalid input
 *
 * @example convertDateToBalinesePawukon("2026-06-17") // { day: 74, wuku: 11, ekawara: 1, dwiwara: 2, triwara: 2, caturwara: 4, pancawara: 5, sadwara: 2, dayOfWeek: 3, astawara: 8, sangawara: 8, dasawara: 6 } (Galungan)
 * @example convertDateToBalinesePawukon("2026-04-05") // { day: 1, wuku: 1, ekawara: null, dwiwara: 1, triwara: 1, caturwara: 1, pancawara: 2, sadwara: 1, dayOfWeek: 7, astawara: 1, sangawara: 1, dasawara: 5 } (Sunday, the first day)
 * @example convertDateToBalinesePawukon("2026-02-30") // null
 * @example convertDateToBalinesePawukon("2026-06-17T06:00") // null
 */
export function convertDateToBalinesePawukon(
  value: string,
): BalinesePawukonDate | null {
  try {
    const date = plainDateOf(value);
    return date === null ? null : pawukonAt(epochDayOfDate(date));
  } catch {
    return null;
  }
}
