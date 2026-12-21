import { describeBoxHolds } from "./lib/box-holds";
import { combobox, optionsOf } from "./lib/holds-kit";

/** The smallest a day may be: the house target, at every width from 300 px. */
const SMALLEST_DAY = { width: 36, height: 48 };

/**
 * The Lunar Wall Calendar keeps its boxes still through every preset, 24 months by button and by
 * key, a click on every day of a month, a held Right across a month's end, the Chinese date
 * switched on and off, and a cleared date.
 */
describeBoxHolds({
  title: "Lunar Wall Calendar holds",
  path: "/tools/lunar-wall-calendar/",
  slug: "lunar-wall-calendar",
  async visits(page, visit) {
    const selected = page.getByRole("gridcell", { selected: true });
    const sizes = await page
      .locator('[role="gridcell"][data-date]')
      .evaluateAll((cells) =>
        cells
          .map((c) => c.getBoundingClientRect())
          .map((r) => [r.width, r.height]),
      );
    expect(sizes.length).toBeGreaterThan(27);
    for (const [width, height] of sizes) {
      expect(width).toBeGreaterThanOrEqual(SMALLEST_DAY.width);
      expect(height).toBeGreaterThanOrEqual(SMALLEST_DAY.height);
    }
    const compare = page.getByRole("switch", { name: /^Also show the/ });
    for (const value of await optionsOf(page, "Preset")) {
      if (value === "custom") continue;
      await visit(`preset ${value}`, () =>
        combobox(page, "Preset").selectOption(value),
      );
    }
    await visit("the Chinese date on", () => compare.check());
    for (let month = 1; month <= 24; month += 1) {
      await visit(`next month ${month}`, () =>
        page.getByRole("button", { name: "Next month" }).click(),
      );
    }
    for (let month = 1; month <= 24; month += 1) {
      await visit(`previous month ${month}`, () =>
        page.getByRole("button", { name: "Previous month" }).click(),
      );
    }
    await visit("the Chinese date off", () => compare.uncheck());
    for (let month = 1; month <= 24; month += 1) {
      await visit(`PageDown ${month}`, async () => {
        await selected.focus();
        await page.keyboard.press("PageDown");
      });
    }
    await combobox(page, "Preset").selectOption("march-1985");
    const days = await page
      .getByRole("gridcell", { name: /^\d+ / })
      .evaluateAll((cells) => cells.map((c) => c.getAttribute("data-date")));
    for (const date of days) {
      await visit(`click ${date}`, () =>
        page.locator(`[role="gridcell"][data-date="${date}"]`).click(),
      );
    }
    await visit("Right across the end of a month", async () => {
      await page.getByLabel("Date", { exact: true }).fill("2030-02-27");
      await page.locator('[role="gridcell"][aria-selected="true"]').focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
    });
    await visit("a cleared date", () =>
      page.getByLabel("Date", { exact: true }).fill(""),
    );
  },
});
