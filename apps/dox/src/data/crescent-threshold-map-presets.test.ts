import { describe, expect, it } from "vitest";
import {
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "~/lib/crescent-threshold-map-state";
import { THRESHOLD_PRESETS } from "./crescent-threshold-map-presets";

describe("the threshold map's presets", () => {
  it("are told apart by id and by state", () => {
    expect(new Set(THRESHOLD_PRESETS.map((p) => p.id)).size).toBe(
      THRESHOLD_PRESETS.length,
    );
    for (const preset of THRESHOLD_PRESETS) {
      expect(matchPreset(presetState(preset))).toBe(preset.id);
    }
  });

  it("come back from their own link", () => {
    for (const preset of THRESHOLD_PRESETS) {
      const state = presetState(preset);
      expect(readArgs(permalinkOf(state))).toEqual(state);
    }
  });
});
