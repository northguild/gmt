import { describe, expect, it } from "vitest";
import { buildDateFromArmenianCalendarYear } from "./buildDateFromArmenianCalendarYear";

describe("buildDateFromArmenianCalendarYear", () => {
  it.each`
    year       | monthCode | day   | expected
    ${1476}    | ${"M06"}  | ${1}  | ${"2026-12-18"}
    ${1476}    | ${"M13"}  | ${5}  | ${"2027-07-20"}
    ${1476}    | ${"M13"}  | ${1}  | ${"2027-07-16"}
    ${1477}    | ${"M01"}  | ${1}  | ${"2027-07-21"}
    ${1}       | ${"M01"}  | ${1}  | ${"0552-07-13"}
    ${0}       | ${"M13"}  | ${5}  | ${"0552-07-12"}
    ${-1}      | ${"M01"}  | ${1}  | ${"0550-07-14"}
    ${-272554} | ${"M10"}  | ${25} | ${"-271821-04-19"}
    ${275392}  | ${"M01"}  | ${6}  | ${"+275760-09-13"}
  `(
    "builds $year $monthCode $day as $expected",
    ({ year, monthCode, day, expected }) => {
      expect(buildDateFromArmenianCalendarYear(year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each`
    year                       | monthCode | day    | why
    ${-272554}                 | ${"M10"}  | ${24}  | ${"one day before the range"}
    ${275392}                  | ${"M01"}  | ${7}   | ${"one day after the range"}
    ${1476}                    | ${"M13"}  | ${6}   | ${"month 13 has 5 days"}
    ${1476}                    | ${"M01"}  | ${31}  | ${"a 30-day month has no day 31"}
    ${1476}                    | ${"M01"}  | ${0}   | ${"day 0"}
    ${1476}                    | ${"M14"}  | ${1}   | ${"no month 14"}
    ${1476}                    | ${"M00"}  | ${1}   | ${"month 0"}
    ${1476}                    | ${"M05L"} | ${1}   | ${"no leap month"}
    ${1476}                    | ${"m05"}  | ${1}   | ${"lowercase"}
    ${1476}                    | ${"M5"}   | ${1}   | ${"one digit"}
    ${1476.5}                  | ${"M01"}  | ${1}   | ${"fractional year"}
    ${Number.NaN}              | ${"M01"}  | ${1}   | ${"NaN year"}
    ${"1476"}                  | ${"M01"}  | ${1}   | ${"string year"}
    ${1476}                    | ${"M01"}  | ${1.5} | ${"fractional day"}
    ${1476}                    | ${1}      | ${1}   | ${"month code not a string"}
    ${Number.MAX_SAFE_INTEGER} | ${"M01"}  | ${1}   | ${"a huge year"}
  `(
    "returns '' for $year $monthCode $day ($why)",
    ({ year, monthCode, day }) => {
      expect(
        buildDateFromArmenianCalendarYear(
          year as never,
          monthCode as never,
          day as never,
        ),
      ).toBe("");
    },
  );
});
