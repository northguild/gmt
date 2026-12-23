import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInMongolianCalendar } from "./addDateInMongolianCalendar";
import { diffDateAsDurationInMongolianCalendar } from "./diffDateAsDurationInMongolianCalendar";

describe("diffDateAsDurationInMongolianCalendar", () => {
  it.each`
    date1              | date2              | unit        | expected           | why
    ${"2024-02-10"}    | ${"2025-03-01"}    | ${"year"}   | ${"P1Y"}           | ${"New Year to New Year"}
    ${"2024-02-10"}    | ${"2025-03-01"}    | ${"month"}  | ${"P13M"}          | ${"2024 has 13 months"}
    ${"2025-03-01"}    | ${"2026-02-18"}    | ${"year"}   | ${"P11M29D"}       | ${"2 to 1 is short of a year"}
    ${"2025-03-01"}    | ${"2024-02-10"}    | ${"months"} | ${"-P13M1D"}       | ${"backwards, past day 1"}
    ${"1747-02-10"}    | ${"1747-02-10"}    | ${"days"}   | ${"PT0S"}          | ${"equal, on the first date"}
    ${"2006-01-30"}    | ${"2007-02-18"}    | ${"year"}   | ${"P1Y"}           | ${"M01L to M01 of a year without M01L"}
    ${"2007-02-18"}    | ${"2006-01-30"}    | ${"year"}   | ${"-P1Y1M"}        | ${"back past M01 to M01L"}
    ${"2005-02-09"}    | ${"2006-01-30"}    | ${"year"}   | ${"P12M"}          | ${"M01 to the M01L that opens 2006"}
    ${"2025-03-01"}    | ${"2024-02-10"}    | ${"year"}   | ${"-P1Y1D"}        | ${"backwards from day 2 to day 1"}
    ${"2026-02-18"}    | ${"2025-03-01"}    | ${"year"}   | ${"-P11M29D"}      | ${"1 back to 2 is short of a year"}
    ${"2025-01-30"}    | ${"2024-12-31"}    | ${"month"}  | ${"-P1M"}          | ${"backwards to the leap month"}
    ${"1747-02-10"}    | ${"+275760-09-13"} | ${"year"}   | ${"P273992Y6M5D"}  | ${"the whole range"}
    ${"+275760-09-13"} | ${"1747-02-10"}    | ${"year"}   | ${"-P273992Y6M5D"} | ${"the whole range backwards"}
    ${"1747-02-10"}    | ${"+275760-09-13"} | ${"month"}  | ${"P3389076M5D"}   | ${"the whole range"}
    ${"+275760-09-13"} | ${"1747-02-10"}    | ${"month"}  | ${"-P3389076M5D"}  | ${"the whole range backwards"}
    ${"1747-02-10"}    | ${"+275760-09-13"} | ${"days"}   | ${"P100081409D"}   | ${"the whole range"}
  `(
    "diffs $date1 to $date2 in $unit as $expected ($why)",
    ({ date1, date2, unit, expected }) => {
      expect(diffDateAsDurationInMongolianCalendar(date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it.each`
    date1                         | date2              | unit         | label
    ${"1747-02-09"}               | ${"2025-03-01"}    | ${"days"}    | ${"a first date before the range"}
    ${"2025-03-01"}               | ${"1747-02-09"}    | ${"months"}  | ${"a second date before the range"}
    ${"-271821-04-19"}            | ${"2025-03-01"}    | ${"days"}    | ${"the first ISO date"}
    ${"2025-03-01"}               | ${"+275760-09-14"} | ${"days"}    | ${"a second date past the last"}
    ${"2025-03-01"}               | ${"2026-03-01"}    | ${"hours"}   | ${"a time unit"}
    ${"2025-03-01"}               | ${"2026-03-01"}    | ${"quarter"} | ${"quarter"}
    ${"2025-03-01"}               | ${"2026-03-01"}    | ${null}      | ${"a null unit"}
    ${"2024-02-30"}               | ${"2025-03-01"}    | ${"days"}    | ${"a first date that does not exist"}
    ${"2025-03-01"}               | ${"2024-02-30"}    | ${"days"}    | ${"a second date that does not exist"}
    ${"2024-01-07T00:00"}         | ${"2025-03-01"}    | ${"days"}    | ${"a date-time"}
    ${"2025-03-01[u-ca=iso8601]"} | ${"2025-03-01"}    | ${"days"}    | ${"an annotation"}
  `("returns '' for $label", ({ date1, date2, unit }) => {
    expect(
      diffDateAsDurationInMongolianCalendar(date1, date2, unit as never),
    ).toBe("");
  });

  it.each`
    unit        | seed
    ${"years"}  | ${121}
    ${"months"} | ${617}
  `(
    "adds the $unit difference of random 1990 to 2040 pairs back to the first date",
    ({ unit, seed }) => {
      const start = epochDayOf(1990, 1, 1);
      const span = epochDayOf(2040, 12, 31) - start + 1;
      let state: number = seed;
      const next = () => {
        state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
        return isoDateString(start + (state % span));
      };
      const problems: string[] = [];
      for (let i = 0; i < 300; i++) {
        const date1 = next();
        const date2 = next();
        const duration = diffDateAsDurationInMongolianCalendar(
          date1,
          date2,
          unit,
        );
        // One leading sign at most, so no difference mixes signs.
        if (
          !/^(PT0S|-?P(\d+[YMD])+)$/.test(duration) ||
          duration.startsWith("-") !== date2 < date1 ||
          addDateInMongolianCalendar(date1, unitsOf(duration)) !== date2
        ) {
          problems.push(`${date1} ${date2} ${duration}`);
        }
      }
      expect(problems).toEqual([]);
    },
  );

  it("returns '' when either date is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        diffDateAsDurationInMongolianCalendar(
          make() as string,
          "2025-03-01",
          "days",
        ),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInMongolianCalendar(
          "2025-03-01",
          make() as string,
          "days",
        ),
        kind,
      ).toBe("");
    }
  });
});

/** The add units of an ISO 8601 date duration, signed. */
function unitsOf(duration: string): Record<string, number> {
  const names: Record<string, string> = {
    Y: "years",
    M: "months",
    W: "weeks",
    D: "days",
  };
  const sign = duration.startsWith("-") ? -1 : 1;
  const units: Record<string, number> = { days: 0 };
  for (const [, n, code] of duration.matchAll(/(\d+)([YMWD])/g)) {
    units[names[code!]!] = sign * Number(n);
  }
  return units;
}
