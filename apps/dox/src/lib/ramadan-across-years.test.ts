/**
 * The facts against the real library: each preset, the first days the library's own table gives for
 * 1443 to 1448, the ISO year with two, the ends of the calendar's years and a value at fault.
 */
import { RAMADAN_PRESETS } from "~/data/ramadan-across-years-presets";
import { printCalls } from "./calendrical-text";
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";
import {
  MAX_CALL_LINES,
  ramadanYears,
  type RamadanFacts,
  type RamadanInput,
} from "./ramadan-across-years";
import {
  filled,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "./ramadan-across-years-state";

let lib: CrescentLib;
beforeAll(async () => {
  lib = await loadCrescentLib();
});

const signal = new AbortController().signal;
const TODAY = "2026-01-01";

const read = async (
  change: Partial<RamadanInput> = {},
): Promise<RamadanFacts> =>
  (await ramadanYears(
    lib,
    {
      firstYear: "1447",
      criterion: { example: "kuala-lumpur" },
      today: TODAY,
      ...change,
    },
    signal,
  ))!;

const longestCalls = (facts: RamadanFacts): number =>
  Math.max(
    ...facts.years.map(
      (y) => printCalls([...y.calls, ...facts.problemCalls]).split("\n").length,
    ),
  );

describe("the eight years", () => {
  it("opens with each year's first and last day, length and move", async () => {
    const facts = await read();
    expect(facts.years.map((y) => y.year)).toEqual([
      1447, 1448, 1449, 1450, 1451, 1452, 1453, 1454,
    ]);
    expect(facts.years[0]).toMatchObject({
      first: "2026-02-19",
      last: "2026-03-20",
      nextMonth: "2026-03-21",
      days: 30,
    });
    expect(facts.years[1]).toMatchObject({
      first: "2027-02-08",
      daysEarlier: 11,
    });
    for (const year of facts.years) {
      expect([29, 30]).toContain(year.days);
      expect([10, 11, 12]).toContain(year.daysEarlier);
    }
  });

  it("gives the library's first days for 1443 to 1448", async () => {
    const facts = await read({ firstYear: "1443" });
    expect(facts.years.slice(0, 6).map((y) => y.first)).toEqual([
      "2022-04-03",
      "2023-03-23",
      "2024-03-12",
      "2025-03-02",
      "2026-02-19",
      "2027-02-08",
    ]);
  });

  it("names the ISO year the month begins twice in", async () => {
    const facts = await read();
    expect(facts.twice).toEqual({
      isoYear: "2030",
      first: facts.years[4]!.first,
      second: facts.years[5]!.first,
    });
    expect(facts.twice!.first).toMatch(/^2030-01-/);
    expect(facts.twice!.second).toMatch(/^2030-12-/);
  });

  it("finds the next first day only when the one before it has passed", async () => {
    const next = async (today: string) => (await read({ today })).next;
    expect(await next(TODAY)).toEqual({ first: "2026-02-19", year: 1447 });
    expect(await next("2026-02-19")).toEqual({
      first: "2026-02-19",
      year: 1447,
    });
    expect(await next("2026-02-20")).toEqual({
      first: "2027-02-08",
      year: 1448,
    });
    expect(await next("2024-01-01")).toBeNull();
    expect(await next("2040-01-01")).toBeNull();
  });

  it("reads the first and the last years of the calendar", async () => {
    const first = await read({ firstYear: "1438" });
    expect(first.years[0]!.daysEarlier).toBeNull();
    expect(first.years[1]!.daysEarlier).not.toBeNull();
    const last = await read({ firstYear: "1624" });
    expect(last.years.every((y) => y.status === "date")).toBe(true);
    expect(last.years[7]!.year).toBe(1631);
  });

  it("leaves the years past the calendar undated", async () => {
    const facts = await read({ firstYear: "1630" });
    expect(facts.years.map((y) => y.status).slice(0, 3)).toEqual([
      "date",
      "date",
      "past",
    ]);
  });

  it("blames the value the library does not take", async () => {
    const facts = await read({
      criterion: { example: "kuala-lumpur", latitude: "200" },
    });
    expect(facts.problem).toEqual({ field: "latitude", code: "refused" });
    expect(facts.years.every((y) => y.status === "refused")).toBe(true);
    expect(longestCalls(facts)).toBeLessThanOrEqual(MAX_CALL_LINES);
  });

  it("says a value gives no date", async () => {
    const facts = await read({
      criterion: { example: "kuala-lumpur", altitude: "60" },
    });
    expect(facts.problem).toEqual({ field: "altitude", code: "no-date" });
    expect(facts.years.every((y) => y.status === "no-date")).toBe(true);
    expect(longestCalls(facts)).toBeLessThanOrEqual(MAX_CALL_LINES);
  });

  it("asks the library nothing for text that is no number or no year", async () => {
    const typed = await read({
      criterion: { example: "kuala-lumpur", altitude: "x" },
    });
    expect(typed.problem).toEqual({ field: "altitude", code: "not-a-number" });
    const year = await read({ firstYear: "1700" });
    expect(year).toMatchObject({ firstYear: null, years: [], problem: null });
  });

  it("stops between two years once aborted", async () => {
    const controller = new AbortController();
    let turns = 0;
    const facts = await ramadanYears(
      lib,
      {
        firstYear: "1447",
        criterion: { example: "kuala-lumpur" },
        today: TODAY,
      },
      controller.signal,
      {
        turn: async () => {
          turns += 1;
          controller.abort();
        },
      },
    );
    expect(facts).toBeNull();
    expect(turns).toBe(1);
  });
});

describe("the presets", () => {
  it("each reads eight dated years in no more lines than the frame holds", async () => {
    for (const preset of RAMADAN_PRESETS) {
      const state = filled(lib, presetState(preset));
      const facts = await read({
        firstYear: state.firstYear,
        criterion: state.criterion,
      });
      expect(facts.years.every((y) => y.status === "date")).toBe(true);
      expect(longestCalls(facts)).toBeLessThanOrEqual(MAX_CALL_LINES);
    }
  });

  it("is matched by the state it makes, and written to a link by name", () => {
    for (const preset of RAMADAN_PRESETS) {
      const state = filled(lib, presetState(preset));
      expect(matchPreset(state)).toBe(preset.id);
      expect(permalinkOf(state)).toEqual({ preset: preset.id });
    }
  });

  it("writes a state of the reader's own as its keys", () => {
    const state = filled(
      lib,
      readArgs({ firstYear: 1500, year: 1502, altitude: "4" }),
    );
    expect(matchPreset(state)).toBe("custom");
    expect(permalinkOf(state)).toEqual({
      firstYear: "1500",
      year: "1502",
      altitude: "4",
      example: "kuala-lumpur",
    });
    expect(filled(lib, readArgs(permalinkOf(state)))).toEqual(state);
  });
});
