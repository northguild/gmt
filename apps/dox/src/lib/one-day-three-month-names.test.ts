import { MONTH_NAMES_PRESETS } from "~/data/one-day-three-month-names-presets";
import {
  loadHinduLunisolarLib,
  type HinduLunisolarLib,
} from "./hindu-lunisolar-lib";
import {
  matchPreset,
  namesOf,
  permalinkOf,
  presetDate,
  readArgs,
  windowOf,
  type Names,
  type Reading,
} from "./one-day-three-month-names";

let lib: HinduLunisolarLib;
beforeAll(async () => {
  lib = await loadHinduLunisolarLib();
});

const words = (r: Reading) =>
  `${r.year} ${r.monthCode} ${r.half === "dark" ? "krishna" : "shukla"} ${r.day}${
    r.repeated === null ? "" : ` ${r.repeated}`
  }`;

/** The readings by reckoning: Shaka, Vikram full moon, Vikram from Kartika. */
const inOrder = <T>(rows: readonly T[]): T[] => [rows[0]!, rows[2]!, rows[1]!];

function read(date: string): Extract<Names, { kind: "ok" }> {
  const names = namesOf(lib, date);
  if (names.kind !== "ok") throw new Error(`${date} is ${names.kind}`);
  return names;
}

describe("namesOf", () => {
  // Shaka year with new-moon months, Vikram with full-moon months, Vikram from Kartika.
  it.each([
    [
      "2026-07-01",
      "1948 M03 krishna 1",
      "2083 M04 krishna 1",
      "2082 M03 krishna 1",
    ],
    [
      "2026-06-01",
      "1948 M03L krishna 1",
      "2083 M03L krishna 1",
      "2082 M03L krishna 1",
    ],
    [
      "2026-05-02",
      "1948 M02 krishna 1",
      "2083 M03 krishna 1",
      "2082 M02 krishna 1",
    ],
    [
      "2026-03-19",
      "1947 M12 krishna 15",
      "2082 M01 krishna 15",
      "2082 M12 krishna 15",
    ],
    [
      "2026-03-20",
      "1948 M01 shukla 2",
      "2083 M01 shukla 2",
      "2082 M01 shukla 2",
    ],
    [
      "2025-12-19",
      "1947 M09 krishna 15 first",
      "2082 M10 krishna 15 first",
      "2082 M09 krishna 15 first",
    ],
    [
      "2025-12-20",
      "1947 M09 krishna 15 second",
      "2082 M10 krishna 15 second",
      "2082 M09 krishna 15 second",
    ],
    [
      "2026-11-09",
      "1948 M07 krishna 15",
      "2083 M08 krishna 15",
      "2082 M07 krishna 15",
    ],
    [
      "2026-11-10",
      "1948 M08 shukla 1",
      "2083 M08 shukla 1",
      "2083 M08 shukla 1",
    ],
    [
      "2018-03-02",
      "1939 M12 shukla 15",
      "2074 M12 shukla 15",
      "2074 M12 shukla 15",
    ],
    [
      "1983-04-14",
      "1905 M01 shukla 1",
      "2040 M01 shukla 1",
      "2039 M01 shukla 1",
    ],
    [
      "2123-03-27",
      "2044 M12 krishna 15",
      "2179 M01 krishna 15",
      "2179 M12 krishna 15",
    ],
  ])("reads %s three ways", (date, ...expected) => {
    expect(inOrder(read(date).readings).map(words)).toEqual(expected);
  });

  it("says how long each year is and where the day falls in it", () => {
    expect(
      inOrder(read("2026-07-01").readings).map((r) => [
        r.dayOfYear,
        r.daysInYear,
        r.monthsInYear,
        r.inLeapYear,
      ]),
    ).toEqual([
      [104, 383, 13, true],
      [104, 383, 13, true],
      [253, 384, 13, true],
    ]);
  });

  it("writes each reading back to the day it came from", () => {
    expect(read("2026-07-01").builds.map((b) => b.written.date)).toEqual([
      "2026-07-01",
      "2026-07-01",
      "2026-07-01",
    ]);
    expect(read("2025-12-20").builds.map((b) => b.written.date)).toEqual([
      "2025-12-20",
      "2025-12-20",
      "2025-12-20",
    ]);
  });

  it("names another day when a Vikram reading's words are counted the other way", () => {
    expect(
      inOrder(read("2026-07-01").builds).map((b) => b.other?.date ?? null),
    ).toEqual([
      null,
      expect.not.stringMatching(/^2026-07-01$/),
      expect.not.stringMatching(/^2026-07-01$/),
    ]);
  });

  it("prints the eight calls it made", () => {
    const calls = read("2026-07-01").calls.split("\n");
    expect(calls).toHaveLength(8);
    expect(calls[0]).toContain("convertDateToHinduLunisolarCalendar");
    expect(calls.join("\n")).toContain(
      "buildDateFromHinduLunisolarCalendarYear",
    );
  });

  it.each([
    ["1983-04-13", "outside"],
    ["2123-03-28", "outside"],
    ["2026-02-30", "refused"],
    ["", "refused"],
  ])("calls %j %s", (date, kind) => {
    expect(namesOf(lib, date).kind).toBe(kind);
  });

  it("keeps the half, the day number and which of two equal in all three", () => {
    const window = [];
    for (
      let date = "2025-03-30";
      date <= "2027-05-06";
      date = lib.days.addDate(date, { days: 1 })
    ) {
      window.push(date);
    }
    for (const date of window) {
      const [shaka, full, kartika] = inOrder(read(date).readings);
      for (const other of [full!, kartika!]) {
        expect([other.half, other.day, other.repeated]).toEqual([
          shaka!.half,
          shaka!.day,
          shaka!.repeated,
        ]);
      }
      expect(kartika!.monthCode, date).toBe(shaka!.monthCode);
    }
  });
});

describe("windowOf", () => {
  it("holds 45 days either side and reads each day once", () => {
    const first = windowOf(lib, "2026-07-01");
    expect(first.dates).toHaveLength(91);
    expect(first.dates[45]).toBe("2026-07-01");
    const size = first.readings.size;
    const next = windowOf(lib, "2026-07-02", first.readings);
    expect(next.readings.size).toBe(size + 1);
  });

  it("gives no reading before the first day of the range", () => {
    const window = windowOf(lib, "1983-04-14");
    expect(window.readings.get("1983-04-13")).toEqual([null, null, null]);
  });
});

describe("the arguments", () => {
  it("takes the date over the preset, and the reader's day without either", () => {
    expect(
      readArgs({ date: "2026-05-02", preset: "dark-half-2026" }, "2026-12-25"),
    ).toEqual({ date: "2026-05-02" });
    expect(readArgs({ preset: "dark-half-2026" }, "2026-12-25")).toEqual({
      date: "2026-07-01",
    });
    expect(readArgs({}, "2026-12-25")).toEqual({ date: "2026-12-25" });
    expect(permalinkOf({ date: "" })).toEqual({ date: "" });
  });

  it("sets and finds every preset's day", () => {
    for (const preset of MONTH_NAMES_PRESETS) {
      const date = presetDate(preset.id, "2026-12-25")!;
      expect(matchPreset(date, "2026-12-25")).toBe(preset.id);
    }
  });
});
