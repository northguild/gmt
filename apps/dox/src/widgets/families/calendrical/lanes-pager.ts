/**
 * lanesPager: one chart of lanes and a pager of pages about them, for a calendrical tool that
 * shows one row per calendar. Each lane has a page with the same `row`: the page that shows
 * lights its lane, and a click on a lane opens its page, so fifteen calendars never become a wall
 * of cards (`builders/pager.ts` does the linking).
 *
 * Built only from kit pieces: `lane`, `mark`, `valueLabel` and `axis` from `builders/timeline.ts`
 * and `pager`. A mark with `empty` is the library's own "no date": it is drawn dotted and named
 * "no date", never as a gap or as NO SIGNAL (the answer is correct). The panel is as tall as its
 * lanes plus its tallest page, so a page change never moves the lanes.
 */
import { html, patchHtml, type SafeHtml } from "../../builders/html";
import {
  axis,
  lane,
  mark,
  type LaneValue,
  valueLabel,
  type MarkOptions,
} from "../../builders/timeline";
import { pager, wirePagers } from "../../builders/pager";
import { tick } from "../../builders/timeline";
import { onWidthChange, thinTickLabels } from "~/lib/label-fit";
import styles from "./lanes-pager.module.css";

/** A mark for a stretch of one lane; `empty` says the library returned no date there. */
export type LaneMark = MarkOptions & { empty?: boolean };

export interface LaneSpec {
  row: string;
  label: string;
  marks: readonly LaneMark[];
  /** Text written in the lane at a position, thinned where it would collide; `keep` thins it last. */
  values: readonly LaneValue[];
  /** The lane has a second row, for the marks and values flagged `under`. */
  under?: boolean;
}
export interface PageSpec {
  row: string;
  label: string;
  body: SafeHtml;
}

/* The text a lane thins where it collides. What is written in the second row collides with none
   of it, and never hides a band's label. */
const VALUE = '[aria-hidden="true"][style*="--gmt-at"]:not([data-under])';

const drawn = (m: LaneMark): SafeHtml => {
  const { empty, ...options } = m;
  return mark(
    empty === true
      ? {
          ...options,
          pattern: "dotted",
          label: `no date, ${options.label}`,
        }
      : options,
  );
};

/** What a lane draws on its track, one element each: its marks, then the text written along it. */
const trackOf = (spec: LaneSpec): SafeHtml[] => [
  ...spec.marks.map(drawn),
  ...spec.values.map((v) => valueLabel(v)),
];

export interface LanesPagerContent {
  axis: SafeHtml;
  lanes: readonly LaneSpec[];
  pages: readonly PageSpec[];
}

/** The lanes and the scale under them. */
const rowsBlock = (
  id: string,
  lanes: readonly LaneSpec[],
  scale: SafeHtml,
): SafeHtml =>
  html`<div id="${id}" data-rows>${lanes.map((spec) =>
    lane(
      { label: spec.label, row: spec.row, under: spec.under },
      trackOf(spec),
    ),
  )}${axis(scale)}</div>`;

/**
 * The panel of a `lanesPager` with no pages, for lanes a tool only draws. Redraw it by writing a
 * new one; `wireLaneLabels` keeps its labels apart.
 */
export function laneChart(o: {
  id: string;
  lanes: readonly LaneSpec[];
  axis: SafeHtml;
  /** Thinner lanes, for a chart of many rows. */
  compact?: boolean;
}): SafeHtml {
  return html`<div class="${styles.panel}" data-gate="grid"${o.compact ? html` data-compact` : ""}>${rowsBlock(o.id, o.lanes, o.axis)}</div>`;
}

