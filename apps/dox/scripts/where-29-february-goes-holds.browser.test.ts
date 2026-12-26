import { expect } from "vitest";
import { describeBoxHolds, visitEachPreset } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { LEAP_PRESETS } from "../src/data/where-29-february-goes-presets";

/**
 * Where 29 February Goes keeps its boxes still through every answer: each preset, the year slider
 * end to end and across the common year 2100, every calendar's page and text that is no year. The
 * answer line, the reading's frame, the lanes with their pages and the calls keep their width and
 * height to within 0.5 px.
 */
describeBoxHolds({
  title: "Where 29 February Goes holds",
  path: "/tools/where-29-february-goes/",
  slug: "where-29-february-goes",
  gates: ["frame", "grid", "hold", "codeframe"],
  async visits(page, visit) {
    await visitEachPreset(page, visit, LEAP_PRESETS);
    const slider = page.getByRole("slider", { name: "Year slider" });
    for (const key of ["Home", "ArrowRight", "End"]) {
      await visit(`the year slider at ${key}`, () => slider.press(key));
    }
    const year = page.getByRole("textbox", { name: "Year", exact: true });
    for (const value of ["2096", "2100", "2104", "1896", "2400"]) {
      await visit(`the year ${value}`, () => year.fill(value));
    }
    const next = page.getByRole("button", { name: /^Next: / });
    for (let at = 1; (await next.isEnabled()) && at < 20; at += 1) {
      await visit(`page ${at + 1}`, () => next.click());
    }
    await visit("a year that is no number", () => year.fill("14x"));
    await expectNothingCut(page, expect);
    const sideways = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(sideways, "the page scrolls sideways").toBe(0);
  },
});
