/** The Calendar Lag Ruler's facts against the real library, one test per kind of reading. */
import {
  CUSTOM_PRESET_ID,
  LAG_PRESETS,
  MAX_CALL_LINES,
  isSeeded,
  isoJan1,
  lagAt,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  readingText,
  runText,
  stepsBetween,
  yearFacts,
} from "./calendar-lag-ruler";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const jan1 = (year: number, id: "julian" | "revised-julian"): string => {
  const reading = lagAt(lib, id, isoJan1(year));
  if (reading === null) throw new Error("refused");
  return readingText(reading);
};

describe("lagAt", () => {
  // Expected values pasted from the built library.
  it.each([
    [2024, "julian", "13 days after ISO"],
    [2024, "revised-julian", "same day as ISO"],
    [1582, "julian", "10 days after ISO"],
    [1582, "revised-julian", "1 day after ISO"],
    [2801, "revised-julian", "1 day before ISO"],
  ] as const)("reads 1 January %i in %s as %s", (year, id, want) => {
    expect(jan1(year, id)).toBe(want);
  });

  it("reads no date for a day the calendar does not have", () => {
    const reading = lagAt(lib, "revised-julian", "2800-02-29");
    expect(reading?.kind).toBe("no-date");
    const none = stepsBetween(
      lib,
      "revised-julian",
      "2800-01-01",
      "2801-01-01",
    );
    expect(none?.map((s) => [s.iso, readingText(s.after)])).toEqual([
      ["2800-02-29", "no date"],
      ["2800-03-01", "1 day before ISO"],
    ]);
  });

  it("reads text the library refuses as null", () => {
    expect(lagAt(lib, "julian", "not a date")).toBeNull();
  });

  it("labels a run with its short form", () => {
    expect(runText(lagAt(lib, "julian", "2024-01-01")!)).toBe("13 d");
  });
});

describe("stepsBetween", () => {
  it("finds the first ISO day of the new lag, and the reading either side", () => {
    const steps = stepsBetween(lib, "julian", "2100-01-01", "2101-01-01")!;
    expect(steps.map((s) => s.iso)).toEqual(["2100-03-01"]);
    const [step] = steps;
    expect(lagAt(lib, "julian", "2100-02-28")).toMatchObject({ days: 13 });
    expect(lagAt(lib, "julian", step!.iso)).toMatchObject({ days: 14 });
    expect(readingText(step!.before)).toBe("13 days after ISO");
    expect(readingText(step!.after)).toBe("14 days after ISO");
  });

  it("finds no step in a year where the lag holds", () => {
    expect(stepsBetween(lib, "julian", "2024-01-01", "2025-01-01")).toEqual([]);
  });
});

describe("yearFacts", () => {
  it("reads both calendars with every call it made", () => {
    const facts = yearFacts(lib, 2100)!;
    expect(facts.rows.map((r) => r.id)).toEqual(["julian", "revised-julian"]);
    expect(facts.calls.length).toBeGreaterThan(0);
    expect(facts.calls.length).toBeLessThanOrEqual(MAX_CALL_LINES);
  });

  it("is null for a year the library refuses", () => {
    expect(yearFacts(lib, Number.NaN)).toBeNull();
  });

  it.each(LAG_PRESETS.filter((p) => p.year !== null))(
    "reads the preset $id",
    (preset) => {
      expect(yearFacts(lib, preset.year!)).not.toBeNull();
    },
  );
});

describe("args", () => {
  it("opens a preset on its year", () => {
    expect(presetState(LAG_PRESETS[1]!, 2030)).toEqual({ year: "2100" });
    expect(presetState(LAG_PRESETS.at(-1)!, 2030)).toEqual({ year: "2030" });
  });

  it("reads a typed year, a year as text and a preset", () => {
    expect(readArgs({ year: 1900 }, 2030)).toEqual({ year: "1900" });
    expect(readArgs({ year: "1900" }, 2030)).toEqual({ year: "1900" });
    expect(readArgs({ preset: "year-1582" }, 2030)).toEqual({ year: "1582" });
    expect(readArgs({ year: "abc" }, 2030)).toEqual({ year: "abc" });
    expect(readArgs({}, 2030)).toEqual({ year: "2030" });
  });

  it("knows what seeds the widget", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: 2000 })).toBe(true);
  });

  it("round-trips a state through its permalink", () => {
    expect(permalinkOf({ year: "2100" }, 2030)).toEqual({
      preset: "year-2100",
    });
    expect(matchPreset({ year: "1234" }, 2030)).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf({ year: "1234" }, 2030)).toEqual({ year: "1234" });
  });
});
