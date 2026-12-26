import { isoDateString } from "../../internal/epochDay";
import { HINDU_SOLAR_RULES } from "../../internal/computedCalendar/hinduSolar";
import type { HinduSolarRule } from "../../types/hindu-solar-calendar-date";
import type { HinduSolarOracleFields } from "./hinduSolarRows";
import { epochDayOfIso, type CalendarOracleCore } from "./oracle";

/**
 * The shipped Hindu solar calendar of one rule, seen through the harness's `CalendarOracleCore`.
 * The range and its check are the shipped core's own, so the harness's range test covers shipped
 * code.
 */
function hinduSolarOracleCoreOf(
  rule: HinduSolarRule,
): CalendarOracleCore<HinduSolarOracleFields> {
  const calendar = HINDU_SOLAR_RULES[rule];
  const core: CalendarOracleCore<HinduSolarOracleFields> = {
    range: {
      first: isoDateString(calendar.firstEpochDay),
      last: isoDateString(calendar.lastEpochDay),
    },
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

export const hinduSolarOracleCores = {
  bengali: hinduSolarOracleCoreOf("bengali"),
  malayalam: hinduSolarOracleCoreOf("malayalam"),
  odia: hinduSolarOracleCoreOf("odia"),
  tamil: hinduSolarOracleCoreOf("tamil"),
};
