import { testEngines } from "../../../scripts/lib/browser-launch.mjs";
import { useDeckBrowser } from "../../../scripts/lib/deck-browser";
import { distDirOrSkip, useDistServer } from "../../../scripts/dist-dir";

/**
 * Deck 0's layout in a browser: step pips never move a slide's title or body, the two clock
 * changes differ by more than colour, and the calendar table's text fits its cells. jsdom has no
 * layout, so this reads the built deck.
 */

const dist = distDirOrSkip();
const ENGINES = testEngines();

const baseUrl = useDistServer(dist);

describe.each(ENGINES)("Deck 0 in %s", (_name, type) => {
  const deck = useDeckBrowser(type, dist, baseUrl);

  it("keeps the title and body still while the step pips advance", async () => {
    if (!deck.live()) return;
    const view = await deck.open(
      "/slides/give-me-temporal/#years",
      "#years .gmt-steps > span",
      1440,
      900,
    );
    const boxes = () =>
      view.evaluate(() => {
        const box = (sel: string) => {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) throw new Error(`missing ${sel}`);
          const r = el.getBoundingClientRect();
          return [r.left, r.top, r.width, r.height].map((n) => Math.round(n));
        };
        return {
          title: box("#years > .gmt-slide-title"),
          body: box("#years > .gmt-slide-body"),
        };
      });
    const current = (n: number) =>
      view.waitForSelector(
        `#years .gmt-steps > span[data-step="${n}"][data-current="true"]`,
      );
    await current(0);
    const first = await boxes();
    for (const n of [1, 2]) {
      await view.keyboard.press("ArrowRight");
      await current(n);
      expect(await boxes()).toEqual(first);
    }
  }, 60_000);

  it("tells the two clock changes apart by more than colour, and draws no left-edge accent", async () => {
    if (!deck.live()) return;
    const edge = async (id: string) => {
      const view = await deck.open(
        `/slides/give-me-temporal/#${id}`,
        `#${id} .gmt-exp-season`,
        1440,
        900,
      );
      const found = await view.evaluate((slide) => {
        const word = document.querySelector(`#${slide} .gmt-exp-season`);
        if (!word) throw new Error("no season word");
        const leftOnly = [
          ...document.querySelectorAll(`#${slide}, #${slide} *`),
        ].filter((el) => {
          const s = getComputedStyle(el);
          return (
            parseFloat(s.borderLeftWidth) > parseFloat(s.borderRightWidth) &&
            s.borderLeftStyle !== "none"
          );
        }).length;
        return {
          style: getComputedStyle(word).borderBottomStyle,
          leftOnly,
        };
      }, id);
      await view.close();
      return found;
    };
    const spring = await edge("experiment-gaps");
    const fall = await edge("experiment-overlaps");
    expect(spring.style).toBe("dashed");
    expect(fall.style).toBe("double");
    expect(spring.leftOnly + fall.leftOnly).toBe(0);
  }, 60_000);

  it("sets the calendar table's cells and footnote at the deck's text sizes, inside their cells", async () => {
    if (!deck.live()) return;
    const view = await deck.open(
      "/slides/give-me-temporal/#experiment-calendars",
      "#experiment-calendars .gmt-exp-cal",
      1440,
      900,
    );
    const m = await view.evaluate(() => {
      const stage = document.querySelector<HTMLElement>("[data-deck-stage]");
      if (!stage) throw new Error("no stage");
      const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
      const cells = [
        ...document.querySelectorAll<HTMLElement>(
          "#experiment-calendars .gmt-exp-cal",
        ),
      ];
      return {
        width: stage.getBoundingClientRect().width,
        values: cells.map(size),
        notes: [
          ...document.querySelectorAll("#experiment-calendars .gmt-exp-foot"),
        ].map(size),
        overflowing: cells.filter((c) => c.scrollWidth > c.clientWidth).length,
        count: cells.length,
      };
    });
    expect(m.count).toBeGreaterThan(0);
    // A computed font size keeps four decimals, so allow a hundredth of a pixel under the rule.
    expect(Math.min(...m.values)).toBeGreaterThanOrEqual(
      m.width * 0.0125 - 0.01,
    );
    expect(Math.min(...m.notes)).toBeGreaterThanOrEqual(m.width * 0.01 - 0.01);
    expect(m.overflowing).toBe(0);
  }, 60_000);
});
