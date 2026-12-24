import { expect } from "vitest";
import { describeBoxHolds } from "./lib/box-holds";
import { PRINTED_PRESETS } from "../src/data/printed-bangla-date-check-presets";

/**
 * The Printed Bangla Date Check keeps its boxes still through every answer: each preset, a cleared
 * ISO date, a day no rule has and a year that is no number. The plates, the answer
 * line, the lanes with their pages and the calls keep their width and height to within 0.5 px.
 */
describeBoxHolds({
  title: "Printed Bangla Date Check holds",
  path: "/tools/printed-bangla-date-check/",
  slug: "printed-bangla-date-check",
  gates: ["frame", "grid", "hold", "codeframe"],
  async visits(page, visit) {
    for (const preset of PRINTED_PRESETS) {
      await visit(preset.id, () =>
        page
          .getByRole("combobox", { name: "Preset", exact: true })
          .selectOption(preset.id),
      );
    }
    const date = page.getByLabel("ISO date on the paper (optional)");
    await visit("a cleared ISO date", () => date.fill(""));
    await visit("a day no rule has", () =>
      page.getByRole("textbox", { name: "Day" }).fill("32"),
    );
    await visit("a year that is no number", () =>
      page.getByRole("textbox", { name: "Bangla year" }).fill("14x"),
    );
    await visit("page to the next rule", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    const sideways = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(sideways, "the page scrolls sideways").toBe(0);
  },
});
