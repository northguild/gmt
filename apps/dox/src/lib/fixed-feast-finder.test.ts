/** The Fixed Feast Finder's facts against the real library, one test per kind of reading. */
import { FEAST_LANE_CALENDARS } from "./calendrical-calendars";
import {
  CUSTOM_PRESET_ID,
  FEAST_PRESETS,
  builderLink,
  feastFacts,
  feastRules,
  inYearText,
  isSeeded,
  loadFeastLib,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type FeastLib,
} from "./fixed-feast-finder";
import { FIXED_GHOSTS, plateGhosts } from "./fixed-feast-finder-view";
import { decodeWidgetPermalink } from "./widget-permalink";
import { parseRuleLines } from "./holiday-codec";

let lib: FeastLib;
beforeAll(async () => {
  lib = await loadFeastLib();
});

const landing = (monthCode: string, day: number, year: number) =>
  Object.fromEntries(
    feastFacts(lib, {
      monthCode,
      day: String(day),
      year: String(year),
    }).lanes.map((l) => [l.row, l.inYear]),
  );

describe("feastFacts", () => {
  // Expected values pasted from the built library.
  it.each([
    [
      "M12",
      25,
      2024,
      {
        gregory: ["2024-12-25"],
        julian: ["2024-01-07"],
        "revised-julian": ["2024-12-25"],
      },
    ],
    [
      "M12",
      25,
      1100,
      { gregory: ["1100-12-25"], julian: [], "revised-julian": ["1100-12-26"] },
    ],
    ["M12", 25, 1099, { julian: ["1099-12-31"] }],
    [
      "M12",
      25,
      1101,
      { julian: ["1101-01-01"], "revised-julian": ["1101-12-26"] },
    ],
    [
      "M12",
      25,
      2101,
      { julian: ["2101-01-08"], "revised-julian": ["2101-12-25"] },
    ],
    [
      "M02",
      29,
      2100,
      { gregory: [], julian: ["2100-03-14"], "revised-julian": [] },
    ],
    [
      "M03",
      25,
      2024,
      { julian: ["2024-04-07"], "revised-julian": ["2024-03-25"] },
    ],
    ["M01", 1, 2800, { "revised-julian": ["2800-01-01", "2800-12-31"] }],
  ] as const)("places %s %i in %i", (month, day, year, want) => {
    const got = landing(month, day, year);
    for (const [row, dates] of Object.entries(want)) {
      expect(got[row]).toEqual(dates);
    }
  });

  it("builds one lane per row with a feast lane after the Gregorian one, and none for the rest", () => {
    const rows = feastRules("M01", 1).map((r) => r.row);
    expect(rows).toEqual(["gregory", ...FEAST_LANE_CALENDARS.map((c) => c.id)]);
    expect(rows).not.toContain("armenian");
    expect(rows).not.toContain("bahai");
    expect(rows).not.toContain("vietnamese");
  });

  it("marks a lane the library refuses and keeps the others", () => {
    const facts = feastFacts(lib, {
      monthCode: "M02",
      day: "30",
      year: "2024",
    });
    // The Gregorian rule is judged by its month lengths. A computed rule is judged by its shape
    // alone, so it is a rule with no date.
    expect(facts.lanes.map((l) => [l.row, l.valid, l.inYear])).toEqual([
      ["gregory", false, []],
      ["julian", true, []],
      ["revised-julian", true, []],
    ]);
    expect(facts.kind).toBe("found");
  });

  it("refuses a day past every month's length in every lane", () => {
    const facts = feastFacts(lib, {
      monthCode: "M01",
      day: "32",
      year: "2024",
    });
    expect(facts.lanes.every((l) => !l.valid && l.inYear.length === 0)).toBe(
      true,
    );
    expect(facts.kind).toBe("refused");
  });

  it("refuses a year that is no whole number", () => {
    const facts = feastFacts(lib, { monthCode: "M12", day: "25", year: "abc" });
    expect(facts.kind).toBe("refused");
    expect(facts.lanes.some((l) => l.valid)).toBe(true);
  });

  it("lists every call it made, in order", () => {
    const facts = feastFacts(lib, {
      monthCode: "M12",
      day: "25",
      year: "2024",
    });
    expect(facts.calls[0]?.call).toMatch(/^isValidHolidayRule\(/);
    expect(facts.calls.some((c) => c.call.startsWith("holidayDates("))).toBe(
      true,
    );
  });
});

describe("inYearText", () => {
  it.each([
    [[], "no date that year"],
    [["2024-01-07"], "Jan 7"],
    [["2800-01-01", "2800-12-31"], "twice: Jan 1 and Dec 31"],
  ] as const)("reads %j as %s", (dates, want) => {
    expect(inYearText(lib, dates, "en")).toBe(want);
  });
});

describe("plateGhosts", () => {
  it("holds the fixed texts, and a twice sample of two dates, never of a refusal", () => {
    const ghosts = plateGhosts(lib, "en");
    expect(ghosts).toEqual(expect.arrayContaining([...FIXED_GHOSTS]));
    const twice = ghosts.filter((g) => g.startsWith("twice:"));
    expect(twice.length).toBeGreaterThan(0);
    for (const g of twice) {
      expect(g).toMatch(
        /^twice: [A-Z][a-z]{2} \d{1,2} and [A-Z][a-z]{2} \d{1,2}$/,
      );
    }
  });
});

describe("arguments", () => {
  it("seeds from a preset and keeps typed values", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ day: 3 })).toBe(true);
    const state = readArgs({ preset: "dec-25-1100", day: "7" });
    expect(state).toMatchObject({ monthCode: "M12", day: "7", year: "1100" });
  });

  it("matches a preset and names custom for anything else", () => {
    for (const p of FEAST_PRESETS)
      expect(matchPreset(presetState(p))).toBe(p.id);
    expect(matchPreset({ ...presetState(FEAST_PRESETS[0]!), day: "3" })).toBe(
      CUSTOM_PRESET_ID,
    );
  });

  it("round-trips through the permalink payload", () => {
    const custom = { monthCode: "M01", day: "1", year: "2800", locale: "de" };
    expect(readArgs(permalinkOf(custom))).toEqual(custom);
    expect(permalinkOf(presetState(FEAST_PRESETS[1]!))).toEqual({
      preset: "dec-25-1100",
    });
  });
});

