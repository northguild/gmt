import { describe, expect, it } from "vitest";
import { isoDateString, MAX_EPOCH_DAY } from "../epochDay";
import { countDaysBeforeMonth } from "../lunisolar/yearData";
import {
  suriyayatraCalendar,
  suriyayatraSolarNewYear,
  suriyayatraYearOf,
} from "./suriyayatra";

const yearOf = suriyayatraYearOf();
const yearsOfLength = (length: number, source = yearOf): number[] =>
  Array.from({ length: 71 }, (_, i) => 1990 + i).filter(
    (k) =>
      source(k + 1).newYearEpochDays - source(k).newYearEpochDays === length,
  );

/** `k` 1990–2060 with a leap month, by Eade's rule (JSS 88, 2000) as Tum states it for Khmer. */
const LEAP_MONTH_YEARS = [
  1991, 1993, 1996, 1999, 2002, 2004, 2007, 2010, 2012, 2015, 2018, 2021, 2023,
  2026, 2029, 2031, 2034, 2037, 2040, 2042, 2045, 2048, 2050, 2053, 2056, 2059,
];
/** The same years with a leap day. 1999 and 2004 are due both, so 2000 and 2005 take the day. */
const LEAP_DAY_YEARS = [
  1994, 2000, 2005, 2009, 2016, 2020, 2025, 2030, 2035, 2041, 2046, 2051, 2057,
];

describe("suriyayatraYearOf", () => {
  it.each`
    k          | epochDay
    ${1913}    | ${-20_841}
    ${1955}    | ${-5515}
    ${1992}    | ${8010}
    ${1998}    | ${10_195}
    ${2024}    | ${19_704}
    ${2025}    | ${20_058}
    ${2026}    | ${20_413}
    ${2027}    | ${20_797}
    ${275_760} | ${100_004_146}
  `("lunar year $k starts on epoch day $epochDay", ({ k, epochDay }) => {
    expect(yearOf(k).newYearEpochDays).toBe(epochDay);
  });

  it.each`
    k       | epochDay
    ${1994} | ${8748}
    ${1995} | ${9102}
    ${1996} | ${9456}
    ${1997} | ${9840}
    ${1998} | ${10_195}
  `(
    "with 1995 to 1997 published a day early, lunar year $k starts on epoch day $epochDay",
    ({ k, epochDay }) => {
      const published = suriyayatraYearOf(new Set([1995, 1996, 1997]));
      expect(published(k).newYearEpochDays).toBe(epochDay);
    },
  );

  it("has a leap month in exactly the listed years from 1990 to 2060", () => {
    expect(yearsOfLength(384)).toEqual(LEAP_MONTH_YEARS);
  });

  it("has a leap day in exactly the listed years from 1990 to 2060", () => {
    expect(yearsOfLength(355)).toEqual(LEAP_DAY_YEARS);
  });

  it("with 1995 to 1997 published a day early, moves the leap day from 1994 to 1997", () => {
    const published = suriyayatraYearOf(new Set([1995, 1996, 1997]));
    expect(yearsOfLength(384, published)).toEqual(LEAP_MONTH_YEARS);
    expect(yearsOfLength(355, published)).toEqual(
      LEAP_DAY_YEARS.map((k) => (k === 1994 ? 1997 : k)),
    );
  });

  // Months alternate 29 and 30 days; month 7 takes the leap day; the leap month is 30 days.
  it.each`
    k       | length | months | monthLengths          | leapMonth
    ${2024} | ${354} | ${12}  | ${0b1010_1010_1010}   | ${0}
    ${2025} | ${355} | ${12}  | ${0b1010_1110_1010}   | ${0}
    ${2026} | ${384} | ${13}  | ${0b1_0101_1010_1010} | ${8}
  `(
    "lunar year $k is $length days in $months months, leap month $leapMonth",
    ({ k, length, months, monthLengths, leapMonth }) => {
      expect(yearOf(k)).toMatchObject({ monthLengths, leapMonth });
      expect(countDaysBeforeMonth(monthLengths, months + 1)).toBe(length);
    },
  );

  it.each`
    k
    ${1899}
    ${276_001}
    ${2024.5}
    ${Number.NaN}
  `("lunar year $k throws RangeError", ({ k }) => {
    expect(() => yearOf(k)).toThrow(RangeError);
  });

  it.each`
    k
    ${1900}
    ${276_000}
  `("reads lunar year $k, an end of its range, as a 354-day year", ({ k }) => {
    expect(yearOf(k)).toMatchObject({
      monthLengths: 0b1010_1010_1010,
      leapMonth: 0,
    });
  });

  // The tithi at solar New Year is 25 in 3026 and 5 in 3027: only the second year takes the month.
  it.each`
    k       | days
    ${3026} | ${355}
    ${3027} | ${384}
  `("k $k, at a tithi of 25 then 5, has $days days", ({ k, days }) => {
    expect(yearOf(k + 1).newYearEpochDays - yearOf(k).newYearEpochDays).toBe(
      days,
    );
  });
});

describe("solar New Year", () => {
  it.each`
    k       | iso
    ${1955} | ${"1955-04-16"}
    ${1992} | ${"1992-04-15"}
    ${2024} | ${"2024-04-16"}
    ${2025} | ${"2025-04-16"}
    ${2026} | ${"2026-04-16"}
    ${2027} | ${"2027-04-16"}
  `("solar New Year of $k is '$iso'", ({ k, iso }) => {
    expect(isoDateString(suriyayatraSolarNewYear(k))).toBe(iso);
  });
});

describe("suriyayatraCalendar", () => {
  const calendar = suriyayatraCalendar({
    offset: 100,
    firstEpochDay: 19_704,
    buddhistYearOf: (_, fields) => fields.year + 7,
  });

  it("numbers its years k plus the offset and takes buddhistYear from the country", () => {
    expect(calendar.fieldsAt(19_704)).toEqual({
      year: 2124,
      month: 1,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
      daysInMonth: 29,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
      moonPhase: "waxing",
      fortnightDay: 1,
      buddhistYear: 2131,
    });
  });

  it.each`
    epochDay
    ${19_703}
    ${MAX_EPOCH_DAY + 1}
    ${Number.NaN}
  `("fieldsAt($epochDay) throws RangeError", ({ epochDay }) => {
    expect(() => calendar.fieldsAt(epochDay)).toThrow(RangeError);
  });

  it.each`
    year       | why
    ${1999}    | ${"k 1899"}
    ${276_101} | ${"k 276001"}
  `("daysInMonth($year, 1) throws RangeError: $why", ({ year }) => {
    expect(() => calendar.daysInMonth(year, 1)).toThrow(RangeError);
    expect(() => calendar.monthsBetween(year, 1, 2124, 1)).toThrow(RangeError);
  });

  it("balanceMonth throws RangeError for a month count far past the range", () => {
    expect(() => calendar.balanceMonth(2124, 1e15)).toThrow(RangeError);
  });
});
