import { describeBoxHolds } from "./lib/box-holds";
import { combobox, optionsOf } from "./lib/holds-kit";
import { cutChoices } from "./lib/lane-checks";

/**
 * The Calendrical Arithmetic Bench keeps its boxes still through every preset, operation,
 * overflow, diff-back unit and locale, a cleared start and a cleared amount.
 */
describeBoxHolds({
  title: "Calendrical Arithmetic Bench holds",
  path: "/tools/calendrical-arithmetic-bench/",
  slug: "calendrical-bench",
  async visits(page, visit) {
    expect(await cutChoices(page, "calendrical-bench")).toEqual([]);
    for (const value of await optionsOf(page, "Preset")) {
      if (value === "custom") continue;
      await visit(`preset ${value}`, () =>
        combobox(page, "Preset").selectOption(value),
      );
    }
    for (const label of ["Operation", "Overflow", "Diff back in", "Locale"]) {
      for (const value of await optionsOf(page, label)) {
        await visit(`${label} ${value}`, () =>
          combobox(page, label).selectOption(value),
        );
      }
    }
    await visit("a cleared start", () =>
      page.getByLabel("Start (ISO date)").fill(""),
    );
    await visit("a cleared amount", () =>
      page.getByRole("spinbutton", { name: "Years" }).fill(""),
    );
  },
});
