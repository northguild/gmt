import { calendarDateOf } from "../../internal/calendarDateString";
import { isLunisolar } from "../../internal/lunisolar";
import { calendarFieldsOf } from "../../internal/temporalCompat";

/**
 * Read the era year of a calendar-annotated date.
 *
 * - The digits are the ISO 8601 date; the `[u-ca=<id>]` annotation names the calendar (RFC 9557
 *   §3.3). A date-time is read as its date.
 * - The year within the era (§4.1.12); it is not range-checked and can be zero or negative in single-era calendars.
 * - Returns an unpadded base-10 integer, not an ISO date component: unlike `parseYearFromDate` (`"0005"`) and `parseDayFromDate` (`"05"`), which return ISO digits.
 * - Returns "" for an ISO date with no annotation or `[u-ca=iso8601]`, which has no era; use `isValidCalendarDate` to tell this from invalid input.
 * - Accepts what `isValidCalendarDate` accepts, including `chinese` and `dangi`, which GMT computes itself. Read through the GMT engine, never the host.
 * - Returns "" on invalid input.
 *
 * @param value ISO date or date-time string with at most one `u-ca` annotation
 * @returns The era year as a string, or "" on invalid input
 *
 * @example parseEraYearFromCalendarDate("2024-03-20[u-ca=japanese]") // "6"
 * @example parseEraYearFromCalendarDate("-000001-07-10[u-ca=coptic]") // "-285"
 * @example parseEraYearFromCalendarDate("2024-03-20") // ""
 * @example parseEraYearFromCalendarDate("2024-07-10[u-ca=chinese]") // ""
 * @example parseEraYearFromCalendarDate("invalid") // ""
 */
export function parseEraYearFromCalendarDate(value: string): string {
  try {
    const date = calendarDateOf(value);
    if (date === null) return "";
    // chinese and dangi are read by GMT's engine, never the host (compat exception).
    if (isLunisolar(date.calendarId)) {
      const f = calendarFieldsOf(date, date.calendarId);
      return f.eraYear === undefined ? "" : String(f.eraYear);
    }
    return date.eraYear === undefined ? "" : String(date.eraYear);
  } catch {
    // Never throws (Core Rule 3): a hostile argument is invalid input.
    return "";
  }
}
