import { isoDateString } from "../../internal/epochDay";
import { THAI_LUNAR_CALENDAR } from "../../internal/computedCalendar/thaiLunar";
import type { ThaiLunarOracleFields } from "./thaiLunarRows";
import {
  epochDayOfIso,
  LAST_ISO_DATE,
  type CalendarOracleCore,
} from "./oracle";

/** The Thai lunar core, as the oracle harness drives it. */
export const thaiLunarOracleCore: CalendarOracleCore<ThaiLunarOracleFields> = {
  range: { first: "1991-12-07", last: LAST_ISO_DATE },
  toFields: (iso) => thaiLunarOracleCore.fieldsAt(epochDayOfIso(iso)),
  fromFields: (fields) => isoDateString(thaiLunarOracleCore.epochDayOf(fields)),
  fieldsAt(epochDay) {
    const { year, monthCode, day, buddhistYear } =
      THAI_LUNAR_CALENDAR.fieldsAt(epochDay);

    return { year, monthCode, day, buddhistYear };
  },
  epochDayOf: ({ year, monthCode, day }) =>
    THAI_LUNAR_CALENDAR.epochDayOf(
      year,
      THAI_LUNAR_CALENDAR.ordinalOfMonthCode(year, monthCode, "reject"),
      day,
    ),
};
