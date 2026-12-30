import type { Page } from "@playwright/test";
import { tabKey, testEngines } from "./lib/browser-launch.mjs";
import { distDirOrSkip } from "./dist-dir";
import { describeBoxHolds } from "./lib/box-holds";
import {
  builtSite,
  combobox,
  engineBrowser,
  entered,
  expectNothingCut,
  openPage,
  settle,
  wired,
} from "./lib/holds-kit";
import { BALINESE_BIRTHDAY_PRESETS } from "../src/data/balinese-birthday-presets";

const SLUG = "balinese-birthday";
const PATH = `/tools/${SLUG}/`;
const GATES = ["frame", "grid", "hold", "codeframe"];

const birthField = (page: Page) =>
  page.getByLabel("Date of birth", { exact: true });
const fromField = (page: Page) =>
  page.getByLabel("Show returns from", { exact: true });
const sunrise = (page: Page) =>
  page.getByRole("switch", { name: "Born before sunrise" });

/** Each plate's place and size inside the widget, so a page that scrolled is not a move. */
const plateEdges = (page: Page): Promise<number[]> =>
  page.evaluate((slug) => {
    const widget = document.querySelector(`[data-widget="${slug}"]`)!;
    const outer = widget.getBoundingClientRect();
    return [...widget.querySelector('[id$="-plates"]')!.children].flatMap(
      (plate) => {
        const r = plate.getBoundingClientRect();
        return [r.x - outer.x, r.y - outer.y, r.width, r.height];
      },
    );
  }, SLUG);

/** The words of the plates, the read line and the lists that run past their own box. */
const cutWords = (page: Page): Promise<string[]> =>
  page.evaluate((slug) => {
    const widget = document.querySelector(`[data-widget="${slug}"]`)!;
    const edge = widget.getBoundingClientRect();
    const held = widget.querySelectorAll(
      '[id$="-plates"] *, [id$="-read"], [id$="-lists"] *',
    );
    return [...held]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0) return false;
        const past = r.left < edge.left - 0.5 || r.right > edge.right + 0.5;
        const spills =
          el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1;
        return past || spills;
      })
      .map((el) => el.textContent?.trim() ?? "");
  }, SLUG);

/**
 * Balinese Birthday keeps its boxes still. At 300, 390, 1280, 1440 and 2500 px and in both themes,
 * each plate frame, the two lists and the call frame keep their width and height to within 0.5 px
 * through every preset with the sunrise switch both ways, a refused birth date and a refused date to
 * show returns from. The plates keep their edges, and no word is cut.
 */
describeBoxHolds({
  title: "Balinese Birthday holds",
  path: PATH,
  slug: SLUG,
  gates: GATES,
  widths: [300, 390, 1280, 1440, 2500],
  async visits(page, visit) {
    const first = await plateEdges(page);
    const still = async (label: string, act: () => Promise<unknown>) => {
      await visit(label, act);
      const now = await plateEdges(page);
      expect(
        Math.max(...now.map((n, i) => Math.abs(n - first[i]!))),
        `${label}: the plates moved`,
      ).toBeLessThanOrEqual(0.5);
      expect(await cutWords(page), `${label}: words cut`).toEqual([]);
    };
    for (const { id } of BALINESE_BIRTHDAY_PRESETS) {
      await still(`preset ${id}`, () =>
        combobox(page, "Preset").selectOption(id),
      );
      await still(`preset ${id}, switch flipped`, () => sunrise(page).click());
      await still(`preset ${id}, switch back`, () => sunrise(page).click());
    }
    await still("born at Galungan", () =>
      combobox(page, "Preset").selectOption("galungan-2026"),
    );
    await still("a long wait between birth and return", () =>
      birthField(page).fill("1900-12-31"),
    );
    // The calendar birthday of 2026-08-22 falls on the Pawukon day with the longest names.
    await still("the longest day names", async () => {
      await fromField(page).fill("2026-06-18");
      await birthField(page).fill("2000-08-22");
    });
    await expect
      .poll(() => page.locator(`[data-widget="${SLUG}"]`).innerText())
      .toContain("6 Saniscara, 20 Madangkungan");
    await still("a refused birth date", () => birthField(page).fill(""));
    await still("a refused birth date, before sunrise", () =>
      sunrise(page).click(),
    );
    await still("a birth date again", () =>
      birthField(page).fill("2026-06-17"),
    );
    await still("a refused date to show from", () => fromField(page).fill(""));
    await still("both refused", () => birthField(page).fill(""));
    await still("both given", async () => {
      await birthField(page).fill("2000-02-29");
      await fromField(page).fill("2026-06-18");
    });
    await expectNothingCut(page, expect);
  },
});

/** Presses Tab until `target` has focus, so what follows is reachable from the keyboard. */
async function tabTo(
  page: Page,
  key: string,
  target: ReturnType<Page["getByLabel"]>,
) {
  for (let presses = 0; presses < 40; presses += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press(key);
  }
  throw new Error("Tab did not reach the control");
}

/**
 * Writes `iso` into a native date field with the keyboard alone. The order of its day, month and
 * year follows the browser's locale, so each part is nudged first to learn which one it is. The
 * field starts from a day in the middle of a month, not the reader's today: from the 30th, a nudge in
 * June gives 31 June, which empties the field.
 */
async function enterDate(
  page: Page,
  key: string,
  field: ReturnType<Page["getByLabel"]>,
  iso: string,
) {
  const parts = iso.split("-");
  const done = new Set<number>();
  await field.fill("2001-01-15");
  for (let segment = 0; segment < parts.length; segment += 1) {
    await combobox(page, "Preset").focus();
    await tabTo(page, key, field);
    for (let i = 0; i < segment; i += 1)
      await page.keyboard.press("ArrowRight");
    const before = (await field.inputValue()).split("-");
    await page.keyboard.press("ArrowUp");
    const after = (await field.inputValue()).split("-");
    const part = after.findIndex((text, i) => text !== before[i]);
    if (part < 0 || done.has(part)) break;
    done.add(part);
    await page.keyboard.type(parts[part]!);
  }
}

const dist = distDirOrSkip();
const site = builtSite(dist);

describe.each(testEngines())(
  "Balinese Birthday from the keyboard in %s",
  (name, type) => {
    const engine = engineBrowser(dist, type);
    it(
      "enters a birth and flips the sunrise switch",
      { timeout: 120_000 },
      async ({ expect }) => {
        const page = await openPage(engine, site, PATH, {
          locale: "en-US",
          viewport: { width: 1280, height: 900 },
        });
        if (page === undefined) return;
        try {
          await wired(page, SLUG);
          await entered(page);
          await settle(page);
          await enterDate(page, tabKey(name), birthField(page), "2026-06-17");
          await tabTo(page, tabKey(name), sunrise(page));
          await page.keyboard.press("Space");
          await expect.poll(() => sunrise(page).isChecked()).toBe(true);
          const widget = page.locator(`[data-widget="${SLUG}"]`);
          await expect
            .poll(() => widget.innerText())
            .toContain("Read as 2026-06-16, the day before");
        } finally {
          await page.close();
        }
      },
    );
  },
);
