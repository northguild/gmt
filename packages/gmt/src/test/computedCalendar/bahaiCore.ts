import { isoDateString } from "../../internal/epochDay";
import { BAHAI_CALENDAR } from "../../internal/computedCalendar/bahai";
import type { BahaiOracleFields } from "./bahaiRows";
import { epochDayOfIso, type CalendarOracleCore } from "./oracle";

/**
 * The shipped Baháʼí core seen through the harness's `CalendarOracleCore`. The harness reads only
 * year, month code and day, so the adapter drops the other fields. The range is written out from
 * the World Centre's first year start and the JPL DE440 start of 362 BE, not read from the core.
 */
export const bahaiOracleCore: CalendarOracleCore<BahaiOracleFields> = {
  range: { first: "2015-03-21", last: "2205-03-20" },
  toFields: (iso) => bahaiOracleCore.fieldsAt(epochDayOfIso(iso)),
  fromFields: (fields) => isoDateString(bahaiOracleCore.epochDayOf(fields)),
  fieldsAt(epochDay) {
    const { year, monthCode, day } = BAHAI_CALENDAR.fieldsAt(epochDay);

    return { year, monthCode, day };
  },
  epochDayOf: ({ year, monthCode, day }) =>
    BAHAI_CALENDAR.epochDayOf(
      year,
      BAHAI_CALENDAR.ordinalOfMonthCode(year, monthCode, "reject"),
      day,
    ),
};
