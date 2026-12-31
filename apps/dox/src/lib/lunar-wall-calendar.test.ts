import { WALL_PRESETS } from "~/data/lunar-wall-calendar-presets";
import { COMPARED } from "~/data/lunar-pair";
import { lunarLib } from "~/test/lunar-lib";
import { rerunMatches } from "~/test/rerun-call";
import {
  callsOf,
  matchPreset,
  maxCallLines,
  permalinkOf,
  presetState,
  readArgs,
  wallMonth,
  type WallDay,
  type WallMonth,
} from "./lunar-wall-calendar";

const TODAY = "2026-02-17";

const monthOf = (date: string): WallMonth => {
  const month = wallMonth(lunarLib, COMPARED, date);
  if (month === null) throw new Error(`no month for ${date}`);
  return month;
};
const dayOf = (month: WallMonth, iso: string): WallDay =>
  month.days.find((d) => d.iso === iso)!;
const fieldsOf = (day: WallDay, calendar: 0 | 1) => ({
  code: day.lunar[calendar]?.monthCode,
  day: day.lunar[calendar]?.day,
});

describe("wallMonth", () => {
  it("reads Tết as Vietnamese M01 day 1 and the Chinese day before it as M12", () => {
    const month = monthOf("2030-02-02");
    const tet = dayOf(month, "2030-02-02");
    expect(fieldsOf(tet, 0)).toEqual({ code: "M01", day: 1 });
    expect(fieldsOf(tet, 1)).toEqual({ code: "M12", day: 30 });
    expect(tet.differs).toBe(true);
    expect(tet.first).toBe(true);
    expect(fieldsOf(dayOf(month, "2030-02-03"), 1)).toEqual({
      code: "M01",
      day: 1,
    });
  });

  it("starts the leap month M06L on 25 July 2025 in both calendars", () => {
    const day = dayOf(monthOf("2025-07-25"), "2025-07-25");
    expect(fieldsOf(day, 0)).toEqual({ code: "M06L", day: 1 });
    expect(fieldsOf(day, 1)).toEqual({ code: "M06L", day: 1 });
    expect(day.differs).toBe(false);
  });

  it("starts the Vietnamese leap month M02L on 21 March 1985", () => {
    const month = monthOf("1985-03-21");
    expect(fieldsOf(dayOf(month, "1985-03-21"), 0)).toEqual({
      code: "M02L",
      day: 1,
    });
    expect(dayOf(month, "1985-03-21").differs).toBe(true);
  });

  it("starts M01 on 17 February 2026 in both calendars", () => {
    const day = dayOf(monthOf("2026-02-17"), "2026-02-17");
    expect(fieldsOf(day, 0)).toEqual({ code: "M01", day: 1 });
    expect(fieldsOf(day, 1)).toEqual({ code: "M01", day: 1 });
  });

  it("marks day 15 and counts the days that differ", () => {
    const month = monthOf("2030-02-02");
    expect(month.days.filter((d) => d.middle)).toHaveLength(1);
    expect(month.differing).toBe(month.days.filter((d) => d.differs).length);
    expect(month.differing).toBeGreaterThan(0);
  });

  it("names the month and lays out six Monday-first rows with every day once", () => {
    const month = monthOf("2030-02-02");
    expect(month.title).toBe("February 2030");
    expect(month.weeks).toHaveLength(6);
    // 1 February 2030 is a Friday.
    expect(month.weeks[0]![4]).toBe("2030-02-01");
    expect(month.weeks.flat().filter((d) => d !== null)).toHaveLength(28);
  });

  it.each(WALL_PRESETS)("lays out six rows for the preset $id", (preset) => {
    const month = monthOf(presetState(preset, TODAY).date);
    expect(month.weeks).toHaveLength(6);
    expect(month.selected.iso).toBe(presetState(preset, TODAY).date);
  });

  it("describes the presets as the library reads them", () => {
    const july = monthOf("2025-07-25");
    expect(july.differing).toBe(0);
    const march = monthOf("1985-03-21");
    expect(
      march.days.filter((d) => d.lunar[1]?.monthCode.endsWith("L")),
    ).toHaveLength(0);
    const feb = monthOf("2007-02-17");
    expect(fieldsOf(dayOf(feb, "2007-02-17"), 0)).toEqual({
      code: "M01",
      day: 1,
    });
    expect(fieldsOf(dayOf(feb, "2007-02-18"), 1)).toEqual({
      code: "M01",
      day: 1,
    });
  });

  it("gives null for a date the library refuses", () => {
    for (const bad of ["", "abc", "2030-02-30", "2030-02-02T10:00"]) {
      expect(wallMonth(lunarLib, COMPARED, bad)).toBeNull();
    }
  });

  it("does not throw at either end of the library's range, and leaves off the days it cannot place", () => {
    const start = wallMonth(lunarLib, COMPARED, "-271821-04-19");
    const end = wallMonth(lunarLib, COMPARED, "+275760-09-13");
    expect(start?.days[0]?.iso).toBe("-271821-04-19");
    expect(end?.days.at(-1)?.iso).toBe("+275760-09-13");
    expect(start?.weeks).toHaveLength(6);
    expect(end?.weeks).toHaveLength(6);
  });

  it("reads the last Vietnamese day, and only the Chinese date the day after", () => {
    const month = monthOf("2103-02-06");
    expect(dayOf(month, "2103-02-06").lunar[0]).not.toBeNull();
    expect(dayOf(month, "2103-02-07").lunar[0]).toBeNull();
    expect(dayOf(month, "2103-02-07").lunar[1]).not.toBeNull();
    expect(month.note).toMatch(/^Vietnamese: no date in this calendar/);
    expect(monthOf("2103-01-15").note).toBeNull();
  });

  it("reads the first Vietnamese day, and only the Chinese date the day before", () => {
    const month = monthOf("1900-01-31");
    expect(fieldsOf(dayOf(month, "1900-01-31"), 0)).toEqual({
      code: "M01",
      day: 1,
    });
    expect(dayOf(month, "1900-01-30").lunar[0]).toBeNull();
    expect(dayOf(month, "1900-01-30").lunar[1]).not.toBeNull();
    expect(monthOf("1899-12-15").note).toMatch(
      /^Vietnamese: no date in this calendar/,
    );
  });

  it("gives the registry's line before the Vietnamese rule starts, and none after", () => {
    expect(monthOf("1960-05-05").note).toMatch(/China's dates/);
    expect(monthOf("2030-02-02").note).toBeNull();
  });
});

describe("the calls", () => {
  it("prints calls that run again to the result printed beside them", () => {
    const month = monthOf("2030-02-02");
    const lines = callsOf(month, COMPARED, "2030-02-02", true).filter(
      (l) => !l.startsWith("//"),
    );
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(rerunMatches(line), line).toBe(true);
  });

  it("prints only the first calendar until the switch is on", () => {
    const month = monthOf("2030-02-02");
    const one = callsOf(month, COMPARED, "2030-02-02", false);
    const both = callsOf(month, COMPARED, "2030-02-02", true);
    expect(one).toContain("// Vietnamese");
    expect(one).not.toContain("// Chinese");
    expect(both).toContain("// Chinese");
    expect(both.length).toBeGreaterThan(one.length);
  });

  it("changes only the selected day's lines when the selection moves", () => {
    const month = monthOf("2030-02-02");
    const a = callsOf(month, COMPARED, "2030-02-10", true);
    const b = callsOf(month, COMPARED, "2030-02-11", true);
    expect(a).not.toEqual(b);
    expect(a.filter((l) => !b.includes(l)).length).toBeLessThanOrEqual(8);
  });

  it("never prints more lines than the frame reserves, for any month of two years", () => {
    const max = maxCallLines(COMPARED);
    for (let year = 2025; year <= 2026; year += 1) {
      for (let m = 1; m <= 12; m += 1) {
        const date = `${year}-${String(m).padStart(2, "0")}-15`;
        const month = monthOf(date);
        for (const day of [month.days[0]!, month.days.at(-1)!]) {
          const lines = callsOf(month, COMPARED, day.iso, true);
          expect(lines.length).toBeLessThanOrEqual(max);
        }
      }
    }
  });
});

describe("state and arguments", () => {
  it("opens on today and matches that preset by the day", () => {
    const state = readArgs({}, TODAY);
    expect(state).toEqual({ date: TODAY, compare: false });
    expect(matchPreset(state, TODAY)).toBe("this-month");
    expect(permalinkOf(state, TODAY)).toEqual({ preset: "this-month" });
  });

  it("takes a date over a preset and reads the compare flag from a link", () => {
    const state = readArgs(
      { preset: "july-2025", date: " 2030-02-02 ", compare: "yes" },
      TODAY,
    );
    expect(state).toEqual({ date: "2030-02-02", compare: true });
    expect(matchPreset(state, TODAY)).toBe("february-2030");
    expect(permalinkOf(state, TODAY)).toEqual({
      preset: "february-2030",
      compare: "yes",
    });
  });

  it("keeps a custom date as typed", () => {
    const state = readArgs({ date: "2030-02-31" }, TODAY);
    expect(state.date).toBe("2030-02-31");
    expect(permalinkOf(state, TODAY)).toEqual({ date: "2030-02-31" });
  });
});
