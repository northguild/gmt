import type { Page } from "@playwright/test";
import { distDirOrSkip } from "../dist-dir";
import { testEngines } from "./browser-launch.mjs";
import {
  type Box,
  boxVisitor,
  boxesOf,
  builtSite,
  combobox,
  engineBrowser,
  entered,
  EPSILON,
  expectPageFits,
  openPage,
  settle,
  wired,
} from "./holds-kit";

/** What one still-boxes hold test says about its widget. */
interface BoxHolds {
  /** The suite title, for example `Calendrical Converter holds`. */
  title: string;
  /** The tool page, with its slashes: `/tools/calendrical-converter/`. */
  path: string;
  /** The widget's seed kind, which the page marks as wired. */
  slug: string;
  /** The gates to hold; the default is the plate frame, the grid and the hold. */
  gates?: readonly string[];
  /** The viewport widths; the default leaves out 375 px. */
  widths?: readonly number[];
  /** Also fail a visit that leaves the plates anywhere else inside the widget. */
  stillPlates?: boolean;
  /** What the reader changes, one `visit(label, act)` per change. */
  visits(
    page: Page,
    visit: (label: string, act: () => Promise<unknown>) => Promise<void>,
  ): Promise<void>;
}

const DEFAULT_GATES = ["frame", "grid", "hold"];
const WIDTHS = [300, 390, 1280, 1440];
const THEMES = ["light", "dark"] as const;

/** One visit for each preset of the page's "Preset" list. */
export async function visitEachPreset(
  page: Page,
  visit: (label: string, act: () => Promise<unknown>) => Promise<void>,
  presets: readonly { id: string }[],
): Promise<void> {
  for (const { id } of presets)
    await visit(id, () => combobox(page, "Preset").selectOption(id));
}

/**
 * The shape of every "boxes keep still" test: at 300, 390, 1280 and 1440 px and in both themes,
 * each plate frame, the lanes and the pages keep their width and height to within 0.5 px of what
 * they were at the start, through every visit the file lists, and at the end the page does not
 * scroll sideways and no plate's text runs past its plate. Firefox is left to CI.
 */
export function describeBoxHolds(spec: BoxHolds): void {
  const dist = distDirOrSkip();
  const site = builtSite(dist);
  const gates = [...(spec.gates ?? DEFAULT_GATES)];
  describe.each(testEngines())(`${spec.title} in %s`, (_name, type) => {
    const engine = engineBrowser(dist, type);
    for (const theme of THEMES) {
      it.for(spec.widths ?? WIDTHS)(
        `keeps every box through the changes at %i px in ${theme}`,
        { timeout: 300_000 },
        async (width, { expect }) => {
          const page = await openPage(engine, site, spec.path, {
            viewport: { width, height: 900 },
            colorScheme: theme,
          });
          if (page === undefined) return;
          try {
            await combobox(page, "Preset").waitFor({ state: "visible" });
            await wired(page, spec.slug);
            await entered(page);
            await settle(page);
            const first: Box[] = await boxesOf(page, spec.slug, gates);
            expect(first.length).toBeGreaterThan(2);
            const moved: string[] = [];
            const visit = boxVisitor(page, spec.slug, gates, first, moved);
            await spec.visits(
              page,
              spec.stillPlates
                ? await platesStill(page, spec.slug, visit, moved)
                : visit,
            );
            expect(moved).toEqual([]);
            await expectPageFits(page, expect);
          } finally {
            await page.close();
          }
        },
      );
    }
  });
}

/** `visit`, noting a change that leaves the plates anywhere else inside the widget. */
async function platesStill(
  page: Page,
  slug: string,
  visit: (label: string, act: () => Promise<unknown>) => Promise<void>,
  moved: string[],
): Promise<(label: string, act: () => Promise<unknown>) => Promise<void>> {
  const widget = page.locator(`[data-widget="${slug}"]`);
  const plates = widget.locator('[id$="-plates"]');
  /** Inside the widget, so a page that scrolled does not count as a move. */
  const place = async (): Promise<{ x: number; y: number }> => {
    const [outer, inner] = await Promise.all([
      widget.boundingBox(),
      plates.boundingBox(),
    ]);
    return { x: inner!.x - outer!.x, y: inner!.y - outer!.y };
  };
  const first = await place();
  return async (label, act) => {
    await visit(label, act);
    const now = await place();
    const by = Math.max(Math.abs(now.x - first.x), Math.abs(now.y - first.y));
    if (by > EPSILON) moved.push(`${label}: the plates moved ${by}px`);
  };
}

/** Drags a slider's thumb to each share of its track, visiting every stop. */
export async function dragDays(
  page: Page,
  slider: ReturnType<Page["getByRole"]>,
  stops: readonly number[],
  visit: (step: string, act: () => Promise<unknown>) => Promise<void>,
): Promise<void> {
  await slider.scrollIntoViewIfNeeded();
  const track = await slider.boundingBox();
  if (track === null) throw new Error("the day slider has no box");
  const y = track.y + track.height / 2;
  await page.mouse.move(track.x + 2, y);
  await page.mouse.down();
  for (const at of stops) {
    await visit(`day drag ${at}`, () =>
      page.mouse.move(track.x + track.width * at, y),
    );
  }
  await page.mouse.up();
}

/**
 * The visits every anniversary page takes: each preset, the year slider end to end and every value
 * of the two later selects.
 */
export async function visitAnniversary(
  page: Page,
  visit: (label: string, act: () => Promise<unknown>) => Promise<void>,
  o: { presets: readonly { id: string }[]; yearSlider: string },
): Promise<void> {
  await visitEachPreset(page, visit, o.presets);
  const slider = page.getByRole("slider", { name: o.yearSlider });
  for (const key of ["Home", "End"]) {
    await visit(`the year slider at ${key}`, () => slider.press(key));
  }
  for (const value of ["1", "2", "3", "4"]) {
    await visit(`${value} years later`, () =>
      combobox(page, "Years later").selectOption(value),
    );
  }
  for (const value of ["reject", "constrain"]) {
    await visit(value, () =>
      combobox(page, "If the day does not exist").selectOption(value),
    );
  }
}
