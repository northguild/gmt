/**
 * What a card of the /upstream/ tracker says, worked out from the filing's own fields. The card
 * (`UpstreamCard.astro`) and the text surfaces (`mdx-jsx-upstream.ts`) both read it.
 */
import { filingGroup, type UpstreamFiling } from "../data/upstream-filings";
import { asDate } from "./upstream-summary";

/** The three filter buttons, in page order. Every filing belongs to exactly one. */
export const CARD_FILTERS = [
  { id: "temporal", label: "Temporal and polyfills" },
  { id: "engines", label: "Engines and language data" },
  { id: "calendars", label: "Calendars proposed" },
] as const;

type CardFilter = (typeof CARD_FILTERS)[number]["id"];

/** How many cards show before "Show all". */
export const FIRST_CARDS = 12;

/** The repositories of the Temporal standard and its polyfills. */
const TEMPORAL_GROUPS: ReadonlySet<string> = new Set([
  "js-temporal/temporal-polyfill",
  "tc39/proposal-temporal",
  "fullcalendar/temporal-polyfill",
]);

export function cardFilter(f: UpstreamFiling): CardFilter {
  if (f.calendar) return "calendars";
  return TEMPORAL_GROUPS.has(filingGroup(f).id) ? "temporal" : "engines";
}

/** The tracker's title, without the `Polyfill: ` prefix the card's reference already says. */
export const cardTitle = (f: UpstreamFiling): string =>
  f.title.replace(/^Polyfill: /, "");

export const cardKind = (f: UpstreamFiling): "Pull request" | "Issue" =>
  f.tracker === "github" && f.kind === "pr" ? "Pull request" : "Issue";

/** Who filed it and when. */
export function filedLine(f: UpstreamFiling): string {
  return f.role === "contributor"
    ? `Filed by someone else on ${asDate(f.createdAt)}. We added evidence.`
    : `Filed by us on ${asDate(f.createdAt)}.`;
}

/** What a GMT user gets today, in one line. */
export function gmtLine(
  f: Pick<UpstreamFiling, "gmtGuard" | "gmtNote" | "gmtUnguarded">,
): string {
  if (f.gmtGuard) return "GMT gives you the correct answer today.";
  if (f.gmtUnguarded) return "GMT has no workaround for this yet.";
  if (f.gmtNote) return "GMT is not affected.";
  return "What this means for GMT is not recorded yet.";
}
