import { describe, expect, it } from "vitest";
import { julianRows } from "../../../test/computedCalendar/julianRows";
import { buildDateFromJulianCalendarYear } from "./buildDateFromJulianCalendarYear";

describe("buildDateFromJulianCalendarYear", () => {
  it.each`
    year       | monthCode | day   | expected
    ${2023}    | ${"M12"}  | ${25} | ${"2024-01-07"}
    ${1900}    | ${"M02"}  | ${29} | ${"1900-03-13"}
    ${1582}    | ${"M10"}  | ${5}  | ${"1582-10-15"}
    ${0}       | ${"M02"}  | ${29} | ${"0000-02-27"}
    ${-4712}   | ${"M01"}  | ${1}  | ${"-004713-11-24"}
    ${-271816} | ${"M11"}  | ${19} | ${"-271821-04-19"}
    ${275755}  | ${"M01"}  | ${17} | ${"+275760-09-13"}
    ${100}     | ${"M02"}  | ${29} | ${"0100-02-27"}
    ${2100}    | ${"M02"}  | ${29} | ${"2100-03-14"}
    ${-4}      | ${"M02"}  | ${29} | ${"-000004-02-27"}
    ${2024}    | ${"M12"}  | ${31} | ${"2025-01-13"}
    ${1}       | ${"M01"}  | ${1}  | ${"0000-12-30"}
    ${0}       | ${"M01"}  | ${1}  | ${"-000001-12-30"}
    ${-0}      | ${"M01"}  | ${1}  | ${"-000001-12-30"}
  `(
    "builds $year $monthCode $day as $expected",
    ({ year, monthCode, day, expected }) => {
      expect(buildDateFromJulianCalendarYear(year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each(julianRows)("rebuilds $iso from its oracle row", (row) => {
    expect(
      buildDateFromJulianCalendarYear(
        row.fields.year,
        row.fields.monthCode,
        row.fields.day,
      ),
    ).toBe(row.iso);
  });

  it.each`
    year                       | monthCode    | day           | why
    ${1901}                    | ${"M02"}     | ${29}         | ${"1901 is not a leap year"}
    ${2024}                    | ${"M04"}     | ${31}         | ${"April has 30 days"}
    ${-271816}                 | ${"M11"}     | ${18}         | ${"one day before Temporal's first date"}
    ${275755}                  | ${"M01"}     | ${18}         | ${"one day after Temporal's last date"}
    ${1e9}                     | ${"M01"}     | ${1}          | ${"far outside the range"}
    ${Number.MAX_SAFE_INTEGER} | ${"M01"}     | ${1}          | ${"far outside the range"}
    ${2024}                    | ${"M01"}     | ${0}          | ${"day 0"}
    ${2024}                    | ${"M01"}     | ${-1}         | ${"negative day"}
    ${2024}                    | ${"M00"}     | ${1}          | ${"month 0"}
    ${2024}                    | ${"M13"}     | ${1}          | ${"no thirteenth month"}
    ${2024}                    | ${"M02L"}    | ${1}          | ${"no leap month"}
    ${2024}                    | ${"m02"}     | ${1}          | ${"lowercase"}
    ${2024}                    | ${"M2"}      | ${1}          | ${"one digit"}
    ${2024}                    | ${"2"}       | ${1}          | ${"a number string"}
    ${2024.5}                  | ${"M01"}     | ${1}          | ${"fractional year"}
    ${"2024"}                  | ${"M01"}     | ${1}          | ${"string year"}
    ${Number.NaN}              | ${"M01"}     | ${1}          | ${"NaN year"}
    ${Infinity}                | ${"M01"}     | ${1}          | ${"infinite year"}
    ${2024}                    | ${"M01"}     | ${1.5}        | ${"fractional day"}
    ${2024}                    | ${1}         | ${1}          | ${"month code not a string"}
    ${1}                       | ${"M02"}     | ${29}         | ${"year 1 is not a leap year"}
    ${-1}                      | ${"M02"}     | ${29}         | ${"2 BCE is not a leap year"}
    ${2024}                    | ${"M02"}     | ${30}         | ${"February never has 30 days"}
    ${2024}                    | ${"M01"}     | ${32}         | ${"day 32"}
    ${2024}                    | ${"M01 "}    | ${1}          | ${"trailing space"}
    ${2024}                    | ${"M01"}     | ${"1"}        | ${"string day"}
    ${2024}                    | ${"M01"}     | ${Number.NaN} | ${"NaN day"}
    ${2024}                    | ${undefined} | ${1}          | ${"month code undefined"}
    ${2024}                    | ${"M01"}     | ${undefined}  | ${"day undefined"}
    ${undefined}               | ${"M01"}     | ${1}          | ${"year undefined"}
    ${-Infinity}               | ${"M01"}     | ${1}          | ${"negative infinite year"}
  `(
    "returns '' for $year $monthCode $day ($why)",
    ({ year, monthCode, day }) => {
      expect(buildDateFromJulianCalendarYear(year, monthCode, day)).toBe("");
    },
  );
});
