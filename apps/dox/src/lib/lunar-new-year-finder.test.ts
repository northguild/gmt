import { calendarLib as lib } from "~/test/calendar-lib";
import type { NativeFields, NativeTemporal } from "./native-temporal";
import {
  SLOT_COUNT,
  buildModel,
  callsSizerText,
  isSeeded,
  leapOf,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  walkYear,
  LUNAR_PRESETS,
} from "./lunar-new-year-finder";
import {
  LUNISOLAR_CALENDARS,
  type LunisolarCalendar,
} from "./calendar-systems";
import {
  DIFFERENCES_SHOWN,
  differencesText,
  emptyScan,
  scanRange,
  scanRangeOf,
  scanYear,
} from "./lunar-new-year-finder-scan";

/** A native Temporal that answers from the library itself, so it agrees in every year. */
function agreeing(offByOne?: {
  year: number;
  calendar: LunisolarCalendar;
}): NativeTemporal {
  return {
    PlainDate: {
      from: (item) => {
        const { calendar, year } = item as NativeFields;
        const first = lib.buildCalendarDateFromYear(
          year,
          "M01",
          1,
          calendar as LunisolarCalendar,
        );
        const iso = lib.convertDateToCalendar(first, "iso8601");
        const shown =
          offByOne?.year === year && offByOne.calendar === calendar
            ? lib.addDate(iso, { days: 1 })
            : iso;
        return { withCalendar: () => ({ toString: () => shown }) };
      },
    },
  };
}

const THIS_YEAR = 2026;

describe("walkYear", () => {
  it("finds 2023's leap month by the code the library gave, ending in L", () => {
    const months = walkYear(lib, 2023, "chinese", []);
    expect(months).toHaveLength(13);
    expect(leapOf(months)).not.toBeNull();
    expect(leapOf(months)!.endsWith("L")).toBe(true);
  });

  it("gives a year with no leap month twelve rows and no leap", () => {
    const months = walkYear(lib, 2024, "chinese", []);
    expect(months).toHaveLength(12);
    expect(leapOf(months)).toBeNull();
  });

  it("never gives more than the 13 slots, for any year of the slider and both calendars", () => {
    const { min, max } = scanRangeOf(THIS_YEAR);
    for (let year = min; year <= max; year += 1) {
      for (const calendar of LUNISOLAR_CALENDARS) {
        const months = walkYear(lib, year, calendar, []);
        expect(months.length).toBeLessThanOrEqual(SLOT_COUNT);
        expect(months.length).toBeGreaterThanOrEqual(12);
        for (const m of months) expect(m.days).toBeGreaterThanOrEqual(29);
      }
    }
  });

  it("starts on the New Year", () => {
    const months = walkYear(lib, 2023, "chinese", []);
    expect(months[0]!.code).toBe("M01");
    expect(months[0]!.first).toBe("2023-01-22");
  });
});

describe("buildModel", () => {
  it("reads both New Years with their weekdays and no native column without a Temporal", () => {
    const model = buildModel(lib, null, { year: "2023", calendar: "chinese" });
    expect(model.years.chinese.iso).toBe("2023-01-22");
    expect(model.years.dangi.iso).toBe("2023-01-22");
    expect(model.years.chinese.weekday).toBe("星期日");
    expect(model.native.chinese.kind).toBe("none");
    expect(model.native.dangi.kind).toBe("none");
    expect(model.calls.length).toBeGreaterThan(10);
  });

  it("says same with an agreeing native and differs with one a day off", () => {
    const state = { year: "2030", calendar: "chinese" } as const;
    const same = buildModel(lib, agreeing(), state);
    expect(same.native.chinese.kind).toBe("same");
    expect(same.native.dangi.kind).toBe("same");
    const off = buildModel(
      lib,
      agreeing({ year: 2030, calendar: "dangi" }),
      state,
    );
    expect(off.native.chinese.kind).toBe("same");
    expect(off.native.dangi.kind).toBe("differs");
  });

  it("says refused when the native from throws", () => {
    const throwing: NativeTemporal = {
      PlainDate: {
        from: () => {
          throw new RangeError("no");
        },
      },
    };
    const model = buildModel(lib, throwing, {
      year: "2030",
      calendar: "dangi",
    });
    expect(model.native.chinese.kind).toBe("refused");
  });

  it("places nothing for a typed text the library cannot read as a year", () => {
    const model = buildModel(lib, null, { year: "20x", calendar: "chinese" });
    expect(model.years.chinese.iso).toBeNull();
    expect(model.months).toEqual([]);
    const far = buildModel(lib, null, { year: "9999999", calendar: "chinese" });
    expect(far.years.chinese.iso).toBeNull();
    expect(far.months).toEqual([]);
  });

  it("prints the calls it made", () => {
    const model = buildModel(lib, agreeing(), {
      year: "2023",
      calendar: "chinese",
    });
    expect(model.calls[0]).toBe(
      'buildCalendarDateFromYear(2023, "M01", 1, "chinese"); // "2023-01-22[u-ca=chinese]"',
    );
    expect(
      model.calls.some((l) => l.startsWith("Temporal.PlainDate.from(")),
    ).toBe(true);
  });

  it("sizes the printed calls at the most the model can print", () => {
    const sizer = callsSizerText().split("\n").length;
    for (const year of ["2023", "2024"]) {
      for (const calendar of LUNISOLAR_CALENDARS) {
        const model = buildModel(lib, agreeing(), { year, calendar });
        expect(model.calls.length).toBeLessThanOrEqual(sizer);
      }
    }
  });
});

