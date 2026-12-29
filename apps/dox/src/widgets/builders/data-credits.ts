/**
 * dataCredits: the info button on a drawing of third-party data and the popup of its sources
 * (CORE-88). Each source is a row, label left, credit right.
 *
 * The button is a native `<button popovertarget>` named "Data credits" (or `label`); the popup is a native
 * `popover`, so Escape, outside click and focus return are the browser's
 * (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/). `watchDataCredits` in `lib/data-credits`
 * keeps `aria-expanded` true to the popup in browsers that do not expose it themselves.
 *
 * `stack`: the button is one of a control stack and takes the stack's button styling.
 * `corner`: a glass square in the drawing's bottom-end corner; the popup opens above it.
 * `corner-start`: the same square in the top-start corner, for a drawing whose land fills the
 * bottom-end one; the popup opens below it.
 *
 * A long list runs in up to three columns (`data-columns`, one per four sources), so the popup
 * grows wide rather than tall and does not scroll on a desktop screen; a narrow screen still has
 * room for one.
 */
import { html, raw, type SafeHtml } from "./html";
import styles from "./data-credits.module.css";
import { link } from "./link";

export interface DataCredit {
  readonly label: string;
  readonly parts: readonly (string | { text: string; href: string })[];
}

export type DataCreditsPlacement = "stack" | "corner" | "corner-start";

export interface DataCreditsOptions {
  /** Unique in the document: two mounts of one drawing each pass their own. Required. */
  id: string;
  placement: DataCreditsPlacement;
  credits: readonly DataCredit[];
  /** The button's name, for a popup that holds more than the sources. */
  label?: string;
  /** Markup above the sources in the popup. */
  lead?: SafeHtml;
}

const ICON =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.25"/><path d="M12 11v5.5"/><circle cx="12" cy="7.75" r=".5" fill="currentColor"/></svg>';

function part(p: DataCredit["parts"][number]): SafeHtml | string {
  if (typeof p === "string") return p;
  return link({ href: p.href, body: p.text });
}

/**
 * The sources as a list, label then credit: the popup's body, and the slide deck's info menu's.
 * Each pair is a `div` (HTML lets a `dl` group its pairs so), the unit a column never splits.
 */
export function creditList(credits: readonly DataCredit[]): SafeHtml {
  return html`<dl>${credits.map(
    (c) => html`<div><dt>${c.label}</dt><dd>${c.parts.map(part)}</dd></div>`,
  )}</dl>`;
}

/** One column per four sources, at most three. */
const MAX_COLUMNS = 3;
const SOURCES_PER_COLUMN = 4;

/** Nothing for an empty list, so a drawing with nothing to credit gets no button. */
export function dataCredits(o: DataCreditsOptions): SafeHtml {
  if (o.credits.length === 0) return html``;
  return html`<button type="button" class="${styles.button}" data-placement="${o.placement}" popovertarget="${o.id}" data-cue aria-label="${o.label ?? "Data credits"}" aria-expanded="false">${raw(ICON)}</button
    ><div id="${o.id}" class="gmt-popover ${styles.panel}" data-placement="${o.placement}" data-columns="${Math.min(MAX_COLUMNS, Math.ceil(o.credits.length / SOURCES_PER_COLUMN))}" data-credits-panel popover>${o.lead}${creditList(o.credits)}</div>`;
}
