import { CUSTOM_PRESET_ID, SPLIT_PRESETS } from "./bangla-rule-split-presets";

describe("the Bangla Rule Split's presets", () => {
  it("have one id and one day each, none of them the custom entry", () => {
    const ids = SPLIT_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(CUSTOM_PRESET_ID);
    expect(new Set(SPLIT_PRESETS.map((p) => p.date)).size).toBe(ids.length);
  });
});
