/**
 * publishedNote: the line that says a year is the library's own computation, with the source of
 * the dates that are published. It sits under the plate that shows the year, and it keeps its
 * room whether it is on or off, so a drag across the limit moves nothing.
 *
 * Built on `reservedText`: `live` for a computed year, `off` otherwise. While it is off, the link
 * is out of the tab order and hidden from assistive technology (`inert` and `visibility`), and
 * the room stays. It is not a live region: the tool's own status line, which is announced, says
 * "computed". A calendar with no published limit draws nothing and keeps no room.
 *
 * Which year is computed is `isComputed`, one comparison against the calendar's data, so one edit
 * of the limit moves the text and the switch together.
 */
import { isComputed, type PublishedLimit } from "~/data/bahai-calendar";
import { html, type SafeHtml } from "../../builders/html";
import { link } from "../../builders/link";
import { reservedText } from "../holiday/reserved-text";
import styles from "./published-note.module.css";

const SOURCE_LABEL = "Source";

const sentence = (limit: PublishedLimit): string =>
  `Computed by the library. ${capital(limit.publisher)} has published dates up to ${limit.yearLabel}.`;

const capital = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** The note's markup, with its room kept. `year: null` keeps the room and shows nothing. */
export function publishedNote(o: {
  /** The element's id, from the tool's `idScope`; none when the markup is redrawn whole. */
  part?: string;
  /** A calendar's `published`: `null` draws nothing and keeps no room. */
  limit: PublishedLimit | null;
  year: number | null;
}): SafeHtml {
  if (o.limit === null) return html``;
  const on = o.year !== null && isComputed(o.limit, o.year);
  const text = sentence(o.limit);
  const { rule } = o.limit;
  return html`<p
    class="${styles.note}"
    ${o.part === undefined ? "" : html`id="${o.part}"`}
    role="note"
    aria-label="Published dates"
    ${on ? "" : html` inert`}>${reservedText({
      text,
      state: on ? "live" : "off",
      samples: [text],
      format: (words) =>
        html`${words} ${link({
          href: rule.href,
          body: SOURCE_LABEL,
          class: styles.source,
        })}`,
    })}</p>`;
}

/** Switches a note `publishedNote` drew, in place: no node is replaced. */
export function paintPublishedNote(
  el: HTMLElement,
  limit: PublishedLimit | null,
  year: number | null,
): void {
  if (limit === null) return;
  const on = year !== null && isComputed(limit, year);
  el.toggleAttribute("inert", !on);
  el.querySelector("[data-state]")?.setAttribute(
    "data-state",
    on ? "live" : "off",
  );
}
