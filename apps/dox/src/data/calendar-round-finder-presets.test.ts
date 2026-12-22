import { FINDER_PRESETS } from "./calendar-round-finder-presets";

describe("calendar round finder presets", () => {
  it("has unique ids, and every one names a correlation", () => {
    const ids = FINDER_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of FINDER_PRESETS) expect(p.correlation).not.toBe("");
  });

  it("leaves a field blank only on the preset read from today", () => {
    for (const p of FINDER_PRESETS) {
      const blank = p.tzNumber === "" || p.onOrBefore === "";
      expect(blank).toBe(p.today === true);
    }
  });
});
