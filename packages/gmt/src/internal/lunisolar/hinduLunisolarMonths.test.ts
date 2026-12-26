import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString, periodIndexOf } from "../epochDay";
import {
  HINDU_LEAP_MONTHS,
  HINDU_LUNAR_MONTHS,
  hinduLunisolarMonths,
} from "./hinduLunisolarMonths";
import source from "./hinduLunisolarMonths.ts?raw";
import { sha256Start, tithiMonthStartingOn } from "./testHelpers";

const MONTHS = 1739;

describe("HINDU_LUNAR_MONTHS", () => {
  it("is the generator's string: 4 base-36 digits for each of 1739 months", async () => {
    expect(HINDU_LUNAR_MONTHS).toMatch(/^[0-9a-z]+$/);
    expect(HINDU_LUNAR_MONTHS).toHaveLength(MONTHS * 4);
    expect(HINDU_LUNAR_MONTHS.startsWith("3tx65rc41tsx35u1000016jx")).toBe(
      true,
    );
    expect(HINDU_LUNAR_MONTHS.endsWith("h8n9c4vc8rc0")).toBe(true);
    await expect(sha256Start(HINDU_LUNAR_MONTHS)).resolves.toBe(
      "f186e84e5fac0db5",
    );
  });
});

describe("HINDU_LEAP_MONTHS", () => {
  it("is the generator's string: 1 digit for each Shaka year 1905 to 2045", () => {
    expect(HINDU_LEAP_MONTHS).toBe(
      "005003002060040030700500300206004003070050030010600400307005003001060040020700500300105004002070050030010500400206005003001050040020600500307",
    );
    expect(HINDU_LEAP_MONTHS).toHaveLength(2045 - 1905 + 1);
  });
});

