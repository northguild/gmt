import { describe, expect, it } from "vitest";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import type { BanglaCalendarRule } from "../../../types/bangla-calendar-date";
import { buildDateFromBanglaCalendarYear } from "./buildDateFromBanglaCalendarYear";
import { convertDateToBanglaCalendar } from "./convertDateToBanglaCalendar";

describe("convertDateToBanglaCalendar", () => {
  it.each`
    iso                | rule      | year       | monthCode | day   | dayOfYear | daysInMonth | daysInYear
    ${"2026-12-23"}    | ${"1988"} | ${1433}    | ${"M09"}  | ${8}  | ${253}    | ${30}       | ${365}
    ${"2026-12-23"}    | ${"1994"} | ${1433}    | ${"M09"}  | ${9}  | ${254}    | ${30}       | ${365}
    ${"2026-12-23"}    | ${"2019"} | ${1433}    | ${"M09"}  | ${8}  | ${254}    | ${30}       | ${365}
    ${"1988-04-13"}    | ${"1988"} | ${1394}    | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}
    ${"1988-04-14"}    | ${"1988"} | ${1395}    | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"1990-04-13"}    | ${"1988"} | ${1396}    | ${"M12"}  | ${30} | ${365}    | ${31}       | ${366}
    ${"1990-04-14"}    | ${"1988"} | ${1396}    | ${"M12"}  | ${31} | ${366}    | ${31}       | ${366}
    ${"1990-04-15"}    | ${"1988"} | ${1397}    | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"1994-04-13"}    | ${"1988"} | ${1400}    | ${"M12"}  | ${30} | ${365}    | ${31}       | ${366}
    ${"1994-04-14"}    | ${"1988"} | ${1400}    | ${"M12"}  | ${31} | ${366}    | ${31}       | ${366}
    ${"1994-04-13"}    | ${"1994"} | ${1400}    | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}
    ${"1994-04-14"}    | ${"1994"} | ${1401}    | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"1996-03-13"}    | ${"1994"} | ${1402}    | ${"M11"}  | ${30} | ${335}    | ${31}       | ${366}
    ${"1996-03-14"}    | ${"1994"} | ${1402}    | ${"M11"}  | ${31} | ${336}    | ${31}       | ${366}
    ${"1996-03-15"}    | ${"1994"} | ${1402}    | ${"M12"}  | ${1}  | ${337}    | ${30}       | ${366}
    ${"2019-04-13"}    | ${"1994"} | ${1425}    | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}
    ${"2019-04-13"}    | ${"2019"} | ${1425}    | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}
    ${"2019-04-14"}    | ${"1994"} | ${1426}    | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${366}
    ${"2019-04-14"}    | ${"2019"} | ${1426}    | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${366}
    ${"2019-10-16"}    | ${"1994"} | ${1426}    | ${"M07"}  | ${1}  | ${186}    | ${30}       | ${366}
    ${"2019-10-16"}    | ${"2019"} | ${1426}    | ${"M06"}  | ${31} | ${186}    | ${31}       | ${366}
    ${"2019-10-17"}    | ${"2019"} | ${1426}    | ${"M07"}  | ${1}  | ${187}    | ${30}       | ${366}
    ${"2021-03-14"}    | ${"2019"} | ${1427}    | ${"M11"}  | ${29} | ${335}    | ${29}       | ${365}
    ${"2021-03-15"}    | ${"2019"} | ${1427}    | ${"M12"}  | ${1}  | ${336}    | ${30}       | ${365}
    ${"2024-02-29"}    | ${"2019"} | ${1430}    | ${"M11"}  | ${16} | ${322}    | ${30}       | ${366}
    ${"2024-03-14"}    | ${"1994"} | ${1430}    | ${"M11"}  | ${31} | ${336}    | ${31}       | ${366}
    ${"2024-03-14"}    | ${"2019"} | ${1430}    | ${"M11"}  | ${30} | ${336}    | ${30}       | ${366}
    ${"2100-03-14"}    | ${"1994"} | ${1506}    | ${"M11"}  | ${30} | ${335}    | ${30}       | ${365}
    ${"2100-03-14"}    | ${"2019"} | ${1506}    | ${"M11"}  | ${29} | ${335}    | ${29}       | ${365}
    ${"0594-04-13"}    | ${"2019"} | ${0}       | ${"M12"}  | ${30} | ${365}    | ${30}       | ${365}
    ${"0594-04-14"}    | ${"2019"} | ${1}       | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"0594-04-04"}    | ${"1988"} | ${1}       | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"0001-01-01"}    | ${"1994"} | ${-593}    | ${"M09"}  | ${18} | ${263}    | ${30}       | ${365}
    ${"0001-01-01"}    | ${"2019"} | ${-593}    | ${"M09"}  | ${17} | ${263}    | ${30}       | ${365}
    ${"-271821-04-19"} | ${"1988"} | ${-272409} | ${"M08"}  | ${18} | ${233}    | ${30}       | ${365}
    ${"-271821-04-19"} | ${"1994"} | ${-272414} | ${"M01"}  | ${6}  | ${6}      | ${31}       | ${366}
    ${"-271821-04-19"} | ${"2019"} | ${-272414} | ${"M01"}  | ${6}  | ${6}      | ${31}       | ${366}
    ${"+275760-09-13"} | ${"1988"} | ${275161}  | ${"M10"}  | ${16} | ${291}    | ${30}       | ${365}
    ${"+275760-09-13"} | ${"1994"} | ${275167}  | ${"M05"}  | ${29} | ${153}    | ${31}       | ${365}
    ${"+275760-09-13"} | ${"2019"} | ${275167}  | ${"M05"}  | ${29} | ${153}    | ${31}       | ${365}
  `(
    "reads $iso under rule '$rule' as $year $monthCode $day",
    ({
      iso,
      rule,
      year,
      monthCode,
      day,
      dayOfYear,
      daysInMonth,
      daysInYear,
    }) => {
      expect(convertDateToBanglaCalendar(iso, rule)).toEqual({
        year,
        month: Number(monthCode.slice(1)),
        monthCode,
        day,
        dayOfYear,
        daysInMonth,
        daysInYear,
        monthsInYear: 12,
        inLeapYear: daysInYear === 366,
      });
    },
  );

  it.each`
    value
    ${"2024-02-30"}
    ${"2024-1-07"}
    ${"2024-01-07[u-ca=gregory]"}
    ${"2024-01-07[UTC]"}
    ${"2024-01-07T00:00"}
    ${""}
    ${"-271821-04-18"}
    ${"+275760-09-14"}
  `("returns null for '$value'", ({ value }) => {
    for (const rule of ["1988", "1994", "2019"] as const) {
      expect(convertDateToBanglaCalendar(value, rule), rule).toBeNull();
    }
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToBanglaCalendar(make() as never, "2019"),
        kind,
      ).toBeNull();
    }
  });

  it.each`
    rule                  | label
    ${"1987"}             | ${'"1987"'}
    ${"1966"}             | ${'"1966"'}
    ${"2020"}             | ${'"2020"'}
    ${""}                 | ${'""'}
    ${" 2019"}            | ${'" 2019"'}
    ${"toString"}         | ${'"toString"'}
    ${"__proto__"}        | ${'"__proto__"'}
    ${2019}               | ${"2019"}
    ${null}               | ${"null"}
    ${undefined}          | ${"undefined"}
    ${new String("2019")} | ${'new String("2019")'}
  `("returns null for rule $label", ({ rule }) => {
    expect(convertDateToBanglaCalendar("2026-12-23", rule as never)).toBeNull();
  });

  it("returns null with no rule and with a rule that is not a string", () => {
    const read = convertDateToBanglaCalendar as (value: string) => unknown;
    expect(read("2026-12-23")).toBeNull();
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToBanglaCalendar("2026-12-23", make() as never),
        kind,
      ).toBeNull();
    }
  });

  it("does not call toString on a rule object", () => {
    let calls = 0;
    const returns = {
      toString: () => {
        calls++;
        return "2019";
      },
    };
    const throws = {
      toString: () => {
        calls++;
        throw new Error("called");
      },
    };
    for (const rule of [returns, throws]) {
      expect(
        convertDateToBanglaCalendar("2026-12-23", rule as never),
      ).toBeNull();
    }
    expect(calls).toBe(0);
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToBanglaCalendar("2026-12-23", "2019")).not.toBe(
      convertDateToBanglaCalendar("2026-12-23", "2019"),
    );
  });

  it.each`
    rule
    ${"1988"}
    ${"1994"}
    ${"2019"}
  `(
    "round-trips 500 seeded days through the build function under rule '$rule'",
    ({ rule }: { rule: BanglaCalendarRule }) => {
      let state = 2026;
      let checked = 0;
      const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1;
      for (let i = 0; i < 500; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const iso = isoDateString(
          MIN_EPOCH_DAY + Math.floor((state / 2 ** 32) * span),
        );
        const f = convertDateToBanglaCalendar(iso, rule);
        expect(f).not.toBeNull();
        expect(
          buildDateFromBanglaCalendarYear(f!.year, f!.monthCode, f!.day, rule),
        ).toBe(iso);
        checked++;
      }
      expect(checked).toBe(500);
    },
  );
});
