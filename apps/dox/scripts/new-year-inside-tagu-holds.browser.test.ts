import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { YEAR_PRESETS } from "../src/data/new-year-inside-tagu-presets";

const PRESET_IDS = [...YEAR_PRESETS.map((p) => p.id), "custom"];

/**
 * New Year Inside Tagu keeps its boxes still while a day or a year moves. For every preset, a
 * sweep over the whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and
 * in both themes, each plate frame, the grid, the readouts and the call frame keep their width and
 * height to within 0.5 px of what they were at the start. The year sweep crosses years whose New
 * Year falls in M01, in M02 and a 385-day year. Firefox is left to CI.
 */
const shared = {
  slug: "new-year-inside-tagu",
  // ui-standards-ok: the family's fixed slider-hold options, which differ only in the tool's own names
  wiredMark: true,
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: PRESET_IDS,
  minBoxes: 3,
  arrows: 1,
};

defineSliderHolds(distDirOrSkip(), testEngines(), {
  ...shared,
  title: "New Year Inside Tagu, day slider",
  slider: "Day slider",
  noun: "day",
  through: "the days",
  typed: {
    role: "spinbutton",
    name: "Day from M01 1",
    values: ["1", "8", "32", "59", "999", "0"],
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  ...shared,
  title: "New Year Inside Tagu, year slider",
  slider: "Year slider",
  noun: "year",
  through: "the years",
});
