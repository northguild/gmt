/**
 * What When Each Solar Month Begins shows, read as a reader reads it: the plates, the line under
 * them, the one sentence, and each lane's first day of a month.
 */
import { loadSolarStartsLib, type SolarStartsLib } from "./solar-starts-lib";
import { startsOf, type SolarMonths } from "./when-each-solar-month-begins";
import {
  monthContent,
  NO_OFFICIAL,
  platesOf,
  summaryOf,
} from "./when-each-solar-month-begins-view";

let lib: SolarStartsLib;
beforeAll(async () => {
  lib = await loadSolarStartsLib();
});

const read = (date: string) => startsOf(lib, date) as SolarMonths;
const day = (iso: string) => iso.slice(-2);
const write = { dayOf: day, dateOf: day };

describe("the line under the plates", () => {
  const line = (date: string) =>
    (platesOf(read(date)) as { line: string }).line;

  it("counts the different day numbers", () => {
    expect(line("2026-04-14")).toBe(
      "Two different day numbers across the five calendars.",
    );
    expect(line("2026-12-24")).toBe(
      "Two different day numbers across the five calendars.",
    );
    expect(line("1943-04-14")).toBe(
      "One calendar here has a date for this day.",
    );
  });

  it("says a predicted Nepal date has no official calendar", () => {
    expect(line("2027-04-14")).toContain(
      `Bikram Sambat (Nepal): ${NO_OFFICIAL}`,
    );
    expect(line("2027-04-13")).not.toContain(NO_OFFICIAL);
  });
});

describe("the hatched edge", () => {
  const differs = (date: string) =>
    (platesOf(read(date)) as { differs?: string }).differs;

  it("marks the day numbers, and only when they differ", () => {
    expect(differs("2026-04-14")).toBe("bottom");
    expect(differs("1943-04-14")).toBeUndefined();
  });
});

describe("the sentence", () => {
  it("names every calendar's day, month and year", () => {
    expect(summaryOf(read("2026-04-14"))).toContain(
      "Bengali (West Bengal): day 30 of M12 Chaitra 1432",
    );
    expect(summaryOf(read("2027-04-14"))).toContain(
      "Bikram Sambat (Nepal): day 1 of M01 Vaishakh 2084, prediction",
    );
    expect(summaryOf(startsOf(lib, ""))).toBe("The text is not a date.");
  });
});

describe("the tables of month starts", () => {
  it("name each lane's first day of a month with its ISO day", () => {
    const { lanes } = monthContent(read("2026-04-14"), true, write);
    const marks = lanes[0]!.marks.map((m) => m.label);
    expect(marks).toContain("Day 1 of M01 Vaisakha 1433 is 2026-04-15");
  });
});
