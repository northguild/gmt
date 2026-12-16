import { testEngines } from "../../../scripts/lib/browser-launch.mjs";
import { useDeckBrowser } from "../../../scripts/lib/deck-browser";
import { distDirOrSkip, useDistServer } from "../../../scripts/dist-dir";

/**
 * Deck 0's layout in a browser, read from the built deck because jsdom has no layout. Step pips
 * never move a slide's title or body. The two clock changes differ by more than colour. The
 * calendar table's text fits its cells. No build shows more than three lines, a table, chart, code
 * block or run counting as one. The date stack's top layer stays put as the layers arrive.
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

  it("sets the calendar table's cells at the deck's text sizes, inside their cells", async () => {
    if (!deck.live()) return;
    const view = await deck.open(
      "/slides/give-me-temporal/#experiment-calendars",
      "#experiment-calendars .gmt-slide-title",
      1440,
      900,
    );
    // The table is the slide's second build, so it shows after one step.
    await view.keyboard.press("ArrowRight");
    await view.waitForSelector("#experiment-calendars .gmt-exp-cal");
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
        overflowing: cells.filter((c) => c.scrollWidth > c.clientWidth).length,
        count: cells.length,
      };
    });
    expect(m.count).toBeGreaterThan(0);
    // A computed font size keeps four decimals, so allow a hundredth of a pixel under the rule.
    expect(Math.min(...m.values)).toBeGreaterThanOrEqual(
      m.width * 0.0125 - 0.01,
    );
    expect(m.overflowing).toBe(0);
  }, 60_000);

  it("shows at most three lines in any build, a figure counting as one", async () => {
    if (!deck.live()) return;
    // The slides and how many steps each has, read from a first page.
    const first = await deck.open(
      "/slides/give-me-temporal/#audience",
      "#audience .gmt-slide-title",
      1440,
      900,
    );
    const slides = await first.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          "[data-slide]:not([data-spare])",
        ),
      ].map((el) => ({
        id: el.id,
        steps: el.querySelectorAll(".gmt-steps > span").length || 1,
      })),
    );
    await first.close();
    const overfull: string[] = [];
    for (const { id, steps } of slides) {
      const view = await deck.open(
        `/slides/give-me-temporal/#${id}`,
        `#${id} .gmt-slide-title`,
        1440,
        900,
      );
      // No motion, so a build that has been reached is fully drawn.
      await view.emulateMedia({ reducedMotion: "reduce" });
      for (let n = 0; n < steps; n++) {
        if (n > 0) {
          await view.keyboard.press("ArrowRight");
          await view.waitForSelector(
            `#${id} .gmt-steps > span[data-step="${n}"][data-current="true"]`,
          );
        }
        const units = await view.evaluate((slideId) => {
          const slide = document.getElementById(slideId)!;
          // What a person does not read as text: a table, a chart, a code block, a run, a grid.
          const FIGURE = [
            "figure:not(.gmt-quote)",
            "table",
            "svg:not([aria-hidden])",
            "canvas",
            "img",
            ".expressive-code",
            ".gmt-run",
            ".gmt-bars",
            ".gmt-layer-stack",
            ".gmt-flap",
            ".gmt-jump",
            ".gmt-familiar",
            ".gmt-industries",
            ".gmt-wall-figures",
            ".gmt-qr-row",
            ".gmt-talk-schedule",
            "[data-live]",
            "[data-deck-dox]",
            "[data-figure]",
          ].join(",");
          // The slide's title, its headings and its kicker label what is shown; they are not a line of it.
          const LABEL = "h1, h2, h3, h4, .gmt-slide-title, .gmt-exp-kicker";
          const NOT_SHOWN = ".gmt-notes, .gmt-steps, .gmt-sr-only";
          const shown = (el: Element) => {
            for (
              let e: Element | null = el;
              e && e !== slide;
              e = e.parentElement
            ) {
              const css = getComputedStyle(e);
              if (css.display === "none" || css.visibility === "hidden")
                return false;
              if (Number.parseFloat(css.opacity) < 0.3) return false;
              if (e.matches(NOT_SHOWN)) return false;
            }
            return true;
          };
          const figures = [...slide.querySelectorAll(FIGURE)].filter(
            (el) =>
              shown(el) &&
              el.getBoundingClientRect().width > 0 &&
              !el.parentElement?.closest(FIGURE),
          );
          const rows = new Map<number, string>();
          const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const parent = node.parentElement;
            if (!node.textContent?.trim() || !parent) continue;
            if (
              parent.closest(FIGURE) ||
              parent.closest(LABEL) ||
              !shown(parent)
            )
              continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const r of range.getClientRects()) {
              if (r.width > 1 && r.height > 1) {
                const key = Math.round(r.top / 6);
                rows.set(
                  key,
                  rows.get(key) ?? node.textContent.trim().slice(0, 28),
                );
              }
            }
          }
          return {
            lines: rows.size,
            figures: figures.length,
            text: [...rows.values()],
          };
        }, id);
        if (units.lines + units.figures > 3)
          overfull.push(
            `${id} build ${n}: ${units.lines} lines and ${units.figures} figures: ${units.text.join(" | ")}`,
          );
      }
      await view.close();
    }
    expect(overfull).toEqual([]);
  }, 300_000);

  it("keeps the date stack's top layer still as the lower layers arrive", async () => {
    if (!deck.live()) return;
    const view = await deck.open(
      "/slides/give-me-temporal/#date-stack",
      "#date-stack .gmt-layer-block",
      1440,
      900,
    );
    const top = () =>
      view.evaluate(() => {
        const r = document
          .querySelector("#date-stack .gmt-layer-block")!
          .getBoundingClientRect();
        return [r.left, r.top, r.width, r.height].map((n) => Math.round(n));
      });
    const first = await top();
    for (let n = 1; n <= 3; n++) {
      await view.keyboard.press("ArrowRight");
      await view.waitForSelector(
        `#date-stack [data-build="${n}"][data-reached="true"]`,
      );
      expect(await top()).toEqual(first);
    }
  }, 60_000);
});
