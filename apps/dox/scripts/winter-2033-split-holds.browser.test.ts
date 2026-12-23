import type { Page } from "@playwright/test";
import type { ExpectStatic } from "vitest";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { WINTER_PRESETS } from "../src/data/winter-2033-split-presets";

/** The lunar presets disable the slider, so only the date presets are swept. */
const DATE_PRESETS = WINTER_PRESETS.filter((p) => p.state.mode === "date").map(
  (p) => p.id,
);

/** The horizontal ends of the slider and of each lane's track, and where the lanes start. */
const geometry = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector<HTMLElement>(
      '[data-widget="winter-2033-split"]',
    )!;
    const box = (el: Element) => el.getBoundingClientRect();
    const slider = box(root.querySelector('input[type="range"]')!);
    const grid = root.querySelector('[data-gate="grid"]')!;
    return {
      slider: [slider.left, slider.right],
      tracks: [...grid.querySelectorAll("[data-row] > div:last-child")].map(
        (el) => [box(el).left, box(el).right],
      ),
      below: [
        box(grid).top + window.scrollY,
        box(root.querySelector('[data-gate="winter-plates"]')!).top +
          window.scrollY,
      ],
    };
  });

/** The slider runs the width of the lane tracks, and a change of mode moves nothing below. */
async function linesUp(page: Page, width: number, expect: ExpectStatic) {
  await page
    .getByRole("combobox", { name: "Preset", exact: true })
    .selectOption("three-codes");
  const date = await geometry(page);
  expect(date.tracks).toHaveLength(3);
  for (const [left, right] of date.tracks) {
    expect(
      Math.abs(left! - date.slider[0]!),
      `left end at ${width}px`,
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(right! - date.slider[1]!),
      `right end at ${width}px`,
    ).toBeLessThanOrEqual(1);
  }
  await page.getByRole("radio", { name: "From a lunar date" }).check();
  const lunar = await geometry(page);
  lunar.below.forEach((top, i) =>
    expect(
      Math.abs(top - date.below[i]!),
      `box ${i} moved with the mode at ${width}px`,
    ).toBeLessThanOrEqual(0.5),
  );
}

/**
 * Winter 2033 Split keeps its boxes still while the day moves: the controls, the lanes, the
 * plates, the held line and the call frame. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  slug: "winter-2033-split",
  title: "Winter 2033 Split, day slider",
  wiredMark: true,
  gates: [
    "winter-controls",
    "grid",
    "winter-slider",
    "hold",
    "winter-plates",
    "codeframe",
  ],
  presets: DATE_PRESETS,
  minBoxes: 4,
  arrows: 1,
  slider: "Day in the figure",
  noun: "day",
  through: "the days",
  sweeps: ["three-codes"],
  after: linesUp,
});
