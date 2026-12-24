import { isoDateString } from "../../internal/epochDay";
import { BANGLA_RULES } from "../../internal/computedCalendar/bangla";
import type { BanglaCalendarRule } from "../../types/bangla-calendar-date";
import type { BanglaOracleFields } from "./banglaRows";
import {
  epochDayOfIso,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
} from "./oracle";

/**
 * The shipped Bangla core under one rule, seen through the harness's `CalendarOracleCore`. The
 * range check is the shipped core's own, so the harness's range test covers shipped code.
 */
function banglaOracleCoreOf(
  rule: BanglaCalendarRule,
): CalendarOracleCore<BanglaOracleFields> {
  const core: CalendarOracleCore<BanglaOracleFields> = {
    range: TEMPORAL_RANGE,
    toFields: (iso) => core.fieldsAt(epochDayOfIso(iso)),
    fromFields: (fields) => isoDateString(core.epochDayOf(fields)),
    fieldsAt(epochDay) {
      const { year, monthCode, day } = BANGLA_RULES[rule].fieldsAt(epochDay);

      return { year, monthCode, day };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      BANGLA_RULES[rule].epochDayOf(year, Number(monthCode.slice(1)), day),
  };

  return core;
}

export const bangla1988OracleCore = banglaOracleCoreOf("1988");
export const bangla1994OracleCore = banglaOracleCoreOf("1994");
export const bangla2019OracleCore = banglaOracleCoreOf("2019");
