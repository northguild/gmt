import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { COMPARED_PRESETS } from "../src/data/lunar-calendars-compared-presets";

const COMPARED_PRESET_IDS = COMPARED_PRESETS.map((p) => p.id);

/**
 * Lunar Calendars Compared keeps its boxes still while the year moves. For every preset, a sweep
 * over the whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in
 * both themes, each plate frame, the lanes, the strip, the jump captions and the call frame keep
 * their width and height to within 0.5 px of what they were at the start. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Lunar Calendars Compared",
  slug: "lunar-calendars-compared",
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: [...COMPARED_PRESET_IDS, "custom"],
  minBoxes: 4,
  arrows: 1,
});
