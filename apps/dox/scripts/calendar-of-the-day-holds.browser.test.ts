import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import {
  boxVisitor,
  boxesOf,
  builtSite,
  combobox,
  engineBrowser,
  expectNothingCut,
  openPage,
  optionsOf,
  settle,
} from "./lib/holds-kit";

/**
 * The calendar of the day on /why-gmt keeps its boxes still while the reader picks each calendar
 * in turn and a date no calendar reads, and it never widens the page. The plate and the calls keep
 * their size, and the whole figure keeps its height, so the step buttons do not move either.
 */
const SLUG = "calendar-of-the-day";
const GATES = ["hold", "codeframe"];
const WIDTHS = [320, 390, 768, 1440];

const dist = distDirOrSkip();
const site = builtSite(dist);

describe.each(testEngines())("the calendar of the day in %s", (_name, type) => {
  const engine = engineBrowser(dist, type);

  it.each(WIDTHS)("holds still at %i px", async (width) => {
    const page = await openPage(engine, site, "/why-gmt/", {
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    if (page === undefined) return;
    try {
      const figure = page.locator(`[data-widget="${SLUG}"]`);
      const caption = figure.locator("dt");
      const picker = combobox(page, "Calendar");
      const served = await caption.innerText();
      await figure.scrollIntoViewIfNeeded();
      // The mount writes the reader's own date over the example the server wrote.
      await expect.poll(() => caption.innerText()).not.toBe(served);
      await settle(page);

      const height = async () => (await figure.boundingBox())!.height;
      const first = await boxesOf(page, SLUG, GATES);
      expect(first.length, "boxes measured").toBeGreaterThan(0);
      const tall = await height();
      const moved: string[] = [];
      const visit = boxVisitor(page, SLUG, GATES, first, moved);
      const look = async (label: string, act: () => Promise<unknown>) => {
        await visit(label, act);
        const now = await height();
        if (Math.abs(now - tall) > 0.5)
          moved.push(`${label}: the figure went from ${tall} to ${now}`);
      };
      for (const id of await optionsOf(page, "Calendar")) {
        await look(id, async () => {
          await picker.selectOption(id);
          const name = await picker.locator("option:checked").innerText();
          await expect
            .poll(async () => (await caption.innerText()).toLowerCase())
            .toContain(name.toLowerCase());
        });
      }
      await look("a date before every record", () =>
        figure.getByLabel("Date").fill("1000-01-01"),
      );
      expect(moved).toEqual([]);
      await expectNothingCut(page, expect);
    } finally {
      await page.close();
    }
  });
});
