import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { addDateInTibetanCalendar } from "./addDateInTibetanCalendar";
import { diffDateAsDurationInTibetanCalendar } from "./diffDateAsDurationInTibetanCalendar";

describe("diffDateAsDurationInTibetanCalendar", () => {
  it.each`
    date1              | date2              | unit       | expected           | why
    ${"2024-02-10"}    | ${"2025-02-28"}    | ${"year"}  | ${"P1Y"}           | ${"a whole year"}
    ${"2024-02-10"}    | ${"2025-02-28"}    | ${"month"} | ${"P13M"}          | ${"2024 has 13 months"}
    ${"2025-02-28"}    | ${"2024-02-10"}    | ${"year"}  | ${"-P1Y"}          | ${"backwards"}
    ${"2024-07-06"}    | ${"2024-08-05"}    | ${"year"}  | ${"P1M"}           | ${"M06L to M06"}
    ${"2024-07-06"}    | ${"2025-07-25"}    | ${"year"}  | ${"P1Y"}           | ${"M06L to M06 of a year without M06L"}
    ${"2024-03-23"}    | ${"2024-03-24"}    | ${"year"}  | ${"P1D"}           | ${"first to second of day 14"}
    ${"2024-02-23"}    | ${"2024-03-24"}    | ${"year"}  | ${"P1M1D"}         | ${"to the second 14"}
    ${"2024-02-13"}    | ${"2024-03-13"}    | ${"month"} | ${"P29D"}          | ${"the wanted day 4 is compared before it moves"}
    ${"2024-12-01"}    | ${"2025-11-20"}    | ${"year"}  | ${"P1Y"}           | ${"second 30 to second 30"}
    ${"2024-12-01"}    | ${"2025-11-19"}    | ${"year"}  | ${"P11M29D"}       | ${"second 30 to first 30"}
    ${"2024-02-10"}    | ${"2024-02-24"}    | ${"weeks"} | ${"P2W"}           | ${"two weeks"}
    ${"2024-02-10"}    | ${"2025-02-28"}    | ${"days"}  | ${"P384D"}         | ${"the days of 2024"}
    ${"2025-02-28"}    | ${"2025-02-28"}    | ${"year"}  | ${"PT0S"}          | ${"equal dates"}
    ${"2000-02-06"}    | ${"2000-03-07"}    | ${"month"} | ${"P1M"}           | ${"M01L to M01"}
    ${"2000-03-07"}    | ${"2000-02-06"}    | ${"month"} | ${"-P1M"}          | ${"M01 back to M01L"}
    ${"1999-02-17"}    | ${"2000-02-06"}    | ${"year"}  | ${"P12M"}          | ${"M01 to the M01L before 2000 M01"}
    ${"2000-02-06"}    | ${"2001-02-24"}    | ${"year"}  | ${"P1Y"}           | ${"M01L to M01 of a year without M01L"}
    ${"2001-02-24"}    | ${"2000-02-06"}    | ${"year"}  | ${"-P1Y1M"}        | ${"back past M01 to M01L"}
    ${"2025-07-25"}    | ${"2024-07-06"}    | ${"year"}  | ${"-P1Y1M"}        | ${"backwards from M06 to M06L"}
    ${"2024-08-05"}    | ${"2024-07-06"}    | ${"year"}  | ${"-P1M"}          | ${"backwards to the leap month"}
    ${"2024-03-13"}    | ${"2024-02-13"}    | ${"month"} | ${"-P29D"}         | ${"backwards over a skipped 4"}
    ${"2024-03-24"}    | ${"2024-02-23"}    | ${"year"}  | ${"-P1M"}          | ${"a second 14 back to a 14"}
    ${"2025-11-19"}    | ${"2024-12-01"}    | ${"year"}  | ${"-P11M29D"}      | ${"first 30 back to a second 30"}
    ${"2025-02-28"}    | ${"2024-02-10"}    | ${"week"}  | ${"-P54W6D"}       | ${"backwards in weeks"}
    ${"1447-01-26"}    | ${"+275760-09-13"} | ${"year"}  | ${"P274292Y6M5D"}  | ${"the whole range"}
    ${"+275760-09-13"} | ${"1447-01-26"}    | ${"year"}  | ${"-P274292Y5M5D"} | ${"the whole range backwards"}
    ${"1447-01-26"}    | ${"+275760-09-13"} | ${"month"} | ${"P3392787M5D"}   | ${"the whole range"}
    ${"+275760-09-13"} | ${"1447-01-26"}    | ${"month"} | ${"-P3392787M5D"}  | ${"the whole range backwards"}
    ${"1447-01-26"}    | ${"+275760-09-13"} | ${"days"}  | ${"P100190997D"}   | ${"the whole range"}
  `(
    "diffs $date1 to $date2 in $unit as $expected ($why)",
    ({ date1, date2, unit, expected }) => {
      expect(diffDateAsDurationInTibetanCalendar(date1, date2, unit)).toBe(
        expected,
      );
    },
  );

  it.each`
    date1                         | date2              | unit         | label
    ${"1447-01-25"}               | ${"2025-03-01"}    | ${"days"}    | ${"a first date before the range"}
    ${"2025-03-01"}               | ${"1447-01-25"}    | ${"months"}  | ${"a second date before the range"}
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
      diffDateAsDurationInTibetanCalendar(date1, date2, unit as never),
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
        const duration = diffDateAsDurationInTibetanCalendar(
          date1,
          date2,
          unit,
        );
        // One leading sign at most, so no difference mixes signs.
        if (
          !/^(PT0S|-?P(\d+[YMD])+)$/.test(duration) ||
          duration.startsWith("-") !== date2 < date1 ||
          addDateInTibetanCalendar(date1, unitsOf(duration)) !== date2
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
        diffDateAsDurationInTibetanCalendar(
          make() as string,
          "2025-03-01",
          "days",
        ),
        kind,
      ).toBe("");
      expect(
        diffDateAsDurationInTibetanCalendar(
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
