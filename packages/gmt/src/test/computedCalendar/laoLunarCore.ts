import { isoDateString } from "../../internal/epochDay";
import { LAO_LUNAR_CALENDAR } from "../../internal/computedCalendar/laoLunar";
import type { LaoLunarOracleFields } from "./laoLunarRows";
import {
  epochDayOfIso,
  LAST_ISO_DATE,
  type CalendarOracleCore,
} from "./oracle";

/** The Lao lunar core, as the oracle harness drives it. */
export const laoLunarOracleCore: CalendarOracleCore<LaoLunarOracleFields> = {
  range: { first: "1954-11-26", last: LAST_ISO_DATE },
  toFields: (iso) => laoLunarOracleCore.fieldsAt(epochDayOfIso(iso)),
  fromFields: (fields) => isoDateString(laoLunarOracleCore.epochDayOf(fields)),
  fieldsAt(epochDay) {
    const { year, monthCode, day, buddhistYear } =
      LAO_LUNAR_CALENDAR.fieldsAt(epochDay);

    return { year, monthCode, day, buddhistYear };
  },
  epochDayOf: ({ year, monthCode, day }) =>
    LAO_LUNAR_CALENDAR.epochDayOf(
      year,
      LAO_LUNAR_CALENDAR.ordinalOfMonthCode(year, monthCode, "reject"),
      day,
    ),
};
