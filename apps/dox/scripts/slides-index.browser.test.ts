import { testEngines } from "./lib/browser-launch.mjs";
import { useDeckBrowser } from "./lib/deck-browser";
import { distDirOrSkip, useDistServer } from "./dist-dir";

/**
 * The `/slides/` index lays decks out as a grid of bevelled cards, not one strip across the page.
 * jsdom has no layout, so this reads the built page in a browser.
 */

const dist = distDirOrSkip();
const ENGINES = testEngines();
const REM = 16;

const baseUrl = useDistServer(dist);

describe.each(ENGINES)("/slides/ index in %s", (_name, type) => {
  const deck = useDeckBrowser(type, dist, baseUrl);

  const open = (width: number, height: number) =>
    deck.open(`/slides/`, ".gmt-deck-card", width, height);

  it("keeps one card at card width, on the grid's left edge, at 1440 px", async () => {
    if (!deck.live()) return;
    const view = await open(1440, 900);
    const m = await view.evaluate(() => {
      const list = document.querySelector<HTMLElement>(".gmt-deck-index");
      const card = document.querySelector<HTMLElement>(".gmt-deck-card");
      if (!list || !card) throw new Error("no deck grid");
      const gap = parseFloat(getComputedStyle(list).columnGap);
      return {
        cardWidth: card.getBoundingClientRect().width,
        cardLeft: card.getBoundingClientRect().left,
        listLeft: list.getBoundingClientRect().left,
        gap,
        tracks: getComputedStyle(list).gridTemplateColumns.split(" ").length,
      };
    });
    expect(m.cardWidth).toBeLessThanOrEqual(30 * REM + m.gap);
    expect(m.cardLeft).toBeCloseTo(m.listLeft, 0);
    expect(m.tracks).toBeGreaterThan(1);
  }, 60_000);

  it("fills the content width at 390 px with nothing overflowing", async () => {
    if (!deck.live()) return;
    const view = await open(390, 844);
    const m = await view.evaluate(() => {
      const list = document.querySelector<HTMLElement>(".gmt-deck-index");
      const card = document.querySelector<HTMLElement>(".gmt-deck-card");
      if (!list || !card) throw new Error("no deck grid");
      const box = card.getBoundingClientRect();
      const overflowing = [...card.querySelectorAll("*")].filter(
        (el) => el.getBoundingClientRect().right > box.right + 0.5,
      ).length;
      return {
        cardWidth: box.width,
        listWidth: list.getBoundingClientRect().width,
        overflowing,
        pageOverflow:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });
    expect(m.cardWidth).toBeCloseTo(m.listWidth, 0);
    expect(m.overflowing).toBe(0);
    expect(m.pageOverflow).toBeLessThanOrEqual(0);
  }, 60_000);

  it("draws a full bevelled border and plain text inside the card", async () => {
    if (!deck.live()) return;
    const view = await open(1440, 900);
    const m = await view.evaluate(() => {
      const card = document.querySelector<HTMLElement>(".gmt-deck-card");
      if (!card) throw new Error("no card");
      const style = getComputedStyle(card);
      const plain = (el: Element | null) => {
        if (!el) throw new Error("card text missing");
        const s = getComputedStyle(el);
        return { image: s.backgroundImage, clip: s.clipPath };
      };
      return {
        left: style.borderLeftColor,
        right: style.borderRightColor,
        corner: (style as unknown as { cornerShape?: string }).cornerShape,
        supported: CSS.supports("corner-shape", "bevel"),
        label: plain(card.querySelector(".gmt-deck-card-label")),
        title: plain(card.querySelector(".gmt-deck-card-title")),
      };
    });
    expect(m.left).toBe(m.right);
    // Chromium serialises the computed `bevel` keyword as `superellipse(0)`.
    if (m.supported) expect(["bevel", "superellipse(0)"]).toContain(m.corner);
    for (const part of [m.label, m.title]) {
      expect(part.image).toBe("none");
      expect(part.clip).toBe("none");
    }
  }, 60_000);
});
