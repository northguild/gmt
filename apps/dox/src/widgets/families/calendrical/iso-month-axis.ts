/**
 * isoMonthAxis: the ticks of the scale under lanes drawn over an ISO day window, one at each month
 * start. The caller's `axis` wraps them (`lanesPager` does), so the scale is indented once, as the
 * tracks are. The text of a tick is the caller's, so no month name is written here.
 */
import { html, tick, type SafeHtml } from "../../builders";

export function isoMonthAxis(
  window: { dates: readonly string[]; monthStarts: readonly string[] },
  labelOf: (iso: string) => string,
): SafeHtml {
  return html`${window.monthStarts.map((iso) =>
    tick({
      at: window.dates.indexOf(iso) / window.dates.length,
      label: labelOf(iso),
    }),
  )}`;
}
