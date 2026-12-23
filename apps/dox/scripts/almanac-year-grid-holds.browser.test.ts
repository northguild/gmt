import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { YEAR_GRID_PRESETS } from "../src/data/almanac-year-grid-presets";

/**
 * Almanac Year Grid keeps its boxes still while the year and the chosen number move. For every
 * preset, a sweep over each slider and a pointer drag there and back, at 300, 390, 1280 and
 * 1440 px and in both themes, the grid, the plate frames, the lines and the call frame keep their
 * width and height to within 0.5 px of what they were at the start. The year sweep crosses years
 * of 12 and of 13 months. Firefox is left to CI.
 */
for (const { slider, noun, through, arrows } of [
  { slider: "Year slider", noun: "year", through: "the years", arrows: 2 },
  {
    slider: "Printed day number",
    noun: "number",
    through: "the numbers",
    arrows: 1,
  },
]) {
  defineSliderHolds(distDirOrSkip(), testEngines(), {
    title: `Almanac Year Grid, ${noun}`,
    slug: "almanac-year-grid",
    wiredMark: true,
    slider,
    noun,
    through,
    gates: ["frame", "hold", "codeframe"],
    presets: YEAR_GRID_PRESETS.map((p) => p.id),
    minBoxes: 4,
    arrows,
    timeout: 600_000,
  });
}
