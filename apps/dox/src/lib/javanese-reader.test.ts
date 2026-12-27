import { loadJavaneseLib, type JavaneseLib } from "./javanese-lib";
import {
  buildDay,
  findOnOrAfter,
  findOnOrBefore,
  javaneseDateText,
  readEach,
  readersJavaneseYear,
  readWeton,
  wetonText,
} from "./javanese-reader";

let lib: JavaneseLib;
beforeAll(async () => {
  lib = await loadJavaneseLib();
});

const dates = (iso: string) =>
  readEach(lib, iso).map(({ date }) => date && javaneseDateText(date));

describe("readEach", () => {
  it.each([
    ["2026-06-17", "1 Sura 1960", "30 Besar 1959"],
    ["1936-03-23", null, "29 Besar 1866"],
    ["1936-03-24", "1 Sura 1867", "30 Besar 1866"],
    ["2052-08-25", "29 Besar 1986", "28 Besar 1986"],
    ["2052-08-26", null, "29 Besar 1986"],
    ["1819-10-19", null, null],
    ["1819-10-20", null, "1 Sura 1747"],
  ])("reads %s in both counts", (iso, asapon, aboge) => {
    expect(dates(iso)).toEqual([asapon, aboge]);
  });

  it("prints a call for each count, Asapon first", () => {
    expect(readEach(lib, "2026-06-17").map((row) => row.call.call)).toEqual([
      'convertDateToJavaneseCalendar("2026-06-17", "asapon")',
      'convertDateToJavaneseCalendar("2026-06-17", "aboge")',
    ]);
  });

  it("gives two nulls for text that is no date", () => {
    expect(dates("2026-02-30")).toEqual([null, null]);
    expect(lib.calendar.isValidDate("2026-02-30")).toBe(false);
  });
});

describe("buildDay", () => {
  it("builds a Javanese date in each count", () => {
    const rows = buildDay(lib, { year: 1960, monthCode: "M03", day: 12 });
    expect(rows.map((row) => [row.kurup, row.iso])).toEqual([
      ["asapon", "2026-08-26"],
      ["aboge", "2026-08-27"],
    ]);
  });
});

describe("the weton", () => {
  it("reads a date's weekday and pasaran", () => {
    const { weton, call } = readWeton(lib, "2026-06-17");
    expect(weton && wetonText(weton)).toBe("Wednesday Kliwon");
    expect(call.call).toBe('convertDateToJavaneseWeton("2026-06-17")');
    expect(readWeton(lib, "").weton).toBeNull();
  });

  it("finds a date on or after and on or before, printing the two numbers", () => {
    const tuesdayKliwon = { dayOfWeek: 2, pasaran: 5 } as const;
    expect(findOnOrAfter(lib, tuesdayKliwon, "2026-12-27").date).toBe(
      "2026-12-29",
    );
    expect(findOnOrBefore(lib, tuesdayKliwon, "2026-12-27")).toEqual({
      date: "2026-11-24",
      call: 'buildDateFromJavaneseWetonOnOrBefore({ dayOfWeek: 2, pasaran: 5 }, "2026-12-27")',
    });
  });

  it("finds a matching date on itself both ways", () => {
    const { weton } = readWeton(lib, "2026-06-17");
    expect(findOnOrAfter(lib, weton!, "2026-06-17").date).toBe("2026-06-17");
    expect(findOnOrBefore(lib, weton!, "2026-06-17").date).toBe("2026-06-17");
  });
});

describe("readersJavaneseYear", () => {
  it.each([
    ["2026-06-17", 1960],
    ["2052-08-26", 1986],
    ["1819-10-19", null],
  ])("opens on the year of %s", (today, year) => {
    expect(readersJavaneseYear(lib, today)).toBe(year);
  });
});
