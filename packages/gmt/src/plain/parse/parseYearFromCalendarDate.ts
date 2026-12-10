import { calendarDateOf } from "../../internal/calendarDateString";
import { isLunisolar } from "../../internal/lunisolar";
import { calendarFieldsOf } from "../../internal/temporalCompat";

/**
 * Read the year of a calendar-annotated date.
 *
 * - The digits are the ISO 8601 date; the `[u-ca=<id>]` annotation names the calendar (RFC 9557
 *   §3.3). A date-time is read as its date.
 * - The arithmetic year Temporal's `year` returns: proleptic, with zero and negative values allowed.
 * - Returns an unpadded base-10 integer, not an ISO date component: unlike `parseYearFromDate` (`"0005"`) and `parseDayFromDate` (`"05"`), which return ISO digits.
 * - Accepts what `isValidCalendarDate` accepts, including `chinese` and `dangi`, which GMT computes itself. Read through the GMT engine, never the host.
 * - Returns "" on invalid input.
 *
 * @param value ISO date or date-time string with at most one `u-ca` annotation
 * @returns The year as a string, or "" on invalid input
 *
 * @example parseYearFromCalendarDate("2024-03-20[u-ca=japanese]") // "2024"
 * @example parseYearFromCalendarDate("-000001-07-10[u-ca=coptic]") // "-285"
 * @example parseYearFromCalendarDate("0000-12-31[u-ca=gregory]") // "0"
 * @example parseYearFromCalendarDate("2024-03-20") // "2024"
 * @example parseYearFromCalendarDate("2024-03-20[u-ca=chinese]") // "2024"
 * @example parseYearFromCalendarDate("invalid") // ""
 */
export function parseYearFromCalendarDate(value: string): string {
  try {
    const date = calendarDateOf(value);
    if (date === null) return "";
    // chinese and dangi are read by GMT's engine, never the host (compat exception).
    if (isLunisolar(date.calendarId)) {
      const f = calendarFieldsOf(date, date.calendarId);
      return String(f.year);
    }
    return String(date.year);
  } catch {
    // Never throws (Core Rule 3): a hostile argument is invalid input.
    return "";
  }
}
