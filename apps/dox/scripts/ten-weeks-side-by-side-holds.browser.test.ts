import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import { combobox, expectNothingCut } from "./lib/holds-kit";
import { defineSliderHolds } from "./lib/slider-holds";
import { TEN_WEEKS_PRESETS } from "../src/data/ten-weeks-side-by-side-presets";

const SLUG = "ten-weeks-side-by-side";
const PRESET_IDS = [...TEN_WEEKS_PRESETS.map((p) => p.id), "custom"];
const GATES = ["frame", "grid", "hold", "codeframe"];

/**
 * Ten Weeks Side by Side keeps its boxes still. At 300, 390, 1280 and 1440 px and in both themes,
 * each plate frame, the grid of two weeks and the call frame keep their width and height to within
 * 0.5 px through every preset, a day picked, hovered or stepped to and a refused date, and nothing
 * is cut.
 */
describeBoxHolds({
  title: "Ten Weeks Side by Side holds",
  path: `/tools/${SLUG}/`,
  slug: SLUG,
  gates: GATES,
  async visits(page, visit) {
    const widget = page.locator(`[data-widget="${SLUG}"]`);
    for (const id of PRESET_IDS.filter((id) => id !== "custom")) {
      await visit(`preset ${id}`, () =>
        combobox(page, "Preset").selectOption(id),
      );
    }
    const day = (iso: string) => widget.locator(`button[data-date="${iso}"]`);
    await visit("three days held", () =>
      combobox(page, "Preset").selectOption("three-days-held"),
    );
    await visit("a day picked", () => day("2026-06-20").click());
    await visit("a day hovered", () => day("2026-06-09").hover());
    await visit("a step past the two weeks", () =>
      page.getByRole("button", { name: "Next day" }).click(),
    );
    await visit("a step back", () =>
      page.getByRole("button", { name: "Previous day" }).click(),
    );
    await visit("a refused date", () =>
      page.getByLabel("Date", { exact: true }).fill(""),
    );
    await visit("a date again", () =>
      page.getByLabel("Date", { exact: true }).fill("2000-02-29"),
    );
    await expectNothingCut(page, expect);
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Ten Weeks Side by Side, day slider",
  slug: SLUG,
  wiredMark: true,
  gates: GATES,
  presets: PRESET_IDS,
  sweeps: ["three-days-held"],
  minBoxes: 3,
  arrows: 1,
  slider: "Day in the two weeks",
  noun: "day",
  through: "the two weeks",
});
