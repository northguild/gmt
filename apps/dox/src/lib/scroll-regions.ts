/**
 * Makes a code block or a table that scrolls reachable from the keyboard.
 *
 * A box that scrolls but cannot take focus leaves a keyboard reader no way to read the
 * clipped part (WCAG 2.1.1, axe `scrollable-region-focusable`). The Expressive Code blocks,
 * the scenario snippets and any table scroll inside their own box on a narrow
 * screen. This module gives such a box what it needs, and only while it overflows:
 *
 * - `tabindex="0"`, so the arrow keys scroll it.
 * - A name that says which way it scrolls. A code block gets `role="region"` and an
 *   `aria-label` ("Code, scrolls sideways"). A table keeps its own role, so a screen reader still
 *   announces its rows, columns and headers, and gets an `aria-label` ("Scrolls sideways") only
 *   when it has no name of its own (a caption, `aria-label`, `aria-labelledby` or `title`). A
 *   widget's `[data-scrolls]` value gets no name (see `CANDIDATES`).
 * - `data-scroll-region`, which `gmt-a11y.css` turns into a visible focus ring. Its value lists
 *   the attributes this module added, and only those are removed when the box fits again: an
 *   author's own tab stop, role or name is kept.
 *
 * A box that fits gets none of them: a tab stop and a landmark with nothing to scroll is noise.
 *
 * Generated option and member tables have their own wiring (`ref-table.ts`). The `/dox/` rail
 * is React-owned and does the same in `DoxChat.tsx`.
 *
 * Plain DOM, no framework. The state is re-read when the box or its content changes size, and
 * when text or nodes inside it are replaced (a live value written in place, one level down, fires
 * no resize entry for the box). A box a widget renders after the mount, or renders again, is
 * picked up by a `MutationObserver` on the root, so the order of the mount scripts does not
 * matter. A box is read a second time after the next frame, and when a `<details>` around it
 * opens, because the first read of a box the browser has not laid out yet can say it fits.
 *
 * Reading a box's size makes the browser lay the page out, and a write between two reads makes it
 * do so again. So every pass reads all its boxes first and then writes, and a box a mutation
 * names is read after the next paint, when the layout is already done, never inside the change
 * that made it (a slide change or a typed line would otherwise pay for a layout of its own).
 */

import { play } from "./slides/frames";

/**
 * `[data-scrolls]` is a box a widget lets scroll sideways when its text is wider than it: a
 * signal plate's value. It takes a tab stop and nothing else: it keeps its own role (a
 * definition), and it gets no name, because a screen reader reads the whole value whatever the
 * box shows, and a name would be read in place of the value.
 */
const CANDIDATES = "pre, table, [data-scrolls]";
const SLACK_PX = 1;

function labelFor(el: HTMLElement, sideways: boolean, upDown: boolean): string {
  const how =
    sideways && upDown
      ? "scrolls in both directions"
      : sideways
        ? "scrolls sideways"
        : "scrolls up and down";
  return el.tagName === "PRE"
    ? `Code, ${how}`
    : how[0].toUpperCase() + how.slice(1);
}

/** Whether a table has a name of its own; an `aria-label` this module set does not count. */
function namedTable(table: HTMLTableElement, owned: Set<string>): boolean {
  return Boolean(
    table.caption?.textContent?.trim() ||
    table.hasAttribute("aria-labelledby") ||
    table.title ||
    (table.hasAttribute("aria-label") && !owned.has("aria-label")),
  );
}

interface Overflow {
  sideways: boolean;
  upDown: boolean;
}

function measure(el: HTMLElement): Overflow {
  return {
    sideways: el.scrollWidth > el.clientWidth + SLACK_PX,
    upDown: el.scrollHeight > el.clientHeight + SLACK_PX,
  };
}

function apply(el: HTMLElement, { sideways, upDown }: Overflow): void {
  const owned = new Set(
    (el.dataset.scrollRegion ?? "").split(" ").filter(Boolean),
  );
  if (!sideways && !upDown) {
    if ("scrollRegion" in el.dataset) {
      for (const name of owned) el.removeAttribute(name);
      delete el.dataset.scrollRegion;
    }
    return;
  }
  // An author's own tab stop, role or name is kept.
  const set = (name: string, value: string) => {
    if (el.hasAttribute(name) && !owned.has(name)) return;
    el.setAttribute(name, value);
    owned.add(name);
  };
  set("tabindex", "0");
  if (el.tagName === "PRE") set("role", "region");
  if (
    el.tagName === "PRE" ||
    (el.tagName === "TABLE" && !namedTable(el as HTMLTableElement, owned))
  ) {
    set("aria-label", labelFor(el, sideways, upDown));
  }
  el.dataset.scrollRegion = [...owned].join(" ");
}

/** Reads every box, then writes every box, so the page is laid out once for the lot. */
function update(boxes: Iterable<HTMLElement>): void {
  const read = [...boxes]
    .filter((box) => box.isConnected)
    .map((box) => [box, measure(box)] as const);
  for (const [box, overflow] of read) apply(box, overflow);
}

