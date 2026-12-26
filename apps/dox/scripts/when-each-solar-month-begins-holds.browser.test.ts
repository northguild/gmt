import { expect } from "vitest";
import { describeBoxHolds, dragDays } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { SOLAR_STARTS_PRESETS } from "../src/data/when-each-solar-month-begins-presets";

/**
 * When Each Solar Month Begins keeps its boxes still while the date moves: every preset, the day
 * slider across all the month starts of April 2026, the month arrows over a 28-day and a 31-day
 * month, a page change, a predicted year and text that is no date. The plates, the frame, the
 * lanes with their pages, the year strip and the calls keep their width and height to within
 * 0.5 px. The year strip's numbers are at least 12 px and none overlaps another.
 */
describeBoxHolds({
  title: "When Each Solar Month Begins holds",
  path: "/tools/when-each-solar-month-begins/",
  slug: "when-each-solar-month-begins",
  gates: ["frame", "grid", "hold", "codeframe"],
  widths: [300, 375, 390, 1280, 1440],
  async visits(page, visit) {
    for (const preset of SOLAR_STARTS_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    const date = page.getByLabel("Date", { exact: true });
    await visit("April 2026", () => date.fill("2026-04-01"));
    const slider = page.getByRole("slider", {
      name: "Day of the month",
      exact: true,
    });
    await slider.press("Home");
    // 14 and 15 April hold every start of the month.
    for (let day = 2; day <= 16; day++) {
      await visit(`day ${day}`, () => slider.press("ArrowRight"));
    }
    await visit("the last day", () => slider.press("End"));
    await dragDays(page, slider, [0.25, 0.5, 0.75, 0.98, 0.02], visit);
    const arrow = (name: string) =>
      page.getByRole("button", { name: new RegExp(`^${name}`) }).first();
    await visit("31 January", () => date.fill("2026-01-31"));
    await visit("February, 28 days", () => arrow("Next month").click());
    await visit("March, 31 days", () => arrow("Next month").click());
    await visit("February again", () => arrow("Previous month").click());
    await visit("page to the next calendar", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    await visit("a predicted year", () => date.fill("2030-06-01"));
    await visit("a calendar with no date", () => date.fill("1943-04-14"));
    await visit("a refused date", () => date.fill(""));
    await expectNothingCut(page, expect);

    await date.fill("2026-04-14");
    // Every "Day 1" mark is as tall as it is wide, in the month lanes and the year strip.
    const discs = await page.evaluate(() =>
      [...document.querySelectorAll('[role="img"][data-shape="disc"]')]
        .map((disc) => disc.getBoundingClientRect())
        .filter((box) => box.width > 0)
        .map((box) => Math.round((box.width - box.height) * 10) / 10),
    );
    expect(discs.length).toBeGreaterThan(5);
    expect(discs.filter((difference) => difference !== 0)).toEqual([]);
    const strip = await page
      .getByRole("group", { name: "Bengali (West Bengal)" })
      .last()
      .locator("..")
      .evaluate((rows) =>
        [...rows.querySelectorAll("[data-under]")]
          // The marks share the second row; the numbers are the ones written in figures.
          .filter((value) => /^\d+$/.test(value.textContent.trim()))
          .map((value) => {
            const box = value.getBoundingClientRect();
            return {
              left: box.left,
              right: box.right,
              top: box.top,
              size: parseFloat(getComputedStyle(value).fontSize),
            };
          }),
      );
    expect(strip).toHaveLength(60);
    expect(Math.min(...strip.map((n) => n.size))).toBeGreaterThanOrEqual(12);
    const overlaps = strip.filter((a, i) =>
      strip.some(
        (b, j) =>
          i !== j &&
          Math.abs(a.top - b.top) < 1 &&
          a.left < b.right - 0.5 &&
          b.left < a.right - 0.5,
      ),
    );
    expect(overlaps, "overlapping numbers in the year strip").toEqual([]);
  },
});
