import { describe, expect, it } from "vitest";
import { julianRows } from "../../../test/computedCalendar/julianRows";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToJulianCalendar } from "./convertDateToJulianCalendar";

describe("convertDateToJulianCalendar", () => {
  it("reads 2024-01-07 as Julian 2023-12-25", () => {
    expect(convertDateToJulianCalendar("2024-01-07")).toEqual({
      era: "ce",
      eraYear: 2023,
      year: 2023,
      month: 12,
      monthCode: "M12",
      day: 25,
      dayOfYear: 359,
      daysInMonth: 31,
      daysInYear: 365,
      monthsInYear: 12,
      inLeapYear: false,
    });
  });

  it("reads 1900-03-13 as Julian 1900-02-29, a leap day the Gregorian calendar lacks", () => {
    expect(convertDateToJulianCalendar("1900-03-13")).toEqual({
      era: "ce",
      eraYear: 1900,
      year: 1900,
      month: 2,
      monthCode: "M02",
      day: 29,
      dayOfYear: 60,
      daysInMonth: 29,
      daysInYear: 366,
      monthsInYear: 12,
      inLeapYear: true,
    });
  });

  it("reads 0000-12-29 as the last day of 1 BCE", () => {
    expect(convertDateToJulianCalendar("0000-12-29")).toEqual({
      era: "bce",
      eraYear: 1,
      year: 0,
      month: 12,
      monthCode: "M12",
      day: 31,
      dayOfYear: 366,
      daysInMonth: 31,
      daysInYear: 366,
      monthsInYear: 12,
      inLeapYear: true,
    });
  });

  it.each`
    iso                | era      | eraYear   | year       | monthCode | day   | dayOfYear
    ${"1582-10-14"}    | ${"ce"}  | ${1582}   | ${1582}    | ${"M10"}  | ${4}  | ${277}
    ${"0000-12-30"}    | ${"ce"}  | ${1}      | ${1}       | ${"M01"}  | ${1}  | ${1}
    ${"-004713-11-24"} | ${"bce"} | ${4713}   | ${-4712}   | ${"M01"}  | ${1}  | ${1}
    ${"-271821-04-19"} | ${"bce"} | ${271817} | ${-271816} | ${"M11"}  | ${19} | ${324}
    ${"+275760-09-13"} | ${"ce"}  | ${275755} | ${275755}  | ${"M01"}  | ${17} | ${17}
  `(
    "reads $iso as $era $eraYear $monthCode $day",
    ({ iso, era, eraYear, year, monthCode, day, dayOfYear }) => {
      expect(convertDateToJulianCalendar(iso)).toMatchObject({
        era,
        eraYear,
        year,
        monthCode,
        day,
        dayOfYear,
        month: Number(monthCode.slice(1)),
      });
    },
  );

  // Julian leap years follow "every fourth year" with no century exception (Intl era/monthCode §4.1.18);
  // the ISO dates are Meeus 1998 formula 7.1 (B = 0) results, checked with a plain Temporal add.
  it.each`
    iso                | era      | eraYear | year    | monthCode | day   | dayOfYear | daysInMonth | daysInYear | inLeapYear
    ${"0100-02-27"}    | ${"ce"}  | ${100}  | ${100}  | ${"M02"}  | ${29} | ${60}     | ${29}       | ${366}     | ${true}
    ${"2100-03-14"}    | ${"ce"}  | ${2100} | ${2100} | ${"M02"}  | ${29} | ${60}     | ${29}       | ${366}     | ${true}
    ${"2025-01-13"}    | ${"ce"}  | ${2024} | ${2024} | ${"M12"}  | ${31} | ${366}    | ${31}       | ${366}     | ${true}
    ${"2024-02-13"}    | ${"ce"}  | ${2024} | ${2024} | ${"M01"}  | ${31} | ${31}     | ${31}       | ${366}     | ${true}
    ${"-000004-02-27"} | ${"bce"} | ${5}    | ${-4}   | ${"M02"}  | ${29} | ${60}     | ${29}       | ${366}     | ${true}
    ${"-000001-12-29"} | ${"bce"} | ${2}    | ${-1}   | ${"M12"}  | ${31} | ${365}    | ${31}       | ${365}     | ${false}
    ${"-000001-12-30"} | ${"bce"} | ${1}    | ${0}    | ${"M01"}  | ${1}  | ${1}      | ${31}       | ${366}     | ${true}
  `(
    "reads $iso with every field of $year $monthCode $day",
    ({ iso, ...expected }) => {
      expect(convertDateToJulianCalendar(iso)).toMatchObject({
        ...expected,
        month: Number(expected.monthCode.slice(1)),
      });
    },
  );

  it.each(julianRows)("reads $iso as the oracle row says", (row) => {
    expect(convertDateToJulianCalendar(row.iso)).toMatchObject({
      year: row.fields.year,
      monthCode: row.fields.monthCode,
      day: row.fields.day,
    });
  });

  it.each`
    value
    ${"2024-02-30"}
    ${"2024-01-07T00:00"}
    ${"2024-01-07[u-ca=gregory]"}
    ${"20240107"}
    ${""}
    ${" 2024-01-07"}
    ${"2024-01-07Z"}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToJulianCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToJulianCalendar(make() as never), kind).toBeNull();
    }
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToJulianCalendar("2024-01-07")).not.toBe(
      convertDateToJulianCalendar("2024-01-07"),
    );
  });
});
