/** Lent Window Across Years' facts against the real library, and the scan against a counting stub. */
import { LENT_PRESETS } from "~/data/lent-window-presets";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  MAX_CALL_LINES,
  YEAR_COUNT,
  lentWindow,
  type LentFacts,
  type LentYear,
} from "./lent-window";
import { inputOf, presetState } from "./lent-window-state";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const never = new AbortController().signal;
const readyOf = async (id: string) => {
  const preset = LENT_PRESETS.find((p) => p.id === id)!;
  const facts = await lentWindow(lib, inputOf(presetState(preset)), never);
  if (facts === null || facts.kind !== "ready") throw new Error("not ready");
  return facts;
};

const inLeapYear = (year: LentYear): boolean =>
  lib.adapters.burmese.buildFromYear(year.year, "M03L", 1).result !== "";

describe("lentWindow", () => {
  it.each(["from-1374", "from-1384", "from-1385"])(
    "keeps the same length in all eight years of %s, and adding the months lands on the end",
    async (id) => {
      const { years } = await readyOf(id);
      expect(years).toHaveLength(YEAR_COUNT);
      const lengths = new Set(years.map((y) => y.days));
      expect(lengths.size).toBe(1);
      expect(lengths.has(null)).toBe(false);
      expect(new Set(years.map((y) => y.months)).size).toBe(1);
      expect(years.every((y) => y.addLands === true)).toBe(true);
      expect(new Set(years.map((y) => y.from)).size).toBe(YEAR_COUNT);
    },
  );

  it("marks the extra month exactly in the years that have one", async () => {
    const { years } = await readyOf("from-1374");
    for (const year of years) {
      expect(year.leap !== null).toBe(inLeapYear(year));
      if (year.leap !== null) {
        expect(year.leap.monthCode).toBe("M03L");
        expect(year.monthCode).toBe("M04");
        expect(year.month).toBe("5");
        expect(year.leap.month).toBe("4");
        expect(year.leap.bar).not.toBeNull();
      }
    }
    expect(years.some((y) => y.leap !== null)).toBe(true);
    expect(years.some((y) => y.leap === null)).toBe(true);
  });

  it("reads no date in each year without the extra month when the window starts in it", async () => {
    const { years } = await readyOf("extra-month");
    for (const year of years) {
      expect(year.from === "").toBe(!inLeapYear(year));
      if (year.from === "") {
        expect(year.bar).toBeNull();
        expect(year.days).toBeNull();
        expect(year.addLands).toBeNull();
      }
    }
    expect(years.some((y) => y.from === "")).toBe(true);
  });

  it("keeps every bar and tick inside the axis, and the axis does not depend on the chosen year", async () => {
    const { years, ticks } = await readyOf("from-1374");
    for (const year of years) {
      const bar = year.bar!;
      expect(bar.at).toBeGreaterThanOrEqual(0);
      expect(bar.at + bar.span).toBeLessThanOrEqual(1.000001);
    }
    expect(ticks.length).toBeGreaterThan(1);
    expect(ticks[0]!.at).toBeCloseTo(0);
    expect(ticks[ticks.length - 1]!.at).toBeCloseTo(1);
    const again = await readyOf("from-1374");
    expect(again.ticks).toEqual(ticks);
  });

  it("refuses text the library cannot be asked about", async () => {
    const input = inputOf(presetState(LENT_PRESETS[0]!));
    const bad: LentFacts[] = [];
    for (const next of [
      { ...input, firstYear: "abc" },
      { ...input, start: { ...input.start, day: "x" } },
      { ...input, end: { ...input.end, monthCode: "" } },
    ]) {
      bad.push((await lentWindow(lib, next, never))!);
    }
    expect(bad.map((f) => f.kind)).toEqual(["refused", "refused", "refused"]);
  });

  it("answers a year the library does not read without a date", async () => {
    const input = { ...inputOf(presetState(LENT_PRESETS[0]!)), firstYear: "5" };
    const facts = await lentWindow(lib, input, never);
    if (facts === null || facts.kind !== "ready") throw new Error("not ready");
    expect(facts.years.every((y) => !y.inRange && y.from === "")).toBe(true);
  });

  it("prints no more call lines than a year reserves", async () => {
    for (const preset of LENT_PRESETS) {
      const { years } = await readyOf(preset.id);
      for (const year of years) {
        expect(year.calls.length).toBeLessThanOrEqual(MAX_CALL_LINES);
      }
    }
  });

  it("stops reading when the signal aborts, and reads no year after it", async () => {
    let reads = 0;
    const real = lib.adapters.burmese;
    const stub = {
      adapters: {
        burmese: {
          ...real,
          buildFromYear: (...args: Parameters<typeof real.buildFromYear>) => {
            reads += 1;
            return real.buildFromYear(...args);
          },
        },
      },
      plain: lib.plain,
    } as unknown as CalendricalLib;
    const control = new AbortController();
    let turns = 0;
    const slicer = {
      turn: async () => {
        turns += 1;
        if (turns === 2) control.abort();
      },
    };
    const facts = await lentWindow(
      stub,
      inputOf(presetState(LENT_PRESETS[0]!)),
      control.signal,
      slicer,
    );
    expect(facts).toBeNull();
    const after = reads;
    await Promise.resolve();
    expect(reads).toBe(after);
    expect(turns).toBe(2);
  });
});
