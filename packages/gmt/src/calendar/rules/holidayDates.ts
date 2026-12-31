import {
  parseBusinessCalendar,
  type ResolvedBusinessCalendar,
} from "../../internal/businessCalendar";
import { isoDateString } from "../../internal/epochDay";
import {
  holidayEpochDays,
  parseHolidayRule,
  ruleNeedsCalendar,
} from "../../internal/holidayRules";
import { isOptionsArgument } from "../../internal/isObject";
import type { HolidayDatesOptions, HolidayRule } from "../../types";

/** Temporal's ISO year range: -271821-04-19 to +275760-09-13 (TC39 ISODateWithinLimits). */
const MIN_YEAR = -271_821;
const MAX_YEAR = 275_760;

/**
 * Every date a holiday rule produces in an ISO year, as sorted ISO PlainDate strings.
 *
 * - **Year meaning.** The result holds each occurrence whose *unshifted* date lies in ISO `year`,
 *   at its observed date: the occurrence itself when the rule's policy does not move it, otherwise
 *   the date it moves to, which replaces it, even when the move crosses into another year.
 *   `fixed` 1 January observed `{ 6: { previous: 5 } }` gives `["2027-12-31"]` for 2028. A
 *   `fixed` or `nthWeekday` rule gives 0 or 1 dates, an `easterRelative` or `calendarFixed` rule
 *   0, 1 or 2, a `computedFixed` rule each date its calendar years put in the year, a
 *   `computedCycle` rule each date of its cycle in the year, and a `dates` rule each of its dates
 *   in the year.
 * - A moved holiday is returned only on its observed date. To close both the date and its
 *   observed date, list the rule twice: once without `observed`, once with it.
 *   Collecting the closures that fall in a window of years is `buildBusinessCalendar`'s job.
 * - A date a year lacks (29 February in a common year, `M05L` in a common Hebrew year, day 30 of a
 *   29-day month) is skipped, never moved or clamped (RFC 5545 §3.3.10; RFC 7529 §4.1).
 * - A negative `day` of a `fixed` or `calendarFixed` rule counts from the end of that year's
 *   month: `-1` is the last day, `-2` the one before (RFC 5545 §3.3.10, `BYMONTHDAY`).
 * - `calendarFixed` is the calendar's *computed* date (an observed sighting is a `dates` rule
 *   instead). Aliases such as `islamicc` are accepted; `chinese` and `dangi` are computed by GMT,
 *   never read from the host.
 * - `easterRelative` counts from Easter Sunday by the reckoning `computus` names, `"gregory"` or
 *   `"julian"`. The `"gregory"` method is applied proleptically before 1583.
 * - A policy that uses `"nextWorkingDay"` needs `options.calendar`; without one the result is
 *   `[]` whatever the year. A supplied calendar is validated even when the rule never uses it.
 * - `computedFixed` and `computedCycle` call the caller's functions for dates of the requested
 *   year. A function that throws, or answers anything but what its member describes, gives `[]`,
 *   as does `convertDate` answering `null`, or `buildDate` a date of another calendar year. No
 *   date from the cycle's function, as in its last cycle before +275760-09-13, gives `[]` for
 *   the year.
 * - When an occurrence of the year shifts to `"nextWorkingDay"`, the functions of a computed rule
 *   are also asked from 62 days before the year, 6 days after it for a `previous` shift, and 37
 *   days after it when a shift leaves the year, since those dates can move this year's. Such a
 *   shift over 31 days gives `[]`, as do dates further back that could still change the result. A
 *   shift of more than 31 days that starts more than 62 days before the year is not seen.
 * - A shift that leaves Temporal's range (-271821-04-19 to +275760-09-13) gives `[]`.
 * - Never throws. Use `isValidHolidayRule` to tell an invalid rule from a year with no occurrence.
 *
 * @param rule the holiday rule; its `name` is a label and never part of the result
 * @param year ISO year, an integer from -271821 to 275760
 * @param options which days are open, for a rule that shifts to the next working day
 * @returns sorted ISO PlainDate strings, or `[]` when the rule, year or options are invalid, the year has no occurrence, or a `computedFixed` or `computedCycle` rule cannot be answered for the year. `buildBusinessCalendar` tells the last two apart: it gives `null` for a rule it cannot answer
 *
 * @example holidayDates({ name: "Closing day", kind: "easterRelative", offsetDays: -2, computus: "gregory" }, 2024) // ["2024-03-29"] — Easter − 2
 * @example holidayDates({ name: "Third Monday", kind: "nthWeekday", month: 1, weekday: 1, n: 3 }, 2026) // ["2026-01-19"]
 * @example holidayDates({ name: "Christmas", kind: "computedFixed", convertDate: convertDateToJulianCalendar, buildDate: (year) => buildDateFromJulianCalendarYear(year, "M12", 25) }, 2024) // ["2024-01-07"] — Julian 25 December 2023
 * @example holidayDates({ name: "Christmas", kind: "computedFixed", convertDate: convertDateToJulianCalendar, buildDate: (year) => buildDateFromJulianCalendarYear(year, "M12", 25) }, 1100) // [] — no Julian 25 December falls in ISO 1100
 * @example holidayDates({ name: "Galungan", kind: "computedCycle", nextDate: (from) => buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, from) }, 2027) // ["2027-01-13", "2027-08-11"] — every 210 days
 * @example holidayDates({ name: "End of February", kind: "computedFixed", convertDate: convertDateToJulianCalendar, buildDate: (year) => subtractDate(buildDateFromJulianCalendarYear(year, "M03", 1), { days: 1 }) }, 2024) // ["2024-03-13"] — the last day of Julian February
 * @example holidayDates({ name: "1 Shawwal 1447", kind: "calendarFixed", calendar: "islamic-umalqura", monthCode: "M10", day: 1 }, 2026) // ["2026-03-20"] — 1 Shawwal 1447 in islamic-umalqura
 * @example holidayDates({ name: "New year", kind: "fixed", month: 1, day: 1, observed: { 6: { previous: 5 } } }, 2028) // ["2027-12-31"] — Saturday moves to the Friday before, in the previous year
 * @example holidayDates({ name: "Month end", kind: "fixed", month: 2, day: -1 }, 2025) // ["2025-02-28"]
 * @example holidayDates({ name: "New Year's Eve", kind: "calendarFixed", calendar: "chinese", monthCode: "M12", day: -1 }, 2025) // ["2025-01-28"] — the day before Chinese New Year
 * @example holidayDates({ name: "Leap day", kind: "fixed", month: 2, day: 29 }, 2026) // [] — 2026 has no 29 February
 * @example holidayDates({ name: "Bad", kind: "fixed", month: 13, day: 1 }, 2026) // [] — invalid rule
 */
export function holidayDates(
  rule: HolidayRule,
  year: number,
  options?: HolidayDatesOptions,
): string[] {
  try {
    if (!isOptionsArgument(options)) {
      return [];
    }

    const calendar = options?.calendar;
    let resolvedCalendar: ResolvedBusinessCalendar | null = null;

    if (calendar !== undefined) {
      resolvedCalendar = parseBusinessCalendar(calendar);

      if (resolvedCalendar === null) {
        return [];
      }
    }

    const resolved = parseHolidayRule(rule);

    if (
      resolved === null ||
      !Number.isInteger(year) ||
      year < MIN_YEAR ||
      year > MAX_YEAR ||
      (ruleNeedsCalendar(resolved) && resolvedCalendar === null)
    ) {
      return [];
    }

    const days = holidayEpochDays(resolved, year, resolvedCalendar);

    return days === null ? [] : days.map(isoDateString);
  } catch {
    // Never throws (Core Rule 3): an unreadable calendar or a walk past Temporal's range is an
    // invalid result.
    return [];
  }
}
