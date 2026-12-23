import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { boxesOf, boxVisitor } from "./lib/holds-kit";
import { cutChoices, cutSentences, ticksOffTracks } from "./lib/lane-checks";
import { defineSliderHolds } from "./lib/slider-holds";

/**
 * Buddhist Year Check keeps its boxes still while the day moves: every preset's day slider by
 * sweep, key and drag, typed dates including ones some country has no year for and text that is
 * no date, then the pages through the countries. The plates, the reading's frame (which holds the
 * lanes and the pages) and the calls keep their width and height to within 0.5 px.
 */
const SLUG = "buddhist-year-check";
const GATES = ["frame", "hold", "codeframe"];

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Buddhist Year Check",
  slug: SLUG,
  slider: "Day slider",
  noun: "day",
  through: "the days and countries",
  gates: GATES,
  presets: ["january-2026", "april-2026", "may-2025", "june-2026"],
  minBoxes: 2,
  arrows: 3,
  wiredMark: true,
  typed: {
    role: "textbox",
    name: "Date (ISO)",
    values: ["2024-04-16", "1990-06-15", "1950-06-15", "x", "2026-01-15"],
  },
  // A sweep of one year reaches every change of number.
  sweeps: ["january-2026"],
  after: async (page, _width, expect) => {
    const moved: string[] = [];
    const first = await boxesOf(page, SLUG, GATES);
    const visit = boxVisitor(page, SLUG, GATES, first, moved);
    for (let step = 1; step <= 3; step += 1) {
      await visit(`country step ${step}`, () =>
        page.getByRole("button", { name: /^Next: / }).click(),
      );
    }
    expect(moved).toEqual([]);
    // The typed dates end on one in 2026: the scale is on that year's tracks, no sentence is cut.
    expect(
      await ticksOffTracks(page, SLUG, "2026-01-01", "2026-12-31"),
    ).toEqual([]);
    expect(await cutSentences(page, SLUG)).toEqual([]);
    expect(await cutChoices(page, SLUG)).toEqual([]);
  },
});
