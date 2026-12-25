/**
 * carousel: pages that share one place, one shown at a time, with previous and next buttons and a
 * row of dots.
 *
 * Pattern: Carousel, tabbed https://www.w3.org/WAI/ARIA/apg/patterns/carousel/, without autoplay.
 * The page renders the pages, the two buttons, an empty element for the dots and a polite live
 * region; `wireCarousel` writes the rest: the roles, the dots, the shown page, the button names
 * and the ways to move.
 *
 * - **Roles.** The root is a `region` described as a carousel. The dots are a `tablist`, one `tab`
 *   per page, named by the page's `label`. Each page is a `tabpanel` described as a slide, named
 *   "<label>, <n> of <total>", and in the tab order, so a page that scrolls can be scrolled from
 *   the keyboard.
 * - **Shown and hidden.** The shown page carries `data-shown`. A page that closes is `inert` at
 *   once and loses `data-shown` when `leave` calls `hide` (at once without `leave`); the page's
 *   CSS hides what lacks it. The pages keep their boxes, so the place is as tall as the tallest.
 * - **Buttons.** Each is named "Previous: <label>" or "Next: <label>" after the page it opens. One
 *   with no page to open carries `data-off` and leaves the tab order; the page's CSS keeps its
 *   space. If it had focus, focus moves to the other button, quietly: the button carries
 *   `data-quiet-focus` until it loses focus or is pressed, so its focus ring shows without the
 *   sonar ping that a reader's own focus plays.
 * - **Keys.** On the dots, Left and Right move to the previous and next dot and Home and End to
 *   the first and last; the page follows the focus. Elsewhere inside `keyArea` Left and Right
 *   change the page, except in a text field or in something that scrolls sideways.
 * - **Focus.** When the page that holds focus closes, focus moves to the page that opens, quietly
 *   as above, so a page that fills the screen need not ring itself on every page turn.
 * - **Steps.** A page can hold steps (a slide's builds). With `steps`, the buttons and `step` walk
 *   the shown page's steps first and open the next page only when `step` answers `false`. A button
 *   with steps left in its direction is not off and is named "Next build" or "Previous build". The
 *   steps are the caller's: it shows them and answers `step`, and calls `refresh` when they change
 *   without the carousel's help. A step never reaches `live` and never calls `onSelect`.
 * - **Reach.** With `reach`, only that many pages from the first can open (a locked deck shows its
 *   first slide alone): the dots past it are hidden and the buttons, keys and wheel stop at it.
 * - **Wheel.** Over `wheelArea`, while `wheel()` is true, a page that scrolls scrolls first. A
 *   gesture that starts at the page's end steps to the next page and one that starts at its top to
 *   the previous. One gesture moves one page: after a step the wheel is held until it has been
 *   quiet for 220 ms and 650 ms have passed, and a held gesture is cancelled so momentum never
 *   scrolls the new page. Stepping back by the wheel opens the page at its end. A wheel with Ctrl
 *   held (a trackpad pinch is one) zooms the page, so it is left alone.
 *
 * Time comes from `now` (default `performance.now`) and nothing here sets a timer, so the wheel
 * is exact under a stubbed clock and a destroyed carousel leaves nothing behind.
 */
import { html, setHtml, type SafeHtml } from "./html";
import styles from "./carousel.module.css";

export interface CarouselPage {
  el: HTMLElement;
  /** The page's name: its dot's name, the buttons' and what the live region says. */
  label: string;
  /**
   * A spare: held back for questions, after the pages of the main run. Its dot carries `data-spare`
   * and a gap before the first spare, and it is counted apart ("spare 1 of 2").
   */
  spare?: boolean;
}

/** What moved the carousel. */
export type CarouselBy = "api" | "control" | "key" | "wheel";

/** What a page holds that the buttons walk before they change page: a slide's builds. */
export interface CarouselSteps {
  /** How many steps the page at `index` has. */
  count(index: number): number;
  /** How many steps of the shown page are taken, from 0 to `count`. */
  current(): number;
  /**
   * Takes one step forward (`1`) or back (`-1`) on the shown page. Answers `false`, taking none,
   * when the page has no step left that way, so the carousel changes page instead.
   */
  step(delta: 1 | -1, by: CarouselBy): boolean;
}

