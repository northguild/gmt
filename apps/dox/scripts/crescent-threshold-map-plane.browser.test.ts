/**
 * The plane in a real browser, in each engine `DOX_BROWSERS` names: a mouse drag, a finger's tap,
 * the sliders' own keys, and what a finger over a region is left to do. A finger's drag and the
 * page's scroll under it are sent through the DevTools protocol, which only Chromium has.
 */
import type { Page } from "@playwright/test";
import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import {
  builtSite,
  engineBrowser,
  entered,
  openPage,
  settle,
  wired,
} from "./lib/holds-kit";

const SLUG = "crescent-threshold-map";
const dist = distDirOrSkip();
const site = builtSite(dist);

async function opened(
  engine: ReturnType<typeof engineBrowser>,
  touch: boolean,
) {
  const page = await openPage(engine, site, `/tools/${SLUG}/`, {
    viewport: { width: 390, height: 800 },
    hasTouch: touch,
  });
  if (page === undefined) return;
  await wired(page, SLUG);
  await entered(page);
  await page.waitForSelector(
    `[data-widget="${SLUG}"] gmt-plane:not([aria-busy])`,
  );
  await settle(page);
  const picture = page.locator(`[data-widget="${SLUG}"] [data-area]`);
  await picture.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const box = (await picture.boundingBox())!;
  const at = (x: number, y: number) => ({
    x: box.x + box.width * x,
    y: box.y + box.height * y,
  });
  return { page, at };
}

const values = async (page: Page) => [
  await page
    .getByRole("textbox", { name: "Elongation at least (degrees)" })
    .inputValue(),
  await page
    .getByRole("textbox", { name: "Altitude at least (degrees)" })
    .inputValue(),
];

describe.each(testEngines())("the plane in %s", (name, type) => {
  const engine = engineBrowser(dist, type);

  it(
    "gives the picture the width of its column",
    { timeout: 120_000 },
    async ({ expect }) => {
      const view = await opened(engine, false);
      if (view === undefined) return;
      const { page, at } = view;
      try {
        expect(at(1, 0).x - at(0, 0).x).toBeGreaterThan(200);
      } finally {
        await page.close();
      }
    },
  );

  it("follows a mouse drag", { timeout: 120_000 }, async ({ expect }) => {
    const view = await opened(engine, false);
    if (view === undefined) return;
    const { page, at } = view;
    try {
      const from = at(0.25, 0.75);
      const to = at(0.75, 0.2);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 5 });
      await page.mouse.up();
      expect(await values(page)).toEqual(["15", "12"]);
    } finally {
      await page.close();
    }
  });

  it("moves to a finger's tap", { timeout: 120_000 }, async ({ expect }) => {
    const view = await opened(engine, true);
    if (view === undefined) return;
    const { page, at } = view;
    try {
      const spot = at(0.5, 0.6);
      await page.touchscreen.tap(spot.x, spot.y);
      await expect.poll(() => values(page)).toEqual(["10", "6"]);
    } finally {
      await page.close();
    }
  });

  it("takes each slider's keys", { timeout: 120_000 }, async ({ expect }) => {
    const view = await opened(engine, false);
    if (view === undefined) return;
    const { page } = view;
    try {
      for (const [axis, max] of [
        ["Elongation at least", "20"],
        ["Altitude at least", "15"],
      ] as const) {
        const slider = page.getByRole("slider", { name: axis });
        await slider.press("Home");
        expect(await slider.inputValue()).toBe("0");
        await slider.press("ArrowRight");
        expect(await slider.inputValue()).toBe("0.1");
        await slider.press("End");
        expect(await slider.inputValue()).toBe(max);
      }
      expect(await values(page)).toEqual(["20", "15"]);
    } finally {
      await page.close();
    }
  });

  it(
    "leaves a finger over a region to scroll the page",
    {
      timeout: 120_000,
    },
    async ({ expect }) => {
      const view = await opened(engine, true);
      if (view === undefined) return;
      const { page, at } = view;
      try {
        const actions = await page
          .locator(`[data-widget="${SLUG}"] [data-area]`)
          .evaluate((area) => [
            getComputedStyle(area).touchAction,
            getComputedStyle(area.querySelector("[data-point]")!).touchAction,
          ]);
        expect(actions).toEqual(["auto", "none"]);
        if (name !== "chromium") return;
        const devtools = await page.context().newCDPSession(page);
        const swipe = async (from: { x: number; y: number }, dy: number) => {
          const send = (
            event: "touchStart" | "touchMove" | "touchEnd",
            points: { x: number; y: number }[],
          ) =>
            devtools.send("Input.dispatchTouchEvent", {
              type: event,
              touchPoints: points,
            });
          await send("touchStart", [from]);
          for (let i = 1; i <= 8; i += 1) {
            await send("touchMove", [{ x: from.x, y: from.y + (dy * i) / 8 }]);
          }
          await send("touchEnd", []);
        };
        const before = await page.evaluate(() => scrollY);
        const pair = await values(page);
        await swipe(at(0.8, 0.5), -150);
        await expect.poll(() => page.evaluate(() => scrollY)).not.toBe(before);
        expect(await values(page)).toEqual(pair);

        /* A finger put down while the page still glides only stops the glide. */
        let last = Number.NaN;
        await expect
          .poll(
            async () => {
              const y = await page.evaluate(() => scrollY);
              const rest = y === last;
              last = y;
              return rest;
            },
            { interval: 200 },
          )
          .toBe(true);

        const point = page.locator(`[data-widget="${SLUG}"] [data-point]`);
        await point.evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
        const held = (await point.boundingBox())!;
        const still = await page.evaluate(() => scrollY);
        await swipe(
          { x: held.x + held.width / 2, y: held.y + held.height / 2 },
          -60,
        );
        await expect.poll(() => values(page)).not.toEqual(pair);
        expect(await page.evaluate(() => scrollY)).toBe(still);
      } finally {
        await page.close();
      }
    },
  );
});
