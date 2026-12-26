/**
 * @vitest-environment jsdom
 */
import { isLeapYear } from "@northguild/gmt/plain/validate";
import { rerunCall } from "~/test/rerun-call";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";
import {
  daysFacts,
  isSeeded,
  matchPreset,
  readArgs,
  YEAR_BOUNDS,
} from "./days-before-new-year";
import { VARIANTS } from "./zoroastrian-reader";

let lib: ZoroastrianLib;
beforeAll(async () => {
  lib = await loadZoroastrianLib();
});

const factsOf = (year: string) => daysFacts(lib, { year });

/** First Gatha day, last Gatha day, count and new year, as `MM-DD`, per calendar. */
type Expected = [string, string, number, string];
const TABLE: [string, Expected, Expected, Expected][] = [
  [
    "1900",
    ["09-10", "09-14", 5, "09-15"],
    ["08-11", "08-15", 5, "08-16"],
    ["03-16", "03-20", 5, "03-21"],
  ],
  [
    "2000",
    ["08-16", "08-20", 5, "08-21"],
    ["07-17", "07-21", 5, "07-22"],
    ["03-15", "03-20", 6, "03-21"],
  ],
  [
    "2024",
    ["08-10", "08-14", 5, "08-15"],
    ["07-11", "07-15", 5, "07-16"],
    ["03-15", "03-20", 6, "03-21"],
  ],
  [
    "2026",
    ["08-10", "08-14", 5, "08-15"],
    ["07-11", "07-15", 5, "07-16"],
    ["03-16", "03-20", 5, "03-21"],
  ],
  [
    "2028",
    ["08-09", "08-13", 5, "08-14"],
    ["07-10", "07-14", 5, "07-15"],
    ["03-15", "03-20", 6, "03-21"],
  ],
  [
    "2100",
    ["07-23", "07-27", 5, "07-28"],
    ["06-23", "06-27", 5, "06-28"],
    ["03-16", "03-20", 5, "03-21"],
  ],
];

describe("daysFacts", () => {
  it.each(TABLE)("reads the end of the year in %s", (year, ...expected) => {
    const rows = factsOf(year).rows;
    expect(rows.map((row) => row.variant)).toEqual([...VARIANTS]);
    expect(
      rows.map((row) => [
        row.gatha[0]!.iso,
        row.gatha.at(-1)!.iso,
        row.gatha.length,
        row.newYear,
      ]),
    ).toEqual(
      expected.map(([first, last, count, newYear]) => [
        `${year}-${first}`,
        `${year}-${last}`,
        count,
        `${year}-${newYear}`,
      ]),
    );
  });

  it("names the weekdays of 2024", () => {
    const rows = factsOf("2024").rows;
    expect(rows.map((row) => row.gatha[0]!.weekday)).toEqual([
      "Saturday",
      "Thursday",
      "Friday",
    ]);
    expect(rows.map((row) => row.weekday)).toEqual([
      "Thursday",
      "Tuesday",
      "Thursday",
    ]);
  });

  it("says which calendar has a sixth day", () => {
    expect(factsOf("2024").line).toBe(
      "Fasli has a sixth day in 2024: 2024-03-20.",
    );
    expect(factsOf("2100").line).toBe(
      "All three calendars have five Gatha days in 2100.",
    );
  });

  it("marks a year before the first projected year's end as projected", () => {
    expect(factsOf("1900").projection).toContain("Fasli");
    expect(factsOf("2024").projection).toBe("");
  });

  it("gives six Gatha days to Fasli exactly in a year with 29 February", () => {
    for (let year = YEAR_BOUNDS.min; year <= YEAR_BOUNDS.max; year++) {
      const counts = factsOf(String(year)).rows.map((r) => r.gatha.length);
      expect(counts, String(year)).toEqual([
        5,
        5,
        isLeapYear(`${year}-03-01`) ? 6 : 5,
      ]);
    }
  });

  it.each([
    ["", "empty", "Give a year."],
    ["abcd", "refused", ""],
    ["1e3", "refused", ""],
    ["999999999", "refused", ""],
  ])("reads %j as %s", (year, kind, line) => {
    expect(factsOf(year)).toMatchObject({ kind, line, rows: [] });
  });

  it("prints calls that run to the values they show", () => {
    const facts = factsOf("2024");
    const calls = facts.calls.split("\n");
    expect(calls.length).toBeGreaterThan(VARIANTS.length);
    for (const call of calls) {
      const { got, printed } = rerunCall(call);
      if (typeof printed === "object")
        expect(got, call).toMatchObject(printed!);
      else expect(got, call).toBe(printed);
    }
  });
});

describe("reading the arguments", () => {
  it("opens on the preset with a leap day", () => {
    expect(matchPreset(readArgs({}))).toBe("with-leap-day");
    expect(isSeeded({})).toBe(false);
  });

  it("takes a preset's year, and a given year over it", () => {
    expect(readArgs({ preset: "century-2100" })).toEqual({ year: "2100" });
    expect(readArgs({ preset: "century-2100", year: 1900 })).toEqual({
      year: "1900",
    });
    expect(matchPreset({ year: "1900" })).toBe("custom");
  });
});
