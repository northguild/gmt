import { buildComputedDate } from "./buildDate";
import { describe, expect, it } from "vitest";
import { armenianOracleCore } from "../../test/computedCalendar/armenianCore";
import { armenianRows } from "../../test/computedCalendar/armenianRows";
import { describeCalendarOracle } from "../../test/computedCalendar/oracle";
import { MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import {
  ARMENIAN_CALENDAR,
  ARMENIAN_EPOCH_DAY,
  armenianDaysInMonth,
  armenianEpochDayOf,
  armenianFieldsAt,
  readArmenianDate,
} from "./armenian";

describeCalendarOracle("armenian", {
  ...armenianOracleCore,
  rows: armenianRows,
});

describe("Armenian core anchors", () => {
  it("reads the epoch day as 1 M01 1, day 1 of the year", () => {
    expect(armenianFieldsAt(-517_720)).toMatchObject({
      year: 1,
      month: 1,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
      daysInMonth: 30,
      daysInYear: 365,
      monthsInYear: 13,
      inLeapYear: false,
    });
    expect(ARMENIAN_EPOCH_DAY).toBe(-517_720);
  });

  it("reads the day before the epoch as 0 M13 5, day 365 of a 5-day month", () => {
    expect(armenianFieldsAt(-517_721)).toMatchObject({
      year: 0,
      month: 13,
      monthCode: "M13",
      day: 5,
      dayOfYear: 365,
      daysInMonth: 5,
    });
  });

  it("reads epoch day 0 (1970-01-01) as 1419 M06 1, day 151 of the year", () => {
    expect(armenianFieldsAt(0)).toMatchObject({
      year: 1419,
      monthCode: "M06",
      day: 1,
      dayOfYear: 151,
    });
  });

  it.each`
    month | expected
    ${1}  | ${30}
    ${12} | ${30}
    ${13} | ${5}
  `("month $month has $expected days", ({ month, expected }) => {
    expect(armenianDaysInMonth(1476, month)).toBe(expected);
  });
});

describe("Armenian core range", () => {
  it.each`
    epochDay
    ${MIN_EPOCH_DAY - 1}
    ${MAX_EPOCH_DAY + 1}
  `("armenianFieldsAt($epochDay) throws RangeError", ({ epochDay }) => {
    expect(() => armenianFieldsAt(epochDay)).toThrow(RangeError);
  });
});

describe("Armenian contract members", () => {
  it.each`
    code
    ${"M14"}
    ${"M00"}
    ${"M05L"}
    ${"m01"}
    ${"M1"}
  `("ordinalOfMonthCode '$code' throws", ({ code }) => {
    expect(() =>
      ARMENIAN_CALENDAR.ordinalOfMonthCode(1476, code, "reject"),
    ).toThrow(RangeError);
  });

  it.each(["constrain", "reject"] as const)(
    "ordinalOfMonthCode 'M14' throws under %s too",
    (overflow) => {
      expect(() =>
        ARMENIAN_CALENDAR.ordinalOfMonthCode(1476, "M14", overflow),
      ).toThrow(RangeError);
    },
  );

  it("maps M01 to 1 and M13 to 13", () => {
    expect(ARMENIAN_CALENDAR.ordinalOfMonthCode(1476, "M01", "reject")).toBe(1);
    expect(ARMENIAN_CALENDAR.ordinalOfMonthCode(1476, "M13", "constrain")).toBe(
      13,
    );
  });

  it.each`
    year  | month  | expectedYear | expectedMonth
    ${5}  | ${14}  | ${6}         | ${1}
    ${5}  | ${0}   | ${4}         | ${13}
    ${5}  | ${-13} | ${3}         | ${13}
    ${-1} | ${27}  | ${1}         | ${1}
  `(
    "balanceMonth($year, $month) is ($expectedYear, $expectedMonth)",
    ({ year, month, expectedYear, expectedMonth }) => {
      expect(ARMENIAN_CALENDAR.balanceMonth(year, month)).toEqual({
        year: expectedYear,
        month: expectedMonth,
      });
    },
  );

  it("counts one month from M13 to the next M01, both directions", () => {
    expect(ARMENIAN_CALENDAR.monthsBetween(1475, 13, 1476, 1)).toBe(1);
    expect(ARMENIAN_CALENDAR.monthsBetween(1476, 1, 1475, 13)).toBe(-1);
  });
});

describe("Armenian core year length", () => {
  it("is 365 days from any date to the same date a year later, over 200 seeded pairs", () => {
    let seed = 12345;
    let checked = 0;
    const next = (n: number): number => {
      seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;

      return seed % n;
    };
    for (let i = 0; i < 200; i++) {
      const year = next(20_000) - 10_000;
      const month = 1 + next(13);
      const day = 1 + next(armenianDaysInMonth(year, month));
      expect(
        armenianEpochDayOf(year + 1, month, day) -
          armenianEpochDayOf(year, month, day),
      ).toBe(365);
      checked++;
    }
    expect(checked).toBe(200);
  });
});

describe("Armenian date helpers", () => {
  it("reads an ISO date and returns null for a bad one", () => {
    expect(readArmenianDate("2026-12-18")).toMatchObject({
      year: 1476,
      monthCode: "M06",
      day: 1,
    });
    expect(readArmenianDate("2024-02-30")).toBeNull();
  });

  it.each`
    year    | monthCode | day  | expected
    ${1476} | ${"M13"}  | ${5} | ${"2027-07-20"}
    ${1476} | ${"M13"}  | ${6} | ${""}
  `(
    "builds $year $monthCode $day as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildComputedDate(ARMENIAN_CALENDAR, year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it("throws for a month code the calendar does not have", () => {
    expect(() => buildComputedDate(ARMENIAN_CALENDAR, 1476, "M14", 1)).toThrow(
      RangeError,
    );
  });
});
