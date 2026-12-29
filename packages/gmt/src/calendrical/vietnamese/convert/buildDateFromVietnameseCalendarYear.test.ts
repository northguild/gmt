import { describe, expect, it } from "vitest";
import { buildDateFromVietnameseCalendarYear } from "./buildDateFromVietnameseCalendarYear";

describe("buildDateFromVietnameseCalendarYear", () => {
  it.each`
    year        | monthCode | day   | expected
    ${2026}     | ${"M01"}  | ${1}  | ${"2026-02-17"}
    ${2026}     | ${"M08"}  | ${15} | ${"2026-09-25"}
    ${1985}     | ${"M01"}  | ${1}  | ${"1985-01-21"}
    ${1985}     | ${"M02L"} | ${1}  | ${"1985-03-21"}
    ${1985}     | ${"M02L"} | ${30} | ${"1985-04-19"}
    ${2025}     | ${"M06L"} | ${1}  | ${"2025-07-25"}
    ${1967}     | ${"M12"}  | ${29} | ${"1968-01-28"}
    ${0}        | ${"M01"}  | ${1}  | ${"0000-02-21"}
    ${-271_821} | ${"M03"}  | ${17} | ${"-271821-04-19"}
    ${2102}     | ${"M01"}  | ${1}  | ${"2102-02-17"}
    ${2102}     | ${"M12"}  | ${1}  | ${"2103-01-09"}
    ${2102}     | ${"M12"}  | ${29} | ${"2103-02-06"}
    ${1987}     | ${"M07L"} | ${1}  | ${"1987-08-24"}
    ${2024}     | ${"M01"}  | ${1}  | ${"2024-02-10"}
    ${2020}     | ${"M04L"} | ${1}  | ${"2020-05-23"}
    ${2001}     | ${"M04L"} | ${1}  | ${"2001-05-23"}
  `(
    "builds $year $monthCode $day as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildDateFromVietnameseCalendarYear(year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each`
    year                        | monthCode | day     | why
    ${-271_821}                 | ${"M03"}  | ${16}   | ${"one day before the range"}
    ${2102}                     | ${"M12"}  | ${30}   | ${"one day after the table"}
    ${2103}                     | ${"M01"}  | ${1}    | ${"the year after the table"}
    ${275_760}                  | ${"M07"}  | ${30}   | ${"far after the table"}
    ${2026}                     | ${"M06L"} | ${1}    | ${"2026 has no leap month"}
    ${1984}                     | ${"M10L"} | ${1}    | ${"China's leap month, not Vietnam's"}
    ${1987}                     | ${"M06L"} | ${1}    | ${"1987's leap month is M07L"}
    ${2025}                     | ${"M06L"} | ${30}   | ${"a 29-day month"}
    ${2023}                     | ${"M02L"} | ${30}   | ${"a 29-day month"}
    ${2020}                     | ${"M04L"} | ${30}   | ${"a 29-day month"}
    ${1967}                     | ${"M12"}  | ${30}   | ${"a 29-day month"}
    ${2026}                     | ${"M13"}  | ${1}    | ${"M13 is never valid"}
    ${2026}                     | ${"m01"}  | ${1}    | ${"lowercase"}
    ${2026}                     | ${"M1"}   | ${1}    | ${"one digit"}
    ${2026}                     | ${"M00"}  | ${1}    | ${"month 0"}
    ${2026}                     | ${"M01l"} | ${1}    | ${"lowercase leap marker"}
    ${2026}                     | ${"M01"}  | ${0}    | ${"day 0"}
    ${2026}                     | ${"M01"}  | ${31}   | ${"a 30-day month has no day 31"}
    ${2026}                     | ${"M01"}  | ${1.5}  | ${"fractional day"}
    ${1.5}                      | ${"M01"}  | ${1}    | ${"fractional year"}
    ${Number.NaN}               | ${"M01"}  | ${1}    | ${"NaN year"}
    ${Number.POSITIVE_INFINITY} | ${"M01"}  | ${1}    | ${"infinite year"}
    ${1e9}                      | ${"M01"}  | ${1}    | ${"a huge year"}
    ${2026}                     | ${1}      | ${1}    | ${"month code not a string"}
    ${2026}                     | ${"M01"}  | ${"1"}  | ${"string day"}
    ${2026}                     | ${"M01"}  | ${null} | ${"null day"}
  `(
    "returns '' for $year $monthCode $day ($why)",
    ({ year, monthCode, day }) => {
      expect(
        buildDateFromVietnameseCalendarYear(
          year as never,
          monthCode as never,
          day as never,
        ),
      ).toBe("");
    },
  );
});
