import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { boxesOf, boxVisitor } from "./lib/holds-kit";
import { cutChoices, cutSentences } from "./lib/lane-checks";
import { defineSliderHolds } from "./lib/slider-holds";

/**
 * Four Moon Days Planner keeps its boxes still while the year and the month move: every preset's
 * slider by sweep, key and drag, typed years across a common year, one with an extra month and one with no date, and
 * the pages through the months. The plates, the reading's frame (which holds the year grid and the
 * pages) and the calls keep their width and height to within 0.5 px.
 */
const SLUG = "four-moon-days-planner";
const GATES = ["frame", "hold", "codeframe"];

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Four Moon Days Planner",
  slug: SLUG,
  slider: "Lunar year slider",
  noun: "year",
  through: "the years and months",
  gates: GATES,
  presets: ["thai-2569", "khmer-2569", "lao-2571"],
  minBoxes: 2,
  arrows: 3,
  wiredMark: true,
  typed: {
    role: "textbox",
    name: "Lunar year",
    // The last two are a year with no date, then the way back.
    values: ["2568", "2569", "2570", "2572", "1", "2569"],
  },
  // The slider's ends are three centuries apart; a month's scan per step is not needed to see them.
  sweeps: ["thai-2569"],
  sweepAt: (min, max) => [min, 2568, 2569, 2570, max],
  after: async (page, _width, expect) => {
    const moved: string[] = [];
    const first = await boxesOf(page, SLUG, GATES);
    const visit = boxVisitor(page, SLUG, GATES, first, moved);
    for (let step = 1; step <= 3; step += 1) {
      await visit(`month step ${step}`, () =>
        page.getByRole("button", { name: /^Next: Month/ }).click(),
      );
    }
    expect(moved).toEqual([]);
    expect(await cutSentences(page, SLUG)).toEqual([]);
    expect(await cutChoices(page, SLUG)).toEqual([]);
  },
});
