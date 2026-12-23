import { expect } from "vitest";
import { describeBoxHolds } from "./lib/box-holds";
import { ANNIVERSARY_PRESETS } from "../src/data/bangla-anniversary-dates-presets";

/**
 * Bangla Anniversary Dates keeps its boxes still through every answer: each preset, the year
 * slider end to end, every value of the two later selects and a year that is no number. The
 * plates, the lanes with their tables and the calls keep their width and height to within
 * 0.5 px.
 */
describeBoxHolds({
  title: "Bangla Anniversary Dates holds",
  path: "/tools/bangla-anniversary-dates/",
  slug: "bangla-anniversary-dates",
  gates: ["frame", "grid", "hold", "codeframe"],
  async visits(page, visit) {
    for (const preset of ANNIVERSARY_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    const slider = page.getByRole("slider", {
      name: "First Bangla year slider",
    });
    for (const key of ["Home", "End"]) {
      await visit(`the year slider at ${key}`, () => slider.press(key));
    }
    for (const value of ["1", "2", "3", "4"]) {
      await visit(`${value} years later`, () =>
        page.getByRole("combobox", { name: "Years later" }).selectOption(value),
      );
    }
    for (const value of ["reject", "constrain"]) {
      await visit(value, () =>
        page
          .getByRole("combobox", { name: "If the day does not exist" })
          .selectOption(value),
      );
    }
    await visit("page to the next rule", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    await visit("a year that is no number", () =>
      page.getByRole("textbox", { name: "First Bangla year" }).fill("14x"),
    );
    const sideways = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(sideways, "the page scrolls sideways").toBe(0);
  },
});
