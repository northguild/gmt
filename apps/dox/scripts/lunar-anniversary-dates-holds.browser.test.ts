import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { ANNIVERSARY_PRESETS } from "../src/data/lunar-anniversary-dates-presets";

const PRESET_IDS = ANNIVERSARY_PRESETS.map((p) => p.id);

/**
 * Lunar Anniversary Dates keeps its boxes still while the first year moves. For every preset, a
 * sweep over the whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px
 * and in both themes, each plate frame, the chart, the table and the call frame keep their width
 * and height to within 0.5 px of what they were at the start. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Lunar Anniversary Dates",
  slug: "lunar-anniversary-dates",
  wiredMark: true,
  slider: "First year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: [...PRESET_IDS, "custom"],
  minBoxes: 4,
  arrows: 1,
});
