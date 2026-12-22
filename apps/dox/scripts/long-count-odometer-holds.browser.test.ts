import { describeBoxHolds } from "./lib/box-holds";
import { combobox, optionsOf } from "./lib/holds-kit";

/**
 * The Long Count Odometer keeps its boxes still through every preset, a step up on each place, a
 * step down from the zero count, a step past the end of the range, a refused Long Count and a
 * correlation that is not a number. The drums, the verdict, the plates and the calls frames hold
 * the room of the longest text each can show.
 */
describeBoxHolds({
  title: "Long Count Odometer holds",
  path: "/tools/long-count-odometer/",
  slug: "long-count-odometer",
  gates: ["frame", "hold", "codeframe"],
  async visits(page, visit) {
    const places = ["baktun", "katun", "tun", "winal", "kin"];
    for (const value of await optionsOf(page, "Preset")) {
      if (value === "custom") continue;
      await visit(`preset ${value}`, () =>
        combobox(page, "Preset").selectOption(value),
      );
    }
    await combobox(page, "Preset").selectOption("zero");
    for (const place of places) {
      await visit(`one ${place} up`, () =>
        page.getByRole("button", { name: `+1 ${place}` }).click(),
      );
    }
    await combobox(page, "Preset").selectOption("zero");
    await visit("one kin down from the zero count", () =>
      page.getByRole("button", { name: "\u22121 kin" }).click(),
    );
    await combobox(page, "Preset").selectOption("range-end");
    await visit("one kin up past the end of the range", () =>
      page.getByRole("button", { name: "+1 kin" }).click(),
    );
    await visit("a refused Long Count", () =>
      page.getByRole("textbox", { name: "Long Count" }).fill("9.12.11.18.0"),
    );
    await visit("a Long Count with no day", () =>
      page.getByRole("textbox", { name: "Long Count" }).fill("708.0.0.0.0"),
    );
    await visit("a correlation that is not a number", () =>
      page.getByRole("textbox", { name: "Correlation" }).fill("abc"),
    );
    await visit("a cleared Long Count", () =>
      page.getByRole("textbox", { name: "Long Count" }).fill(""),
    );
  },
});
