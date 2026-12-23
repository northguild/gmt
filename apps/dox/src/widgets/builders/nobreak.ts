/**
 * nobreak: text that must not break across lines (a date wraps after its hyphen otherwise).
 *
 * `gmt-nobreak` is a global class: Markdown pages carry the same span (`gmt-content.css`), so
 * one definition serves both.
 */
import { html, type SafeHtml } from "./html";

export function nobreak(inner: SafeHtml): SafeHtml {
  return html`<span class="gmt-nobreak">${inner}</span>`;
}

const ISO_DATE = /([+-]?\d{4,6}-\d{2}-\d{2})/;

/** A sentence whose ISO dates each stay on one line. */
export function unbrokenDates(text: string): SafeHtml {
  return html`${text
    .split(ISO_DATE)
    .map((part, i) => (i % 2 === 1 ? nobreak(html`${part}`) : html`${part}`))}`;
}
