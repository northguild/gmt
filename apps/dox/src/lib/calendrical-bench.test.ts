/** The Calendrical Arithmetic Bench's facts against the real library, one test per fact kind. */
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  BENCH_PRESETS,
  CUSTOM_PRESET_ID,
  MAX_CALL_LINES,
  benchFacts,
  differingRows,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  unitsOf,
  verdictSamples,
  verdictText,
  type BenchInput,
} from "./calendrical-bench";
import { printCalls } from "./calendrical-text";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const preset = (id: string): BenchInput =>
  presetState(BENCH_PRESETS.find((p) => p.id === id)!);

const resultsOf = (input: BenchInput): string[] => {
  const facts = benchFacts(lib, input);
  if (facts.kind !== "done") throw new Error(facts.kind);
  return facts.rows.map((r) => r.result.result);
};

// Expected values pasted from the built library: ISO first, then each calendar by its label, as
// Armenian, Baháʼí, Bikram Sambat, Burmese, Julian, Khmer lunar, Lao lunar, Mongolian, Nanakshahi,
// Revised Julian, Thai lunar, Tibetan, Vietnamese.
const EXPECTED = [
  [
    "leap-day-plus-year",
    [
      "2101-03-14",
      "2101-03-14",
      "2101-03-15",
      "2101-03-14",
      "2101-03-03",
      "2101-03-14",
      "2101-03-03",
      "2101-03-03",
      "2101-04-01",
      "2101-03-14",
      "2101-03-14",
      "2101-03-03",
      "2101-04-02",
      "2101-03-03",
    ],
  ],
  [
    "leap-day-reject",
    [
      "2101-03-14",
      "2101-03-14",
      "2101-03-15",
      "2101-03-14",
      "2101-03-03",
      "",
      "2101-03-03",
      "2101-03-03",
      "",
      "2101-03-14",
      "2101-03-14",
      "2101-03-03",
      "2101-04-02",
      "2101-03-03",
    ],
  ],
  [
    "month-end-plus-month",
    [
      "2024-02-29",
      "2024-03-01",
      "2024-02-19",
      "2024-02-29",
      "2024-03-01",
      "2024-03-02",
      "2024-03-01",
      "2024-03-01",
      "2024-03-01",
      "2024-03-01",
      "2024-02-29",
      "2024-03-01",
      "2024-03-01",
      "2024-03-01",
    ],
  ],
  [
    "parted-minus-day",
    [
      "2800-02-29",
      "2800-02-29",
      "",
      "",
      "2800-02-29",
      "2800-02-29",
      "2800-02-29",
      "2800-02-29",
      "2800-02-29",
      "2800-02-29",
      "2800-02-29",
      "2800-02-29",
      "2800-02-29",
      "2800-02-29",
    ],
  ],
  [
    "every-unit",
    [
      "2025-03-26",
      "2025-03-26",
      "2025-03-04",
      "2025-03-25",
      "2025-03-14",
      "2025-03-29",
      "2025-03-14",
      "2025-03-14",
      "2025-03-14",
      "2025-03-27",
      "2025-03-26",
      "2025-03-14",
      "2025-04-13",
      "2025-03-14",
    ],
  ],
  [
    "armenian-m12-plus-month",
    [
      "2026-08-15",
      "2026-07-20",
      "2026-08-03",
      "2026-08-16",
      "2026-08-14",
      "2026-08-15",
      "2026-08-14",
      "2026-08-14",
      "2026-08-13",
      "2026-08-15",
      "2026-08-15",
      "2026-08-14",
      "2026-08-13",
      "2026-08-14",
    ],
  ],
  [
    "armenian-m12-plus-month-reject",
    [
      "2026-08-15",
      "",
      "2026-08-03",
      "2026-08-16",
      "2026-08-14",
      "2026-08-15",
      "2026-08-14",
      "2026-08-14",
      "2026-08-13",
      "2026-08-15",
      "2026-08-15",
      "2026-08-14",
      "2026-08-13",
      "2026-08-14",
    ],
  ],
  [
    "bahai-into-extra-days",
    [
      "2016-03-25",
      "2016-03-26",
      "2016-02-29",
      "2016-03-26",
      "2016-03-25",
      "2016-03-25",
      "2016-03-25",
      "2016-03-25",
      "2016-03-26",
      "2016-03-27",
      "2016-03-25",
      "2016-03-25",
      "2016-03-26",
      "2016-03-26",
    ],
  ],
  [
    "bahai-into-extra-days-reject",
    [
      "2016-03-25",
      "2016-03-26",
      "",
      "2016-03-26",
      "2016-03-25",
      "2016-03-25",
      "2016-03-25",
      "2016-03-25",
      "2016-03-26",
      "2016-03-27",
      "2016-03-25",
      "2016-03-25",
      "2016-03-26",
      "2016-03-26",
    ],
  ],
  [
    "bahai-extra-day-plus-year",
    [
      "2019-03-01",
      "2019-03-01",
      "2019-03-01",
      "2019-03-01",
      "2019-03-20",
      "2019-03-01",
      "2019-03-20",
      "2019-03-20",
      "2019-02-18",
      "2019-03-01",
      "2019-03-01",
      "2019-03-20",
      "2019-03-20",
      "2019-02-18",
    ],
  ],
  [
    "vietnamese-leap-month-plus-year",
    [
      "1986-03-21",
      "1986-03-21",
      "",
      "1986-03-21",
      "1986-04-10",
      "1986-03-21",
      "1986-04-09",
      "1986-04-09",
      "1986-03-10",
      "1986-03-21",
      "1986-03-21",
      "",
      "1986-03-10",
      "1986-03-10",
    ],
  ],
  [
    "vietnamese-leap-month-plus-year-reject",
    [
      "1986-03-21",
      "1986-03-21",
      "",
      "1986-03-21",
      "1986-04-10",
      "1986-03-21",
      "1986-04-09",
      "1986-04-09",
      "1986-03-10",
      "1986-03-21",
      "1986-03-21",
      "",
      "1986-03-10",
      "",
    ],
  ],
  [
    "khmer-leap-day-plus-year",
    [
      "2026-06-25",
      "2026-06-25",
      "2026-06-26",
      "2026-06-25",
      "2026-07-15",
      "2026-06-25",
      "2026-06-14",
      "2026-06-14",
      "2026-06-15",
      "2026-06-25",
      "2026-06-25",
      "2026-06-14",
      "2026-06-15",
      "2026-07-14",
    ],
  ],
  [
    "lao-leap-month-plus-year",
    [
      "2027-06-29",
      "2027-06-29",
      "2027-06-29",
      "2027-06-30",
      "2027-07-18",
      "2027-06-29",
      "2027-07-18",
      "2027-07-18",
      "2027-06-18",
      "2027-06-29",
      "2027-06-29",
      "2027-07-18",
      "2027-07-18",
      "2027-06-19",
    ],
  ],
  [
    "thai-full-moon-plus-month",
    [
      "2026-08-29",
      "2026-08-28",
      "2026-08-17",
      "2026-08-29",
      "2026-08-28",
      "2026-08-29",
      "2026-08-28",
      "2026-08-28",
      "2026-08-28",
      "2026-08-29",
      "2026-08-29",
      "2026-08-28",
      "2026-08-28",
      "2026-08-28",
    ],
  ],
  [
    "khmer-leap-day-plus-year-reject",
    [
      "2026-06-25",
      "2026-06-25",
      "2026-06-26",
      "2026-06-25",
      "2026-07-15",
      "2026-06-25",
      "",
      "",
      "2026-06-15",
      "2026-06-25",
      "2026-06-25",
      "",
      "2026-06-15",
      "2026-07-14",
    ],
  ],
  [
    "lao-leap-month-plus-year-reject",
    [
      "2027-06-29",
      "2027-06-29",
      "2027-06-29",
      "2027-06-30",
      "",
      "2027-06-29",
      "",
      "",
      "2027-06-18",
      "2027-06-29",
      "2027-06-29",
      "",
      "2027-07-18",
      "2027-06-19",
    ],
  ],
  [
    "thai-full-moon-plus-month-reject",
    [
      "2026-08-29",
      "2026-08-28",
      "2026-08-17",
      "2026-08-29",
      "2026-08-28",
      "2026-08-29",
      "2026-08-28",
      "2026-08-28",
      "2026-08-28",
      "2026-08-29",
      "2026-08-29",
      "2026-08-28",
      "2026-08-28",
      "2026-08-28",
    ],
  ],
  [
    "nanakshahi-leap-day-plus-year",
    [
      "2025-03-13",
      "2025-03-13",
      "2025-03-13",
      "2025-03-13",
      "2025-03-02",
      "2025-03-13",
      "2025-03-02",
      "2025-03-02",
      "2025-04-01",
      "2025-03-13",
      "2025-03-13",
      "2025-03-02",
      "2025-04-01",
      "2025-03-03",
    ],
  ],
] as const;

