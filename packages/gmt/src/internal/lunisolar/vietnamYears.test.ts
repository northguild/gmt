import { describe, expect, it } from "vitest";
import { epochDayOf } from "../epochDay";
import { computeDaysInMonth } from "./yearData";
import { chineseYear } from "./yearData";
import { vietnameseYear, vietnamYearData } from "./vietnamYears";

const daysInYear = (year: number): number => {
  const { monthLengths, leapMonth } = vietnameseYear(year);
  let days = 0;
  for (let month = 1; month <= (leapMonth === 0 ? 12 : 13); month++) {
    days += computeDaysInMonth(monthLengths, month);
  }
  return days;
};

describe("vietnamYearData", () => {
  it("holds 5 base-36 digits for each of 136 years", () => {
    expect(vietnamYearData).toMatch(/^[0-9a-z]+$/);
    expect(vietnamYearData).toHaveLength(680);
  });

  it("unpacks every year 1967 to 2102 to 12 or 13 months of 29 or 30 days", () => {
    const problems: string[] = [];
    for (let year = 1967; year <= 2102; year++) {
      const { leapMonth } = vietnameseYear(year);
      // A leap month repeats a number, so its ordinal is at least 2 and at most 13.
      if (leapMonth !== 0 && (leapMonth < 2 || leapMonth > 13)) {
        problems.push(`${year}: leap ordinal ${leapMonth}`);
      }
      const days = daysInYear(year);
      const [least, most] = leapMonth === 0 ? [353, 355] : [383, 385];
      if (days < least || days > most) {
        problems.push(`${year}: ${days} days`);
      }
    }
    expect(problems).toEqual([]);
  });

  // Values from the polyfill's chinese calendar, which agrees with Vietnam in these years: the
  // two differ in New Year or leap month only in 1968, 1969, 1984, 1985, 1987, 2007,
  // 2030 and 2053.
  it.each`
    year    | newYear
    ${1990} | ${"1990-01-27"}
    ${2000} | ${"2000-02-05"}
    ${2010} | ${"2010-02-14"}
    ${2020} | ${"2020-01-25"}
    ${2024} | ${"2024-02-10"}
    ${2029} | ${"2029-02-13"}
    ${2100} | ${"2100-02-09"}
  `("starts $year on $newYear", ({ year, newYear }) => {
    const [y, m, d] = newYear.split("-").map(Number);
    expect(vietnameseYear(year).newYearEpochDays).toBe(epochDayOf(y, m, d));
  });

  it("puts the leap month of each year 1988 to 2030 at the ordinals the chinese calendar has", () => {
    // Ordinal = month number + 1: 1990 M05L is ordinal 6. Any year not listed has no leap month.
    const ordinals: Record<number, number> = {
      1990: 6,
      1993: 4,
      1995: 9,
      1998: 6,
      2001: 5,
      2004: 3,
      2006: 8,
      2009: 6,
      2012: 5,
      2014: 10,
      2017: 7,
      2020: 5,
      2023: 3,
      2025: 7,
      2028: 6,
    };
    const actual: Record<number, number> = {};
    for (let year = 1988; year <= 2030; year++) {
      const { leapMonth } = vietnameseYear(year);
      if (leapMonth !== 0) actual[year] = leapMonth;
    }
    expect(actual).toEqual(ordinals);
  });
});

describe("vietnameseYear continuity", () => {
  const ranges = [
    { label: "1960-2110", first: 1960, last: 2110 },
    { label: "the first 200 years", first: -271_830, last: -271_631 },
    { label: "the last 200 years", first: 275_570, last: 275_769 },
  ];

  it.each(ranges)(
    "each New Year plus its days is the next New Year over $label",
    ({ first, last }) => {
      for (let year = first; year <= last; year++) {
        expect(vietnameseYear(year).newYearEpochDays + daysInYear(year)).toBe(
          vietnameseYear(year + 1).newYearEpochDays,
        );
      }
    },
  );
});

describe("vietnameseYear against chineseYear", () => {
  it("equals chineseYear for 1900 to 1966", () => {
    for (let year = 1900; year <= 1966; year++) {
      expect(vietnameseYear(year)).toEqual(chineseYear(year));
    }
  });

  it("differs from chineseYear in 1967: month 12 has 29 days, not 30", () => {
    const vietnam = vietnameseYear(1967);
    const china = chineseYear(1967);
    expect(vietnam.newYearEpochDays).toBe(china.newYearEpochDays);
    expect(computeDaysInMonth(vietnam.monthLengths, 12)).toBe(29);
    expect(computeDaysInMonth(china.monthLengths, 12)).toBe(30);
  });

  it("has a different New Year in exactly 1968, 1969, 1985, 2007, 2030 and 2053 of 1968-2102", () => {
    const years: number[] = [];
    for (let year = 1968; year <= 2102; year++) {
      if (
        vietnameseYear(year).newYearEpochDays !==
        chineseYear(year).newYearEpochDays
      ) {
        years.push(year);
      }
    }
    expect(years).toEqual([1968, 1969, 1985, 2007, 2030, 2053]);
  });

  it("has a different leap month in exactly 1984, 1985 and 1987 of 1968-2102", () => {
    const years: number[] = [];
    for (let year = 1968; year <= 2102; year++) {
      if (vietnameseYear(year).leapMonth !== chineseYear(year).leapMonth) {
        years.push(year);
      }
    }
    expect(years).toEqual([1984, 1985, 1987]);
  });
});

describe("vietnameseYear after the table", () => {
  // Mean motion at UTC+7: the rule chinese and dangi follow outside their tables.
  it("starts 2103 on 2103-02-07", () => {
    expect(vietnameseYear(2103).newYearEpochDays).toBe(epochDayOf(2103, 2, 7));
  });

  it("starts 2104 on 2104-01-27 with leap ordinal 7 (M06L)", () => {
    const year = vietnameseYear(2104);
    expect(year.newYearEpochDays).toBe(epochDayOf(2104, 1, 27));
    expect(year.leapMonth).toBe(7);
  });
});

describe("vietnameseYear input and cache", () => {
  it.each([
    { year: 1.5 },
    { year: Number.NaN },
    { year: -271_831 },
    { year: 275_771 },
  ])("throws RangeError for $year", ({ year }) => {
    expect(() => vietnameseYear(year)).toThrow(RangeError);
  });

  it.each([{ year: 2000 }, { year: 3000 }, { year: -5000 }])(
    "returns the same data on two reads of $year",
    ({ year }) => {
      expect(vietnameseYear(year)).toEqual(vietnameseYear(year));
    },
  );
});
