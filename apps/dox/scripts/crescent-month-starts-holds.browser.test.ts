import type { Page } from "@playwright/test";
import { STARTS_PRESETS } from "../src/data/crescent-month-starts-presets";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import { combobox } from "./lib/holds-kit";
import { defineSliderHolds } from "./lib/slider-holds";

const SLUG = "crescent-month-starts";

/** The page opened on a state, as a link carries it. */
const opened = (state: Record<string, string>): string =>
  `/tools/${SLUG}/?w=${SLUG}&wa=${encodeURIComponent(JSON.stringify(state))}`;

/** A month picked from its lane and a year typed: neither moves a box. */
async function monthsAndYears(
  page: Page,
  visit: (label: string, act: () => Promise<unknown>) => Promise<void>,
): Promise<void> {
  for (const month of ["M01", "M12"]) {
    await visit(`lane ${month}`, () =>
      page.getByRole("group", { name: new RegExp(`^${month},`) }).click(),
    );
  }
  for (const year of ["", "1", "16", "160", "1601", "2000", "1447"]) {
    await visit(`year "${year}"`, () =>
      page.getByRole("textbox", { name: "Year (AH)" }).fill(year),
    );
  }
}

/*
 * Crescent Month Starts keeps its boxes still while the reader picks a month, changes the year or
 * types a value of their own. Switching a source is a choice of what to compare and may change the
 * height, so each set of sources is measured against itself. A cleared year, a year past the Umm
 * al-Qura table, a refused year and a value with no date are among the visits.
 */
for (const { id } of STARTS_PRESETS) {
  describeBoxHolds({
    title: `Crescent Month Starts holds on ${id}`,
    path: opened({ preset: id }),
    slug: SLUG,
    visits: monthsAndYears,
  });
}

describeBoxHolds({
  title: "Crescent Month Starts holds with your own values",
  // Opened with the reader's own source on: its fields are on screen from the first measure.
  path: opened({ shown: "ABCEU" }),
  slug: SLUG,
  async visits(page, visit) {
    const altitude = page.getByRole("textbox", { name: /altitude/i });
    await altitude.fill("");
    for (const key of "91") {
      await visit(`altitude typed ${key}`, () =>
        altitude.pressSequentially(key),
      );
    }
    const latitude = page.getByRole("textbox", { name: /latitude/i });
    for (const value of ["", "9", "91", "3.14"]) {
      await visit(`latitude "${value}"`, () => latitude.fill(value));
    }
    await monthsAndYears(page, visit);
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Crescent Month Starts, year",
  slug: SLUG,
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  // The preset menu changes the sources, so the sweep stays on the opening set.
  presets: [STARTS_PRESETS[0]!.id],
  minBoxes: 4,
  arrows: 1,
  timeout: 600_000,
});
