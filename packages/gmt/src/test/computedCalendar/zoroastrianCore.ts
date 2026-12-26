import { isoDateString } from "../../internal/epochDay";
import { ZOROASTRIAN_VARIANTS } from "../../internal/computedCalendar/zoroastrian";
import type { ZoroastrianCalendarVariant } from "../../types/zoroastrian-calendar-date";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";
import type { ZoroastrianOracleFields } from "./zoroastrianRows";

/**
 * The shipped Zoroastrian core of one variant, seen through the harness's `CalendarOracleCore`.
 * The range check is the shipped core's own, so the harness's range test covers shipped code.
 */
function zoroastrianOracleCoreOf(
  variant: ZoroastrianCalendarVariant,
): CalendarOracleCore<ZoroastrianOracleFields> {
  // fallow-ignore-next-line code-duplication -- the same harness adapter shape as banglaCore.ts, over another calendar
  const core: CalendarOracleCore<ZoroastrianOracleFields> = {
    range: TEMPORAL_RANGE,
    // fallow-ignore-next-line code-duplication -- the same harness adapter members as the other oracle cores
    toFields: (iso) => core.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) => isoDateString(core.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day } =
        ZOROASTRIAN_VARIANTS[variant].fieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      ZOROASTRIAN_VARIANTS[variant].epochDayOf(
        year,
        Number(monthCode.slice(1)),
        day,
      ),
  };

  return core;
}

export const shahenshahiOracleCore = zoroastrianOracleCoreOf("shahenshahi");
export const kadmiOracleCore = zoroastrianOracleCoreOf("kadmi");
export const fasliOracleCore = zoroastrianOracleCoreOf("fasli");
