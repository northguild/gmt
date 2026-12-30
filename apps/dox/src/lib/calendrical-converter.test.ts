/** The Calendrical Converter's facts against the real library, one test per fact kind. */
import {
  BIKRAM_SAMBAT_RANGE,
  KHMER_LUNAR_RANGE,
  LAO_LUNAR_RANGE,
  THAI_LUNAR_RANGE,
  BAHAI_PUBLISHED,
  BAHAI_RANGE,
  KALACAKRA_RANGE,
  BURMESE_RANGE,
  VIETNAMESE_RANGE,
} from "~/data/calendar-ranges";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import { CALENDRICAL_KINDS } from "./calendrical-kinds";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { loadBahaiLib } from "./bahai-lib";
import { readingOf, yearReader } from "./nineteen-day-year-read";
import {
  CALENDRICAL_PRESETS,
  CUSTOM_PRESET_ID,
  converterFacts,
  isSeeded,
  localeOptions,
  matchPreset,
  permalinkOf,
  presetDate,
  presetState,
  readArgs,
  MAX_CALL_LINES,
  textSamples,
} from "./calendrical-converter";
import { monthStrip } from "./calendrical-converter-strip";
import { printCalls } from "./calendrical-text";
import { readersYear } from "./year-input";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const fieldOf = (
  facts: ReturnType<typeof converterFacts>,
  id: string,
  key: string,
) => {
  if (facts.kind !== "read") return undefined;
  const calendar = facts.calendars.find((c) => c.id === id);
  return calendar?.kind === "read"
    ? calendar.fields.find((f) => f.key === key)?.value
    : undefined;
};

// Expected values pasted from the built library.
const EXPECTED = [
  {
    id: "christmas-2024",
    julian: ["2023", "M12", "25"],
    revised: ["2024", "M01", "7"],
  },
  {
    id: "first-use-1923",
    julian: ["1923", "M10", "1"],
    revised: ["1923", "M10", "14"],
  },
  {
    id: "leap-day-2100",
    julian: ["2100", "M02", "29"],
    revised: ["2100", "M03", "14"],
  },
  {
    id: "parted-2800",
    julian: ["2800", "M02", "11"],
    revised: ["2800", "M03", "2"],
  },
  { id: "year-zero", julian: ["0", "M01", "3"], revised: ["-1", "M12", "31"] },
] as const;

/** The calendars whose library range is narrower than the plain one, as ISO ends. */
const RANGES: Record<string, readonly [string, string]> = {
  bahai: [BAHAI_RANGE.first, BAHAI_RANGE.last],
  "bikram-sambat": [BIKRAM_SAMBAT_RANGE.first, BIKRAM_SAMBAT_RANGE.last],
  // The preset dates are four-digit years, which sort before the last day's extended year as text.
  burmese: [BURMESE_RANGE.first, "9999-12-31"],
  vietnamese: [VIETNAMESE_RANGE.first, VIETNAMESE_RANGE.last],
  "khmer-lunar": [KHMER_LUNAR_RANGE.first, "9999-12-31"],
  "lao-lunar": [LAO_LUNAR_RANGE.first, "9999-12-31"],
  "thai-lunar": [THAI_LUNAR_RANGE.first, "9999-12-31"],
  tibetan: [KALACAKRA_RANGE.tibetan.first, "9999-12-31"],
  mongolian: [KALACAKRA_RANGE.mongolian.first, "9999-12-31"],
};