/** One observer for every box, made on first use; null where the browser has none. */
let resize: ResizeObserver | null | undefined;

function resizeObserver(): ResizeObserver | null {
  if (resize === undefined) {
    resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver((entries) => {
            const boxes = new Set<HTMLElement>();
            for (const entry of entries) {
              const box = entry.target.closest<HTMLElement>(CANDIDATES);
              if (box) boxes.add(box);
            }
            update(boxes);
          });
  }
  return resize;
}

/** The boxes waiting for the read after the next paint. */
const pending = new Set<HTMLElement>();

/**
 * Reads `boxes` after the next paint: the frame's layout is done by then, so the read costs
 * none of its own. With no frames to wait for, it reads on the next task.
 */
function readAfterPaint(boxes: Iterable<HTMLElement>): void {
  const first = pending.size === 0;
  for (const box of boxes) pending.add(box);
  if (!first || pending.size === 0) return;
  const flush = () =>
    setTimeout(() => {
      const due = [...pending];
      pending.clear();
      update(due);
    }, 0);
  // One frame on the shared loop: `play` with no duration finishes on the next frame stamp.
  if (typeof requestAnimationFrame === "undefined") flush();
  else play(window, 0, () => {}, flush);
}

/**
 * Reads the boxes now, and again after the next paint. A box inserted inside a closed
 * `<details>` (or any subtree the browser has not laid out yet) can report a content width of 0
 * on its first read, and the box does not resize afterwards, so no observer would report it.
 * The second read is after the browser has laid the box out.
 */
function read(boxes: HTMLElement[]): void {
  update(boxes);
  readAfterPaint(boxes);
}

function isWired(box: HTMLElement): boolean {
  return "scrollRegionWired" in box.dataset;
}

/** Starts watching `box`; true when it was not watched before. */
function wire(box: HTMLElement): boolean {
  if (isWired(box)) return false;
  box.dataset.scrollRegionWired = "";
  const observer = resizeObserver();
  observer?.observe(box);
  // Content that grows without the box resizing (a table body filled after mount).
  for (const child of Array.from(box.children)) observer?.observe(child);
  return true;
}

function unwire(box: HTMLElement): void {
  if (!isWired(box)) return;
  delete box.dataset.scrollRegionWired;
  resize?.unobserve(box);
  for (const child of Array.from(box.children)) resize?.unobserve(child);
}

function boxesIn(el: Element): HTMLElement[] {
  const inside = Array.from(el.querySelectorAll<HTMLElement>(CANDIDATES));
  return el.matches(CANDIDATES) ? [el as HTMLElement, ...inside] : inside;
}

function onMutations(records: MutationRecord[]): void {
  // Each box that changed is read once per callback, however many records name it (text
  // streamed into a `<pre>` is one record per chunk).
  const changed = new Set<HTMLElement>();
  for (const record of records) {
    // A wired box whose content was replaced: watch the new children, and re-read it now.
    const { target } = record;
    const parentBox =
      target instanceof HTMLElement && isWired(target) ? target : null;
    // Text swapped deeper inside a wired box (a span in a plate value) changes the width of the
    // content without a resize entry for the box, so the nearest wired box above is re-read too.
    const owner =
      parentBox ??
      (target instanceof Element
        ? target.closest<HTMLElement>(CANDIDATES)
        : null);
    if (owner && isWired(owner)) changed.add(owner);
    for (const node of Array.from(record.removedNodes)) {
      if (!(node instanceof Element) || node.isConnected) continue;
      resize?.unobserve(node);
      for (const box of boxesIn(node)) unwire(box);
    }
    for (const node of Array.from(record.addedNodes)) {
      if (!(node instanceof Element) || !node.isConnected) continue;
      if (parentBox) resize?.observe(node);
      for (const box of boxesIn(node)) if (wire(box)) changed.add(box);
    }
  }
  readAfterPaint(changed);
}

let mutations: MutationObserver | undefined;
/** The roots that already listen for `toggle`. */
const toggled = new WeakSet<object>();

/**
 * Wires every scrolling code block and table under `root`, now and as widgets add them. Safe to
 * call twice.
 */
export function mountScrollRegions(root: ParentNode = document): void {
  read(Array.from(root.querySelectorAll<HTMLElement>(CANDIDATES)).filter(wire));
  if (typeof MutationObserver === "undefined") return;
  mutations ??= new MutationObserver(onMutations);
  mutations.observe(root, { childList: true, subtree: true });
  // Opening a `<details>` lays out the boxes inside it, which may now overflow. The event does
  // not bubble, so it is caught on the way down.
  if (root instanceof Node && !toggled.has(root)) {
    toggled.add(root);
    root.addEventListener(
      "toggle",
      function readOpenedBoxes(event) {
        if (!(event.target instanceof Element)) return;
        read(boxesIn(event.target).filter(isWired));
      },
      true,
    );
  }
}
