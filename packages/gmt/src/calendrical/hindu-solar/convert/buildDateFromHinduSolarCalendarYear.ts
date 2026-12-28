import { hinduSolarCalendarOf } from "../../../internal/computedCalendar/hinduSolar";
import { buildSolarDate } from "../../../internal/computedCalendar/solarMonths";
import type { HinduSolarRule } from "../../../types/hindu-solar-calendar-date";

/**
 * Build the ISO 8601 date of a year, month code and day in an Indian solar calendar.
 *
 * Temporal has no calendar id for these calendars, so the date comes back as ISO.
 *
 * - `year` and `day` must be integers and `monthCode` a string; nothing is converted.
 * - `monthCode` is `"M01"` to `"M12"`. No leap month exists, so `"M01L"` and `"M13"` give `""`.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`).
 * - These are regional civil calendars, used by people of every faith. The name `hindu-solar`
 *   follows the astronomical literature.
 * - `rule` names the region's rule, `"bengali"`, `"malayalam"`, `"odia"` or `"tamil"`. GMT has no
 *   default; a missing or unknown value gives `""`.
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
 * - A date outside the range gives `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year year of the rule's era
 * @param monthCode "M01" to "M12"
 * @param day day of the month, 1 to 32
 * @param rule "bengali", "malayalam", "odia" or "tamil"
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromHinduSolarCalendarYear(1433, "M01", 1, "bengali") // "2026-04-15"
 * @example buildDateFromHinduSolarCalendarYear(1433, "M04", 32, "bengali") // "2026-08-17"
 * @example buildDateFromHinduSolarCalendarYear(1199, "M09", 1, "malayalam") // "2024-04-14"
 * @example buildDateFromHinduSolarCalendarYear(1433, "M05", 32, "bengali") // "" (that month has 31 days)
 * @example buildDateFromHinduSolarCalendarYear(1158, "M12", 1, "malayalam") // "" (before the range)
 */
export function buildDateFromHinduSolarCalendarYear(
  year: number,
  monthCode: string,
  day: number,
  rule: HinduSolarRule,
): string {
  try {
    return buildSolarDate(hinduSolarCalendarOf(rule), year, monthCode, day);
  } catch {
    return "";
  }
}
