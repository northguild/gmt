import { SPLIT_PRESETS } from "~/data/bangla-rule-split-presets";
import {
  aloneStretches,
  isSeeded,
  matchPreset,
  permalinkOf,
  readArgs,
  splitFacts,
  yearStanding,
} from "./bangla-rule-split";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";
import { RULES } from "./bangla-reader";

let lib: BanglaLib;
beforeAll(async () => {
  lib = await loadBanglaLib();
});

const AGREE = "All three rules give this Bangla date.";
const THREE = "The three rules give three Bangla dates.";
const alone = (rule: string) => `The ${rule} rule gives another Bangla date.`;

describe("splitFacts", () => {
  it.each([
    ["2019-10-16", "1426 M06 30", "1426 M07 1", "1426 M06 31", 3, THREE],
    ["1990-04-14", "1396 M12 31", "1397 M01 1", "1397 M01 1", 2, alone("1988")],
    [
      "2024-03-14",
      "1430 M11 30",
      "1430 M11 31",
      "1430 M11 30",
      2,
      alone("1994"),
    ],
    ["2026-04-14", "1432 M12 31", "1433 M01 1", "1433 M01 1", 2, alone("1988")],
    ["2026-02-21", "1432 M11 9", "1432 M11 9", "1432 M11 8", 2, alone("2019")],
    ["2026-12-23", "1433 M09 8", "1433 M09 9", "1433 M09 8", 2, alone("1994")],
    ["2026-03-15", "1432 M12 1", "1432 M12 1", "1432 M12 1", 1, AGREE],
  ])("reads %s under all three rules", (date, a, b, c, answers, line) => {
    const facts = splitFacts(lib, date);
    expect(facts.plates.map((plate) => plate.top)).toEqual([a, b, c]);
    expect(facts.reading?.answers).toBe(answers);
    expect(facts.line).toBe(line);
  });

  it("writes the month and its length under each date", () => {
    expect(splitFacts(lib, "2019-10-16").plates.map((p) => p.bottom)).toEqual([
      "Ashwin, 30-day month",
      "Kartik, 30-day month",
      "Ashwin, 31-day month",
    ]);
  });

  it("prints one call for each rule", () => {
    const lines = splitFacts(lib, "2019-10-16").calls.split("\n");
    expect(lines).toHaveLength(3);
    for (const [i, rule] of RULES.entries()) {
      expect(lines[i]).toContain(
        `convertDateToBanglaCalendar("2019-10-16", "${rule}")`,
      );
    }
  });

  it.each(["", "2024-02-30", "next week"])(
    "gives no reading and no plate for %j",
    (date) => {
      const facts = splitFacts(lib, date);
      expect(facts.reading).toBeNull();
      expect(facts.plates).toEqual([]);
      expect(facts.line).toBe("");
    },
  );
});

describe("yearStanding", () => {
  const stretches = (year: number, rule: (typeof RULES)[number]) =>
    aloneStretches(yearStanding(lib, year), rule).map((s) => [s.from, s.to]);

  it("finds where each rule stands alone in 2025", () => {
    expect(stretches(2025, "1988")).toEqual([]);
    expect(stretches(2025, "1994")).toEqual([]);
    expect(stretches(2025, "2019")).toEqual([
      ["2025-01-01", "2025-03-14"],
      ["2025-10-16", "2025-12-31"],
    ]);
  });

  it("finds where each rule stands alone in 2026, three answers included", () => {
    expect(stretches(2026, "1988")).toEqual([["2026-04-14", "2026-10-16"]]);
    expect(stretches(2026, "1994")).toEqual([["2026-10-16", "2026-12-31"]]);
    expect(stretches(2026, "2019")).toEqual([
      ["2026-01-01", "2026-03-14"],
      ["2026-10-16", "2026-10-16"],
    ]);
  });

  it("counts the days of a stretch from its dates", () => {
    const year = yearStanding(lib, 2026);
    expect(aloneStretches(year, "2019")[0]?.days).toBe(31 + 28 + 14);
  });

  it("tells a day of three answers from a day a rule is alone", () => {
    const { window, runs } = yearStanding(lib, 2026);
    const at = window.dates.indexOf("2026-10-16");
    for (const rule of RULES) {
      const run = runs[rule].find((r) => r.from <= at && at <= r.to);
      expect(run?.key).toBe("three");
    }
  });

  it("holds no day for a year the library cannot write", () => {
    const year = yearStanding(lib, 999999999);
    expect(year.window.dates).toEqual([]);
    expect(RULES.flatMap((rule) => year.runs[rule])).toEqual([]);
  });
});

describe("the Bangla Rule Split's arguments", () => {
  it("open on the given date, else the preset's, else today", () => {
    expect(readArgs({ date: "2024-03-14" }, "2026-12-23").date).toBe(
      "2024-03-14",
    );
    expect(readArgs({ preset: "three-answers" }, "2026-12-23").date).toBe(
      "2019-10-16",
    );
    expect(readArgs({ preset: "none" }, "2026-12-23").date).toBe("2026-12-23");
    expect(readArgs({ date: "" }, "2026-12-23").date).toBe("");
  });

  it("round-trip through the permalink", () => {
    expect(permalinkOf(readArgs({ date: "x" }, ""))).toEqual({ date: "x" });
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ preset: "february" })).toBe(true);
  });

  it("name the preset that holds the date, else custom", () => {
    for (const preset of SPLIT_PRESETS) {
      expect(matchPreset(preset.date)).toBe(preset.id);
    }
    expect(matchPreset("2026-12-23")).toBe("custom");
  });
});
