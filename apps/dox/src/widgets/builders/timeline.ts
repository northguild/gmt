/**
 * timeline: a lane of marks on a 0 to 1 scale, and the axis under it.
 *
 * A lane is `role="group"` named by its required `label`, and holds its marks.
 * Each mark is a named image (`role="img"`), so a reader hears "08:30 gate closes"
 * and not a bare coloured box. The axis and its ticks are drawn text for the eye
 * (`aria-hidden`); the marks carry the facts.
 *
 * Position is data, not layout code. A builder writes `--gmt-at: <0..1>` (and
 * `--gmt-span: <0..1>` for a mark with width) and the module reads it with
 * `inset-inline-start: calc(var(--gmt-at) * 100%)`, so nothing uses `transform`
 * for layout, and right-to-left flips for free. A value outside 0..1 is clamped and
 * a non-finite one reads as 0.
 */
import { gateAttr, type GateOption } from "./gate";
import { html, type HtmlValue, type SafeHtml } from "./html";
import styles from "./timeline.module.css";

export type TimelineSeries = 1 | 2 | 3 | 4;

/** A position on the lane, 0 (start) to 1 (end), as the style value. Exported for its unit test. */
export function unit(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return String(Math.min(1, Math.max(0, n)));
}

export interface LaneOptions extends GateOption {
  /** The lane's name, read by the group and shown beside it. Required. */
  label: string;
  /** What is shown instead of `label`, where that is more than text; the group keeps `label`. */
  shown?: HtmlValue;
  /**
   * A name for this lane that a pager can point at. Under an ancestor that is linked, the lanes
   * that are not the active one fade, so the shown row reads as the chosen one.
   */
  row?: string;
  /**
   * A lane with no label column: the track takes the whole width, so it lines up with a control
   * above it. The label still names the group for assistive technology.
   */
  bare?: boolean;
  /**
   * A second row under the track's marks, for what is marked `under`: a chosen point and its
   * text, which then cover no band and no band's label.
   */
  under?: boolean;
}

/** `children` are `mark` and `tick` results. */
export function lane(o: LaneOptions, children: HtmlValue): SafeHtml {
  return html`<div class="${styles.lane}" role="group" ${gateAttr(o.gate)} aria-label="${o.label}"${o.row === undefined ? "" : html` data-row="${o.row}"`}${o.bare === true ? html` data-bare` : ""}${o.under === true ? html` data-under` : ""}
    >${o.bare === true ? "" : html`<span class="${styles.label}" aria-hidden="true">${o.shown ?? o.label}</span>`}<div class="${styles.track}">${children}</div></div
  >`;
}

export interface MarkOptions {
  /** What the mark says to a screen reader. Required. */
  label: string;
  /** Position, 0 to 1. */
  at: number;
  /** Width, 0 to 1. Omit for a point. */
  span?: number;
  series?: TimelineSeries;
  /**
   * Draw the mark larger, inside a ring, to single it out among its neighbours. The shape tells
   * it apart, so it does not lean on colour (WCAG 1.4.1). Assistive technology hears it as `aria-current`. It stays a named image: a static
   * picture, not a control.
   */
  emphasis?: boolean;
  /**
   * A pattern, so neighbouring marks of one colour read apart without colour (WCAG 1.4.1).
   * Default `solid`. `hatch` is diagonal stripes; `cross` is stripes both ways; `outline` is an
   * empty box with only its edge; `dotted` is a box of dots, for a gap where nothing happened.
   */
  pattern?: TimelinePattern;
  /** Drawn in the lane's second row (`under`). */
  under?: boolean;
  /**
   * A point's or a join's outline, so two series read apart by shape (WCAG 1.4.1): `disc` is a
   * filled circle, `frame` an open square wide enough to sit round a disc on the same spot, and
   * `link` a thin bar that joins two points.
   */
  shape?: "disc" | "frame" | "link";
}

export type TimelinePattern =
  | "solid"
  | "hatch"
  | "cross"
  | "outline"
  | "dotted";

export function mark(o: MarkOptions): SafeHtml {
  const span = o.span === undefined ? "" : `; --gmt-span: ${unit(o.span)}`;
  return html`<span
    class="${styles.mark}"
    role="img"
    aria-label="${o.label}"
    data-kind="${o.span === undefined ? "point" : "range"}"
    data-series="${o.series ?? 1}"${o.shape === undefined ? "" : html` data-shape="${o.shape}"`}${o.emphasis === true ? html` aria-current="true"` : ""}${o.under === true ? html` data-under` : ""}
    ${o.pattern === undefined || o.pattern === "solid" ? "" : html`data-pattern="${o.pattern}"`}
    style="--gmt-at: ${unit(o.at)}${span}"
  ></span>`;
}

/** Text written in a lane: `valueLabel` draws it. */
export interface LaneValue {
  text: string;
  at: number;
  /** Thinned last where labels collide. */
  keep?: true;
  /** Never thinned: for a text too short to cover its neighbour, which the others give way to. */
  fixed?: true;
  /** Written from `at` on, not centred on it. */
  from?: true;
  /** Written up to `at`, so a text near the lane's end stays inside it. */
  to?: true;
  /** Written in the lane's second row (`under`). */
  under?: true;
}

/**
 * A value written in a lane, centred on a position, such as a month's code on its band. Drawn text
 * only (`aria-hidden`): the mark beside it carries the same fact in its name. A `from` label is
 * written from the position on instead, for text longer than its bar. A `keep` label is the last to
 * be thinned away where labels collide (`label-fit.ts`).
 */
export function valueLabel(v: LaneValue): SafeHtml {
  const { text, at, keep, fixed, from, to, under } = v;
  return html`<span class="${styles.value}" aria-hidden="true"${keep ? html` data-keep` : ""}${fixed ? html` data-fixed` : ""}${from ? html` data-from` : ""}${to ? html` data-to` : ""}${under ? html` data-under` : ""} style="--gmt-at: ${unit(at)}">${text}</span>`;
}

/** A labelled position on the axis. */
export interface TickOptions {
  at: number;
  /** The drawn text, for example `00:00`, or a drawn mark that says nothing of its own. */
  label: HtmlValue;
  /** The label ends at the tick, so one at the right edge stays inside its panel. */
  end?: boolean;
  /** Never thinned: the caller knows these labels do not overlap, and the scale needs them. */
  fixed?: true;
}

export function tick(o: TickOptions): SafeHtml {
  // Hidden on its own, so a tick placed in a lane is no second copy of the marks' names.
  return html`<span class="${o.end ? `${styles.tick} ${styles.tickEnd}` : styles.tick}" aria-hidden="true"${o.fixed ? html` data-fixed` : ""} style="--gmt-at: ${unit(o.at)}">${o.label}</span>`;
}

/**
 * The scale under a lane. `children` are `tick` results. Drawn text only. `bare` goes under a bare
 * lane: it starts at the left edge, where that lane's track does.
 */
export function axis(
  children: HtmlValue,
  o: { bare?: boolean } = {},
): SafeHtml {
  return html`<div class="${styles.axis}" aria-hidden="true"${o.bare === true ? html` data-bare` : ""}>${children}</div>`;
}
