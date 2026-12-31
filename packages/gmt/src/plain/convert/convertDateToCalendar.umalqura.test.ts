import { describe, expect, it } from "vitest";
import { Temporal } from "../../internal/temporal";
import { parseDayFromCalendarDate } from "../parse/parseDayFromCalendarDate";
import { parseMonthCodeFromCalendarDate } from "../parse/parseMonthCodeFromCalendarDate";
import { parseYearFromCalendarDate } from "../parse/parseYearFromCalendarDate";
import { convertDateToCalendar } from "./convertDateToCalendar";

/*
 * The years 1420 to 1450 AH of the printed Umm al-Qura calendar, one per line: the ISO date of
 * 1 Muharram and a digit for each month (1 for 30 days, 0 for 29). Source: R.H. van Gent,
 * https://webspace.science.uu.nl/~gent0113/islam/ummalqura.htm
 */
const PRINTED_FIRST_YEAR = 1420;
const PRINTED = `
1999-04-17 010010111101
2000-04-06 001000111101
2001-03-26 100100011101
2002-03-15 101010010101
2003-03-04 101101001010
2004-02-21 101101011010
2005-02-10 010101101101
2006-01-31 001010110110
2007-01-20 100100111011
2008-01-10 010010011011
2008-12-29 011001010101
2009-12-18 011010101001
2010-12-07 011101010100
2011-11-26 101101101010
2012-11-15 010101101100
2013-11-04 101010101101
2014-10-25 010101010101
2015-10-14 101100101001
2016-10-02 101110010010
2017-09-21 101110101001
2018-09-11 010111010100
2019-08-31 101011011010
2020-08-20 010101011010
2021-08-09 101010101011
2022-07-30 010110010101
2023-07-19 011101001001
2024-07-07 011101100100
2025-06-26 101110101010
2026-06-16 010110110101
2027-06-06 001010110110
2028-05-25 101001010110
`;

/** Every month of the printed calendar: its year, month code, first day, last day and length. */
const MONTHS = PRINTED.trim()
  .split("\n")
  .flatMap((line, index) => {
    const [newYear = "", lengths = ""] = line.split(" ");
    let start = Temporal.PlainDate.from(newYear);
    return [...lengths].map((long, month) => {
      const days = 29 + Number(long);
      const first = start;
      start = start.add({ days });
      return {
        year: String(PRINTED_FIRST_YEAR + index),
        monthCode: `M${String(month + 1).padStart(2, "0")}`,
        first: first.toString(),
        last: start.subtract({ days: 1 }).toString(),
        days: String(days),
      };
    });
  });

/** The year, month code and day a date reads as in the Umm al-Qura calendar. */
function fieldsOf(isoDate: string): string[] {
  const value = convertDateToCalendar(isoDate, "islamic-umalqura");
  return [
    parseYearFromCalendarDate(value),
    parseMonthCodeFromCalendarDate(value),
    parseDayFromCalendarDate(value),
  ];
}

describe("convertDateToCalendar reads the printed Umm al-Qura months of 1420 to 1450 AH", () => {
  it("holds 372 months, the last one ending on 2029-05-13", () => {
    expect(MONTHS).toHaveLength(372);
    expect(MONTHS.at(-1)?.last).toBe("2029-05-13");
  });

  it("the first day of each month is day 1", () => {
    expect(MONTHS.map(({ first }) => fieldsOf(first))).toEqual(
      MONTHS.map(({ year, monthCode }) => [year, monthCode, "1"]),
    );
  });

  it("the last day of each month is its length", () => {
    expect(MONTHS.map(({ last }) => fieldsOf(last))).toEqual(
      MONTHS.map(({ year, monthCode, days }) => [year, monthCode, days]),
    );
  });
});

// The Intl era and monthCode proposal gives this calendar its own months from 1300 to 1600 AH.
// test262 intl402/Temporal/PlainDate/from/extreme-dates.js checks these two dates inside them; the
// ISO dates are Chromium 153.0.8010.12's.
describe("convertDateToCalendar at the first and last date test262 checks", () => {
  it.each`
    iso             | value                                  | source
    ${"1882-11-12"} | ${"1882-11-12[u-ca=islamic-umalqura]"} | ${"AH 1300-M01-01"}
    ${"2077-11-16"} | ${"2077-11-16[u-ca=islamic-umalqura]"} | ${"AH 1500-M12-30"}
  `("converts $iso to $value and back ($source)", ({ iso, value }) => {
    expect(convertDateToCalendar(iso, "islamic-umalqura")).toBe(value);
    expect(convertDateToCalendar(value, "iso8601")).toBe(iso);
  });
});