export function lanesPager(
  o: LanesPagerContent & {
    id: string;
    label: string;
    /** A reading with one page draws no step buttons. */
    hideLone?: boolean;
    /** Thinner lanes, for a chart of many rows. */
    compact?: boolean;
    /** The row whose page is shown first. */
    start?: string;
  },
): SafeHtml {
  if (import.meta.env.DEV) {
    const rows = (list: readonly { row: string }[]) =>
      list
        .map((item) => item.row)
        .sort()
        .join(",");
    if (rows(o.lanes) !== rows(o.pages)) {
      throw new Error(
        `lanesPager "${o.id}": lanes and pages must name the same rows.`,
      );
    }
  }
  const start = o.pages.findIndex((page) => page.row === o.start);
  return html`<div class="${styles.panel}" data-gate="grid"${o.compact ? html` data-compact` : ""}>
    ${rowsBlock(o.id, o.lanes, o.axis)}
    ${pager(o.label, o.pages, {
      drives: o.id,
      named: true,
      ...(start > 0 ? { start } : {}),
      ...(o.hideLone ? { hideLone: true } : {}),
    })}
  </div>`;
}

/**
 * What each track's value labels, and the scale's, were last thinned for: their texts and places, and which stayed
 * (`null` until a measure with layout). Measuring forces a layout, and a slider step redraws every
 * track while its value labels stay the same, so a repaint with the same labels at the same width
 * reuses the result. A width change re-measures through `onWidthChange`.
 */
const fits = new WeakMap<Element, { key: string; keep: boolean[] | null }>();

/** Thins one track's value labels, or the scale's, and records which stayed. */
function thinTrack(track: HTMLElement): void {
  const keep = thinTickLabels(track, VALUE);
  const fit = fits.get(track);
  if (fit !== undefined) fit.keep = keep;
}

/** The scale under the lanes, which `lanesPager` writes after the last lane. */
const axisOf = (scope: ParentNode): HTMLElement | null =>
  scope.querySelector<HTMLElement>("[data-rows] > :last-child");

/** Thins each lane's value labels, and the scale's, where they would collide. */
function thinLanes(scope: ParentNode): void {
  const scale = axisOf(scope);
  if (scale !== null) thinTrack(scale);
  for (const el of scope.querySelectorAll<HTMLElement>("[data-row]")) {
    const track = el.lastElementChild;
    if (track instanceof HTMLElement) thinTrack(track);
  }
}

/**
 * Draws `content` into `track`, rewriting only the parts that changed, and hides the labels a measure of the same labels (`key`) hid.
 * Returns `true` when there is no such measure, so the caller measures once every track is written.
 */
function paintTrack(
  track: HTMLElement,
  content: readonly SafeHtml[],
  key: string,
): boolean {
  patchHtml(track, content);
  const fit = fits.get(track);
  if (fit?.key === key && fit.keep !== null) {
    const keep = fit.keep;
    track.querySelectorAll<HTMLElement>(VALUE).forEach((label, i) => {
      if (keep[i] === false) label.hidden = true;
    });
    return false;
  }
  fits.set(track, { key, keep: null });
  return true;
}

/** A lane's name, in its group's label and in the text beside its track. */
function nameLane(el: Element, label: string): void {
  if (el.getAttribute("aria-label") === label) return;
  el.setAttribute("aria-label", label);
  const text = el.firstElementChild;
  if (text !== null && text !== el.lastElementChild) text.textContent = label;
}

/**
 * The first element under `scope` for each value of `attribute`, found in one search: a search per
 * row walks the whole panel again for every calendar a tool adds.
 */
function byRow(
  scope: ParentNode,
  attribute: "data-row" | "data-pager-row",
): ReadonlyMap<string, HTMLElement> {
  const found = new Map<string, HTMLElement>();
  for (const el of scope.querySelectorAll<HTMLElement>(`[${attribute}]`)) {
    const row = el.getAttribute(attribute)!;
    if (!found.has(row)) found.set(row, el);
  }
  return found;
}

/**
 * Draws new content into a `lanesPager` that is already wired: each lane's name and track, the
 * axis and each page's body, found by `row`. The lanes, the pages and the pager's wiring are the same
 * elements, so the page shown, the lit lane and the focus stay where they are.
 */
