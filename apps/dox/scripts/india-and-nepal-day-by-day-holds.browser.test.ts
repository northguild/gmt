import { expect } from "vitest";
import { describeBoxHolds, dragDays } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { INDIA_NEPAL_PRESETS } from "../src/data/india-and-nepal-day-by-day-presets";

/**
 * India and Nepal, Day by Day keeps its boxes still while the date moves: every preset, the day
 * slider across a stretch where the two differ, the month arrows from a 29-day to a 30-day month,
 * the end of the scan, a predicted year, a date outside the range and text that is no date. The
 * plates, the frame, the drawing, the overview with its pages and the calls keep their width and
 * height to within 0.5 px.
 */
describeBoxHolds({
  title: "India and Nepal, Day by Day holds",
  path: "/tools/india-and-nepal-day-by-day/",
  slug: "india-and-nepal-day-by-day",
  gates: ["frame", "grid", "hold", "codeframe"],
  widths: [300, 375, 390, 1280, 1440],
  async visits(page, visit) {
    await visit("the scan's end", () =>
      page.getByText(/^Read every day from/).waitFor(),
    );
    for (const preset of INDIA_NEPAL_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    const date = page.getByLabel("Date", { exact: true });
    const slider = page.getByRole("slider", {
      name: "Day of the month",
      exact: true,
    });
    // 30 June to 11 July 2026 holds days that differ and days that agree.
    await visit("a 29-day month", () => date.fill("2026-06-27"));
    await slider.press("Home");
    for (let day = 2; day <= 29; day++) {
      await visit(`day ${day}`, () => slider.press("ArrowRight"));
    }
    await dragDays(page, slider, [0.25, 0.5, 0.75, 0.98, 0.02], visit);
    const arrow = (name: string) =>
      page.getByRole("button", { name: new RegExp(`^${name}`) }).first();
    await visit("the 30-day month before", () =>
      arrow("Previous month").click(),
    );
    await visit("the 29-day month again", () => arrow("Next month").click());
    await visit("page to the next year", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    await visit("a year with no length", () => date.fill("2027-10-30"));
    await visit("a predicted day", () => date.fill("2027-04-19"));
    await visit("a date outside the range", () => date.fill("2029-01-01"));
    await visit("a refused date", () => date.fill(""));
    await expectNothingCut(page, expect);
    await date.fill("2025-12-20");
    // Every Day 1 moon stays inside its own number.
    const moons = await page
      .locator("[data-day-threads] [data-moon]")
      .evaluateAll((shapes) =>
        shapes
          .filter((shape) => shape.getClientRects().length > 0)
          .map((shape) => {
            const moon = shape.getBoundingClientRect();
            const node = shape.closest("[data-state]")!.getBoundingClientRect();
            return (
              moon.width <= 8 &&
              moon.left >= node.left &&
              moon.right <= node.right &&
              moon.top >= node.top &&
              moon.bottom <= node.bottom
            );
          }),
      );
    expect(moons.length).toBeGreaterThan(0);
    expect(moons).not.toContain(false);
  },
});
