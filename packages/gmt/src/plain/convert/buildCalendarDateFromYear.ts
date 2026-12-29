import { canonicalCalendarSystem, formatDateInCalendar } from "../../internal";
import { calendarDateFromMonthCode } from "../../internal/temporalCompat";
import type { CalendarSystem } from "../../types";

/**
 * Build a calendar-annotated date from a calendar year, month code and day.
 *
 * - Returns the RFC 9557 string `Temporal.PlainDate#toString()` writes: the digits are the ISO 8601 date
 *   and the `[u-ca=<id>]` annotation names the calendar (RFC 9557 §3.3); `iso8601` has none.
 * - `monthCode` is `"M01"` to `"M12"`, or an additional month code (Intl era/monthCode Table 3):
 *   `"M13"` where the calendar has a thirteenth month, `"M05L"` for Adar I in a Hebrew leap year,
 *   and `"M01L"` to `"M12L"` for a `chinese` or `dangi` leap month. A month code, not a month number, because a number shifts
 *   in a leap year and the code does not.
 * - A date that does not exist is `""`, never moved to a nearby day (RFC 5545 §3.3.10, RFC 7529
 *   §4.1): Hebrew `M05L` in a common year, Persian `M12` 30 in a common year, February 30.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - `year`, `day` and `monthCode` must be an integer, an integer and a string; nothing is converted.
 * - `calendar` is a calendar id; an alias or another letter case is canonicalized, as
 *   in `convertDateToCalendar`. `islamic`, `islamic-rgsa` and `gregorian` are refused.
 * - `chinese` and `dangi` are computed by GMT (Intl era/monthCode §4.1.20 with `reject`); the year
 *   is the related ISO year, `M02L` names the leap month after M02, and a month code or day the year
 *   lacks is `""`.
 * - The `CalendarSystem` type lists the years `chinese`, `dangi`, `islamic-umalqura` and `persian`
 *   are defined for, and where they differ from an almanac.
 * - Returns "" on invalid input.
 *
 * @param year calendar year (the proleptic year; zero and negative years exist)
 * @param monthCode month code: "M01".."M13", "M05L" (hebrew) or "M01L".."M12L" (chinese, dangi)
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
 * @example buildCalendarDateFromYear(2024, "M03", 20, "chinese") // "2024-04-28[u-ca=chinese]"
 * @example buildCalendarDateFromYear(1917, "M02L", 1, "chinese") // "1917-03-23[u-ca=chinese]"
 * @example buildCalendarDateFromYear(2024, "M02L", 1, "chinese") // "" (2024 has no leap month)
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
