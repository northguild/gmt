import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { WHEELS_PRESETS } from "../src/data/maya-twin-wheels-presets";

// The start of the range has no window and a disabled slider, so it has nothing to hold still.
const PRESET_IDS = [
  ...WHEELS_PRESETS.filter((p) => p.id !== "range-start").map((p) => p.id),
  "custom",
];

/**
 * Maya Twin Wheels keeps its boxes still while the day moves. For every preset, a sweep over the
 * whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in both
 * themes, the plates, the ring, the held lines and the call frame keep their width and height to
 * within 0.5 px of what they were at the start. One sweep of the 13.0.0.0.0 window covers the
 * longest slider, so the other presets run the keys and the drag only. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  slug: "maya-twin-wheels",
  title: "Maya Twin Wheels, day slider",
  wiredMark: true,
  gates: ["frame", "hold", "codeframe"],
  presets: PRESET_IDS,
  minBoxes: 3,
  arrows: 1,
  slider: "Day",
  noun: "day",
  through: "the days",
  sweeps: ["thirteen-baktun"],
  timeout: 900_000,
});
