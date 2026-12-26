/**
 * India and Nepal, Day by Day's facts, read from the built library: the days the page states, every
 * day of the range on both sides, the rails of every month and the stop of the scan.
 */
import { NEPAL_SAMBAT_RANGE } from "~/data/nepal-calendars";
import {
  INDIA_NEPAL_PRESETS,
  INDIA_NEPAL_YEARS,
} from "~/data/india-and-nepal-day-by-day-presets";
import {
  dayOf,
  indiaNepalResult,
  monthOf,
  NO_YEAR_LENGTH,
  overviewOf,
  readArgs,
  type DayPair,
  type MonthFacts,
  type Overview,
} from "./india-and-nepal-day-by-day";
import {
  loadIndiaNepalLib,
  type IndiaNepalLib,
} from "./india-and-nepal-day-by-day-lib";
import type { LunarDay, RailNode } from "./lunar-day-rail";

let lib: IndiaNepalLib;
let overview: Overview;
const known = new Map<string, DayPair>();
const noWait = { turn: async () => {} };

beforeAll(async () => {
  lib = await loadIndiaNepalLib();
  overview = (await overviewOf(
    lib,
    noWait,
    new AbortController().signal,
    known,
  ))!;
});

const written = (d: LunarDay | null): string =>
  d === null
    ? "no date"
    : `${d.year} ${d.monthCode} ${d.half} ${d.day}${d.repeated === null ? "" : ` ${d.repeated}`}`;

describe("a day in the two calendars", () => {
  it.each([
    ["2025-12-19", "1947 M09 dark 15 first", "1146 M02 dark 15", false],
    ["2025-12-20", "1947 M09 dark 15 second", "1146 M03 bright 1 first", true],
    ["2025-12-21", "1947 M10 bright 1", "1146 M03 bright 1 second", false],
    ["2026-03-20", "1948 M01 bright 2", "1146 M06 bright 2", false],
    ["2026-05-17", "1948 M03L bright 1", "1146 M08L bright 1", false],
    ["2026-06-16", "1948 M03 bright 2", "1146 M08 bright 1", true],
    ["2026-06-30", "1948 M03 bright 15 second", "1146 M08 dark 1 first", true],
    ["2026-07-01", "1948 M03 dark 1", "1146 M08 dark 1 second", false],
    ["2026-12-24", "1948 M09 bright 15", "1147 M02 bright 15", false],
    ["2027-10-30", "1949 M08 bright 1", "1148 M01 bright 1", false],
    ["2028-10-18", "1950 M07 dark 15", "1148 M12 dark 15", false],
  ])("reads %s", (iso, india, nepal, differs) => {
    const facts = dayOf(lib, iso);
    if (facts.kind !== "ok") throw new Error(facts.kind);
    expect([written(facts.india), written(facts.nepal)]).toEqual([
      india,
      nepal,
    ]);
    expect(facts.differs).toBe(differs);
  });

  it.each(["2025-04-13", "2028-10-19"])(
    "says %s has no date in Nepal Sambat",
    (iso) => {
      expect(dayOf(lib, iso)).toMatchObject({ kind: "outside", iso });
      expect(monthOf(lib, iso)).toBeNull();
    },
  );

  it("tells text that is no date apart from a date out of range", () => {
    expect(dayOf(lib, "2026-02-30").kind).toBe("refused");
    expect(dayOf(lib, "").kind).toBe("refused");
    expect(monthOf(lib, "")).toBeNull();
  });

  it("builds the same days again", () => {
    const build = lib.nepal.buildDateFromNepalSambatCalendarYear;
    expect(build(1146, "M08L", "thva", 1)).toBe("2026-05-17");
    expect(build(1146, "M06", "thva", 1)).toBe("");
    expect(build(1148, "M12", "ga", 15)).toBe("2028-10-18");
  });

  it("gives no length for Nepal Sambat 1148, and no figure in its place", () => {
    const facts = dayOf(lib, "2028-10-18");
    if (facts.kind !== "ok") throw new Error(facts.kind);
    expect(facts.nepal.dayOfYear).toBe(355);
    expect([
      facts.nepal.daysInYear,
      facts.nepal.monthsInYear,
      facts.nepal.inLeapYear,
    ]).toEqual([null, null, null]);
    expect(indiaNepalResult(facts, null)).toMatchObject({
      reason: NO_YEAR_LENGTH,
    });
  });

  it("opens on a day it reads when nothing is asked", () => {
    expect(dayOf(lib, readArgs({}).date).kind).toBe("ok");
    for (const preset of INDIA_NEPAL_PRESETS) {
      expect(dayOf(lib, preset.date!).kind, preset.id).toBe("ok");
    }
  });
});

