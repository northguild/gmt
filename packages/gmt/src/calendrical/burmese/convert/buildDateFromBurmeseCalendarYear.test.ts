import { describe, expect, it } from "vitest";
import { buildDateFromBurmeseCalendarYear } from "./buildDateFromBurmeseCalendarYear";

describe("buildDateFromBurmeseCalendarYear", () => {
  it.each`
    year    | monthCode | day   | expected
    ${1388} | ${"M09"}  | ${12} | ${"2026-12-21"}
    ${1386} | ${"M01"}  | ${8}  | ${"2024-04-16"}
    ${1377} | ${"M03L"} | ${15} | ${"2015-07-01"}
    ${1388} | ${"M03"}  | ${30} | ${"2026-06-14"}
    ${1217} | ${"M01"}  | ${29} | ${"1855-04-15"}
  `(
    "builds $year $monthCode $day as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildDateFromBurmeseCalendarYear(year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each`
    year                        | monthCode | day     | why
    ${1386}                     | ${"M03"}  | ${30}   | ${"Nayon has 30 days only in a big watat year"}
    ${1386}                     | ${"M03L"} | ${1}    | ${"1386 is a common year"}
    ${1217}                     | ${"M01"}  | ${28}   | ${"the day before the first day"}
    ${1216}                     | ${"M12"}  | ${1}    | ${"a year below 1217"}
    ${0}                        | ${"M01"}  | ${3}    | ${"far below the range"}
    ${1e9}                      | ${"M01"}  | ${1}    | ${"a huge year"}
    ${300_000}                  | ${"M01"}  | ${1}    | ${"a year past the upper end"}
    ${275_110}                  | ${"M12"}  | ${29}   | ${"after +275760-09-13, inside the last lunar year"}
    ${1388}                     | ${"M13"}  | ${1}    | ${"M13 is never valid"}
    ${1388}                     | ${"M00"}  | ${1}    | ${"month 0"}
    ${1388}                     | ${"M04L"} | ${1}    | ${"only M03L is intercalary"}
    ${1388}                     | ${"m01"}  | ${1}    | ${"lowercase"}
    ${1388}                     | ${"M1"}   | ${1}    | ${"one digit"}
    ${1388}                     | ${1}      | ${1}    | ${"month code not a string"}
    ${1388}                     | ${"M01"}  | ${0}    | ${"day 0"}
    ${1388}                     | ${"M01"}  | ${31}   | ${"day 31"}
    ${1388}                     | ${"M01"}  | ${30}   | ${"M01 has 29 days"}
    ${1388}                     | ${"M01"}  | ${1.5}  | ${"fractional day"}
    ${1388}                     | ${"M01"}  | ${"1"}  | ${"string day"}
    ${1388}                     | ${"M01"}  | ${null} | ${"null day"}
    ${1.5}                      | ${"M01"}  | ${1}    | ${"fractional year"}
    ${Number.NaN}               | ${"M01"}  | ${1}    | ${"NaN year"}
    ${Number.POSITIVE_INFINITY} | ${"M01"}  | ${1}    | ${"infinite year"}
    ${"1388"}                   | ${"M01"}  | ${1}    | ${"string year"}
  `(
    "returns '' for $year $monthCode $day ($why)",
    ({ year, monthCode, day }) => {
      expect(
        buildDateFromBurmeseCalendarYear(
          year as never,
          monthCode as never,
          day as never,
        ),
      ).toBe("");
    },
  );

  it("returns '' and does not throw for hostile values", () => {
    const hostile: unknown[] = [
      null,
      undefined,
      {},
      Symbol("x"),
      {
        get valueOf() {
          throw new Error("boom");
        },
      },
    ];
    for (const value of hostile) {
      expect(
        buildDateFromBurmeseCalendarYear(
          value as never,
          value as never,
          value as never,
        ),
      ).toBe("");
    }
  });
});