describe("builderLink", () => {
  const laneOf = (
    row: string,
    state = { monthCode: "M12", day: "25", year: "2024" },
  ) => feastFacts(lib, state).lanes.find((l) => l.row === row)!;

  it("opens the lane's own rule in the Builder", () => {
    const link = builderLink(laneOf("julian"), 2024)!;
    const payload = decodeWidgetPermalink(
      new URL(link, "https://x.test").search,
    );
    expect(payload?.kind).toBe("holidays");
    const args = payload?.args as { rules: string; year: number };
    expect(args.year).toBe(2024);
    expect(parseRuleLines(args.rules)[0]).toMatchObject({
      kind: "computedFixed",
      calendar: "julian",
      monthCode: "M12",
      day: 25,
    });
  });

  it("leaves the year out when the Builder cannot read it", () => {
    const link = builderLink(
      laneOf("julian", { monthCode: "M12", day: "25", year: "1100" }),
      1100,
    )!;
    expect(
      (
        decodeWidgetPermalink(new URL(link, "https://x.test").search)!
          .args as Record<string, unknown>
      )["year"],
    ).toBeUndefined();
  });

  it("offers nothing for a refused lane", () => {
    const lane = laneOf("julian", {
      monthCode: "M01",
      day: "32",
      year: "2024",
    });
    expect(builderLink(lane, 2024)).toBeNull();
  });
});
