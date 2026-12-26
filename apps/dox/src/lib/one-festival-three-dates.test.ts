import { FESTIVAL_PRESETS } from "~/data/one-festival-three-dates-presets";
import {
  festivalFacts,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  tableRows,
  type FestivalArgs,
} from "./one-festival-three-dates";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

let lib: ZoroastrianLib;
beforeAll(async () => {
  lib = await loadZoroastrianLib();
});

const facts = (args: FestivalArgs) => festivalFacts(lib, readArgs(args));

/** `Thu 2026-08-20`, or `none`: the weekday of the first date and every date. */
const cells = (args: FestivalArgs): string[] =>
  facts(args).rows.map(({ weekday, dates }) =>
    dates.length === 0 ? "none" : `${weekday.slice(0, 3)} ${dates.join(" ")}`,
  );

const DAYS = (n: number) => `From the first to the last: ${n} days.`;

describe("the dates of one day in one ISO year", () => {
  it.each([
    ["navroz", 1800, "Thu 1800-10-09", "Tue 1800-09-09", "Fri 1800-03-21", 202],
    ["navroz", 1950, "Sun 1950-09-03", "Fri 1950-08-04", "Tue 1950-03-21", 166],
    ["navroz", 2026, "Sat 2026-08-15", "Thu 2026-07-16", "Sat 2026-03-21", 147],
    ["navroz", 2100, "Wed 2100-07-28", "Mon 2100-06-28", "Sun 2100-03-21", 129],
    ["navroz", 2200, "Fri 2200-07-04", "Wed 2200-06-04", "Fri 2200-03-21", 105],
    [
      "khordad-sal",
      2026,
      "Thu 2026-08-20",
      "Tue 2026-07-21",
      "Thu 2026-03-26",
      147,
    ],
    ["tirgan", 2026, "Wed 2026-11-25", "Mon 2026-10-26", "Wed 2026-07-01", 147],
    [
      "mehergan",
      2026,
      "Thu 2026-02-26",
      "Tue 2026-01-27",
      "Fri 2026-10-02",
      248,
    ],
    [
      "zarthosht-diso",
      2026,
      "Fri 2026-05-22",
      "Wed 2026-04-22",
      "Sat 2026-12-26",
      248,
    ],
  ])("%s %i", (festival, year, shahenshahi, kadmi, fasli, days) => {
    expect(cells({ festival, year })).toEqual([shahenshahi, kadmi, fasli]);
    expect(facts({ festival, year }).line).toBe(DAYS(days));
  });

  it("says which calendar has the day twice in a year", () => {
    expect(cells({ festival: "mehergan", year: 2136 })).toEqual([
      "Tue 2136-01-31",
      "Sun 2136-01-01 2136-12-31",
      "Tue 2136-10-02",
    ]);
    expect(facts({ festival: "mehergan", year: 2136 }).line).toBe(
      "Kadmi has this day twice in 2136: 1 January and 31 December.",
    );
    expect(cells({ festival: "tirgan", year: 1876 })).toEqual([
      "Sat 1876-01-01 1876-12-31",
      "Fri 1876-12-01",
      "Sat 1876-07-01",
    ]);
    expect(facts({ festival: "tirgan", year: 1876 }).line).toBe(
      "Shahenshahi has this day twice in 1876: 1 January and 31 December.",
    );
  });

  it("answers the Fasli leap day, and a year no calendar has it", () => {
    const leap = { month: "M13", day: 6, year: 2024 };
    expect(cells(leap)).toEqual(["none", "none", "Wed 2024-03-20"]);
    expect(facts(leap).line).toBe("Only Fasli has this day.");
    expect(facts({ ...leap, year: 2025 }).line).toBe(
      "No calendar has this day in 2025.",
    );
  });

  it("says which dates are projected back", () => {
    expect(facts({ festival: "navroz", year: 2026 }).projection).toBe("");
    expect(facts({ festival: "navroz", year: 1800 }).projection).toBe(
      "Fasli dates before 1906 are projected back.",
    );
  });

  it("prints the calls it made", () => {
    const { calls } = facts({ festival: "navroz", year: 2026 });
    expect(calls.split("\n")).toHaveLength(13);
    expect(calls).toContain(
      'diffDate("2026-03-21", "2026-08-15", "days"); // 147',
    );
  });

  it.each([
    [{ year: "" }, "empty", "Give a year."],
    [{ month: "M01", day: "" }, "empty", "Give a month and a day."],
    [{ year: "1e3" }, "refused", ""],
    [{ year: "999999" }, "refused", ""],
    [{ month: "M01", day: "x" }, "refused", ""],
  ])("reads %j as %s", (args, kind, line) => {
    expect(facts(args)).toMatchObject({ kind, line, rows: [] });
  });
});

describe("eight years of a day", () => {
  it("writes each year's date and weekday, and both of two", () => {
    const [shahenshahi, kadmi, fasli] = tableRows(
      lib,
      facts({ festival: "mehergan", year: 2136 }),
    );
    expect(shahenshahi).toHaveLength(8);
    expect(kadmi![0]).toEqual({
      year: 2136,
      date: "1 Jan, 31 Dec",
      weekday: "Sun, Mon",
    });
    expect(fasli!.at(-1)).toMatchObject({ year: 2143, date: "2 Oct" });
  });

  it("is empty without a reading", () => {
    expect(tableRows(lib, facts({ year: "" }))).toEqual([]);
  });
});

describe("what a seed says", () => {
  it("opens on the new year of 2026", () => {
    expect(readArgs({})).toEqual({
      festival: "navroz",
      monthCode: "M01",
      day: "1",
      year: "2026",
    });
  });

  it("takes a month or a day without a festival as another day", () => {
    expect(readArgs({ month: "M13" })).toMatchObject({
      festival: "other",
      monthCode: "M13",
      day: "1",
    });
  });

  it.each(FESTIVAL_PRESETS.map((p) => p.id))(
    "reopens the preset %s from its permalink",
    (preset) => {
      const state = presetState(preset)!;
      expect(readArgs(permalinkOf(state))).toEqual(state);
      expect(matchPreset(state)).toBe(preset);
    },
  );
});
