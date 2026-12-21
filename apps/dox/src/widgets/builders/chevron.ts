/**
 * chevron: the arrow a step button shows, pointing back or on. Decorative: the button that holds
 * it carries the name ("Previous page", "Next month").
 */
import { html, type SafeHtml } from "./html";

const PATHS = {
  previous: "M12.5 4 6.5 10l6 6",
  next: "m7.5 4 6 6-6 6",
} as const;

export function chevron(way: keyof typeof PATHS): SafeHtml {
  return html`<svg viewBox="0 0 20 20" width="1em" height="1em" aria-hidden="true" focusable="false"><path d="${PATHS[way]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
