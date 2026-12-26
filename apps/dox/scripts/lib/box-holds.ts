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
 * they were at the start, through every visit the file lists. Firefox is left to CI.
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
            await spec.visits(
              page,
              boxVisitor(page, spec.slug, gates, first, moved),
            );
            expect(moved).toEqual([]);
          } finally {
            await page.close();
          }
        },
      );
    }
  });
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
