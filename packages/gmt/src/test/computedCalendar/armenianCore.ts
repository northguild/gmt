import { isoDateString } from "../../internal/epochDay";
import {
  ARMENIAN_CALENDAR,
  armenianEpochDayOf,
} from "../../internal/computedCalendar/armenian";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";
import type { ArmenianOracleFields } from "./armenianRows";

/**
 * The shipped Armenian core seen through the harness's `CalendarOracleCore`. The harness reads only
 * year, month code and day, so the adapter drops the other fields. The range check is the shipped
 * core's own, so the harness's range test covers shipped code.
 */
export const armenianOracleCore: CalendarOracleCore<ArmenianOracleFields> = {
  range: TEMPORAL_RANGE,
  toFields: (iso) => armenianOracleCore.fieldsAt(epochDayOfIso(iso)),
  fromFields: (fields) => isoDateString(armenianOracleCore.epochDayOf(fields)),
  fieldsAt(epochDay) {
    const { year, monthCode, day } = ARMENIAN_CALENDAR.fieldsAt(epochDay);

    return { year, monthCode, day };
  },
  epochDayOf: ({ year, monthCode, day }) =>
    armenianEpochDayOf(year, Number(monthCode.slice(1)), day),
};