export function paintLanesPager(scope: ParentNode, o: LanesPagerContent): void {
  const rows = scope.querySelector<HTMLElement>("[data-rows]");
  if (rows === null) return;
  const unmeasured: HTMLElement[] = [];
  const lanes = byRow(rows, "data-row");
  for (const spec of o.lanes) {
    const row = lanes.get(spec.row);
    if (row !== undefined) nameLane(row, spec.label);
    const track = row?.lastElementChild;
    if (
      track instanceof HTMLElement &&
      paintTrack(track, trackOf(spec), JSON.stringify(spec.values))
    ) {
      unmeasured.push(track);
    }
  }
  const scale = axisOf(scope);
  if (scale !== null && paintTrack(scale, [o.axis], o.axis.value)) {
    unmeasured.push(scale);
  }
  const pages = byRow(scope, "data-pager-row");
  for (const page of o.pages) {
    const el = pages.get(page.row);
    if (el !== undefined) patchHtml(el, [page.body]);
  }
  for (const track of unmeasured) thinTrack(track);
}

/** Wires the pager and keeps each lane's value labels from colliding; both let go on `signal`. */
export function wireLanesPager(
  scope: ParentNode,
  signal: AbortSignal,
  o?: Parameters<typeof wirePagers>[2],
): void {
  wirePagers(scope, signal, o);
  wireLaneLabels(scope, signal);
}

/** Keeps each lane's value labels from colliding, until `signal` aborts. */
export function wireLaneLabels(scope: ParentNode, signal: AbortSignal): void {
  const lanes = [...scope.querySelectorAll<HTMLElement>("[data-row]")];
  const thin = (): void => thinLanes(scope);
  thin();
  const first = lanes[0];
  if (first !== undefined) {
    const stop = onWidthChange(first, thin);
    signal.addEventListener("abort", stop, { once: true });
  }
  // A web font that arrives later widens the labels without changing the width.
  void document.fonts?.ready.then(() => {
    if (!signal.aborted) thin();
  });
}

/**
 * A page body that is a list in a box of its own: every page is as tall as the box, so a longer
 * list never changes the panel's size. The list marks its current row `aria-current`, and
 * `centerCurrentRows` scrolls the box to it.
 */
export function stepsPage(list: SafeHtml): SafeHtml {
  return html`<div class="${styles.steps}" data-steps data-gate="grid">${list}</div>`;
}

/** Scrolls each steps box so its current row is in the middle of it. */
export function centerCurrentRows(scope: ParentNode): void {
  for (const box of scope.querySelectorAll<HTMLElement>("[data-steps]")) {
    const row = box.querySelector<HTMLElement>('[aria-current="true"]');
    const room = box.getBoundingClientRect();
    if (row === null || room.height === 0) continue;
    const at = row.getBoundingClientRect();
    box.scrollTop += at.top - room.top - (room.height - at.height) / 2;
  }
}

/** Re-centres the current rows when the pager shows another page; lets go on `signal`. */
export function wireStepsPages(scope: ParentNode, signal: AbortSignal): void {
  for (const type of ["click", "keyup"]) {
    scope.addEventListener(
      type,
      (e) => {
        if (e.target instanceof Element && e.target.closest("[data-pager]")) {
          centerCurrentRows(scope);
        }
      },
      { signal },
    );
  }
}

/** The axis of labelled places, the last label ending at its tick. */
export const tickedAxis = (
  ticks: readonly { at: number; label: string }[],
): SafeHtml =>
  html`${ticks.map((t, i) =>
    tick({ at: t.at, label: t.label, end: i === ticks.length - 1 }),
  )}`;

/** A window of years a lane row spans. */
export interface YearWindow {
  min: number;
  max: number;
}

/** Where `year` sits along the window, 0 at its start and 1 at its end. */
export const at = (w: YearWindow, year: number): number =>
  (year - w.min) / (w.max - w.min);

/** The axis: a labelled tick every `every` years from the start of the window. */
export function yearAxis(w: YearWindow, every: number): SafeHtml {
  const ticks: SafeHtml[] = [];
  for (let year = w.min; year <= w.max; year += every) {
    ticks.push(
      tick({ at: at(w, year), label: String(year), end: year + every > w.max }),
    );
  }
  return html`${ticks}`;
}
