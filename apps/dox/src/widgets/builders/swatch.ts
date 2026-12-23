/**
 * swatch: a small square in a series colour, beside the word that names it.
 *
 * Decorative (`aria-hidden`): the name lives in the adjacent text, so a swatch
 * never carries meaning alone. Series 1 to 4 are the site's series tokens.
 */
import { html, type SafeHtml } from "./html";
import type { TimelinePattern } from "./timeline";
import styles from "./swatch.module.css";

export type SwatchSeries = 1 | 2 | 3 | 4;

export interface SwatchOptions {
  series: SwatchSeries;
  /** The fill, drawn as a timeline mark draws it. Default `solid`. */
  pattern?: TimelinePattern;
  /** Drawn as a timeline draws its singled-out point: a full fill inside a ring. */
  ringed?: boolean;
  /** A point mark's shape, drawn as the timeline draws it: a filled circle or an open square. */
  shape?: "disc" | "frame";
}

export function swatch(o: SwatchOptions): SafeHtml {
  return html`<span class="${styles.root}" data-series="${o.series}"${o.pattern === undefined || o.pattern === "solid" ? "" : html` data-pattern="${o.pattern}"`}${o.shape === undefined ? "" : html` data-shape="${o.shape}"`}${o.ringed === true ? html` data-ringed` : ""} aria-hidden="true"></span>`;
}
