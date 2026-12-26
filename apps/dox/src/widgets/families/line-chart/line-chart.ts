/**
 * The pieces every line chart draws the same way: end labels, the year axis and the key, each in
 * `line-chart.module.css`. Nothing here knows what a line stands for.
 */
import { html, type SafeHtml } from "../../builders/html";
import styles from "./line-chart.module.css";

/** A number as a CSS percentage, to three places. */
export const pct = (n: number): string => `${Math.round(n * 1000) / 1000}%`;

export type Series = 1 | 2 | 3 | 4;

/** The names at the lines' ends; `level` is percent from the bottom of the field. */
export function endLabels(
  labels: readonly { series: Series; name: string; level: number }[],
): SafeHtml {
  return html`${labels.map(
    (l) =>
      html`<span class="${styles.endLabel}" data-series="${l.series}" style="--level: ${pct(l.level)}">${l.name}</span>`,
  )}`;
}

/** The labels under a plot: ticks between the two end years. `at` is percent along. */
export function yearAxis(
  ticks: readonly { at: number; year: number }[],
  from: number,
  to: number,
): SafeHtml {
  return html`<div class="${styles.xAxis}" aria-hidden="true"
    >${ticks.map(
      (t) =>
        html`<span class="${styles.xTick}" style="--at: ${pct(t.at)}">${t.year}</span>`,
    )}<span class="${styles.xEnd}" data-end="start">${from}</span
    ><span class="${styles.xEnd}" data-end="finish">${to}</span></div
  >`;
}

/** The key: a dashed swatch and the line's name, so a line is told apart by pattern. */
export function lineKey(
  items: readonly {
    series: Series;
    /** The dash pattern, 1 to 4. */
    dash: Series;
    name: string;
    faint?: boolean;
  }[],
): SafeHtml {
  return html`<ul class="${styles.key}" aria-label="Key"
    >${items.map(
      (item) =>
        html`<li class="${styles.keyItem}"
          ><svg class="${styles.swatch}" width="28" height="10" aria-hidden="true" focusable="false" data-series="${item.series}"
            ><line class="${styles.line}" data-series="${item.series}" data-dash="${item.dash}"${item.faint ? html` data-faint` : ""} x1="0" x2="28" y1="5" y2="5" /></svg
          >${item.name}</li
        >`,
    )}</ul
  >`;
}
