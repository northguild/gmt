import { convertDateToBalinesePawukon } from "@northguild/gmt/calendrical/balinese-pawukon";
import { addDate } from "@northguild/gmt/plain/calculate";
import { WEEKDAYS, WEEKS, WUKU } from "./pawukon-names";

/** One whole cycle, from the Sunday of Sinta. */
const CYCLE = Array.from({ length: 210 }, (_, n) =>
  convertDateToBalinesePawukon(addDate("2026-04-05", { days: n }))!,
);

const codesOf = (values: readonly (number | null)[]): number[] =>
  [...new Set(values)]
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);

describe("the names of the Pawukon", () => {
  it("names each wuku the library returns, and no other", () => {
    expect(WUKU.entries.map((e) => e.code)).toEqual(
      codesOf(CYCLE.map((day) => day.wuku)),
    );
    expect(WUKU.textOf(11)).toBe("11 Dungulan");
  });

  it("lists the week days in the order a wuku runs", () => {
    expect(WEEKDAYS.entries.map((e) => e.code)).toEqual(
      CYCLE.slice(0, 7).map((day) => day.dayOfWeek),
    );
  });

  it("lists the ten weeks in order of length, each with its field once", () => {
    expect(WEEKS.map((week) => week.days.entries.length)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    const { day: _day, wuku: _wuku, ...fields } = CYCLE[0]!;
    expect(WEEKS.map((week) => week.field).sort()).toEqual(
      Object.keys(fields).sort(),
    );
    for (const [i, week] of WEEKS.entries()) {
      expect(week.label).toContain(`${i + 1}-day week (`);
    }
  });

  it.each(WEEKS)("names each number of $field, and no other", (week) => {
    expect(week.days.entries.map((e) => e.code).sort((a, b) => a - b)).toEqual(
      codesOf(CYCLE.map((day) => day[week.field])),
    );
  });

  it("has a 1-day week that returns 1 or null", () => {
    expect(new Set(CYCLE.map((day) => day.ekawara))).toEqual(
      new Set([1, null]),
    );
  });

  it("names all ten days of 2000-02-29 as published", () => {
    const day = convertDateToBalinesePawukon("2000-02-29")!;
    expect(WEEKS.map((week) => week.days.nameOf(day[week.field]!))).toEqual([
      "Luang",
      "Pepet",
      "Kajeng",
      "Jaya",
      "Kliwon",
      "Urukung",
      "Anggara",
      "Kala",
      "Dadi",
      "Pati",
    ]);
  });
});
