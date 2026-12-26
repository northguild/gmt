/*
 * The Indian solar calendars of four regions. A month starts by the moment the Sun enters a
 * sidereal sign, and the month starts come from the generated table
 * `internal/lunisolar/hinduSolarMonths.ts`, whose header states each rule.
 *
 * | Rule        | `M01`               | Year        | Gregorian year it begins in |
 * | ----------- | ------------------- | ----------- | --------------------------- |
 * | "bengali"   | Vaisakha (Mesha)    | Bengali San | year + 593                  |
 * | "malayalam" | Simha (Chingam)     | Kollam      | year + 824                  |
 * | "odia"      | Vaisakha (Mesha)    | Kali        | year - 3101                 |
 * | "tamil"     | Chittirai (Mesha)   | Kali        | year - 3101                 |
 *
 * Years: Bengali San, Kollam, and Kali for "odia" and "tamil", each counted from day 1 of month 1.
 * Bengali San and Kollam are as the Rashtriya Panchang of the India Meteorological Department
 * prints them (its "Chronological Eras" and regional month tables), and month names are spelled as
 * there.
 * Each rule reads the years that begin in 1983 to 2122.
 */
import type { HinduSolarRule } from "../../types/hindu-solar-calendar-date";
import { epochDayOf } from "../epochDay";
import { hinduSolarMonths } from "../lunisolar/hinduSolarMonths";
import { type SolarMonthsCalendar, solarMonthsCalendar } from "./solarMonths";

/** The table starts at Mesha; Malayalam's year starts four months later, at Simha. */
const MALAYALAM_FIRST_MONTH = 4;

/** The four calendars, in an object with no prototype. */
function hinduSolarRules(): Readonly<
  Record<HinduSolarRule, SolarMonthsCalendar>
> {
  const rules: Record<HinduSolarRule, SolarMonthsCalendar> = {
    bengali: solarMonthsCalendar({
      firstEpochDay: epochDayOf(1983, 4, 15),
      lastEpochDay: epochDayOf(2123, 4, 16),
      firstYear: 1390,
      monthStarts: () => hinduSolarMonths().bengali,
    }),
    malayalam: solarMonthsCalendar({
      firstEpochDay: epochDayOf(1983, 8, 17),
      lastEpochDay: epochDayOf(2123, 8, 18),
      firstYear: 1159,
      monthStarts: () =>
        hinduSolarMonths().malayalam.subarray(MALAYALAM_FIRST_MONTH),
    }),
    odia: solarMonthsCalendar({
      firstEpochDay: epochDayOf(1983, 4, 14),
      lastEpochDay: epochDayOf(2123, 4, 15),
      firstYear: 5084,
      monthStarts: () => hinduSolarMonths().odia,
    }),
    tamil: solarMonthsCalendar({
      firstEpochDay: epochDayOf(1983, 4, 14),
      lastEpochDay: epochDayOf(2123, 4, 15),
      firstYear: 5084,
      monthStarts: () => hinduSolarMonths().tamil,
    }),
  };

  return Object.freeze(Object.assign(Object.create(null), rules));
}

/** The calendar of each rule. */
export const HINDU_SOLAR_RULES = /* @__PURE__ */ hinduSolarRules();

/** The calendar under `rule`, or `null` unless `rule` is a primitive string naming one. */
export function hinduSolarCalendarOf(
  rule: unknown,
): SolarMonthsCalendar | null {
  return typeof rule === "string" && Object.hasOwn(HINDU_SOLAR_RULES, rule)
    ? HINDU_SOLAR_RULES[rule as HinduSolarRule]
    : null;
}
