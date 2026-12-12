/** The scan hands the thread back between years, stops on an abort and finds the steps. */
import { isoJan1 } from "./calendar-lag-ruler";
import { scanLag } from "./calendar-lag-scan";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

describe("scanLag", () => {
  it("returns one reading a year and the step between two years", async () => {
    let turns = 0;
    const scan = await scanLag(lib, "julian", 2099, 2101, {
      turn: async () => {
        turns += 1;
      },
    });
    expect(scan.complete).toBe(true);
    expect(scan.readings.map((r) => r.year)).toEqual([2099, 2100, 2101]);
    expect(turns).toBe(3);
    expect(scan.steps.map((s) => [s.year, s.iso])).toEqual([
      [2100, "2100-03-01"],
    ]);
    expect(isoJan1(2100)).toBe("2100-01-01");
  });

  it("stops before the next year when the signal aborts", async () => {
    const control = new AbortController();
    try {
      const scan = await scanLag(
        lib,
        "julian",
        2000,
        2100,
        { turn: async () => control.abort() },
        control.signal,
      );
      expect(scan.complete).toBe(false);
      expect(scan.readings).toHaveLength(1);
    } finally {
      control.abort();
    }
  });
});
