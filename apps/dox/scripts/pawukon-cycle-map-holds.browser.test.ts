import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import { combobox, expectNothingCut } from "./lib/holds-kit";
import { defineSliderHolds } from "./lib/slider-holds";
import { CYCLE_MAP_PRESETS } from "../src/data/pawukon-cycle-map-presets";

const SLUG = "pawukon-cycle-map";
const PRESET_IDS = [...CYCLE_MAP_PRESETS.map((p) => p.id), "custom"];
const GATES = ["frame", "grid", "hold", "codeframe"];

/**
 * The Pawukon Cycle Map keeps its boxes still. At 300, 390, 1280 and 1440 px and in both themes,
 * each plate frame, the picture, the held lines and the call frame keep their width and height to
 * within 0.5 px through every preset (one of them with no matching day), a cleared date, the match
 * buttons and the week day menus; the plates also stay where they are, and nothing is cut.
 * Firefox is left to CI.
 */
describeBoxHolds({
  title: "Pawukon Cycle Map holds",
  path: `/tools/${SLUG}/`,
  slug: SLUG,
  gates: GATES,
  stillPlates: true,
  async visits(page, visit) {
    for (const id of PRESET_IDS.filter((id) => id !== "custom")) {
      await visit(`preset ${id}`, () =>
        combobox(page, "Preset").selectOption(id),
      );
    }
    await visit("a cleared date", () =>
      page.getByLabel("Date", { exact: true }).fill(""),
    );
    await visit("a date again", () =>
      page.getByLabel("Date", { exact: true }).fill("2026-06-17"),
    );
    await visit("no second week day", () =>
      combobox(page, "And a day of another").selectOption(""),
    );
    await visit("no week day", () =>
      combobox(page, "A day of one week").selectOption(""),
    );
    await visit("Luang", () =>
      combobox(page, "A day of one week").selectOption("ekawara:1"),
    );
    await visit("next match", () =>
      page.getByRole("button", { name: "Next match" }).click(),
    );
    await visit("previous match", () =>
      page.getByRole("button", { name: "Previous match" }).click(),
    );
    await expectNothingCut(page, expect);
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Pawukon Cycle Map, day slider",
  slug: SLUG,
  wiredMark: true,
  gates: GATES,
  presets: PRESET_IDS,
  sweeps: ["kajeng-kliwon"],
  minBoxes: 3,
  arrows: 1,
  slider: "Day of the cycle",
  noun: "day",
  through: "the days",
});
