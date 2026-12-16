import { describe, expect, it } from "vitest";
import { julianOracleCore } from "../../test/computedCalendar/julianCore";
import { julianRows } from "../../test/computedCalendar/julianRows";
import { describeCalendarOracle } from "../../test/computedCalendar/oracle";
import { MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import {
  JULIAN_CALENDAR,
  isJulianLeapYear,
  julianDaysInMonth,
  julianEpochDayOf,
  julianFieldsAt,
} from "./julian";

describeCalendarOracle("julian", { ...julianOracleCore, rows: julianRows });

describe("Julian core anchors", () => {
  it("reads epoch day 0 as Julian 1969 M12 19 and back", () => {
    expect(julianFieldsAt(0)).toMatchObject({
      year: 1969,
      month: 12,
      monthCode: "M12",
      day: 19,
    });
    expect(julianEpochDayOf(1969, 12, 19)).toBe(0);
  });

  it("reads -719470 as Julian 0 M03 1", () => {
    expect(julianFieldsAt(-719470)).toMatchObject({
      year: 0,
      monthCode: "M03",
      day: 1,
    });
  });

  it("reads -719471 as Julian 0 M02 29", () => {
    expect(julianFieldsAt(-719471)).toMatchObject({
      year: 0,
      monthCode: "M02",
      day: 29,
    });
  });
});

describe("Julian leap years", () => {
  it.each`
    year     | leap
    ${1900}  | ${true}
    ${2100}  | ${true}
    ${0}     | ${true}
    ${-4}    | ${true}
    ${-4712} | ${true}
    ${1700}  | ${true}
    ${2023}  | ${false}
    ${-1}    | ${false}
    ${-3}    | ${false}
    ${1}     | ${false}
  `("isJulianLeapYear($year) is $leap", ({ year, leap }) => {
    expect(isJulianLeapYear(year)).toBe(leap);
    expect(julianFieldsAt(julianEpochDayOf(year, 12, 31)).daysInYear).toBe(
      leap ? 366 : 365,
    );
  });

  it("gives February 29 days in 1900 and 28 in 2023", () => {
    expect(julianDaysInMonth(1900, 2)).toBe(29);
    expect(julianDaysInMonth(2023, 2)).toBe(28);
  });
});

describe("Julian dayOfYear", () => {
  it.each`
    year    | month | day   | expected
    ${2024} | ${12} | ${31} | ${366}
    ${2023} | ${12} | ${31} | ${365}
    ${2024} | ${3}  | ${1}  | ${61}
    ${0}    | ${1}  | ${1}  | ${1}
  `(
    "$year M$month day $day is day $expected of the year",
    ({ year, month, day, expected }) => {
      expect(julianFieldsAt(julianEpochDayOf(year, month, day)).dayOfYear).toBe(
        expected,
      );
    },
  );
});

describe("Julian contract members", () => {
  it.each`
    year    | month  | expectedYear | expectedMonth
    ${2023} | ${13}  | ${2024}      | ${1}
    ${2024} | ${0}   | ${2023}      | ${12}
    ${0}    | ${-11} | ${-1}        | ${1}
  `(
    "balanceMonth($year, $month) is ($expectedYear, $expectedMonth)",
    ({ year, month, expectedYear, expectedMonth }) => {
      expect(JULIAN_CALENDAR.balanceMonth(year, month)).toEqual({
        year: expectedYear,
        month: expectedMonth,
      });
    },
  );

  it("counts months between two months, both directions", () => {
    expect(JULIAN_CALENDAR.monthsBetween(2023, 12, 2024, 2)).toBe(2);
    expect(JULIAN_CALENDAR.monthsBetween(2024, 2, 2023, 12)).toBe(-2);
  });

  it.each`
    code      | overflow
    ${"M02L"} | ${"constrain"}
    ${"M02L"} | ${"reject"}
    ${"M13"}  | ${"constrain"}
    ${"M13"}  | ${"reject"}
  `(
    "ordinalOfMonthCode '$code' throws under $overflow",
    ({ code, overflow }) => {
      expect(() =>
        JULIAN_CALENDAR.ordinalOfMonthCode(2024, code, overflow),
      ).toThrow(RangeError);
    },
  );

  it("maps M01 to 1 and M12 to 12", () => {
    expect(JULIAN_CALENDAR.ordinalOfMonthCode(2024, "M01", "reject")).toBe(1);
    expect(JULIAN_CALENDAR.ordinalOfMonthCode(2024, "M12", "reject")).toBe(12);
  });
});

describe("Julian core division", () => {
  it("steps one day at a time across two 4-year cycles around 0 M02 29", () => {
    const centre = -719_471;
    for (let e = centre - 1461; e <= centre + 1461; e++) {
      expect(julianEpochDayOf(...ymd(e))).toBe(e);
    }
  });
});

describe("Julian core successor walk", () => {
  it("makes each day's fields the previous day's plus one across two 4-year cycles", () => {
    let previous = julianFieldsAt(-719_471 - 1461);
    for (let e = -719_471 - 1460; e <= -719_471 + 1461; e++) {
      const next = julianFieldsAt(e);
      const sameMonth =
        next.year === previous.year && next.month === previous.month;
      const ok = sameMonth
        ? next.day === previous.day + 1
        : next.day === 1 &&
          previous.day === previous.daysInMonth &&
          (next.year === previous.year
            ? next.month === previous.month + 1
            : previous.month === 12 &&
              next.month === 1 &&
              next.year === previous.year + 1);
      expect(ok).toBe(true);
      previous = next;
    }
  });
});

describe("Julian core range", () => {
  it.each`
    epochDay
    ${MIN_EPOCH_DAY - 1}
    ${MAX_EPOCH_DAY + 1}
  `("julianFieldsAt($epochDay) throws RangeError", ({ epochDay }) => {
    expect(() => julianFieldsAt(epochDay)).toThrow(RangeError);
  });

  it.each`
    epochDay
    ${MIN_EPOCH_DAY}
    ${MAX_EPOCH_DAY}
  `("julianFieldsAt($epochDay) reads the range end", ({ epochDay }) => {
    expect(julianFieldsAt(epochDay).day).toBeGreaterThan(0);
  });
});

function ymd(e: number): [number, number, number] {
  const f = julianFieldsAt(e);

  return [f.year, f.month, f.day];
}
