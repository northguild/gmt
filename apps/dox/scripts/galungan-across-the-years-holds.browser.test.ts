import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import { combobox, expectNothingCut } from "./lib/holds-kit";
import { defineSliderHolds } from "./lib/slider-holds";
import { HOLY_DAY_PRESETS } from "../src/data/galungan-across-the-years-presets";

const SLUG = "galungan-across-the-years";
const PRESET_IDS = [...HOLY_DAY_PRESETS.map((p) => p.id), "custom"];
const GATES = ["frame", "grid", "hold", "codeframe"];

/**
 * Galungan Across the Years keeps its boxes still. At 300, 390, 1280 and 1440 px and in both
 * themes, each plate frame, the calendar of years, the month page and the call frame keep their width
 * and height to within 0.5 px through every preset, a date picked, hovered or stepped to, a year
 * outside the range and a refused year; the plates also stay where they are, and
 * nothing is cut. Firefox is left to CI.
 */
describeBoxHolds({
  title: "Galungan Across the Years holds",
  path: `/tools/${SLUG}/`,
  slug: SLUG,
  gates: GATES,
  stillPlates: true,
  async visits(page, visit) {
    const widget = page.locator(`[data-widget="${SLUG}"]`);
    const year = (text: string) => () =>
      page.getByLabel("First year", { exact: true }).fill(text);

    for (const id of PRESET_IDS.filter((id) => id !== "custom")) {
      await visit(`preset ${id}`, () =>
        combobox(page, "Preset").selectOption(id),
      );
    }
    await visit("two dates from 2025", () =>
      combobox(page, "Preset").selectOption("galungan-2025"),
    );
    const day = (iso: string) =>
      widget.locator(`button[data-date="${iso}"]`).first();
    await visit("a date picked", () => day("2025-11-19").click());
    await visit("a date hovered", () => day("2027-01-13").hover());
    await visit("a year with one date", () =>
      page.getByRole("button", { name: "Next date shown" }).click(),
    );
    await visit("a step back", () =>
      page.getByRole("button", { name: "Previous date shown" }).click(),
    );
    await visit("years outside the range", year("-271823"));
    await visit("the last year", year("275760"));
    await visit("a refused year", year("20x6"));
    await visit("a year again", year("2026"));
    await visit("another day", () => combobox(page, "Wuku").selectOption("30"));
    await visit("another weekday", () =>
      combobox(page, "Day of the week").selectOption("7"),
    );
    await expectNothingCut(page, expect);
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Galungan Across the Years, year slider",
  slug: SLUG,
  wiredMark: true,
  gates: GATES,
  presets: PRESET_IDS,
  sweeps: ["galungan-2025"],
  minBoxes: 3,
  arrows: 1,
  slider: "Year slider",
  noun: "year",
  through: "the years",
});
