import { isoDateString } from "../../internal/epochDay";
import {
  BURMESE_CALENDAR,
  burmeseFieldsAt,
} from "../../internal/computedCalendar/burmese";
import type { BurmeseOracleFields } from "./burmeseRows";
import {
  epochDayOfIso,
  LAST_ISO_DATE,
  type CalendarOracleCore,
} from "./oracle";

/**
 * The shipped Burmese core seen through the harness's `CalendarOracleCore`. The harness reads year,
 * month code and day, and the rows also state the printed ME year, so the adapter keeps
 * `solarYear` and drops the other fields. The first day is New Year's Day of 1217 ME, written out
 * from the rows, not read from the core.
 */
export const burmeseOracleCore: CalendarOracleCore<BurmeseOracleFields> = {
  range: { first: "1855-04-15", last: LAST_ISO_DATE },
  toFields: (iso) => burmeseOracleCore.fieldsAt(epochDayOfIso(iso)),
  fromFields: (fields) => isoDateString(burmeseOracleCore.epochDayOf(fields)),
  fieldsAt(epochDay) {
    const { year, monthCode, day, solarYear } = burmeseFieldsAt(epochDay);

    return { year, monthCode, day, solarYear };
  },
  epochDayOf: ({ year, monthCode, day }) =>
    BURMESE_CALENDAR.epochDayOf(
      year,
      BURMESE_CALENDAR.ordinalOfMonthCode(year, monthCode, "reject"),
      day,
    ),
};
