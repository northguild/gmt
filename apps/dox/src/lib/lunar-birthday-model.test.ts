import { lunarLib as lib } from "~/test/lunar-lib";
import { rerunMatches } from "~/test/rerun-call";
import { BIRTHDAY_PRESETS, presetState } from "./lunar-birthday";
import { NO_CALENDAR_DATE, NO_DATE } from "./calendrical-text";
import {
  buildModel,
  carryYear,
  callsSizerText,
  readsSamples,
  WRITTEN_SAMPLES,
} from "./lunar-birthday-model";
import { birthPath } from "./lunar-birthday-paths";
import { LUNAR_CALENDARS, lunarRow } from "./lunar-calendars";

const THIS_YEAR = 2026;
const vietnamese = BIRTHDAY_PRESETS.find((p) => p.id === "vietnamese-leap")!;
const state = (over = {}) => ({
  ...presetState(vietnamese, THIS_YEAR),
  ...over,
});
const rowOf = (m: ReturnType<typeof buildModel>, year: number) =>
  m.rows.find((r) => r.year === year)!;

describe("the Vietnamese preset", () => {
  const model = buildModel(lib, state());

  it("is born in a leap second month, on its first day", () => {
    expect(model.facts).toMatchObject({
      monthCode: "M02L",
      day: 1,
      leap: true,
      reads: "M02L, day 1",
      written: "1985-03-21",
    });
  });

  it("keeps the birthday in 2023, the year that month comes back", () => {
    expect(rowOf(model, 2023)).toMatchObject({
      exact: "2023-03-22",
      verdict: "kept",
    });
  });

  it("moves it to the second month in a year without that leap month, and rejects it", () => {
    const next = buildModel(lib, state({ year: "1986" }));
    expect(next.rows[0]).toMatchObject({
      year: 1986,
      exact: "no date",
      verdict: "month moved",
      constrain: "1986-03-10",
      constrainCode: "M02",
      reject: "no date",
    });
  });

  it("reads the same birth date in a common month of the Chinese calendar, kept every year", () => {
    const chinese = buildModel(lib, state({ calendar: "chinese" }));
    expect(chinese.facts?.leap).toBe(false);
    expect(chinese.rows.every((r) => r.verdict === "kept")).toBe(true);
  });

  it("calls a thirtieth day that the month lacks a day moved", () => {
    const model = buildModel(
      lib,
      state({ birth: "2021-02-11", year: "2026", locale: "vi" }),
    );
    expect(model.facts?.day).toBe(30);
    expect(rowOf(model, 2026)).toMatchObject({
      verdict: "day moved",
      constrainCode: model.facts?.monthCode,
      reject: "no date",
    });
  });
});

describe("the printed calls", () => {
  it("run again to the result printed beside them, and name no formatter", () => {
    const calls = buildModel(lib, state()).calls;
    expect(calls.length).toBeGreaterThan(4);
    for (const line of calls) expect(rerunMatches(line), line).toBe(true);
    expect(calls.join("\n")).not.toContain("formatDate");
  });

  it("are no longer than the sizer's, for every calendar", () => {
    const sizer = callsSizerText().split("\n").length;
    for (const p of BIRTHDAY_PRESETS) {
      for (const { id } of LUNAR_CALENDARS) {
        const model = buildModel(lib, {
          ...presetState(p, THIS_YEAR),
          calendar: id,
        });
        expect(model.calls.length, `${p.id} in ${id}`).toBeLessThanOrEqual(
          sizer,
        );
      }
    }
  });
});

describe("the line before a calendar's rule starts", () => {
  const vietnameseSince = lunarRow("vietnamese").since!;
  const burmeseSince = lunarRow("burmese").since!;
  /** A birth before and after each rule starts, and a row year well after it, in that calendar's own years. */
  const CASES = {
    vietnamese: { early: "1950-05-05", late: "1985-03-21", lateYear: "2020" },
    burmese: { early: "1900-05-05", late: "1985-03-21", lateYear: "1400" },
    tibetan: { early: "1900-05-05", late: "1985-03-21", lateYear: "2020" },
    mongolian: { early: "1950-05-05", late: "1995-03-21", lateYear: "2020" },
  } as const;

  it("shows only for a calendar with a start, and only for an earlier birth or row year", () => {
    for (const { id } of LUNAR_CALENDARS) {
      const note = (over: object) =>
        buildModel(lib, state({ calendar: id, ...over })).note;
      const since = lunarRow(id).since;
      if (since === null) {
        // A year the calendar has dates in: three count Buddhist years, 543 ahead.
        const { firstYear = 0 } = lunarRow(id);
        const year = firstYear > 2026 ? "2569" : "2026";
        expect(note({ birth: "1992-05-05", year })).toBeNull();
        continue;
      }
      const c = CASES[id as keyof typeof CASES];
      expect(note({ birth: c.early, year: c.lateYear })).toBe(since.text);
      expect(note({ birth: c.late, year: String(since.year - 2) })).toBe(
        since.text,
      );
      expect(note({ birth: c.late, year: c.lateYear })).toBeNull();
    }
    expect(vietnameseSince.text).not.toBe(burmeseSince.text);
  });
});

