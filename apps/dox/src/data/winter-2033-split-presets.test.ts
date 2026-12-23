import { WINTER_ANCHORS, WINTER_PRESETS } from "./winter-2033-split-presets";

describe("winter 2033 split presets", () => {
  it("names each preset once, and opens on 22 December 2033", () => {
    const ids = WINTER_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(WINTER_PRESETS[0]).toMatchObject({
      id: "three-codes",
      state: { mode: "date", date: "2033-12-22" },
    });
  });

  it("puts the first anchor before the second", () => {
    expect(WINTER_ANCHORS.before < WINTER_ANCHORS.after).toBe(true);
  });
});
