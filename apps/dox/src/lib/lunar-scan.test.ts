import { lunarLib } from "~/test/lunar-lib";
import {
  compareRuns,
  runsIn,
  scanLunarYears,
  type DayWindow,
  type KnownLunarYears,
  type MonthRun,
} from "./lunar-scan";
import { lunarReader, type MonthRow } from "./lunar-reader";

const reader = (id: "chinese" | "vietnamese") => lunarReader(lunarLib, id);

/** The whole days from one ISO date to another, from the library. */
const diff = (from: string, to: string): number | null => {
  const days = lunarLib.calendrical.plain.diffDate(from, to, "days");
  return typeof days === "number" ? days : null;
};

/** The days of an ISO year, from the library. */
const yearWindow = (year: number): DayWindow => ({
  first: `${year}-01-01`,
  days: diff(`${year}-01-01`, `${year + 1}-01-01`)!,
});

/** Every month a calendar has in an ISO year: the lunar years either side of it, clipped. */
const runsOfYear = (id: "chinese" | "vietnamese", year: number): MonthRun[] =>
  runsIn(
    [year - 1, year, year + 1].flatMap((y) => reader(id).months(y, [])),
    yearWindow(year),
    diff,
  );

/** A slicer a test steps by hand: `turns` counts the years read. */
function steppedSlicer() {
  const state = { turns: 0 };
  return {
    state,
    slicer: {
      turn: async () => {
        state.turns += 1;
      },
    },
  };
}

let controller: AbortController;
beforeEach(() => {
  controller = new AbortController();
});
afterEach(() => {
  controller.abort();
});

describe("scanLunarYears", () => {
  it("reads every reader's months for each year, one slicer turn per year", async () => {
    const known: KnownLunarYears = new Map();
    const { slicer, state } = steppedSlicer();
    await scanLunarYears(
      [reader("vietnamese"), reader("chinese")],
      { from: 1984, to: 1986 },
      known,
      slicer,
      controller.signal,
    );
    expect([...known.keys()]).toEqual([1984, 1985, 1986]);
    expect(state.turns).toBe(3);
    expect(known.get(1985)?.vietnamese).toHaveLength(13);
    expect(known.get(1985)?.chinese).toHaveLength(12);
  });

  it("reads nothing again for a year it already holds", async () => {
    const known: KnownLunarYears = new Map();
    const readers = [reader("vietnamese"), reader("chinese")];
    const window = { from: 2025, to: 2027 };
    await scanLunarYears(readers, window, known, steppedSlicer().slicer);
    const { slicer, state } = steppedSlicer();
    const months = vi.spyOn(readers[0]!, "months");
    await scanLunarYears(readers, window, known, slicer, controller.signal);
    expect(months).not.toHaveBeenCalled();
    expect(state.turns).toBe(0);
  });

  it("reads only the calendar a year is missing", async () => {
    const known: KnownLunarYears = new Map();
    await scanLunarYears(
      [reader("vietnamese")],
      { from: 2026, to: 2026 },
      known,
      steppedSlicer().slicer,
    );
    const chinese = reader("chinese");
    const vietnamese = reader("vietnamese");
    const spyChinese = vi.spyOn(chinese, "months");
    const spyVietnamese = vi.spyOn(vietnamese, "months");
    await scanLunarYears(
      [vietnamese, chinese],
      { from: 2026, to: 2026 },
      known,
      steppedSlicer().slicer,
    );
    expect(spyChinese).toHaveBeenCalledTimes(1);
    expect(spyVietnamese).not.toHaveBeenCalled();
    expect(Object.keys(known.get(2026)!).sort()).toEqual([
      "chinese",
      "vietnamese",
    ]);
  });

  it("stops before the next year once aborted, and reads nothing after", async () => {
    const known: KnownLunarYears = new Map();
    const stepped = steppedSlicer();
    const slicer = {
      turn: async () => {
        await stepped.slicer.turn();
        controller.abort();
      },
    };
    await scanLunarYears(
      [reader("chinese")],
      { from: 2020, to: 2030 },
      known,
      slicer,
      controller.signal,
    );
    expect([...known.keys()]).toEqual([2020]);
    expect(stepped.state.turns).toBe(1);
  });
});

