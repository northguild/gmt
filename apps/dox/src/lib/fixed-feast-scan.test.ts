/** The scan hands the thread back between years and stops on an abort. */
import { feastRules, loadFeastLib, type FeastLib } from "./fixed-feast-finder";
import { scanFeast } from "./fixed-feast-scan";

let lib: FeastLib;
beforeAll(async () => {
  lib = await loadFeastLib();
});

describe("scanFeast", () => {
  it("reads every lane for every year and yields once a year", async () => {
    let turns = 0;
    const rules = feastRules("M12", 25);
    const years = await scanFeast(lib, rules, 2099, 2101, {
      turn: async () => {
        turns += 1;
      },
    });
    expect(turns).toBe(3);
    expect(years).toHaveLength(3 * rules.length);
    expect(
      years.find((y) => y.year === 2101 && y.row === "julian")?.dates,
    ).toEqual(["2101-01-08"]);
  });

  it("reads no date in any year for a lane the library refuses", async () => {
    const years = await scanFeast(lib, feastRules("M02", 30), 2024, 2025, {
      turn: async () => {},
    });
    expect(years).toEqual([]);
  });

  it("stops before the next year once the signal aborts", async () => {
    const control = new AbortController();
    try {
      const rules = feastRules("M12", 25);
      const years = await scanFeast(
        lib,
        rules,
        2000,
        2100,
        { turn: async () => control.abort() },
        control.signal,
      );
      expect(years).toHaveLength(rules.length);
    } finally {
      control.abort();
    }
  });
});
