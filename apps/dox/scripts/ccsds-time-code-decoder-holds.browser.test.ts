import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { noteMoved, settle } from "./lib/holds-kit";
import { definePresetPairHolds } from "./lib/preset-pair-holds";

/**
 * The CCSDS Time Code Decoder keeps its boxes still. The tool has typed input, digit chips and no drag handle: this reads the built page in a
 * browser. For every preset of each section, at 300 px and at desktop width, each hold and plate
 * row keeps its width and height to within 0.5 px of what it was on the first preset. A second
 * case reads the first load: every hold the server draws keeps its size when the mount fills it.
 * Firefox is left to CI.
 */

definePresetPairHolds(distDirOrSkip(), testEngines(), {
  title: "CCSDS Time Code Decoder",
  slug: "ccsds-time-code-decoder",
  gates: ["hold", "hero", "plates", "frame"],
  codeBox: "CCSDS ASCII time code",
  readyName: /^Code [AB] /,
  instantValue: "year-end-cut",
  presetValue: "leap-2016-b",
  // Each digit chip in turn.
  extra: async (page, first, moved, measure) => {
    for (const digit of [
      "auto",
      ...Array.from({ length: 10 }, (_, i) => `${i}`),
    ]) {
      await page
        .getByRole("radio", { name: digit, exact: true })
        .check({ force: true });
      await settle(page);
      noteMoved(first, await measure(), `digits ${digit}`, moved);
    }
  },
});
