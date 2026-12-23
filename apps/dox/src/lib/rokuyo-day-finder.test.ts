import { ROKUYO_NAMES } from "~/data/rokuyo-names";
import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import {
  firstMatch,
  isOutside,
  matchesOf,
  monthSpans,
  permalinkOf,
  readArgs,
  rokuyoYear,
  yearDiffers,
} from "./rokuyo-day-finder";
import { PAGE_ROWS } from "./rokuyo-day-finder-view";

const NAMES = Object.keys(ROKUYO_NAMES) as (keyof typeof ROKUYO_NAMES)[];

let lib: JapaneseLib;
beforeAll(async () => {
  lib = await loadJapaneseLib();
});

const read = (year: number) => rokuyoYear(lib, String(year))!;

/** How long one month's list can be for one name. */
function longestMonth(year: number): number {
  const counts = new Map<string, number>();
  for (const name of NAMES) {
    const { every, some } = matchesOf(read(year), name, null);
    for (const iso of [...every, ...some.map((s) => s.date)]) {
      const key = `${name} ${iso.slice(0, 7)}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return Math.max(...counts.values());
}

describe("a year's read", () => {
  it.each([
    [2033, 236, 129],
    [2034, 316, 49],
    [1888, 324, 0],
    [2103, 37, 0],
  ])("%i has %i days that agree and %i that differ", (year, agree, differ) => {
    const all = NAMES.map((name) => matchesOf(read(year), name, null));
    expect(yearDiffers(read(year))).toBe(differ);
    expect(all.reduce((n, m) => n + m.every.length, 0)).toBe(agree);
    expect(all.reduce((n, m) => n + m.some.length, 0)).toBe(2 * differ);
  });

  it("finds the known days of 2017", () => {
    const every = (name: keyof typeof ROKUYO_NAMES) =>
      matchesOf(read(2017), name, null).every;
    expect(every("tomobiki")).toContain("2017-02-26");
    expect(every("senbu")).toEqual(
      expect.arrayContaining(["2017-02-27", "2017-03-28"]),
    );
    expect(every("sensho")).toContain("2017-03-27");
  });

  it("gives 2033-09-23 to senbu and tomobiki in part, and to no other name", () => {
    const part = NAMES.flatMap((name) => {
      const hit = matchesOf(read(2033), name, null).some.find(
        (s) => s.date === "2033-09-23",
      );
      return hit ? [[name, hit.resolutions]] : [];
    });
    expect(part).toEqual([
      ["tomobiki", ["leap-month-7"]],
      ["senbu", ["leap-month-11", "leap-month-1"]],
    ]);
  });

  it("finds 2034-02-19 for sensho, and the last butsumetsu of 2103", () => {
    expect(matchesOf(read(2034), "sensho", null).every).toContain("2034-02-19");
    expect(matchesOf(read(2103), "butsumetsu", null).every.at(-1)).toBe(
      "2103-02-06",
    );
  });

  it("keeps the weekday", () => {
    const sundays = matchesOf(read(2033), "tomobiki", 7);
    const all = matchesOf(read(2033), "tomobiki", null);
    expect(sundays.every.length).toBeGreaterThan(0);
    expect(sundays.every.length).toBeLessThan(all.every.length);
    expect(firstMatch(sundays)).toBe(
      [sundays.every[0], sundays.some[0]?.date].sort()[0],
    );
  });

  it("matches nothing with no name", () => {
    expect(matchesOf(read(2033), null, null)).toEqual({ every: [], some: [] });
  });

  it("gives each month the days the calendar has", () => {
    expect(monthSpans(read(1888)).slice(0, 2)).toEqual([
      { from: 0, days: 0 },
      { from: 12, days: 29 },
    ]);
    expect(monthSpans(read(2103)).slice(0, 3)).toEqual([
      { from: 1, days: 31 },
      { from: 1, days: 6 },
      { from: 0, days: 0 },
    ]);
  });

  it("reads a year outside the calendar as having no date, and text as no year", () => {
    expect(isOutside(read(1500))).toBe(true);
    expect(isOutside(read(12000))).toBe(true);
    expect(rokuyoYear(lib, "next year")).toBeNull();
    expect(rokuyoYear(lib, "")).toBeNull();
  });

  it.each([1888, 2017, 2026, 2033, 2034, 2103])(
    "fits every month of %i in the rows a page holds",
    (year) => {
      expect(longestMonth(year)).toBeLessThanOrEqual(PAGE_ROWS);
    },
  );

  it("needs all the rows a page holds, in 2033 or 2034", () => {
    expect(Math.max(longestMonth(2033), longestMonth(2034))).toBe(PAGE_ROWS);
  });
});

describe("the arguments", () => {
  it("open on the reader's year with no name", () => {
    expect(readArgs({}, 2026)).toEqual({
      rokuyo: null,
      year: "2026",
      weekday: null,
      shown: null,
    });
    expect(readArgs({}, 1500).year).toBe("1888");
  });

  it("set only the year from a preset", () => {
    expect(readArgs({ preset: "year-2033" }, 2026)).toMatchObject({
      rokuyo: null,
      weekday: null,
      year: "2033",
    });
    expect(readArgs({ preset: "this-year" }, 2026).year).toBe("2026");
  });

  it("take a date's year when no year is given", () => {
    expect(readArgs({ date: "2034-02-19" }, 2026).year).toBe("2034");
  });

  it("drop a name or weekday that is none", () => {
    expect(
      readArgs({ rokuyo: "toString", weekday: 9, year: "" }, 2026),
    ).toEqual({ rokuyo: null, weekday: null, year: "", shown: null });
  });

  it("round trip as strings", () => {
    const state = readArgs(
      { rokuyo: "tomobiki", year: 2033, weekday: 7, date: "2033-01-02" },
      2026,
    );
    expect(permalinkOf(state)).toEqual({
      rokuyo: "tomobiki",
      year: "2033",
      weekday: "7",
      date: "2033-01-02",
    });
    expect(readArgs(permalinkOf(state), 2026)).toEqual(state);
  });
});
