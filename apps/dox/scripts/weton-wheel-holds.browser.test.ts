import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import { combobox, expectNothingCut } from "./lib/holds-kit";
import { defineSliderHolds } from "./lib/slider-holds";
import { WETON_WHEEL_PRESETS } from "../src/data/weton-wheel-presets";

const SLUG = "weton-wheel";
const PRESET_IDS = [...WETON_WHEEL_PRESETS.map((p) => p.id), "custom"];
const GATES = ["frame", "grid", "hold", "codeframe"];

/**
 * Weton Wheel keeps its boxes still. At 300, 390, 1280 and 1440 px and in both themes, each plate
 * frame, the ring, the month, the returns and the call frame keep their width and height to within
 * 0.5 px through every preset, a change of the kind of start, a refused birth date, a cleared
 * search date and five steps through the returns; the plates also stay where they are, and nothing
 * is cut.
 */
describeBoxHolds({
  title: "Weton Wheel holds",
  path: `/tools/${SLUG}/`,
  slug: SLUG,
  gates: GATES,
  stillPlates: true,
  async visits(page, visit) {
    for (const { id } of WETON_WHEEL_PRESETS) {
      await visit(`preset ${id}`, () =>
        combobox(page, "Preset").selectOption(id),
      );
    }
    await visit("a weekday and pasaran", () =>
      page.getByRole("radio", { name: "A weekday and pasaran" }).check(),
    );
    await visit("another weekday", () =>
      combobox(page, "Weekday").selectOption("3"),
    );
    await visit("another pasaran", () =>
      combobox(page, "Pasaran").selectOption("3"),
    );
    await visit("a birth date", () =>
      page.getByRole("radio", { name: "A birth date" }).check(),
    );
    const birth = page.getByLabel("Date of birth", { exact: true });
    const from = page.getByLabel("Search from", { exact: true });
    await visit("a birth", () => birth.fill("1945-08-17"));
    await visit("after sunset", () =>
      page.getByRole("switch", { name: "Born after sunset" }).click(),
    );
    await visit("no birth date", () => birth.fill(""));
    await visit("a birth again", () => birth.fill("2000-02-29"));
    await visit("no search date", () => from.fill(""));
    await visit("a search date", () => from.fill("2026-06-17"));
    for (let step = 1; step <= 5; step += 1) {
      await visit(`return after, step ${step}`, () =>
        page.getByRole("button", { name: "The return after" }).click(),
      );
    }
    await visit("return before", () =>
      page.getByRole("button", { name: "The return before" }).click(),
    );
    await expectNothingCut(page, expect);
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Weton Wheel, round slider",
  slug: SLUG,
  wiredMark: true,
  gates: GATES,
  presets: PRESET_IDS,
  sweeps: ["next-tuesday-kliwon"],
  minBoxes: 3,
  arrows: 1,
  slider: "Day of the round",
  noun: "day",
  through: "the days",
});
