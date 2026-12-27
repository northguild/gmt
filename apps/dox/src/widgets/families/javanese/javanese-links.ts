/**
 * The links that close each Javanese tool: the other three, under their own names, in one order.
 */
import { encodeWidgetPermalink } from "~/lib/widget-permalink";

const TOOLS = [
  { slug: "one-day-two-kurup", text: "One Day, Two Kurup" },
  { slug: "eight-year-windu", text: "The Eight-Year Windu" },
  { slug: "weton-wheel", text: "Weton Wheel" },
  { slug: "javanese-month-starts", text: "Javanese Month Starts" },
] as const;

export const javaneseLinks = (current: (typeof TOOLS)[number]["slug"]) =>
  TOOLS.filter(({ slug }) => slug !== current).map(({ slug, text }) => ({
    text,
    href: encodeWidgetPermalink(slug, {}),
  }));
