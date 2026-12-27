import type { Page } from "@playwright/test";
import { JAVANESE_STARTS_PRESETS } from "../src/data/javanese-month-starts-presets";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import { defineSliderHolds } from "./lib/slider-holds";

const SLUG = "javanese-month-starts";

/** The page opened on a preset, as a link carries it. */
const opened = (preset: string): string =>
  `/tools/${SLUG}/?w=${SLUG}&wa=${encodeURIComponent(JSON.stringify({ preset }))}`;

/** A month picked from its row, then a date taken, refused, unreadable and cleared. */
async function monthsAndDates(
  page: Page,
  visit: (label: string, act: () => Promise<unknown>) => Promise<void>,
): Promise<void> {
  const field = page.getByRole("textbox", {
    name: "Announced start, typed by you",
  });
  for (const month of ["Sura", "Besar", "Pasa"]) {
    await visit(`row ${month}`, () =>
      page.getByRole("group", { name: new RegExp(`^${month}(,|$)`) }).click(),
    );
  }
  for (const step of ["Previous year", "Next year"]) {
    await visit(step, () => page.getByRole("button", { name: step }).click());
  }
  /* The date field is on screen only where the preset opens "More options": opening that group
     moves the page down, which is the reader's own doing and no box to hold. */
  const typing = await field.isVisible();
  for (const date of typing
    ? ["2026-02-18", "2026-02-17", "2026-02-30", "2026-0", ""]
    : []) {
    await visit(`announced "${date}"`, () => field.fill(date));
  }
  for (const year of ["", "19", "1800", "1949", "1987", "1959"]) {
    await visit(`year "${year}"`, () =>
      page.getByRole("textbox", { name: "Javanese year" }).fill(year),
    );
  }
}

/*
 * Javanese Month Starts keeps its boxes still while the reader picks a month, types an announced
 * start or changes the year, on every preset.
 */
for (const { id } of JAVANESE_STARTS_PRESETS) {
  describeBoxHolds({
    title: `Javanese Month Starts holds on ${id}`,
    path: opened(id),
    slug: SLUG,
    visits: monthsAndDates,
  });
}

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Javanese Month Starts, year",
  slug: SLUG,
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: JAVANESE_STARTS_PRESETS.map(({ id }) => id),
  minBoxes: 4,
  arrows: 1,
  timeout: 600_000,
});