describe("every day of the range", () => {
  const range = () => {
    const { first, last } = NEPAL_SAMBAT_RANGE;
    const span = lib.calendar.diffDate(first, last, "days") as number;
    return Array.from({ length: span + 1 }, (_, i) =>
      lib.calendar.addDate(first, { days: i }),
    );
  };

  it("is read on both sides, and differs exactly where half or number does", () => {
    const dates = range();
    expect(dates).toHaveLength(1284);
    const expected: string[] = [];
    const missing: string[] = [];
    for (const iso of dates) {
      const { india, nepal } = known.get(iso)!;
      if (india === null || nepal === null) missing.push(iso);
      else if (`${india.half} ${india.day}` !== `${nepal.half} ${nepal.day}`) {
        expected.push(iso);
      }
    }
    expect(missing).toEqual([]);
    expect(
      overview.years.flatMap((year) => year.differing.map((day) => day.iso)),
    ).toEqual(expected);
    expect(overview.days).toBe(1284);
    expect(overview.differing).toBe(115);
    expect(expected).toHaveLength(115);
  });

  it("has a lane for each ISO year of the range", () => {
    const year = lib.calendar.parseYearFromCalendarDate;
    const { first, last } = NEPAL_SAMBAT_RANGE;
    expect(INDIA_NEPAL_YEARS[0]).toBe(year(first));
    expect(INDIA_NEPAL_YEARS.at(-1)).toBe(year(last));
    expect(overview.years.map((y) => y.year)).toEqual(INDIA_NEPAL_YEARS);
    expect(overview.years.map((y) => y.differing.length)).toEqual([
      24, 27, 40, 24,
    ]);
  });

  /** 0 to 29: the bright half, then the dark. */
  const place = (n: RailNode) => (n.half === "bright" ? 0 : 15) + n.day - 1;

  it("has rails that lose no civil day and no number", () => {
    const months = new Map<string, MonthFacts>();
    for (const iso of range()) {
      const nepal = known.get(iso)!.nepal!;
      const key = `${nepal.year} ${nepal.monthCode}`;
      if (!months.has(key)) months.set(key, monthOf(lib, iso, known)!);
    }
    for (const [key, month] of months) {
      for (const side of ["india", "nepal"] as const) {
        const rail = month.rails[side];
        expect(
          rail.flatMap((n) => n.feet),
          `${key} ${side}`,
        ).toEqual(month.days.map((d) => d.iso));
        rail.slice(1).forEach((node, i) => {
          expect(place(node), `${key} ${side}`).toBe(
            (place(rail[i]!) + 1) % 30,
          );
        });
      }
    }
  });

  it.each([
    ["2025-12-20", 30, ["dark 5", "bright 11"], ["bright 9"]],
    ["2026-06-16", 29, ["bright 1", "dark 12"], ["bright 2", "dark 10"]],
  ])(
    "has the skipped numbers of the month of %s",
    (iso, days, india, nepal) => {
      const month = monthOf(lib, iso)!;
      const skipped = (rail: readonly RailNode[]) =>
        rail
          .filter((n) => n.feet.length === 0)
          .map((n) => `${n.half} ${n.day}`);
      expect(month.days).toHaveLength(days);
      expect(skipped(month.rails.india).sort()).toEqual([...india].sort());
      expect(skipped(month.rails.nepal).sort()).toEqual([...nepal].sort());
    },
  );

  it("stops reading once the scan is aborted", async () => {
    const controller = new AbortController();
    const convert = vi.fn(lib.nepal.convertDateToNepalSambatCalendar);
    let turns = 0;
    let readAtAbort = -1;
    const read = await overviewOf(
      {
        ...lib,
        nepal: { ...lib.nepal, convertDateToNepalSambatCalendar: convert },
      },
      {
        turn: async () => {
          if (++turns === 10) {
            readAtAbort = convert.mock.calls.length;
            controller.abort();
          }
        },
      },
      controller.signal,
    );
    expect(read).toBeNull();
    expect(turns).toBe(10);
    expect(readAtAbort).toBe(9);
    expect(convert).toHaveBeenCalledTimes(readAtAbort);
  });
});