describe("hinduLunisolarMonths", () => {
  it("decodes once", () => {
    expect(hinduLunisolarMonths()).toBe(hinduLunisolarMonths());
  });

  it("holds 1739 months, 51353 days from 1983-04-14 to 2123-11-18", () => {
    const { monthStarts, monthNumbers } = hinduLunisolarMonths();
    expect(monthNumbers).toHaveLength(MONTHS);
    expect(isoDateString(monthStarts[0])).toBe("1983-04-14");
    expect(isoDateString(monthStarts[MONTHS])).toBe("2123-11-19");
    expect(monthStarts[MONTHS] - monthStarts[0]).toBe(51353);
  });

  // The first three rows are the first months of the table; the rest are months of 2025 to 2027.
  it.each`
    firstDay        | year    | code      | days  | skipped     | repeated
    ${"1983-04-14"} | ${1905} | ${"M01"}  | ${29} | ${[6]}      | ${[]}
    ${"1983-05-13"} | ${1905} | ${"M02"}  | ${30} | ${[9]}      | ${[19]}
    ${"1983-06-12"} | ${1905} | ${"M03"}  | ${29} | ${[2, 26]}  | ${[23]}
    ${"2025-03-30"} | ${1947} | ${"M01"}  | ${29} | ${[3, 29]}  | ${[15]}
    ${"2025-10-22"} | ${1947} | ${"M08"}  | ${30} | ${[12, 19]} | ${[5, 28]}
    ${"2025-11-21"} | ${1947} | ${"M09"}  | ${30} | ${[15]}     | ${[30]}
    ${"2026-02-18"} | ${1947} | ${"M12"}  | ${30} | ${[8]}      | ${[24]}
    ${"2026-03-20"} | ${1948} | ${"M01"}  | ${29} | ${[1]}      | ${[]}
    ${"2026-04-18"} | ${1948} | ${"M02"}  | ${29} | ${[4, 29]}  | ${[18]}
    ${"2026-05-17"} | ${1948} | ${"M03L"} | ${30} | ${[7]}      | ${[11]}
    ${"2026-06-16"} | ${1948} | ${"M03"}  | ${29} | ${[1, 27]}  | ${[15]}
    ${"2026-07-15"} | ${1948} | ${"M04"}  | ${29} | ${[4, 28]}  | ${[9]}
    ${"2026-12-09"} | ${1948} | ${"M09"}  | ${30} | ${[16]}     | ${[1]}
    ${"2027-04-07"} | ${1949} | ${"M01"}  | ${30} | ${[14]}     | ${[19]}
  `("the month from $firstDay is $year $code", ({ firstDay, ...expected }) => {
    expect(tithiMonthStartingOn(hinduLunisolarMonths(), firstDay)).toEqual(
      expected,
    );
  });

  // Rashtriya Panchang prints Phalguna shukla 15 for 2018-03-02: tithi 16 is the one skipped.
  it("skips tithi 16, not 15, in the month from 2018-02-16", () => {
    expect(
      tithiMonthStartingOn(hinduLunisolarMonths(), "2018-02-16")?.skipped,
    ).toContain(16);
    expect(
      tithiMonthStartingOn(hinduLunisolarMonths(), "2018-02-16")?.skipped,
    ).not.toContain(15);
  });

  it("gives every month 29 or 30 days and never skips both tithi 1 and tithi 2", () => {
    const { monthStarts, skippedTithis } = hinduLunisolarMonths();
    const problems: string[] = [];
    for (let i = 0; i < MONTHS; i++) {
      const days = monthStarts[i + 1] - monthStarts[i];
      if (days !== 29 && days !== 30) problems.push(`${i}: ${days} days`);
      if (skippedTithis[2 * i] === 1 && skippedTithis[2 * i + 1] === 2) {
        problems.push(`${i}: skips 1 and 2`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("has 52 adhika months, 51 of them in range, each before its month", () => {
    const { monthStarts, monthNumbers, leapMonths, years } =
      hinduLunisolarMonths();
    const adhika: string[] = [];
    let inRange = 0;
    const misplaced: number[] = [];
    for (let i = 0; i < MONTHS; i++) {
      if (leapMonths[i] === 0) continue;
      adhika.push(
        `${monthNumbers[i]} ${isoDateString(monthStarts[i]).slice(0, 4)}`,
      );
      if (monthStarts[i] <= epochDayOf(2123, 3, 27)) inRange++;
      if (
        monthNumbers[i + 1] !== monthNumbers[i] ||
        years[i + 1] !== years[i] ||
        leapMonths[i + 1] !== 0
      ) {
        misplaced.push(i);
      }
    }
    expect(adhika).toHaveLength(52);
    expect(inRange).toBe(51);
    // Shravana 1985, Jyaishtha 1988, and so on.
    expect(adhika).toEqual(
      expect.arrayContaining([
        "5 1985",
        "3 1988",
        "3 2018",
        "7 2020",
        "5 2023",
        "3 2026",
        "1 2029",
      ]),
    );
    expect(misplaced).toEqual([]);
  });

  it("numbers Shaka years 1905 to 2045 from the first month M01 or M01L", () => {
    const { yearStarts, years, monthNumbers, monthStarts } =
      hinduLunisolarMonths();
    expect(yearStarts).toHaveLength(2045 - 1905 + 2);
    expect(yearStarts[2045 - 1905 + 1]).toBe(MONTHS);
    const problems: number[] = [];
    for (let year = 1905; year <= 2045; year++) {
      const i = yearStarts[year - 1905];
      if (years[i] !== year || monthNumbers[i] !== 1) problems.push(year);
    }
    expect(problems).toEqual([]);
    expect(isoDateString(monthStarts[yearStarts[1947 - 1905]])).toBe(
      "2025-03-30",
    );
    expect(isoDateString(monthStarts[yearStarts[2045 - 1905]])).toBe(
      "2123-03-28",
    );
  });

  it("finds the month of every day", () => {
    const { monthStarts } = hinduLunisolarMonths();
    const problems: number[] = [];
    for (let i = 0; i < MONTHS; i++) {
      for (let day = monthStarts[i]; day < monthStarts[i + 1]; day++) {
        if (periodIndexOf(monthStarts, day) !== i) problems.push(day);
      }
    }
    expect(problems).toEqual([]);
  });

  it("imports no astronomy module and no other table", () => {
    expect(source.match(/from "[^"]+"/g)).toEqual([
      'from "../epochDay"',
      'from "./tithiMonthTable"',
    ]);
  });
});
