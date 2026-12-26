/**
 * publishedNote: the line that says a year is the library's own computation, with the sources of
 * the dates that are published: the rule where one publisher covers every year, and both the
 * calendar and the notice, by their titles, where only some years are checked. It sits under the plate that shows the year, and it keeps its
 * room whether it is on or off, so a drag across the limit moves nothing.
 *
 * Built on `reservedText`: `live` for a computed year, `off` otherwise. While it is off, each link
 * is out of the tab order and hidden from assistive technology (`inert` and `visibility`), and
 * the room stays. It is not a live region: the tool's own status line, which is announced, says
 * "computed". A calendar with no published limit draws nothing and keeps no room.
 *
 * Which year is computed is `isComputed`, one comparison against the calendar's data, so one edit
 * of the limit moves the text and the switch together.
 */
import { html, type SafeHtml } from "../../builders/html";
import { link } from "../../builders/link";
import { reservedText } from "../holiday/reserved-text";
import { isComputed, type PublishedLimit } from "~/lib/published-limit";
import styles from "./published-note.module.css";

const SOURCE_LABEL = "Source";

const sentence = (limit: PublishedLimit): string =>
  limit.publisher === undefined
    ? `Computed by the library. Month lengths are checked against official calendars for ${limit.firstYear} to ${limit.yearLabel}.`
    : `Computed by the library. ${capital(limit.publisher)} has published dates up to ${limit.yearLabel}.`;

const sourceLink = (href: string, body: string): SafeHtml =>
  link({ href, body, class: styles.source });

const sourceLinks = (limit: PublishedLimit): SafeHtml =>
  limit.publisher === undefined
    ? html`${sourceLink(limit.rule.href, limit.rule.title)} · ${sourceLink(limit.table.href, limit.table.title)}`
    : sourceLink(limit.rule.href, SOURCE_LABEL);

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
  const links = sourceLinks(o.limit);
  return html`<p
    class="${styles.note}"
    ${o.part === undefined ? "" : html`id="${o.part}"`}
    role="note"
    aria-label="Published dates"
    ${on ? "" : html` inert`}>${reservedText({
      text,
      state: on ? "live" : "off",
      samples: [text],
      format: (words) => html`${words} ${links}`,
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
