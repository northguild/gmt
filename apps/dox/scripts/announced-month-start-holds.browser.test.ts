import type { Page } from "@playwright/test";
import { ANNOUNCED_PRESETS } from "../src/data/announced-month-start-presets";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import { defineSliderHolds } from "./lib/slider-holds";

const SLUG = "announced-month-start";

/** The page opened on a state, as a link carries it. */
const opened = (state: Record<string, string>): string =>
  `/tools/${SLUG}/?w=${SLUG}&wa=${encodeURIComponent(JSON.stringify(state))}`;

type Visit = (label: string, act: () => Promise<unknown>) => Promise<void>;

/** Each day of the strip, then a date typed a key at a time: no box moves. */
async function daysAndDates(page: Page, visit: Visit): Promise<void> {
  const days = page
    .getByRole("group", { name: "Days round the computed start" })
    .getByRole("radio");
  for (let i = 0; i < (await days.count()); i++) {
    await visit(`day ${i + 1}`, () => days.nth(i).check({ force: true }));
  }
  const announced = page.getByRole("textbox", {
    name: "Announced first day",
    exact: true,
  });
  await announced.fill("");
  for (const key of "2022-05-02") {
    await visit(`date typed ${key}`, () => announced.pressSequentially(key));
  }
  for (const value of ["2022-02-30", "2022-03-01", "2023-01-01", ""]) {
    await visit(`date "${value}"`, () => announced.fill(value));
  }
  for (const year of ["", "1", "1437", "1438", "1631", "1443"]) {
    await visit(`year "${year}"`, () =>
      page.getByRole("textbox", { name: "Year (AH)" }).fill(year),
    );
  }
}

/*
 * Announced Month Start keeps its boxes still while the reader picks a day, types a date or changes
 * the year. The second date field is a choice and may change the height, so it is measured open and
 * shut apart: a preset with the month before has it open.
 */
for (const { id } of ANNOUNCED_PRESETS) {
  describeBoxHolds({
    title: `Announced Month Start holds on ${id}`,
    path: opened({ preset: id }),
    slug: SLUG,
    visits: daysAndDates,
  });
}

describeBoxHolds({
  title: "Announced Month Start holds while the month before is typed",
  path: opened({ preset: "two-months" }),
  slug: SLUG,
  async visits(page, visit) {
    const before = page.getByRole("textbox", {
      name: "Announced first day of the month before",
    });
    await before.fill("");
    for (const key of "2022-05-02") {
      await visit(`month before typed ${key}`, () =>
        before.pressSequentially(key),
      );
    }
    await visit("month before refused", () => before.fill("2022-01-01"));
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Announced Month Start, year",
  slug: SLUG,
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: ["frame", "grid", "hold", "codeframe"],
  presets: [ANNOUNCED_PRESETS[0]!.id],
  minBoxes: 4,
  arrows: 1,
  timeout: 600_000,
});
