import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import { hinduSolarCalendarOf } from "../../../internal/computedCalendar/hinduSolar";
import type { Temporal } from "../../../internal/temporal";
import type { DateDurationUnit } from "../../../types";
import type { HinduSolarRule } from "../../../types/hindu-solar-calendar-date";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in an Indian
 * solar calendar.
 *
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - These are regional civil calendars, used by people of every faith. The name `hindu-solar`
 *   follows the astronomical literature.
 * - `rule` names the region's rule, `"bengali"`, `"malayalam"`, `"odia"` or `"tamil"`. GMT has no
 *   default; a missing or unknown value returns `""`.
 * - A month starts by the moment the Sun enters a sidereal sign (the sankranti), judged from
 *   sunrise at one city for each region: Kolkata, Thiruvananthapuram, Bhubaneswar or Chennai. A
 *   private almanac that uses another place or an older reckoning can differ by a day at a month's
 *   start.
 * - `"malayalam"` starts the month on the next day when the Sun enters the sign 18 ghatikas (7 hours
 *   12 minutes) or more after sunrise, the limit that fits the starts printed in _Rashtriya
 *   Panchang_. Kerala's own calendars can differ by a day near that limit: they began 1199 on 17
 *   August 2023, and GMT gives 18 August.
 * - `M01` is Vaisakha for `"bengali"` and `"odia"`, Chittirai for `"tamil"` and Simha (Chingam) for
 *   `"malayalam"`. Years: Bengali San, Kollam, and Kali for `"odia"` and `"tamil"`, each counted
 *   from day 1 of month 1.
 * - `"bengali"` is West Bengal's astronomical calendar. `calendrical/bangla` is Bangladesh's civil
 *   one: on 2026-04-14 this gives 30 Chaitra 1432, and Bangladesh's rule `"2019"` gives 1 Boishakh
 *   1433.
 * - Nepal's solar calendar is `calendrical/bikram-sambat`. Its months can start on other days.
 * - Kerala keeps Vishu on 1 Medam or on the day after: in 2018, 1 Medam was 14 April and Vishu 15
 *   April.
 * - `"odia"` numbers years from the solar month that starts in April. In Odisha the year count also
 *   changes at Chaitra shukla 1 or in Bhadrapada; GMT gives no Amli or Sala number.
 *   2025-04-13 gives 5126, while the all-India Kali year of _Rashtriya Panchang_ changes on 14
 *   April. The new year festival, Pana Sankranti, can also be the day after 1 Vaisakha: Odisha kept
 *   it on 14 April 2025.
 * - North Malabar once began the Kollam year a month later (Kanni). `"malayalam"` uses Chingam.
 * - Range, the years that begin in 1983 to 2122: `"odia"` and `"tamil"` 1983-04-14 to 2123-04-15,
 *   `"bengali"` 1983-04-15 to 2123-04-16, `"malayalam"` 1983-08-17 to 2123-08-18.
 * - Evidence: the month starts printed in _Rashtriya Panchang_ for April 1984 to March 1985, April
 *   1992 to March 1993, and April 2017 to March 2027 were compared: 576 starts, of which 565 agree,
 *   all of Bengali's and Tamil's among them. The others are seven starts of Medam printed a day
 *   before GMT's and four Odia starts printed a day after, three of them in the 1941 Saka edition,
 *   which prints other months by the rule GMT uses. Kerala's public holiday lists for 2021 and 2024
 *   give 1 Medam on GMT's day. Every other year rests on the same rule and was not compared with an
 *   almanac.
 * - Each day of the calendar is one ISO date. The rule that picks a month's first day counts from
 *   sunrise, so when the Sun enters the sign between midnight and sunrise, an Odia month starts on
 *   the date before.
 * - `rule` is required because the four rules give months of different lengths. Both dates are
 *   read with it.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - An invalid date, a date outside the range or a `unit` that is not a date unit returns `""`.
 * - Cost: O(1) for any span. Never throws.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @param rule "bengali", "malayalam", "odia" or "tamil"
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInHinduSolarCalendar("2025-04-14", "2026-04-14", "years", "tamil") // "P1Y"
 * @example diffDateAsDurationInHinduSolarCalendar("2026-08-17", "2026-09-17", "months", "bengali") // "P31D" (day 32 does not reach 31)
 * @example diffDateAsDurationInHinduSolarCalendar("2026-09-17", "2026-08-17", "months", "bengali") // "-P31D"
 * @example diffDateAsDurationInHinduSolarCalendar("1983-04-13", "2026-04-14", "days", "tamil") // "" (before the range)
 */
export function diffDateAsDurationInHinduSolarCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
  rule: HinduSolarRule,
): string {
  const calendar = hinduSolarCalendarOf(rule);
  return calendar === null
    ? ""
    : diffComputedDate(calendar, date1, date2, unit);
}