export interface CarouselWire {
  signal: AbortSignal;
  pages: CarouselPage[];
  prev: HTMLButtonElement;
  next: HTMLButtonElement;
  /** An empty element; the dots are rendered into it. */
  dots: HTMLElement;
  /** A polite live region; it says the page that opens. */
  live: HTMLElement;
  /** Where Left and Right change the page. Without it the page owns the keys. */
  keyArea?: HTMLElement;
  /** Where the wheel steps the pages. Without it the wheel does nothing. */
  wheelArea?: HTMLElement;
  /** Whether the wheel steps the pages now. Defaults to always. */
  wheel?: () => boolean;
  /** The region's name. */
  label: string;
  /** The prefix of the ids written on pages that have none. */
  idPrefix: string;
  /** The page shown first. Defaults to 0. */
  start?: number;
  /**
   * Each tab shows its page's label as text, in a bordered chip, and the text is its name. For
   * a few pages whose names a reader should see at once; the dots stay for a long row.
   */
  named?: boolean;
  /** Steps within a page, taken before the page changes. */
  steps?: CarouselSteps;
  /**
   * How many pages, from the first, can open now: a page past it has no dot, and no button, key or
   * wheel reaches it. Defaults to every page. Call `refresh` when it changes.
   */
  reach?: () => number;
  /**
   * The page the buttons, keys and wheel reach from `index` going `delta`, or `null` for none.
   * Defaults to the next page in the row; the dots' arrow keys always move to the next dot.
   */
  neighbour?: (index: number, delta: 1 | -1) => number | null;
  /** What `live` says when a page opens. Defaults to "<label>, <n> of <total>". */
  announce?: (label: string, index: number, total: number) => string;
  /** The clock, in milliseconds. Defaults to `performance.now`. */
  now?: () => number;
  /**
   * Called after the shown page changes, once the new one is shown and before the buttons and the
   * live region are redrawn.
   */
  onSelect?: (index: number, previous: number, by: CarouselBy) => void;
  /**
   * Called to hide the page that has just closed. Call `hide` when it is ready: after a fade, say.
   * Without it the page hides at once. `hide` does nothing if the page has opened again.
   */
  leave?: (el: HTMLElement, hide: () => void) => void;
  /**
   * Called with the whole change of page (the new page shown, the old one hidden, `onSelect`, the
   * buttons and the live region) so the caller can run it later or inside a view transition. It must
   * run `commit` exactly once. The shown index is already the new one when it is called; without it
   * the change runs at once.
   */
  transition?: (
    commit: () => void,
    change: { from: number; to: number; by: CarouselBy },
  ) => void;
}

export interface CarouselHandle {
  /** The shown page. */
  readonly index: number;
  select(index: number, by?: CarouselBy): void;
  /**
   * One step forward or back: a step of the shown page when `steps` has one, else the next or
   * previous page. What the buttons do.
   */
  step(delta: 1 | -1, by?: CarouselBy): void;
  /** Redraws the buttons and names after the caller's steps or page labels changed. */
  refresh(): void;
}

/** A wheel gesture needs this much movement, in pixels, to step. */
const STEP_PX = 40;
/** The wheel must have been quiet this long, in milliseconds, for a gesture to be fresh. */
const QUIET_MS = 220;
/** After a step the wheel stays held at least this long, in milliseconds. */
const HOLD_MS = 650;
/** A line is this many pixels. */
const LINE_PX = 16;
const PAGE_PX = 400;

const TEXT_FIELD = "input, textarea, select, [contenteditable]";

/** The dots: one tab per page, the `current` one selected. */
export function carouselDots(
  pages: readonly { id: string; label: string; spare?: boolean }[],
  current: number,
  o: { named?: boolean } = {},
): SafeHtml {
  return html`${pages.map(
    (p, i) =>
      html`<button type="button" role="tab" class="${styles.dot}" data-dot="${String(i)}"${o.named ? html` data-named` : ""}${p.spare ? html` data-spare` : ""}${p.spare && !pages[i - 1]?.spare ? html` data-spare-first` : ""}
        ${o.named ? "" : html`aria-label="${p.label}"`} aria-controls="${p.id}" aria-selected="${String(i === current)}"
        tabindex="${i === current ? "0" : "-1"}">${o.named ? p.label : ""}</button>`,
  )}`;
}

