import { describeBoxHolds, visitEachPreset } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { TWO_KURUP_PRESETS } from "../src/data/one-day-two-kurup-presets";
import { expect } from "vitest";

/**
 * One Day, Two Kurup keeps its boxes still while the date moves: every preset, then days either
 * side of each month's start and of the days Asapon begins and ends, the longest month names, a
 * day pressed in the month and text that is no date. The plates, the lines under them, the frames
 * and the calls keep their width and height to within 0.5 px.
 */
describeBoxHolds({
  title: "One Day, Two Kurup holds",
  path: "/tools/one-day-two-kurup/",
  slug: "one-day-two-kurup",
  gates: ["frame", "hold", "codeframe"],
  widths: [300, 320, 375, 390, 1280, 1440],
  async visits(page, visit) {
    const date = page.getByLabel("Day", { exact: true });
    const next = page.getByRole("button", { name: "Next day", exact: true });
    await visitEachPreset(page, visit, TWO_KURUP_PRESETS);
    for (const iso of ["2026-12-10", "1936-03-23", "2052-08-25"]) {
      await visit(iso, () => date.fill(iso));
      await visit(`${iso} next`, () => next.click());
      await visit(`${iso} month on`, () =>
        page.getByRole("button", { name: "Next month", exact: true }).click(),
      );
    }
    // Jumadilawal and Jumadilakhir, the longest names.
    await visit("the longest names", () => date.fill("2026-11-20"));
    await visit("a pressed day", () =>
      page.getByRole("gridcell", { name: /^1 November 2026,/ }).click(),
    );
    await visit("a refused date", () => date.fill(""));
    await expectNothingCut(page, expect);
  },
});
