/**
 * platesReadout: the holiday family's hidden plates and the one status sentence that announces
 * them. The plates are `aria-hidden`: a value wraps and is never a scroll box, so nothing inside
 * them takes focus, and the sentence under them is what a screen reader hears. The mount rewrites
 * the plates into the slot and the summary into the status.
 */
import { type GateOption } from "../../builders/gate";
import { html, type SafeHtml } from "../../builders/html";
import { srOnly } from "../../builders/sr-only";
import { grow } from "../../primitives/grow/grow";
import styles from "./plates-readout.module.css";

export interface PlatesReadoutOptions extends GateOption {
  /** The slot the mount rewrites the plates into. */
  platesId: string;
  /** The first plates: `signalPlates(...)` or the kit's `plates(...)`. */
  plates: SafeHtml;
  /** The status the mount writes the summary into. */
  sentenceId: string;
  /** The status's accessible name; "Summary" unless the tool names a second readout ("Year summary"). */
  label?: string;
  /**
   * Marks the readout as the answer a host that opens the tool scrolls to first, past the
   * controls (`glide-to-lead.ts`: the deck's page-tools slide).
   */
  lead?: true;
}

export function platesReadout(o: PlatesReadoutOptions): SafeHtml {
  return html`<div class="${styles.readout}" aria-hidden="true" ${o.lead ? html`data-rail-lead` : html``}>${grow(
    html`<div class="${styles.slot}" id="${o.platesId}">${o.plates}</div>`,
    { gate: o.gate },
  )}</div
    ><p role="status" aria-label="${o.label ?? "Summary"}" id="${o.sentenceId}">${srOnly("")}</p>`;
}
