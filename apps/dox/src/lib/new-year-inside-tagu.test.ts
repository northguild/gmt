/** New Year Inside Tagu's facts against the real library, one test per kind of reading. */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  CUSTOM_PRESET_ID,
  YEAR_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type YearState,
} from "./new-year-inside-tagu";
import {
  MAX_CALL_LINES,
  MAX_STRETCH,
  callsOf,
  clampPosition,
  printsOldYear,
  readingOf,
  todayState,
  yearReader,
} from "./new-year-inside-tagu-read";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const state = (year: string, day: number | string = 1): YearState => ({
  year,
  day: String(day),
});
const read = (year: string, day: number | string = 1) =>
  readingOf(lib, yearReader(lib), state(year, day));
const ready = (year: string, day: number | string = 1) => {
  const reading = read(year, day);
  if (reading.kind !== "ready") throw new Error(`no reading for ${year}`);
  return reading;
};

describe("the longest month", () => {
  it("is the longest month the library reads", () => {
    const longest = Math.max(
      ...[1218, 1380, 1386, 1388, 1400, 2000].flatMap((year) =>
        ready(String(year)).facts.stretch.map((d) => d.day),
      ),
    );
    expect(longest).toBe(BURMESE_RANGE.longestMonth);
  });
});

describe("readingOf", () => {
  it("reads 16 April 2024 as year 1386 that prints 1385", () => {
    const { facts, cursor } = ready("1386", 8);
    expect(cursor).toMatchObject({
      iso: "2024-04-16",
      monthCode: "M01",
      day: 8,
      year: 1386,
      solarYear: 1385,
    });
    expect(facts.tagu1).toBe("2024-04-09");
    expect(facts.newYear).toBe("2024-04-17");
    expect(facts.oldDays).toBe(8);
  });

  it("counts the old-year days: the same as the days that print the old year", () => {
    for (const year of [1218, 1380, 1386, 1387, 1388, 1500, 2000]) {
      const { facts } = ready(String(year));
      const marked = facts.stretch.filter(printsOldYear).length;
      expect(marked).toBe(facts.oldDays);
      const first = facts.stretch.findIndex((d) => d.iso === facts.newYear);
      expect(first).toBe(facts.oldDays);
    }
  });

  it("places New Year inside M02 in year 1380, and in a 385-day year 1388", () => {
    const m02 = ready("1380", 32);
    expect(m02.cursor).toMatchObject({
      iso: "2018-04-17",
      monthCode: "M02",
      day: 3,
      solarYear: 1380,
    });
    expect(m02.facts.newYear).toBe("2018-04-17");
    const long = ready("1388", 31);
    expect(long.facts.newYear).toBe("2026-04-17");
    expect(long.facts.oldDays).toBe(30);
    expect(long.cursor.iso).toBe("2026-04-17");
  });

  it("reads a whole stretch of at most two longest months", () => {
    for (const year of [1218, 1380, 1388, 2199]) {
      const { stretch } = ready(String(year)).facts;
      expect(stretch.length).toBeLessThanOrEqual(MAX_STRETCH);
      expect(new Set(stretch.map((d) => d.monthCode))).toEqual(
        new Set(["M01", "M02"]),
      );
    }
  });

  it("clamps the cursor to the stretch, and keeps the position it was", () => {
    const length = ready("1386").facts.stretch.length;
    expect(ready("1386", 0).cursor.position).toBe(1);
    expect(ready("1386", 9999).cursor.position).toBe(length);
    expect(ready("1386", "x").cursor.position).toBe(1);
    expect(clampPosition("5", 59)).toBe(5);
  });

  it.each(["abc", "", "13.5"])(
    "reads NO SIGNAL for the text %j, which the library refuses",
    (year) => {
      const reading = read(year);
      expect(reading.kind).toBe("refused");
      expect(callsOf(reading)).toHaveLength(1);
    },
  );

  it.each(["5", "1217", String(BURMESE_RANGE.lastWholeYear + 2), "-3"])(
    "reads year %s as a date this calendar has none for, not as NO SIGNAL",
    (year) => {
      const reading = read(year);
      expect(reading.kind).toBe("out-of-range");
    },
  );

  it("reads the first and the last whole year", () => {
    expect(read(String(BURMESE_RANGE.firstWholeYear)).kind).toBe("ready");
    expect(read(String(BURMESE_RANGE.lastWholeYear)).kind).toBe("ready");
  });

  it("prints the build, the diff and the cursor day's read, in that order", () => {
    const calls = callsOf(ready("1386", 8));
    expect(calls).toHaveLength(MAX_CALL_LINES);
    expect(calls[0]!.call).toContain("1386");
    expect(calls[1]!.call).toContain("diffDate(");
    expect(calls[1]!.result).toBe("8");
    expect(calls[2]!.call).toContain("2024-04-16");
  });

  it("reads a year once however often the cursor moves", () => {
    const reader = yearReader(lib);
    const first = reader(1386);
    expect(reader(1386)).toBe(first);
  });
});

