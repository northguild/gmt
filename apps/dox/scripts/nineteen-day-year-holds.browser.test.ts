import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { YEAR_PRESETS } from "../src/data/nineteen-day-year-presets";

const PRESET_IDS = [...YEAR_PRESETS.map((p) => p.id), "custom"];

/**
 * The Nineteen-Day Year keeps its boxes still while a day or a year moves. For every preset, a
 * sweep over the whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and
 * in both themes, each plate frame, the grid, the readouts and the call frame keep their width and
 * height to within 0.5 px of what they were at the start. The year sweep crosses the last
 * published year into the first computed one, and years with four and with five extra days.
 * Firefox is left to CI.
 */
const shared = {
  slug: "nineteen-day-year",
  wiredMark: true,
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: PRESET_IDS,
  minBoxes: 3,
  arrows: 1,
};

defineSliderHolds(distDirOrSkip(), testEngines(), {
  ...shared,
  title: "Nineteen-Day Year, day slider",
  slider: "Day slider",
  noun: "day",
  through: "the days",
  typed: {
    role: "spinbutton",
    name: "Day of the year",
    values: ["1", "200", "343", "999", "0", "365"],
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  ...shared,
  title: "Nineteen-Day Year, year slider",
  slider: "Year slider",
  noun: "year",
  through: "the years",
});
