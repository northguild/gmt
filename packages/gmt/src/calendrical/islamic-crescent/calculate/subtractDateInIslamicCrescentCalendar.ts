import { islamicCrescentCalendar } from "../../../internal/computedCalendar/islamicCrescent/calendar";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import type {
  CrescentCriterion,
  CrescentMonthStart,
  DateDurationUnit,
  Overflow,
} from "../../../types";

/**
 * Subtract years, months, weeks and days from an ISO 8601 date, counting them in the Islamic
 * (Hijri) calendar with each month started by the first visibility of the crescent under the rule
 * you state.
 *
 * - `criterion` has no default, because authorities use different rules. The dates are computed. An
 *   authority that decides by sighting can announce another date; pass it in `monthStarts`.
 * - An Islamic day starts at sunset. An ISO date stands for the Islamic day of its daylight hours,
 *   so after sunset pass the next ISO date.
 * - `value` is what `isValidDate` accepts: a strict ISO 8601 calendar date. The result is an ISO
 *   8601 date too; the Islamic calendar is the unit system the amounts are counted in.
 * - The same as adding the negated amounts, as Temporal's `subtract` is.
 * - Intl era/monthCode order: the years first (keeping the month code), then the months, then the
 *   day is regulated once (`constrain` clamps day 30 to 29 in a short month; `reject` returns
 *   `""`), then `7 * weeks + days`. A year is always 12 months.
 * - `units` takes the plural keys `years`, `months`, `weeks` and `days`, as `addDate` does. Whole
 *   numbers of one sign only; an unknown or time key returns `""`.
 * - `overflow` must be `"constrain"` or `"reject"`; any other value returns `""`.
 * - Range: 1438 to 1631 AH, about October 2016 to December 2204. The exact first and last ISO date
 *   depend on the criterion. An input date or a result outside it returns `""`.
 * - An invalid `criterion` returns `""`; `convertDateToIslamicCrescentCalendar` describes its
 *   members.
 * - A valid `criterion` can return `""` too, when its values are so high that the Moon seldom reaches
 *   them and the months have no single answer. Both ends of the range are read as well, so the result
 *   can be `""` for a date that `convertDateToIslamicCrescentCalendar` answers.
 * - Never throws. Cost: the same for any amount. The first call for a criterion computes a few
 *   dozen months, or about 2,600 for an altitude above 5 or an elongation above 20; later calls
 *   reuse them.
 *
 * @param value ISO 8601 calendar date, such as "2026-02-19"
 * @param units the amounts to subtract, such as `{ months: 1 }`
 * @param criterion the rule that starts each month: the values to meet, where, and how they are measured
 * @param options announced month starts, and how a day past the end of the month is handled
 * @returns the ISO 8601 date after the subtraction, or "" on invalid input
 *
 * @example subtractDateInIslamicCrescentCalendar("2027-02-08", { years: 1 }, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "2026-02-19" (1 Ramadan 1448 -> 1 Ramadan 1447)
 * @example subtractDateInIslamicCrescentCalendar("2026-02-18", { months: 1 }, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "2026-01-19" (30 Shaban -> 29 Rajab, clamped)
 * @example subtractDateInIslamicCrescentCalendar("2026-02-18", { months: 1 }, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }, { overflow: "reject" }) // ""
 * @example subtractDateInIslamicCrescentCalendar("2022-05-02", { months: 1 }, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }, { monthStarts: [{ year: 1443, monthCode: "M10", start: "2022-05-02" }] }) // "2022-04-03" (computed: "2022-04-02")
 * @example subtractDateInIslamicCrescentCalendar("2016-10-03", { days: 1 }, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // "" (before 1438 AH)
 * @example subtractDateInIslamicCrescentCalendar("2024-02-30", { days: 1 }, { kind: "place", minimumAltitude: 3, minimumElongation: 6.4, altitudeFrame: "topocentric", elongationFrame: "topocentric", places: [{ latitude: 3.14, longitude: 101.69 }], timeZone: "Asia/Kuala_Lumpur" }) // ""
 */
export function subtractDateInIslamicCrescentCalendar(
  value: string /* ISO 8601 date */,
  units: Partial<Record<DateDurationUnit, number>>,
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
    /**
     * What to do when the day does not exist in the target month. `"constrain"` clamps it to the
     * month's last day; `"reject"` returns `""`.
     *
     * @defaultValue `"constrain"`, Temporal's default.
     */
    overflow?: Overflow;
  },
): string {
  try {
    return addComputedDate(
      islamicCrescentCalendar(criterion, options),
      value,
      units,
      options,
      -1,
    );
  } catch {
    return "";
  }
}
