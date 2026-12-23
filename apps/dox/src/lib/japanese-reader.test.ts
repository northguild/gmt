import type { JapaneseLunisolarResolution } from "@northguild/gmt";
import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import {
  callsOf,
  lunarDateText,
  readDay,
  RESOLUTIONS,
  rokuyoDay,
  type DayReading,
  type RokuyoDay,
} from "./japanese-reader";

let lib: JapaneseLib;
beforeAll(async () => {
  lib = await loadJapaneseLib();
});

const read = (iso: string) => {
  const reading = readDay(lib, iso);
  if (reading.kind !== "read") throw new Error(`${iso} was not read`);
  return reading;
};
const rokuyoOf = (reading: Extract<DayReading, { kind: "read" }>) =>
  reading.rows.map((row) => row.rokuyo);
const monthsOf = (reading: Extract<DayReading, { kind: "read" }>) =>
  reading.rows.map((row) => row.date.monthCode);

describe("RESOLUTIONS", () => {
  it("holds every resolution the library names", () => {
    expectTypeOf<
      (typeof RESOLUTIONS)[number]
    >().toEqualTypeOf<JapaneseLunisolarResolution>();
  });
});

describe("readDay", () => {
  it.each([
    ["2017-02-26", "tomobiki", "M02", 1],
    ["2025-07-25", "shakko", "M06L", 1],
    ["2033-08-24", "shakko", "M07", 30],
  ])("reads %s as one name, %s", (iso, rokuyo, monthCode, day) => {
    const reading = read(iso);
    expect(reading.day).toEqual({ kind: "one", rokuyo });
    expect(reading.sameMonth).toBe(true);
    expect(monthsOf(reading)).toEqual([monthCode, monthCode, monthCode]);
    expect(reading.rows[0]!.date.day).toBe(day);
  });

  it.each([
    ["2033-08-25", ["tomobiki", "sensho", "tomobiki"], ["M08", "M07L", "M08"]],
    ["2033-12-22", ["taian", "taian", "shakko"], ["M11L", "M11", "M12"]],
  ])("reads %s as split", (iso, names, codes) => {
    const reading = read(iso);
    expect(reading.day.kind).toBe("split");
    expect(reading.sameMonth).toBe(false);
    expect(rokuyoOf(reading)).toEqual(names);
    expect(monthsOf(reading)).toEqual(codes);
  });

  it("groups the resolutions by name, in their own order", () => {
    expect(rokuyoDay(lib, "2034-02-18")).toEqual<RokuyoDay>({
      kind: "split",
      answers: [
        { rokuyo: "taian", by: ["leap-month-11", "leap-month-7"] },
        { rokuyo: "shakko", by: ["leap-month-1"] },
      ],
    });
  });

  it("can give one name for two different months", () => {
    const reading = read("2034-02-19");
    expect(reading.day).toEqual({ kind: "one", rokuyo: "sensho" });
    expect(reading.sameMonth).toBe(false);
    expect(monthsOf(reading)).toEqual(["M01", "M01", "M01L"]);
    expect(reading.rows.map((row) => row.date.year)).toEqual([
      2034, 2034, 2034,
    ]);
  });

  it.each(["1888-02-11", "2103-02-07"])("finds %s outside", (iso) => {
    expect(readDay(lib, iso)).toEqual({ kind: "outside", iso });
    expect(rokuyoDay(lib, iso)).toEqual({ kind: "outside" });
    expect(callsOf(readDay(lib, iso))).toEqual([]);
  });

  it.each(["2024-02-30", ""])("refuses %j", (iso) => {
    expect(readDay(lib, iso)).toEqual({ kind: "refused", iso });
    expect(rokuyoDay(lib, iso)).toEqual({ kind: "refused" });
  });
});

describe("callsOf", () => {
  it("prints the two calls of each resolution with what they returned", () => {
    const reading = read("2033-12-22");
    const lines = callsOf(reading);
    expect(lines).toHaveLength(2 * RESOLUTIONS.length);
    expect(lines[0]).toContain(
      'convertDateToJapaneseLunisolarCalendar("2033-12-22", "leap-month-11"); // { year: 2033,',
    );
    expect(lines[1]).toBe(
      'convertDateToRokuyo("2033-12-22", "leap-month-11"); // "taian"',
    );
    expect(lunarDateText(reading.rows[0]!.date)).toBe("2033 M11L 1");
  });
});
