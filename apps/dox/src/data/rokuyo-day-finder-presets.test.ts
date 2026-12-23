import { loadJapaneseLib } from "~/lib/japanese-lib";
import { rokuyoYear, yearDiffers } from "~/lib/rokuyo-day-finder";
import { FINDER_PRESETS } from "./rokuyo-day-finder-presets";

describe("the Rokuyō Day Finder presets", () => {
  it("state the number of days that differ the way the library reads them", async () => {
    const lib = await loadJapaneseLib();
    const stated = FINDER_PRESETS.flatMap((p) => {
      const count = /(\d+) days differ/.exec(p.label)?.[1];
      return count === undefined ? [] : [[p.year, Number(count)] as const];
    });
    expect(stated.map(([year]) => year)).toEqual([2033, 2034]);
    for (const [year, count] of stated) {
      expect(yearDiffers(rokuyoYear(lib, String(year))!)).toBe(count);
    }
  });

  it("set a year and nothing else", () => {
    for (const preset of FINDER_PRESETS) {
      expect(Object.keys(preset).sort()).toEqual([
        "description",
        "id",
        "label",
        "year",
      ]);
    }
  });
});
