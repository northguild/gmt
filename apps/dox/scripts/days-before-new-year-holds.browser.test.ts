import { expect } from "vitest";
import { describeBoxHolds, dragDays } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { DAYS_PRESETS } from "../src/data/days-before-new-year-presets";

/**
 * The Days Before New Year keeps its boxes still while the year moves: every preset, the year
 * slider by key and by pointer over 1800 to 2200, the years round a leap day, then an empty year
 * and text that is no year. The plates, the lanes' frame and the calls keep their width and height
 * to within 0.5 px.
 */
describeBoxHolds({
  title: "The Days Before New Year holds",
  path: "/tools/days-before-new-year/",
  slug: "days-before-new-year",
  gates: ["frame", "grid", "hold", "codeframe"],
  widths: [300, 360, 390, 1440],
  async visits(page, visit) {
    for (const preset of DAYS_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    const year = page.getByRole("textbox", { name: "ISO year", exact: true });
    const slider = page.getByRole("slider", {
      name: "ISO year slider",
      exact: true,
    });
    for (const start of ["2023", "2099"]) {
      await visit(`year ${start}`, () => year.fill(start));
      for (const step of [1, 2]) {
        await visit(`${start} plus ${step}`, () => slider.press("ArrowRight"));
      }
    }
    for (const key of ["Home", "ArrowRight", "End", "ArrowLeft"]) {
      await visit(`year ${key}`, () => slider.press(key));
    }
    await dragDays(page, slider, [0.05, 0.5, 0.84, 0.98, 0.02], visit);
    for (const typed of ["1800", "2300", "", "abcd"]) {
      await visit(`year ${typed || "empty"}`, () => year.fill(typed));
    }
    await visit("page to the next calendar", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    await expectNothingCut(page, expect);
  },
});