describe("the year a calendar change opens on", () => {
  it("moves the typed year by the difference between the two reads of the birth", () => {
    const burmese = state({
      birth: "2015-07-01",
      calendar: "burmese",
      year: "1377",
    });
    const there = carryYear(lib, burmese, "vietnamese");
    expect(there).toBe("2015");
    const back = carryYear(
      lib,
      { ...burmese, calendar: "vietnamese", year: there },
      "burmese",
    );
    expect(back).toBe("1377");
  });

  it("leaves the year as typed when the year is no integer, the calendar is the same, or the date has no read", () => {
    const s = state({ birth: "2015-07-01", calendar: "burmese", year: "13x" });
    expect(carryYear(lib, s, "vietnamese")).toBe("13x");
    expect(carryYear(lib, { ...s, year: "1377" }, "burmese")).toBe("1377");
    expect(
      carryYear(lib, { ...s, birth: "1800-01-01", year: "1377" }, "vietnamese"),
    ).toBe("1377");
  });
});

describe("a birth before the Burmese range", () => {
  it("has no date in that calendar, and no rows to compute", () => {
    const model = buildModel(
      lib,
      state({ birth: "1800-01-01", calendar: "burmese", year: "1200" }),
    );
    expect(model.outOfRange).toBe(true);
    expect(model.facts).toBeNull();
    expect(
      model.rows.every((r) => r.exact === NO_DATE && r.reject === NO_DATE),
    ).toBe(true);
  });
});

describe("the path of each calendar", () => {
  it("is chosen by the registry's source, and a calendar with no locale text says its fields", () => {
    for (const { id, source } of LUNAR_CALENDARS) {
      const path = birthPath(lib, id);
      const reading = path.read("2024-02-10", null)!;
      const text = path.text(reading, "2024-02-10", "en", null);
      if (source === "calendrical") {
        expect(text).toBe(`${reading.monthCode}, day ${reading.day}`);
      } else expect(text).not.toBe("");
    }
  });
});

describe("a birth on the second of two days with one number", () => {
  const born = (birth: string) =>
    buildModel(lib, state({ birth, calendar: "tibetan", year: "2025" })).facts
      ?.reads;

  it("says it is the second, and says nothing for the first", () => {
    expect(born("2025-11-20")).toBe("M09, day 30, second of two");
    expect(born("2025-11-19")).toBe("M09, day 30");
  });
});

describe("the width samples", () => {
  it("size the Born-on line from every calendar, and the written value from the annotated forms", () => {
    const samples = readsSamples(lib, "zh");
    expect(samples).toContain("M02L, day 1");
    expect(samples.some((s) => s.endsWith(", second of two"))).toBe(true);
    expect(samples.some((s) => s.includes("闰"))).toBe(true);
    expect(WRITTEN_SAMPLES).toContain(NO_CALENDAR_DATE);
    expect(
      WRITTEN_SAMPLES.filter((s) => s !== NO_CALENDAR_DATE).every((s) =>
        s.includes("[u-ca="),
      ),
    ).toBe(true);
  });
});

describe("the end of the Vietnamese calendar", () => {
  it("dates the birthday in lunar year 2102 and not in 2103", () => {
    const model = buildModel(lib, state({ birth: "2000-03-06", year: "2102" }));
    expect(rowOf(model, 2102).exact).not.toBe("no date");
    expect(rowOf(model, 2103).exact).toBe("no date");
    expect(model.note).toMatch(/Vietnamese: no date in this calendar/);
  });

  it("reads no birth date after the last day, and says the range", () => {
    expect(buildModel(lib, state({ birth: "2103-02-06" })).outOfRange).toBe(
      false,
    );
    const after = buildModel(lib, state({ birth: "2103-02-07" }));
    expect(after.outOfRange).toBe(true);
    expect(after.rangeLine).toMatch(/2103/);
  });
});
