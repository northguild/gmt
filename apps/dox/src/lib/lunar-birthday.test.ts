import {
  KHMER_LUNAR_RANGE,
  LAO_LUNAR_RANGE,
  THAI_LUNAR_RANGE,
} from "~/data/calendar-ranges";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { lunarLib as lib } from "~/test/lunar-lib";
import {
  BIRTHDAY_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type BirthdayState,
} from "./lunar-birthday";
import {
  BLANK_ROW,
  buildModel,
  callsSizerText,
  readsSamples,
} from "./lunar-birthday-model";
import { LUNAR_CALENDARS, type LunarCalendarId } from "./lunar-calendars";
import { isLeapCode } from "./lunar-reader";
import { ROW_COUNT } from "./year-rows";

const THIS_YEAR = 2026;

const state = (over: Partial<BirthdayState> = {}): BirthdayState => ({
  birth: "2020-06-07",
  calendar: "chinese",
  year: "2026",
  locale: "zh",
  ...over,
});

describe("the presets", () => {
  it("name two leap-month births, a thirtieth, a dangi leap month, a common month and a Vietnamese one", () => {
    const facts = (id: string) => {
      const p = BIRTHDAY_PRESETS.find((x) => x.id === id)!;
      return buildModel(lib, presetState(p, THIS_YEAR));
    };
    for (const id of [
      "leap-fourth",
      "leap-second",
      "dangi-leap",
      "vietnamese-leap",
    ]) {
      expect(isLeapCode(facts(id).facts!.monthCode)).toBe(true);
    }
    expect(facts("day-thirty").facts!.day).toBe(30);
    expect(facts("common").facts!.leap).toBe(false);
    expect(facts("common").rows.every((r) => r.verdict === "kept")).toBe(true);
  });

  it("opens the leap presets on years where the birthday is both kept and moved", () => {
    const rows = buildModel(
      lib,
      presetState(BIRTHDAY_PRESETS.find((p) => p.id === "day-thirty")!),
    ).rows;
    expect(rows.some((r) => r.verdict === "kept")).toBe(true);
    expect(rows.some((r) => r.verdict === "day moved")).toBe(true);
  });

  it("each match its own state, and a changed value is custom", () => {
    for (const p of BIRTHDAY_PRESETS) {
      expect(matchPreset(presetState(p, THIS_YEAR), THIS_YEAR)).toBe(p.id);
    }
    expect(matchPreset(state({ birth: "2020-06-08" }), THIS_YEAR)).toBe(
      "custom",
    );
  });
});

describe("readArgs and permalinkOf", () => {
  it("seeds from a preset, then overrides what was typed", () => {
    const seeded = readArgs(
      { preset: "common", birth: "", year: "abc", calendar: "dangi" },
      THIS_YEAR,
    );
    expect(seeded).toMatchObject({
      birth: "",
      year: "abc",
      calendar: "dangi",
      locale: "zh",
    });
  });

  it("reads each calendar of the registry and ignores any other", () => {
    for (const { id } of LUNAR_CALENDARS) {
      expect(readArgs({ calendar: id }, THIS_YEAR).calendar).toBe(id);
    }
    expect(readArgs({ calendar: "hebrew" }, THIS_YEAR).calendar).toBe(
      "chinese",
    );
  });

  it("writes the preset alone while one matches, else the typed values", () => {
    expect(
      permalinkOf(presetState(BIRTHDAY_PRESETS[0]!, THIS_YEAR), THIS_YEAR),
    ).toEqual({
      preset: "leap-fourth",
    });
    expect(permalinkOf(state({ year: "2031" }), THIS_YEAR)).toEqual({
      birth: "2020-06-07",
      calendar: "chinese",
      year: "2031",
      locale: "zh",
    });
  });

  it("is seeded by any key", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: 2033 })).toBe(true);
  });
});

