import { canonicalCalendarSystem, formatDateInCalendar } from "../../internal";
import { calendarDateFromMonthCode } from "../../internal/temporalCompat";
import type { CalendarSystem } from "../../types";

/**
 * Build a calendar-annotated date from a calendar year, month code and day.
 *
 * - Returns the RFC 9557 string `Temporal.PlainDate#toString()` writes: the digits are the ISO 8601 date
 *   and the `[u-ca=<id>]` annotation names the calendar (RFC 9557 §3.3); `iso8601` has none.
 * - `monthCode` is a Table 5 month code: `"M01"` to `"M12"`, `"M13"` where the calendar has a
 *   thirteenth month, `"M05L"` for Adar I in a Hebrew leap year. A month code, not a month
 *   number, because a number shifts in a Hebrew leap year and the code does not.
 * - A date that does not exist is `""`, never moved to a nearby day (RFC 5545 §3.3.10, RFC 7529
 *   §4.1): Hebrew `M05L` in a common year, Persian `M12` 30 in a common year, February 30.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - `year`, `day` and `monthCode` must be an integer, an integer and a string; nothing is converted.
 * - `calendar` is a calendar id; an alias or another letter case is canonicalized, as
 *   in `convertDateToCalendar`. `chinese` and `dangi` are refused (compat D33), as are
 *   `islamic`, `islamic-rgsa` and `gregorian`.
 * - Returns "" on invalid input.
 *
 * @param year calendar year (the proleptic year; zero and negative years exist)
 * @param monthCode month code: "M01".."M13", or "M05L"
 * @param day day of the month, from 1
 * @param calendar target calendar id
 * @returns RFC 9557 PlainDate string, or "" on invalid input
 *
 * @example buildCalendarDateFromYear(2024, "M03", 20, "japanese") // "2024-03-20[u-ca=japanese]"
 * @example buildCalendarDateFromYear(1403, "M12", 30, "persian") // "2025-03-20[u-ca=persian]"
 * @example buildCalendarDateFromYear(5784, "M05L", 1, "hebrew") // "2024-02-10[u-ca=hebrew]"
 * @example buildCalendarDateFromYear(2024, "M02", 29, "iso8601") // "2024-02-29"
 * @example buildCalendarDateFromYear(5785, "M05L", 1, "hebrew") // "" (no Adar I in a common year)
 * @example buildCalendarDateFromYear(2023, "M02", 29, "iso8601") // ""
 * @example buildCalendarDateFromYear(1.5, "M03", 20, "gregory") // ""
 * @example buildCalendarDateFromYear(2024, "M03", 20, "chinese" as never) // ""
 */
export function buildCalendarDateFromYear(
  year: number,
  monthCode: string,
  day: number,
  calendar: CalendarSystem,
): string {
  try {
    if (
      !Number.isInteger(year) ||
      !Number.isInteger(day) ||
      typeof monthCode !== "string"
    ) {
      return "";
    }
    const target = canonicalCalendarSystem(calendar);
    if (!target) {
      return "";
    }
    const date = calendarDateFromMonthCode(target, year, monthCode, day);
    return date === null ? "" : formatDateInCalendar(date, target);
  } catch {
    // Never throws (Core Rule 3): Temporal refuses what does not exist.
    return "";
  }
}
