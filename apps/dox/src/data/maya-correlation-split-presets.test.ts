import { SPLIT_PRESETS } from "./maya-correlation-split-presets";

describe("Correlation Split presets", () => {
  it("have unique ids and carry both correlations as literals", () => {
    expect(new Set(SPLIT_PRESETS.map((p) => p.id)).size).toBe(
      SPLIT_PRESETS.length,
    );
    for (const p of SPLIT_PRESETS) {
      expect(p.a).toMatch(/^-?\d+$/);
      expect(p.b).toMatch(/^-?\d+$/);
    }
  });

  it("store no value for the reader's date and one for every other preset", () => {
    expect(
      SPLIT_PRESETS.filter((p) => p.value === null).map((p) => p.id),
    ).toEqual(["today"]);
  });
});
