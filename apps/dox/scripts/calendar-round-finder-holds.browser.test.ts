import { describeBoxHolds } from "./lib/box-holds";
import { combobox, optionsOf } from "./lib/holds-kit";

/**
 * The Calendar Round Finder keeps its boxes still through every preset, a step one Calendar Round
 * earlier twice, and a field cleared and typed again.
 */
describeBoxHolds({
  title: "Calendar Round Finder holds",
  path: "/tools/calendar-round-finder/",
  slug: "calendar-round-finder",
  async visits(page, visit) {
    for (const value of await optionsOf(page, "Preset")) {
      if (value === "custom") continue;
      await visit(`preset ${value}`, () =>
        combobox(page, "Preset").selectOption(value),
      );
    }
    await combobox(page, "Preset").selectOption("long-count-zero-pair");
    for (const turn of ["first", "second"]) {
      await visit(`one Calendar Round earlier, the ${turn} time`, () =>
        page
          .getByRole("button", { name: "One Calendar Round earlier" })
          .click(),
      );
    }
    await visit("a cleared Tzolkʼin number", () =>
      page.getByLabel("Tzolkʼin number").fill(""),
    );
    await visit("a Tzolkʼin number typed again", () =>
      page.getByLabel("Tzolkʼin number").fill("4"),
    );
  },
});
