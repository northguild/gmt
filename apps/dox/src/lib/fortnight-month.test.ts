import { BURMESE_RANGE } from "~/data/burmese-calendar";
import {
  KHMER_LUNAR_RANGE,
  LAO_LUNAR_RANGE,
  THAI_LUNAR_RANGE,
} from "~/data/southeast-asian-lunar";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { fieldOf } from "./calendrical-calls";
import { halfOf, readMonth } from "./fortnight-month";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

describe("readMonth", () => {
  it("reads the 30 and 29 day months of the Burmese calendar", () => {
    const at = (year: number, code: string) =>
      readMonth(lib.adapters.burmese, BURMESE_RANGE, year, code).dial.days;
    expect(at(1386, "M01")).toHaveLength(29);
    expect(at(1386, "M01").at(-1)).toMatchObject({
      moonPhase: "new",
      fortnightDay: 14,
      iso: "2024-05-07",
    });
    expect(at(1388, "M03")).toHaveLength(30);
    expect(at(1386, "M03L")).toEqual([]);
  });

  it("gives M07L no days in a common year, and M07 30 days only in a leap-day year", () => {
    const thai = (year: number, code: string) =>
      readMonth(lib.adapters["thai-lunar"], THAI_LUNAR_RANGE, year, code).dial
        .days;
    expect(thai(2568, "M07L")).toEqual([]);
    expect(thai(2568, "M07")).toHaveLength(30);
    expect(thai(2567, "M07")).toHaveLength(29);
  });

  it("knows the half of each read phase", () => {
    expect(["waxing", "full", "waning", "new", "gibbous"].map(halfOf)).toEqual([
      "waxing",
      "waxing",
      "waning",
      "waning",
      null,
    ]);
  });
});

describe.each([
  ["khmer-lunar", KHMER_LUNAR_RANGE],
  ["lao-lunar", LAO_LUNAR_RANGE],
  ["thai-lunar", THAI_LUNAR_RANGE],
] as const)("the %s range", (id, range) => {
  it("starts on M01 1 of its first whole year, and no day earlier", () => {
    const adapter = lib.adapters[id];
    const before = lib.plain.subtractDate(range.first, { days: 1 });
    expect(adapter.read(before).kind).toBe("refused");
    const read = adapter.read(range.first);
    if (read.kind === "refused") throw new Error("the first day is refused");
    expect([
      fieldOf(read.fields, "year"),
      fieldOf(read.fields, "monthCode"),
      fieldOf(read.fields, "day"),
    ]).toEqual([String(range.firstWholeYear), "M01", "1"]);
  });

  it("reads its last whole year to the last day, and not the year after", () => {
    const end = (year: number) =>
      lib.adapters[id].buildFromYear(year, "M12", 29).result;
    expect(end(range.lastWholeYear)).not.toBe("");
    expect(end(range.lastWholeYear + 1)).toBe("");
  });
});
