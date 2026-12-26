import { expect } from "vitest";
import { describeBoxHolds, dragDays } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { FESTIVAL_PRESETS } from "../src/data/one-festival-three-dates-presets";

/**
 * One Festival, Three Dates keeps its boxes still while the year moves: every preset, the year
 * slider by key and by pointer over 1800 to 2200, the year with a day twice, a year off the chart,
 * then text that is no year. The plates, the chart's frame and the calls keep their width and
 * height to within 0.5 px.
 */
describeBoxHolds({
  title: "One Festival, Three Dates holds",
  path: "/tools/one-festival-three-dates/",
  slug: "one-festival-three-dates",
  gates: ["frame", "hold", "drawn", "codeframe"],
  widths: [300, 360, 390, 1440],
  async visits(page, visit) {
    for (const preset of FESTIVAL_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    await visit("Mehergan", () =>
      page
        .getByRole("combobox", { name: "Festival", exact: true })
        .selectOption("mehergan"),
    );
    const slider = page.getByRole("slider", {
      name: "ISO year slider",
      exact: true,
    });
    for (const key of ["Home", "ArrowRight", "End", "ArrowLeft"]) {
      await visit(`year ${key}`, () => slider.press(key));
    }
    await dragDays(page, slider, [0.25, 0.5, 0.84, 0.98, 0.02], visit);
    const year = page.getByRole("textbox", { name: "ISO year", exact: true });
    for (const typed of ["2136", "2300", "abcd"]) {
      await visit(`year ${typed}`, () => year.fill(typed));
    }
    await visit("page to the next calendar", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    await expectNothingCut(page, expect);
  },
});
