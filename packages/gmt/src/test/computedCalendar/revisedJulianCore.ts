import { isoDateString } from "../../internal/epochDay";
import {
  REVISED_JULIAN_CALENDAR,
  revisedJulianEpochDayOf,
} from "../../internal/computedCalendar/revisedJulian";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";
import type { RevisedJulianOracleFields } from "./revisedJulianRows";

/**
 * The shipped Revised Julian core seen through the harness's `CalendarOracleCore`; the range check
 * is the shipped core's own.
 */
export const revisedJulianOracleCore: CalendarOracleCore<RevisedJulianOracleFields> =
  {
    range: TEMPORAL_RANGE,
    toFields: (iso) => revisedJulianOracleCore.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) =>
      isoDateString(revisedJulianOracleCore.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day } =
        REVISED_JULIAN_CALENDAR.fieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      revisedJulianEpochDayOf(year, Number(monthCode.slice(1)), day),
  };
