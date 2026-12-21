import { testEngines } from "../../../scripts/lib/browser-launch.mjs";
import { useDeckBrowser } from "../../../scripts/lib/deck-browser";
import { distDirOrSkip, useDistServer } from "../../../scripts/dist-dir";

/**
 * Deck 0's layout in a browser, read from the built deck because jsdom has no layout. Step pips
 * never move a slide's title or body. The two clock changes differ by more than colour. The
 * calendar table's text fits its cells. No build hides what an earlier build of its topic showed,
 * every bug slide is one screen with no press, and the whole talk takes at most MAX_PRESSES presses.
 */

/** The most presses the talk takes, builds counted across its slides; the spare is left out. */
const MAX_PRESSES = 15;

/** The presses where a new topic starts and may clear the screen: the next bug, the next claim. */
const NEW_TOPIC: Record<string, readonly number[]> = {
  "why-not-temporal": [1, 2],
};

/**
 * The windows every slide must fit: a laptop, a 1080p projector, and the presenter's wide monitor.
 * Text is sized from the slide's width, so a wider window leaves less room below; check all three.
 */
const WINDOWS = [
  [1440, 900],
  [1920, 1080],
  [3008, 1560],
] as const;

const dist = distDirOrSkip();
const ENGINES = testEngines();

const baseUrl = useDistServer(dist);

/** Each slide of the talk (not the spare) and how many presses its builds take. */
async function slideBuilds(deck: ReturnType<typeof useDeckBrowser>) {
  const view = await deck.open(
    "/slides/give-me-temporal/#audience",
    "#audience .gmt-slide-title",
    1440,
    900,
  );
  const slides = await view.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        "[data-slide]:not([data-spare])",
      ),
    ].map((el) => ({
      id: el.id,
      presses: Math.max(
        0,
        ...[...el.querySelectorAll<HTMLElement>("[data-build]")].map((b) =>
          Number(b.dataset.build),
        ),
      ),
    })),
  );
  await view.close();
  return slides;
}

