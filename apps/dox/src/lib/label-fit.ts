/**
 * Keeps the text of a drawn timeline (axis ticks, lane times, bar labels) from
 * colliding, by measuring it and thinning or flipping rather than shrinking
 * the type below the 12px floor. The geometry is pure and unit-tested; the DOM
 * helpers only measure and toggle attributes.
 *
 * No gmt import, no `dox-tools`, no `zod`, no `ai`.
 */

/** A horizontal extent in px, in any one coordinate space. */
interface Span {
  left: number;
  right: number;
}

/**
 * Which spans may stay visible. Kept spans (`kept[i]`) are placed first, in order, each when it
 * fits inside `limit` and clears the kept spans before it by `gap`. The rest are then thinned
 * greedily from the left: a span stays when it starts at least `gap` past the last span placed
 * to its left and clears every kept span. With no kept span this is the plain greedy pass. Input
 * order is by position, as ticks are written.
 *
 * A fixed span (`fixed[i]`) is never thinned, however close its neighbours: the caller knows its
 * texts do not overlap. Every other span gives way to it.
 */
export function thinSpans(
  spans: readonly Span[],
  gap = 8,
  limit = Number.POSITIVE_INFINITY,
  kept: readonly boolean[] = [],
  fixed: readonly boolean[] = [],
): boolean[] {
  const fits = (s: Span): boolean => !(s.right > limit + 0.5 || s.left < -2.5);
  const apart = (a: Span, b: Span): boolean =>
    a.left >= b.right + gap || b.left >= a.right + gap;
  const placed: Span[] = spans.filter((_, i) => fixed[i] === true);
  const shown = spans.map((s, i) => {
    if (fixed[i] === true) return true;
    if (kept[i] !== true || !fits(s) || !placed.every((p) => apart(s, p)))
      return false;
    placed.push(s);
    return true;
  });
  let lastRight = Number.NEGATIVE_INFINITY;
  return spans.map((s, i) => {
    if (fixed[i] === true || kept[i] === true) return shown[i]!;
    if (!fits(s)) return false;
    if (s.left < lastRight + gap) return false;
    if (!placed.every((p) => apart(s, p))) return false;
    lastRight = s.right;
    return true;
  });
}

interface PlaceOptions {
  /** x of the thing the label belongs to (a marker), in px from the track's left. */
  atPx: number;
  labelPx: number;
  trackPx: number;
  /** Clear space between the marker and the label. */
  offsetPx?: number;
  /** x positions the label must not cross (a departure rule, say). */
  blockers?: readonly number[];
  gap?: number;
}

/**
 * Which side of its marker a label sits on. `start` (to the right) is the
 * default; it flips to `end` when the label would run past the track or cross
 * a blocker, and stays `start` when neither side is clear (nothing better).
 */
export function placeLabel(o: PlaceOptions): "start" | "end" {
  const offset = o.offsetPx ?? 6;
  const gap = o.gap ?? 2;
  const clear = (left: number, right: number) =>
    left >= -0.5 &&
    right <= o.trackPx + 0.5 &&
    !(o.blockers ?? []).some((b) => b > left - gap && b < right + gap);
  const startLeft = o.atPx + offset;
  if (clear(startLeft, startLeft + o.labelPx)) return "start";
  const endRight = o.atPx - offset;
  if (clear(endRight - o.labelPx, endRight)) return "end";
  return "start";
}

interface ChipIn {
  /** x of the chip's marker, in px from the track's left. */
  atPx: number;
  widthPx: number;
}

interface ChipOut {
  edge: "start" | "end";
  /** 0 is the row nearest the days; a chip that would touch an earlier one drops to the next. */
  row: number;
  /** Px to move the chip along the track so it stays inside it. */
  shiftPx: number;
}

/**
 * Where each chip of a shared track goes: the side of its marker (`placeLabel`), then a shift that
 * keeps it inside the track, then the first row where it clears every chip already there. Results
 * are in input order; rows are given out left to right so the layout does not depend on it.
 */