describe("runsIn", () => {
  const row = (code: string, first: string, days: number | null): MonthRow => ({
    year: 2026,
    code,
    first,
    days,
    startsYear: false,
  });
  const window: DayWindow = { first: "2026-01-01", days: 365 };

  it("gives each month's first and last day as offsets from the window's first day", () => {
    const runs = runsIn([row("M01", "2026-01-11", 30)], window, diff);
    expect(runs).toEqual([
      {
        code: "M01",
        year: 2026,
        from: 10,
        to: 39,
        start: 10,
        startsBefore: false,
        startsYear: false,
      },
    ]);
  });

  it("clips a month that began before the window and keeps where it began", () => {
    const [run] = runsIn([row("M12", "2025-12-20", 30)], window, diff);
    expect(run).toMatchObject({
      from: 0,
      to: 17,
      start: -12,
      startsBefore: true,
    });
  });

  it("clips a month that runs past the window", () => {
    const [run] = runsIn([row("M12", "2026-12-20", 30)], window, diff);
    expect(run).toMatchObject({ from: 353, to: 364, startsBefore: false });
  });

  it("leaves out a month outside the window, one with no length and one the library cannot place", () => {
    const rows = [
      row("M10", "2025-10-01", 30),
      row("M01", "2026-03-01", null),
      row("M02", "2026-04-01", 30),
    ];
    const runs = runsIn(rows, window, (a, b) =>
      b === "2026-04-01" ? null : diff(a, b),
    );
    expect(runs).toEqual([]);
  });
});

describe("compareRuns", () => {
  it("finds 1985 differing in its New Year and its leap month", () => {
    const { stretches, kinds } = compareRuns(
      runsOfYear("vietnamese", 1985),
      runsOfYear("chinese", 1985),
    );
    expect(kinds).toEqual({ newYear: true, leap: true, month: true });
    // Tết fell on 21 January 1985, Chinese New Year on 20 February: the first stretch is the
    // 30 days between, where the Vietnamese month 1 meets the Chinese month 12.
    const first = stretches.find((s) => s.from === 20)!;
    expect(first.to).toBe(49);
    expect(first.a).toMatchObject({ year: 1985, code: "M01", day: 1 });
    expect(first.b).toMatchObject({ year: 1984, code: "M12" });
  });

  it("reports both readings at each stretch's first day, in day order", () => {
    const { stretches } = compareRuns(
      runsOfYear("vietnamese", 1985),
      runsOfYear("chinese", 1985),
    );
    for (let i = 1; i < stretches.length; i += 1) {
      expect(stretches[i]!.from).toBeGreaterThan(stretches[i - 1]!.from);
    }
    for (const s of stretches) {
      expect(s.to).toBeGreaterThanOrEqual(s.from);
      expect(
        s.a.year !== s.b.year || s.a.code !== s.b.code || s.a.day !== s.b.day,
      ).toBe(true);
    }
  });

  it("agrees with the readers about a year in which the New Years coincide", () => {
    const a = runsOfYear("vietnamese", 2026);
    const b = runsOfYear("chinese", 2026);
    const first = (runs: MonthRun[]) =>
      runs.find((r) => r.code === "M01" && !r.startsBefore)?.start;
    const { kinds } = compareRuns(a, b);
    expect(first(a)).toBe(first(b));
    expect(kinds.newYear).toBe(false);
    expect(kinds.leap).toBe(false);
  });

  it("finds nothing where both calendars read the same runs", () => {
    const runs = runsOfYear("chinese", 2026);
    expect(compareRuns(runs, runs)).toEqual({
      stretches: [],
      kinds: { newYear: false, leap: false, month: false },
    });
  });

  it("says a month a day apart differs by month alone", () => {
    const a: MonthRun[] = [
      {
        code: "M03",
        year: 2026,
        from: 50,
        to: 79,
        start: 50,
        startsBefore: false,
        startsYear: false,
      },
    ];
    const b: MonthRun[] = [
      {
        code: "M03",
        year: 2026,
        from: 51,
        to: 80,
        start: 51,
        startsBefore: false,
        startsYear: false,
      },
    ];
    const { stretches, kinds } = compareRuns(a, b);
    expect(kinds).toEqual({ newYear: false, leap: false, month: true });
    expect(stretches).toEqual([
      {
        from: 51,
        to: 79,
        a: { year: 2026, code: "M03", day: 2 },
        b: { year: 2026, code: "M03", day: 1 },
      },
    ]);
  });

  it("does not compare a day only one calendar covers", () => {
    const a: MonthRun[] = [
      {
        code: "M01",
        year: 2026,
        from: 0,
        to: 9,
        start: 0,
        startsBefore: false,
        startsYear: false,
      },
    ];
    expect(compareRuns(a, []).stretches).toEqual([]);
  });
});
