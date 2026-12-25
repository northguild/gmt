import { islamicCrescentCalendar } from "../../../internal/computedCalendar/islamicCrescent/calendar";
import { diffComputedDate } from "../../../internal/computedCalendar/dateOps";
import type { Temporal } from "../../../internal/temporal";
import type {
  CrescentCriterion,
  CrescentMonthStart,
  DateDurationUnit,
} from "../../../types";

/**
 * The difference between two ISO 8601 dates as an ISO 8601 duration string, counted in the Islamic
 * (Hijri) calendar with each month started by the first visibility of the crescent under the rule
 * you state.
 *
 * - `criterion` has no default, because authorities use different rules. The dates are computed. An
 *   authority that decides by sighting can announce another date; pass it in `monthStarts`.
 * - An Islamic day starts at sunset. An ISO date stands for the Islamic day of its daylight hours,
 *   so after sunset pass the next ISO date.
 * - Both dates are what `isValidDate` accepts: strict ISO 8601 calendar dates.
 * - Intl era/monthCode `NonISODateUntil`: whole years, then months, then days, each the largest
 *   count that does not pass `date2`. `unit` is the largest unit used, singular or plural, as in
 *   `diffDateAsDuration`.
 * - No rounding: the result is exact in the largest unit asked for. Equal dates give `"PT0S"`; a
 *   `date2` before `date1` gives a leading `-`.
 * - Range: 1438 to 1631 AH, about October 2016 to December 2204. The exact first and last ISO date
 *   depend on the criterion. An invalid date, a date outside the range (even when both are equal),
 *   or a `unit` that is not a date unit, returns `""`.
 * - An invalid `criterion` returns `""`; `convertDateToIslamicCrescentCalendar` describes its
 *   members.
 * - A valid `criterion` can return `""` too, when its values are so high that the Moon seldom reaches
 *   them and the months have no single answer. Both ends of the range are read as well, so the result
 *   can be `""` for a date that `convertDateToIslamicCrescentCalendar` answers.
 * - Never throws. Cost: the same for any span. The first call for a criterion computes a few dozen
 *   months, or about 2,600 for an altitude above 5 or an elongation above 20; later calls reuse
 *   them.
 *
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit the largest unit of the result: `"years"`, `"months"`, `"weeks"` or `"days"`
 * @param criterion the rule that starts each month: the values to meet, where, and how they are measured
 * @param options month starts that an authority announced
 * @returns the ISO 8601 duration string, or "" on invalid input
 *
 * @example diffDateAsDurationInIslamicCrescentCalendar("2026-02-19", "2027-02-08", "years", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "P1Y" (1 Ramadan 1447 to 1 Ramadan 1448)
 * @example diffDateAsDurationInIslamicCrescentCalendar("2026-03-20", "2026-04-19", "months", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "P1M1D"
 * @example diffDateAsDurationInIslamicCrescentCalendar("2022-05-02", "2022-06-01", "months", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }, { monthStarts: [{ year: 1443, monthCode: "M10", start: "2022-05-02" }] }) // "P1M" (computed: "P1M1D")
 * @example diffDateAsDurationInIslamicCrescentCalendar("2026-02-19", "2025-06-27", "days", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "-P237D"
 * @example diffDateAsDurationInIslamicCrescentCalendar("2016-10-02", "2016-10-02", "days", { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "" (before 1438 AH)
 */
export function diffDateAsDurationInIslamicCrescentCalendar(
  date1: string /* ISO 8601 date */,
  date2: string /* ISO 8601 date */,
  unit: DateDurationUnit | Temporal.DateUnit,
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
    return diffComputedDate(
      islamicCrescentCalendar(criterion, options),
      date1,
      date2,
      unit,
    );
  } catch {
    return "";
  }
}
