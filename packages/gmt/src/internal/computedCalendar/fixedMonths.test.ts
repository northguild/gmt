import { describe, expect, it } from "vitest";
import { balanceFixedMonth, fixedMonthsBetween } from "./fixedMonths";

describe("balanceFixedMonth", () => {
  it.each`
    monthsInYear | year    | month  | expectedYear | expectedMonth
    ${12}        | ${2024} | ${1}   | ${2024}      | ${1}
    ${12}        | ${2024} | ${12}  | ${2024}      | ${12}
    ${12}        | ${2024} | ${13}  | ${2025}      | ${1}
    ${12}        | ${2024} | ${0}   | ${2023}      | ${12}
    ${12}        | ${2024} | ${-11} | ${2023}      | ${1}
    ${13}        | ${1476} | ${13}  | ${1476}      | ${13}
    ${13}        | ${1476} | ${14}  | ${1477}      | ${1}
    ${13}        | ${1476} | ${0}   | ${1475}      | ${13}
    ${20}        | ${183}  | ${20}  | ${183}       | ${20}
    ${20}        | ${183}  | ${21}  | ${184}       | ${1}
    ${20}        | ${183}  | ${0}   | ${182}       | ${20}
    ${20}        | ${183}  | ${-19} | ${182}       | ${1}
    ${20}        | ${183}  | ${41}  | ${185}       | ${1}
    ${20}        | ${0}    | ${0}   | ${-1}        | ${20}
  `(
    "balances month $month of year $year in a $monthsInYear-month year to $expectedYear month $expectedMonth",
    ({ monthsInYear, year, month, expectedYear, expectedMonth }) => {
      expect(balanceFixedMonth(monthsInYear, year, month)).toEqual({
        year: expectedYear,
        month: expectedMonth,
      });
    },
  );
});

describe("fixedMonthsBetween", () => {
  it.each`
    monthsInYear | year0   | month0 | year1   | month1 | expected
    ${12}        | ${2023} | ${12}  | ${2024} | ${2}   | ${2}
    ${12}        | ${2024} | ${2}   | ${2023} | ${12}  | ${-2}
    ${13}        | ${1475} | ${13}  | ${1476} | ${1}   | ${1}
    ${13}        | ${1475} | ${1}   | ${1476} | ${1}   | ${13}
    ${20}        | ${182}  | ${20}  | ${183}  | ${1}   | ${1}
    ${20}        | ${183}  | ${1}   | ${182}  | ${20}  | ${-1}
    ${20}        | ${183}  | ${1}   | ${184}  | ${1}   | ${20}
    ${20}        | ${183}  | ${5}   | ${183}  | ${5}   | ${0}
  `(
    "counts $expected months from $year0 month $month0 to $year1 month $month1 with $monthsInYear a year",
    ({ monthsInYear, year0, month0, year1, month1, expected }) => {
      expect(
        fixedMonthsBetween(monthsInYear, year0, month0, year1, month1),
      ).toBe(expected);
    },
  );
});
