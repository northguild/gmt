import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { hinduSolarCalendarOf } from "../../../internal/computedCalendar/hinduSolar";
import type { DateDurationUnit, Overflow } from "../../../types";
import type { HinduSolarRule } from "../../../types/hindu-solar-calendar-date";

/**
 * Add years, months, weeks and days to an ISO 8601 date, counting them in an
 * Indian solar calendar.
 *
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the solar calendar is the unit system the amounts are counted in.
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
 * - `rule` is required because the four rules give months of different lengths, so the same
 *   addition can land on different days. The date and the result are read with it.
 * - Intl era/monthCode order: the years first (keeping the month), then the months, then
 *   the day is regulated once (`constrain` clamps to the month's last day; `reject` returns
 *   `""`), then `7 * weeks + days`.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does.
 *   Whole numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - A date or a result outside the rule's range returns `""`.
 * - Cost: O(1) for any amount. Never throws.
 *
 * @param value ISO 8601 calendar date, such as "2026-04-14"
 * @param units the amounts to add, such as `{ months: 1 }`
 * @param rule "bengali", "malayalam", "odia" or "tamil"
 * @param options how a day past the end of the month is handled
 * @returns the ISO 8601 date after the addition, or "" on invalid input
 *
 * @example addDateInHinduSolarCalendar("2026-04-14", { years: 1 }, "tamil") // "2027-04-14"
 * @example addDateInHinduSolarCalendar("2026-08-17", { months: 1 }, "bengali") // "2026-09-17" (day 32 to 31)
 * @example addDateInHinduSolarCalendar("2026-08-17", { months: 1 }, "bengali", { overflow: "reject" }) // ""
 * @example addDateInHinduSolarCalendar("2025-08-17", { years: 1 }, "malayalam") // "2026-08-17" (1 Chingam)
 * @example addDateInHinduSolarCalendar("2123-04-15", { days: 1 }, "tamil") // "" (past the range)
 */
export function addDateInHinduSolarCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
  rule: HinduSolarRule,
  options?: {
    /**
     * What to do when the day does not exist in the target month. `"constrain"` clamps it to the
     * month's last day; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  const calendar = hinduSolarCalendarOf(rule);
  return calendar === null
    ? ""
    : addComputedDate(calendar, value, units, options, 1);
}
