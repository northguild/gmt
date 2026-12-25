/**
 * toolFooter: what closes a calendrical tool under its two sections: the calls, the quiet notes
 * and the links to other tools. The tool gives the words; this file holds no data.
 */
import { html, toolLinks, type SafeHtml } from "../../builders";
import { callsSection } from "../yearly/calls-frame";
import { quietNote } from "./quiet-note";

export function toolFooter(o: {
  id: (name: string) => string;
  slotClass: string;
  maxCallLines: number;
  callsLabel: string;
  notes: readonly string[];
  links: Parameters<typeof toolLinks>[0]["links"];
}): SafeHtml {
  return html`${callsSection(
    o.id,
    o.slotClass,
    o.maxCallLines,
    o.callsLabel,
  )}${o.notes.map((note) => quietNote(note))}${toolLinks({
    label: "Open another tool",
    links: o.links,
  })}`;
}
