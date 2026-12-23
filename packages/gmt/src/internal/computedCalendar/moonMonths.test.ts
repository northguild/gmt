import { describe, expect, it } from "vitest";
import { epochDayOf } from "../epochDay";
import type { LunisolarYear } from "../lunisolar/yearData";
import {
  buildMoonMonthsDate,
  moonDayOf,
  moonMonthsCalendar,
  readMoonMonthsDate,
} from "./moonMonths";

// A made-up calendar: even years have 13 months (384 days, `M07L` at ordinal 8), odd years 12.
const yearOf = (year: number): LunisolarYear => {
  if (!Number.isInteger(year) || year < 0 || year > 100) {
    throw new RangeError("year outside the made-up calendar");
  }
  return {
    newYearEpochDays: 738 * Math.floor(year / 2) + (year % 2 === 0 ? 0 : 384),
    monthLengths: year % 2 === 0 ? 0b1_0101_1010_1010 : 0b1010_1010_1010,
    leapMonth: year % 2 === 0 ? 8 : 0,
  };
};
const CALENDAR = moonMonthsCalendar({
  yearOf,
  leapCode: "M07L",
  leapMonth: 8,
  firstEpochDay: 10,
  fieldsAt: (epochDay) => ({
    year: 0,
    month: 1,
    monthCode: "M01",
    day: epochDay + 1,
  }),
  monthsFromYear: (year0, year1) => {
    const months = (year: number) =>
      25 * Math.floor(year / 2) + (year % 2 === 0 ? 0 : 13);
    return months(year1) - months(year0);
  },
  meanMonthsInYear: 12.5,
});

describe("moonDayOf", () => {
  it.each`
    day   | daysInMonth | moonPhase   | fortnightDay
    ${1}  | ${29}       | ${"waxing"} | ${1}
    ${14} | ${30}       | ${"waxing"} | ${14}
    ${15} | ${30}       | ${"full"}   | ${15}
    ${16} | ${30}       | ${"waning"} | ${1}
    ${29} | ${30}       | ${"waning"} | ${14}
    ${29} | ${29}       | ${"new"}    | ${14}
    ${30} | ${30}       | ${"new"}    | ${15}
  `(
    "day $day of $daysInMonth is '$moonPhase' $fortnightDay",
    ({ day, daysInMonth, moonPhase, fortnightDay }) => {
      expect(moonDayOf(day, daysInMonth)).toEqual({ moonPhase, fortnightDay });
    },
  );
});

describe("moonMonthsCalendar", () => {
  it("takes its range and fields from the rule", () => {
    expect(CALENDAR.firstEpochDay).toBe(10);
    expect(CALENDAR.lastEpochDay).toBe(100_000_000);
    expect(CALENDAR.fieldsAt(4)).toMatchObject({ day: 5 });
  });

  it.each`
    year | monthCode | overflow       | ordinal
    ${2} | ${"M07L"} | ${"reject"}    | ${8}
    ${2} | ${"M08"}  | ${"reject"}    | ${9}
    ${1} | ${"M08"}  | ${"reject"}    | ${8}
    ${1} | ${"M07L"} | ${"constrain"} | ${8}
  `(
    "ordinalOfMonthCode($year, '$monthCode', '$overflow') is $ordinal",
    ({ year, monthCode, overflow, ordinal }) => {
      expect(CALENDAR.ordinalOfMonthCode(year, monthCode, overflow)).toBe(
        ordinal,
      );
    },
  );

  it.each`
    year | monthCode | overflow
    ${1} | ${"M07L"} | ${"reject"}
    ${2} | ${"M03L"} | ${"constrain"}
    ${2} | ${"M08L"} | ${"constrain"}
    ${2} | ${"M13"}  | ${"reject"}
  `(
    "ordinalOfMonthCode($year, '$monthCode', '$overflow') throws RangeError",
    ({ year, monthCode, overflow }) => {
      expect(() =>
        CALENDAR.ordinalOfMonthCode(year, monthCode, overflow),
      ).toThrow(RangeError);
    },
  );

  it.each`
    year  | month  | expectedYear | expectedMonth
    ${2}  | ${14}  | ${3}         | ${1}
    ${3}  | ${0}   | ${2}         | ${13}
    ${3}  | ${13}  | ${4}         | ${1}
    ${10} | ${-24} | ${8}         | ${1}
    ${0}  | ${26}  | ${2}         | ${1}
  `(
    "balanceMonth($year, $month) is ($expectedYear, $expectedMonth)",
    ({ year, month, expectedYear, expectedMonth }) => {
      expect(CALENDAR.balanceMonth(year, month)).toEqual({
        year: expectedYear,
        month: expectedMonth,
      });
    },
  );

  it("counts months between two dates in both directions", () => {
    expect(CALENDAR.monthsBetween(2, 13, 3, 1)).toBe(1);
    expect(CALENDAR.monthsBetween(3, 1, 2, 13)).toBe(-1);
  });
});

describe("readMoonMonthsDate", () => {
  const first = epochDayOf(2000, 1, 1);
  const fieldsAt = (epochDay: number) => ({ epochDay });

  it("reads an ISO date string on the first day", () => {
    expect(readMoonMonthsDate("2000-01-01", first, fieldsAt)).toEqual({
      epochDay: first,
    });
  });

  it.each`
    label                   | value
    ${"'1999-12-31'"}       | ${"1999-12-31"}
    ${"'2024-02-30'"}       | ${"2024-02-30"}
    ${"''"}                 | ${""}
    ${"'2000-01-01T00:00'"} | ${"2000-01-01T00:00"}
    ${"null"}               | ${null}
    ${"20000101"}           | ${20_000_101}
  `("readMoonMonthsDate($label) is null", ({ value }) => {
    expect(readMoonMonthsDate(value, first, fieldsAt)).toBeNull();
  });
});

describe("buildMoonMonthsDate", () => {
  // Year 0 starts on 1970-01-01, epoch day 0; the calendar reads from epoch day 10.
  it.each`
    year   | monthCode | day    | expected
    ${0}   | ${"M01"}  | ${11}  | ${"1970-01-11"}
    ${0}   | ${"M01"}  | ${10}  | ${""}
    ${0}   | ${"M02"}  | ${1}   | ${"1970-01-30"}
    ${0}   | ${"M01"}  | ${30}  | ${""}
    ${0}   | ${"M02"}  | ${0}   | ${""}
    ${0.5} | ${"M01"}  | ${1}   | ${""}
    ${0}   | ${"M02"}  | ${1.5} | ${""}
    ${0}   | ${2}      | ${1}   | ${""}
  `(
    "buildMoonMonthsDate($year, $monthCode, $day) is '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildMoonMonthsDate(CALENDAR, year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each`
    year   | monthCode
    ${1}   | ${"M07L"}
    ${0}   | ${"M13"}
    ${101} | ${"M01"}
  `(
    "buildMoonMonthsDate($year, '$monthCode', 1) throws RangeError",
    ({ year, monthCode }) => {
      expect(() => buildMoonMonthsDate(CALENDAR, year, monthCode, 1)).toThrow(
        RangeError,
      );
    },
  );
});
