import { isoDateString } from "../../internal/epochDay";
import { JAVANESE_CALENDARS } from "../../internal/computedCalendar/javanese";
import type { JavaneseKurup } from "../../types/javanese-calendar-date";
import { epochDayOfIso, type CalendarOracleCore } from "./oracle";
import type { JavaneseOracleFields } from "./javaneseRows";

/** The shipped Javanese core of one kurup, seen through the harness's `CalendarOracleCore`. */
function javaneseOracleCoreOf(
  kurup: JavaneseKurup,
): CalendarOracleCore<JavaneseOracleFields> {
  const calendar = JAVANESE_CALENDARS[kurup];
  const core: CalendarOracleCore<JavaneseOracleFields> = {
    range: {
      first: isoDateString(calendar.firstEpochDay),
      last: isoDateString(calendar.lastEpochDay),
    },
    // fallow-ignore-next-line code-duplication -- the same harness adapter members as the other oracle cores
    toFields: (iso) => core.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) => isoDateString(core.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day } = calendar.fieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      calendar.epochDayOf(year, Number(monthCode.slice(1)), day),
  };

  return core;
}

export const asaponOracleCore = javaneseOracleCoreOf("asapon");
export const abogeOracleCore = javaneseOracleCoreOf("aboge");