describe.each(ENGINES)("Deck 0 in %s", (_name, type) => {
  const deck = useDeckBrowser(type, dist, baseUrl);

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

  it("never hides, inside a topic, what an earlier build of that topic showed", async () => {
    if (!deck.live()) return;
    const slides = await slideBuilds(deck);
    const hidden: string[] = [];
    for (const { id, presses } of slides) {
      if (presses === 0) continue;
      const view = await deck.open(
        `/slides/give-me-temporal/#${id}`,
        `#${id} .gmt-slide-title`,
        1440,
        900,
      );
      // No motion, so a build that has been reached is fully drawn.
      await view.emulateMedia({ reducedMotion: "reduce" });
      let before: string[] = [];
      for (let n = 0; n <= presses; n++) {
        if (n > 0) {
          await view.keyboard.press("ArrowRight");
          await view.waitForSelector(
            `#${id} .gmt-steps > span[data-step="${n}"][data-current="true"]`,
          );
        }
        const now = await view.evaluate((slideId) => {
          const slide = document.getElementById(slideId)!;
          // A line the column has slid up stays on the slide; only a hidden one is gone.
          const gone = (el: Element) => {
            // The stack hides a piece it has slid off the top; that is still on the slide.
            const slid = el.closest("[data-stack-gone]") !== null;
            for (
              let e: Element | null = el;
              e && e !== slide;
              e = e.parentElement
            ) {
              const css = getComputedStyle(e);
              if (
                css.display === "none" ||
                (css.visibility === "hidden" && !slid)
              )
                return true;
              if (e.matches(".gmt-notes, .gmt-steps, .gmt-sr-only"))
                return true;
            }
            return false;
          };
          // Each build's wrapper: its pieces come and go together, so one that is shown at a press
          // and hidden at the next was replaced, not added to.
          const texts: string[] = [];
          slide
            .querySelectorAll(".gmt-build[data-build]")
            .forEach((el, index) => {
              if (!gone(el))
                texts.push(
                  `build ${el.getAttribute("data-build")} (#${index}) ${(el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 30)}`,
                );
            });
          return texts;
        }, id);
        // A new topic (the next bug, the next claim) is the one thing allowed to clear the screen.
        if (!NEW_TOPIC[id]?.includes(n)) {
          for (const text of before)
            if (!now.includes(text)) hidden.push(`${id} press ${n}: ${text}`);
        }
        before = now;
      }
      await view.close();
    }
    expect(hidden).toEqual([]);
  }, 300_000);

  it(`takes at most ${MAX_PRESSES} presses across the talk, the spare left out`, async () => {
    if (!deck.live()) return;
    const slides = await slideBuilds(deck);
    const presses = slides.reduce((sum, s) => sum + s.presses, 0);
    expect(presses).toBeLessThanOrEqual(MAX_PRESSES);
  }, 60_000);

  it("writes the venue's time as GMT plus its offset, then spells GMT out on the press", async () => {
    if (!deck.live()) return;
    const view = await deck.open(
      "/slides/give-me-temporal/#what-gmt",
      "#what-gmt .gmt-meaning-line",
      1440,
      900,
    );
    try {
      await view.waitForFunction(() =>
        /^\d{2}:\d{2} GMT[+-]\d{1,2}(:\d{2})?$/.test(
          document.querySelector("#what-gmt [data-zone-plain]")?.textContent ??
            "",
        ),
      );
      const written = () =>
        view.evaluate(() => {
          const line = document.querySelector("#what-gmt .gmt-meaning-line")!;
          const shown = [...line.querySelectorAll("span")].filter(
            (el) => el.getBoundingClientRect().width > 1,
          );
          return shown.map((el) => el.textContent).join("");
        });
      expect(await written()).toMatch(/^\d{2}:\d{2}GMT[+-]\d/);
      await view.keyboard.press("ArrowRight");
      await view.waitForFunction(
        () =>
          [...document.querySelectorAll("#what-gmt .gmt-meaning-grow")].every(
            (el) => el.getBoundingClientRect().width > 1,
          ) &&
          [...document.querySelectorAll("#what-gmt .gmt-meaning-fade")].every(
            (el) => el.getBoundingClientRect().width < 1,
          ),
      );
      expect(await written()).toBe("Give Me Temporal");
    } finally {
      await view.close();
    }
  }, 60_000);

  it("fits every slide, at its last press, above its slide's bottom edge at each window size", async () => {
    if (!deck.live()) return;
    const slides = await slideBuilds(deck);
    const over: string[] = [];
    for (const [width, height] of WINDOWS) {
      // One page a window: a slide's address names it at its first build, as opening the deck
      // there does, so a page loaded once walks every slide.
      const view = await deck.open(
        `/slides/give-me-temporal/#${slides[0]!.id}`,
        `#${slides[0]!.id} .gmt-slide-title`,
        width,
        height,
      );
      // No motion, so the last build is fully drawn when its step is current.
      await view.emulateMedia({ reducedMotion: "reduce" });
      for (const { id, presses } of slides) {
        await view.evaluate((slideId) => {
          location.hash = slideId;
        }, id);
        await view.waitForSelector(`#${id}[data-shown]`);
        for (let n = 1; n <= presses; n++) {
          await view.keyboard.press("ArrowRight");
          await view.waitForSelector(
            `#${id} .gmt-steps > span[data-step="${n}"][data-current="true"]`,
          );
        }
        // The stack measures and slides on the next frames; let it settle before measuring.
        await view.evaluate(
          () =>
            new Promise((done) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => setTimeout(done, 300)),
              ),
            ),
        );
        const m = await view.evaluate((slideId) => {
          const slide = document.getElementById(slideId)!;
          const shown = (el: Element) => {
            // A piece the stack slid off the top is still on the slide, above it, not below.
            for (
              let e: Element | null = el;
              e && e !== slide;
              e = e.parentElement
            ) {
              const css = getComputedStyle(e);
              if (css.display === "none" || css.visibility === "hidden")
                return false;
              if (e.matches(".gmt-notes, .gmt-steps, .gmt-sr-only"))
                return false;
            }
            return true;
          };
          let bottom = 0;
          let what = "";
          for (const el of slide.querySelectorAll("*")) {
            const r = el.getBoundingClientRect();
            if (r.width < 1 || r.height < 1 || !shown(el)) continue;
            const leaf =
              el.matches("img, svg, canvas, video") ||
              [...el.childNodes].some(
                (c) =>
                  c.nodeType === Node.TEXT_NODE && c.textContent!.trim() !== "",
              );
            // A frame that clips its content (a page shown inside the slide) cuts it off at its own edge.
            let seen = r.bottom;
            for (
              let e = el.parentElement;
              e && e !== slide;
              e = e.parentElement
            ) {
              if (getComputedStyle(e).overflowY !== "visible")
                seen = Math.min(seen, e.getBoundingClientRect().bottom);
            }
            if (leaf && seen > r.top && seen > bottom) {
              bottom = seen;
              what = (el.textContent ?? el.tagName)
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 40);
            }
          }
          // Text the reader cannot read across: clipped by an ancestor, past its container's right
          // edge, or squeezed so narrow that a word stacks a letter a line.
          const sideways: string[] = [];
          const words = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
          for (let t = words.nextNode(); t; t = words.nextNode()) {
            const text = t.textContent!.replace(/\s+/g, " ").trim();
            const host = t.parentElement;
            if (text === "" || !host || !shown(host)) continue;
            const range = document.createRange();
            range.selectNodeContents(t);
            const r = range.getBoundingClientRect();
            if (r.width < 1 || r.height < 1) continue;
            // Text kept for assistive technology, or a piece collapsed to nothing, is not on screen.
            let unseen = false;
            for (
              let e: Element | null = host;
              e && e !== slide;
              e = e.parentElement
            ) {
              const edge = e.getBoundingClientRect();
              if (edge.width < 3 || edge.height < 3) unseen = true;
            }
            if (unseen) continue;
            const name = text.slice(0, 30);
            const box = host.getBoundingClientRect();
            const px = parseFloat(getComputedStyle(host).fontSize);
            if (text.length > 3 && box.width < 2 * px)
              sideways.push(
                `"${name}" is only ${Math.round(box.width)}px wide`,
              );
            // The box the text sits in: the nearest ancestor that is not just a run of text.
            let holder: Element = host;
            while (
              holder !== slide &&
              ["inline", "contents"].includes(getComputedStyle(holder).display)
            )
              holder = holder.parentElement!;
            // An HTML box is read in its own frame: a turned box (the leaf that tears away) and its
            // text are not the same height, so their upright bounds differ in width though nothing
            // spills. An SVG `text` has no such frame and is its own box.
            if (
              holder instanceof HTMLElement
                ? holder.scrollWidth > holder.clientWidth + 1
                : r.right > holder.getBoundingClientRect().right + 1
            )
              sideways.push(`"${name}" runs past its own box`);
            for (
              let e: Element | null = host;
              e && e !== slide;
              e = e.parentElement
            ) {
              const css = getComputedStyle(e);
              const edge = e.getBoundingClientRect();
              if (
                css.overflowX !== "visible" &&
                (r.right > edge.right + 1 || r.left < edge.left - 1)
              ) {
                sideways.push(
                  `"${name}" is clipped by its ${e.className || e.tagName}`,
                );
                break;
              }
              if (
                e !== host &&
                e.matches(".gmt-deck-panel") &&
                r.right > edge.right + 1
              ) {
                sideways.push(`"${name}" runs past its panel's right edge`);
                break;
              }
            }
          }
          return {
            bottom,
            limit: slide.getBoundingClientRect().bottom,
            what,
            sideways,
          };
        }, id);
        if (m.bottom > m.limit + 1)
          over.push(
            `${width}x${height} ${id} press ${presses}: ${Math.round(m.bottom - m.limit)}px below, at "${m.what}"`,
          );
        for (const text of new Set(m.sideways))
          over.push(`${width}x${height} ${id} press ${presses}: ${text}`);
      }
      await view.close();
    }
    expect(over).toEqual([]);
  }, 600_000);
});
