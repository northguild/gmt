/**
 * The facts behind Almanac Year Grid, with the real library: the 2012 skipped and doubled numbers
 * of both calendars, the year totals against the library's own year length, the presets' claims
 * and the controls read as state.
 */
import { lunarLib } from "~/test/lunar-lib";
import { gridFacts, yearGrid, type YearRead } from "./almanac-year-grid";
import {
  YEAR_GRID_PRESETS,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "./almanac-year-grid-state";
import { gridRows } from "./almanac-year-grid-view";
import { fieldOf } from "./calendrical-calls";
import type { PrintedDayId } from "./printed-days";

const lib = lunarLib.calendrical;

function year(calendar: PrintedDayId, y: number): YearRead {
  const read = yearGrid(lib, calendar, y);
  if (read.kind !== "ok") throw new Error(`${calendar} ${y} is outside`);
  return read;
}

/** Each month as `skipped/twice`, numbers joined by commas. */
const marksOf = (grid: YearRead): string[] =>
  grid.months.map((month) =>
    (["skipped", "twice"] as const)
      .map((kind) =>
        month.numbers
          .filter((n) => n.kind === kind)
          .map((n) => n.number)
          .join(","),
      )
      .join("/"),
  );

function presetFacts(id: string) {
  const preset = YEAR_GRID_PRESETS.find((p) => p.id === id)!;
  const facts = gridFacts(lib, presetState(preset));
  if (facts.kind !== "ok") throw new Error(`${id} is ${facts.kind}`);
  return facts;
}

describe("the whole year", () => {
  it.each<[PrintedDayId, string[]]>([
    [
      "tibetan",
      [
        "19/5",
        "12,25/9,27",
        "17/",
        "10/3",
        "13/29",
        "6/",
        "9/25",
        "1/",
        "5,29/20",
        "/",
        "3,27/13",
        "21/17",
      ],
    ],
    [
      "mongolian",
      [
        "20/4",
        "13/8",
        "17/",
        "11/2",
        "14/28",
        "6/",
        "9/25",
        "2/",
        "6,29/20",
        "/",
        "4,28/12",
        "22/15",
      ],
    ],
  ])("marks every month of %s 2012", (calendar, marks) => {
    expect(marksOf(year(calendar, 2012))).toEqual(marks);
  });

  it.each<PrintedDayId>(["tibetan", "mongolian"])(
    "adds up to the library's year length for %s 1990 to 2040",
    (calendar) => {
      for (let y = 1990; y <= 2040; y += 1) {
        const grid = year(calendar, y);
        const read = lib.adapters[calendar].read(grid.months[0]!.first);
        if (read.kind === "refused") throw new Error(`${calendar} ${y}`);
        expect({
          y,
          days: 30 * grid.months.length - grid.skipped + grid.repeated,
        }).toEqual({ y, days: Number(fieldOf(read.fields, "daysInYear")) });
        expect(grid.days).toBe(Number(fieldOf(read.fields, "daysInYear")));
      }
    },
  );

  it("is outside past the years the calendar holds whole", () => {
    expect(yearGrid(lib, "tibetan", 1446).kind).toBe("outside");
    expect(yearGrid(lib, "tibetan", 1447).kind).toBe("ok");
    expect(yearGrid(lib, "tibetan", 275738).kind).toBe("ok");
    expect(yearGrid(lib, "tibetan", 275739).kind).toBe("outside");
  });

  it("gives the royal year only where the calendar has one", () => {
    expect(year("tibetan", 2024).royalYear).toBe("2151");
    expect(year("mongolian", 2024).royalYear).toBe("");
  });
});

describe("the grid's rows", () => {
  it("are 13, the last left empty in a year of 12 months", () => {
    const labels = (id: string) =>
      gridRows(presetFacts(id)).map((r) => r.label);
    expect(labels("tibetan-2012")).toHaveLength(13);
    expect(labels("tibetan-2012")[12]).toBe("\u00a0");
    expect(labels("tibetan-2024").slice(5, 7)).toEqual(["M05L", "M06"]);
    expect(labels("tibetan-2024")[12]).toBe("M12");
  });
});

describe("the chosen cell", () => {
  const read = (day: string, month = "M09") =>
    gridFacts(lib, { calendar: "tibetan", year: "2025", month, day });

  it("has one date, two, or none", () => {
    expect(read("30")).toMatchObject({
      entry: { kind: "twice", first: "2025-11-19", second: "2025-11-20" },
    });
    expect(read("20")).toMatchObject({ entry: { kind: "skipped" } });
    expect(read("19")).toMatchObject({ entry: { kind: "once" } });
  });

  it("stops a number past either end of the month at the end", () => {
    expect(read("99")).toMatchObject({ number: 30 });
    expect(read("0")).toMatchObject({ number: 1 });
  });

  it("reads a leap month the year lacks as the month after it", () => {
    expect(read("1", "M06L")).toMatchObject({ month: { code: "M07" } });
  });

  it("refuses text that is no whole number, and a month code no year has", () => {
    expect(read("x").kind).toBe("refused");
    expect(read("1", "M13").kind).toBe("refused");
    expect(
      gridFacts(lib, {
        calendar: "tibetan",
        year: "abc",
        month: "M01",
        day: "1",
      }).kind,
    ).toBe("refused");
  });
});

describe("the presets", () => {
  it("shows what each description says", () => {
    expect(presetFacts("tibetan-2012")).toMatchObject({
      grid: { months: { length: 12 } },
      entry: { kind: "skipped" },
    });
    expect(marksOf(presetFacts("mongolian-2012").grid)).not.toEqual(
      marksOf(presetFacts("tibetan-2012").grid),
    );
    const leap = presetFacts("tibetan-2024").grid;
    expect(leap.months.map((m) => m.code).slice(5, 7)).toEqual(["M05L", "M06"]);
    expect([leap.months.length, leap.days]).toEqual([13, 384]);
    const late = presetFacts("mongolian-2025");
    expect([late.month.code, late.entry.kind]).toEqual(["M01", "skipped"]);
    expect(presetFacts("tibetan-2000").grid.months[0]!.code).toBe("M00L");
  });

  it("opens and names each preset, and links by its id", () => {
    for (const preset of YEAR_GRID_PRESETS) {
      const state = readArgs({ preset: preset.id });
      expect(matchPreset(state)).toBe(preset.id);
      expect(permalinkOf(state)).toEqual({ preset: preset.id });
    }
  });

  it("links a changed state by its values", () => {
    const state = { ...readArgs({ preset: "tibetan-2024" }), day: "7" };
    expect(permalinkOf(state)).toEqual(state);
    expect(matchPreset(state)).toBe("custom");
  });
});
