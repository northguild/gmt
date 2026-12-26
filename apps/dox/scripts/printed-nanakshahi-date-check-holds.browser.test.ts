import { expect } from "vitest";
import { describeBoxHolds, visitEachPreset } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";
import { PRINTED_PRESETS } from "../src/data/printed-nanakshahi-date-check-presets";

/**
 * The Printed Nanakshahi Date Check keeps its boxes still through every answer: each preset, a
 * cleared ISO date, a day the calendar lacks and a year that is no number. The
 * plate, the answer line, the lanes with their pages and the calls keep their width and height to
 * within 0.5 px.
 */
describeBoxHolds({
  title: "Printed Nanakshahi Date Check holds",
  path: "/tools/printed-nanakshahi-date-check/",
  slug: "printed-nanakshahi-date-check",
  gates: ["frame", "grid", "hold", "codeframe"],
  async visits(page, visit) {
    await visitEachPreset(page, visit, PRINTED_PRESETS);
    const date = page.getByLabel("ISO date on the paper (optional)");
    await visit("a cleared ISO date", () => date.fill(""));
    await visit("a day the calendar lacks", () =>
      page.getByRole("textbox", { name: "Day" }).fill("45"),
    );
    await visit("a year that is no number", () =>
      page.getByRole("textbox", { name: "Nanakshahi year" }).fill("55x"),
    );
    await visit("page to the paper's reading", () =>
      page.getByRole("button", { name: /^Next: / }).click(),
    );
    await expectNothingCut(page, expect);
  },
});