describe("presets and args", () => {
  it("opens on this year's Chinese months", () => {
    expect(presetState(LUNAR_PRESETS[0]!, THIS_YEAR)).toEqual({
      year: "2026",
      calendar: "chinese",
    });
  });

  it("matches a preset and carries only its id in a link", () => {
    const state = presetState(LUNAR_PRESETS[3]!, THIS_YEAR);
    expect(state).toEqual({ year: "2017", calendar: "dangi" });
    expect(matchPreset(state, THIS_YEAR)).toBe("y2017-dangi");
    expect(permalinkOf(state, THIS_YEAR)).toEqual({ preset: "y2017-dangi" });
  });

  it("carries a custom state as strings", () => {
    expect(permalinkOf({ year: "1800", calendar: "dangi" }, THIS_YEAR)).toEqual(
      {
        year: "1800",
        calendar: "dangi",
      },
    );
  });

  it("seeds from typed or text args and ignores a bad calendar", () => {
    expect(readArgs({ year: 2030 }, THIS_YEAR)).toEqual({
      year: "2030",
      calendar: "chinese",
    });
    expect(readArgs({ year: " 2030 ", calendar: "dangi" }, THIS_YEAR)).toEqual({
      year: "2030",
      calendar: "dangi",
    });
    expect(readArgs({ calendar: "hebrew" }, THIS_YEAR).calendar).toBe(
      "chinese",
    );
    expect(readArgs({ year: "abc" }, THIS_YEAR).year).toBe("abc");
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: 2030 })).toBe(true);
  });
});

describe("scanYear and scanRange", () => {
  it("matches in both directions where the native agrees", () => {
    const scanned = scanYear(lib, agreeing(), 2030);
    for (const calendar of LUNISOLAR_CALENDARS) {
      expect(scanned.forward[calendar]).toBe("match");
      expect(scanned.back[calendar]).toBe("match");
    }
  });

  it("reports every year of the range as matching, the total equal to the range", async () => {
    const range = { min: 2000, max: 2040 };
    const result = await scanRange(lib, agreeing(), range, {
      signal: new AbortController().signal,
    });
    expect(result.total).toBe(41);
    expect(result.checked).toBe(41);
    expect(result.differences).toEqual([]);
    for (const calendar of LUNISOLAR_CALENDARS) {
      expect(result.matches[calendar]).toEqual({ forward: 41, back: 41 });
    }
  });

  it("lists the one year a native reads a day off", async () => {
    const result = await scanRange(
      lib,
      agreeing({ year: 2020, calendar: "chinese" }),
      { min: 2015, max: 2025 },
      { signal: new AbortController().signal },
    );
    expect(result.matches.chinese.forward).toBe(10);
    expect(result.differences).toContainEqual({
      year: 2020,
      calendar: "chinese",
      direction: "forward",
      outcome: "differs",
    });
    expect(differencesText(result)).toContain("2020 Chinese New Year");
  });

  it("stops calling the library once the signal aborts", async () => {
    const abort = new AbortController();
    let calls = 0;
    const counting = {
      ...lib,
      buildCalendarDateFromYear: (
        ...args: Parameters<typeof lib.buildCalendarDateFromYear>
      ) => {
        calls += 1;
        if (calls === 4) abort.abort();
        return lib.buildCalendarDateFromYear(...args);
      },
    };
    const result = await scanRange(
      counting,
      agreeing(),
      { min: 2000, max: 2100 },
      { signal: abort.signal },
    );
    const atStop = calls;
    expect(result.stopped).toBe(true);
    expect(result.checked).toBeLessThan(result.total);
    expect(calls).toBe(atStop);
    expect(atStop).toBeLessThanOrEqual(8);
  });

  it("counts a refusing native as a difference named in words", async () => {
    const refusing: NativeTemporal = {
      PlainDate: {
        from: () => {
          throw new RangeError("no");
        },
      },
    };
    const result = await scanRange(
      lib,
      refusing,
      { min: 2020, max: 2020 },
      {
        signal: new AbortController().signal,
      },
    );
    expect(result.differences).toHaveLength(4);
    expect(differencesText(result)).toContain("(refused)");
  });

  it("names the first few differing years and counts the rest", () => {
    const result = emptyScan(100);
    for (let i = 0; i < DIFFERENCES_SHOWN + 3; i += 1) {
      result.differences.push({
        year: 2000 + i,
        calendar: "chinese",
        direction: "forward",
        outcome: "differs",
      });
    }
    expect(differencesText(result)).toMatch(/; and 3 more$/);
    expect(differencesText(emptyScan(5))).toBe("Years that differ: none");
  });
});
