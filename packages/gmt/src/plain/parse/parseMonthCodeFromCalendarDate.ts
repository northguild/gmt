import { calendarDateOf } from "../../internal/calendarDateString";
import { isLunisolar } from "../../internal/lunisolar";
import { calendarFieldsOf } from "../../internal/temporalCompat";

/**
 * Read the month code of a calendar-annotated date.
 *
 * - The digits are the ISO 8601 date; the `[u-ca=<id>]` annotation names the calendar (RFC 9557
 *   §3.3). A date-time is read as its date.
 * - The month code: `M01`-`M12`, or one of Intl era/monthCode Table 3: `M13` in the Coptic and Ethiopic calendars, `M05L` for the Hebrew leap month, `M01L`-`M12L` for a Chinese or Dangi leap month.
 * - Accepts what `isValidCalendarDate` accepts, including `chinese` and `dangi`, which GMT computes itself. Read through the GMT engine, never the host.
 * - Returns "" on invalid input.
 *
 * @param value ISO date or date-time string with at most one `u-ca` annotation
 * @returns The month code as a string, or "" on invalid input
 *
 * @example parseMonthCodeFromCalendarDate("2024-03-20[u-ca=japanese]") // "M03"
 * @example parseMonthCodeFromCalendarDate("2024-02-10[u-ca=hebrew]") // "M05L"
 * @example parseMonthCodeFromCalendarDate("2024-09-10[u-ca=ethiopic]") // "M13"
 * @example parseMonthCodeFromCalendarDate("2024-03-20") // "M03"
 * @example parseMonthCodeFromCalendarDate("2024-07-10[u-ca=chinese]") // "M06"
 * @example parseMonthCodeFromCalendarDate("invalid") // ""
 */
export function parseMonthCodeFromCalendarDate(value: string): string {
  try {
    const date = calendarDateOf(value);
    if (date === null) return "";
    // chinese and dangi are read by GMT's engine, never the host (compat exception).
    if (isLunisolar(date.calendarId)) {
      const f = calendarFieldsOf(date, date.calendarId);
      return f.monthCode;
    }
    return date.monthCode;
  } catch {
    // Never throws (Core Rule 3): a hostile argument is invalid input.
    return "";
  }
}
