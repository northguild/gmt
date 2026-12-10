/**
 * The hold test of the typed-input tools with a `Preset` and an `Instant preset` menu:
 * `definePresetPairHolds`, and the first-load check that a hold keeps its size when it fills.
 */
import type { BrowserType, Page } from "@playwright/test";
import {
  EPSILON,
  type Box,
  type BuiltSite,
  type EngineBrowser,
  boxesOf,
  builtSite,
  engineBrowser,
  noteMoved,
  openPage,
  settle,
} from "./holds-kit";

/** Each hold's size by its live element's id, on a page loaded with scripts on or off. */
async function holdsAtLoad(
  engine: EngineBrowser,
  site: BuiltSite,
  o: { path: string; widget: string; ready: (page: Page) => Promise<void> },
  width: number,
  scripts: boolean,
): Promise<Record<string, [number, number]>> {
  const context = await engine.browser!.newContext({
    viewport: { width, height: 900 },
    javaScriptEnabled: scripts,
  });
  try {
    const page = await context.newPage();
    await page.goto(`${site.base()}${o.path}`);
    if (scripts) {
      await page
        .getByRole("combobox", { name: "Preset", exact: true })
        .waitFor({ state: "visible" });
      await o.ready(page);
      await settle(page);
    }
    return await page.evaluate((widget: string) => {
      const out: Record<string, [number, number]> = {};
      for (const el of document.querySelectorAll<HTMLElement>(
        `[data-widget='${widget}'] [data-gate~='hold']`,
      )) {
        const r = el.getBoundingClientRect();
        out[el.firstElementChild?.id ?? "?"] = [r.width, r.height];
      }
      return out;
    }, o.widget);
  } finally {
    await context.close();
  }
}

/**
 * Every hold the server drew keeps its size when the first reading fills it: compares the page
 * with scripts off against the page with scripts on. `ready` waits for the first reading.
 */
async function expectHoldsKeptAtLoad(
  engine: EngineBrowser,
  site: BuiltSite,
  o: { path: string; widget: string; ready: (page: Page) => Promise<void> },
  width: number,
): Promise<void> {
  if (engine.browser === undefined || site.server === undefined) return;
  const drawn = await holdsAtLoad(engine, site, o, width, false);
  const filled = await holdsAtLoad(engine, site, o, width, true);
  expect(Object.keys(drawn).length).toBeGreaterThan(5);
  expect(Object.keys(filled)).toEqual(Object.keys(drawn));
  const moved = Object.keys(drawn).flatMap((id) => {
    const [w0, h0] = drawn[id]!;
    const [w1, h1] = filled[id]!;
    return Math.abs(w1 - w0) > EPSILON || Math.abs(h1 - h0) > EPSILON
      ? [`${id}: ${w0}x${h0} -> ${w1}x${h1}`]
      : [];
  });
  expect(moved).toEqual([]);
}

/** What `definePresetPairHolds` needs to know about one typed-input tool with two preset menus. */
interface PresetPairHolds {
  /** The tool's title, for the `describe` name. */
  title: string;
  /** The tool's slug: its page is `/tools/<slug>/` and its widget is `data-widget="<slug>"`. */
  slug: string;
  /** The boxes whose size must never change. */
  gates: string[];
  /** The text box that holds the written code, emptied with the instant to reach "nothing to read". */
  codeBox: string;
  /** What the first reading is called, matched against the drawn image's name. */
  readyName: RegExp;
  /** A value of the `Instant preset` menu to hold while the `Preset` menu sweeps. */
  instantValue: string;
  /** A value of the `Preset` menu to hold while the `Instant preset` menu sweeps. */
  presetValue: string;
  /** Moves after the sweep, for what only this tool has (the digit chips of CCSDS). */
  extra?: (
    page: Page,
    first: Box[],
    moved: string[],
    measure: () => Promise<Box[]>,
  ) => Promise<void>;
}

const LOAD_WIDTHS = [390, 1440];
const SWEEP_WIDTHS = [300, 1280];

/**
 * The hold test of a tool with typed input, a `Preset` menu and an `Instant preset` menu: each
 * box keeps its size through every preset of each menu and through "both boxes emptied", at 300
 * and 1280 px, and every hold the server draws keeps its size when the first reading fills it.
 */
export function definePresetPairHolds(
  dist: string | null,
  engines: [string, BrowserType | string][],
  o: PresetPairHolds,
): void {
  const site = builtSite(dist);
  const path = `/tools/${o.slug}/`;
  describe.each(engines)(`${o.title} holds in %s`, (_name, type) => {
    const engine = engineBrowser(dist, type);

    async function sweep(
      width: number,
      presetName: string,
      other: { name: string; value: string },
    ) {
      const page = await openPage(engine, site, path, {
        viewport: { width, height: 900 },
      });
      if (page === undefined) return;
      try {
        const select = page.getByRole("combobox", {
          name: presetName,
          exact: true,
        });
        await select.waitFor({ state: "visible" });
        await page
          .getByRole("combobox", { name: other.name, exact: true })
          .selectOption(other.value);
        const values = await select
          .locator("option")
          .evaluateAll((os) => os.map((x) => (x as HTMLOptionElement).value));
        const measure = () => boxesOf(page, o.slug, o.gates);
        let first: Box[] | null = null;
        const moved: string[] = [];
        // Each preset, then both boxes emptied: nothing to read is a state too.
        for (const value of [...values, "(empty)"]) {
          if (value === "(empty)") {
            await page.getByRole("textbox", { name: o.codeBox }).fill("");
            await page
              .getByRole("textbox", { name: "Instant", exact: true })
              .fill("");
          } else await select.selectOption(value);
          await settle(page);
          const now = await measure();
          if (first === null) {
            first = now;
            expect(now.length).toBeGreaterThan(8);
            continue;
          }
          expect(
            now.map((b) => b.key),
            `boxes on ${value}`,
          ).toEqual(first.map((b) => b.key));
          noteMoved(first, now, value, moved);
        }
        await o.extra?.(page, first!, moved, measure);
        expect(moved).toEqual([]);
      } finally {
        await page.close();
      }
    }

    it.each(LOAD_WIDTHS)(
      "keeps every hold the server drew when the first reading arrives at %i px",
      (width) =>
        expectHoldsKeptAtLoad(
          engine,
          site,
          {
            path,
            widget: o.slug,
            ready: (page) =>
              page
                .getByRole("img", { name: o.readyName })
                .waitFor({ state: "visible" }),
          },
          width,
        ),
      120_000,
    );

    it.each(SWEEP_WIDTHS)(
      "keeps every box through every stamp preset at %i px",
      (width) =>
        sweep(width, "Preset", {
          name: "Instant preset",
          value: o.instantValue,
        }),
      120_000,
    );

    it.each(SWEEP_WIDTHS)(
      "keeps every box through every writer preset at %i px",
      (width) =>
        sweep(width, "Instant preset", {
          name: "Preset",
          value: o.presetValue,
        }),
      120_000,
    );
  });
}
