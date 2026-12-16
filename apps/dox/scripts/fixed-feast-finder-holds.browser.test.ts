import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { FEAST_PRESETS } from "../src/data/fixed-feast-finder-presets";

const FEAST_PRESET_IDS = FEAST_PRESETS.map((p) => p.id);

/**
 * The Fixed Feast Finder keeps its boxes still while the year moves. For every preset, a sweep
 * over the whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in
 * both themes, each plate frame, the lanes, the step list and the call frame keep their width and
 * height to within 0.5 px of what they were at the start. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Fixed Feast Finder",
  slug: "fixed-feast-finder",
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: [...FEAST_PRESET_IDS, "custom"],
  minBoxes: 4,
  arrows: 1,
});
