import { epochDayOfDate } from "../../../internal/epochDay";
import {
  hinduLunisolarFieldsAt,
  isHinduLunisolarReckoning,
} from "../../../internal/computedCalendar/hinduLunisolar";
import { plainDateOf } from "../../../internal/inputChecks";
import type {
  HinduLunisolarCalendarDate,
  HinduLunisolarReckoning,
} from "../../../types/hindu-lunisolar-calendar-date";

/**
 * Read an ISO 8601 date as a date in a Hindu lunisolar calendar: lunar months whose days are tithis.
 *
 * Temporal has no calendar id for this calendar, so the fields come back as data. Temporal's
 * `indian` calendar is a different one: a solar civil calendar.
 *
 * - The reckoning is stated on every call; there is no default.
 *   `"shaka-amanta"`: months end at new moon, the year starts in Chaitra, Shaka era.
 *   `"vikram-purnimanta"`: months end at full moon, the year starts with Chaitra shukla, Vikram era.
 *   `"vikram-kartikadi"`: months end at new moon, the year starts in Kartika, Vikram era.
 * - `year` is the elapsed year of the era, the number almanacs print. A Chaitradi Vikram year is
 *   the Shaka year plus 135.
 * - `M01` is Chaitra in every reckoning, also in a Kartikadi year, which begins at `M08`. `MnnL`
 *   is the adhika month after `Mnn` and has the name of the month after it. `M00L` is adhika
 *   Chaitra. In the two new-moon reckonings `MnnL` comes after `Mnn`.
 * - In `"vikram-purnimanta"` the adhika month `MnnL` sits inside the common month after it,
 *   between that month's krishna and shukla fortnights, and `M01` krishna is the last fortnight of
 *   the year (2027-03-23 is 2083 M01 krishna 1, after M12 shukla; 2027-04-07 is 2084 M01 shukla 1).
 *   So there, sorting by month code does not give date order.
 * - A year with adhika Chaitra begins with the adhika month; authorities differ on this.
 * - A civil day takes the tithi current at its sunrise. A tithi can be missing, and a tithi current
 *   at two sunrises gives two days, `repeatedDay` `"first"` and `"second"`. Krishna 15 is the
 *   new-moon day, printed as 30.
 * - GMT uses one published method: the Indian Calendar Reform Committee's, with sunrise at its
 *   Central Station (82°30′ E, 23°11′ N). Regional almanacs use other places and methods, so a
 *   printed date can differ by a day or a month. The rule is that of its Report (1955), and sunrise
 *   is the Rashtriya Panchang's (the Sun's centre 47′ below the horizon). The dates were computed
 *   from the JPL DE440 ephemeris.
 * - A festival can fall on another day than the one found from these dates. New Year of Shaka 1948
 *   was kept on 2026-03-19, when shukla 1 began and ended between two sunrises: that civil date is
 *   krishna 15, and shukla 1 has no date.
 * - Dates from 2026 on rest on a predicted Earth rotation. An error of 10 seconds in it can change at
 *   most one date before 2050 and five after.
 * - Evidence: every day of 1984-03-22 to 1985-03-21, 1992-03-21 to 1993-03-21 and 2017-03-22 to
 *   2027-04-20 was compared with the Rashtriya Panchang, and all agree except six days on which the
 *   almanac contradicts itself; other years were not compared. 2018-03-02 follows the printed
 *   almanac.
 * - Range: `1983-04-14` to `2123-03-27`, which lies between the expunged month of 1983 and that of
 *   2123. A date outside it returns `null`.
 * - Checked against: _Rashtriya Panchang_, 1984-03-22 to 1985-03-21, 1992-03-21 to 1993-03-21 and
 *   2017-03-22 to 2027-04-20.
 * - Nepal's Bikram Sambat shares the Vikram era name but is a different calendar, solar rather than
 *   lunisolar: use `convertDateToBikramSambatCalendar` (`calendrical/bikram-sambat`). Nepal Sambat
 *   (`calendrical/nepal-sambat`) is a separate lunisolar calendar. Their dates can differ.
 * - Never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date
 * @param reckoning how the days are labelled
 * @returns the calendar fields, or null on invalid input
 *
 * @example convertDateToHinduLunisolarCalendar("2026-03-20", "shaka-amanta") // { year: 1948, month: 1, monthCode: "M01", fortnight: "shukla", day: 2, repeatedDay: null, dayOfYear: 1, daysInMonth: 29, daysInYear: 383, monthsInYear: 13, inLeapYear: true }
 * @example convertDateToHinduLunisolarCalendar("2026-05-02", "vikram-purnimanta")?.monthCode // "M03" (the amanta month is "M02")
 * @example convertDateToHinduLunisolarCalendar("2025-12-20", "shaka-amanta")?.repeatedDay // "second"
 * @example convertDateToHinduLunisolarCalendar("1983-04-13", "shaka-amanta") // null (before the range)
 * @example convertDateToHinduLunisolarCalendar("2026-02-30", "shaka-amanta") // null (not a date)
 */
export function convertDateToHinduLunisolarCalendar(
  value: string,
  reckoning: HinduLunisolarReckoning,
): HinduLunisolarCalendarDate | null {
  try {
    const date = plainDateOf(value);
    if (date === null || !isHinduLunisolarReckoning(reckoning)) {
      return null;
    }

    return hinduLunisolarFieldsAt(epochDayOfDate(date), reckoning);
  } catch {
    return null;
  }
}
