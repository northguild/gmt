import { isoDateString } from "../../internal/epochDay";
import { KHMER_LUNAR_CALENDAR } from "../../internal/computedCalendar/khmerLunar";
import type { KhmerLunarOracleFields } from "./khmerLunarRows";
import {
  epochDayOfIso,
  LAST_ISO_DATE,
  type CalendarOracleCore,
} from "./oracle";

/** The Khmer lunar core, as the oracle harness drives it. */
export const khmerLunarOracleCore: CalendarOracleCore<KhmerLunarOracleFields> =
  {
    range: { first: "1912-12-10", last: LAST_ISO_DATE },
    toFields: (iso) => khmerLunarOracleCore.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) =>
      isoDateString(khmerLunarOracleCore.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day, buddhistYear } =
        KHMER_LUNAR_CALENDAR.fieldsAt(epochDay);

      return { year, monthCode, day, buddhistYear };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      KHMER_LUNAR_CALENDAR.epochDayOf(
        year,
        KHMER_LUNAR_CALENDAR.ordinalOfMonthCode(year, monthCode, "reject"),
        day,
      ),
  };
