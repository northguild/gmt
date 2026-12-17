import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";

/**
 * The Lunar New Year Finder keeps its boxes still while the year moves. A sweep over the whole
 * slider in each calendar, then for every preset a pointer drag there and back, at 300, 390, 1280
 * and 1440 px and in both themes, each plate frame, the strip, the browser card and the check card
 * keep their width and height to within 0.5 px of what they were at the start. Firefox is left
 * to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Lunar New Year Finder",
  slug: "lunar-new-year-finder",
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: ["this-year", "y1954", "y2030", "y2017-dangi", "y2023-leap"],
  minBoxes: 4,
  arrows: 1,
  // The presets set only the year and the calendar, so two sweeps reach every state.
  sweeps: ["this-year", "y2017-dangi"],
});
