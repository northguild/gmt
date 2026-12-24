import {
  laterFacts,
  matchPreset,
  permalinkOf,
  readArgs,
  yearsFacts,
} from "./bangla-anniversary-dates";
import { loadBanglaLib, type BanglaLib } from "./bangla-lib";

let lib: BanglaLib;
beforeAll(async () => {
  lib = await loadBanglaLib();
});

/** Month and day of each year's ISO date, `-` for none. */
const eight = (args: Parameters<typeof readArgs>[0]) =>
  yearsFacts(lib, readArgs(args))!.isos.map((list) =>
    list.map((iso) => iso.slice(-5) || "-").join(" "),
  );

const all = (day: string) => Array(8).fill(day).join(" ");

describe("Bangla Anniversary Dates' eight years", () => {
  it("keeps 1 Boishakh on 14 April from the 1994 rule on", () => {
    expect(eight({ year: 1433, monthCode: "M01", day: 1 })).toEqual([
      "04-15 04-15 04-14 04-14 04-15 04-15 04-14 04-14",
      all("04-14"),
      all("04-14"),
    ]);
  });

  it("moves 30 Falgun by rule", () => {
    expect(eight({ year: 1430, monthCode: "M11", day: 30 })).toEqual([
      "03-14 03-14 03-14 03-15 03-14 03-14 03-14 03-15",
      "03-13 03-14 03-14 03-14 03-13 03-14 03-14 03-14",
      "03-14 - - - 03-14 - - -",
    ]);
  });

  it("finds 31 Choitro one year in four, under the 1988 rule alone", () => {
    expect(eight({ year: 1396, monthCode: "M12", day: 31 })).toEqual([
      "04-14 - - - 04-14 - - -",
      all("-"),
      all("-"),
    ]);
  });

  it("is null for a year or a day that is no whole number", () => {
    expect(yearsFacts(lib, readArgs({ year: "14x3" }))).toBeNull();
    expect(yearsFacts(lib, readArgs({ day: "1.5" }))).toBeNull();
    expect(
      laterFacts(lib, readArgs({ year: "14x3" })).map((row) => row.calls),
    ).toEqual([[], [], []]);
  });
});

describe("Bangla Anniversary Dates' later dates", () => {
  const RULE = { "1988": 0, "1994": 1, "2019": 2 } as const;

  it.each([
    ["2024-03-14", "2019", 1, "constrain", "2025-03-14", "P11M29D"],
    ["2024-03-14", "2019", 1, "reject", "", ""],
    ["2024-03-14", "2019", 4, "constrain", "2028-03-14", "P4Y"],
    ["1996-03-14", "1994", 1, "constrain", "1997-03-14", "P11M30D"],
    ["1996-03-14", "1994", 4, "constrain", "2000-03-14", "P4Y"],
    ["1990-04-14", "1988", 1, "constrain", "1991-04-14", "P11M30D"],
    ["1990-04-14", "1988", 4, "constrain", "1994-04-14", "P4Y"],
  ] as const)(
    "takes %s under %s, %i later with %s, to %j",
    (start, rule, later, overflow, end, duration) => {
      const preset =
        rule === "2019"
          ? "leap-falgun-2019"
          : rule === "1994"
            ? "leap-falgun-1994"
            : "leap-choitro";
      const row = laterFacts(lib, readArgs({ preset, later, overflow }))[
        RULE[rule]
      ]!;
      expect(row).toMatchObject({ rule, start, end, duration });
      expect(row.calls).toHaveLength(end === "" ? 1 : 2);
    },
  );

  it("reads the Bangla date the later date lands on", () => {
    const row = laterFacts(lib, readArgs({}))[2]!;
    expect(row.landing).toMatchObject({
      year: 1431,
      monthCode: "M11",
      day: 29,
    });
  });

  it("makes no call for a rule with no start date", () => {
    const rows = laterFacts(lib, readArgs({ preset: "leap-choitro" }));
    expect(rows[1]).toMatchObject({ start: "", end: "", calls: [] });
  });
});

describe("Bangla Anniversary Dates' arguments", () => {
  it("lays the reader's values over a preset's and writes them back", () => {
    const state = readArgs({ preset: "no-clamp", later: "3" });
    expect(permalinkOf(state)).toEqual({
      year: "1430",
      monthCode: "M11",
      day: "30",
      later: "3",
      overflow: "reject",
    });
    expect(matchPreset(state)).toBe("custom");
    expect(matchPreset(readArgs({ preset: "no-clamp" }))).toBe("no-clamp");
    expect(readArgs({ later: 9, overflow: "clip" })).toMatchObject({
      later: 1,
      overflow: "constrain",
    });
  });
});
