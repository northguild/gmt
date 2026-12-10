import { testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import {
  type Box,
  boxesOf,
  builtSite,
  combobox,
  engineBrowser,
  entered,
  noteMoved,
  openPage,
  settle,
  wired,
} from "./lib/holds-kit";

/**
 * The Calendar Converter keeps its boxes still while the reader changes what it shows. At 300,
 * 390, 1280 and 1440 px and in both themes, each plate frame, the two tables, the browser card
 * and the calls keep their width and height to within 0.5 px of what they were at the start,
 * through every preset, every calendar, every locale, and a cleared date. Firefox is left to CI.
 */
const GATES = ["frame", "grid", "hold", "codeframe"];
const WIDTHS = [300, 390, 1280, 1440];
const THEMES = ["light", "dark"] as const;

const dist = distDirOrSkip();
const site = builtSite(dist);

describe.each(testEngines())(
  "Calendar Converter holds in %s",
  (_name, type) => {
    const engine = engineBrowser(dist, type);

    for (const theme of THEMES) {
      it.for(WIDTHS)(
        `keeps every box through the presets, calendars and locales at %i px in ${theme}`,
        { timeout: 300_000 },
        async (width, { expect }) => {
          const page = await openPage(
            engine,
            site,
            "/tools/calendar-converter/",
            {
              viewport: { width, height: 900 },
              colorScheme: theme,
            },
          );
          if (page === undefined) return;
          try {
            const optionsOf = (name: string) =>
              combobox(page, name)
                .locator("option")
                .evaluateAll((os) =>
                  os.map((x) => (x as HTMLOptionElement).value),
                );
            await combobox(page, "Preset").waitFor({ state: "visible" });
            await wired(page, "calendar-converter");
            await entered(page);
            await settle(page);
            const first: Box[] = await boxesOf(
              page,
              "calendar-converter",
              GATES,
            );
            expect(first.length).toBeGreaterThan(4);
            const moved: string[] = [];

            const visit = async (
              label: string,
              act: () => Promise<unknown>,
            ) => {
              await act();
              await entered(page);
              await settle(page);
              const now = await boxesOf(page, "calendar-converter", GATES);
              expect(
                now.map((b) => b.key),
                `boxes on ${label}`,
              ).toEqual(first.map((b) => b.key));
              noteMoved(first, now, label, moved);
            };

            for (const value of await optionsOf("Preset")) {
              await visit(`preset ${value}`, () =>
                combobox(page, "Preset").selectOption(value),
              );
            }
            await combobox(page, "Preset").selectOption("chinese-control");
            for (const value of await optionsOf("Calendar")) {
              await visit(`calendar ${value}`, () =>
                combobox(page, "Calendar").selectOption(value),
              );
            }
            for (const value of await optionsOf("Locale")) {
              await visit(`locale ${value}`, () =>
                combobox(page, "Locale").selectOption(value),
              );
            }
            await visit("a cleared date", () =>
              page.getByRole("textbox", { name: "Date", exact: true }).fill(""),
            );
            expect(moved).toEqual([]);
          } finally {
            await page.close();
          }
        },
      );
    }
  },
);
