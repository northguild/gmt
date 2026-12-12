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
import { html, setHtml, type SafeHtml } from "../../builders/html";
import {
  axis,
  lane,
  mark,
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
  /** Text written in the lane at a position, thinned where it would collide. */
  values: readonly { text: string; at: number }[];
}
export interface PageSpec {
  row: string;
  label: string;
  body: SafeHtml;
}

const VALUE = '[aria-hidden="true"][style*="--gmt-at"]';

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

/** What a lane draws on its track: its marks, then the text written along it. */
const trackOf = (spec: LaneSpec): SafeHtml =>
  html`${spec.marks.map(drawn)}${spec.values.map((v) => valueLabel(v.text, v.at))}`;

interface LanesPagerContent {
  axis: SafeHtml;
  lanes: readonly LaneSpec[];
  pages: readonly PageSpec[];
}

export function lanesPager(
  o: LanesPagerContent & { id: string; label: string },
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
  return html`<div class="${styles.panel}" data-gate="grid">
    <div id="${o.id}" data-rows>${o.lanes.map((spec) =>
      lane({ label: spec.label, row: spec.row }, trackOf(spec)),
    )}${axis(o.axis)}</div>
    ${pager(o.label, o.pages, { drives: o.id, named: true })}
  </div>`;
}

/** Thins each lane's value labels where they would collide. */
function thinLanes(scope: ParentNode): void {
  for (const el of scope.querySelectorAll<HTMLElement>("[data-row]")) {
    const track = el.lastElementChild;
    if (track instanceof HTMLElement) thinTickLabels(track, VALUE);
  }
}

/**
 * Draws new content into a `lanesPager` that is already wired: each lane's track, the axis and
 * each page's body, found by `row`. The lanes, the pages and the pager's wiring are the same
 * elements, so the page shown, the lit lane and the focus stay where they are.
 */
export function paintLanesPager(scope: ParentNode, o: LanesPagerContent): void {
  const rows = scope.querySelector<HTMLElement>("[data-rows]");
  if (rows === null) return;
  for (const spec of o.lanes) {
    const track = rows.querySelector<HTMLElement>(
      `[data-row="${spec.row}"]`,
    )?.lastElementChild;
    if (track !== null && track !== undefined) setHtml(track, trackOf(spec));
  }
  if (rows.lastElementChild !== null) setHtml(rows.lastElementChild, o.axis);
  for (const page of o.pages) {
    const el = scope.querySelector<HTMLElement>(
      `[data-pager-row="${page.row}"]`,
    );
    if (el !== null) setHtml(el, page.body);
  }
  thinLanes(rows);
}

/** Wires the pager and keeps each lane's value labels from colliding; both let go on `signal`. */
export function wireLanesPager(scope: ParentNode, signal: AbortSignal): void {
  wirePagers(scope, signal);
  const lanes = [...scope.querySelectorAll<HTMLElement>("[data-row]")];
  const thin = (): void => thinLanes(scope);
  thin();
  const first = lanes[0];
  if (first !== undefined) {
    const stop = onWidthChange(first, thin);
    signal.addEventListener("abort", stop, { once: true });
  }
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
