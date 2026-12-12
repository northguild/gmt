import { describe, expect, it } from "vitest";
import { JULIAN_CALENDAR } from "./julian";
import {
  balanceJulianFamilyMonth,
  buildJulianFamilyDateFromEra,
  buildJulianFamilyDateFromYear,
  julianFamilyMonthsBetween,
  ordinalOfJulianFamilyMonthCode,
  readJulianFamilyDate,
} from "./julianFamily";

describe("balanceJulianFamilyMonth", () => {
  it.each`
    year    | month  | expectedYear | expectedMonth
    ${2024} | ${1}   | ${2024}      | ${1}
    ${2024} | ${12}  | ${2024}      | ${12}
    ${2024} | ${13}  | ${2025}      | ${1}
    ${2024} | ${0}   | ${2023}      | ${12}
    ${2024} | ${-11} | ${2023}      | ${1}
    ${2024} | ${25}  | ${2026}      | ${1}
    ${0}    | ${0}   | ${-1}        | ${12}
    ${-1}   | ${14}  | ${0}         | ${2}
  `(
    "balances $year month $month to $expectedYear month $expectedMonth",
    ({ year, month, expectedYear, expectedMonth }) => {
      expect(balanceJulianFamilyMonth(year, month)).toEqual({
        year: expectedYear,
        month: expectedMonth,
      });
    },
  );
});

describe("julianFamilyMonthsBetween", () => {
  it.each`
    year0   | month0 | year1   | month1 | expected
    ${2024} | ${1}   | ${2024} | ${1}   | ${0}
    ${2024} | ${1}   | ${2025} | ${1}   | ${12}
    ${2024} | ${12}  | ${2025} | ${1}   | ${1}
    ${2025} | ${1}   | ${2024} | ${12}  | ${-1}
    ${-1}   | ${12}  | ${0}    | ${1}   | ${1}
  `(
    "counts $expected months from $year0-$month0 to $year1-$month1",
    ({ year0, month0, year1, month1, expected }) => {
      expect(julianFamilyMonthsBetween(year0, month0, year1, month1)).toBe(
        expected,
      );
    },
  );
});

describe("ordinalOfJulianFamilyMonthCode", () => {
  it.each`
    monthCode | expected
    ${"M01"}  | ${1}
    ${"M09"}  | ${9}
    ${"M12"}  | ${12}
  `("reads $monthCode as month $expected", ({ monthCode, expected }) => {
    expect(ordinalOfJulianFamilyMonthCode("Julian", monthCode)).toBe(expected);
  });

  it.each`
    monthCode
    ${"M00"}
    ${"M13"}
    ${"M02L"}
    ${"m02"}
    ${"M2"}
    ${""}
  `(
    "throws a RangeError naming the calendar for '$monthCode'",
    ({ monthCode }) => {
      expect(() => ordinalOfJulianFamilyMonthCode("Julian", monthCode)).toThrow(
        RangeError,
      );
      expect(() => ordinalOfJulianFamilyMonthCode("Julian", monthCode)).toThrow(
        /Julian/,
      );
    },
  );
});

describe("buildJulianFamilyDateFromYear and Era", () => {
  it("builds the same date from a year and from its era", () => {
    expect(
      buildJulianFamilyDateFromYear(JULIAN_CALENDAR, 2023, "M12", 25),
    ).toBe("2024-01-07");
    expect(
      buildJulianFamilyDateFromEra(JULIAN_CALENDAR, "ce", 2023, "M12", 25),
    ).toBe("2024-01-07");
  });

  it("round-trips a read date through the builder", () => {
    const read = readJulianFamilyDate(JULIAN_CALENDAR, "1900-03-13");

    expect(read).not.toBeNull();
    expect(
      buildJulianFamilyDateFromEra(
        JULIAN_CALENDAR,
        read?.era,
        read?.eraYear,
        read?.monthCode,
        read?.day,
      ),
    ).toBe("1900-03-13");
  });

  it("returns null from readJulianFamilyDate for an invalid date", () => {
    expect(readJulianFamilyDate(JULIAN_CALENDAR, "2024-02-30")).toBeNull();
  });
});
