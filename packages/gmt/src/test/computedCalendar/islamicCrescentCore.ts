import { isoDateString } from "../../internal/epochDay";
import { islamicCrescentCalendar } from "../../internal/computedCalendar/islamicCrescent/calendar";
import type {
  CrescentCriterion,
  CrescentMonthStart,
  CrescentPlaceCriterion,
} from "../../types";
import { GLOBAL_TOPOCENTRIC, KUALA_LUMPUR } from "./islamicCrescentCriteria";
import type { IslamicCrescentOracleFields } from "./islamicCrescentRows";
import {
  epochDayOfIso,
  type CalendarOracleCore,
  type OracleRange,
} from "./oracle";

/**
 * Altitude 3 degrees topocentric and elongation 6.4 degrees geocentric, met at Sabang, Simeulue or
 * Enggano. The coordinates are the test's own, rounded.
 */
export const INDONESIA_THREE_DEGREES: CrescentPlaceCriterion = {
  kind: "place",
  minimumAltitude: 3,
  minimumElongation: 6.4,
  altitudeFrame: "topocentric",
  elongationFrame: "geocentric",
  places: [
    { latitude: 5.89, longitude: 95.32 },
    { latitude: 2.5, longitude: 96 },
    { latitude: -5.4, longitude: 102.2 },
  ],
  timeZone: "Asia/Jakarta",
};

/** The same with 3 degrees as seen, which is 2.76 degrees true. */
export const INDONESIA: CrescentPlaceCriterion = {
  ...INDONESIA_THREE_DEGREES,
  minimumAltitude: 2.76,
};

/** The values of Malaysia at Tuas, as Singapore reads them. */
export const SINGAPORE: CrescentPlaceCriterion = {
  ...KUALA_LUMPUR,
  places: [{ latitude: 1.2949, longitude: 103.6305 }],
  timeZone: "Asia/Singapore",
};

/**
 * The shipped core of one criterion seen through the harness's `CalendarOracleCore`. The calendar is
 * made on first use, so that a failure is reported by a test.
 */
export function islamicCrescentOracleCore(
  criterion: CrescentCriterion,
  range: OracleRange,
  monthStarts?: readonly CrescentMonthStart[],
): CalendarOracleCore<IslamicCrescentOracleFields> {
  let made: ReturnType<typeof islamicCrescentCalendar> | undefined;
  const calendar = () =>
    (made ??= islamicCrescentCalendar(criterion, { monthStarts }));
  const core: CalendarOracleCore<IslamicCrescentOracleFields> = {
    range,
    toFields: (iso) => core.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) => isoDateString(core.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day } = calendar().fieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      calendar().epochDayOf(
        year,
        calendar().ordinalOfMonthCode(year, monthCode, "reject"),
        day,
      ),
  };

  return core;
}

/**
 * The cores of the two criteria the harness scans over their whole range, 1 Muharram 1438 to the end
 * of 1631 AH. The range ends were read from the core once and are written out here.
 */
export const kualaLumpurOracleCore = islamicCrescentOracleCore(KUALA_LUMPUR, {
  first: "2016-10-03",
  last: "2204-12-23",
});
export const globalTopocentricOracleCore = islamicCrescentOracleCore(
  GLOBAL_TOPOCENTRIC,
  { first: "2016-10-02", last: "2204-12-22" },
);
