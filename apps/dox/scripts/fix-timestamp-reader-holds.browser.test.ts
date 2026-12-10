import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { definePresetPairHolds } from "./lib/preset-pair-holds";

/**
 * The FIX Timestamp Reader keeps its boxes still. The tool has typed input: this reads the built page in a
 * browser. For every preset of each section, at 300 px and at desktop width, each hold and plate
 * row keeps its width and height to within 0.5 px of what it was on the first preset. A second
 * case reads the first load: every hold the server draws keeps its size when the mount fills it.
 * Firefox is left to CI.
 */

definePresetPairHolds(distDirOrSkip(), testEngines(), {
  title: "FIX Timestamp Reader",
  slug: "fix-timestamp-reader",
  gates: ["hold", "hero", "plates", "frame"],
  codeBox: "UTCTimestamp",
  readyName: /^FIX timestamp/,
  instantValue: "near-midnight",
  presetValue: "milliseconds",
});
