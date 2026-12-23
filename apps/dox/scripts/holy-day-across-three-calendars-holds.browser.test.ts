import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import {
  builtSite,
  compareBoxes,
  engineBrowser,
  entered,
  measureSource,
  openPage,
  settle,
  wired,
  type Box,
} from "./lib/holds-kit";
import { cutSentences, datesCovering, ticksOffTracks } from "./lib/lane-checks";

/**
 * Holy Day Across Three Calendars keeps its boxes still while the year moves: from the reading of
 * 2024, each year to 2027, then 1990, where Thailand has no date. The three plates, their frame
 * and the line of days apart keep their width and height to within 0.5 px, at 300, 390, 1280 and
 * 1440 px and in both themes.
 */
const SLUG = "holy-day-across-three-calendars";
const YEARS = ["2025", "2026", "2027", "1990"];
const WIDTHS = [300, 390, 1280, 1440];
const THEMES = ["light", "dark"] as const;
const dist = distDirOrSkip();
const site = builtSite(dist);
const measure = measureSource(
  SLUG,
  `
  for (const el of root.querySelectorAll("[id$='-apart']")) {
    const r = el.getBoundingClientRect();
    out.push({ key: "apart", width: r.width, height: r.height });
  }`,
);
const boxes = (page: import("@playwright/test").Page) =>
  page.evaluate(
    `(${measure})(${JSON.stringify(["frame", "hold"])})`,
  ) as Promise<Box[]>;

describe.concurrent.each(testEngines())(
  "Holy Day Across Three Calendars holds in %s",
  (_name, type) => {
    const engine = engineBrowser(dist, type);

    for (const theme of THEMES) {
      it.for(WIDTHS)(
        `keeps the plates and the line through the years at %i px in ${theme}`,
        { timeout: 120_000 },
        async (width, { expect }) => {
          const page = await openPage(engine, site, `/tools/${SLUG}/`, {
            viewport: { width, height: 900 },
            colorScheme: theme,
          });
          if (page === undefined) return;
          try {
            await wired(page, SLUG);
            await entered(page);
            const year = page.getByRole("spinbutton", { name: "Year (ISO)" });
            await year.fill("2024");
            await settle(page);
            const first = await boxes(page);
            expect(first.length).toBeGreaterThan(1);
            const moved: string[] = [];
            for (const value of YEARS) {
              await year.fill(value);
              await settle(page);
              compareBoxes(expect, first, await boxes(page), value, moved);
            }
            expect(moved).toEqual([]);
          } finally {
            await page.close();
          }
        },
      );
    }

    it.for(WIDTHS)(
      "puts the scale on the tracks, the date clear of the months and the sentence whole at %i px",
      { timeout: 120_000 },
      async (width, { expect }) => {
        const page = await openPage(engine, site, `/tools/${SLUG}/`, {
          viewport: { width, height: 900 },
        });
        if (page === undefined) return;
        try {
          await wired(page, SLUG);
          await entered(page);
          const year = page.getByRole("spinbutton", { name: "Year (ISO)" });
          // A day early in the window's ISO year and one late in it.
          for (const day of ["makha", "asalha"]) {
            await page
              .getByRole("combobox", { name: "Day", exact: true })
              .selectOption(day);
            await year.fill("2026");
            await settle(page);
            expect(
              await ticksOffTracks(page, SLUG, "2025-11-01", "2026-12-31"),
            ).toEqual([]);
            const lanes = await datesCovering(page, SLUG);
            expect(lanes.dates).toBe(3);
            expect(lanes.covered).toEqual([]);
            expect(await cutSentences(page, SLUG)).toEqual([]);
          }
        } finally {
          await page.close();
        }
      },
    );
  },
);
