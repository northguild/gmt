/**
 * Test plumbing for `plates-readout-sites.test.ts` (not a `.test` file, so the `dox-test/*` lint
 * does not read it). It reads a rendered tool template the way the fold must keep: where the
 * hidden plates sit, what they say, and the status sentence that announces them.
 */
import type { SafeHtml } from "~/widgets/builders/html";
import { renderHtml } from "~/widgets/test-fixture";

/** What one hidden-plates-plus-status site shows. */
interface ReadoutReading {
  statusLabel: string;
  statusId: string;
  slotId: string;
  /** The `dt` captions, in order. */
  captions: string[];
  /** The `dd` values, ghosts left out, in order. */
  values: string[];
  /** The gate on the readout's `<gmt-grow>`, `null` when it has none, `"none"` without a grow. */
  gate: string | null;
  grows: boolean;
  lead: boolean;
  /** Whether the status is the readout's next sibling. */
  statusNext: boolean;
}

/** Reads each `{ platesId, sentenceId }` site of a rendered template. */
export function readReadouts(
  markup: SafeHtml,
  sites: { platesId: string; sentenceId: string }[],
): ReadoutReading[] {
  const { host } = renderHtml(markup);
  return sites.map((site) => {
    const slot = host.querySelector<HTMLElement>(`#${site.platesId}`)!;
    const status = host.querySelector<HTMLElement>(`#${site.sentenceId}`)!;
    const readout = slot.closest<HTMLElement>('[aria-hidden="true"]')!;
    const grown = slot.closest("gmt-grow");
    const own = (dd: Element): string =>
      [...dd.childNodes]
        .filter(
          (n) =>
            !(
              n instanceof HTMLElement &&
              n.getAttribute("aria-hidden") === "true"
            ),
        )
        .map((n) => n.textContent)
        .join("");
    return {
      statusLabel: status.getAttribute("aria-label") ?? "",
      statusId: status.id,
      slotId: slot.id,
      captions: [...readout.querySelectorAll("dt")].map(
        (n) => n.textContent ?? "",
      ),
      values: [...readout.querySelectorAll("dd")].map(own),
      gate: grown?.getAttribute("data-gate") ?? null,
      grows: grown !== null && readout.contains(grown),
      lead: readout.hasAttribute("data-rail-lead"),
      statusNext: readout.nextElementSibling === status,
    };
  });
}
