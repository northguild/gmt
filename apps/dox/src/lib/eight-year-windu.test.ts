import { diffDate } from "@northguild/gmt/plain/calculate";
import { loadJavaneseLib, type JavaneseLib } from "./javanese-lib";
import { KURUPS } from "./javanese-reader";
import {
  readArgs,
  readYear,
  winduFacts,
  YEAR_BOUNDS,
  matchPreset,
  permalinkOf,
} from "./eight-year-windu";
import { gridOptions, lineOf, summaryOf } from "./eight-year-windu-view";

let lib: JavaneseLib;
beforeAll(async () => {
  lib = await loadJavaneseLib();
});

const facts = (text: string) => winduFacts(text, (y) => readYear(lib, y));

/** The weton each year of a windu begins on, as `count weekday market` keys. */
const wetonOf = (year: number): string[] =>
  facts(String(year)).years.flatMap(({ counts }) =>
    counts.flatMap(({ kurup, weton }) =>
      weton ? [`${kurup} ${weton.dayOfWeek} ${weton.pasaran}`] : [],
    ),
  );

describe("winduFacts", () => {
  it("reads the windu of 1960 in both counts", () => {
    const { place, years } = facts("1960");
    expect(place).toBe(6);
    expect(
      years.map(({ year, counts }) => [
        year,
        counts[0]!.iso,
        counts[1]!.iso,
        counts[0]!.date?.daysInYear,
        counts[1]!.date?.daysInYear,
      ]),
    ).toEqual([
      [1955, "2021-08-10", "2021-08-11", 354, 354],
      [1956, "2022-07-30", "2022-07-31", 355, 355],
      [1957, "2023-07-20", "2023-07-21", 354, 354],
      [1958, "2024-07-08", "2024-07-09", 354, 354],
      [1959, "2025-06-27", "2025-06-28", 355, 355],
      [1960, "2026-06-17", "2026-06-18", 354, 354],
      [1961, "2027-06-06", "2027-06-07", 354, 354],
      [1962, "2028-05-25", "2028-05-26", 355, 355],
    ]);
  });

  it("finds sixteen different weton, the same in every windu of Asapon", () => {
    const first = wetonOf(1960);
    expect(new Set(first.map((w) => w.slice(w.indexOf(" ")))).size).toBe(16);
    for (let year = 1867; year <= 1986; year += 8) {
      expect(wetonOf(year)).toEqual(first);
    }
  });

  it("reads the last Asapon year a day short, and the next year in Aboge only", () => {
    const last = facts("1986");
    expect(last.shown.counts.map((c) => [c.iso, c.date?.daysInYear])).toEqual([
      ["2051-09-07", 354],
      ["2051-09-08", 355],
    ]);
    expect(lineOf(last)).toBe(
      "Year 8 of 8, Jimakir. 354 days in Asapon, which drops its last day. 355 days in Aboge.",
    );
    const after = facts("1987");
    expect(after.shown.counts.map((c) => c.iso)).toEqual(["", "2052-08-28"]);
    expect(summaryOf(after)).toBe(
      "1987, year 1 of 8, Alip. Asapon has no date. 1 Sura is 2052-08-28 in Aboge.",
    );
  });

  it("counts 81 rounds of 35 days in the eight years of a windu", () => {
    const { years } = facts("1960");
    KURUPS.forEach((kurup, i) => {
      const next = readYear(lib, years.at(-1)!.year + 1).counts[i]!.iso;
      const days = diffDate(years[0]!.counts[i]!.iso, next, "days") as number;
      expect([kurup, days, days % 35, days / 35]).toEqual([kurup, 2835, 0, 81]);
    });
  });

  it("has no date before the first year of either count", () => {
    expect(facts("1746")).toMatchObject({ year: 1746, place: null, years: [] });
    expect(lineOf(facts("1746"))).toBe(
      "Neither count has a date for the year 1746.",
    );
  });

  it.each(["", "tomorrow"])("refuses %j", (text) => {
    expect(facts(text)).toMatchObject({ year: null, place: null, years: [] });
    expect(summaryOf(facts(text))).toMatch(/^No signal\./);
  });
});

describe("gridOptions", () => {
  const marks = (year: string) =>
    gridOptions(facts(year)).rows.flatMap((row) => row.marks ?? []);
  const listed = (year: string) =>
    marks(year).filter((mark) => !("listed" in mark && mark.listed === false));
  const rings = (year: string) =>
    marks(year).filter((mark) => mark.key === "first");

  it("marks sixteen cells for a windu both counts read", () => {
    expect(listed("1960")).toHaveLength(16);
    expect(rings("1960")).toHaveLength(2);
  });

  it("marks eight cells, all Aboge, after Asapon ends", () => {
    expect(listed("1987")).toHaveLength(8);
    expect(listed("1987").every((mark) => mark.key === "marked")).toBe(true);
    expect(rings("1987")).toHaveLength(1);
  });
});

describe("the reader's arguments", () => {
  it("open on the preset's year and count, and write them back", () => {
    const state = readArgs({ preset: "aboge-goes-on" });
    expect(state).toEqual({ year: "1987", kurup: "aboge" });
    expect(permalinkOf(state)).toEqual({ year: "1987", kurup: "aboge" });
    expect(matchPreset(state, 1960)).toBe("aboge-goes-on");
    expect(matchPreset({ year: "1960", kurup: "asapon" }, 1960)).toBe(
      "this-windu",
    );
    expect(matchPreset({ year: "1950", kurup: "asapon" }, 1960)).toBe("custom");
    expect(YEAR_BOUNDS).toEqual({ min: 1867, max: 1994 });
  });
});
