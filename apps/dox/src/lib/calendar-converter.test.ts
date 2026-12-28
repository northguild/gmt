import { calendarLib as lib } from "~/test/calendar-lib";
import { CALENDAR_SYSTEMS } from "./calendar-systems";
import {
  CONVERTER_PRESETS,
  CUSTOM_PRESET_ID,
  ERA_SKIPPED_TEXT,
  NO_ERA_TEXT,
  buildModel,
  eraText,
  isSeeded,
  localeOptions,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type ConverterState,
} from "./calendar-converter";
import {
  callsSizerText,
  measureSamples,
  placeholderSamples,
} from "./calendar-converter-samples";
import type { NativeTemporal } from "./native-temporal";
import { WIDEST_DATE } from "./widest-date";

/** A browser Temporal that answers from the library, optionally with one field changed. */
function agreeing(
  change: Partial<Record<"day" | "monthCode", string>> = {},
): NativeTemporal {
  return {
    PlainDate: {
      from: (item) => {
        const date = String(item);
        return {
          withCalendar: (calendar) => {
            const written = lib.convertDateToCalendar(
              date,
              calendar as "chinese",
            );
            const era = lib.parseEraFromCalendarDate(written);
            return {
              toString: () => written,
              year: Number(lib.parseYearFromCalendarDate(written)),
              monthCode:
                change.monthCode ?? lib.parseMonthCodeFromCalendarDate(written),
              day: Number(change.day ?? lib.parseDayFromCalendarDate(written)),
              ...(era === ""
                ? {}
                : {
                    era,
                    eraYear: Number(lib.parseEraYearFromCalendarDate(written)),
                  }),
            };
          },
        };
      },
    },
  };
}

const chinese: ConverterState = {
  date: "2024-07-10",
  calendar: "chinese",
  locale: "zh",
};

describe("buildModel", () => {
  it("reads a Chinese date: the string, its fields and no era", () => {
    const m = buildModel(lib, null, chinese);
    expect(m.written).toBe("2024-07-10[u-ca=chinese]");
    expect(m.fields).toMatchObject({
      year: "2024",
      monthCode: "M06",
      day: "5",
      era: "",
    });
    expect(eraText(m.fields!)).toBe(NO_ERA_TEXT);
    expect(m.long).toBe("2024甲辰年六月初五");
    expect(m.month).toBe("六月");
  });

  it("builds the date back from the year and skips the era builder when there is none", () => {
    const m = buildModel(lib, null, chinese);
    expect(m.back.year).toEqual({
      kind: "built",
      date: "2024-07-10[u-ca=chinese]",
      same: true,
    });
    expect(m.back.era).toEqual({ kind: "skipped" });
    expect(m.calls.join("\n")).not.toContain("buildCalendarDateFromEra");
    expect(ERA_SKIPPED_TEXT).toMatch(/no era/);
  });

  it("reads an era and builds the date back from it", () => {
    const m = buildModel(lib, null, {
      date: "2019-05-01",
      calendar: "japanese",
      locale: "ja",
    });
    expect(m.fields).toMatchObject({ era: "reiwa", eraYear: "1" });
    expect(m.back.era).toMatchObject({ kind: "built", same: true });
  });

  it("gives no signal for text the library refuses, and no native question", () => {
    for (const date of ["", "2024-02-30", "soon"]) {
      const m = buildModel(lib, agreeing(), { ...chinese, date });
      expect(m.written).toBeNull();
      expect(m.fields).toBeNull();
      expect(m.back.year).toEqual({ kind: "signal" });
      expect(m.native).toEqual({ kind: "idle" });
    }
  });

  it("reads every calendar in the list for one date, each as the library returns it", () => {
    for (const calendar of CALENDAR_SYSTEMS) {
      const m = buildModel(lib, null, {
        date: "2024-07-10",
        calendar,
        locale: "en",
      });
      expect(m.written).toBe(lib.convertDateToCalendar("2024-07-10", calendar));
      expect(m.fields).not.toBeNull();
      expect(m.back.year).toMatchObject({ kind: "built", same: true });
    }
  });

  it("reports no native Temporal as its own state", () => {
    expect(buildModel(lib, null, chinese).native).toEqual({ kind: "none" });
  });

  it("marks every field the browser agrees on, and only the day when it is off", () => {
    const same = buildModel(lib, agreeing(), chinese).native;
    expect(same.kind).toBe("read");
    if (same.kind === "read")
      expect(same.fields.every((f) => f.same)).toBe(true);
    const off = buildModel(lib, agreeing({ day: "9" }), chinese).native;
    if (off.kind === "read") {
      expect(off.fields.filter((f) => !f.same).map((f) => f.name)).toEqual([
        "Day",
      ]);
    } else throw new Error("expected a read");
  });

  it("reports a browser that throws as refused, not as a difference", () => {
    const throwing: NativeTemporal = {
      PlainDate: {
        from: () => {
          throw new RangeError("no");
        },
      },
    };
    expect(buildModel(lib, throwing, chinese).native).toEqual({
      kind: "refused",
    });
  });
});

describe("state and arguments", () => {
  it("every preset claims what it says", () => {
    for (const p of CONVERTER_PRESETS) {
      const m = buildModel(lib, null, presetState(p));
      expect(m.written).not.toBeNull();
      expect(matchPreset(presetState(p))).toBe(p.id);
    }
    const monthOf = (id: string) =>
      buildModel(
        lib,
        null,
        presetState(CONVERTER_PRESETS.find((p) => p.id === id)!),
      ).fields!;
    expect(monthOf("chinese-leap").monthCode).toMatch(/L$/);
    expect(monthOf("hebrew-leap").monthCode).toMatch(/L$/);
    expect(monthOf("japanese-era").era).not.toBe("");
  });

  it("seeds from args, keeping a cleared date", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ date: "" })).toBe(true);
    expect(readArgs({ date: "" }).date).toBe("");
    expect(readArgs({ calendar: "klingon" }).calendar).toBe(
      CONVERTER_PRESETS[0]!.calendar,
    );
    expect(readArgs({ preset: "persian-new-year" })).toMatchObject({
      calendar: "persian",
    });
  });

  it("a permalink holds the preset alone, or the three values", () => {
    expect(permalinkOf(presetState(CONVERTER_PRESETS[0]!))).toEqual({
      preset: CONVERTER_PRESETS[0]!.id,
    });
    const custom = {
      date: "2000-01-01",
      calendar: "hebrew" as const,
      locale: "he",
    };
    expect(matchPreset(custom)).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf(custom)).toEqual(custom);
  });

  it("lists the preset locales, then the converter list, then an unlisted locale", () => {
    expect(localeOptions("zh").slice(0, 3)).toEqual(["ja", "zh", "ko"]);
    expect(localeOptions("pl").at(-1)).toBe("pl");
  });
});

describe("what each slot reserves", () => {
  it("measures the widest date in every calendar", () => {
    const samples = measureSamples(lib);
    expect(samples.written).toHaveLength(CALENDAR_SYSTEMS.length);
    expect(samples.written.every((s) => s.startsWith(WIDEST_DATE))).toBe(true);
    expect(samples.long.length).toBeGreaterThan(0);
  });

  it("holds a placeholder before the library loads", () => {
    expect(placeholderSamples().written[0]).toContain(WIDEST_DATE);
  });

  it("prints the same number of lines for the widest reading as a real one with an era", () => {
    const real = buildModel(lib, agreeing(), {
      date: "2019-05-01",
      calendar: "japanese",
      locale: "ja",
    }).calls;
    expect(callsSizerText().split("\n")).toHaveLength(real.length);
  });
});