describe("converterFacts", () => {
  it.each([
    ["armenian-epoch", ["1", "M01", "1"]],
    ["armenian-m13", ["1475", "M13", "1"]],
    ["vietnamese-new-year-1985", ["1985", "M01", "1"]],
    ["vietnamese-leap-month", ["1985", "M02L", "1"]],
  ] as const)("reads the preset %s as the library does", (id, want) => {
    const preset = CALENDRICAL_PRESETS.find((p) => p.id === id)!;
    const facts = converterFacts(lib, presetState(preset));
    const row = id.startsWith("vietnamese") ? "vietnamese" : "armenian";
    expect(
      ["year", "monthCode", "day"].map((k) => fieldOf(facts, row, k)),
    ).toEqual(want);
  });

  it("reads the Burmese year, printed year, moon phase and fortnight day", () => {
    const facts = converterFacts(lib, { date: "2024-04-16", locale: "en" });
    expect(
      [
        "year",
        "solarYear",
        "monthCode",
        "day",
        "moonPhase",
        "fortnightDay",
      ].map((k) => fieldOf(facts, "burmese", k)),
    ).toEqual(["1386", "1385", "M01", "8", "waxing", "8"]);
  });

  it("reads a date in every calendar of the registry", () => {
    const facts = converterFacts(lib, { date: "2024-01-07", locale: "en" });
    expect(facts.kind).toBe("read");
    if (facts.kind !== "read") return;
    expect(facts.iso.result).toBe("January 7, 2024");
    expect(facts.calendars.map((c) => c.id)).toEqual(
      CALENDRICAL_CALENDARS.map((c) => c.id),
    );
  });

  it.each(EXPECTED)("reads the preset $id as the library does", (row) => {
    const preset = CALENDRICAL_PRESETS.find((p) => p.id === row.id)!;
    const facts = converterFacts(lib, presetState(preset));
    for (const [id, want] of [
      ["julian", row.julian],
      ["revised-julian", row.revised],
    ] as const) {
      expect(
        ["year", "monthCode", "day"].map((k) => fieldOf(facts, id, k)),
      ).toEqual(want);
    }
  });

  it.each(CALENDRICAL_PRESETS.map((p) => p.id))(
    "builds the preset %s back to the date typed in every calendar",
    (id) => {
      const preset = CALENDRICAL_PRESETS.find((p) => p.id === id)!;
      const state = presetState(preset);
      const facts = converterFacts(lib, state);
      expect(facts.kind).toBe("read");
      if (facts.kind !== "read") return;
      for (const calendar of facts.calendars) {
        const range = RANGES[calendar.id];
        const outside =
          range !== undefined &&
          (state.date < range[0] || state.date > range[1]);
        // A date outside a calendar's range is that calendar's own answer, not a refusal of the tool.
        expect(calendar.kind).toBe(outside ? "refused" : "read");
        if (calendar.kind === "read") expect(calendar.backMatches).toBe(true);
      }
    },
  );

  it("is refused for a date the plain formatter refuses, with the one call that said so", () => {
    const facts = converterFacts(lib, { date: "2024-02-30", locale: "en" });
    expect(facts).toMatchObject({ kind: "refused" });
    expect(facts.calls).toHaveLength(1);
    expect(facts.calls[0]!.result).toBe("");
  });

  it("is refused for a locale the formatter refuses", () => {
    expect(
      converterFacts(lib, { date: "2024-01-07", locale: "not a locale" }).kind,
    ).toBe("refused");
  });

  it("lists every call in order with what it returned", () => {
    const facts = converterFacts(lib, { date: "2024-01-07", locale: "en" });
    const text = printCalls(facts.calls);
    expect(text.split("\n")[0]).toContain("formatDate(");
    expect(text).toContain("convertDateToJulianCalendar");
    expect(text).toContain("buildDateFromRevisedJulianCalendarEra");
    const perRow = CALENDRICAL_CALENDARS.map(
      (row) =>
        1 +
        (row.kind === "gregoryMonth" ? 1 : 0) +
        CALENDRICAL_KINDS[row.kind].back.length,
    );
    const total = 1 + perRow.reduce((a, b) => a + b, 0);
    expect(facts.calls).toHaveLength(total);
    expect(MAX_CALL_LINES).toBe(total);
  });

  it("reads the Armenian calendar as a fixedMonth calendar: seven fields, one build back, no text", () => {
    const facts = converterFacts(lib, { date: "2026-07-16", locale: "en" });
    if (facts.kind !== "read") throw new Error(facts.kind);
    const armenian = facts.calendars.find((c) => c.id === "armenian")!;
    if (armenian.kind !== "read") throw new Error(armenian.kind);
    expect(armenian.calendarKind).toBe("fixedMonth");
    expect(armenian.fields).toHaveLength(7);
    expect(armenian.back).toHaveLength(1);
    expect("text" in armenian).toBe(false);
    expect(
      ["year", "monthCode", "day"].map((k) => fieldOf(facts, "armenian", k)),
    ).toEqual(["1475", "M13", "1"]);
  });
});

describe("converterFacts, lunisolar", () => {
  it("reads the Vietnamese calendar as a lunisolarMonth calendar: eight fields, one build back equal to the date, no text", () => {
    const facts = converterFacts(lib, { date: "1985-03-21", locale: "en" });
    if (facts.kind !== "read") throw new Error(facts.kind);
    const vietnamese = facts.calendars.find((c) => c.id === "vietnamese")!;
    if (vietnamese.kind !== "read") throw new Error(vietnamese.kind);
    expect(vietnamese.calendarKind).toBe("lunisolarMonth");
    expect(vietnamese.fields).toHaveLength(8);
    expect(vietnamese.back).toHaveLength(1);
    expect(vietnamese.back[0]!.result).toBe("1985-03-21");
    expect(vietnamese.backMatches).toBe(true);
    expect("text" in vietnamese).toBe(false);
  });
});

