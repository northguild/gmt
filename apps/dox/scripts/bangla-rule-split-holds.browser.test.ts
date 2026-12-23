import { expect } from "vitest";
import { describeBoxHolds } from "./lib/box-holds";
import { SPLIT_PRESETS } from "../src/data/bangla-rule-split-presets";

/**
 * Bangla Rule Split keeps its boxes still while either slider moves: every preset, then the day
 * and the year by key and by pointer, then text that is no date. The plates, the reading's frame,
 * the lanes with their pages and the calls keep their width and height to within 0.5 px.
 */
describeBoxHolds({
  title: "Bangla Rule Split holds",
  path: "/tools/bangla-rule-split/",
  slug: "bangla-rule-split",
  gates: ["frame", "grid", "hold", "codeframe"],
  async visits(page, visit) {
    for (const preset of SPLIT_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    for (const name of ["Day", "ISO year slider"]) {
      const slider = page.getByRole("slider", { name, exact: true });
      for (const key of ["Home", "ArrowRight", "End"]) {
        await visit(`${name} ${key}`, () => slider.press(key));
      }
      await slider.scrollIntoViewIfNeeded();
      const track = await slider.boundingBox();
      if (track === null) throw new Error(`${name} has no box`);
      const y = track.y + track.height / 2;
      await page.mouse.move(track.x + 2, y);
      await page.mouse.down();
      for (const at of [0.25, 0.5, 0.75, 0.98, 0.02]) {
        await visit(`${name} drag ${at}`, () =>
          page.mouse.move(track.x + track.width * at, y),
        );
      }
      await page.mouse.up();
    }
    await visit("page to the next rule", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    await visit("a refused date", () =>
      page.getByLabel("ISO date", { exact: true }).fill(""),
    );
    const sideways = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(sideways, "the page scrolls sideways").toBe(0);
  },
});
