import { describe, expect, it } from "vitest";
import { revisedJulianRows } from "../../../test/computedCalendar/revisedJulianRows";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToJulianCalendar } from "../../julian/convert/convertDateToJulianCalendar";
import { convertDateToRevisedJulianCalendar } from "./convertDateToRevisedJulianCalendar";

describe("convertDateToRevisedJulianCalendar", () => {
  it("reads 2024-12-25 as Revised Julian 2024-12-25 in a leap year", () => {
    expect(convertDateToRevisedJulianCalendar("2024-12-25")).toEqual({
      era: "ce",
      eraYear: 2024,
      year: 2024,
      month: 12,
      monthCode: "M12",
      day: 25,
      dayOfYear: 360,
      daysInMonth: 31,
      daysInYear: 366,
      monthsInYear: 12,
      inLeapYear: true,
    });
  });

  it.each`
    iso                | era      | eraYear   | year       | monthCode | day   | dayOfYear | daysInMonth | daysInYear | inLeapYear
    ${"2800-02-29"}    | ${"ce"}  | ${2800}   | ${2800}    | ${"M03"}  | ${1}  | ${60}     | ${31}       | ${365}     | ${false}
    ${"2900-02-28"}    | ${"ce"}  | ${2900}   | ${2900}    | ${"M02"}  | ${29} | ${60}     | ${29}       | ${366}     | ${true}
    ${"1600-02-29"}    | ${"ce"}  | ${1600}   | ${1600}    | ${"M02"}  | ${28} | ${59}     | ${28}       | ${365}     | ${false}
    ${"1500-03-01"}    | ${"ce"}  | ${1500}   | ${1500}    | ${"M02"}  | ${29} | ${60}     | ${29}       | ${366}     | ${true}
    ${"1923-10-14"}    | ${"ce"}  | ${1923}   | ${1923}    | ${"M10"}  | ${14} | ${287}    | ${31}       | ${365}     | ${false}
    ${"0000-01-01"}    | ${"bce"} | ${2}      | ${-1}      | ${"M12"}  | ${31} | ${365}    | ${31}       | ${365}     | ${false}
    ${"-271821-04-19"} | ${"bce"} | ${271822} | ${-271821} | ${"M02"}  | ${2}  | ${33}     | ${28}       | ${365}     | ${false}
    ${"+275760-09-13"} | ${"ce"}  | ${275760} | ${275760}  | ${"M11"}  | ${28} | ${333}    | ${30}       | ${366}     | ${true}
  `(
    "reads $iso as $era $eraYear $monthCode $day",
    ({ iso, monthCode, ...rest }) => {
      expect(convertDateToRevisedJulianCalendar(iso)).toMatchObject({
        monthCode,
        month: Number(monthCode.slice(1)),
        ...rest,
      });
    },
  );

  it("reads 1923-10-14 as month 10 day 14 where the Julian calendar says day 1", () => {
    expect(convertDateToRevisedJulianCalendar("1923-10-14")).toMatchObject({
      monthCode: "M10",
      day: 14,
    });
    expect(convertDateToJulianCalendar("1923-10-14")).toMatchObject({
      monthCode: "M10",
      day: 1,
    });
  });

  it.each(revisedJulianRows)("reads $iso as the oracle row says", (row) => {
    expect(convertDateToRevisedJulianCalendar(row.iso)).toMatchObject({
      year: row.fields.year,
      monthCode: row.fields.monthCode,
      day: row.fields.day,
    });
  });

  it.each`
    value
    ${"2024-02-30"}
    ${"2024-12-25T00:00"}
    ${"2024-12-25[u-ca=gregory]"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToRevisedJulianCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToRevisedJulianCalendar(make() as never),
        kind,
      ).toBeNull();
    }
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToRevisedJulianCalendar("2024-12-25")).not.toBe(
      convertDateToRevisedJulianCalendar("2024-12-25"),
    );
  });
});
