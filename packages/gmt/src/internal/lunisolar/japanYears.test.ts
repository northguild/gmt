import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../epochDay";
import { monthCodeOfOrdinal } from "./fields";
import {
  JAPAN_FIRST_YEAR,
  JAPAN_LAST_YEAR,
  japaneseYearOf,
  japanYearData,
} from "./japanYears";
import {
  computeDaysInMonth,
  countDaysBeforeMonth,
  monthsInYearOf,
} from "./yearData";

const RESOLUTIONS = ["leap-month-11", "leap-month-7", "leap-month-1"] as const;

/** Every month of lunar `year`, as its first day and month code. */
function monthsOf(resolution: (typeof RESOLUTIONS)[number], year: number) {
  const data = japaneseYearOf(resolution)(year);
  return Array.from({ length: monthsInYearOf(data) }, (_, i) => ({
    start: isoDateString(
      data.newYearEpochDays + countDaysBeforeMonth(data.monthLengths, i + 1),
    ),
    code: monthCodeOfOrdinal(i + 1, data.leapMonth),
  }));
}

/** The first day after lunar `year`, as an epoch day. */
function endOf(resolution: (typeof RESOLUTIONS)[number], year: number) {
  const data = japaneseYearOf(resolution)(year);
  return (
    data.newYearEpochDays +
    countDaysBeforeMonth(data.monthLengths, monthsInYearOf(data) + 1)
  );
}

describe("japanYearData", () => {
  it("holds 5 base-36 digits for each of 215 years", () => {
    expect(japanYearData).toMatch(/^[0-9a-z]+$/);
    expect(japanYearData).toHaveLength(1075);
    expect([JAPAN_FIRST_YEAR, JAPAN_LAST_YEAR]).toEqual([1888, 2102]);
  });

  it("starts on 1888-02-12", () => {
    expect(japaneseYearOf("leap-month-11")(1888).newYearEpochDays).toBe(
      epochDayOf(1888, 2, 12),
    );
  });

  it("ends lunar 2102 on 2103-02-06", () => {
    expect(isoDateString(endOf("leap-month-11", 2102) - 1)).toBe("2103-02-06");
  });

  it.each`
    resolution
    ${"leap-month-11"}
    ${"leap-month-7"}
    ${"leap-month-1"}
  `(
    "$resolution: every year has months of 29 or 30 days and ends where the next starts",
    ({ resolution }) => {
      const source = japaneseYearOf(resolution);
      const problems: string[] = [];
      for (let year = 1888; year < 2102; year++) {
        const end = endOf(resolution, year);
        if (end !== source(year + 1).newYearEpochDays) {
          problems.push(`${year}: ends ${isoDateString(end)}`);
        }
        const data = source(year);
        for (let month = 1; month <= monthsInYearOf(data); month++) {
          const days = computeDaysInMonth(data.monthLengths, month);
          if (days !== 29 && days !== 30) problems.push(`${year} ${month}`);
        }
      }
      expect(problems).toEqual([]);
    },
  );

  // The leap months the generator's run gives for leap month 11.
  it("has the 79 leap months of the generated table", () => {
    const leaps: string[] = [];
    for (let year = 1888; year <= 2102; year++) {
      const { leapMonth } = japaneseYearOf("leap-month-11")(year);
      if (leapMonth !== 0) {
        leaps.push(`${year} ${monthCodeOfOrdinal(leapMonth, leapMonth)}`);
      }
    }
    expect(leaps.join(", ")).toBe(
      "1889 M12L, 1892 M06L, 1895 M05L, 1898 M03L, 1900 M08L, 1903 M05L, 1906 M04L, " +
        "1909 M02L, 1911 M06L, 1914 M05L, 1917 M02L, 1919 M07L, 1922 M05L, 1925 M04L, " +
        "1928 M02L, 1930 M06L, 1933 M05L, 1936 M03L, 1938 M07L, 1941 M06L, 1944 M04L, " +
        "1947 M02L, 1949 M07L, 1952 M05L, 1955 M03L, 1957 M08L, 1960 M06L, 1963 M04L, " +
        "1966 M03L, 1968 M07L, 1971 M05L, 1974 M04L, 1976 M08L, 1979 M06L, 1982 M04L, " +
        "1984 M10L, 1987 M06L, 1990 M05L, 1993 M03L, 1995 M08L, 1998 M05L, 2001 M04L, " +
        "2004 M02L, 2006 M07L, 2009 M05L, 2012 M03L, 2014 M09L, 2017 M05L, 2020 M04L, " +
        "2023 M02L, 2025 M06L, 2028 M05L, 2031 M03L, 2033 M11L, 2036 M06L, 2039 M05L, " +
        "2042 M02L, 2044 M07L, 2047 M05L, 2050 M03L, 2052 M08L, 2055 M06L, 2058 M04L, " +
        "2061 M03L, 2063 M07L, 2066 M05L, 2069 M04L, 2071 M08L, 2074 M06L, 2077 M04L, " +
        "2080 M03L, 2082 M07L, 2085 M05L, 2088 M04L, 2090 M08L, 2093 M06L, 2096 M04L, " +
        "2099 M03L, 2101 M07L",
    );
  });

  // NAOJ publishes 63 leap months for 1844 to 2014, counted by the date each falls on (1889 M12L
  // begins in January 1890). Our count of the ones before 1888 is 16, which leaves 47.
  it("has 47 leap months that begin in 1890 to 2014", () => {
    const starts: string[] = [];
    for (let year = 1888; year <= 2015; year++) {
      for (const month of monthsOf("leap-month-11", year)) {
        if (month.code.endsWith("L")) starts.push(month.start);
      }
    }
    expect(
      starts.filter((s) => s >= "1890-01-01" && s <= "2014-12-31"),
    ).toHaveLength(47);
  });
});

