import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { EPSILON } from "./lib/holds-kit";
import { defineSliderHolds } from "./lib/slider-holds";

/**
 * The Code B Day Ruler keeps its boxes still while the day moves. For every preset, a sweep over
 * days 1 to 366 and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in both
 * themes, each readout card, hold, the comparison line and both lanes keep their width and height
 * to within 0.5 px of what they were at the start. At 1280 px the two cards' outer edges are the
 * row's edges. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Code B Day Ruler",
  slug: "code-b-day-ruler",
  slider: "Day of year",
  noun: "day",
  through: "the day",
  gates: ["hold", "hero", "drawn"],
  presets: ["after-leap-day", "day-366", "century"],
  minBoxes: 6,
  arrows: 2,
  after: async (page, width, expect) => {
    if (width < 1280) return;
    const edges = await page.evaluate(() => {
      const heroes = [
        ...document.querySelectorAll<HTMLElement>(
          "[data-widget='code-b-day-ruler'] [data-gate~='hero']",
        ),
      ].map((e) => e.getBoundingClientRect());
      const row = document
        .querySelector("[data-widget='code-b-day-ruler'] [data-gate~='hero']")
        ?.parentElement?.getBoundingClientRect();
      return { heroes, row };
    });
    expect(edges.heroes).toHaveLength(2);
    expect(
      Math.abs(edges.heroes[0]!.left - edges.row!.left),
    ).toBeLessThanOrEqual(EPSILON);
    expect(
      Math.abs(edges.heroes[1]!.right - edges.row!.right),
    ).toBeLessThanOrEqual(EPSILON);
  },
});
