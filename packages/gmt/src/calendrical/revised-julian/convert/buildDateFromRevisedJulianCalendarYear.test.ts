import { describe, expect, it } from "vitest";
import { revisedJulianRows } from "../../../test/computedCalendar/revisedJulianRows";
import { buildDateFromRevisedJulianCalendarYear } from "./buildDateFromRevisedJulianCalendarYear";

describe("buildDateFromRevisedJulianCalendarYear", () => {
  it.each`
    year       | monthCode | day   | expected
    ${2900}    | ${"M02"}  | ${29} | ${"2900-02-28"}
    ${3300}    | ${"M02"}  | ${29} | ${"3300-02-28"}
    ${2000}    | ${"M02"}  | ${29} | ${"2000-02-29"}
    ${2400}    | ${"M02"}  | ${29} | ${"2400-02-29"}
    ${1500}    | ${"M02"}  | ${29} | ${"1500-03-01"}
    ${1923}    | ${"M10"}  | ${14} | ${"1923-10-14"}
    ${-271821} | ${"M02"}  | ${2}  | ${"-271821-04-19"}
    ${275760}  | ${"M11"}  | ${28} | ${"+275760-09-13"}
  `(
    "builds $year $monthCode $day as $expected",
    ({ year, monthCode, day, expected }) => {
      expect(buildDateFromRevisedJulianCalendarYear(year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each`
    year       | monthCode | day   | why
    ${2800}    | ${"M02"}  | ${29} | ${"2800 is not a leap year"}
    ${1600}    | ${"M02"}  | ${29} | ${"1600 is not a leap year"}
    ${2100}    | ${"M02"}  | ${29} | ${"2100 is not a leap year"}
    ${0}       | ${"M02"}  | ${29} | ${"year 0 is not a leap year"}
    ${-271821} | ${"M02"}  | ${1}  | ${"before the first date"}
    ${275760}  | ${"M11"}  | ${29} | ${"after the last date"}
    ${2024}    | ${"M13"}  | ${1}  | ${"no thirteenth month"}
    ${2024}    | ${"M02L"} | ${1}  | ${"no leap month"}
    ${2024.5}  | ${"M01"}  | ${1}  | ${"fractional year"}
  `(
    "returns '' for $year $monthCode $day ($why)",
    ({ year, monthCode, day }) => {
      expect(buildDateFromRevisedJulianCalendarYear(year, monthCode, day)).toBe(
        "",
      );
    },
  );

  it.each(revisedJulianRows)("builds $iso from the oracle row", (row) => {
    expect(
      buildDateFromRevisedJulianCalendarYear(
        row.fields.year,
        row.fields.monthCode,
        row.fields.day,
      ),
    ).toBe(row.iso);
  });
});
