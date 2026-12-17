/**
 * Test plumbing for `scan-lanes-sites.test.ts` (not a `.test` file, so the `dox-test/*` lint does
 * not read it). It reads the scan line and the lanes pager of a rendered lag tool: what the line
 * says, where it sits, and the pager's lanes and pages in order.
 */
import type { SafeHtml } from "~/widgets/builders/html";
import { renderHtml } from "~/widgets/test-fixture";

/** Reads the scan line and lanes pager of a rendered template whose ids start with `t-`. */
export function readScanLanes(markup: SafeHtml) {
  const { host } = renderHtml(markup);
  const scan = host.querySelector<HTMLElement>("#t-scan")!;
  const lanes = host.querySelector<HTMLElement>("#t-lanes")!;
  return {
    scanTag: scan.tagName,
    scanText: scan.textContent,
    scanAfterStatus: scan.previousElementSibling?.getAttribute("role") ?? null,
    lanesAfterScan: scan.nextElementSibling?.contains(lanes) ?? false,
    rows: [...lanes.querySelectorAll("[data-row]")].map((r) =>
      r.getAttribute("data-row"),
    ),
  };
}