/**
 * Focus the reader did not move: `data-quiet-focus` on `el` until it blurs, so its CSS can hold
 * back the ring.
 */
export function markQuietFocus(el: HTMLElement): void {
  el.setAttribute("data-quiet-focus", "");
  el.addEventListener("blur", () => el.removeAttribute("data-quiet-focus"), {
    once: true,
  });
}

/** Focus moved by script, quietly (`markQuietFocus`). */
function quietFocus(el: HTMLElement): void {
  markQuietFocus(el);
  el.focus({ preventScroll: true });
}

/** Whether `el`, or a box it sits in inside `area`, scrolls sideways. */
function scrollsSideways(el: Element, area: Element): boolean {
  for (let n: Element | null = el; n && n !== area; n = n.parentElement) {
    if (n.scrollWidth <= n.clientWidth) continue;
    const x = getComputedStyle(n).overflowX;
    if (x === "auto" || x === "scroll") return true;
  }
  return false;
}

export function wireCarousel(
  root: HTMLElement,
  o: CarouselWire,
): CarouselHandle {
  const { signal, pages, prev, next, dots, live, keyArea } = o;
  const steps = o.steps;
  if (pages.length < 2) throw new Error("carousel needs at least two pages");
  const now = o.now ?? (() => performance.now());
  const doc = root.ownerDocument;
  const total = pages.length;
  const spares = pages.filter((p) => p.spare).length;
  /** "3 of 21" for a main page, "spare 1 of 2" for a spare. */
  const position = (i: number): string =>
    pages[i].spare
      ? `spare ${i - (total - spares) + 1} of ${spares}`
      : `${i + 1} of ${total - spares}`;

  // What the wire changes, so destroying it puts the page back as it was.
  const kept = pages.map((p) => ({
    id: p.el.getAttribute("id"),
    tabindex: p.el.getAttribute("tabindex"),
  }));
  const keptNames = [prev, next].map((b) => b.getAttribute("aria-label"));

  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "carousel");
  root.setAttribute("aria-label", o.label);
  pages.forEach((p, i) => {
    if (!p.el.id) p.el.id = `${o.idPrefix}-page-${i + 1}`;
    p.el.setAttribute("role", "tabpanel");
    p.el.setAttribute("aria-roledescription", "slide");
    p.el.setAttribute("aria-label", `${p.label}, ${position(i)}`);
    p.el.tabIndex = 0;
  });

  /** The page a step goes to from `from`, or -1. */
  const around = (from: number, delta: 1 | -1): number => {
    const to = o.neighbour ? o.neighbour(from, delta) : from + delta;
    return to === null || to < 0 || to > end() ? -1 : to;
  };
  /** The last page that can open now. */
  const end = (): number =>
    Math.max(0, Math.min(total, Math.trunc(o.reach?.() ?? total)) - 1);
  let index = Math.max(0, Math.min(end(), o.start ?? 0));
  dots.setAttribute("role", "tablist");
  dots.setAttribute("aria-label", o.label);
  setHtml(
    dots,
    carouselDots(
      pages.map((p) => ({ id: p.el.id, label: p.label, spare: p.spare })),
      index,
      { named: o.named === true },
    ),
  );
  const tabs = Array.from(
    dots.querySelectorAll<HTMLButtonElement>("button[data-dot]"),
  );

  // Which close is current for each page, so a page that opens again is not hidden late.
  const closing = pages.map(() => 0);
  const show = (el: HTMLElement): void => {
    el.inert = false;
    el.toggleAttribute("data-shown", true);
  };
  const hideNow = (el: HTMLElement): void => {
    el.inert = true;
    el.removeAttribute("data-shown");
  };
  pages.forEach((p, i) => (i === index ? show(p.el) : hideNow(p.el)));

  const refresh = (announce: boolean): void => {
    const focused = doc.activeElement;
    const taken = steps?.current() ?? 0;
    const left = steps ? steps.count(index) - taken : 0;
    for (const [button, n, word, inPage] of [
      [prev, around(index, -1), "Previous", taken > 0],
      [next, around(index, 1), "Next", left > 0],
    ] as const) {
      const target = n >= 0 ? pages[n] : undefined;
      button.toggleAttribute("data-off", target === undefined && !inPage);
      if (inPage) {
        button.removeAttribute("tabindex");
        button.setAttribute("aria-label", `${word} build`);
        button.setAttribute("aria-controls", pages[index].el.id);
        continue;
      }
      if (target === undefined) {
        button.tabIndex = -1;
        continue;
      }
      button.removeAttribute("tabindex");
      button.setAttribute("aria-label", `${word}: ${target.label}`);
      button.setAttribute("aria-controls", target.el.id);
    }
    tabs.forEach((tab, i) => {
      const { el, label } = pages[i];
      const name = `${label}, ${position(i)}`;
      if (el.getAttribute("aria-label") !== name)
        el.setAttribute("aria-label", name);
      if (o.named !== true) tab.setAttribute("aria-label", label);
      else if (tab.textContent !== label) {
        /* The sheet keeps the room of the name it had, so the tabs never wrap afresh. */
        tab.dataset.room = tab.textContent ?? "";
        tab.textContent = label;
      }
      tab.hidden = i > end();
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    const lost = [prev, next].find(
      (b) => b === focused && b.hasAttribute("data-off"),
    );
    if (lost) {
      const to = lost === next ? prev : next;
      quietFocus(to);
    }
    if (announce)
      live.textContent =
        o.announce?.(pages[index].label, index, total) ??
        `${pages[index].label}, ${position(index)}`;
  };

  const select = (target: number, by: CarouselBy = "api"): void => {
    const to = Math.max(0, Math.min(end(), target));
    if (to === index) return;
    const from = index;
    index = to;
    const commit = (): void => {
      const leaving = pages[from].el;
      const held = leaving.contains(doc.activeElement);
      closing[to]++;
      show(pages[to].el);
      leaving.inert = true;
      const token = ++closing[from];
      const hide = (): void => {
        if (closing[from] === token) hideNow(leaving);
      };
      if (o.leave) o.leave(leaving, hide);
      else hide();
      // `onSelect` first: a caller with `steps` sets the new page's steps there, and the buttons
      // are named from them.
      o.onSelect?.(to, from, by);
      refresh(true);
      if (held) quietFocus(pages[to].el);
    };
    if (o.transition) o.transition(commit, { from, to, by });
    else commit();
  };

  const step = (delta: 1 | -1, by: CarouselBy = "api"): void => {
    if (steps?.step(delta, by)) refresh(false);
    else {
      const to = around(index, delta);
      if (to !== -1) select(to, by);
    }
  };

  prev.addEventListener("click", () => step(-1, "control"), { signal });
  next.addEventListener("click", () => step(1, "control"), { signal });
  tabs.forEach((tab, i) =>
    tab.addEventListener("click", () => select(i, "control"), { signal }),
  );

  dots.addEventListener(
    "keydown",
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const to =
        event.key === "ArrowLeft"
          ? index - 1
          : event.key === "ArrowRight"
            ? index + 1
            : event.key === "Home"
              ? 0
              : event.key === "End"
                ? end()
                : null;
      if (to === null) return;
      event.preventDefault();
      select(to, "key");
      tabs[index]?.focus();
    },
    { signal },
  );

  if (keyArea)
    keyArea.addEventListener(
      "keydown",
      (event) => {
        if (
          event.defaultPrevented ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        )
          return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        const t = event.target;
        if (t instanceof Element) {
          if (dots.contains(t) || t.closest(TEXT_FIELD)) return;
          if (scrollsSideways(t, keyArea)) return;
        }
        event.preventDefault();
        select(index + (event.key === "ArrowRight" ? 1 : -1), "key");
      },
      { signal },
    );

  if (o.wheelArea) {
    const active = o.wheel ?? (() => true);
    let acc = 0;
    let held = false;
    let stepAt = 0;
    let lastActivity = Number.NEGATIVE_INFINITY;
    // The direction a fresh gesture may step in: it began at that edge of the page.
    let armed = 0;
    const markActivity = (): void => {
      lastActivity = now();
    };
    for (const p of pages)
      p.el.addEventListener("scroll", markActivity, { signal, passive: true });
    o.wheelArea.addEventListener(
      "wheel",
      (event) => {
        // A pinch on a trackpad and Ctrl with the wheel both arrive as a wheel with `ctrlKey`:
        // they zoom the page, so they are the browser's.
        if (!active() || event.ctrlKey) return;
        const t = now();
        const raw =
          Math.abs(event.deltaY) >= Math.abs(event.deltaX)
            ? event.deltaY
            : event.deltaX;
        const d =
          raw *
          (event.deltaMode === 1
            ? LINE_PX
            : event.deltaMode === 2
              ? PAGE_PX
              : 1);
        if (held) {
          if (t - lastActivity >= QUIET_MS && t - stepAt >= HOLD_MS)
            held = false;
          else {
            lastActivity = t;
            event.preventDefault();
            return;
          }
        }
        const gap = t - lastActivity;
        lastActivity = t;
        if (d === 0) return;
        const dir = d > 0 ? 1 : -1;
        const el = pages[index].el;
        const atEdge =
          dir > 0
            ? el.scrollTop + el.clientHeight >= el.scrollHeight - 1
            : el.scrollTop <= 0;
        // A gesture counts only if it begins at the edge it leaves by, so momentum from a scroll
        // that reached the edge never turns the page.
        if (gap >= QUIET_MS) {
          acc = 0;
          armed = atEdge ? dir : 0;
        }
        const to = around(index, dir > 0 ? 1 : -1);
        if (armed !== dir || !atEdge || to === -1) {
          acc = 0;
          if (!atEdge || armed !== dir) armed = 0;
          return;
        }
        event.preventDefault();
        acc += d;
        if (Math.abs(acc) < STEP_PX) return;
        acc = 0;
        held = true;
        stepAt = t;
        select(to, "wheel");
        const opened = pages[index].el;
        opened.scrollTop = dir > 0 ? 0 : opened.scrollHeight;
      },
      { signal, passive: false },
    );
  }

  signal.addEventListener(
    "abort",
    () => {
      // A close still fading must not hide its page after the reset below.
      closing.forEach((_, i) => closing[i]++);
      root.removeAttribute("role");
      root.removeAttribute("aria-roledescription");
      root.removeAttribute("aria-label");
      dots.removeAttribute("role");
      dots.removeAttribute("aria-label");
      dots.replaceChildren();
      live.textContent = "";
      [prev, next].forEach((b, i) => {
        b.removeAttribute("data-off");
        b.removeAttribute("tabindex");
        b.removeAttribute("aria-controls");
        b.removeAttribute("data-quiet-focus");
        const name = keptNames[i];
        if (typeof name === "string") b.setAttribute("aria-label", name);
        else b.removeAttribute("aria-label");
      });
      pages.forEach((p, i) => {
        const { id, tabindex } = kept[i];
        if (id === null) p.el.removeAttribute("id");
        if (tabindex === null) p.el.removeAttribute("tabindex");
        else p.el.setAttribute("tabindex", tabindex);
        p.el.removeAttribute("role");
        p.el.removeAttribute("aria-roledescription");
        p.el.removeAttribute("aria-label");
        p.el.removeAttribute("data-shown");
        p.el.removeAttribute("data-quiet-focus");
        p.el.inert = false;
      });
      // A loop of its own: `scrollTop` makes the browser lay the page out, so set between the
      // writes above it lays out once a page, which a redraw on every slider step feels.
      for (const p of pages) p.el.scrollTop = 0;
    },
    { once: true },
  );

  refresh(false);
  return {
    get index() {
      return index;
    },
    select,
    step,
    refresh: () => refresh(false),
  };
}
