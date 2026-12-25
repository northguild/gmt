import { buildIslamicCrescentDateFromYear } from "../../../internal/computedCalendar/islamicCrescent/calendar";
import type { CrescentCriterion, CrescentMonthStart } from "../../../types";

/**
 * Build the ISO 8601 date of an Islamic (Hijri) year, month code and day, with each month started
 * by the first visibility of the crescent under the rule you state.
 *
 * - `criterion` has no default, because authorities use different rules. The dates are computed. An
 *   authority that decides by sighting can announce another date; pass it in `monthStarts`.
 * - An Islamic day starts at sunset. The result is the ISO date of its daylight hours; the day
 *   began at sunset on the ISO date before.
 * - `year` is the Islamic year (AH), 1438 to 1631. `year` and `day` must be integers and
 *   `monthCode` a string; nothing is converted.
 * - `monthCode` must be `"M01"` (Muharram) to `"M12"` (Dhu al-Hijja) exactly. There is no leap
 *   month.
 * - A date that does not exist is `""`, never moved to a nearby day (Temporal `overflow:
 *   "reject"`). For example, a month of 29 days has no day 30.
 * - An invalid `criterion` returns `""`; `convertDateToIslamicCrescentCalendar` describes its
 *   members.
 * - A valid `criterion` can return `""` too, when its values are so high that the Moon seldom reaches
 *   them and the months have no single answer.
 * - Returns the `Temporal.PlainDate#toString()` form. Never throws. Cost: the first call for a
 *   criterion computes a few dozen months, or about 2,600 for an altitude above 5 or an elongation
 *   above 20; later calls reuse them.
 *
 * @param year Islamic year (AH), 1438 to 1631
 * @param monthCode "M01" to "M12"
 * @param day day of the month, from 1
 * @param criterion the rule that starts each month: the values to meet, where, and how they are measured
 * @param options month starts that an authority announced
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromIslamicCrescentCalendarYear(1447, "M09", 1, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "2026-02-19" (the first day of Ramadan)
 * @example buildDateFromIslamicCrescentCalendarYear(1444, "M10", 1, { kind: "global", minimumAltitude: 5, minimumElongation: 8, altitudeFrame: "geocentric", extension: null }) // "2023-04-21" (at Kuala Lumpur: "2023-04-22")
 * @example buildDateFromIslamicCrescentCalendarYear(1443, "M10", 1, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }, { monthStarts: [{ year: 1443, monthCode: "M10", start: "2022-05-02" }] }) // "2022-05-02" (computed: "2022-05-03")
 * @example buildDateFromIslamicCrescentCalendarYear(1447, "M10", 30, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "" (this month has 29 days)
 * @example buildDateFromIslamicCrescentCalendarYear(1437, "M01", 1, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "" (before 1438 AH)
 */
export function buildDateFromIslamicCrescentCalendarYear(
  year: number,
  monthCode: string,
  day: number,
  criterion: CrescentCriterion,
  options?: {
    /**
     * First days of months as an authority announced them, at most one per month. Each must be
     * within 2 days of the computed date and leave the month before it 29 or 30 days, or the
     * function returns `""`. The months after it follow from it until they meet the computed ones.
     *
     * @defaultValue None. Every month starts on its computed date.
     */
    monthStarts?: readonly CrescentMonthStart[];
  },
): string {
  try {
    return buildIslamicCrescentDateFromYear(
      year,
      monthCode,
      day,
      criterion,
      options,
    );
  } catch {
    return "";
  }
}
