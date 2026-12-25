/**
 * chartKey and chartSummary: the two notes under a chart.
 *
 * `chartKey` is a list named "Key". Each item is a swatch (a mark, hidden from assistive
 * technology) beside the words that carry the meaning, or words alone where the chart writes
 * them as text. `chartSummary` is each bar's counts in
 * words for a reader who cannot see the bars; it is visually hidden but not removed from the
 * accessibility tree.
 */
import { html, type SafeHtml } from "./html";
import styles from "./chart-key.module.css";
import { swatch, type SwatchOptions, type SwatchSeries } from "./swatch";
import type { TimelinePattern } from "./timeline";

export type ChartKeyKind = "own" | "shared";

/** The series colour of a swatch: spring unless the chart names another. */
export type ChartKeyHue = "spring" | "polyfill-shipped" | "polyfill-previous";

/** A fill that is own or shared code, in one hue. */
interface ChartKeyFill {
  kind: ChartKeyKind;
  /** The series colour; `spring` when omitted. */
  hue?: ChartKeyHue;
  /** What the swatch stands for. Required. */
  words: string;
}

/** A series colour and the pattern of the marks it keys, drawn as the marks are. */
interface ChartKeySeries {
  series: SwatchSeries;
  pattern?: TimelinePattern;
  /** The timeline's singled-out point, in its ring. */
  ringed?: boolean;
  /** The shape of the point marks it keys. */
  shape?: SwatchOptions["shape"];
  /** What the swatch stands for. Required. */
  words: string;
}

/** A mark the chart draws itself, shown as it is drawn. */
interface ChartKeyMark {
  /** The mark, hidden from assistive technology by the caller's own drawing. */
  mark: SafeHtml;
  /** What the mark stands for. Required. */
  words: string;
}

/** Words alone, for what the chart writes as text, such as a letter and what it stands for. */
interface ChartKeyText {
  words: string;
}

export type ChartKeyItem =
  | ChartKeyFill
  | ChartKeySeries
  | ChartKeyMark
  | ChartKeyText;

export function chartKey(items: readonly ChartKeyItem[]): SafeHtml {
  // Page prose draws a dash before each list item; Starlight's opt-out works only on an ancestor.
  return html`<div class="not-content"><ul class="${styles.key}" aria-label="Key">${items.map(
    (item) =>
      "mark" in item
        ? html`<li><span class="${styles.mark}" aria-hidden="true">${item.mark}</span><span>${item.words}</span></li>`
        : "series" in item
          ? html`<li>${swatch({ series: item.series, ...(item.pattern === undefined ? {} : { pattern: item.pattern }), ...(item.shape === undefined ? {} : { shape: item.shape }), ringed: item.ringed === true })}<span>${item.words}</span></li>`
          : "kind" in item
            ? html`<li><span class="${styles.swatch}" data-kind="${item.kind}"${item.hue && item.hue !== "spring" ? html` data-hue="${item.hue}"` : ""} aria-hidden="true"></span><span>${item.words}</span></li>`
            : html`<li><span>${item.words}</span></li>`,
  )}</ul></div>`;
}

export function chartSummary(lines: readonly string[]): SafeHtml {
  return html`<ul class="${styles.summary}">${lines.map((line) => html`<li>${line}</li>`)}</ul>`;
}
