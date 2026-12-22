import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import {
  TODAY_PRESET,
  WATAT_PRESETS,
} from "../src/data/watat-year-map-presets";

/**
 * Watat Year Map keeps its boxes still while the window moves. For every preset, a sweep over the
 * whole year slider, which steps one row of nineteen years at a time, and a pointer drag there
 * and back, at 300, 390, 1280 and 1440 px and in both themes, each plate frame, the grid, the
 * readouts and the call frame keep their width and height to within 0.5 px of what they were at
 * the start. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Watat Year Map",
  slug: "watat-year-map",
  // ui-standards-ok: the family's fixed slider-hold options, which differ only in the tool's own names
  wiredMark: true,
  slider: "Year slider",
  noun: "row",
  through: "the rows",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: [TODAY_PRESET.id, ...WATAT_PRESETS.map((p) => p.id), "custom"],
  minBoxes: 3,
  arrows: 1,
  // The presets set only the window and the chosen year, so two sweeps reach every state.
  sweeps: [TODAY_PRESET.id, WATAT_PRESETS[0]!.id],
});
