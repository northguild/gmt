import { COMPARED } from "~/data/lunar-pair";
import { lunarLib } from "~/test/lunar-lib";
import {
  comparedYear,
  matchPreset,
  newKnown,
  permalinkOf,
  readArgs,
  STRIP_SPAN,
  strongest,
  yearKinds,
  type ComparedYear,
} from "./lunar-calendars-compared";
import {
  nearestDiffering,
  scanCompared,
} from "./lunar-calendars-compared-scan";
import { leadGhosts, sentenceOf } from "./lunar-calendars-compared-lead";
import { lunarRow } from "./lunar-calendars";
import { readersYear } from "./year-input";

const model = (year: number): ComparedYear =>
  comparedYear(lunarLib, COMPARED, year)!;

/** The New Years and leap months of a year, as the two calendars read them. */
const facts = (year: number) => {
  const [vietnamese, chinese] = model(year).calendars;
  return {
    vietnamese: vietnamese!.newYear,
    chinese: chinese!.newYear,
    leap: [vietnamese!.leap, chinese!.leap],
  };
};

const range = (year: number) => ({
  min: year - STRIP_SPAN,
  max: year + STRIP_SPAN,
});

const instantSlicer = { turn: async () => {} };

describe("the presets", () => {
  it.each([
    [1985, "1985-01-21", "1985-02-20", [["M02L"], []], 30],
    [1987, "1987-01-29", "1987-01-29", [["M07L"], ["M06L"]], 0],
    [2007, "2007-02-17", "2007-02-18", [[], []], 1],
    [2030, "2030-02-02", "2030-02-03", [[], []], 1],
    [2053, "2053-02-18", "2053-02-19", [[], []], 1],
  ] as const)(
    "%i: both New Years, the leap months and the days between",
    (year, vietnamese, chinese, leap, apart) => {
      const read = facts(year);
      expect(read.vietnamese).toBe(vietnamese);
      expect(read.chinese).toBe(chinese);
      expect(read.leap).toEqual(leap);
      expect(model(year).daysApart).toBe(apart);
    },
  );

  it("1985 and 1987 start the leap months the descriptions name", () => {
    const start = (year: number, index: 0 | 1, code: string) =>
      model(year).calendars[index]!.months.find((m) => m.run.code === code)?.row
        .first;
    expect(start(1985, 0, "M02L")).toBe("1985-03-21");
    expect(start(1987, 1, "M06L")).toBe("1987-07-26");
    expect(start(1987, 0, "M07L")).toBe("1987-08-24");
  });
});

describe("one year", () => {
  it("1985's M03 starts on 1985-04-20 in both calendars", () => {
    for (const calendar of model(1985).calendars) {
      expect(calendar.months.find((m) => m.run.code === "M03")?.row.first).toBe(
        "1985-04-20",
      );
    }
  });

  it("2026 has one New Year day in both calendars", () => {
    const read = facts(2026);
    expect(read.vietnamese).not.toBeNull();
    expect(read.vietnamese).toBe(read.chinese);
    expect(model(2026).daysApart).toBe(0);
  });

  it("reads the weekday of each New Year and prints the calls of the lunar year", () => {
    const read = model(1985);
    expect(read.calendars[0]!.weekday).toBe("Monday");
    expect(read.calls.some((c) => c.startsWith("diffDate("))).toBe(true);
    expect(read.calls.some((c) => c.startsWith("formatDate("))).toBe(true);
  });

  it("gives a year before the Vietnamese rule the note and no difference", () => {
    const since = lunarRow("vietnamese").since!;
    const read = model(since.year - 1);
    expect(read.note).toBe(since.text);
    expect(read.kinds).toEqual({ newYear: false, leap: false, month: false });
    expect(read.stretches).toEqual([]);
    expect(model(since.year).note).toBeNull();
  });

  it("claims no difference in a year the Vietnamese calendar has no date for every day of", () => {
    for (const year of [1899, 1900, 2103, 2104]) {
      const read = model(year);
      expect(read.kinds).toEqual({ newYear: false, leap: false, month: false });
      expect(read.stretches).toEqual([]);
      expect(read.note).toContain("Vietnamese: no date in this calendar.");
    }
    expect(model(1901).note).toBe(lunarRow("vietnamese").since!.text);
    expect(model(2102).note).toBeNull();
  });

  it("gives no model for text that is no year", () => {
    expect(comparedYear(lunarLib, COMPARED, Number.NaN)).toBeNull();
    expect(comparedYear(lunarLib, COMPARED, 1.5)).toBeNull();
  });

  it("has kinds empty exactly when it has no stretches", () => {
    for (let year = 1950; year <= 2060; year += 1) {
      const read = model(year);
      const empty =
        !read.kinds.newYear && !read.kinds.leap && !read.kinds.month;
      expect(empty, String(year)).toBe(read.stretches.length === 0);
    }
  });

  it("reads the same kinds from the cache as fresh", () => {
    const known = newKnown();
    for (const year of [1985, 2026, 2030]) {
      expect(yearKinds(known, COMPARED, year, lunarLib)).toEqual(
        model(year).kinds,
      );
    }
  });
});

