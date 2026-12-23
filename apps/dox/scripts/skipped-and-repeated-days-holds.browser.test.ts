import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { SKIP_PRESETS } from "../src/data/skipped-and-repeated-days-presets";

/**
 * Skipped and Repeated Days keeps its boxes still while the civil day moves. For every preset, a
 * sweep over the whole day slider and a pointer drag there and back, at 300, 390, 1280 and
 * 1440 px and in both themes, each plate frame, the summary line, the drawing, the slider and the
 * call frame keep their width and height to within 0.5 px of what they were at the start. The
 * sweep crosses left out and doubled numbers, so the plates change from "printed once" to
 * "first of two" while the tool holds still. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Skipped and Repeated Days",
  slug: "skipped-and-repeated-days",
  // ui-standards-ok: the family's fixed slider-hold options, which differ only in the tool's own names
  wiredMark: true,
  slider: "Day of the month, by count",
  noun: "day",
  through: "the days",
  gates: ["frame", "hold", "codeframe"],
  presets: SKIP_PRESETS.map((p) => p.id),
  minBoxes: 4,
  arrows: 1,
});
