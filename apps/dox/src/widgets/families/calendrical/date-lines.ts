/**
 * dateLines: where a date falls in each year, one line per source of dates, on years left to
 * right and the start of the year at the top (`date-lines-geometry.ts` places it). The plot is one
 * named image; its values belong in a table beside it. Lines differ by dash and carry their names
 * at their ends. The cursor is one element moved by a CSS variable, with a dot on each line:
 * `paintDateCursor` moves it and redraws no line. It knows years, places and lines, and no
 * calendar, festival or date library.
 */
import { gateAttr } from "~/widgets/builders/gate";
import { html, setHtml, type SafeHtml } from "~/widgets/builders/html";
import {
  endLabels,
  lineKey,
  pct,
  yearAxis,
  type Series,
} from "~/widgets/families/line-chart/line-chart";
import lineStyles from "~/widgets/families/line-chart/line-chart.module.css";
import {
  alongOf,
  endLevels,
  placesIn,
  runsGeometry,
  type DateRun,
  type DateYears,
} from "~/lib/date-lines-geometry";
import styles from "./date-lines.module.css";

export interface DateLine {
  /** The line's row, which a pager can light (`data-row`). */
  key: string;
  name: string;
  /** The series colour. The dash follows the line's place in the list. */
  series: Series;
  /** The key's words for the line's faint runs; none for a line that has none. */
  faintName?: string;
  runs: readonly DateRun[];
}

export interface DateLinesView {
  years: DateYears;
  lines: readonly DateLine[];
  /** The year the cursor stands on, or `null` for none. */
  cursor: number | null;
  /** The plot's accessible name: the summary in words. */
  label: string;
  /** The twelve month names, January first; empty before they are read. */
  months: readonly string[];
}

/** The most dates a line has in one year: one at the start of it and one at its end. */
const DOTS_PER_LINE = 2;
const MONTH_COUNT = 12;
/** A year tick every this many years. */
const TICK_EVERY = 100;

const dashOf = (index: number): Series => (index + 1) as Series;

function ticksOf({ from, to }: DateYears) {
  const ticks = [];
  for (
    let year = (Math.floor(from / TICK_EVERY) + 1) * TICK_EVERY;
    year < to;
    year += TICK_EVERY
  ) {
    ticks.push({ year, at: alongOf({ from, to }, year) });
  }
  return ticks;
}

/** One line's paths, for its group in the drawing. */
function pathsOf(view: DateLinesView, line: DateLine, index: number): SafeHtml {
  return html`${runsGeometry(view.years, line.runs).paths.map(
    (path) =>
      html`<path class="${lineStyles.line}" data-series="${line.series}" data-dash="${dashOf(index)}"${path.faint ? html` data-faint` : ""} d="${path.d}" />`,
  )}`;
}

/** One line's dots and arrows, over the drawing. */
function marksOf(view: DateLinesView, line: DateLine): SafeHtml {
  const { dots, arrows } = runsGeometry(view.years, line.runs);
  return html`${dots.map(
    (m) =>
      html`<span class="${styles.dot}" data-series="${line.series}" style="--at: ${pct(m.x)}; --down: ${pct(m.y)}"></span>`,
  )}${arrows.map(
    (m) =>
      html`<span class="${styles.arrow}" data-series="${line.series}"${m.up ? "" : html` data-down`} style="--at: ${pct(m.x)}; --down: ${pct(m.y)}"></span>`,
  )}`;
}

function monthLabels(months: readonly string[]): SafeHtml {
  return html`${months.map(
    (name, i) =>
      html`<span class="${lineStyles.yTick}" style="--level: ${pct(100 - ((i + 0.5) / MONTH_COUNT) * 100)}">${name}</span>`,
  )}`;
}

function endsOf(view: DateLinesView): SafeHtml {
  const levels = endLevels(view.lines.map((line) => line.runs));
  return endLabels(
    view.lines.flatMap((line, i) => {
      const level = levels[i] ?? null;
      return level === null
        ? []
        : [{ series: line.series, name: line.name, level }];
    }),
  );
}

export function dateLines(view: DateLinesView): SafeHtml {
  const rules = Array.from({ length: MONTH_COUNT - 1 }, (_, i) =>
    pct(((i + 1) / MONTH_COUNT) * 100),
  );
  const key = view.lines.flatMap((line, i) => {
    const item = {
      series: line.series,
      dash: dashOf(i),
      name: line.name,
    };
    return line.faintName === undefined
      ? [item]
      : [item, { ...item, name: line.faintName, faint: true }];
  });
  return html`<div class="${lineStyles.frame}" ${gateAttr("frame")}
    ><div class="${styles.plot}" role="img" aria-label="${view.label}" data-date-plot ${gateAttr("drawn")}
      ><div class="${lineStyles.yAxis}" aria-hidden="true" data-date-months>${monthLabels(view.months)}</div
      ><div class="${lineStyles.field}"
        ><svg class="${lineStyles.svg}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"
          >${rules.map(
            (y) =>
              html`<line class="${lineStyles.grid}" x1="0" x2="100" y1="${y}" y2="${y}" />`,
          )}${view.lines.map(
            (line, i) =>
              html`<g data-row="${line.key}">${pathsOf(view, line, i)}</g>`,
          )}</svg
        >${view.lines.map(
          (line) =>
            html`<span aria-hidden="true" data-date-marks="${line.key}">${marksOf(view, line)}</span>`,
        )}<span class="${lineStyles.guide}" data-date-cursor data-gate="moving" aria-hidden="true" hidden
          >${view.lines.flatMap((line) =>
            Array.from(
              { length: DOTS_PER_LINE },
              () =>
                html`<span class="${styles.dot} ${styles.on}" data-series="${line.series}" hidden></span>`,
            ),
          )}</span
        ></div
      ><div class="${lineStyles.ends} ${styles.ends}" aria-hidden="true" data-date-ends>${endsOf(view)}</div
      >${yearAxis(ticksOf(view.years), view.years.from, view.years.to)}</div
    >${lineKey(key)}</div
  >`;
}

/** Moves the cursor to the view's year and puts a dot on each date there. No line is redrawn. */
export function paintDateCursor(host: ParentNode, view: DateLinesView): void {
  const cursor = host.querySelector<HTMLElement>("[data-date-cursor]")!;
  const { cursor: year } = view;
  cursor.hidden = year === null;
  if (year === null) return;
  cursor.style.setProperty("--at", pct(alongOf(view.years, year)));
  const dots = [...cursor.children] as HTMLElement[];
  view.lines.forEach((line, i) => {
    const places = placesIn(line.runs, year);
    for (let k = 0; k < DOTS_PER_LINE; k++) {
      const dot = dots[i * DOTS_PER_LINE + k]!;
      const place = places[k];
      dot.hidden = place === undefined;
      if (place !== undefined) dot.style.setProperty("--down", pct(place));
    }
  });
}

/**
 * Writes the view's lines, month names and summary into a chart already on the page, then its
 * cursor. The frame and each line's row stay, so a pager that lights a row keeps its hold.
 */
export function paintDateLines(host: ParentNode, view: DateLinesView): void {
  const at = (selector: string): Element => host.querySelector(selector)!;
  at("[data-date-plot]").setAttribute("aria-label", view.label);
  setHtml(at("[data-date-months]"), monthLabels(view.months));
  view.lines.forEach((line, i) => {
    setHtml(at(`g[data-row="${line.key}"]`), pathsOf(view, line, i));
    setHtml(at(`[data-date-marks="${line.key}"]`), marksOf(view, line));
  });
  setHtml(at("[data-date-ends]"), endsOf(view));
  paintDateCursor(host, view);
}
