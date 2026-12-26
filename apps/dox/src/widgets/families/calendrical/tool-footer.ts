/**
 * toolFooter: what closes a calendrical tool under its two sections: the calls, the quiet notes
 * and the links to other tools. The tool gives the words; this file holds no data. With no link
 * there is no group of links.
 */
import { html, toolLinks, type SafeHtml } from "../../builders";
import { callsSection } from "../yearly/calls-frame";
import { quietNote } from "./quiet-note";

/** The accessible name of the group of links, by which a mount finds one. */
export const TOOL_LINKS_LABEL = "Open another tool";

export function toolFooter(o: {
  id: (name: string) => string;
  slotClass: string;
  maxCallLines: number;
  callsLabel: string;
  /** The calls' numbered heading, for a tool with more than two sections before them. */
  callsHeading?: string;
  notes: readonly string[];
  links: Parameters<typeof toolLinks>[0]["links"];
}): SafeHtml {
  return html`${callsSection(
    o.id,
    o.slotClass,
    o.maxCallLines,
    o.callsLabel,
    o.callsHeading,
  )}${o.notes.map((note) => quietNote(note))}${
    o.links.length === 0
      ? ""
      : toolLinks({ label: TOOL_LINKS_LABEL, links: o.links })
  }`;
}
