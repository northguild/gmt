/**
 * The dates of a Pawukon day over eight ISO years, read from the real library and checked against
 * published Balinese calendars.
 */
import { WEEKDAYS, WUKU } from "~/data/pawukon-names";
import {
  callText,
  holyDayYears,
  matchPreset,
  MAX_CALL_LINES,
  readArgs,
  twoDateYears,
  type HolyDayState,
} from "./galungan-across-the-years";
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";

const TODAY = "2026-12-26";
let lib: PawukonLib;
beforeAll(async () => {
  lib = await loadPawukonLib();
});

const stateOf = (preset: string): HolyDayState => readArgs({ preset }, "2026");
const read = (state: HolyDayState) => holyDayYears(lib, state, TODAY);
const datesOf = (state: HolyDayState, year: number): string[] =>
  read(state)
    .years.find((y) => y.year === year)!
    .dates.map((d) => d.date);

describe("the published holy days", () => {
  it.each([
    ["galungan-2025", 2025, ["2025-04-23", "2025-11-19"]],
    ["galungan-2025", 2026, ["2026-06-17"]],
    ["galungan-2025", 2027, ["2027-01-13", "2027-08-11"]],
    ["kuningan", 2026, ["2026-06-27"]],
    ["saraswati", 2026, ["2026-04-04", "2026-10-31"]],
    ["pagerwesi", 2026, ["2026-04-08", "2026-11-04"]],
    ["tumpek-landep", 2026, ["2026-04-18", "2026-11-14"]],
  ])("%s in %i", (preset, year, dates) => {
    expect(datesOf(stateOf(preset), year)).toEqual(dates);
  });

  it("opens on Galungan from the reader's year", () => {
    expect(readArgs({}, "2026")).toEqual({
      wuku: 11,
      dayOfWeek: 3,
      firstYear: "2026",
    });
    expect(matchPreset(readArgs({}, "2026"), "2026")).toBe("galungan");
  });

  it("takes the preset's day where a link's number is no option", () => {
    expect(
      readArgs({ preset: "saraswati", wuku: 31, dayOfWeek: 0 }, "2026"),
    ).toMatchObject({ wuku: 30, dayOfWeek: 6 });
  });
});

describe("eight years", () => {
  it("counts the days since the date before, the first year's too", () => {
    const facts = read(stateOf("galungan-2025"));
    expect(facts.years[0]!.dates.map((d) => d.since)).toEqual([210, 210]);
    expect(facts.years[1]!.dates.map((d) => d.since)).toEqual([210]);
    expect(twoDateYears(facts)).toMatch(/^\d of 8$/);
  });

  it("asks for the next date from the day after a hit, never from the hit", () => {
    const asked: string[] = [];
    const after = lib.pawukon.buildDateFromBalinesePawukonOnOrAfter;
    const spy: PawukonLib = {
      ...lib,
      pawukon: {
        ...lib.pawukon,
        buildDateFromBalinesePawukonOnOrAfter: (position, date) => {
          asked.push(date);
          return after(position, date);
        },
      },
    };
    const facts = holyDayYears(spy, stateOf("galungan-2025"), TODAY);
    const hits = facts.years.flatMap((y) => y.dates.map((d) => d.date));
    expect(asked).toContain("2025-04-24");
    expect(asked.filter((date) => hits.includes(date))).toEqual([]);
  });

  it("finds at most two dates a year for every day of the cycle", () => {
    const most = new Set<number>();
    let positions = 0;
    for (const { code: wuku } of WUKU.entries) {
      for (const { code: dayOfWeek } of WEEKDAYS.entries) {
        const facts = read({ wuku, dayOfWeek, firstYear: "2025" });
        for (const y of facts.years) most.add(y.dates.length);
        for (const y of facts.years) {
          expect(callText(facts, y).split("\n").length).toBeLessThanOrEqual(
            MAX_CALL_LINES,
          );
        }
        positions += 1;
      }
    }
    expect(positions).toBe(210);
    expect([...most].sort()).toEqual([1, 2]);
  });

  it("reads no such years for a first year that is no integer", () => {
    const facts = read({ ...stateOf("galungan"), firstYear: "20x6" });
    expect(facts.firstYear).toBeNull();
    expect(facts.years.map((y) => y.status)).toEqual(Array(8).fill("refused"));
    expect(facts.next).not.toBe("");
  });

  it("marks only the years outside the range", () => {
    const facts = read({ ...stateOf("galungan"), firstYear: "-271823" });
    expect(facts.years.map((y) => y.status)).toEqual([
      ...Array(3).fill("outside"),
      ...Array(5).fill("dates"),
    ]);
    expect(twoDateYears(facts)).toMatch(/of 5$/);
    expect(facts.years[3]!.dates[0]!.since).toBe(210);
  });

  it("reads no date in the last year where the day comes after the range ends", () => {
    const year = { ...stateOf("galungan"), firstYear: "275760" };
    const results = WUKU.entries.map(({ code: wuku }) =>
      read({ ...year, wuku }),
    );
    const statuses = new Set(results.map((f) => f.years[0]!.status));
    expect(statuses).toContain("dates");
    expect(results[0]!.years[1]!.status).toBe("outside");
    for (const facts of results) {
      expect(facts.years[0]!.dates.length).toBeLessThanOrEqual(2);
    }
  });
});
