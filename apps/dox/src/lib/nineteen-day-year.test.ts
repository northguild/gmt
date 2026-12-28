/** The Nineteen-Day Year's facts against the real library, one test per kind of reading. */
import { BAHAI_RANGE } from "~/data/calendar-ranges";
import { loadBahaiLib, type BahaiLib } from "./bahai-lib";
import {
  CUSTOM_PRESET_ID,
  YEAR_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type YearState,
} from "./nineteen-day-year";
import {
  MAX_CALL_LINES,
  callsOf,
  dayFitting,
  dayOfCell,
  extraRow,
  readingOf,
  todayState,
  yearReader,
} from "./nineteen-day-year-read";

let lib: BahaiLib;
beforeAll(async () => {
  lib = await loadBahaiLib();
});

const state = (year: string, day: number | string): YearState => ({
  year,
  day: String(day),
  locale: "en",
});

const read = (year: string, day: number | string) =>
  readingOf(lib, yearReader(lib), state(year, day));

const ok = (year: string, day: number | string) => {
  const reading = read(year, day);
  if (reading.kind !== "ok") throw new Error(`refused: ${year}`);
  return reading;
};

describe("readingOf", () => {
  it("reads year 183 day 275 as day 9 of M15 on 2026-12-20", () => {
    const { facts, day } = ok("183", 275);
    expect(facts.days).toBe(365);
    expect(facts.rows).toHaveLength(BAHAI_RANGE.rows);
    expect([day.code, day.day, day.iso, day.eve]).toEqual([
      "M15",
      9,
      "2026-12-20",
      "2026-12-19",
    ]);
    expect(extraRow(facts)).toMatchObject({ code: "M18L", days: 4 });
  });

  it("lays out four extra days in year 172", () => {
    const { facts, day } = ok("172", 343);
    const extra = extraRow(facts)!;
    expect([extra.code, extra.days, extra.first]).toEqual([
      "M18L",
      4,
      "2016-02-26",
    ]);
    expect([day.code, day.day, day.iso]).toEqual(["M18L", 1, "2016-02-26"]);
  });

  it("lays out five extra days and 366 days in year 174", () => {
    const { facts, day } = ok("174", 347);
    expect(facts.days).toBe(366);
    expect(extraRow(facts)).toMatchObject({ code: "M18L", days: 5 });
    expect([day.code, day.day, day.iso]).toEqual(["M18L", 5, "2018-03-01"]);
  });

  it("reads the last published and first computed days", () => {
    expect(ok("221", 365).day).toMatchObject({
      code: "M19",
      day: 19,
      iso: "2065-03-19",
    });
    expect(ok("222", 1).day).toMatchObject({
      code: "M01",
      day: 1,
      iso: "2065-03-20",
    });
  });

  it("reads the last day of the last year", () => {
    expect(ok("361", 365).day).toMatchObject({
      code: "M19",
      day: 19,
      iso: "2205-03-20",
    });
  });

  it("places the two holy days in the rows", () => {
    const { facts } = ok("183", 1);
    expect(facts.holy.map((h) => [h.key, h.iso])).toEqual([
      ["bab", "2026-11-10"],
      ["bahaullah", "2026-11-11"],
    ]);
    for (const h of facts.holy) {
      expect(facts.rows[h.row]!.first <= h.iso).toBe(true);
    }
  });

  it.each(["0", "-1", "366", "999", "abc", "", "4.5"])(
    "refuses the day %j of year 183, which has 365 days, as the day's",
    (day) => {
      const reading = read("183", day);
      expect(reading).toMatchObject({ kind: "refused", of: "day" });
    },
  );

  it("takes the last day of a year and refuses the one after it", () => {
    expect(read("174", 366).kind).toBe("ok");
    expect(read("174", 367).kind).toBe("refused");
  });

  it("moves a day past a shorter year's end to its last day", () => {
    const { facts } = ok("172", 1);
    expect(dayFitting(facts, "366")).toBe(String(facts.days));
    expect(dayFitting(facts, "300")).toBe("300");
    expect(dayFitting(facts, "abc")).toBe("abc");
  });

  it.each(["text", "", "183.5"])(
    "refuses %j and prints the empty answer",
    (year) => {
      const reading = read(year, 1);
      expect(reading).toMatchObject({ kind: "refused", of: "year" });
      expect(callsOf(reading).map((c) => c.result)).toEqual([""]);
    },
  );

  it.each(["171", "362"])(
    "reads the whole year %s as past the range and prints the empty answer",
    (year) => {
      const reading = read(year, 1);
      expect(reading.kind).toBe("outside");
      expect(callsOf(reading).map((c) => c.result)).toEqual([""]);
    },
  );

  it("reads again once the year is valid", () => {
    expect(read("text", 9).kind).toBe("refused");
    expect(read("183", 9).kind).toBe("ok");
  });

  it("prints every call the reading made, in the order it made them", () => {
    const reading = ok("183", 275);
    const printed = callsOf(reading).map((c) => c.call);
    expect(printed).toHaveLength(MAX_CALL_LINES);
    expect(printed[0]).toMatch(/^buildDateFromBahaiCalendarYear/);
    expect(printed.filter((c) => c.startsWith("addDate("))).toHaveLength(
      BAHAI_RANGE.rows,
    );
    expect(printed.at(-1)).toMatch(/^formatDate\(/);
    expect(printed.at(-2)).toMatch(/^subtractDate\(/);
  });

  it("prints no more lines than the frame holds, for every year", () => {
    const readYear = yearReader(lib);
    for (let y = BAHAI_RANGE.firstYear; y <= BAHAI_RANGE.lastYear; y++) {
      const reading = readingOf(lib, readYear, state(String(y), 1));
      expect(callsOf(reading).length).toBeLessThanOrEqual(MAX_CALL_LINES);
    }
  });

  it("prints the build alone for a year it refused", () => {
    expect(callsOf(read("171", 1))).toHaveLength(1);
  });
});

describe("the year's rows", () => {
  it("add up to the year, and the last row ends before the next year starts", () => {
    const readYear = yearReader(lib);
    for (
      let year = BAHAI_RANGE.firstYear;
      year < BAHAI_RANGE.lastYear;
      year++
    ) {
      const here = readYear(year);
      const next = readYear(year + 1);
      if (here.kind !== "year" || next.kind !== "year") {
        throw new Error(`refused: ${year}`);
      }
      expect(here.rows.reduce((sum, r) => sum + r.days, 0)).toBe(here.days);
      const last = here.rows.at(-1)!;
      expect(lib.plain.addDate(last.first, { days: last.days })).toBe(
        next.first,
      );
    }
  });

  it("is read once for a year, however often the day moves", () => {
    const calls = { read: 0 };
    const counted: BahaiLib = {
      ...lib,
      adapters: {
        ...lib.adapters,
        bahai: {
          ...lib.adapters.bahai,
          read: (iso) => {
            calls.read++;
            return lib.adapters.bahai.read(iso);
          },
        },
      },
    };
    const readYear = yearReader(counted);
    readingOf(counted, readYear, state("183", 1));
    const afterYear = calls.read;
    readingOf(counted, readYear, state("183", 2));
    readingOf(counted, readYear, state("183", 3));
    expect(calls.read - afterYear).toBe(2);
    // The rows, the two holy days and the chosen day.
    expect(afterYear).toBe(BAHAI_RANGE.rows + 3);
  });
});

describe("dayOfCell", () => {
  it("counts a cell's day from the first day of the year", () => {
    const { facts } = ok("172", 1);
    expect(dayOfCell(facts.rows, 0, 0)).toBe(1);
    expect(dayOfCell(facts.rows, 1, 2)).toBe(BAHAI_RANGE.longestMonth + 3);
    const extra = facts.rows.findIndex((r) => r.code === "M18L");
    expect(dayOfCell(facts.rows, extra, 0)).toBe(343);
  });

  it("is null past the end of a row, and for a row that is not there", () => {
    const { facts } = ok("172", 1);
    const extra = facts.rows.findIndex((r) => r.code === "M18L");
    expect(dayOfCell(facts.rows, extra, 4)).toBeNull();
    expect(dayOfCell(facts.rows, facts.rows.length, 0)).toBeNull();
  });
});

describe("the presets", () => {
  it.each(YEAR_PRESETS)("$id reads what its description says", (preset) => {
    const reading = ok(String(preset.year), preset.day);
    for (const iso of preset.description.match(/\d{4}-\d{2}-\d{2}/g) ?? []) {
      const last = lib.plain.addDate(reading.facts.first, {
        days: reading.facts.days - 1,
      });
      expect(iso >= reading.facts.first && iso <= last).toBe(true);
    }
  });

  it("matches a state to its preset and calls any other custom", () => {
    for (const preset of YEAR_PRESETS) {
      expect(matchPreset(presetState(preset))).toBe(preset.id);
    }
    expect(matchPreset(state("183", 1))).toBe(CUSTOM_PRESET_ID);
  });
});

describe("arguments", () => {
  it("seeds from a preset, a year, a day or a locale", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: "200" })).toBe(true);
    expect(readArgs({ preset: "extra-days-5" })).toMatchObject({
      year: "174",
      day: "347",
    });
    expect(readArgs({ year: "200", day: "12", locale: "fr" })).toEqual({
      year: "200",
      day: "12",
      locale: "fr",
    });
  });

  it("keeps year text that is no integer, so a link can carry it", () => {
    expect(readArgs({ year: "abc" }).year).toBe("abc");
    expect(readArgs({ day: "abc" }).day).toBe("abc");
    expect(readArgs({ day: 400 }).day).toBe("400");
  });

  it("writes a preset or the typed state into a link", () => {
    expect(permalinkOf(presetState(YEAR_PRESETS[0]!))).toEqual({
      preset: YEAR_PRESETS[0]!.id,
    });
    expect(permalinkOf(state("200", 5))).toEqual({
      year: "200",
      day: "5",
      locale: "en",
    });
  });

  it("starts on today's date", () => {
    const today = todayState(lib, "en");
    expect(today).not.toBeNull();
    expect(Number(today!.year)).toBeGreaterThanOrEqual(BAHAI_RANGE.firstYear);
  });
});
