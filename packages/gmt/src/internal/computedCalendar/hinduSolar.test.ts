import { describe, expect, it } from "vitest";
import { hinduSolarOracleCores } from "../../test/computedCalendar/hinduSolarCore";
import {
  HINDU_SOLAR_BENGALI_ROWS,
  HINDU_SOLAR_MALAYALAM_ROWS,
  HINDU_SOLAR_ODIA_ROWS,
  HINDU_SOLAR_TAMIL_ROWS,
} from "../../test/computedCalendar/hinduSolarRows";
import { describeCalendarOracle } from "../../test/computedCalendar/oracle";
import { NON_STRINGS } from "../../test/nonStrings";
import { isoDateString } from "../epochDay";
import { hinduSolarMonths } from "../lunisolar/hinduSolarMonths";
import { HINDU_SOLAR_RULES, hinduSolarCalendarOf } from "./hinduSolar";

const RULES = ["bengali", "malayalam", "odia", "tamil"] as const;

const ORACLE_ROWS = {
  bengali: HINDU_SOLAR_BENGALI_ROWS,
  malayalam: HINDU_SOLAR_MALAYALAM_ROWS,
  odia: HINDU_SOLAR_ODIA_ROWS,
  tamil: HINDU_SOLAR_TAMIL_ROWS,
};

for (const rule of RULES) {
  describeCalendarOracle(`Hindu solar ${rule}`, {
    ...hinduSolarOracleCores[rule],
    rows: ORACLE_ROWS[rule],
  });
}

describe("hinduSolarCalendarOf", () => {
  it.each(RULES.map((rule) => ({ rule })))(
    "names the calendar of rule '$rule'",
    ({ rule }) => {
      expect(hinduSolarCalendarOf(rule)).toBe(HINDU_SOLAR_RULES[rule]);
    },
  );

  it.each`
    rule                   | label
    ${"bangla"}            | ${'"bangla"'}
    ${"Tamil"}             | ${'"Tamil"'}
    ${" tamil"}            | ${'" tamil"'}
    ${""}                  | ${'""'}
    ${"toString"}          | ${'"toString"'}
    ${"__proto__"}         | ${'"__proto__"'}
    ${null}                | ${"null"}
    ${undefined}           | ${"undefined"}
    ${new String("tamil")} | ${'new String("tamil")'}
  `("is null for $label", ({ rule }) => {
    expect(hinduSolarCalendarOf(rule)).toBeNull();
  });

  it("is null for every value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(hinduSolarCalendarOf(make()), kind).toBeNull();
    }
  });

  it("keeps the rules in a frozen object with no prototype", () => {
    expect(Object.getPrototypeOf(HINDU_SOLAR_RULES)).toBeNull();
    expect(Object.isFrozen(HINDU_SOLAR_RULES)).toBe(true);
    expect(Object.keys(HINDU_SOLAR_RULES).sort()).toEqual([...RULES]);
  });
});

describe("HINDU_SOLAR_RULES", () => {
  // The range is the years that begin in 1983 to 2122. Bengali San + 593, Kollam + 824 and
  // Kali - 3101 give the Gregorian year in which the year begins.
  it.each`
    rule           | firstDay        | lastDay         | firstYear | lastYear
    ${"bengali"}   | ${"1983-04-15"} | ${"2123-04-16"} | ${1390}   | ${1529}
    ${"malayalam"} | ${"1983-08-17"} | ${"2123-08-18"} | ${1159}   | ${1298}
    ${"odia"}      | ${"1983-04-14"} | ${"2123-04-15"} | ${5084}   | ${5223}
    ${"tamil"}     | ${"1983-04-14"} | ${"2123-04-15"} | ${5084}   | ${5223}
  `(
    "$rule runs from $firstDay to $lastDay, years $firstYear to $lastYear",
    ({ rule, firstDay, lastDay, firstYear, lastYear }) => {
      const calendar = HINDU_SOLAR_RULES[rule as (typeof RULES)[number]];
      expect(isoDateString(calendar.firstEpochDay)).toBe(firstDay);
      expect(isoDateString(calendar.lastEpochDay)).toBe(lastDay);
      expect(calendar.fullFieldsAt(calendar.firstEpochDay)).toMatchObject({
        year: firstYear,
        month: 1,
        day: 1,
        dayOfYear: 1,
      });
      const last = calendar.fullFieldsAt(calendar.lastEpochDay);
      expect(last).toMatchObject({ year: lastYear, month: 12 });
      expect(last.day).toBe(last.daysInMonth);
      expect(last.dayOfYear).toBe(last.daysInYear);
    },
  );

  // Both ends of each range are fixed dates, checked against the table they bound.
  it.each(RULES.map((rule) => ({ rule })))(
    "$rule: the range ends are the month starts of the table",
    ({ rule }) => {
      const starts = hinduSolarMonths()[rule];
      const first = rule === "malayalam" ? 4 : 0;
      const calendar = HINDU_SOLAR_RULES[rule];
      expect(calendar.firstEpochDay).toBe(starts[first]);
      expect(calendar.lastEpochDay).toBe(starts[first + 140 * 12] - 1);
    },
  );
});