describe("benchFacts", () => {
  it.each(EXPECTED)("runs the preset %s as the library does", (id, want) => {
    expect(resultsOf(preset(id))).toEqual(want);
  });

  it("is done with ISO first, then each calendar of the registry", () => {
    const facts = benchFacts(lib, preset("every-unit"));
    expect(facts.kind).toBe("done");
    if (facts.kind !== "done") return;
    expect(facts.rows.map((r) => r.row)).toEqual([
      "iso",
      "armenian",
      "bahai",
      "bikram-sambat",
      "burmese",
      "julian",
      "khmer-lunar",
      "lao-lunar",
      "mongolian",
      "nanakshahi",
      "revised-julian",
      "thai-lunar",
      "tibetan",
      "vietnamese",
    ]);
    expect(facts.calls.length).toBeLessThanOrEqual(MAX_CALL_LINES);
  });

  it("compares result strings: same, differs, or no date", () => {
    const facts = benchFacts(lib, preset("leap-day-reject"));
    if (facts.kind !== "done") throw new Error(facts.kind);
    expect(facts.rows.map((r) => r.vsIso)).toEqual([
      "same",
      "same",
      "differs",
      "same",
      "differs",
      "no date",
      "differs",
      "differs",
      "no date",
      "same",
      "same",
      "differs",
      "differs",
      "differs",
    ]);
    const month = benchFacts(lib, preset("month-end-plus-month"));
    if (month.kind !== "done") throw new Error(month.kind);
    expect(month.rows.map((r) => r.vsIso)).toEqual([
      "same",
      "differs",
      "differs",
      "same",
      "differs",
      "differs",
      "differs",
      "differs",
      "differs",
      "differs",
      "same",
      "differs",
      "differs",
      "differs",
    ]);
    expect(differingRows(month.rows)).toBe(11);
  });

  it("has no readAs and no back for a row with no date", () => {
    const facts = benchFacts(lib, preset("leap-day-reject"));
    if (facts.kind !== "done") throw new Error(facts.kind);
    const julian = facts.rows.find((r) => r.row === "julian")!;
    expect(julian.kind === "text" && julian.readAs).toBeNull();
    expect(julian.back).toBeNull();
  });

  it("gives the Armenian calendar no text to read the result as, and measures it back", () => {
    const facts = benchFacts(lib, preset("armenian-m12-plus-month"));
    if (facts.kind !== "done") throw new Error(facts.kind);
    const armenian = facts.rows.find((r) => r.row === "armenian")!;
    expect(armenian.kind).toBe("no-locale-text");
    expect("readAs" in armenian).toBe(false);
    expect(armenian.back?.result).toBe("P5D");
    expect(facts.rows.map((r) => r.vsIso)).toEqual([
      "same",
      "differs",
      "differs",
      "differs",
      "differs",
      "same",
      "differs",
      "differs",
      "differs",
      "same",
      "same",
      "differs",
      "differs",
      "differs",
    ]);
  });

  it("has no date for the Armenian calendar under reject, while every other row answers", () => {
    const facts = benchFacts(lib, preset("armenian-m12-plus-month-reject"));
    if (facts.kind !== "done") throw new Error(facts.kind);
    expect(facts.rows.map((r) => r.vsIso)).toEqual([
      "same",
      "no date",
      "differs",
      "differs",
      "differs",
      "same",
      "differs",
      "differs",
      "differs",
      "same",
      "same",
      "differs",
      "differs",
      "differs",
    ]);
    expect(facts.rows.find((r) => r.row === "armenian")!.back).toBeNull();
  });

  it("moves a leap month to the same-numbered common month under constrain, and has no date under reject", () => {
    const constrain = benchFacts(
      lib,
      preset("vietnamese-leap-month-plus-year"),
    );
    if (constrain.kind !== "done") throw new Error(constrain.kind);
    const vietnamese = constrain.rows.find((r) => r.row === "vietnamese")!;
    expect(vietnamese.kind).toBe("no-locale-text");
    expect(vietnamese.result.result).toBe("1986-03-10");
    expect(constrain.rows.map((r) => r.vsIso)).toEqual([
      "same",
      "same",
      "no date",
      "same",
      "differs",
      "same",
      "differs",
      "differs",
      "differs",
      "same",
      "same",
      "no date",
      "differs",
      "differs",
    ]);
    const reject = benchFacts(
      lib,
      preset("vietnamese-leap-month-plus-year-reject"),
    );
    if (reject.kind !== "done") throw new Error(reject.kind);
    expect(reject.rows.map((r) => r.vsIso)).toEqual([
      "same",
      "same",
      "no date",
      "same",
      "differs",
      "same",
      "differs",
      "differs",
      "differs",
      "same",
      "same",
      "no date",
      "differs",
      "no date",
    ]);
    expect(reject.rows.find((r) => r.row === "vietnamese")!.back).toBeNull();
  });

  it("reads the result in the locale and measures it back", () => {
    const facts = benchFacts(lib, preset("month-end-plus-month"));
    if (facts.kind !== "done") throw new Error(facts.kind);
    expect(facts.rows.map((r) => r.back?.result)).toEqual([
      "P29D",
      "P30D",
      "P19D",
      "P29D",
      "P30D",
      "P31D",
      "P30D",
      "P30D",
      "P30D",
      "P30D",
      "P29D",
      "P30D",
      "P30D",
      "P30D",
    ]);
    const iso = facts.rows[0]!;
    expect(iso.kind === "text" && iso.readAs?.result).toBe("February 29, 2024");
  });

  it("is start-refused for a start the library does not read", () => {
    const facts = benchFacts(lib, {
      ...preset("every-unit"),
      start: "2024-02-30",
    });
    expect(facts.kind).toBe("start-refused");
    expect(facts.calls).toHaveLength(1);
  });

  it("is units-refused when constrain gives no date anywhere", () => {
    const none = {
      ...preset("every-unit"),
      years: "1.5",
      months: "",
      weeks: "",
      days: "",
    };
    expect(benchFacts(lib, none).kind).toBe("units-refused");
    const empty = { ...none, years: "" };
    expect(benchFacts(lib, empty).kind).toBe("units-refused");
  });

  it("does not call a reject with no dates a refusal", () => {
    const rejected = { ...preset("leap-day-reject"), years: "1.5" };
    expect(benchFacts(lib, rejected).kind).toBe("done");
  });

  it("leaves a blank unit out of the printed call", () => {
    const input = { ...preset("leap-day-plus-year"), months: "  " };
    expect(unitsOf(input)).toEqual({ years: 1 });
    const facts = benchFacts(lib, input);
    expect(printCalls(facts.calls)).toContain("{ years: 1 }");
    expect(printCalls(facts.calls)).not.toContain("months");
  });

  it("subtracts with subtractDate", () => {
    const facts = benchFacts(lib, preset("parted-minus-day"));
    expect(printCalls(facts.calls)).toContain("subtractDate(");
  });

  it("does not take a malformed locale for a refused start", () => {
    const facts = benchFacts(lib, { ...preset("every-unit"), locale: "!!" });
    expect(facts.kind).toBe("done");
    if (facts.kind !== "done") return;
    const iso = facts.rows[0]!;
    expect(iso.kind === "text" && iso.readAs?.result).toBe("");
  });
});

