/** The onward links of a calendar tool, as `toolFooter` takes them. */
import { ONWARD_LINKS } from "~/data/onward-links";
import { encodeWidgetPermalink } from "./widget-permalink";

/** The links for the widget named `name`; none for a tool that paints its own. */
export function onwardLinks(name: string): { text: string; href: string }[] {
  return (ONWARD_LINKS[name] ?? []).map(([kind, text]) => ({
    text,
    href: encodeWidgetPermalink(kind, {}),
  }));
}
