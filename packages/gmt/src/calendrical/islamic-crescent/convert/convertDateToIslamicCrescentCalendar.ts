import { readIslamicCrescentDate } from "../../../internal/computedCalendar/islamicCrescent/calendar";
import type {
  CrescentCriterion,
  CrescentMonthStart,
  IslamicCrescentCalendarDate,
} from "../../../types";

/**
 * Read an ISO 8601 date as a date in the Islamic (Hijri) calendar, with each month started by the
 * first visibility of the crescent under the rule you state.
 *
 * - `criterion` has no default, because authorities use different rules. The dates are computed. An
 *   authority that decides by sighting can announce another date; pass it in `monthStarts`.
 * - An Islamic day starts at sunset. An ISO date stands for the Islamic day of its daylight hours,
 *   so after sunset pass the next ISO date.
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. A date-time, an
 *   annotation, a zone or a value that is not a string is `null`.
 * - Range: 1438 to 1631 AH, about October 2016 to December 2204. The exact first and last ISO date
 *   depend on the criterion. Any other date is `null`.
 * - Checked against: published month starts. Malaysia, 1443 to 1449 AH: 78 of 80 agree. Türkiye,
 *   1443 to 1457: 173 of 174. Muhammadiyah, 1447 to 1466: 218 of 240. Indonesia, 1448: 12 of 12.
 *   Singapore, 1447: 2 of 2. The altitude is geocentric for Muhammadiyah and topocentric for the
 *   others.
 * - Returns a fresh object each call and never throws. An invalid `criterion` or `options` is
 *   `null`. Cost: the first call for a criterion computes the new moon and the crescent for a few
 *   dozen months at each place, and for up to 300 near 65 degrees of latitude. A `minimumAltitude`
 *   above 5 or a `minimumElongation` above 20 takes every month of the range first, about 2,600.
 *   Later calls reuse them.
 * - `kind: "place"` tests the values at sunset at the listed `places`, and one place that meets
 *   them is enough. `timeZone` gives the civil date of that evening. `kind: "global"` tests them
 *   over the whole Earth before 24:00 UT, and `extension` can admit later sunsets at listed places,
 *   or is `null`.
 * - `minimumAltitude` is the altitude of the Moon's centre without refraction, so 3 degrees as seen
 *   is about 2.76 here. `minimumElongation` is the angle between the centres of the Moon and the
 *   Sun. Both are in degrees, and both must be met.
 * - `altitudeFrame` and `elongationFrame` say whether an angle is measured from the place
 *   (`"topocentric"`) or from the Earth's centre (`"geocentric"`). A global elongation is always
 *   from the Earth's centre. A published criterion often leaves the frame open, and it can move a
 *   month by a day, so check what your authority does.
 * - The horizon is at sea level: a `height` in a place is accepted and not used.
 * - The evening of the 29th decides. When the values are met then, after the new moon, the next month
 *   starts the next day; otherwise the month is completed to 30 days.
 * - Values so high that the Moon seldom reaches them give no single answer, and the result is
 *   `null` for every date: the numbers of the months would depend on where the count began. The
 *   published values gave one at every place tested, from 65 degrees north to 65 degrees south.
 *
 * @param value ISO 8601 calendar date, such as "2026-02-19"
 * @param criterion the rule that starts each month: the values to meet, where, and how they are measured
 * @param options month starts that an authority announced
 * @returns the date's Islamic calendar fields, or null on invalid input or a date outside the range
 *
 * @example convertDateToIslamicCrescentCalendar("2026-02-19", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // { year: 1447, month: 9, monthCode: "M09", day: 1, dayOfYear: 238, daysInMonth: 30, daysInYear: 355, monthsInYear: 12, inLeapYear: true }
 * @example convertDateToIslamicCrescentCalendar("2023-04-21", { kind: "global", minimumAltitude: 5, minimumElongation: 8, altitudeFrame: "geocentric", extension: null })?.monthCode // "M10" (by this global rule Shawwal 1444 starts a day before it does at Kuala Lumpur)
 * @example convertDateToIslamicCrescentCalendar("2022-05-02", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }, { monthStarts: [{ year: 1443, monthCode: "M10", start: "2022-05-02" }] })?.monthCode // "M10" (Shawwal 1443 was sighted a day before the computed date)
 * @example convertDateToIslamicCrescentCalendar("2016-10-02", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // null (before 1438 AH)
 * @example convertDateToIslamicCrescentCalendar("2024-02-30", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // null
 * @example convertDateToIslamicCrescentCalendar("2026-02-19", null) // null (there is no default criterion)
 */
export function convertDateToIslamicCrescentCalendar(
  value: string,
  criterion: CrescentCriterion,
  options?: {
    /**
     * First days of months as an authority announced them, at most one per month. Each must be
     * within 2 days of the computed date and leave the month before it 29 or 30 days, or the
     * function returns `null`. The months after it follow from it until they meet the computed ones.
     *
     * @defaultValue None. Every month starts on its computed date.
     */
    monthStarts?: readonly CrescentMonthStart[];
  },
): IslamicCrescentCalendarDate | null {
  try {
    return readIslamicCrescentDate(value, criterion, options);
  } catch {
    return null;
  }
}
