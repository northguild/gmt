import type { Page } from "@playwright/test";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { type Box, settle } from "./lib/holds-kit";
import { cutChoices } from "./lib/lane-checks";
import { defineSliderHolds, dragSlider, measured } from "./lib/slider-holds";
import { FORTNIGHT_CALENDARS } from "../src/data/fortnight-calendars";
import { FORTNIGHT_PRESETS } from "../src/data/waxing-and-waning-dates-presets";

/**
 * Waxing and Waning Dates keeps its boxes still while the year moves. For every preset, a sweep
 * over the whole year slider and a pointer drag there and back, at 300, 390, 1280 and 1440 px and
 * in both themes, each plate frame, the dial, the readouts and the call frame keep their width and
 * height to within 0.5 px of what they were at the start. The sweep crosses years with and
 * without M03L, so the month select changes its options while the tool holds still. The slider
 * is in the fortnight input set, so the presets run are the ones that open on it; a preset that
 * opens on the ISO input set makes the slider inert, and the last check opens one and expects the
 * fortnight set inert, the ISO set live and the slider gone from the accessibility tree. Before
 * that, the year slider is dragged in each of the four calendars against the first calendar's
 * boxes.
 * Firefox is left to CI.
 */
const FORTNIGHT_IDS = FORTNIGHT_PRESETS.filter(
  (p) => p.input.from === "fortnight",
).map((p) => p.id);
const ISO_ID = FORTNIGHT_PRESETS.find((p) => p.input.from === "iso")!.id;
const GATES = ["frame", "grid", "hold", "codeframe"];
const inertOf = (page: Page, set: string) =>
  page
    .locator(`[data-set="${set}"]`)
    .evaluate((el) => el.hasAttribute("inert"));

defineSliderHolds(distDirOrSkip(), testEngines(), {
  title: "Waxing and Waning Dates",
  slug: "waxing-and-waning-dates",
  // ui-standards-ok: the family's fixed slider-hold options, which differ only in the tool's own names
  wiredMark: true,
  slider: "Year slider",
  noun: "year",
  through: "the years",
  gates: GATES,
  presets: FORTNIGHT_IDS,
  minBoxes: 3,
  arrows: 1,
  sweeps: [FORTNIGHT_IDS[0]!, FORTNIGHT_IDS[2]!],
  after: async (page, _width, expect) => {
    const slider = page.getByRole("slider", { name: "Year slider" });
    expect(await inertOf(page, "iso")).toBe(true);
    expect(await inertOf(page, "fortnight")).toBe(false);
    expect(await slider.count()).toBe(1);
    expect(await cutChoices(page, "waxing-and-waning-dates")).toEqual([]);
    const moved: string[] = [];
    let first: Box[] | undefined;
    for (const { id } of FORTNIGHT_CALENDARS) {
      await page
        .getByRole("combobox", { name: "Calendar", exact: true })
        .selectOption(id);
      await settle(page);
      first ??= await measured(page, GATES);
      await dragSlider(page, expect, slider, {
        id,
        first,
        names: GATES,
        moved,
      });
    }
    expect(moved).toEqual([]);
    await page
      .getByRole("combobox", { name: "Preset", exact: true })
      .selectOption(ISO_ID);
    expect(await inertOf(page, "fortnight")).toBe(true);
    expect(await inertOf(page, "iso")).toBe(false);
    expect(await slider.count()).toBe(0);
  },
});
