import { PAIR, LOSAR_PRESETS } from "~/data/losar-and-tsagaan-sar-presets";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import type { KnownLunarYears } from "./lunar-scan";
import {
  chosenFacts,
  findSplit,
  scanWindow,
  windowBounds,
  windowFacts,
  windowOf,
  WINDOW,
  type YearPair,
} from "./losar-and-tsagaan-sar";

const now = { turn: async () => {} };
let lib: CalendricalLib;
const known: KnownLunarYears = new Map();

beforeAll(async () => {
  lib = await loadCalendricalLib();
});

async function windowAt(from: number) {
  await scanWindow(lib, PAIR, from, known, now);
  return windowFacts(lib, PAIR, from, known);
}

async function yearAt(year: number): Promise<YearPair> {
  const from = windowOf(PAIR, year);
  const facts = await windowAt(from);
  return facts.years[year - from]!;
}

const both = (a: string, b: string, apart: number, gap: string) =>
  expect.objectContaining({ kind: "both", a, b, apart, gap });

describe("Losar and Tsagaan Sar facts", () => {
  it.each([
    [2026, "2026-02-18", "2026-02-18", 0, "same"],
    [2025, "2025-02-28", "2025-03-01", 1, "days"],
    [2022, "2022-03-03", "2022-02-02", -29, "month"],
    [2006, "2006-02-28", "2006-01-30", -29, "month"],
  ])("reads the preset year %s", async (year, a, b, apart, gap) => {
    expect(await yearAt(year)).toEqual(both(a, b, apart, gap));
  });

  it("holds a preset for each of those years", () => {
    expect(LOSAR_PRESETS.map((p) => p.year)).toEqual([2026, 2025, 2022, 2006]);
  });

  // The New Years a source gives for each calendar.
  it.each([
    [1927, "1927-03-04"],
    [1954, "1954-02-04"],
    [1992, "1992-03-05"],
    [2000, "2000-02-06"],
    [2024, "2024-02-10"],
    [2025, "2025-02-28"],
    [2026, "2026-02-18"],
    [2046, "2046-02-06"],
  ])("puts the sourced Losar of %s on its row", async (year, iso) => {
    expect(await yearAt(year)).toMatchObject({ a: iso });
  });

  it.each([
    [1989, "1989-02-07"],
    [2000, "2000-02-06"],
    [2003, "2003-02-02"],
    [2006, "2006-01-30"],
    [2014, "2014-01-31"],
    [2022, "2022-02-02"],
    [2025, "2025-03-01"],
    [2026, "2026-02-18"],
  ])("puts the sourced Tsagaan Sar of %s on its row", async (year, iso) => {
    expect(await yearAt(year)).toMatchObject({ b: iso });
  });

  it.each([2003, 2006, 2011, 2014, 2022])(
    "has %s a month apart",
    async (year) => {
      expect(await yearAt(year)).toMatchObject({ gap: "month" });
    },
  );

  it("splits 1950 to 2050 into 73 same, 9 a day apart and 19 a month apart", async () => {
    const counts = { same: 0, days: 0, month: 0 };
    const apart = new Set<number>();
    for (let year = 1950; year <= 2050; year += 1) {
      const pair = await yearAt(year);
      if (pair.kind !== "both") throw new Error(`${year} is missing a date`);
      counts[pair.gap] += 1;
      if (pair.gap === "days") apart.add(Math.abs(pair.apart));
    }
    expect(counts).toEqual({ same: 73, days: 9, month: 19 });
    expect([...apart]).toEqual([1]);
  });

  it("keeps 24 rows where the window starts before a calendar does", async () => {
    const { min } = windowBounds(PAIR);
    const facts = await windowAt(min - 7);
    expect(facts.years).toHaveLength(WINDOW);
    expect(facts.years[0]).toEqual({
      kind: "missing",
      year: min - 7,
      which: "b",
      a: expect.stringMatching(/^\d{4}-\d\d-\d\d$/),
      b: null,
    });
    expect(facts.years[7]).toMatchObject({ kind: "both" });
    expect(facts.counts.missing).toBe(7);
  });

  it("counts the window and fixes the axis over its widest dates", async () => {
    const facts = await windowAt(2003);
    const { same, days, month, missing } = facts.counts;
    expect(same + days + month + missing).toBe(WINDOW);
    expect(facts.axis!.min).toBeLessThan(31);
    expect(facts.axis!.max).toBeGreaterThan(60);
  });

  it("cuts the chosen year into both calendars' months and marks where they differ", async () => {
    await scanWindow(lib, PAIR, windowOf(PAIR, 2022), known, now);
    const chosen = chosenFacts(lib, PAIR, 2022, known, new Map());
    expect(chosen.first).toBe("2022-02-02");
    const [a, b] = chosen.months;
    expect(b![0]).toMatchObject({ code: "M01", from: 0, opensYear: true });
    expect(a!.find((m) => m.opensYear)).toMatchObject({
      first: "2022-03-03",
      from: 29,
    });
    expect(chosen.stretches[0]).toMatchObject({ from: 0 });
    expect(chosen.calls.join("\n")).toContain(
      'diffDate("2022-03-03", "2022-02-02"',
    );
  });

  it("finds the next and the previous year they differ, and stops at the ends", async () => {
    const bounds = windowBounds(PAIR);
    const find = (year: number, step: 1 | -1) =>
      findSplit(lib, PAIR, year, step, bounds, known, now);
    expect(await find(2024, 1)).toBe(2025);
    expect(await find(2024, -1)).toBe(2022);
    expect(await find(bounds.min, -1)).toBeNull();
  });

  it("stops a search whose signal aborted", async () => {
    const stop = new AbortController();
    stop.abort();
    expect(
      await findSplit(
        lib,
        PAIR,
        2090,
        1,
        windowBounds(PAIR),
        new Map(),
        now,
        stop.signal,
      ),
    ).toBeNull();
  });
});
