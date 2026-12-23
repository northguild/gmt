import type { Page } from "@playwright/test";
import type { ExpectStatic } from "vitest";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { compareBoxes, measureSource, settle, type Box } from "./lib/holds-kit";
import { SAME_LUNAR_DAY_PRESETS } from "../src/data/same-lunar-day-presets";

const GATES = ["frame", "grid", "hold", "codeframe"];
const measure = measureSource("same-lunar-day");

const boxes = (page: Page): Promise<Box[]> =>
  page.evaluate(`(${measure})(${JSON.stringify(GATES)})`);

/** The boxes keep their size while the reject switch changes which months have a date. */
async function holdsThroughReject(
  page: Page,
  width: number,
  expect: ExpectStatic,
): Promise<void> {
  const reject = page.getByRole("switch", { name: /^Reject/ });
  await page
    .getByRole("combobox", { name: "Preset", exact: true })
    .selectOption("tibetan-25-2012");
  await settle(page);
  const first = await boxes(page);
  const moved: string[] = [];
  for (const state of ["on", "off"]) {
    await reject.click();
    await settle(page);
    compareBoxes(
      expect,
      first,
      await boxes(page),
      `reject ${state} at ${width}`,
      moved,
    );
  }
  expect(moved).toEqual([]);
}

/**
 * Same Lunar Day Every Month keeps its boxes still while the start moves. For every preset, a
 * sweep over the start's day of the lunar year and a pointer drag there and back, at 300, 390,
 * 1280 and 1440 px and in both themes, each plate frame, the thirteen lanes, the list and the
 * call frames keep their width and height to within 0.5 px of what they were at the start; so
 * does a press of the reject switch. Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Same Lunar Day Every Month",
  slug: "same-lunar-day",
  // ui-standards-ok: the family's fixed slider-hold options, which differ only in the tool's own names
  wiredMark: true,
  slider: "Start, by day of its lunar year",
  noun: "day",
  through: "the start date",
  gates: GATES,
  presets: SAME_LUNAR_DAY_PRESETS.map((p) => p.id),
  minBoxes: 4,
  arrows: 1,
  after: holdsThroughReject,
});
