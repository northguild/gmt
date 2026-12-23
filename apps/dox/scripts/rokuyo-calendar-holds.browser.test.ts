import { distDirOrSkip } from "./dist-dir";
import { testEngines } from "./lib/browser-launch.mjs";
import { describeBoxHolds } from "./lib/box-holds";
import {
  builtSite,
  combobox,
  engineBrowser,
  openPage,
  optionsOf,
  wired,
} from "./lib/holds-kit";

const PATH = "/tools/rokuyo-calendar/";
const SLUG = "rokuyo-calendar";

/**
 * The Rokuyō Calendar keeps its plates, grid and lanes still through a month where the resolutions
 * agree (February 2017), one where all three differ (September 2033), the start of the range
 * (February 1888), every preset and a cleared date (a date field takes no other refused text).
 */
describeBoxHolds({
  title: "Rokuyō Calendar holds",
  path: PATH,
  slug: SLUG,
  async visits(page, visit) {
    const date = page.getByLabel("Date", { exact: true });
    for (const value of ["2017-02-27", "2033-09-23", "1888-02-12"]) {
      await visit(`date ${value}`, () => date.fill(value));
    }
    for (const value of await optionsOf(page, "Preset")) {
      if (value === "custom") continue;
      await visit(`preset ${value}`, () =>
        combobox(page, "Preset").selectOption(value),
      );
    }
    for (let month = 1; month <= 3; month += 1) {
      await visit(`next month ${month}`, () =>
        page.getByRole("button", { name: "Next month" }).click(),
      );
    }
    await combobox(page, "Preset").selectOption("split-2033");
    for (let day = 1; day <= 8; day += 1) {
      await visit(`ArrowRight ${day}`, async () => {
        await page.locator('[role="gridcell"][aria-selected="true"]').focus();
        await page.keyboard.press("ArrowRight");
      });
    }
    await visit("a cleared date", () => date.fill(""));
  },
});

describe.each(testEngines())("Rokuyō Calendar on a phone in %s", (_n, type) => {
  const dist = distDirOrSkip();
  const site = builtSite(dist);
  const engine = engineBrowser(dist, type);

  it("never scrolls sideways and writes each day's characters, keeping the code in its name", async () => {
    const page = await openPage(engine, site, PATH, {
      viewport: { width: 390, height: 844 },
    });
    if (page === undefined) return;
    try {
      await wired(page, SLUG);
      for (const date of ["2017-02-27", "2033-09-23"]) {
        await page.getByLabel("Date", { exact: true }).fill(date);
        const sideways = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(sideways).toBeLessThanOrEqual(0);
        const cell = page.getByRole("gridcell", {
          selected: true,
          name: /senbu 先負|senbu with leap month/,
        });
        const written = cell.getByText("先負").first();
        await expect(written.isVisible()).resolves.toBe(true);
        const code = await cell.getByText("senbu").first().boundingBox();
        expect(code?.width).toBeLessThanOrEqual(1);
      }
    } finally {
      await page.close();
    }
  });
});
