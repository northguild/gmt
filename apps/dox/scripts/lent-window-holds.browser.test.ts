import type { Page } from "@playwright/test";
import type { ExpectStatic } from "vitest";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { settle } from "./lib/holds-kit";
import { LENT_PRESETS } from "../src/data/lent-window-presets";

type SliderAfter = (
  page: Page,
  width: number,
  expect: ExpectStatic,
) => Promise<void>;

const PRESET_IDS = [...LENT_PRESETS.map((p) => p.id), "custom"];

/**
 * Lent Window Across Years keeps its boxes still while the first year or the chosen year moves.
 * For every preset, a sweep over each slider and a pointer drag there and back, at 300, 390, 1280
 * and 1440 px and in both themes, each plate frame, the lanes, the readouts and the call frame
 * keep their width and height to within 0.5 px of what they were at the start. The first-year
 * sweep crosses windows with and without the extra month. Firefox is left to CI.
 */
const shared = {
  slug: "lent-window-across-years",
  widget: "lent-window",
  // ui-standards-ok: the family's fixed slider-hold options, which differ only in the tool's own names
  wiredMark: true,
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: PRESET_IDS,
  minBoxes: 3,
  arrows: 1,
  noun: "year",
  through: "the years",
};

/** Focus stays on the slider through a key press and the redraw of the lanes it causes. */
const keepsFocus =
  (name: string): SliderAfter =>
  async (page, _width, expect) => {
    const slider = page.getByRole("slider", { name });
    await slider.focus();
    await page.keyboard.press("ArrowLeft");
    await settle(page);
    await page.keyboard.press("ArrowRight");
    await settle(page);
    expect(await slider.evaluate((el) => el === document.activeElement)).toBe(
      true,
    );
  };

defineSliderHolds(distDirOrSkip(), testEngines(), {
  ...shared,
  title: "Lent Window Across Years, first year",
  slider: "Year slider",
  // The three M04 presets share one window, so a full first-year sweep repeats the same states.
  sweeps: ["from-1374", "extra-month"],
  after: keepsFocus("Year slider"),
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  ...shared,
  title: "Lent Window Across Years, chosen year",
  slider: "Chosen year",
  after: keepsFocus("Chosen year"),
});