describe("the year the published note reads", () => {
  const base: BenchInput = {
    ...preset("bahai-extra-day-plus-year"),
    years: "",
    months: "",
    weeks: "",
    days: "1",
    overflow: "constrain",
  };
  const yearFor = (input: BenchInput): (number | null)[] => {
    const facts = benchFacts(lib, input);
    if (facts.kind !== "done") throw new Error(facts.kind);
    return facts.rows.map((r) => r.yearForNote);
  };

  it("is the later of two computed or two published years, and only for a calendar with a limit", () => {
    // 2065-03-19 is the last day of year 221 BE; one day on is the first day of year 222. Both
    // days are past the Bikram Sambat limit, so that row reads its start.
    expect(yearFor({ ...base, start: "2065-03-19", op: "add" })).toEqual([
      null,
      null,
      222,
      2121,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    // Going back from 222 ends in 221: the start is still the later year. Both days are BS 2121.
    expect(yearFor({ ...base, start: "2065-03-20", op: "subtract" })).toEqual([
      null,
      null,
      222,
      2121,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(yearFor({ ...base, start: "2026-12-20", op: "add" })[2]).toBe(183);
  });

  it("has no year when the calendar has no date for the result", () => {
    expect(yearFor({ ...base, start: "2015-03-21", op: "subtract" })[2]).toBe(
      null,
    );
  });
});

describe("verdictText", () => {
  it("says one calendar gives no date, in the singular", () => {
    const text = verdictText(
      benchFacts(lib, preset("armenian-m12-plus-month-reject")),
    );
    expect(text.detail).toBe("1 gives no date.");
  });

  it("counts the calendars that differ from ISO", () => {
    const text = verdictText(benchFacts(lib, preset("month-end-plus-month")));
    expect(text.title).toBe("11 of 13 calendars differ from ISO");
    expect(text.tone).toBe("neutral");
  });

  it("says every calendar agrees", () => {
    // Days are counted alike in every calendar, so a sum of days lands on one ISO date.
    const text = verdictText(
      benchFacts(lib, {
        ...preset("every-unit"),
        start: "2026-12-20",
        years: "",
        months: "",
        weeks: "",
        days: "10",
      }),
    );
    expect(text.tone).toBe("good");
  });

  it("is NO SIGNAL only for a refusal", () => {
    expect(
      verdictText(benchFacts(lib, { ...preset("every-unit"), start: "x" }))
        .tone,
    ).toBe("sentinel");
    expect(
      verdictText(benchFacts(lib, preset("leap-day-reject"))).tone,
    ).not.toBe("sentinel");
  });

  it("lists a sample for every tone", () => {
    expect(new Set(verdictSamples().map((s) => s.tone))).toEqual(
      new Set(["good", "neutral", "sentinel"]),
    );
  });
});

describe("state and arguments", () => {
  it("reads a preset, with typed args over it", () => {
    expect(readArgs({ preset: "leap-day-reject" })).toEqual(
      preset("leap-day-reject"),
    );
    expect(readArgs({ preset: "leap-day-reject", years: "2" }).years).toBe("2");
  });

  it("keeps the preset's choice when an arg is not on its list", () => {
    const state = readArgs({
      preset: "leap-day-reject",
      op: "x",
      overflow: "y",
      unit: "z",
    });
    expect(state.op).toBe("add");
    expect(state.overflow).toBe("reject");
    expect(state.unit).toBe("days");
  });

  it("keeps a cleared field as typed", () => {
    expect(readArgs({ start: "" }).start).toBe("");
  });

  it("is seeded by any arg", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ days: "3" })).toBe(true);
  });

  it("matches a preset, or is custom", () => {
    for (const p of BENCH_PRESETS)
      expect(matchPreset(presetState(p))).toBe(p.id);
    expect(matchPreset({ ...preset("every-unit"), days: "5" })).toBe(
      CUSTOM_PRESET_ID,
    );
  });

  it("links a preset by its id and anything else by every value", () => {
    expect(permalinkOf(preset("every-unit"))).toEqual({ preset: "every-unit" });
    const custom = { ...preset("every-unit"), days: "5" };
    expect(permalinkOf(custom)).toEqual({ ...custom });
  });
});

describe("the words on the page", () => {
  it("uses no judging or ceremonial word in a preset or a note", () => {
    const said = [
      ...BENCH_PRESETS.flatMap((p) => [p.label, p.description]),
      HOLY_DAY_NOTE,
    ].join(" ");
    expect(said).not.toMatch(
      /\b(wrong|late|corrected|erratic|royal|king|queen|flag|temple)\b/i,
    );
  });
});
