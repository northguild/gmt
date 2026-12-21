import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { TWIN_PRESETS } from "../src/data/twin-birthdays-finder-presets";

const PRESET_IDS = [...TWIN_PRESETS.map((p) => p.id), "custom"];

/**
 * The Twin Birthdays Finder keeps its boxes still while the year moves. For every preset, a sweep
 * over the whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in
 * both themes, each plate frame, the lanes, the work calendar, the readouts and the call frame
 * keep their width and height to within 0.5 px of what they were at the start. The sweep crosses
 * the last published year into the first computed one and both ends of the range, and years typed
 * past either end read NO SIGNAL without moving a box. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Twin Birthdays Finder, year slider",
  slug: "twin-birthdays-finder",
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "lanes", "hold", "codeframe"],
  presets: PRESET_IDS,
  minBoxes: 3,
  arrows: 1,
  typed: {
    role: "textbox",
    name: "Baháʼí year (BE)",
    values: ["171", "362", "abc", "", "172", "361", "222", "221"],
  },
});
