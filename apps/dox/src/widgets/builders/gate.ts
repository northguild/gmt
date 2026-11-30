/**
 * The `data-gate` hook the gates and browser tests read (`scripts/lib/locate.mjs`, `gate("part")`,
 * the selector `[data-gate~="part"]`). A builder writes it only when the caller names a
 * part, so a page that nothing measures carries none. Several parts share one element as
 * a space-separated list, such as `"drawn track"`.
 */
import { html, type SafeHtml } from "./html";

/** Shared by every builder option bag that takes a gate hook. */
export interface GateOption {
  /** The part name (or space-separated names) a gate or browser test finds this element by. */
  gate?: string;
}

/** `data-gate="…"` for a tag's attribute list, or nothing. */
export function gateAttr(gate: string | undefined): SafeHtml {
  return gate === undefined || gate === "" ? html`` : html`data-gate="${gate}"`;
}
