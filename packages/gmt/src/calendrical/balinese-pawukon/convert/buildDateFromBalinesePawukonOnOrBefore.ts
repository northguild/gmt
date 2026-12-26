import {
  pawukonOnOrBefore,
  readPawukonPosition,
} from "../../../internal/computedCalendar/pawukon";
import {
  epochDayOfDate,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { BalinesePawukonPosition } from "../../../types/balinese-pawukon-date";

/**
 * Find the latest ISO 8601 date on or before `onOrBefore` that is a given day of the Balinese Pawukon.
 *
 * - A wuku and a day of the week name one day of the 210-day cycle, so the date repeats every 210
 *   days. `onOrBefore` itself counts.
 * - `position.wuku` is 1 to 30 (1 is Sinta) and `position.dayOfWeek` 1 to 7. Each must be an
 *   integer; nothing is converted. Any other value gives `""`.
 * - `dayOfWeek` is the ISO number, Monday 1 to Sunday 7: Soma 1, Anggara 2, Buda 3, Wraspati 4,
 *   Sukra 5, Saniscara 6, Redite 7. A wuku starts on Sunday, so `7` is its first day, not its last.
 * - A result of `convertDateToBalinesePawukon` passes straight back in: only `wuku` and
 *   `dayOfWeek` are read, so editing its `day` has no effect. A function carrying the properties
 *   counts as an object; each property is read once and other properties are ignored.
 * - `onOrBefore` is an ISO 8601 date (`"2026-06-17"`). A date-time, an annotation, a zone or a value
 *   that is not a string gives `""`.
 * - A match before `-271821-04-19` (TC39 `ISODateWithinLimits`) gives `""`, never another match.
 * - For the latest match strictly before a date, pass the day before it.
 * - The Balinese day starts at sunrise. The ISO date returned is the one on whose sunrise the
 *   Balinese day begins; before that sunrise the Balinese day is the day before. GMT does not
 *   compute the sunrise.
 * - Never throws. Cost: O(1).
 *
 * @param position Wuku and day of the week
 * @param onOrBefore ISO 8601 date the result is on or before
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromBalinesePawukonOnOrBefore({ wuku: 11, dayOfWeek: 3 }, "2026-12-26") // "2026-06-17" (Galungan, a Wednesday)
 * @example buildDateFromBalinesePawukonOnOrBefore({ wuku: 11, dayOfWeek: 3 }, "2026-06-17") // "2026-06-17" (the day counts)
 * @example buildDateFromBalinesePawukonOnOrBefore({ wuku: 11, dayOfWeek: 3 }, "2026-06-16") // "2025-11-19"
 * @example buildDateFromBalinesePawukonOnOrBefore({ wuku: 31, dayOfWeek: 3 }, "2026-12-26") // ""
 * @example buildDateFromBalinesePawukonOnOrBefore({ wuku: 21, dayOfWeek: 7 }, "-271821-04-19") // "" (match is out of range)
 */
export function buildDateFromBalinesePawukonOnOrBefore(
  position: BalinesePawukonPosition,
  onOrBefore: string,
): string {
  try {
    const read = readPawukonPosition(position);
    if (read === null) {
      return "";
    }
    const date = plainDateOf(onOrBefore);
    if (date === null) {
      return "";
    }
    const result = pawukonOnOrBefore(read, epochDayOfDate(date));
    return result < MIN_EPOCH_DAY || result > MAX_EPOCH_DAY
      ? ""
      : isoDateString(result);
  } catch {
    return "";
  }
}
