import { isoDateString } from "../../internal/epochDay";
import {
  JULIAN_CALENDAR,
  julianEpochDayOf,
} from "../../internal/computedCalendar/julian";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";
import type { JulianOracleFields } from "./julianRows";

/**
 * The shipped Julian core seen through the harness's `CalendarOracleCore`. The harness reads only
 * year, month code and day, so the adapter drops the other fields. The range check is the shipped
 * core's own, so the harness's range test covers shipped code.
 */
export const julianOracleCore: CalendarOracleCore<JulianOracleFields> = {
  range: TEMPORAL_RANGE,
  toFields: (iso) => julianOracleCore.fieldsAt(epochDayOfIso(iso)),
  fromFields: (fields) => isoDateString(julianOracleCore.epochDayOf(fields)),
  fieldsAt(epochDay) {
    const { year, monthCode, day } = JULIAN_CALENDAR.fieldsAt(epochDay);

    return { year, monthCode, day };
  },
  epochDayOf: ({ year, monthCode, day }) =>
    julianEpochDayOf(year, Number(monthCode.slice(1)), day),
};
