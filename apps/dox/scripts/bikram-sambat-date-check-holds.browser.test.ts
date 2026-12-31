import { expect } from "vitest";
import { describeBoxHolds } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { BIKRAM_PRESETS } from "../src/data/bikram-sambat-date-check-presets";
import { COURT_DATED_MONTHS } from "../src/data/nepal-evidence";

/**
 * The Bikram Sambat Date Check keeps its boxes still through every answer: each preset, the year
 * stepped across every band (2081 has 366 days), an ISO date the calendar does not hold, a day no
 * month has, a year that is no number and a second date. The plates, the lines, the year grid, the
 * lanes with their pages and the calls keep their width and height to within 0.5 px. Every bar of
 * the partly confirmed page shows its count. Every link to a source in the tool is 24 px tall, the ones in the
 * closed list of published starts too, which the axe gate never opens (WCAG 2.2 SC 2.5.8).
 */
describeBoxHolds({
  title: "Bikram Sambat Date Check holds",
  path: "/tools/bikram-sambat-date-check/",
  slug: "bikram-sambat-date-check",
  gates: ["frame", "grid", "hold", "codeframe"],
  widths: [300, 375, 390, 1280, 1440],
  async visits(page, visit) {
    for (const preset of BIKRAM_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    const year = page.getByRole("textbox", { name: "Bikram Sambat year" });
    for (const value of [
      "2009",
      "2079",
      "2080",
      "2081",
      "2082",
      "2083",
      "2084",
    ]) {
      await visit(`year ${value}`, () => year.fill(value));
    }
    await visit("a year that is no number", () => year.fill("20x"));
    await visit("a day no month has", async () => {
      await year.fill("2083");
      await page.getByRole("textbox", { name: "Day" }).fill("32");
    });
    const date = page.getByLabel("ISO date", { exact: true });
    await visit("a date outside the calendar", () => date.fill("1900-01-01"));
    await visit("a cleared ISO date", () => date.fill(""));
    const until = page.getByLabel("Years up to this ISO date (optional)");
    await visit("a second date", () => until.fill("2040-01-01"));
    await expectNothingCut(page, expect);
    // The cleared ISO date emptied the day too, and the lanes turn only to the year of a full date.
    await year.fill("2079");
    await page.getByRole("textbox", { name: "Day" }).fill("1");
    const counts = COURT_DATED_MONTHS.map((d) => `${d.months} of 120`);
    for (const count of new Set(counts)) {
      const shown = page.getByText(count, { exact: true });
      expect(await shown.count(), count).toBe(
        counts.filter((c) => c === count).length,
      );
      for (const label of await shown.all()) {
        // The labels take no pointer, so what is on show is read from the boxes that hold them.
        const cut = await label.evaluate((node) => {
          const box = node.getBoundingClientRect();
          if (box.width === 0) return true;
          for (let at = node.parentElement; at; at = at.parentElement) {
            if (getComputedStyle(at).overflow === "visible") continue;
            const edge = at.getBoundingClientRect();
            if (
              box.left < edge.left - 0.5 ||
              box.right > edge.right + 0.5 ||
              box.top < edge.top - 0.5 ||
              box.bottom > edge.bottom + 0.5
            ) {
              return true;
            }
          }
          return false;
        });
        expect(await label.isVisible(), count).toBe(true);
        expect(cut, `${count} is on show`).toBe(false);
      }
    }
    await year.fill("2081");
    const widget = page.locator('[data-widget="bikram-sambat-date-check"]');
    const starts = page.getByRole("button", {
      name: "Months that start a day from the rule",
    });
    await starts.click();
    for (const name of [/^(Public holidays|Almanac)/, /^Decision \d+$/]) {
      const links = widget.getByRole("link", { name });
      expect(await links.count(), String(name)).toBeGreaterThan(0);
      for (const link of await links.all()) {
        const box = await link.boundingBox();
        expect(box?.height, await link.innerText()).toBeGreaterThanOrEqual(24);
      }
    }
    await starts.click();
  },
});
