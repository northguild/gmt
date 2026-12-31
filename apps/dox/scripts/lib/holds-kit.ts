/**
 * What the built-site hold tests (`*-holds.browser.test.ts`) share: the static server over
 * `dist`, one browser per engine, a settled frame, a box and the comparison of two of them, and
 * the helpers the two hold-test shapes build on (`slider-holds.ts`, `preset-pair-holds.ts`). Each test file keeps only its own widget:
 * which boxes it measures, which controls it drives, and what must stay still.
 *
 * `builtSite` and `engineBrowser` register `beforeAll` and `afterAll` hooks, so each is called
 * once at the top of the file, or of the `describe` that owns the browser. Without a build
 * (`dist` is `null`) neither starts anything and a test returns early, as before.
 */
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";
import type { Browser, BrowserType, Page } from "@playwright/test";
import type { ExpectStatic } from "vitest";
import { launchBrowser } from "./browser-launch.mjs";
import { serveStatic } from "./static-server.mjs";

/** Two boxes are the same size when each side differs by no more than this many pixels. */
export const EPSILON = 0.5;

export interface BuiltSite {
  /** The running server, or `undefined` without a build. */
  server: Server | undefined;
  /** The site's root, where Dox is served under `/gmt`. */
  base(): string;
}

/** Serves `dist` for the file's tests, and stops it after the last one. */
export function builtSite(dist: string | null): BuiltSite {
  const site: BuiltSite = {
    server: undefined,
    base() {
      return `http://127.0.0.1:${(site.server!.address() as AddressInfo).port}/gmt`;
    },
  };
  beforeAll(async () => {
    if (dist === null) return;
    site.server = (await serveStatic(resolve(dist), 0)) as Server;
  });
  afterAll(async () => {
    await new Promise<void>((done) =>
      site.server ? site.server.close(() => done()) : done(),
    );
  });
  return site;
}

export interface EngineBrowser {
  browser: Browser | undefined;
}

/** Launches one browser for the engine and closes it after the last test. */
export function engineBrowser(
  dist: string | null,
  engine: BrowserType | string,
): EngineBrowser {
  const held: EngineBrowser = { browser: undefined };
  beforeAll(async () => {
    if (dist === null) return;
    held.browser =
      typeof engine === "string"
        ? ((await launchBrowser(
            engine as "chromium" | "firefox" | "webkit",
          )) as Browser)
        : await engine.launch();
  });
  afterAll(async () => {
    await held.browser?.close();
  });
  return held;
}

/**
 * A new page on the engine's browser, opened on `path` under the site's root (or on no page, for a test that sets up routes first, with `null`), or `undefined`
 * when there is no build or no browser (a test returns early then). The caller closes it.
 */
export async function openPage(
  engine: EngineBrowser,
  site: BuiltSite,
  path: string | null,
  options: Parameters<Browser["newPage"]>[0],
): Promise<Page | undefined> {
  if (engine.browser === undefined || site.server === undefined) return;
  const page = await engine.browser.newPage(options);
  if (path !== null) await page.goto(`${site.base()}${path}`);
  return page;
}

/**
 * Waits two frames, so the layout the last change caused has settled, and then until no
 * `<gmt-grow>` is still easing (`data-growing`), so a box is not measured mid-ease. Past 5 s it
 * throws, naming the element still growing. It runs inside the page, so closing the page rejects it.
 */
export const settle = (page: Page) =>
  page.evaluate(async () => {
    const frame = () =>
      new Promise<void>((done) => requestAnimationFrame(() => done()));
    await frame();
    await frame();
    const growing = () => document.querySelector("[data-growing]");
    for (let waited = 0; growing() !== null; waited += 1) {
      if (waited >= 300) {
        const el = growing()!;
        throw new Error(
          `still growing after 5 s: <${el.localName}${el.id ? ` id="${el.id}"` : ""}>`,
        );
      }
      await frame();
    }
  });

/** Waits for every running animation, such as the widget's entrance, to finish. */
export const entered = (page: Page) =>
  page.evaluate(async () => {
    await Promise.all(
      document.getAnimations().map((a) => a.finished.catch(() => undefined)),
    );
  });

/** Waits until the tool has wired its controls and marked its widget `data-state="ready"`. */
export const wired = (page: Page, slug: string) =>
  page
    .locator(`[data-widget="${slug}"][data-state="ready"]`)
    .waitFor({ state: "attached" });

export type Box = { key: string; width: number; height: number };

/** Whether `now` is a different size from `was`, past `EPSILON`. */
const sizeChanged = (was: Box, now: Box): boolean =>
  Math.abs(now.width - was.width) > EPSILON ||
  Math.abs(now.height - was.height) > EPSILON;

const movedText = (label: string, was: Box, now: Box): string =>
  `${label} ${now.key}: ${was.width}x${was.height} -> ${now.width}x${now.height}`;

