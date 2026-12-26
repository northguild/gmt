/**
 * The facts of When Each Solar Month Begins: the readings of set days, the month starts of a year,
 * the dates a calendar does not hold, the calls printed and the presets.
 */
import { SOLAR_STARTS_PRESETS } from "~/data/when-each-solar-month-begins-presets";
import { loadSolarStartsLib, type SolarStartsLib } from "./solar-starts-lib";
import {
  matchPreset,
  permalinkOf,
  presetDate,
  readArgs,
  solarResult,
  startsOf,
  type SolarId,
} from "./when-each-solar-month-begins";

let lib: SolarStartsLib;
beforeAll(async () => {
  lib = await loadSolarStartsLib();
});

const ORDER: readonly SolarId[] = [
  "bengali",
  "bikram",
  "malayalam",
  "odia",
  "tamil",
];

function read(date: string) {
  const facts = startsOf(lib, date);
  if (facts.kind !== "ok") throw new Error(`refused: ${date}`);
  return facts;
}

/** `year monthCode day` in each calendar, or `null`. */
const readings = (date: string) =>
  read(date).lanes.map((lane) =>
    lane.reading === null
      ? null
      : `${lane.reading.year} ${lane.reading.monthCode} ${lane.reading.day}`,
  );

describe("one day in the five calendars", () => {
  it("lists the calendars in the order of their labels", () => {
    expect(read("2026-04-14").lanes.map((l) => l.calendar.id)).toEqual(ORDER);
  });

  it.each([
    [
      "2026-04-14",
      ["1432 M12 30", "2083 M01 1", "1201 M09 1", "5127 M01 1", "5127 M01 1"],
    ],
    [
      "2026-04-15",
      ["1433 M01 1", "2083 M01 2", "1201 M09 2", "5127 M01 2", "5127 M01 2"],
    ],
    [
      "2026-12-24",
      ["1433 M09 8", "2083 M09 9", "1202 M05 9", "5127 M09 9", "5127 M09 9"],
    ],
    [
      "2026-08-17",
      ["1433 M04 32", "2083 M05 1", "1202 M01 1", "5127 M05 1", "5127 M05 1"],
    ],
    [
      "2024-04-14",
      ["1431 M01 1", "2081 M01 2", "1199 M09 1", "5125 M01 2", "5125 M01 1"],
    ],
    [
      "2027-04-14",
      ["1433 M12 30", "2084 M01 1", "1202 M08 31", "5128 M01 1", "5128 M01 1"],
    ],
    ["1943-04-14", [null, "2000 M01 1", null, null, null]],
    ["2123-04-16", ["", null, "", null, null]],
  ] as const)("reads %s", (date, expected) => {
    const got = readings(date);
    // An empty text stands for a value this row does not check.
    expect(got.map((g, i) => (expected[i] === "" ? "" : g))).toEqual(expected);
  });

  it("gives every calendar a date from the first to the last shared day", () => {
    for (const date of ["1983-08-17", "2123-04-15"]) {
      expect(readings(date)).not.toContain(null);
    }
  });

  it("gives the days of the month in December 2026", () => {
    expect(read("2026-12-24").lanes.map((l) => l.reading!.daysInMonth)).toEqual(
      [29, 30, 30, 29, 30],
    );
  });

  it("calls a Nepal date a prediction from 14 April 2027, and no other", () => {
    const predicted = (date: string) =>
      read(date).lanes.flatMap((l) => (l.prediction ? [l.calendar.id] : []));
    expect(predicted("2027-04-13")).toEqual([]);
    expect(predicted("2027-04-14")).toEqual(["bikram"]);
  });

  it("refuses text that is no date, and still prints the calls", () => {
    const facts = startsOf(lib, "2026-13-01");
    expect(facts.kind).toBe("refused");
    expect(facts.calls).toContain("convertDateToBikramSambatCalendar");
    expect(solarResult(facts)).toEqual(facts);
  });

  it("prints a read and a built start for each calendar", () => {
    const { calls } = read("2026-04-14");
    expect(calls.match(/convertDateTo\w+\(/g)).toHaveLength(5);
    expect(calls.match(/buildDateFrom\w+\(/g)).toHaveLength(5);
    expect(calls).toContain('"2026-04-14"');
  });
});

describe("where the months start", () => {
  /** The ISO day of each start from April 2025 to March 2026. */
  const starts = (id: SolarId) =>
    [...read("2025-06-01").lanes, ...read("2026-01-01").lanes]
      .filter((lane) => lane.calendar.id === id)
      .flatMap((lane) => lane.starts)
      .filter((s) => s.iso >= "2025-04-01" && s.iso < "2026-04-01")
      .map((s) => Number(s.isoDay));

  it.each([
    ["bengali", [15, 16, 16, 17, 18, 18, 18, 17, 17, 15, 14, 16]],
    ["bikram", [14, 15, 15, 17, 17, 17, 18, 17, 16, 15, 13, 15]],
    ["malayalam", [14, 15, 15, 17, 17, 17, 18, 17, 16, 15, 13, 15]],
    ["odia", [13, 14, 15, 16, 16, 16, 17, 16, 15, 14, 12, 14]],
    ["tamil", [14, 15, 15, 16, 17, 17, 17, 16, 16, 14, 13, 15]],
  ] as const)("for %s", (id, expected) => {
    expect(starts(id)).toEqual(expected);
  });

  it("builds each start back to its ISO day", () => {
    const { calls, lanes } = read("2026-04-14");
    for (const lane of lanes) {
      expect(lane.starts).toHaveLength(12);
      expect(calls).toContain(`"${lane.start!.iso}"`);
    }
  });

  it("gives no start where a calendar has no date", () => {
    const lanes = read("1943-04-14").lanes;
    expect(lanes.filter((l) => l.start !== null)).toHaveLength(1);
  });
});

describe("the presets", () => {
  it.each(SOLAR_STARTS_PRESETS.map((p) => [p.id, p] as const))(
    "reads preset %s back from its date",
    (id, preset) => {
      const today = "2026-07-01";
      const date = presetDate(id, today)!;
      expect(date).toBe(preset.date ?? today);
      expect(matchPreset(date, today)).toBe(id);
      expect(readArgs({ preset: id }, today)).toEqual({ date });
      expect(permalinkOf({ date })).toEqual({ date });
    },
  );

  it("starts on the reader's day with no args", () => {
    expect(readArgs({}, "2026-07-01")).toEqual({ date: "2026-07-01" });
  });
});
