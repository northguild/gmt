import type { Page } from "@playwright/test";
import { DECKS } from "../src/slides/decks";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { builtSite, engineBrowser, openPage, settle } from "./lib/holds-kit";

/**
 * The page's scroll lock, which the root's `overflow-y: scroll` (gmt-controls.css, the scrollbar)
 * must not break: while search or the mobile menu is open, wheeling over the page leaves it
 * where it was, and a page with no bar (/dox, a deck) keeps its width. And the thin scrollbar of
 * the chat transcript is free to drag: the rail's resize handle beside it reaches into the rail,
 * not over the bar.
 */

const dist = distDirOrSkip();
const ENGINES = testEngines();
const site = builtSite(dist);

const scrollTop = (page: Page) => page.evaluate(() => Math.round(scrollY));

/** Wheels `steps` times 100px down over the point, then waits for the scroll to end. */
async function wheel(page: Page, x: number, y: number, steps: number) {
  await page.mouse.move(x, y);
  for (let step = 0; step < steps; step += 1) await page.mouse.wheel(0, 100);
  await page.waitForTimeout(400);
}

describe.each(ENGINES)("the page's scroll lock in %s", (_name, type) => {
  const engine = engineBrowser(dist, type);

  it("keeps the page still while search is open", async () => {
    const page = await openPage(engine, site, "/why-gmt/", {
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    if (page === undefined) return;
    try {
      await settle(page);
      await page.evaluate(() => scrollTo(0, 1500));
      await expect.poll(() => scrollTop(page)).toBe(1500);
      await page.locator("site-search button[data-open-modal]").first().click();
      await page.locator("dialog[open]").waitFor({ state: "visible" });
      await wheel(page, 100, 450, 16);
      expect(await scrollTop(page)).toBe(1500);
    } finally {
      await page.close();
    }
  });

  it("keeps the page still while the mobile menu is open", async () => {
    const page = await openPage(engine, site, "/why-gmt/", {
      viewport: { width: 390, height: 700 },
      reducedMotion: "reduce",
    });
    if (page === undefined) return;
    try {
      await settle(page);
      await page.locator("starlight-menu-button button").first().click();
      await expect
        .poll(() =>
          page.evaluate(() =>
            document.body.hasAttribute("data-mobile-menu-expanded"),
          ),
        )
        .toBe(true);
      await wheel(page, 200, 500, 12);
      expect(await scrollTop(page)).toBe(0);
    } finally {
      await page.close();
    }
  });

  it.each(["/dox/", `/slides/${DECKS[0]!.slug}/`])(
    "keeps %s, which has no bar, as wide while search is open",
    async (path) => {
      const page = await openPage(engine, site, path, {
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      if (page === undefined) return;
      try {
        await settle(page);
        const width = () =>
          page.evaluate(() => document.body.getBoundingClientRect().width);
        const closed = await width();
        await page
          .locator("site-search button[data-open-modal]")
          .first()
          .click();
        await page.locator("dialog[open]").waitFor({ state: "visible" });
        expect(await width()).toBe(closed);
      } finally {
        await page.close();
      }
    },
  );

  it("leaves the chat transcript's scrollbar to the transcript", async () => {
    const page = await openPage(engine, site, "/dox/", {
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    if (page === undefined) return;
    try {
      await page.waitForFunction(() => {
        const el = document.querySelector(".gmt-hive-scroll > div");
        return el !== null && getComputedStyle(el).overflowY === "auto";
      });
      const taken = await page.evaluate(() => {
        const transcript = document.querySelector(".gmt-hive-scroll > div")!;
        const handle = document.querySelector('[class*="RailResizer"]')!;
        const { right, top } = transcript.getBoundingClientRect();
        // Every point across the bar's 11px, against the rail's border. A browser that draws
        // its bars over the page hands these points to the transcript's content instead; either
        // way the handle must not take them.
        return [1, 3, 5, 7, 9, 11].filter((inset) =>
          handle.contains(document.elementFromPoint(right - inset, top + 20)),
        );
      });
      expect(
        taken,
        "points over the transcript's bar that the rail handle takes",
      ).toEqual([]);
    } finally {
      await page.close();
    }
  });
});