describe("buildModel", () => {
  it("reads a leap-month birth and moves it in years without that month", () => {
    const model = buildModel(lib, state({ year: "2026" }));
    expect(model.facts).toMatchObject({
      monthCode: "M04L",
      day: 16,
      leap: true,
    });
    expect(model.rows).toHaveLength(ROW_COUNT);
    const moved = model.rows.find((r) => r.verdict === "month moved")!;
    expect(moved.exact).toBe("no date");
    expect(moved.reject).toBe("no date");
    expect(moved.constrainCode).toBe("M04");
    expect(moved.constrain).not.toBe("no date");
  });

  it("gives a refused birth date no facts and blank rows, never a throw", () => {
    for (const birth of ["", "2020-13-01", "2020-02-30"]) {
      const model = buildModel(lib, state({ birth }));
      expect(model.facts).toBeNull();
      expect(model.rows).toEqual(Array(ROW_COUNT).fill(BLANK_ROW));
    }
  });

  it("gives blank rows for a year that is no integer, but keeps the facts", () => {
    const model = buildModel(lib, state({ year: "soon" }));
    expect(model.facts).not.toBeNull();
    expect(model.rows).toEqual(Array(ROW_COUNT).fill(BLANK_ROW));
  });

  it("prints the calls of the facts and of the first row only", () => {
    const calls = buildModel(lib, state()).calls;
    expect(calls[0]).toBe('isValidDate("2020-06-07"); // true');
    expect(
      calls.filter((c) => c.startsWith("buildCalendarDateFromYear")),
    ).toHaveLength(1);
    expect(calls.filter((c) => c.startsWith("addDate"))).toHaveLength(2);
  });

  it("sizes the printed calls with every call taking its longest path", () => {
    expect(callsSizerText().split("\n").length).toBeGreaterThanOrEqual(
      buildModel(lib, state()).calls.length,
    );
  });
});

const FIRST_DAY: Partial<Record<LunarCalendarId, string>> = {
  "khmer-lunar": KHMER_LUNAR_RANGE.first,
  "lao-lunar": LAO_LUNAR_RANGE.first,
  "thai-lunar": THAI_LUNAR_RANGE.first,
};

describe("the Khmer, Lao and Thai presets", () => {
  it.each([
    ["khmer-leap", "M07L", 15],
    ["lao-leap-day", "M07", 30],
    ["thai-common", "M03", 23],
  ])("reads %s as born in %s, day %i", (id, monthCode, day) => {
    const preset = BIRTHDAY_PRESETS.find((p) => p.id === id)!;
    const model = buildModel(lib, presetState(preset, THIS_YEAR));
    expect(model.facts).toMatchObject({ monthCode, day });
    // Eight years from the birth year hold both a leap year and a common one.
    const kept = model.rows.map((r) => r.verdict === "kept");
    expect(model.rows).toHaveLength(ROW_COUNT);
    if (monthCode !== "M03") {
      expect(kept).toContain(true);
      expect(kept).toContain(false);
    } else {
      expect(kept).not.toContain(false);
    }
  });
});

describe("readsSamples", () => {
  it("reads each preset's birth date in each calendar", () => {
    // One more a calendar than the presets: the second of two days with one number, the longest.
    // A birth date before a calendar's first day has no reading there, so it gives no line.
    const readable = LUNAR_CALENDARS.flatMap(({ id }) =>
      BIRTHDAY_PRESETS.filter((p) => p.birth >= (FIRST_DAY[id] ?? "")),
    );
    expect(readsSamples(lib, "zh")).toHaveLength(
      readable.length + LUNAR_CALENDARS.length,
    );
  });
});

describe("the words on the page", () => {
  it("uses no judging or ceremonial word in a preset or a note", () => {
    const said = [
      ...BIRTHDAY_PRESETS.flatMap((p) => [p.label, p.description]),
      HOLY_DAY_NOTE,
    ].join(" ");
    expect(said).not.toMatch(
      /\b(wrong|late|corrected|erratic|royal|king|queen|flag|temple)\b/i,
    );
  });
});
