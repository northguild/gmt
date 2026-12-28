import type { Page } from "@playwright/test";
import { OWNERS } from "../src/data/about";
import { ratio } from "../src/test/token-contrast";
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
 * The About page in a real browser: the answer that swaps the owners moves no box, both show
 * without JavaScript, the share button holds still, the white logo keeps a dark plate in forced
 * colours, and the logo's credit reads over that plate. GitHub is answered here; nothing reaches the network.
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
        : {
            incomplete_results: false,
            items: url.includes(second)
              ? [{ pull_request: { merged_at: "2026-09-01T00:00:00Z" } }]
              : [],
          },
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

/** `rgb(r, g, b)` as `#rrggbb`. */
const hex = (rgb: string) =>
  `#${rgb
    .match(/\d+/g)!
    .map((channel) => Number(channel).toString(16).padStart(2, "0"))
    .join("")}`;

/** Opens the page as a visitor who chose `theme` before. */
async function openInTheme(page: Page, theme: string): Promise<void> {
  await page.addInitScript(
    (value) => localStorage.setItem("starlight-theme", value),
    theme,
  );
  await fakeGitHub(page);
  await page.goto(`${site.base()}/about/`);
}

/** Opens the page and waits until its layout is final. */
async function openAbout(page: Page): Promise<void> {
  await page.goto(`${site.base()}/about/`);
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
}

describe.each(ENGINES)("the About page's owners in %s", (name, type) => {
  const engine = engineBrowser(dist, type);
  const openStill = (width: number) =>
    openPage(engine, site, null, {
      viewport: { width, height: 800 },
      reducedMotion: "reduce",
    });

  it.each(WIDTHS)("swap without moving a box at %d px", async (width) => {
    const page = await openStill(width);
    if (page === undefined) return;
    try {
      // No shuffle before the first paint, so the answer is what swaps them.
      await page.addInitScript(() => {
        Math.random = () => 0.99;
      });
      const release = await fakeGitHub(page);
      await openAbout(page);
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

  it.each([1440, 1152, 768, 375])(
    "the share button holds still when it says the link was copied, or shows the address, at %d px",
    async (width) => {
      const page = await openStill(width);
      if (page === undefined) return;
      try {
        // No share sheet; the clipboard takes the first copy and refuses the second.
        await page.addInitScript(() => {
          let copies = 0;
          Object.defineProperty(Navigator.prototype, "share", {
            value: undefined,
          });
          Object.defineProperty(navigator, "clipboard", {
            value: {
              writeText: async () => {
                if (copies++ > 0) throw new Error("refused");
              },
            },
          });
        });
        await fakeGitHub(page);
        await openAbout(page);
        const button = page.locator("gmt-share button");
        const status = page.locator("gmt-share [role=status]");
        const top = () =>
          button.evaluate((el) => el.getBoundingClientRect().top + scrollY);
        const before = await top();

        await button.click();
        await expect.poll(() => status.textContent()).toBe("Link copied");
        expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(EPSILON);

        await button.click();
        await expect.poll(() => status.textContent()).toContain("https://");
        expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(EPSILON);
      } finally {
        await page.close();
      }
    },
  );

  it.each(["light", "dark"] as const)(
    "the fiscal host's white logo keeps a dark plate in forced colours, %s theme",
    async (theme) => {
      const page = await openPage(engine, site, null, {
        viewport: { width: 1280, height: 800 },
        forcedColors: "active",
        colorScheme: "light",
      });
      if (page === undefined) return;
      try {
        await openInTheme(page, theme);
        const plate = page.locator(".gmt-about-plate");
        expect(
          await plate.evaluate(() => document.documentElement.dataset.theme),
        ).toBe(theme);
        const channels = await plate.evaluate((el) =>
          (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? []).map(
            Number,
          ),
        );
        // Opaque, and near black.
        expect(channels).toHaveLength(3);
        expect(Math.max(...channels)).toBeLessThan(48);
      } finally {
        await page.close();
      }
    },
  );

  it.each`
    theme      | javaScriptEnabled
    ${"dark"}  | ${true}
    ${"dark"}  | ${false}
    ${"light"} | ${true}
  `(
    "links take the site's link colour, not the system's: $theme theme, JavaScript $javaScriptEnabled",
    async ({ theme, javaScriptEnabled }) => {
      const page = await openPage(engine, site, null, {
        viewport: { width: 1280, height: 800 },
        // The other scheme than the site's theme.
        colorScheme: theme === "dark" ? "light" : "dark",
        javaScriptEnabled,
      });
      if (page === undefined) return;
      try {
        await openInTheme(page, theme);
        // Native controls and scrollbars follow the site's theme too.
        expect(
          await page.evaluate(() => {
            const root = document.documentElement;
            return [root.dataset.theme, getComputedStyle(root).colorScheme];
          }),
        ).toEqual([theme, theme]);
        const { ink, links } = await page.evaluate(() => {
          const probe = document.createElement("i");
          probe.style.color = "var(--gmt-cyan-ink)";
          document.querySelector("main")!.append(probe);
          return {
            ink: getComputedStyle(probe).color,
            links: [
              ...document.querySelectorAll(
                ".gmt-about-owner a, .gmt-about-status a, .gmt-about-host dd a",
              ),
            ].map((a) => [a.textContent, getComputedStyle(a).color]),
          };
        });
        // Two handles and the logo's credit, and the address where there is no share button to press.
        expect(links).toHaveLength(javaScriptEnabled ? 3 : 4);
        for (const [text, color] of links) expect(color, text!).toBe(ink);
      } finally {
        await page.close();
      }
    },
  );

  it.each`
    theme      | width
    ${"light"} | ${1280}
    ${"light"} | ${390}
    ${"dark"}  | ${1280}
    ${"dark"}  | ${390}
  `(
    "the logo's credit reads on a solid panel: $theme theme, $width px",
    async ({ theme, width }) => {
      const page = await openStill(width);
      if (page === undefined) return;
      try {
        await openInTheme(page, theme);
        await page.locator("[popovertarget=ose-logo-credits]").click();
        const panel = page.locator("#ose-logo-credits");
        await expect.poll(() => panel.isVisible()).toBe(true);
        const { surface, inks } = await panel.evaluate((el) => ({
          surface: getComputedStyle(el).backgroundColor,
          inks: [...el.querySelectorAll("dt, dd, dd a")].map(
            (text) => getComputedStyle(text).color,
          ),
        }));
        // `rgb()` has no alpha, so nothing behind the panel shows through.
        expect(surface).toMatch(/^rgb\(/);
        expect(inks).toHaveLength(3);
        for (const ink of inks)
          expect(ratio(hex(ink), hex(surface)), ink).toBeGreaterThanOrEqual(
            4.5,
          );
      } finally {
        await page.close();
      }
    },
  );

  it("opens from the header heart by keyboard, in the same page", async () => {
    const page = await openStill(1280);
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
