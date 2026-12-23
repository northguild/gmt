import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import {
  builtSite,
  combobox,
  engineBrowser,
  openPage,
  wired,
} from "./lib/holds-kit";
import { defineSliderHolds } from "./lib/slider-holds";
import {
  CUSTOM_PRESET_ID,
  FINDER_PRESETS,
} from "../src/data/rokuyo-day-finder-presets";

/**
 * The Rokuyō Day Finder keeps its boxes still: blank, with a name and a day chosen, in the first
 * year, and on text that is no year, every plate frame, the grid, the pages and the call frame
 * keep their width and height; and through a sweep and a drag of the year slider. At phone width
 * the three states of a day stay three different fills.
 */
const PATH = "/tools/rokuyo-day-finder/";
const SLUG = "rokuyo-day-finder";
const GATES = ["frame", "grid", "hold", "codeframe"];

describeBoxHolds({
  title: "Rokuyō Day Finder holds",
  path: PATH,
  slug: SLUG,
  gates: GATES,
  async visits(page, visit) {
    const year = page.getByRole("textbox", { name: "Year" });
    await visit("tomobiki", () =>
      combobox(page, "Day name").selectOption("tomobiki"),
    );
    await visit("2033", () => year.fill("2033"));
    await visit("a day", () =>
      page
        .getByRole("button", { name: /2033-01-/ })
        .first()
        .click(),
    );
    await visit("Sundays", () => combobox(page, "Weekday").selectOption("7"));
    await visit("1888", () => year.fill("1888"));
    await visit("outside", () => year.fill("1500"));
    await visit("refused", () => year.fill("next"));
    await visit("2103", () => year.fill("2103"));
  },
});

defineSliderHolds(distDirOrSkip(), testEngines(), {
  slug: SLUG,
  wiredMark: true,
  gates: GATES,
  presets: [...FINDER_PRESETS.map((p) => p.id), CUSTOM_PRESET_ID],
  minBoxes: 3,
  arrows: 1,
  title: "Rokuyō Day Finder, year slider",
  slider: "Year slider",
  noun: "year",
  through: "the years",
});

describe.each(testEngines())("Rokuyō Day Finder fills in %s", (_name, type) => {
  const dist = distDirOrSkip();
  const site = builtSite(dist);
  const engine = engineBrowser(dist, type);

  it("fills a full day, a part day and an empty one differently at 300 px", async ({
    expect,
  }) => {
    const query =
      "?w=rokuyo-day-finder&wa=" +
      encodeURIComponent(JSON.stringify({ rokuyo: "tomobiki", year: "2033" }));
    const page = await openPage(engine, site, PATH + query, {
      viewport: { width: 300, height: 900 },
    });
    if (page === undefined) return;
    try {
      await wired(page, SLUG);
      const fills = await page.evaluate(() => {
        const fill = (selector: string) => {
          const style = getComputedStyle(document.querySelector(selector)!);
          // A full day is a solid colour and an empty one has no image either.
          return `${style.backgroundImage} ${style.backgroundColor}`;
        };
        return [
          fill('[data-row] [data-face][data-marks="chosen"]'),
          fill('[data-row] [data-face][data-marks="partial"]'),
          fill("[data-row] [data-face]:not([data-marks]):not([data-blank])"),
        ];
      });
      expect(new Set(fills).size).toBe(3);
    } finally {
      await page.close();
    }
  });
});