describe("state and arguments", () => {
  it("resolves the this-year preset from the reader's year, never a stored one", () => {
    const preset = CALENDRICAL_PRESETS.find((p) => p.date === null)!;
    expect(presetDate(preset)).toBe(
      `${String(readersYear()).padStart(4, "0")}-01-01`,
    );
    expect(matchPreset(presetState(preset))).toBe(preset.id);
  });

  it("is seeded by any argument and by none else", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ date: "" })).toBe(true);
  });

  it("keeps a typed date and a locale, and falls back to the first preset", () => {
    expect(readArgs({ date: "2024-02-30", locale: "de" })).toEqual({
      date: "2024-02-30",
      locale: "de",
    });
    expect(readArgs({ preset: "nope" })).toEqual(
      presetState(CALENDRICAL_PRESETS[0]!),
    );
  });

  it("writes a preset alone while the state matches it, else the two values", () => {
    const first = presetState(CALENDRICAL_PRESETS[0]!);
    expect(permalinkOf(first)).toEqual({ preset: CALENDRICAL_PRESETS[0]!.id });
    const custom = { date: "2024-03-14", locale: "en" };
    expect(matchPreset(custom)).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf(custom)).toEqual(custom);
  });

  it("offers a locale that is no choice yet", () => {
    expect(localeOptions("xx-YY")).toContain("xx-YY");
  });
});

describe("textSamples", () => {
  it("reserves the widest texts of the range ends for every row, with no empty text", () => {
    const samples = textSamples(lib, ["en"]);
    expect(Object.keys(samples).sort()).toEqual(
      ["iso", ...CALENDRICAL_CALENDARS.map((c) => c.id)].sort(),
    );
    for (const [row, list] of Object.entries(samples)) {
      const hasText =
        row === "iso" ||
        CALENDRICAL_CALENDARS.find((c) => c.id === row)?.kind ===
          "gregoryMonth";
      expect(list.length > 0).toBe(hasText);
      expect(list).not.toContain("");
    }
  });
});

/** The library with every calendar's reader counted, by calendar. */
function countingLib(real: CalendricalLib): {
  lib: CalendricalLib;
  reads: Record<string, number>;
} {
  const reads: Record<string, number> = {};
  const adapters = Object.fromEntries(
    Object.entries(real.adapters).map(([id, adapter]) => [
      id,
      {
        ...adapter,
        read: (iso: string) => {
          reads[id] = (reads[id] ?? 0) + 1;
          return adapter.read(iso);
        },
      },
    ]),
  ) as unknown as CalendricalLib["adapters"];
  return { lib: { ...real, adapters }, reads };
}

describe("the readers a date change calls", () => {
  const change = (date: string) => {
    const counted = countingLib(lib);
    converterFacts(counted.lib, { date, locale: "en" });
    monthStrip(counted.lib, date, "en");
    return counted.reads;
  };

  it("reads each calendar the same number of times, whatever the date, but for one more month", () => {
    // A lunisolar year can hold a thirteenth month, so its lane can cross one more run; that run
    // is the only extra read a date may cost.
    const runsOf = (date: string): Record<string, number> =>
      Object.fromEntries(
        monthStrip(lib, date, "en")!.lanes.map((l) => [l.row, l.runs.length]),
      );
    const [a, b] = ["2026-12-20", "2065-03-19"];
    const first = change(a);
    const second = change(b);
    const [runsA, runsB] = [runsOf(a), runsOf(b)];
    for (const { id } of CALENDRICAL_CALENDARS) {
      expect(second[id]! - first[id]!, id).toBe(
        CALENDRICAL_CALENDARS.find((c) => c.id === id)!.kind === "gregoryMonth"
          ? 0
          : runsB[id]! - runsA[id]!,
      );
    }
    expect(second.vietnamese).not.toBe(first.vietnamese);
  });

  it("reads the registry's calendars and no more, one pass over the year each", () => {
    const reads = change("2026-12-20");
    expect(Object.keys(reads).sort()).toEqual(
      CALENDRICAL_CALENDARS.map((c) => c.id).sort(),
    );
    // One read per day of the year, plus the first day of each run: never a second pass.
    for (const id of Object.keys(reads)) {
      expect(reads[id]).toBeGreaterThanOrEqual(366);
      expect(reads[id]).toBeLessThanOrEqual(366 + 30);
    }
  });
});

