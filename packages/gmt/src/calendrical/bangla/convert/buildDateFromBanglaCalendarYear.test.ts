import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromBanglaCalendarYear } from "./buildDateFromBanglaCalendarYear";

describe("buildDateFromBanglaCalendarYear", () => {
  it.each`
    year       | monthCode | day   | rule      | expected
    ${1433}    | ${"M09"}  | ${8}  | ${"1988"} | ${"2026-12-23"}
    ${1433}    | ${"M09"}  | ${9}  | ${"1994"} | ${"2026-12-23"}
    ${1433}    | ${"M09"}  | ${8}  | ${"2019"} | ${"2026-12-23"}
    ${1394}    | ${"M12"}  | ${30} | ${"1988"} | ${"1988-04-13"}
    ${1395}    | ${"M01"}  | ${1}  | ${"1988"} | ${"1988-04-14"}
    ${1396}    | ${"M12"}  | ${30} | ${"1988"} | ${"1990-04-13"}
    ${1396}    | ${"M12"}  | ${31} | ${"1988"} | ${"1990-04-14"}
    ${1397}    | ${"M01"}  | ${1}  | ${"1988"} | ${"1990-04-15"}
    ${1400}    | ${"M12"}  | ${30} | ${"1988"} | ${"1994-04-13"}
    ${1400}    | ${"M12"}  | ${31} | ${"1988"} | ${"1994-04-14"}
    ${1400}    | ${"M12"}  | ${30} | ${"1994"} | ${"1994-04-13"}
    ${1401}    | ${"M01"}  | ${1}  | ${"1994"} | ${"1994-04-14"}
    ${1402}    | ${"M11"}  | ${30} | ${"1994"} | ${"1996-03-13"}
    ${1402}    | ${"M11"}  | ${31} | ${"1994"} | ${"1996-03-14"}
    ${1402}    | ${"M12"}  | ${1}  | ${"1994"} | ${"1996-03-15"}
    ${1425}    | ${"M12"}  | ${30} | ${"1994"} | ${"2019-04-13"}
    ${1425}    | ${"M12"}  | ${30} | ${"2019"} | ${"2019-04-13"}
    ${1426}    | ${"M01"}  | ${1}  | ${"1994"} | ${"2019-04-14"}
    ${1426}    | ${"M01"}  | ${1}  | ${"2019"} | ${"2019-04-14"}
    ${1426}    | ${"M07"}  | ${1}  | ${"1994"} | ${"2019-10-16"}
    ${1426}    | ${"M06"}  | ${31} | ${"2019"} | ${"2019-10-16"}
    ${1426}    | ${"M07"}  | ${1}  | ${"2019"} | ${"2019-10-17"}
    ${1427}    | ${"M11"}  | ${29} | ${"2019"} | ${"2021-03-14"}
    ${1427}    | ${"M12"}  | ${1}  | ${"2019"} | ${"2021-03-15"}
    ${1430}    | ${"M11"}  | ${16} | ${"2019"} | ${"2024-02-29"}
    ${1430}    | ${"M11"}  | ${31} | ${"1994"} | ${"2024-03-14"}
    ${1430}    | ${"M11"}  | ${30} | ${"2019"} | ${"2024-03-14"}
    ${1506}    | ${"M11"}  | ${30} | ${"1994"} | ${"2100-03-14"}
    ${1506}    | ${"M11"}  | ${29} | ${"2019"} | ${"2100-03-14"}
    ${0}       | ${"M12"}  | ${30} | ${"2019"} | ${"0594-04-13"}
    ${1}       | ${"M01"}  | ${1}  | ${"2019"} | ${"0594-04-14"}
    ${1}       | ${"M01"}  | ${1}  | ${"1988"} | ${"0594-04-04"}
    ${-593}    | ${"M09"}  | ${18} | ${"1994"} | ${"0001-01-01"}
    ${-593}    | ${"M09"}  | ${17} | ${"2019"} | ${"0001-01-01"}
    ${-272409} | ${"M08"}  | ${18} | ${"1988"} | ${"-271821-04-19"}
    ${-272414} | ${"M01"}  | ${6}  | ${"1994"} | ${"-271821-04-19"}
    ${-272414} | ${"M01"}  | ${6}  | ${"2019"} | ${"-271821-04-19"}
    ${275161}  | ${"M10"}  | ${16} | ${"1988"} | ${"+275760-09-13"}
    ${275167}  | ${"M05"}  | ${29} | ${"1994"} | ${"+275760-09-13"}
    ${275167}  | ${"M05"}  | ${29} | ${"2019"} | ${"+275760-09-13"}
    ${1434}    | ${"M01"}  | ${1}  | ${"1994"} | ${"2027-04-14"}
    ${1434}    | ${"M01"}  | ${1}  | ${"2019"} | ${"2027-04-14"}
    ${1434}    | ${"M01"}  | ${1}  | ${"1988"} | ${"2027-04-15"}
    ${1433}    | ${"M09"}  | ${8}  | ${"1994"} | ${"2026-12-22"}
    ${1429}    | ${"M06"}  | ${31} | ${"2019"} | ${"2022-10-16"}
    ${0}       | ${"M01"}  | ${1}  | ${"1994"} | ${"0593-04-14"}
    ${0}       | ${"M01"}  | ${1}  | ${"2019"} | ${"0593-04-14"}
  `(
    "builds $year $monthCode $day under rule '$rule' as $expected",
    ({ year, monthCode, day, rule, expected }) => {
      expect(buildDateFromBanglaCalendarYear(year, monthCode, day, rule)).toBe(
        expected,
      );
    },
  );

  it.each`
    year       | monthCode | day   | rule      | why
    ${1429}    | ${"M06"}  | ${31} | ${"1988"} | ${"30 days"}
    ${1429}    | ${"M06"}  | ${31} | ${"1994"} | ${"30 days"}
    ${1431}    | ${"M11"}  | ${30} | ${"2019"} | ${"29 days in a common year"}
    ${1430}    | ${"M11"}  | ${31} | ${"2019"} | ${"a leap Falgun has 30"}
    ${1403}    | ${"M11"}  | ${31} | ${"1994"} | ${"common year"}
    ${1397}    | ${"M12"}  | ${31} | ${"1988"} | ${"common year"}
    ${1396}    | ${"M12"}  | ${31} | ${"1994"} | ${"Choitro has 30"}
    ${1396}    | ${"M12"}  | ${31} | ${"2019"} | ${"Choitro has 30"}
    ${-272414} | ${"M01"}  | ${5}  | ${"1994"} | ${"one day before the range"}
    ${-272414} | ${"M01"}  | ${5}  | ${"2019"} | ${"one day before the range"}
    ${275167}  | ${"M05"}  | ${30} | ${"1994"} | ${"one day after the range"}
    ${275167}  | ${"M05"}  | ${30} | ${"2019"} | ${"one day after the range"}
    ${-272409} | ${"M08"}  | ${17} | ${"1988"} | ${"one day before the range"}
    ${275161}  | ${"M10"}  | ${17} | ${"1988"} | ${"one day after the range"}
  `(
    "returns '' for $year $monthCode $day under rule '$rule' ($why)",
    ({ year, monthCode, day, rule }) => {
      expect(buildDateFromBanglaCalendarYear(year, monthCode, day, rule)).toBe(
        "",
      );
    },
  );

  it.each`
    year                       | monthCode | day    | why
    ${1430}                    | ${"M13"}  | ${1}   | ${"no month 13"}
    ${1430}                    | ${"M00"}  | ${1}   | ${"month 0"}
    ${1430}                    | ${"M05L"} | ${1}   | ${"no leap month"}
    ${1430}                    | ${"m05"}  | ${1}   | ${"lowercase"}
    ${1430}                    | ${"M5"}   | ${1}   | ${"one digit"}
    ${1430}                    | ${"M01"}  | ${0}   | ${"day 0"}
    ${1430}                    | ${"M01"}  | ${32}  | ${"day 32"}
    ${1430.5}                  | ${"M01"}  | ${1}   | ${"fractional year"}
    ${Number.NaN}              | ${"M01"}  | ${1}   | ${"NaN year"}
    ${"1430"}                  | ${"M01"}  | ${1}   | ${"string year"}
    ${1430}                    | ${"M01"}  | ${1.5} | ${"fractional day"}
    ${1430}                    | ${"M01"}  | ${"1"} | ${"string day"}
    ${1430}                    | ${1}      | ${1}   | ${"month code not a string"}
    ${Number.MAX_SAFE_INTEGER} | ${"M01"}  | ${1}   | ${"a huge year"}
  `(
    "returns '' for $year $monthCode $day under every rule ($why)",
    ({ year, monthCode, day }) => {
      for (const rule of ["1988", "1994", "2019"] as const) {
        expect(
          buildDateFromBanglaCalendarYear(
            year as never,
            monthCode as never,
            day as never,
            rule,
          ),
          rule,
        ).toBe("");
      }
    },
  );

  it.each`
    rule           | label
    ${"1987"}      | ${'"1987"'}
    ${""}          | ${'""'}
    ${"toString"}  | ${'"toString"'}
    ${"__proto__"} | ${'"__proto__"'}
    ${2019}        | ${"2019"}
    ${undefined}   | ${"undefined"}
  `("returns '' for rule $label", ({ rule }) => {
    expect(buildDateFromBanglaCalendarYear(1430, "M01", 1, rule as never)).toBe(
      "",
    );
  });

  it("returns '' with no rule and with a rule that is not a string", () => {
    const build = buildDateFromBanglaCalendarYear as (
      year: number,
      monthCode: string,
      day: number,
    ) => string;
    expect(build(1430, "M01", 1)).toBe("");
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        buildDateFromBanglaCalendarYear(1430, "M01", 1, make() as never),
        kind,
      ).toBe("");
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
        buildDateFromBanglaCalendarYear(1430, "M01", 1, rule as never),
      ).toBe("");
    }
    expect(calls).toBe(0);
  });

  it("returns '' for a year, month code or day of the wrong type", () => {
    const build = buildDateFromBanglaCalendarYear as (
      ...args: unknown[]
    ) => string;
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(build(make(), "M01", 1, "2019"), `year: ${kind}`).toBe("");
      expect(build(1430, make(), 1, "2019"), `month code: ${kind}`).toBe("");
      expect(build(1430, "M01", make(), "2019"), `day: ${kind}`).toBe("");
    }
  });
});
