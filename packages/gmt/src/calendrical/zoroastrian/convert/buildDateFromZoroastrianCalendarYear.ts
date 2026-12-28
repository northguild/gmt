import { buildZoroastrianDateFromYear } from "../../../internal/computedCalendar/zoroastrian";
import type { ZoroastrianCalendarVariant } from "../../../types/zoroastrian-calendar-date";

/**
 * Build the ISO 8601 date of a year, month code and day in one of the Zoroastrian calendars.
 *
 * Temporal has no calendar id for these calendars, so the date comes back as ISO.
 *
 * - `year` and `day` must be integers and `monthCode` a string; nothing is converted.
 * - `monthCode` is `"M01"` (Farvardin) to `"M12"` (Aspandard), or `"M13"` for the Gatha days. No
 *   leap month exists, so `"M05L"`, `"M14"`, `"m01"` and `"M1"` give `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`).
 * - `variant` names the calendar. No variant is the default, so ask which one a family or community
 *   keeps; a missing or unknown value gives `""`.
 *   `"fasli"` (new year on 21 March, with a leap day in a Gregorian leap year): tied to the
 *   seasons; introduced in Bombay in 1906, and it spread in Iran after 1930.
 *   `"kadmi"` (365 days in every year, year 1 from 16 June 632 Julian): kept by some Parsis since
 *   the 1740s and by some in Yazd.
 *   `"shahenshahi"` (365 days in every year, 30 days behind Kadmi): kept by many Parsis.
 * - `"fasli"` is not the Indian land-revenue "Fasli year", which runs from 1 July to 30 June.
 * - The five Gatha days are `M13`, days 1 to 5; the Fasli leap day is `M13` day 6. It falls on 20
 *   March of a Gregorian leap year, so 2000 has it and 1900 and 2100 do not.
 * - `year` counts from Yazdegerd III; 0 and negative years run back from 1. Shahenshahi has
 *   Kadmi's year numbers, so for 30 days each year it is one year behind.
 * - Dates before a calendar was used are computed by the same rule. Shahenshahi before about 1129
 *   CE is projected back; before about 1006 CE the Gatha days stood after month 8; Fasli dates from
 *   1906.
 * - The Zoroastrian day runs from sunrise to sunrise. The ISO date is the one whose daylight it
 *   holds, so for a time before sunrise pass the date before.
 * - Range: TC39 `ISODateWithinLimits`, `-271821-04-19` to `+275760-09-13`; a date outside it is
 *   `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year years from Yazdegerd III
 * @param monthCode "M01" to "M13"
 * @param day day of the month, from 1
 * @param variant "fasli", "kadmi" or "shahenshahi"
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromZoroastrianCalendarYear(1396, "M01", 1, "shahenshahi") // "2026-08-15"
 * @example buildDateFromZoroastrianCalendarYear(1396, "M01", 1, "kadmi") // "2026-07-16"
 * @example buildDateFromZoroastrianCalendarYear(1396, "M01", 1, "fasli") // "2026-03-21"
 * @example buildDateFromZoroastrianCalendarYear(1393, "M13", 6, "fasli") // "2024-03-20" (the leap day)
 * @example buildDateFromZoroastrianCalendarYear(1396, "M13", 6, "fasli") // "" (1396 has no leap day)
 */
export function buildDateFromZoroastrianCalendarYear(
  year: number,
  monthCode: string,
  day: number,
  variant: ZoroastrianCalendarVariant,
): string {
  try {
    return buildZoroastrianDateFromYear(year, monthCode, day, variant);
  } catch {
    return "";
  }
}
