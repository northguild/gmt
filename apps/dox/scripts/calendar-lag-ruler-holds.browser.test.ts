import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";

/**
 * The Calendar Lag Ruler keeps its boxes still while the year moves. A sweep over the whole
 * slider, then for every preset the keys and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in
 * both themes, each plate frame, the lanes, the step list and the call frame keep their width and
 * height to within 0.5 px of what they were at the start. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Calendar Lag Ruler",
  slug: "calendar-lag-ruler",
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: ["year-2024", "year-2100", "year-1582", "year-2800", "your-year"],
  minBoxes: 4,
  arrows: 1,
  // A preset only picks a year, so one sweep of the 4,001 years covers every state. At about
  // 25 ms a step that sweep alone is near 100 s, beyond the default limit once pages share a CPU.
  sweeps: ["year-2024"],
  timeout: 600_000,
});