describe("todayState", () => {
  it("puts the cursor on today when today is in the stretch", () => {
    const at = todayState(lib, yearReader(lib), "2024-04-16");
    expect(at).toEqual({ year: "1386", day: "8" });
  });

  it("puts the cursor on M01 1 when today is past the stretch", () => {
    const at = todayState(lib, yearReader(lib), "2024-12-01");
    expect(at?.day).toBe("1");
  });

  it("is null outside the range the library reads", () => {
    expect(todayState(lib, yearReader(lib), "1800-01-01")).toBeNull();
  });
});

describe("the presets", () => {
  it.each(YEAR_PRESETS.map((p) => [p.id, p] as const))(
    "%s opens on the day its description names",
    (_id, p) => {
      const { facts, cursor } = ready(String(p.year), p.day);
      expect(p.description).toContain(String(p.year));
      expect(p.description).toContain(
        cursor.iso === facts.newYear ? facts.newYear : cursor.iso,
      );
    },
  );

  it("describes year 1380 and 1388 with the library's own numbers", () => {
    const m02 = YEAR_PRESETS.find((p) => p.id === "new-year-in-m02")!;
    const a = ready(String(m02.year), m02.day);
    expect(m02.description).toContain(a.facts.newYear);
    expect(m02.description).toContain(`${a.cursor.monthCode} ${a.cursor.day}`);
    const long = YEAR_PRESETS.find((p) => p.id === "long-year")!;
    const b = ready(String(long.year), long.day);
    expect(long.description).toContain(String(b.facts.oldDays));
    expect(long.description).toContain(b.facts.newYear);
    const days = lib.plain.diffDate(
      b.facts.tagu1,
      ready(String(long.year + 1)).facts.tagu1,
      "days",
    );
    expect(long.description).toContain(`${days} days`);
  });

  it("matches a state to its preset and calls any other custom", () => {
    for (const p of YEAR_PRESETS) {
      expect(matchPreset(presetState(p))).toBe(p.id);
    }
    expect(matchPreset({ year: "1400", day: "3" })).toBe(CUSTOM_PRESET_ID);
  });
});

describe("arguments", () => {
  it("seeds from a preset, a year or a day", () => {
    expect(readArgs({ preset: "new-year-in-m02" })).toEqual({
      year: "1380",
      day: "32",
    });
    expect(readArgs({ year: 1400, day: "5" })).toEqual({
      year: "1400",
      day: "5",
    });
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: "1" })).toBe(true);
  });

  it("keeps year text that is no integer, so a link can carry it", () => {
    expect(readArgs({ year: "abc" }).year).toBe("abc");
  });

  it("writes a preset or the typed state into a link", () => {
    expect(permalinkOf(presetState(YEAR_PRESETS[0]!))).toEqual({
      preset: YEAR_PRESETS[0]!.id,
    });
    expect(permalinkOf({ year: "1400", day: "3" })).toEqual({
      year: "1400",
      day: "3",
    });
  });
});