/** A line in `moved` for each box of `now` that changed size from the same box of `first`. */
export function noteMoved(
  first: Box[],
  now: Box[],
  label: string,
  moved: string[],
): void {
  now.forEach((b, i) => {
    if (sizeChanged(first[i]!, b)) moved.push(movedText(label, first[i]!, b));
  });
}

/** The same boxes as `first`, and a line in `moved` for each that changed size. */
export function compareBoxes(
  expect: ExpectStatic,
  first: Box[],
  now: Box[],
  label: string,
  moved: string[],
): void {
  expect(
    now.map((b) => b.key),
    `boxes at ${label}`,
  ).toEqual(first.map((b) => b.key));
  noteMoved(first, now, label, moved);
}

/**
 * The page-side measuring function for a widget, as source text so Playwright and the in-page
 * sweep run the same code: every element whose `data-gate` names one of `names`, in order, keyed
 * by position and gate. `extra` is more statements that push boxes onto `out`.
 */
export const measureSource = (
  widget: string,
  extra = "",
): string => `(names) => {
  const root = document.querySelector("[data-widget='${widget}']");
  if (root === null) throw new Error("the widget is not on the page");
  const out = [];
  let i = 0;
  for (const el of root.querySelectorAll("[data-gate]")) {
    const own = (el.getAttribute("data-gate") ?? "").split(/\\s+/);
    const hit = own.filter((g) => names.includes(g));
    if (hit.length === 0) continue;
    const r = el.getBoundingClientRect();
    out.push({ key: (i++) + ":" + hit.join("+"), width: r.width, height: r.height });
  }
  ${extra}
  return out;
}`;

/** The boxes of `gates` in a widget, measured once, without installing the function on the page. */
export const boxesOf = (
  page: Page,
  widget: string,
  gates: string[],
): Promise<Box[]> =>
  page.evaluate(
    `(${measureSource(widget)})(${JSON.stringify(gates)})`,
  ) as Promise<Box[]>;

/** The `<select>` with this accessible name. */
export const combobox = (page: Page, name: string) =>
  page.getByRole("combobox", { name, exact: true });

/** The option values of the `<select>` with this accessible name. */
export const optionsOf = (page: Page, name: string) =>
  combobox(page, name)
    .locator("option")
    .evaluateAll((os) => os.map((x) => (x as HTMLOptionElement).value));

/**
 * Returns `visit(label, act)`: runs `act`, lets the page settle, and notes every box of the
 * widget that is a different size from `first` into `moved`.
 */
export const boxVisitor =
  (
    page: Page,
    slug: string,
    gates: readonly string[],
    first: Box[],
    moved: string[],
  ) =>
  async (label: string, act: () => Promise<unknown>) => {
    await act();
    await entered(page);
    await settle(page);
    const now = await boxesOf(page, slug, [...gates]);
    if (now.map((b) => b.key).join() !== first.map((b) => b.key).join()) {
      moved.push(`${label}: the set of boxes changed`);
      return;
    }
    noteMoved(first, now, label, moved);
  };

/**
 * Nothing is out of sight sideways: `expectPageFits`, and from 390 px no table of the widget is
 * wider than its box. Under 390 px a table may scroll inside its own box.
 */
export async function expectNothingCut(
  page: Page,
  expect: ExpectStatic,
): Promise<void> {
  if ((page.viewportSize()?.width ?? 0) >= 390) {
    expect(await clippedTables(page), "tables wider than their box").toEqual(
      [],
    );
  }
  await expectPageFits(page, expect);
}

/**
 * The page does not scroll sideways, and no text of a plate runs past the plate. The hidden
 * samples count too, so the longest text a plate can show fits before a reader ever sees it.
 */
export async function expectPageFits(
  page: Page,
  expect: ExpectStatic,
): Promise<void> {
  expect(await longPlates(page), "text past the edge of its plate").toEqual([]);
  const sideways = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(sideways, "the page scrolls sideways").toBe(0);
}

/** Every text of the widget's plates that runs past its plate's right edge. */
function longPlates(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll("[data-widget] dl > div")].flatMap(
      (plate) => {
        const edge = plate.getBoundingClientRect().right;
        const range = document.createRange();
        return [...plate.querySelectorAll("span")]
          .filter((text) => {
            range.selectNodeContents(text);
            return range.getBoundingClientRect().right > edge;
          })
          .map((text) => text.textContent);
      },
    ),
  );
}

/**
 * The captions of the widget's tables that are wider than their box, so a column is out of sight
 * until the box is scrolled, or that hold a cell whose text runs past it.
 */
function clippedTables(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll("[data-widget] table")]
      .filter((table) => {
        const box = table.parentElement!;
        const cut = (el: Element): boolean =>
          el.clientWidth > 0 && el.scrollWidth > el.clientWidth;
        return cut(box) || [...table.querySelectorAll("th, td")].some(cut);
      })
      .map((table) => table.querySelector("caption")?.textContent ?? ""),
  );
}
