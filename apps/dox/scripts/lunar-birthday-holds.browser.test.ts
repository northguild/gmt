import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { cutChoices } from "./lib/lane-checks";
import { defineSliderHolds } from "./lib/slider-holds";

/**
 * The Lunar Birthday keeps its boxes still while the first year moves. For every preset, a sweep
 * over the whole slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and in
 * both themes, each plate frame, the year table and the calls keep their width and height to
 * within 0.5 px of what they were at the start. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Lunar Birthday",
  slug: "lunar-birthday",
  wiredMark: true,
  slider: "First year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "codeframe"],
  presets: [
    "leap-fourth",
    "leap-second",
    "day-thirty",
    "dangi-leap",
    "common",
    "vietnamese-leap",
  ],
  minBoxes: 3,
  arrows: 1,
  after: async (page, _width, expect) => {
    expect(await cutChoices(page, "lunar-birthday")).toEqual([]);

    // Pressing each calendar chip in turn leaves the width of every gated box where it was.
    const widths = async () =>
      page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLElement>(
            "[data-widget='lunar-birthday'] [data-gate]",
          ),
        ].map((e) => e.getBoundingClientRect().width),
      );
    const before = await widths();
    for (const name of ["dangi", "vietnamese", "chinese"]) {
      await page.getByRole("radio", { name }).check({ force: true });
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => done(null))),
      );
      const now = await widths();
      expect(now.length, `boxes on ${name}`).toBe(before.length);
      now.forEach((w, i) =>
        expect(
          Math.abs(w - before[i]!),
          `${name} box ${i}`,
        ).toBeLessThanOrEqual(0.5),
      );
    }
  },
});
