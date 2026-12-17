/**
 * scanLanes: the line a year scan writes into, then the lanes pager the scan fills. A calendrical
 * tool that reads a window of years shows "Reading years…" while it runs and the span it read
 * when it ends, above one lane per calendar (`lanes-pager.ts`).
 */
import { html, type SafeHtml } from "../../builders/html";
import { lanesPager, type LanesPagerContent } from "./lanes-pager";
import styles from "./scan-lanes.module.css";

export const SCANNING_TEXT = "Reading years…";

/** What the scan line says once it has read `w`. */
export const scannedText = (w: { min: number; max: number }): string =>
  `Read every year from ${w.min} to ${w.max}.`;

export function scanLanes(
  o: LanesPagerContent & { scanId: string; lanesId: string },
): SafeHtml {
  return html`<p class="${styles.scan}" id="${o.scanId}">${SCANNING_TEXT}</p
    >${lanesPager({
      id: o.lanesId,
      label: "Calendars",
      axis: o.axis,
      lanes: o.lanes,
      pages: o.pages,
    })}`;
}
