/** The scan hands the thread back between years, reads a known year once, and stops on an abort. */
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
    const years = await scanFeast(lib, rules, 2099, 2101, new Map(), {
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

  it("reads only the years it does not know, and gives the same years as a fresh scan", async () => {
    const rules = feastRules("M12", 25);
    const known = new Map();
    const slicer = { turn: async () => {} };
    await scanFeast(lib, rules, 2050, 2150, known, slicer);
    const asked: number[] = [];
    const counting = {
      ...lib,
      holiday: {
        ...lib.holiday,
        holidayDates: (
          ...args: Parameters<FeastLib["holiday"]["holidayDates"]>
        ) => {
          asked.push(args[1]);
          return lib.holiday.holidayDates(...args);
        },
      },
    };
    const moved = await scanFeast(counting, rules, 2051, 2151, known, slicer);
    expect([...new Set(asked)]).toEqual([2151]);
    expect(moved).toEqual(
      await scanFeast(lib, rules, 2051, 2151, new Map(), slicer),
    );
  });

  it("reads no date in any year for a lane the library refuses", async () => {
    const years = await scanFeast(
      lib,
      feastRules("M01", 32),
      2024,
      2025,
      new Map(),
      {
        turn: async () => {},
      },
    );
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
        new Map(),
        { turn: async () => control.abort() },
        control.signal,
      );
      expect(years).toHaveLength(rules.length);
    } finally {
      control.abort();
    }
  });
});
