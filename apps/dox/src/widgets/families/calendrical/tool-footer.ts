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
  /** What the closed calls say they hold; a tool with lanes and pages leaves it out. */
  callsLabel?: string;
  /** The calls' numbered heading, for a tool with more than two sections before them. */
  callsHeading?: string;
  /** The frame as first drawn, for a tool that sizes it with calls of its own. */
  frame?: SafeHtml;
  notes?: readonly string[];
  links?: Parameters<typeof toolLinks>[0]["links"];
}): SafeHtml {
  const { notes = [], links = [] } = o;
  return html`${callsSection(
    o.id,
    o.slotClass,
    o.maxCallLines,
    o.callsLabel,
    o.callsHeading,
    o.frame,
  )}${notes.map((note) => quietNote(note))}${
    links.length === 0 ? "" : toolLinks({ label: TOOL_LINKS_LABEL, links })
  }`;
}
