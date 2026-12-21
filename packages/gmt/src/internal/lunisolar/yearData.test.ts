import { describe, expect, it } from "vitest";
import { epochDayOf } from "../epochDay";
import { isLunisolar } from "./index";
import { chineseYear, dangiYear, lunisolarYear } from "./yearData";
import { chinaYearData, koreaYearData, qingYearData } from "./yearTables";

const CALENDARS = ["chinese", "dangi"] as const;

function daysInYearOf(calendar: "chinese" | "dangi", year: number): number {
  const { monthLengths, leapMonth } = lunisolarYear(calendar, year);
  let days = 0;
  for (let month = 1; month <= (leapMonth === 0 ? 12 : 13); month++) {
    days += 29 + ((monthLengths >> (month - 1)) & 1);
  }
  return days;
}

describe("yearTables", () => {
  it.each([
    { name: "chinaYearData", table: chinaYearData, years: 191 },
    { name: "koreaYearData", table: koreaYearData, years: 191 },
    { name: "qingYearData", table: qingYearData, years: 12 },
  ])(
    "$name holds 5 base-36 digits for each of $years years",
    ({ table, years }) => {
      expect(table).toMatch(/^[0-9a-z]+$/);
      expect(table).toHaveLength(years * 5);
    },
  );
});

describe("lunisolarYear", () => {
  it.each([
    { calendar: "chinese" as const, leapMonth: 7 },
    { calendar: "dangi" as const, leapMonth: 6 },
  ])(
    "$calendar 2017 starts on 2017-01-28 with its leap month at ordinal $leapMonth",
    ({ calendar, leapMonth }) => {
      const year = lunisolarYear(calendar, 2017);
      expect(year.newYearEpochDays).toBe(epochDayOf(2017, 1, 28));
      expect(year.leapMonth).toBe(leapMonth);
    },
  );

  it("returns the same object for a repeated read", () => {
    expect(lunisolarYear("chinese", 2024)).toBe(lunisolarYear("chinese", 2024));
  });

  it.each(CALENDARS)(
    "%s: the table meets the mean-motion year at 1900 and 2102 with no gap or overlap",
    (calendar) => {
      // 1899 and 2103 are on the mean-motion path; 1900 and 2102 are the table's edge years.
      expect(
        lunisolarYear(calendar, 1899).newYearEpochDays +
          daysInYearOf(calendar, 1899),
      ).toBe(lunisolarYear(calendar, 1900).newYearEpochDays);
      expect(
        lunisolarYear(calendar, 2102).newYearEpochDays +
          daysInYearOf(calendar, 2102),
      ).toBe(lunisolarYear(calendar, 2103).newYearEpochDays);
    },
  );

  it.each(CALENDARS)(
    "%s: the Qing table meets the modern table at 1911 and 1912",
    (calendar) => {
      expect(
        lunisolarYear(calendar, 1911).newYearEpochDays +
          daysInYearOf(calendar, 1911),
      ).toBe(lunisolarYear(calendar, 1912).newYearEpochDays);
    },
  );

  it.each([
    { calendar: "chinese" as const, from: -271823 },
    { calendar: "dangi" as const, from: -271823 },
    { calendar: "chinese" as const, from: 275560 },
    { calendar: "dangi" as const, from: 275560 },
  ])(
    "$calendar from year $from: 200 mean-motion years stay in safe integers and join end to end",
    ({ calendar, from }) => {
      const bad: number[] = [];
      for (let year = from; year < from + 200; year++) {
        const data = lunisolarYear(calendar, year);
        const next = lunisolarYear(calendar, year + 1);
        const length = next.newYearEpochDays - data.newYearEpochDays;
        const ok =
          Number.isSafeInteger(data.newYearEpochDays) &&
          length === daysInYearOf(calendar, year) &&
          length >= 353 &&
          length <= 385;
        if (!ok) {
          bad.push(year);
        }
      }
      expect(bad).toEqual([]);
    },
  );
});

describe("isLunisolar", () => {
  it.each([
    { calendar: "chinese", expected: true },
    { calendar: "dangi", expected: true },
    { calendar: "hebrew", expected: false },
    { calendar: "iso8601", expected: false },
    { calendar: "", expected: false },
  ])("is $expected for '$calendar'", ({ calendar, expected }) => {
    expect(isLunisolar(calendar)).toBe(expected);
  });
});

describe("chineseYear and dangiYear", () => {
  it.each([
    { calendar: "chinese" as const, source: chineseYear },
    { calendar: "dangi" as const, source: dangiYear },
  ])(
    "$calendar source equals lunisolarYear for 1890 to 2110",
    ({ calendar, source }) => {
      for (let year = 1890; year <= 2110; year++) {
        expect(source(year)).toEqual(lunisolarYear(calendar, year));
      }
    },
  );
});
