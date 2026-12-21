import { describeBoxHolds } from "./lib/box-holds";
import { combobox, optionsOf } from "./lib/holds-kit";

/**
 * The Sunset Day Switch keeps its boxes still, lanes and calls frame included, through every
 * preset, a cleared sunset, a sunset that is no time and each refused moment.
 */
describeBoxHolds({
  title: "Sunset Day Switch holds",
  path: "/tools/sunset-day-switch/",
  slug: "sunset-day-switch",
  gates: ["frame", "grid", "hold", "lanes", "codeframe"],
  async visits(page, visit) {
    for (const value of await optionsOf(page, "Preset")) {
      if (value === "custom") continue;
      await visit(`preset ${value}`, () =>
        combobox(page, "Preset").selectOption(value),
      );
    }
    const sunset = page.getByLabel("Sunset that day, local time");
    const moment = page.getByLabel("Local moment");
    await visit("a cleared sunset", () => sunset.fill(""));
    await visit("a sunset typed", () => sunset.fill("15:53"));
    await visit("a sunset that is no time", () => sunset.fill("25:00"));
    await visit("a sunset in words", () => sunset.fill("sunset"));
    await visit("a moment with no zone", () =>
      moment.fill("2026-12-20T23:00:00"),
    );
    await visit("a moment that is no date", () => moment.fill("not a moment"));
    await visit("an empty moment", () => moment.fill(""));
  },
});
