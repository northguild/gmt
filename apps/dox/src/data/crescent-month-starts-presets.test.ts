/** Each preset names sources the tool has and a year the calendar reads, or none. */
import { CRESCENT_RANGE } from "~/data/crescent-examples";
import { SOURCES } from "~/lib/crescent-month-starts";
import { presetState } from "~/lib/crescent-month-starts-state";
import { STARTS_PRESETS } from "./crescent-month-starts-presets";

describe("the month starts presets", () => {
  it("has unique ids, each over sources the tool has", () => {
    expect(new Set(STARTS_PRESETS.map((p) => p.id)).size).toBe(
      STARTS_PRESETS.length,
    );
    const known = SOURCES.map((s) => s.id);
    for (const preset of STARTS_PRESETS) {
      expect(known).toEqual(expect.arrayContaining([...preset.sources]));
      expect(presetState(preset).shown).toHaveLength(preset.sources.length);
    }
  });

  it("stores a year in the calendar's range, and none only for this year", () => {
    for (const preset of STARTS_PRESETS) {
      if (preset.year === null) {
        expect(preset.id).toBe("this-year");
        continue;
      }
      expect(preset.year).toBeGreaterThanOrEqual(CRESCENT_RANGE.firstYear);
      expect(preset.year).toBeLessThanOrEqual(CRESCENT_RANGE.lastYear);
    }
  });
});
