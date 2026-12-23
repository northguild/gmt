import type { Page } from "@playwright/test";
import type { ExpectStatic } from "vitest";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { defineSliderHolds } from "./lib/slider-holds";
import { boxesOf, compareBoxes, settle } from "./lib/holds-kit";
import { LOSAR_PRESETS } from "../src/data/losar-and-tsagaan-sar-presets";

const PRESET_IDS = [...LOSAR_PRESETS.map((p) => p.id), "custom"];

const GATES = ["frame", "hold", "codeframe"];

/**
 * Chosen years of the window the first preset opens (2015 to 2038): the first and last rows, and
 * years on the same day, a day apart and a month apart.
 */
const CHOSEN = [2015, 2022, 2025, 2026, 2038];

/** The boxes keep their size while another year of the same window is chosen. */
async function holdsThroughChosenYears(
  page: Page,
  width: number,
  expect: ExpectStatic,
): Promise<void> {
  await page
    .getByRole("combobox", { name: "Preset", exact: true })
    .selectOption(LOSAR_PRESETS[0].id);
  await settle(page);
  const boxes = () => boxesOf(page, "losar-and-tsagaan-sar", GATES);
  const first = await boxes();
  const moved: string[] = [];
  for (const year of CHOSEN) {
    await page.getByRole("group", { name: String(year), exact: true }).click();
    await page
      .getByRole("status")
      .filter({ hasText: `In ${year} ` })
      .waitFor({ state: "attached" });
    await settle(page);
    compareBoxes(
      expect,
      first,
      await boxes(),
      `year ${year} at ${width}`,
      moved,
    );
  }
  expect(moved).toEqual([]);
}

/**
 * Losar and Tsagaan Sar keeps its boxes still while the years shown move. For every preset, a
 * pointer drag there and back and the slider's keys, and for two presets a sweep over the whole
 * slider (the first reads the years, the second draws them already read), at 300, 390, 1280 and 1440 px and
 * in both themes, each plate frame, the chart, the month lanes, the readouts and the call frame
 * keep their width and height to within 0.5 px of what they were at the start. The sweep moves the
 * chosen year with the window, across years on the same day, a day apart and a month apart; so
 * does a click on another year's lane.
 * Firefox is left to CI.
 */
defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Losar and Tsagaan Sar, year slider",
  slug: "losar-and-tsagaan-sar",
  // ui-standards-ok: the family's fixed slider-hold options, which differ only in the tool's own names
  wiredMark: true,
  gates: GATES,
  presets: PRESET_IDS,
  // A preset sets only the chosen year, and a sweep from the slider's first year replaces it.
  sweeps: ["same-day", "leap-first"],
  after: holdsThroughChosenYears,
  minBoxes: 3,
  arrows: 1,
  slider: "Year slider",
  noun: "year",
  through: "the years",
});
