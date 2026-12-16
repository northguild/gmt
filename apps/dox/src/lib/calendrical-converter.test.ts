/** The Calendrical Converter's facts against the real library, one test per fact kind. */
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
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
  textSamples,
} from "./calendrical-converter";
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

describe("converterFacts", () => {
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
      const facts = converterFacts(lib, presetState(preset));
      expect(facts.kind).toBe("read");
      if (facts.kind !== "read") return;
      for (const calendar of facts.calendars) {
        expect(calendar.kind).toBe("read");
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
    expect(facts.calls).toHaveLength(1 + 4 * CALENDRICAL_CALENDARS.length);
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
    for (const list of Object.values(samples)) {
      expect(list.length).toBeGreaterThan(0);
      expect(list).not.toContain("");
    }
  });
});
