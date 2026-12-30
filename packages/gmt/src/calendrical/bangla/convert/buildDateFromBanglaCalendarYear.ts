import { buildBanglaDateFromYear } from "../../../internal/computedCalendar/bangla";
import type { BanglaCalendarRule } from "../../../types/bangla-calendar-date";

/**
 * Build the ISO 8601 date of a year, month code and day in the Bangla calendar of Bangladesh.
 *
 * Temporal has no calendar id for this calendar, so the date comes back as ISO.
 *
 * - `year` is the Bangla year (Bangabda); 0 and negative years run back from 1. `year` and `day`
 *   must be integers and `monthCode` a string; nothing is converted.
 * - `monthCode` is `"M01"` (Boishakh) to `"M12"` (Choitro). No leap month exists, so `"M05L"`,
 *   `"M13"`, `"m01"` and `"M1"` give `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`).
 * - `rule` names the rule: `"1988"` (leap day at the end of Choitro, Bangla years 1395 to 1400),
 *   `"1994"` (14 April New Year, leap day in Falgun, 1401 to 1425), `"2019"` (six months of 31
 *   days, 1426 on). GMT has no default; a missing or unknown value gives `""`.
 * - A date outside the years a rule dated is computed by the same rule. Rule `"1988"` gives
 *   14 April 1994 as 31 Choitro 1400, a day official papers called 1 Boishakh 1401. Before
 *   14 April 1988 official papers can differ from every rule here.
 * - This is Bangladesh's calendar. West Bengal's Bengali calendar is astronomical, a different
 *   calculation, so its dates can differ. GMT computes it in the `hindu-solar` module, with the
 *   rule `"bengali"`.
 * - The Bangla day changes at midnight here, as printed dates do, so one Bangla day is one ISO day.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`; a date outside it is
 *   `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year Bangla year
 * @param monthCode "M01" to "M12"
 * @param day day of the month, from 1
 * @param rule "1988", "1994" or "2019"
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromBanglaCalendarYear(1434, "M01", 1, "2019") // "2027-04-14"
 * @example buildDateFromBanglaCalendarYear(1434, "M01", 1, "1988") // "2027-04-15"
 * @example buildDateFromBanglaCalendarYear(1429, "M06", 31, "2019") // "2022-10-16"
 * @example buildDateFromBanglaCalendarYear(1429, "M06", 31, "1994") // "" (that month has 30 days)
 * @example buildDateFromBanglaCalendarYear(1431, "M11", 30, "2019") // "" (that month has 29 days)
 */
export function buildDateFromBanglaCalendarYear(
  year: number,
  monthCode: string,
  day: number,
  rule: BanglaCalendarRule,
): string {
  try {
    return buildBanglaDateFromYear(year, monthCode, day, rule);
  } catch {
    return "";
  }
}