export function stackChips(
  chips: readonly ChipIn[],
  trackPx: number,
  offsetPx = 6,
  gap = 4,
): ChipOut[] {
  const out: ChipOut[] = chips.map((c) => {
    const edge = placeLabel({
      atPx: c.atPx,
      labelPx: c.widthPx,
      trackPx,
      offsetPx,
    });
    const left =
      edge === "start" ? c.atPx + offsetPx : c.atPx - offsetPx - c.widthPx;
    const clamped = Math.min(
      Math.max(left, 0),
      Math.max(0, trackPx - c.widthPx),
    );
    return { edge, row: 0, shiftPx: clamped - left };
  });
  const spans = chips.map((c, i) => {
    const o = out[i]!;
    const left =
      (o.edge === "start" ? c.atPx + offsetPx : c.atPx - offsetPx - c.widthPx) +
      o.shiftPx;
    return { left, right: left + c.widthPx };
  });
  const placed: { span: Span; row: number }[] = [];
  const order = spans
    .map((_, i) => i)
    .sort((a, b) => spans[a]!.left - spans[b]!.left);
  for (const i of order) {
    const span = spans[i]!;
    let row = 0;
    while (
      placed.some(
        (p) =>
          p.row === row &&
          span.left < p.span.right + gap &&
          span.right + gap > p.span.left,
      )
    )
      row += 1;
    placed.push({ span, row });
    out[i]!.row = row;
  }
  return out;
}

// ---------------------------------------------------------------------------
// DOM helpers (measure, then toggle). Both skip an element with no layout, so
// jsdom and a hidden widget keep every label.
// ---------------------------------------------------------------------------

/**
 * An element's width in layout pixels, which is what a track's `clientWidth` is
 * measured in.
 *
 * `getBoundingClientRect().width` is the width after any transform on the
 * element or an ancestor, and a widget's numbered cards enter by scaling from
 * 92% (the entrance in `styles/gmt-primitives.css`) just as the first render is fitting its labels. A
 * label measured at 92% fits where it will not once the card is full size, and
 * nothing refits when the entrance ends. `offsetWidth` ignores transforms; the
 * rect is the fallback for an element with no layout box of its own.
 */
export function layoutWidth(el: HTMLElement): number {
  return el.offsetWidth || el.getBoundingClientRect().width;
}

/** Hide the tick labels in `row` that would collide with an earlier one or
 *  run past the row's edge. A label marked `data-keep` stays first and the
 *  others give way to it. Re-measures from scratch each call. Returns which
 *  labels stayed, in document order, or `null` when the row has no layout and
 *  every label was kept unmeasured. */
export function thinTickLabels(
  row: HTMLElement,
  selector: string,
  gap = 8,
): boolean[] | null {
  const ticks = [...row.querySelectorAll<HTMLElement>(selector)];
  for (const t of ticks) t.hidden = false;
  if (row.clientWidth === 0) return null;
  const rowRect = row.getBoundingClientRect();
  /* Rects are in screen pixels; the row's `clientWidth` and the gap are layout
     pixels. Any transform on the row's ancestors (an entrance in progress)
     scales both rects equally, so the row's own ratio undoes it. */
  const scale = rowRect.width > 0 ? rowRect.width / row.clientWidth : 1;
  const spans = ticks.map((t) => {
    const r = t.getBoundingClientRect();
    return {
      left: (r.left - rowRect.left) / scale,
      right: (r.right - rowRect.left) / scale,
    };
  });
  const kept = thinSpans(
    spans,
    gap,
    row.clientWidth,
    ticks.map((t) => t.hasAttribute("data-keep")),
    ticks.map((t) => t.hasAttribute("data-fixed")),
  );
  kept.forEach((keep, i) => {
    ticks[i]!.hidden = !keep;
  });
  return kept;
}

/**
 * Call `fn` when `el`'s width changes; stops once `el` leaves the document.
 * Returns a disposer, which a mount calls from its `destroy` so the observer
 * does not outlive the widget while the element is still attached (a rail that
 * keeps the host between widgets, a StrictMode remount). Safe to call twice.
 */
export function onWidthChange(el: HTMLElement, fn: () => void): () => void {
  if (typeof ResizeObserver === "undefined") return () => {};
  let last = el.clientWidth;
  const observer = new ResizeObserver(() => {
    if (!el.isConnected) {
      observer.disconnect();
      return;
    }
    const width = el.clientWidth;
    if (width === last) return;
    last = width;
    fn();
  });
  observer.observe(el);
  return () => observer.disconnect();
}