describe("the state", () => {
  it("opens on the reader's year with no args", () => {
    expect(readArgs({})).toEqual({ year: String(readersYear()) });
    expect(matchPreset(readArgs({}))).toBe("this-year");
    expect(permalinkOf(readArgs({}))).toEqual({ preset: "this-year" });
  });

  it("gives a year that wins over the preset, and matches its preset", () => {
    const state = readArgs({ year: 1985 });
    expect(state).toEqual({ year: "1985" });
    expect(matchPreset(state)).toBe("year-1985");
    expect(permalinkOf(state)).toEqual({ year: "1985" });
    expect(readArgs({ preset: "year-2030" })).toEqual({ year: "2030" });
  });

  it("keeps text that is no year as typed", () => {
    expect(readArgs({ year: "abc" })).toEqual({ year: "abc" });
    expect(readArgs({ year: "" })).toEqual({ year: "" });
    expect(matchPreset({ year: "1.5" })).toBe("custom");
  });
});

describe("the strip and the jump", () => {
  it("names the strongest kind", () => {
    expect(strongest({ newYear: true, leap: true, month: true })).toBe(
      "newYear",
    );
    expect(strongest({ newYear: false, leap: true, month: true })).toBe("leap");
    expect(strongest({ newYear: false, leap: false, month: true })).toBe(
      "month",
    );
    expect(strongest({ newYear: false, leap: false, month: false })).toBe(
      "none",
    );
  });

  it("finds a year that differs in some direction from each reader's year, 2026 to 2036", async () => {
    for (let year = 2026; year <= 2036; year += 1) {
      const known = newKnown();
      expect(
        await scanCompared(
          lunarLib,
          COMPARED,
          range(year),
          known,
          instantSlicer,
        ),
      ).toBe(true);
      const near = nearestDiffering(
        known,
        COMPARED,
        year,
        lunarLib,
        range(year),
      );
      const found = near.previous ?? near.next;
      expect(found, String(year)).not.toBeNull();
      const kinds = model(found!.year).kinds;
      expect(kinds.newYear || kinds.leap).toBe(true);
    }
  });

  it("has a ghost for every sentence a year in the strip reads, each at its widest numbers", async () => {
    const strip = range(2026);
    const known = newKnown();
    expect(
      await scanCompared(lunarLib, COMPARED, strip, known, instantSlicer),
    ).toBe(true);
    // A sentence's shape: its words, with each number (and "a day") as one mark.
    const shape = (text: string) =>
      text.replace(/\ba day\b/g, "1 days").replace(/-?\d+/g, "#");
    const ghosts = new Set(leadGhosts(strip).sentence.map(shape));
    const read = new Set<string>();
    for (let year = strip.min; year <= strip.max; year += 1) {
      const near = nearestDiffering(known, COMPARED, year, lunarLib, strip);
      const text = sentenceOf({
        typed: String(year),
        model: model(year),
        near,
        range: strip,
      });
      read.add(shape(text));
      expect(ghosts.has(shape(text)), text).toBe(true);
    }
    // The strip reads both jump clauses, so the sweep tests the one the old ghosts lacked.
    expect([...read].some((t) => t.includes("The previous year"))).toBe(true);
  });

  it("stops a scan the signal has aborted, and reads no more", async () => {
    const abort = new AbortController();
    const known = newKnown();
    let turns = 0;
    const done = await scanCompared(
      lunarLib,
      COMPARED,
      range(2026),
      known,
      {
        turn: async () => {
          turns += 1;
          if (turns === 3) abort.abort();
        },
      },
      abort.signal,
    );
    expect(done).toBe(false);
    expect(turns).toBe(3);
  });
});

describe("the end of the Vietnamese calendar", () => {
  it("compares its last lunar year and nothing after it", () => {
    expect(model(2102).calendars[0]!.newYear).not.toBeNull();
    expect(model(2102).note).toBeNull();
    const after = model(2104);
    expect(after.calendars[0]!.newYear).toBeNull();
    expect(after.calendars[1]!.newYear).not.toBeNull();
    expect(after.note).toMatch(/^Vietnamese: no date in this calendar/);
    expect(strongest(yearKinds(newKnown(), COMPARED, 2104, lunarLib))).toBe(
      "none",
    );
  });
});
