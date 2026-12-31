import {
  hinduLunisolarEpochDayOf,
  isHinduLunisolarReckoning,
} from "../../../internal/computedCalendar/hinduLunisolar";
import { wantsSecondDay } from "../../../internal/computedCalendar/lunarDay";
import { isoDateString } from "../../../internal/epochDay";
import type { HinduLunisolarReckoning } from "../../../types/hindu-lunisolar-calendar-date";

/**
 * Build the ISO 8601 date of a Hindu lunisolar year, month code, fortnight and tithi.
 *
 * Temporal has no calendar id for this calendar, so the date comes back as ISO. Temporal's
 * `indian` calendar is a different one: a solar civil calendar.
 *
 * - The reckoning is stated on every call; there is no default.
 *   `"shaka-amanta"`: months end at new moon, the year starts in Chaitra, Shaka era.
 *   `"vikram-purnimanta"`: months end at full moon, the year starts with Chaitra shukla, Vikram era.
 *   `"vikram-kartikadi"`: months end at new moon, the year starts in Kartika, Vikram era.
 * - `year` is the elapsed year of the era, as `convertDateToHinduLunisolarCalendar` gives it. A
 *   Chaitradi Vikram year is the Shaka year plus 135. `year` and `day` must be integers and
 *   `monthCode` a string; nothing is converted.
 * - `monthCode` `M01` (Chaitra) to `M12`, in every reckoning, or `MnnL` for the adhika month. A
 *   month the year does not have returns `""`. In the two new-moon reckonings `MnnL` comes after
 *   `Mnn`.
 * - In `"vikram-purnimanta"` the adhika month `MnnL` sits inside the common month after it,
 *   between that month's krishna and shukla fortnights, and `M01` krishna is the last fortnight of
 *   the year (2083 M01 krishna 1 is 2027-03-23, after M12 shukla; 2084 M01 shukla 1 is 2027-04-07).
 *   So there, sorting by month code does not give date order.
 * - A year with adhika Chaitra begins with the adhika month; authorities differ on this.
 * - `day` is the tithi of the fortnight, 1 to 15; krishna 15 is the new-moon day, printed as 30.
 *   A tithi the month skips returns `""`. Nothing is clamped and no other day is used.
 * - GMT rule: of the two days with one tithi, the first is built unless `options.repeatedDay` is
 *   `"second"`.
 * - `"second"` for a tithi on one day returns `""`, as does any value other than `"first"`,
 *   `"second"`, `null` or `undefined`. `null` is accepted so that a converted date's
 *   `repeatedDay` can be passed straight back.
 * - GMT uses one published method: the Indian Calendar Reform Committee's, with sunrise at its
 *   Central Station (82°30′ E, 23°11′ N). Regional almanacs use other places and methods, so a
 *   printed date can differ by a day or a month. The rule is that of its Report (1955), and sunrise
 *   is the Rashtriya Panchang's (the Sun's centre 47′ below the horizon). The dates were computed
 *   from the JPL DE440 ephemeris. A civil day takes the tithi current at its sunrise.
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
 *   2123. A date outside it returns `""`.
 * - Nepal's Bikram Sambat shares the Vikram era name but is a different calendar, solar rather than
 *   lunisolar: use `convertDateToBikramSambatCalendar` (`calendrical/bikram-sambat`). Nepal Sambat
 *   (`calendrical/nepal-sambat`) is a separate lunisolar calendar. Their dates can differ.
 * - Never throws. Cost: O(1).
 *
 * @param year elapsed year of the reckoning's era
 * @param monthCode "M01" to "M12", or "MnnL" for an adhika month
 * @param fortnight "shukla" (bright half) or "krishna" (dark half)
 * @param day tithi of the fortnight, 1 to 15
 * @param reckoning how the days are labelled
 * @param options which of two days with the same tithi is wanted
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromHinduLunisolarCalendarYear(1948, "M01", "shukla", 2, "shaka-amanta") // "2026-03-20"
 * @example buildDateFromHinduLunisolarCalendarYear(2083, "M03", "krishna", 1, "vikram-purnimanta") // "2026-05-02"
 * @example buildDateFromHinduLunisolarCalendarYear(2082, "M08", "shukla", 1, "vikram-kartikadi") // "2025-10-22"
 * @example buildDateFromHinduLunisolarCalendarYear(1948, "M02L", "shukla", 1, "shaka-amanta") // "2026-05-17"
 * @example buildDateFromHinduLunisolarCalendarYear(1947, "M09", "krishna", 15, "shaka-amanta", { repeatedDay: "second" }) // "2025-12-20"
 * @example buildDateFromHinduLunisolarCalendarYear(1948, "M01", "shukla", 1, "shaka-amanta") // "" (skipped)
 * @example buildDateFromHinduLunisolarCalendarYear(1947, "M02L", "shukla", 1, "shaka-amanta") // "" (no adhika month)
 * @example buildDateFromHinduLunisolarCalendarYear(1904, "M01", "shukla", 1, "shaka-amanta") // "" (before the range)
 */
export function buildDateFromHinduLunisolarCalendarYear(
  year: number,
  monthCode: string,
  fortnight: "shukla" | "krishna",
  day: number,
  reckoning: HinduLunisolarReckoning,
  options?: {
    /**
     * Which day to build when the tithi is current at two sunrises: `"first"` or `"second"`.
     *
     * @defaultValue `"first"`; `null` means the same.
     */
    repeatedDay?: "first" | "second" | null;
  },
): string {
  try {
    const second = wantsSecondDay(options);
    if (
      second === null ||
      !Number.isInteger(year) ||
      typeof monthCode !== "string" ||
      (fortnight !== "shukla" && fortnight !== "krishna") ||
      !Number.isInteger(day) ||
      day < 1 ||
      day > 15 ||
      !isHinduLunisolarReckoning(reckoning)
    ) {
      return "";
    }

    return isoDateString(
      hinduLunisolarEpochDayOf(
        year,
        monthCode,
        fortnight,
        day,
        second,
        reckoning,
      ),
    );
  } catch {
    return "";
  }
}
