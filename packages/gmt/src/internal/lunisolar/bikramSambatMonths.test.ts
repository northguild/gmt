import { describe, expect, it } from "vitest";
import { isoDateString, periodIndexOf } from "../epochDay";
import { BIKRAM_SAMBAT_MONTHS, bikramSambatMonths } from "./bikramSambatMonths";
import source from "./bikramSambatMonths.ts?raw";
import { epochDayOfString, sha256Start } from "./testHelpers";

const FIRST_YEAR = 2000;
const YEARS = 180;

/** The index in the table of month `month`, 1 (Vaishakh) to 12, of `year`. */
function indexOf(year: number, month: number): number {
  return (year - FIRST_YEAR) * 12 + month - 1;
}

function startOf(year: number, month: number): string {
  return isoDateString(bikramSambatMonths()[indexOf(year, month)]);
}

function lengthsOf(year: number): number[] {
  const starts = bikramSambatMonths();
  return Array.from({ length: 12 }, (_, i) => {
    const index = indexOf(year, i + 1);
    return starts[index + 1] - starts[index];
  });
}

describe("BIKRAM_SAMBAT_MONTHS", () => {
  it("is the generator's string: 6 hexadecimal digits for each of 180 years", async () => {
    expect(BIKRAM_SAMBAT_MONTHS).toMatch(/^[0-9a-f]+$/);
    expect(BIKRAM_SAMBAT_MONTHS).toHaveLength(YEARS * 6);
    expect(BIKRAM_SAMBAT_MONTHS.startsWith("7b9512aea445af9445bb9506")).toBe(
      true,
    );
    expect(BIKRAM_SAMBAT_MONTHS.endsWith("aba112aea445")).toBe(true);
    await expect(sha256Start(BIKRAM_SAMBAT_MONTHS)).resolves.toBe(
      "054622aabdb7bead",
    );
  });
});

describe("bikramSambatMonths", () => {
  it("decodes once", () => {
    expect(bikramSambatMonths()).toBe(bikramSambatMonths());
  });

  it("holds BS 2000 to 2179, 65,746 days from 1943-04-14 to 2123-04-15", () => {
    const starts = bikramSambatMonths();
    expect(starts).toHaveLength(YEARS * 12 + 1);
    expect(isoDateString(starts[0])).toBe("1943-04-14");
    expect(isoDateString(starts[YEARS * 12] - 1)).toBe("2123-04-15");
    expect(starts[YEARS * 12] - starts[0]).toBe(65746);
  });

  // The public holiday notices of 2080 to 2083 BS, Nepal Gazette, list every Saturday, which fixes
  // each length; the last month of 2083 comes from the committee's almanac.
  it.each`
    year    | firstDay        | lengths
    ${2080} | ${"2023-04-14"} | ${[31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30]}
    ${2081} | ${"2024-04-13"} | ${[31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31]}
    ${2082} | ${"2025-04-14"} | ${[31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}
    ${2083} | ${"2026-04-14"} | ${[31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30]}
  `(
    "$year starts on $firstDay with the official month lengths",
    ({ year, firstDay, lengths }) => {
      expect(startOf(year, 1)).toBe(firstDay);
      expect(lengthsOf(year)).toEqual(lengths);
    },
  );

  // No official calendar covers 2084: these are the rule's lengths.
  it("predicts the month lengths of 2084 from 2027-04-14", () => {
    expect(startOf(2084, 1)).toBe("2027-04-14");
    expect(lengthsOf(2084)).toEqual([
      31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31,
    ]);
  });

  // Each row is the closing date of a judgment in the Supreme Court of Nepal's reports,
  // https://nkp.gov.np/full_detail/<judgment>. The first seven months start a day from the rule;
  // 2062 Jestha follows it, and most unofficial tables start that month a day early.
  it.each`
    judgment | year    | month | day   | isoDate
    ${4452}  | ${2024} | ${4}  | ${17} | ${"1967-08-01"}
    ${6531}  | ${2024} | ${4}  | ${27} | ${"1967-08-11"}
    ${6442}  | ${2035} | ${2}  | ${5}  | ${"1978-05-18"}
    ${5823}  | ${2035} | ${2}  | ${8}  | ${"1978-05-21"}
    ${6315}  | ${2035} | ${2}  | ${10} | ${"1978-05-23"}
    ${6500}  | ${2035} | ${10} | ${4}  | ${"1979-01-18"}
    ${6492}  | ${2035} | ${10} | ${5}  | ${"1979-01-19"}
    ${2096}  | ${2046} | ${11} | ${3}  | ${"1990-02-14"}
    ${2210}  | ${2046} | ${11} | ${8}  | ${"1990-02-19"}
    ${1568}  | ${2051} | ${4}  | ${6}  | ${"1994-07-21"}
    ${6830}  | ${2051} | ${4}  | ${10} | ${"1994-07-25"}
    ${8152}  | ${2051} | ${4}  | ${11} | ${"1994-07-26"}
    ${2432}  | ${2062} | ${2}  | ${11} | ${"2005-05-25"}
    ${2168}  | ${2062} | ${2}  | ${18} | ${"2005-06-01"}
    ${2410}  | ${2062} | ${2}  | ${23} | ${"2005-06-06"}
    ${3423}  | ${2066} | ${12} | ${5}  | ${"2010-03-18"}
    ${131}   | ${2066} | ${12} | ${10} | ${"2010-03-23"}
    ${8876}  | ${2073} | ${11} | ${1}  | ${"2017-02-12"}
    ${9244}  | ${2073} | ${11} | ${2}  | ${"2017-02-13"}
    ${9082}  | ${2073} | ${11} | ${9}  | ${"2017-02-20"}
  `(
    "judgment $judgment: $isoDate is day $day of month $month of $year",
    ({ year, month, day, isoDate }) => {
      const starts = bikramSambatMonths();
      const epochDay = epochDayOfString(isoDate);
      const index = periodIndexOf(starts, epochDay);
      expect(index).toBe(indexOf(year, month));
      expect(epochDay - starts[index] + 1).toBe(day);
    },
  );

  it("gives months of 29 to 32 days and 46 years of 366 days, the others 365", () => {
    const starts = bikramSambatMonths();
    const problems: string[] = [];
    let long = 0;
    for (let year = FIRST_YEAR; year < FIRST_YEAR + YEARS; year++) {
      if (lengthsOf(year).some((days) => days < 29 || days > 32)) {
        problems.push(`${year}: month`);
      }
      const days = starts[indexOf(year + 1, 1)] - starts[indexOf(year, 1)];
      if (days === 366) long++;
      else if (days !== 365) problems.push(`${year}: ${days}`);
    }
    expect(problems).toEqual([]);
    expect(long).toBe(46);
  });

  it("finds the month of every day", () => {
    const starts = bikramSambatMonths();
    const problems: number[] = [];
    for (let i = 0; i < YEARS * 12; i++) {
      for (let day = starts[i]; day < starts[i + 1]; day++) {
        if (periodIndexOf(starts, day) !== i) problems.push(day);
      }
    }
    expect(problems).toEqual([]);
  });

  it("imports no astronomy module and no other table", () => {
    expect(source.match(/from "[^"]+"/g)).toEqual(['from "../epochDay"']);
  });
});
