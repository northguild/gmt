import type { Page } from "@playwright/test";
import { OWNERS } from "../src/data/about";
import { tabKey, testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import {
  builtSite,
  engineBrowser,
  EPSILON,
  openPage,
  settle,
} from "./lib/holds-kit";

/**
 * The About page's owners, in a real browser: the answer that swaps them moves no box, and both
 * show without JavaScript. GitHub is answered here; nothing reaches the network.
 */

const dist = distDirOrSkip();
const ENGINES = testEngines();
const WIDTHS = [1280, 375];
const [first, second] = [OWNERS[0]!.login, OWNERS[1]!.login];

const AVATAR =
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"/>';

/** Keeps the page off the network, and answers GitHub once `release` is called. */
async function fakeGitHub(page: Page): Promise<() => void> {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(/^https:\/\//, (route) => route.abort());
  await page.route(/^https:\/\/github\.com\/[^/]+\.png/, (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: AVATAR }),
  );
  await page.route(/^https:\/\/api\.github\.com\//, async (route) => {
    await held;
    const url = route.request().url();
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: url.includes("/users/")
        ? { location: "Oslo" }
        : [{ user: { login: second }, merged_at: "2026-09-01T00:00:00Z" }],
    });
  });
  return release;
}

const boxes = (page: Page) =>
  page.evaluate(() => {
    const list = document.querySelector("[data-owner-order]")!;
    const heading = [...document.querySelectorAll("main h2")].find(
      (h) => h.textContent?.trim() === "Sponsor us",
    )!;
    return [list, ...list.children, heading].map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
  });

const logins = (page: Page) =>
  page
    .locator("[data-owner-order] li")
    .evaluateAll((items) => items.map((li) => li.getAttribute("data-login")));

const site = builtSite(dist);

describe.each(ENGINES)("the About page's owners in %s", (name, type) => {
  const engine = engineBrowser(dist, type);

  it.each(WIDTHS)("swap without moving a box at %d px", async (width) => {
    const page = await openPage(engine, site, null, {
      viewport: { width, height: 800 },
      reducedMotion: "reduce",
    });
    if (page === undefined) return;
    try {
      // No shuffle before the first paint, so the answer is what swaps them.
      await page.addInitScript(() => {
        Math.random = () => 0.99;
      });
      const release = await fakeGitHub(page);
      await page.goto(`${site.base()}/about/`);
      await page.evaluate(() => document.fonts.ready);
      await settle(page);
      expect(await logins(page)).toEqual([first, second]);
      const before = await boxes(page);

      release();
      await expect.poll(() => logins(page)).toEqual([second, first]);
      await expect
        .poll(() => page.locator("[data-location]").allTextContents())
        .toEqual(["Oslo", "Oslo"]);
      await settle(page);

      const after = await boxes(page);
      expect(after).toHaveLength(before.length);
      after.forEach((box, i) => {
        for (const side of ["x", "y", "width", "height"] as const)
          expect(
            Math.abs(box[side] - before[i]![side]),
            `box ${i} ${side}`,
          ).toBeLessThanOrEqual(EPSILON);
      });
    } finally {
      await page.close();
    }
  });

  it.each(WIDTHS)("both show without JavaScript at %d px", async (width) => {
    const page = await openPage(engine, site, null, {
      viewport: { width, height: 800 },
      javaScriptEnabled: false,
    });
    if (page === undefined) return;
    try {
      await fakeGitHub(page);
      await page.goto(`${site.base()}/about/`);
      for (const owner of OWNERS) {
        await expect
          .poll(() => page.getByText(owner.name).isVisible())
          .toBe(true);
        await expect
          .poll(() => page.getByText(owner.location).isVisible())
          .toBe(true);
      }
    } finally {
      await page.close();
    }
  });

  it("opens from the header heart by keyboard, in the same page", async () => {
    const page = await openPage(engine, site, null, {
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    if (page === undefined) return;
    try {
      await fakeGitHub(page);
      await page.goto(`${site.base()}/install/`);
      const search = page.locator("site-search button[data-open-modal]");
      await expect.poll(() => search.isEnabled()).toBe(true);
      await search.focus();
      // The Dox button, then the heart.
      await page.keyboard.press(tabKey(name));
      await page.keyboard.press(tabKey(name));
      const heart = page
        .getByRole("banner")
        .getByRole("link", { name: "About and sponsor" });
      expect(await heart.evaluate((el) => el === document.activeElement)).toBe(
        true,
      );
      await page.keyboard.press("Enter");
      await page.waitForURL(`${site.base()}/about/`);
      expect(page.context().pages()).toHaveLength(1);
    } finally {
      await page.close();
    }
  });
});
