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
 * The days a sweep of an 18,980-day window visits. Stepping every day takes one frame each at four
 * widths and two themes, past the job's time limit, and a day differs from the next only in its
 * numbers. These days show every value of each place: every day of the first two years (every
 * Tzolkʼin and Haabʼ place, every kin and winal), the first day of each tun (every tun and katun),
 * either side of each power of ten on the day count, and the last year.
 */
function sweepDays(min: number, max: number): number[] {
  const days = new Set<number>();
  for (let d = min; d <= Math.min(max, min + 730); d++) days.add(d);
  for (let d = min; d <= max; d += 360) days.add(d);
  for (let ten = 10; ten <= max; ten *= 10) days.add(ten - 1).add(ten);
  for (let d = Math.max(min, max - 365); d <= max; d++) days.add(d);
  return [...days].filter((d) => d >= min && d <= max).sort((x, y) => x - y);
}

/**
 * Maya Twin Wheels keeps its boxes still while the day moves. For every preset, a sweep over the
 * whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in both
 * themes, the plates, the ring, the held lines and the call frame keep their width and height to
 * within 0.5 px of what they were at the start. One sweep of the 13.0.0.0.0 window, at the days
 * `sweepDays` picks, covers the longest slider, so the other presets run the keys and the drag
 * only. Firefox is left to CI.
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
  sweepAt: sweepDays,
});
