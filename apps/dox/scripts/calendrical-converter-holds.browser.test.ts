import { describeBoxHolds } from "./lib/box-holds";
import { combobox, optionsOf } from "./lib/holds-kit";

/**
 * The Calendrical Converter keeps its boxes still through every preset and locale and a cleared
 * date.
 */
describeBoxHolds({
  title: "Calendrical Converter holds",
  path: "/tools/calendrical-converter/",
  slug: "calendrical-converter",
  async visits(page, visit) {
    for (const value of await optionsOf(page, "Preset")) {
      if (value === "custom") continue;
      await visit(`preset ${value}`, () =>
        combobox(page, "Preset").selectOption(value),
      );
    }
    for (const value of await optionsOf(page, "Locale")) {
      await visit(`locale ${value}`, () =>
        combobox(page, "Locale").selectOption(value),
      );
    }
    for (const iso of [
      "2026-07-15",
      "2026-07-20",
      "1985-03-21",
      "2023-03-22",
    ]) {
      await visit(`typed date ${iso}`, () =>
        page.getByLabel("ISO date").fill(iso),
      );
    }
    await visit("a cleared date", () => page.getByLabel("ISO date").fill(""));
  },
});
