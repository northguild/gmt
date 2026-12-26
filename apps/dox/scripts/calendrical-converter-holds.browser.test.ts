import { CALENDRICAL_CALENDARS } from "../src/lib/calendrical-calendars";
import { describeBoxHolds } from "./lib/box-holds";
import { distDirOrSkip } from "./dist-dir";
import { testEngines } from "./lib/browser-launch.mjs";
import {
  builtSite,
  combobox,
  engineBrowser,
  entered,
  expectNothingCut,
  openPage,
  optionsOf,
  settle,
  wired,
} from "./lib/holds-kit";
import { cutChoices } from "./lib/lane-checks";

const PATH = "/tools/calendrical-converter/";
const SLUG = "calendrical-converter";

/** A calendar's place among the lanes and the pages: the ISO one comes first. */
const laneOf = (id: string): number =>
  1 + CALENDRICAL_CALENDARS.findIndex((row) => row.id === id);

/**
 * The Calendrical Converter keeps its boxes still through every preset and locale, a cleared
 * date, and the Bikram Sambat page stepped across the last published day.
 */
describeBoxHolds({
  title: "Calendrical Converter holds",
  path: PATH,
  slug: SLUG,
  async visits(page, visit) {
    for (const value of await optionsOf(page, "Preset")) {
      if (value === "custom") continue;
      await visit(`preset ${value}`, () =>
        combobox(page, "Preset").selectOption(value),
      );
    }
    for (const value of await optionsOf(page, "Locale")) {
      await visit(`locale ${value}`, () =>
        combobox(page, "Locale").selectOption(value),
      );
    }
    for (const iso of [
      "2026-07-15",
      "2026-07-20",
      "2065-03-19",
      "2065-03-20",
      "1985-03-21",
      "2023-03-22",
    ]) {
      await visit(`typed date ${iso}`, () =>
        page.getByLabel("ISO date").fill(iso),
      );
    }
    await visit("a cleared date", () => page.getByLabel("ISO date").fill(""));
    await visit("the Bikram Sambat page", async () => {
      const next = page.getByRole("button", { name: /^Next: / });
      for (let i = 0; i < laneOf("bikram-sambat"); i += 1) await next.click();
      await page
        .getByRole("button", { name: /^Previous: Baháʼí/ })
        .waitFor({ state: "visible" });
    });
    for (const iso of ["2027-04-13", "2027-04-14", "2027-04-15"]) {
      await visit(`Bikram Sambat ${iso}`, () =>
        page.getByLabel("ISO date").fill(iso),
      );
    }
    await expectNothingCut(page, expect);
  },
});

describe.each(testEngines())("Converter lane labels in %s", (_name, type) => {
  const dist = distDirOrSkip();
  const site = builtSite(dist);
  const engine = engineBrowser(dist, type);

  it.for([375, 1280])(
    "and the scale never draw one over another at %i px, and keeps the chosen month",
    { timeout: 60_000 },
    async (width, { expect }) => {
      const page = await openPage(engine, site, PATH, {
        viewport: { width, height: 900 },
      });
      if (page === undefined) return;
      try {
        await combobox(page, "Preset").waitFor({ state: "visible" });
        await wired(page, SLUG);
        await entered(page);
        // 1 March 2018 is day 5 of the shortest month any lane draws.
        await combobox(page, "Preset").selectOption("bahai-extra-days");
        await settle(page);
        // The ISO lane, one lane for each calendar, then the scale under them.
        const lanes = await page.evaluate(() =>
          [...document.querySelectorAll("[data-rows] > *")].map((lane) =>
            [...lane.querySelectorAll("[aria-hidden='true'][style]")]
              .filter((el) => el.getClientRects().length > 0)
              .map((el) => {
                const { left, right } = el.getBoundingClientRect();
                return { text: el.textContent, left, right };
              }),
          ),
        );
        expect(lanes).toHaveLength(CALENDRICAL_CALENDARS.length + 2);
        for (const labels of lanes) {
          expect(labels.length).toBeGreaterThan(2);
          for (const [i, label] of labels.slice(1).entries()) {
            expect(label.left).toBeGreaterThanOrEqual(labels[i]!.right);
          }
        }
        expect(lanes.at(laneOf("bahai"))?.map((l) => l.text)).toContain("M18L");
        expect(await cutChoices(page, SLUG)).toEqual([]);
      } finally {
        await page.close();
      }
    },
  );
});
