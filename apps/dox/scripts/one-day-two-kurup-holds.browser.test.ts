import { expect } from "vitest";
import { describeBoxHolds, dragDays, visitEachPreset } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { TWO_KURUP_PRESETS } from "../src/data/one-day-two-kurup-presets";

/**
 * One Day, Two Kurup keeps its boxes still while the date moves: every preset, then the day slider
 * through a month with a year's turn and through the months where Asapon begins and ends, and text
 * that is no date. The plates and their line, the drawing, the frames and the calls keep their
 * width and height to within 0.5 px, and no node of the drawing is cut.
 */
describeBoxHolds({
  title: "One Day, Two Kurup holds",
  path: "/tools/one-day-two-kurup/",
  slug: "one-day-two-kurup",
  gates: ["frame", "hold", "codeframe"],
  widths: [300, 320, 375, 390, 1280, 1440],
  async visits(page, visit) {
    const date = page.getByLabel("Date", { exact: true });
    const slider = page.getByRole("slider", {
      name: "Day of the month",
      exact: true,
    });
    const cut = () =>
      page
        .getByRole("img", { name: /in both counts/ })
        .locator("span")
        .evaluateAll((nodes) =>
          nodes
            .filter(
              (n) =>
                n.hasAttribute("data-top") ||
                n.hasAttribute("data-under") ||
                n.hasAttribute("data-foot"),
            )
            .filter(
              (n) =>
                n.scrollWidth > n.clientWidth ||
                n.scrollHeight > n.clientHeight,
            )
            .map((n) => n.textContent),
        );
    await visitEachPreset(page, visit, TWO_KURUP_PRESETS);
    for (const month of ["2026-06-17", "1936-03-24", "2052-08-25"]) {
      await visit(month, () => date.fill(month));
      for (const key of ["Home", "ArrowRight", "End"]) {
        await visit(`${month} day ${key}`, () => slider.press(key));
      }
      await dragDays(page, slider, [0.1, 0.4, 0.6, 0.8, 0.95], visit);
      expect(await cut(), `nodes cut in ${month}`).toEqual([]);
    }
    // Jumadilawal and Jumadilakhir, the longest names.
    await visit("the longest names", () => date.fill("2026-11-20"));
    expect(await cut(), "long names").toEqual([]);
    await visit("a refused date", () => date.fill(""));
    await expectNothingCut(page, expect);
  },
});
