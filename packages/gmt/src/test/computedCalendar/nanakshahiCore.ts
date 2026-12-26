import { NANAKSHAHI_CALENDAR } from "../../internal/computedCalendar/nanakshahi";
import { isoDateString } from "../../internal/epochDay";
import type { NanakshahiOracleFields } from "./nanakshahiRows";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";

/**
 * The shipped Nanakshahi core seen through the harness's `CalendarOracleCore`. The range check is
 * the shipped core's own, so the harness's range test covers shipped code.
 */
export const nanakshahiOracleCore: CalendarOracleCore<NanakshahiOracleFields> =
  {
    range: TEMPORAL_RANGE,
    toFields: (iso) => nanakshahiOracleCore.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) =>
      isoDateString(nanakshahiOracleCore.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day } = NANAKSHAHI_CALENDAR.fieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      NANAKSHAHI_CALENDAR.epochDayOf(year, Number(monthCode.slice(1)), day),
  };