describe("a date at the edge of a calendar's range", () => {
  const bahaiOf = (date: string) => {
    const facts = converterFacts(lib, { date, locale: "en" });
    if (facts.kind !== "read") return facts.kind;
    return facts.calendars.find((c) => c.id === "bahai")!;
  };

  it.each([BAHAI_RANGE.first, BAHAI_RANGE.last])(
    "reads %s, the end of the Baháʼí range",
    (date) => {
      expect(bahaiOf(date)).toMatchObject({ kind: "read" });
    },
  );

  it("codes the extra days M19 and the last month M20, as the year tool does", async () => {
    const tool = await loadBahaiLib();
    const year = readingOf(tool, yearReader(tool), {
      year: "174",
      day: "347",
      locale: "en",
    });
    if (year.kind !== "ok") throw new Error("year 174 is not read");
    expect(year.facts.rows.map((row) => row.code)).toEqual(
      Array.from(
        { length: 20 },
        (_, i) => `M${String(i + 1).padStart(2, "0")}`,
      ),
    );
    const at = (date: string) =>
      fieldOf(
        converterFacts(lib, { date, locale: "en" }),
        "bahai",
        "monthCode",
      );
    expect([year.day.iso, year.day.code, at(year.day.iso)]).toEqual([
      "2018-03-01",
      "M19",
      "M19",
    ]);
    expect(at("2018-03-02")).toBe("M20");
  });

  it("has no Baháʼí date a day before the range, while the other calendars read", () => {
    const facts = converterFacts(lib, { date: "2015-03-20", locale: "en" });
    if (facts.kind !== "read") throw new Error(facts.kind);
    expect(facts.calendars.map((c) => [c.id, c.kind])).toEqual([
      ["armenian", "read"],
      ["bahai", "refused"],
      ["bikram-sambat", "read"],
      ["burmese", "read"],
      ["julian", "read"],
      ["khmer-lunar", "read"],
      ["lao-lunar", "read"],
      ["mongolian", "read"],
      ["nanakshahi", "read"],
      ["revised-julian", "read"],
      ["thai-lunar", "read"],
      ["tibetan", "read"],
      ["vietnamese", "read"],
    ]);
  });

  it("reads Bikram Sambat on both sides of the last published day", () => {
    const at = (date: string, key: string) =>
      fieldOf(
        converterFacts(lib, { date, locale: "en" }),
        "bikram-sambat",
        key,
      );
    const of = (date: string) =>
      ["year", "monthCode", "day", "dayOfYear", "daysInMonth"].map((key) =>
        at(date, key),
      );
    expect(of("2026-12-24")).toEqual(["2083", "M09", "9", "255", "30"]);
    expect([at("2026-12-24", "daysInYear")]).toEqual(["365"]);
    expect(of("2027-04-14").slice(0, 3)).toEqual(["2084", "M01", "1"]);
  });

  it("refuses the tool, not one calendar, for a date the plain formatter refuses", () => {
    expect(bahaiOf("2026-02-30")).toBe("refused");
  });

  it("starts the computed years on the first day of year lastYear + 1", () => {
    const preset = CALENDRICAL_PRESETS.find((p) => p.id === "bahai-computed")!;
    const facts = converterFacts(lib, presetState(preset));
    const at = (key: string) => fieldOf(facts, "bahai", key);
    expect([at("year"), at("monthCode"), at("day")]).toEqual([
      String(BAHAI_PUBLISHED.lastYear + 1),
      "M01",
      "1",
    ]);
    const before = converterFacts(lib, {
      date: "2065-03-19",
      locale: "en",
    });
    expect(fieldOf(before, "bahai", "year")).toBe(
      String(BAHAI_PUBLISHED.lastYear),
    );
  });
});

describe("the words on the page", () => {
  it("uses no judging or ceremonial word in a preset or a note", () => {
    const said = [
      ...CALENDRICAL_PRESETS.flatMap((p) => [p.label, p.description]),
      HOLY_DAY_NOTE,
    ].join(" ");
    expect(said).not.toMatch(
      /\b(wrong|late|corrected|erratic|royal|king|queen|flag|temple)\b/i,
    );
  });
});
