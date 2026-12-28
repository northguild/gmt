import { expect } from "vitest";
import { describeBoxHolds, visitEachPreset } from "./lib/box-holds";
import { WINDU_PRESETS } from "../src/data/eight-year-windu-presets";

/**
 * The Eight-Year Windu keeps its boxes still: every preset, the year slider by key and by
 * pointer, a change of count, a windu step either way, a year picked from the months, the three years round the end of Asapon,
 * and text that is no year. The plates keep their places and widths through all of it.
 */
describeBoxHolds({
  title: "The Eight-Year Windu holds",
  path: "/tools/eight-year-windu/",
  slug: "eight-year-windu",
  gates: ["frame", "grid", "hold", "codeframe"],
  stillPlates: true,
  async visits(page, visit) {
    await visitEachPreset(page, visit, WINDU_PRESETS);
    const slider = page.getByRole("slider", {
      name: "Javanese year slider",
      exact: true,
    });
    for (const key of ["Home", "ArrowRight", "End"]) {
      await visit(`year ${key}`, () => slider.press(key));
    }
    await slider.scrollIntoViewIfNeeded();
    const track = await slider.boundingBox();
    if (track === null) throw new Error("the year slider has no box");
    const y = track.y + track.height / 2;
    await page.mouse.move(track.x + 2, y);
    await page.mouse.down();
    for (const at of [0.25, 0.5, 0.75, 0.98, 0.02]) {
      await visit(`year drag ${at}`, () =>
        page.mouse.move(track.x + track.width * at, y),
      );
    }
    await page.mouse.up();
    for (const count of ["Aboge", "Asapon"]) {
      await visit(`the months in ${count}`, () =>
        page.getByRole("radio", { name: count, exact: true }).check(),
      );
    }
    for (const word of ["Next", "Previous"]) {
      await visit(`${word} windu`, () =>
        page
          .getByRole("button", { name: new RegExp(`^${word} windu`) })
          .click(),
      );
    }
    for (const name of ["1980 Ehe", "1986 Jimakir"]) {
      await page.getByLabel("Javanese year", { exact: true }).fill("1979");
      await visit(`the row ${name}`, () =>
        page.getByRole("button", { name, exact: true }).click(),
      );
    }
    for (const year of ["1985", "1986", "1987", ""]) {
      await visit(`year "${year}"`, () =>
        page.getByLabel("Javanese year", { exact: true }).fill(year),
      );
    }
    const sideways = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(sideways, "the page scrolls sideways").toBe(0);
  },
});
