import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";

/**
 * The Lunar Birthday keeps its boxes still while the first year moves. For every preset, a sweep
 * over the whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in
 * both themes, each plate frame, the year table and the calls keep their width and height to
 * within 0.5 px of what they were at the start. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Lunar Birthday",
  slug: "lunar-birthday",
  wiredMark: true,
  slider: "First year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "codeframe"],
  presets: ["leap-fourth", "leap-second", "day-thirty", "dangi-leap", "common"],
  minBoxes: 3,
  arrows: 1,
});
