import { canonicalCalendarSystem, formatDateInCalendar } from "../../internal";
import { calendarDateFromEra } from "../../internal/calendarDateFromEra";
import type { EraCalendarSystem } from "../../types";

/**
 * Build a calendar-annotated date from an era, an era year, a month code and a day.
 *
 * - Returns the RFC 9557 string `Temporal.PlainDate#toString()` writes: the digits are the ISO 8601 date
 *   and the `[u-ca=<id>]` annotation names the calendar (RFC 9557 §3.3).
 * - `era` is a Table 2 code or alias, lowercase, exactly: `"reiwa"`, `"heisei"`, `"showa"`,
 *   `"taisho"`, `"meiji"`, `"ce"` or `"ad"`, `"bce"` or `"bc"`, `"ap"`, `"shaka"`, `"roc"`,
 *   `"broc"`, `"am"`, `"aa"`, `"be"`, `"ah"`, `"bh"`. `"REIWA"` is `""`.
 *   `iso8601`, `chinese` and `dangi` have no era (Intl era/monthCode §1.1 Table 1), so they are
 *   `""`; the `calendar` type leaves them out.
 * - The era year is not range-checked (Intl era/monthCode §4.1.24): `heisei` 32 is 2020, and the
 *   date reads back as `reiwa` 2.
 * - `monthCode` is `"M01"` to `"M12"`, or an additional month code (Intl era/monthCode Table 3):
 *   `"M13"` where the calendar has a thirteenth month, `"M05L"` for Adar I in a Hebrew leap year.
 *   A month code, not a month number, because a number shifts in a Hebrew leap year and the code does not.
 * - A date that does not exist is `""`, never moved to a nearby day (RFC 5545 §3.3.10, RFC 7529
 *   §4.1): Hebrew `M05L` in a common year, Persian `M12` 30 in a common year, February 30.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`.
 * - There is no `overflow` option and no ZonedDateTime variant: a zoned caller takes the wall date with
 *   `convertZonedToPlainDateTime` and names the calendar with `convertDateToCalendar`.
 * - `eraYear` and `day` must be integers, `era` and `monthCode` strings; nothing is converted.
 * - `calendar` is a calendar id; an alias or another letter case is canonicalized.
 * - The `CalendarSystem` type lists the years `islamic-umalqura` and `persian` are defined for, and
 *   where they differ from an almanac.
 * - Returns "" on invalid input.
 *
 * @param era era code or alias, lowercase
 * @param eraYear year within the era
 * @param monthCode month code: "M01".."M13", or "M05L"
 * @param day day of the month, from 1
 * @param calendar target calendar id
 * @returns RFC 9557 PlainDate string, or "" on invalid input
 *
 * @example buildCalendarDateFromEra("reiwa", 6, "M03", 20, "japanese") // "2024-03-20[u-ca=japanese]"
 * @example buildCalendarDateFromEra("heisei", 32, "M03", 20, "japanese") // "2020-03-20[u-ca=japanese]"
 * @example buildCalendarDateFromEra("bc", 6, "M03", 20, "gregory") // "-000005-03-20[u-ca=gregory]"
 * @example buildCalendarDateFromEra("am", 5784, "M05L", 1, "hebrew") // "2024-02-10[u-ca=hebrew]"
 * @example buildCalendarDateFromEra("am", 5785, "M05L", 1, "hebrew") // "" (no Adar I in a common year)
 * @example buildCalendarDateFromEra("REIWA", 6, "M03", 20, "japanese") // ""
 * @example buildCalendarDateFromEra("ce", 2024, "M03", 20, "iso8601") // "" (no era)
 * @example buildCalendarDateFromEra("reiwa", 6.5, "M03", 20, "japanese") // ""
 * @example buildCalendarDateFromEra("reiwa", 6, "M03", 20, "chinese" as never) // "" (no era)
 */
export function buildCalendarDateFromEra(
  era: string,
  eraYear: number,
  monthCode: string,
  day: number,
  calendar: EraCalendarSystem,
): string {
  try {
    if (
      typeof era !== "string" ||
      !Number.isInteger(eraYear) ||
      typeof monthCode !== "string" ||
      !Number.isInteger(day)
    ) {
      return "";
    }
    const target = canonicalCalendarSystem(calendar);
    if (!target) {
      return "";
    }
    return formatDateInCalendar(
      calendarDateFromEra(target, era, eraYear, monthCode, day),
      target,
    );
  } catch {
    // Never throws (Core Rule 3): Temporal refuses what does not exist.
    return "";
  }
}
