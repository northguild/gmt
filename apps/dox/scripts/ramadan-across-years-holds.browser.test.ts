import type { Page } from "@playwright/test";
import { RAMADAN_PRESETS } from "../src/data/ramadan-across-years-presets";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import { defineSliderHolds } from "./lib/slider-holds";

const SLUG = "ramadan-across-years";

/** The page opened on a state, as a link carries it. */
const opened = (state: Record<string, string>): string =>
  `/tools/${SLUG}/?w=${SLUG}&wa=${encodeURIComponent(JSON.stringify(state))}`;

type Visit = (label: string, act: () => Promise<unknown>) => Promise<void>;

/** Each year's page from its tab, then a first year typed a key at a time: no box moves. */
async function pagesAndYears(page: Page, visit: Visit): Promise<void> {
  const tabs = page.getByRole("tab");
  for (let i = 0; i < (await tabs.count()); i++) {
    await visit(`page ${i + 1}`, () => tabs.nth(i).click());
  }
  const first = page.getByRole("textbox", { name: "First year (AH)" });
  await first.fill("");
  for (const key of "1624") {
    await visit(`year typed ${key}`, () => first.pressSequentially(key));
  }
  for (const year of ["", "1", "1438", "1625", "1447"]) {
    await visit(`year "${year}"`, () => first.fill(year));
  }
}

/* Ramadan Across Years keeps its boxes still through each year's page and a typed first year. */
for (const { id } of RAMADAN_PRESETS) {
  describeBoxHolds({
    title: `Ramadan Across Years holds on ${id}`,
    path: opened({ preset: id }),
    slug: SLUG,
    visits: pagesAndYears,
  });
}

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Ramadan Across Years, first year",
  slug: SLUG,
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: RAMADAN_PRESETS.map((preset) => preset.id),
  // The two 1447 presets cross the same years; the sweep runs the whole range once per rule.
  sweeps: ["from-1447", "anywhere-1447"],
  minBoxes: 3,
  arrows: 1,
  timeout: 600_000,
});
