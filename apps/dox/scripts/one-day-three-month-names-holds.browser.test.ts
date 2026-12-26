import { expect } from "vitest";
import { describeBoxHolds, dragDays } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { MONTH_NAMES_PRESETS } from "../src/data/one-day-three-month-names-presets";

/**
 * One Day, Three Month Names keeps its boxes still while the date moves: every preset, then the
 * day slider by key and by pointer across the leap month, a page change and text that is no date.
 * The plates, the reading's frame, the lanes with their pages and the calls keep their width and
 * height to within 0.5 px.
 */
describeBoxHolds({
  title: "One Day, Three Month Names holds",
  path: "/tools/one-day-three-month-names/",
  slug: "one-day-three-month-names",
  gates: ["frame", "grid", "hold", "codeframe"],
  widths: [300, 375, 390, 1280, 1440],
  async visits(page, visit) {
    const date = page.getByLabel("Date", { exact: true });
    // The whole date fits between the month arrows, clear of the field's calendar icon.
    const clipped = await date.evaluate(
      (input) => input.scrollWidth > input.clientWidth,
    );
    expect(clipped, "the date is cut in its field").toBe(false);
    expect((await date.boundingBox())!.width).toBeGreaterThanOrEqual(180);
    for (const preset of MONTH_NAMES_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    // The window round 8 June 2026 runs over the leap month and both halves' changes.
    await visit("the leap month", () => date.fill("2026-06-08"));
    const slider = page.getByRole("slider", {
      name: "Day in the window",
      exact: true,
    });
    for (const key of ["Home", "ArrowRight", "End"]) {
      await visit(`day ${key}`, () => slider.press(key));
    }
    // The window's 91 days start on 24 April: 2 May is day 8 and 15 July is day 82.
    await dragDays(
      page,
      slider,
      [8, 20, 35, 50, 65, 82].map((day) => day / 90),
      visit,
    );
    await visit("page to the next way of counting", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    await visit("before the supported years", () => date.fill("1983-04-13"));
    await visit("a refused date", () => date.fill(""));
    await expectNothingCut(page, expect);
    // Side by side, the plates' two values each sit on one line across them.
    if ((page.viewportSize()?.width ?? 0) >= 1280) {
      const tops = await page
        .getByRole("definition")
        .evaluateAll((values) =>
          values.map((value) => Math.round(value.getBoundingClientRect().top)),
        );
      expect(tops, "the plates' values").toHaveLength(6);
      expect([tops[2], tops[4]]).toEqual([tops[0], tops[0]]);
      expect([tops[3], tops[5]]).toEqual([tops[1], tops[1]]);
    }
    const spilled = await page
      .getByRole("tab")
      .evaluateAll((tabs) =>
        tabs
          .filter((tab) => tab.scrollHeight > tab.clientHeight)
          .map((tab) => tab.textContent),
      );
    expect(spilled, "tab names outside their chip").toEqual([]);
  },
});
