/** Waxing and Waning Dates' facts against the real library, one test per kind of reading. */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  MAX_CALL_LINES,
  fortnightFacts,
  type FortnightFacts,
  type FortnightInput,
} from "./waxing-and-waning-dates";
import { PHASE_WORDS, halfOf, type Half } from "./fortnight-month";
import {
  CUSTOM_PRESET_ID,
  FORTNIGHT_PRESETS,
  inputOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "./waxing-and-waning-dates-state";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const fortnight = (
  year: number,
  monthCode: string,
  half: Half,
  day: number,
): Extract<FortnightInput, { from: "fortnight" }> => ({
  calendar: "burmese",
  from: "fortnight",
  year: String(year),
  monthCode,
  half,
  fortnightDay: String(day),
});
const facts = (input: FortnightInput): FortnightFacts =>
  fortnightFacts(lib, input);
const found = (input: FortnightInput) => {
  const f = facts(input);
  if (f.kind !== "found") throw new Error(`not found: ${f.kind}`);
  return f;
};

describe("the presets", () => {
  const byId = (id: string) => FORTNIGHT_PRESETS.find((p) => p.id === id)!;
  const inputOfPreset = (id: string) => inputOf(presetState(byId(id)));

  it("finds 2025-03-03 for M12 waxing 5 in year 1386", () => {
    const f = found(inputOfPreset("m12-waxing-5"));
    expect(f.iso).toBe("2025-03-03");
    expect(f.written).toBe("M12 waxing 5");
  });

  it("reads the last day of the 29-day M01 as the new moon, waning 14", () => {
    const f = found(inputOfPreset("m01-waning-14"));
    expect(f.iso).toBe("2024-05-07");
    expect(f.reading).toMatchObject({ moonPhase: "new", fortnightDay: 14 });
    expect(f.month.days).toHaveLength(29);
  });

  it("places no day for waning 15 in that 29-day month, and keeps the month", () => {
    const f = facts(inputOfPreset("m01-waning-15"));
    expect(f.kind).toBe("no-date");
    if (f.kind === "no-date") expect(f.month.days).toHaveLength(29);
  });

  it("reads the last day of the 30-day M03 in year 1388 as waning 15", () => {
    const f = found(inputOfPreset("m03-waning-15"));
    expect(f.iso).toBe("2026-06-14");
    expect(f.month.days).toHaveLength(30);
  });

  it("writes 2015-07-31 as the full moon day of M04", () => {
    const f = found(inputOfPreset("iso-2015-07-31"));
    expect(f.reading).toMatchObject({ moonPhase: "full", fortnightDay: 15 });
    expect(f.month.monthCode).toBe("M04");
  });
});

describe("the round trip", () => {
  // A 29-day month, a 30-day month, M03 in a big watat year, M03L and the first whole month.
  const months: [number, string][] = [
    [1386, "M01"],
    [1386, "M02"],
    [1388, "M03"],
    [1388, "M03L"],
    [BURMESE_RANGE.firstWholeYear, "M01"],
  ];

  it.each(months)(
    "reads back the date it found, for every day of year %i %s",
    (year, code) => {
      const month = found(fortnight(year, code, "waxing", 1)).month;
      expect(month.days.length).toBeGreaterThanOrEqual(29);
      for (const day of month.days) {
        const half = halfOf(day.moonPhase)!;
        const there = found(fortnight(year, code, half, day.fortnightDay));
        expect(there.iso).toBe(day.iso);
        const back = found({
          calendar: "burmese",
          from: "iso",
          date: there.iso,
        });
        expect(back.month.monthCode).toBe(code);
        expect(back.reading).toEqual(day);
        expect(back.written).toBe(there.written);
      }
    },
  );

  it("places no waning 15 in any 29-day month of years 1380 to 1390", () => {
    let seen = 0;
    for (let year = 1380; year <= 1390; year += 1) {
      for (const code of ["M01", "M02", "M04", "M12"]) {
        const f = facts(fortnight(year, code, "waning", 15));
        const dial =
          f.kind === "found" || f.kind === "no-date" ? f.month : null;
        if (dial?.days.length !== 29) continue;
        seen += 1;
        expect(f.kind).toBe("no-date");
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe("the half of a phase", () => {
  it("matches the library's reads for days 14, 15, 16 and the last day", () => {
    const { days } = found(fortnight(1388, "M03", "waxing", 1)).month;
    const at = (n: number) => days[n - 1]!;
    expect(halfOf(at(14).moonPhase)).toBe("waxing");
    expect(at(15).moonPhase).toBe("full");
    expect(halfOf(at(15).moonPhase)).toBe("waxing");
    expect(halfOf(at(16).moonPhase)).toBe("waning");
    expect(at(16).fortnightDay).toBe(1);
    const last = days[days.length - 1]!;
    expect(last.moonPhase).toBe("new");
    expect(halfOf(last.moonPhase)).toBe("waning");
  });

  it("knows every phase word the library reads in a month", () => {
    const { days } = found(fortnight(1388, "M03", "waxing", 1)).month;
    for (const d of days) expect(PHASE_WORDS).toContain(d.moonPhase);
    expect(halfOf("gibbous")).toBeNull();
  });
});

describe("the kinds of reading", () => {
  it("refuses a year that is no integer, with the call that shows it", () => {
    const bad = facts({ ...fortnight(1386, "M01", "waxing", 1), year: "abc" });
    expect(bad).toMatchObject({ kind: "refused" });
    expect(bad.calls[0]!.result).toBe("");
  });

  it("refuses a fortnight day that is no integer", () => {
    const f = facts({
      ...fortnight(1386, "M01", "waxing", 1),
      fortnightDay: "x",
    });
    expect(f.kind).toBe("refused");
  });

  it("refuses an ISO date the library refuses", () => {
    expect(
      facts({ calendar: "burmese", from: "iso", date: "2024-02-30" }).kind,
    ).toBe("refused");
    expect(facts({ calendar: "burmese", from: "iso", date: "" }).kind).toBe(
      "refused",
    );
  });

  it("reads a year before the range as out of range, not refused", () => {
    expect(facts(fortnight(5, "M01", "waxing", 1)).kind).toBe("out-of-range");
    expect(
      facts({ calendar: "burmese", from: "iso", date: "1800-01-01" }).kind,
    ).toBe("out-of-range");
  });

  it("places no M03L in a common year", () => {
    const f = facts(fortnight(1386, "M03L", "waxing", 1));
    expect(f.kind).toBe("no-date");
    if (f.kind === "no-date") expect(f.month.days).toEqual([]);
  });
});

describe("the printed calls", () => {
  it("prints the month's first day, the day's build and its read, and not the dial's reads", () => {
    const f = found(fortnight(1386, "M12", "waxing", 5));
    expect(f.calls.length).toBeLessThanOrEqual(MAX_CALL_LINES);
    expect(f.calls.map((c) => c.call)).toEqual([
      'buildDateFromBurmeseCalendarYear(1386, "M12", 1)',
      'buildDateFromBurmeseCalendarYear(1386, "M12", ' + f.reading.day + ")",
      'convertDateToBurmeseCalendar("2025-03-03")',
    ]);
  });

  it("prints each call once when the day is the month's first", () => {
    const f = found(fortnight(1386, "M12", "waxing", 1));
    expect(f.calls).toHaveLength(2);
  });

  it("prints the month's first day and the read for an ISO date", () => {
    const f = found({ calendar: "burmese", from: "iso", date: "2015-07-31" });
    expect(f.calls.map((c) => c.call)).toEqual([
      expect.stringContaining('"M04", 1)'),
      'convertDateToBurmeseCalendar("2015-07-31")',
    ]);
  });
});

describe("the state", () => {
  it("opens on the first preset and matches it", () => {
    const state = readArgs({});
    expect(matchPreset(state)).toBe(FORTNIGHT_PRESETS[0]!.id);
    expect(permalinkOf(state)).toEqual({ preset: FORTNIGHT_PRESETS[0]!.id });
  });

  it("matches the preset of the chosen direction", () => {
    const state = readArgs({ preset: "iso-2015-07-31" });
    expect(state.from).toBe("iso");
    expect(matchPreset(state)).toBe("iso-2015-07-31");
    // The fortnight fields still hold the first preset's, so that direction matches it.
    expect(matchPreset({ ...state, from: "fortnight" })).toBe("m12-waxing-5");
    expect(matchPreset({ ...state, from: "fortnight", year: "1" })).toBe(
      CUSTOM_PRESET_ID,
    );
  });

  it("carries the fields of the chosen direction when it matches no preset", () => {
    const state = readArgs({ year: "1390", monthCode: "m05", half: "waning" });
    expect(state).toMatchObject({ year: "1390", monthCode: "M05" });
    expect(permalinkOf(state)).toMatchObject({
      from: "fortnight",
      year: "1390",
      monthCode: "M05",
      half: "waning",
    });
    expect(permalinkOf({ ...state, from: "iso", date: "2024-05-07" })).toEqual({
      from: "iso",
      date: "2024-05-07",
    });
  });

  it("keeps typed text a link carried, and tells a seeded link from none", () => {
    expect(readArgs({ year: "abc" }).year).toBe("abc");
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ preset: "m12-waxing-5" })).toBe(true);
  });
});

describe("the other fortnight calendars", () => {
  it.each([
    ["thai-extra-month-full", "2026-06-29", "M07L full 15"],
    ["lao-m08-waning-8", "2026-08-06", "M08 waning 8"],
    ["khmer-leap-day", "2025-06-25", "M07 new 15"],
  ])("finds the date of the %s preset", (id, iso, written) => {
    const preset = FORTNIGHT_PRESETS.find((p) => p.id === id)!;
    const f = found(inputOf(presetState(preset)));
    expect([f.iso, f.written]).toEqual([iso, written]);
    expect(f.calls.every((c) => !c.call.includes("Burmese"))).toBe(true);
  });

  it("names the chosen calendar's build in a refused call", () => {
    const f = facts({
      ...fortnight(2569, "M01", "waxing", 1),
      calendar: "thai-lunar",
      year: "abc",
    });
    expect(f.calls[0]!.call).toBe("buildDateFromThaiLunarCalendarYear(abc)");
  });

  it("opens an old link with no calendar on the Burmese date", () => {
    const state = readArgs({ year: "1386", monthCode: "M12" });
    expect(state.calendar).toBe("burmese");
    expect(permalinkOf({ ...state, fortnightDay: "6" })).not.toHaveProperty(
      "calendar",
    );
    expect(
      permalinkOf({ ...state, calendar: "lao-lunar", year: "2569" }),
    ).toMatchObject({ calendar: "lao-lunar" });
  });

  it("uses no word that judges a calendar or names a body", () => {
    const text = FORTNIGHT_PRESETS.map(
      (p) => `${p.label} ${p.description}`,
    ).join(" ");
    expect(text).not.toMatch(
      /\b(wrong|late|corrected|erratic|royal|king|queen|flag|temple)\b/i,
    );
  });
});
