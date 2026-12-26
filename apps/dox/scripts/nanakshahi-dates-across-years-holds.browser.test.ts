import { expect } from "vitest";
import { describeBoxHolds, visitAnniversary } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { ANNIVERSARY_PRESETS } from "../src/data/nanakshahi-dates-across-years-presets";

/**
 * Nanakshahi Dates Across Years keeps its boxes still through every answer: each preset, the
 * year slider end to end, every value of the two later selects and a year that is no number.
 * The plates, the eight-year chart and the calls keep their width and height to within 0.5 px,
 * and every weekday's name is drawn in full.
 */
describeBoxHolds({
  title: "Nanakshahi Dates Across Years holds",
  path: "/tools/nanakshahi-dates-across-years/",
  slug: "nanakshahi-dates-across-years",
  gates: ["frame", "grid", "hold", "codeframe"],
  async visits(page, visit) {
    await visitAnniversary(page, visit, {
      presets: ANNIVERSARY_PRESETS,
      yearSlider: "First Nanakshahi year slider",
    });
    await visit("a year that is no number", () =>
      page.getByRole("textbox", { name: "First Nanakshahi year" }).fill("55x"),
    );
    await expectNothingCut(page, expect);
  },
});
