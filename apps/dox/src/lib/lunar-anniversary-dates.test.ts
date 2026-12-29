import { COMPARED } from "~/data/lunar-pair";
import { lunarLib } from "~/test/lunar-lib";
import {
  ANNIVERSARY_PRESETS,
  anniversary,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  scanYears,
  type AnniversaryState,
  type KnownYears,
} from "./lunar-anniversary-dates";
import { longestMonth, monthCodesOf } from "./lunar-anniversary-dates-months";
import { lunarReader } from "./lunar-reader";
import { scanLunarYears } from "./lunar-scan";
import { readersYear } from "./year-input";

const readers = COMPARED.map((id) => lunarReader(lunarLib, id));
const known: KnownYears = new Map();
await scanLunarYears(
  readers,
  scanYears(),
  known,
  { turn: async () => {} },
  undefined,
);

const state = (monthCode: string, day: number, year: number) => ({
  monthCode,
  day: String(day),
  year: String(year),
});

const model = (s: AnniversaryState) =>
  anniversary(lunarLib, COMPARED, known, s)!;

describe("the dates", () => {
  it("gives the same date in both calendars on an ordinary day", () => {
    const row = model(state("M08", 20, 2026)).rows[0]!;
    expect(row.dates).toEqual(["2026-09-30", "2026-09-30"]);
    expect(row.apart).toBe(0);
  });

  it("puts the two New Years of 2030 one day apart", () => {
    const row = model(state("M01", 1, 2030)).rows[0]!;
    expect(row.dates).toEqual(["2030-02-02", "2030-02-03"]);
    expect(row.apart).toBe(1);
  });

  it("reads a leap month as no date in a year without it, and names the next year that has it", () => {
    const m = model(state("M06L", 1, 2025));
    expect(m.rows[0]!.dates).toEqual(["2025-07-25", "2025-07-25"]);
    expect(m.rows[1]!.dates).toEqual([null, null]);
    expect(m.rows[1]!.apart).toBeNull();
    const later = model(state("M06L", 1, 2026));
    expect(later.next.every((n) => n !== null && n > 2026)).toBe(true);
  });

  it("agrees with the month walk about a thirtieth day", () => {
    const m = model(state("M12", 30, 2032));
    const [vi, zh] = m.rows[0]!.dates;
    expect(vi).toBe("2033-01-30");
    expect(zh).toBe("2033-01-30");
    expect(m.rows.some((r) => r.dates.includes(null))).toBe(true);
  });

  it("is null when the first year is not a whole number", () => {
    expect(
      anniversary(lunarLib, COMPARED, known, {
        monthCode: "M01",
        day: "1",
        year: "soon",
      }),
    ).toBeNull();
  });

  it("always has eight rows", () => {
    expect(model(state("M08", 20, 2026)).rows).toHaveLength(8);
  });
});

describe("the window", () => {
  it("holds every row at every first year, with ticks inside it", () => {
    const { from, to } = scanYears();
    for (const [code, day] of [
      ["M01", 1],
      ["M06L", 1],
      ["M12", 30],
    ] as const) {
      for (let first = from + 7; first <= to - 14; first += 1) {
        const m = model(state(code, day, first));
        for (const row of m.rows) {
          for (const offset of row.offsets) {
            if (offset === null) continue;
            expect(offset).toBeGreaterThanOrEqual(m.window.from);
            expect(offset).toBeLessThanOrEqual(m.window.to);
          }
        }
      }
    }
  });

  it("does not move between first years", () => {
    const a = model(state("M01", 1, 2030));
    const b = model(state("M01", 1, 2031));
    expect(b.window).toEqual(a.window);
    expect(b.ticks.map((t) => t.offset)).toEqual(a.ticks.map((t) => t.offset));
  });
});

describe("what the scan found", () => {
  it("lists the month codes of both calendars, and the longest month", () => {
    const codes = monthCodesOf(known, COMPARED);
    expect(codes).toContain("M01");
    expect(codes).toContain("M12");
    expect(codes).toContain("M06L");
    expect(longestMonth(known, COMPARED)).toBe(30);
  });
});

describe("the presets and the permalink", () => {
  it("round-trips each preset", () => {
    for (const p of ANNIVERSARY_PRESETS) {
      const s = presetState(p);
      expect(matchPreset(s)).toBe(p.id);
      expect(readArgs({ preset: p.id })).toEqual(s);
    }
  });

  it("falls back to the reader's year when a preset has none", () => {
    expect(presetState(ANNIVERSARY_PRESETS[0]!).year).toBe(
      String(readersYear()),
    );
  });

  it("writes a typed state as strings", () => {
    expect(permalinkOf(state("M05", 5, 2027))).toEqual({
      monthCode: "M05",
      day: "5",
      year: "2027",
    });
  });
});

describe("the end of the Vietnamese calendar", () => {
  it("gives the last lunar year both dates and the next only the Chinese one", () => {
    const { rows, note } = model(state("M01", 1, 2102));
    expect(rows[0]!.dates[0]).not.toBeNull();
    expect(rows[1]!.dates[0]).toBeNull();
    expect(rows[1]!.dates[1]).not.toBeNull();
    expect(note).toMatch(/^Vietnamese: no date in this calendar/);
  });
});
