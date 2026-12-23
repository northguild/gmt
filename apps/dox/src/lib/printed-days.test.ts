/** A month told as its printed day numbers, against the real library. */
import { lunarLib as lib } from "~/test/lunar-lib";
import {
  PRINTED_DAY_IDS,
  civilDaysOf,
  printedMonth,
  type PrintedDayId,
} from "./printed-days";
import { calendricalReader } from "./lunar-reader";

const calendrical = () => lib.calendrical;
const monthOf = (id: PrintedDayId, year: number, code: string) =>
  printedMonth(calendrical(), id, year, code, null);
const codesOf = (id: PrintedDayId, year: number) =>
  calendricalReader(id, calendrical().adapters[id], calendrical().plain)
    .months(year, [])
    .map((m) => m.code);

/** A month's irregular numbers in the published tables' form: `-n` skipped, `n` repeated. */
const told = (id: PrintedDayId, year: number, code: string): number[] =>
  monthOf(id, year, code).numbers.flatMap((d) =>
    d.kind === "once" ? [] : [d.kind === "skipped" ? -d.number : d.number],
  );

/** The repeated and skipped days of 2012, month M01 to M12, as published. */
const TABLES_2012: Record<PrintedDayId, number[][]> = {
  tibetan: [
    [5, -19],
    [9, -12, -25, 27],
    [-17],
    [3, -10],
    [-13, 29],
    [-6],
    [-9, 25],
    [-1],
    [-5, 20, -29],
    [],
    [-3, 13, -27],
    [17, -21],
  ],
  mongolian: [
    [4, -20],
    [8, -13],
    [-17],
    [2, -11],
    [-14, 28],
    [-6],
    [-9, 25],
    [-2],
    [-6, 20, -29],
    [],
    [-4, 12, -28],
    [15, -22],
  ],
};

describe("the calendars with printed day numbers", () => {
  it("are the registry's", () => {
    expect([...PRINTED_DAY_IDS].sort()).toEqual(["mongolian", "tibetan"]);
  });
});

describe.each(["tibetan", "mongolian"] as const)("%s months", (id) => {
  it("skip and repeat in 2012 what the tables list", () => {
    const codes = codesOf(id, 2012);
    expect(codes).toHaveLength(12);
    expect(codes.map((code) => told(id, 2012, code))).toEqual(TABLES_2012[id]);
  });

  it.each([2024, 2025, 2026])(
    "number every day of %i, and rebuild each date to itself",
    (year) => {
      const { adapters } = calendrical();
      for (const code of codesOf(id, year)) {
        const month = monthOf(id, year, code);
        expect(month.numbers.map((d) => d.number)).toEqual(
          Array.from({ length: 30 }, (_, i) => i + 1),
        );
        const dates = civilDaysOf(month);
        expect(dates).toHaveLength(month.days);
        expect(dates[0]!.date).toBe(month.first);
        for (const { number, date, place } of dates) {
          const which = place === "once" ? undefined : place;
          expect(
            adapters[id].buildFromYear(year, code, number, which).result,
          ).toBe(date);
        }
      }
    },
  );
});

describe("a month the calendar does not hold", () => {
  it.each([
    [1200, "M01"],
    [2025, "M06L"],
    [2025, "M13"],
  ])("year %i %s has no days", (year, code) => {
    expect(monthOf("tibetan", year, code)).toEqual({
      year,
      code,
      first: "",
      days: 0,
      numbers: [],
    });
  });
});

describe("the calls", () => {
  it("lists each day it converted, when asked", () => {
    const calls: string[] = [];
    const month = printedMonth(calendrical(), "tibetan", 2025, "M09", calls);
    const converts = calls.filter((c) =>
      c.startsWith(`convertDateToTibetanCalendar("${month.first}")`),
    );
    expect(converts).toHaveLength(1);
    expect(calls.length).toBeGreaterThanOrEqual(month.days);
  });
});