describe("japaneseYearOf", () => {
  // Month names of the winter of 2033-34 under NAOJ's three plans; the month starts are the new
  // moons at UTC+9, the same in all three.
  const starts = [
    "2033-07-26",
    "2033-08-25",
    "2033-09-23",
    "2033-10-23",
    "2033-11-22",
    "2033-12-22",
    "2034-01-20",
    "2034-02-19",
    "2034-03-20",
  ];

  it.each`
    resolution         | codes
    ${"leap-month-11"} | ${"M07 M08 M09 M10 M11 M11L M12 M01 M02"}
    ${"leap-month-7"}  | ${"M07 M07L M08 M09 M10 M11 M12 M01 M02"}
    ${"leap-month-1"}  | ${"M07 M08 M09 M10 M11 M12 M01 M01L M02"}
  `("$resolution names the months of 2033-34 $codes", (row) => {
    const months = [2033, 2034].flatMap((year) =>
      monthsOf(row.resolution, year),
    );
    expect(
      starts.map((s) => months.find((m) => m.start === s)?.code).join(" "),
    ).toBe(row.codes);
    expect(months[0].start).toBe("2033-01-31");
  });

  it.each`
    resolution
    ${"leap-month-7"}
    ${"leap-month-1"}
  `(
    "$resolution differs from leap-month-11 only in years 2033 and 2034",
    ({ resolution }) => {
      const differs: number[] = [];
      for (let year = 1888; year <= 2102; year++) {
        const a = japaneseYearOf("leap-month-11")(year);
        const b = japaneseYearOf(resolution)(year);
        if (
          a.newYearEpochDays !== b.newYearEpochDays ||
          a.monthLengths !== b.monthLengths ||
          a.leapMonth !== b.leapMonth
        ) {
          differs.push(year);
        }
      }
      expect(differs.filter((y) => y !== 2033 && y !== 2034)).toEqual([]);
      expect(differs.length).toBeGreaterThan(0);
    },
  );

  it.each`
    resolution
    ${"leap-month-7"}
    ${"leap-month-1"}
  `("$resolution starts every month on the same day", ({ resolution }) => {
    const startsOf = (r: (typeof RESOLUTIONS)[number]) => {
      const all: string[] = [];
      for (let year = 1888; year <= 2102; year++) {
        all.push(...monthsOf(r, year).map((m) => m.start));
      }
      return all;
    };
    expect(startsOf(resolution)).toEqual(startsOf("leap-month-11"));
  });

  it.each`
    year      | label
    ${1887}   | ${"1887"}
    ${2103}   | ${"2103"}
    ${1888.5} | ${"1888.5"}
    ${NaN}    | ${"NaN"}
  `("throws RangeError for year $label", ({ year }) => {
    for (const resolution of RESOLUTIONS) {
      expect(() => japaneseYearOf(resolution)(year)).toThrow(RangeError);
    }
  });
});
