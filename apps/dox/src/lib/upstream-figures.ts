/**
 * The six figures at the top of /upstream/, all counted from `upstream-filings.ts`.
 */
import {
  contributions,
  filedByUs,
  filings,
  filingsWithMaintainerResponse,
  unguardedInGmt,
  type UpstreamFiling,
} from "../data/upstream-filings";
import type { Figure } from "./figure-tiles";

/** How many different calendars the proposals ask for; two proposals for one calendar count once. */
export function distinctCalendars(
  list: readonly Pick<UpstreamFiling, "calendar">[],
): number {
  return new Set(list.flatMap((f) => f.calendar ?? [])).size;
}

const figure = (value: number, label: string): Figure => ({
  value: String(value),
  label,
});

export const upstreamFigures: readonly Figure[] = [
  figure(filedByUs, "reports filed by us"),
  figure(contributions, "contributions to other people's reports"),
  figure(filings.filter((f) => f.state === "closed").length, "closed"),
  figure(filingsWithMaintainerResponse, "answered by a maintainer"),
  figure(distinctCalendars(filings), "calendars proposed"),
  figure(unguardedInGmt, "not guarded in GMT"),
];
