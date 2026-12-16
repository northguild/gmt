/**
 * The `temporal` slide's five positioning lines: a big claim and, under most, the small line that
 * is its evidence. Every number and name is read from the site's own data (the migrate maps, the
 * canary snapshot, the library comparison, the industry list), never typed; no library is named.
 */
import { groupsStillNeeded } from "~/data/temporal-compat";
import { competitorTimeResolutionLabel } from "~/data/library-comparison";
import { migrationMaps } from "~/data/migration-maps";
import { gmtStats } from "~/data/gmt-stats";
import { industryTag } from "~/lib/industry-tags";

export interface PositioningLine {
  readonly claim: string;
  readonly evidence?: string;
}

/**
 * A call with no GMT function is one where the string is already the value and nothing replaces
 * the call (`MapRow.gmt`), so it counts as covered: every listed call is either mapped or needs none.
 */
export function positioningLines(): PositioningLine[] {
  const calls = migrationMaps.flatMap((m) => [...m.rows, ...m.more]);
  const unneeded = calls.filter((c) => c.gmt.length === 0).length;
  return [
    { claim: "A complete replacement for `Date`." },
    {
      claim: "A complete replacement for the legacy date libraries.",
      evidence: `all ${calls.length} calls they offer covered; ${unneeded} need no call at all`,
    },
    {
      claim: "Safer than Temporal and its polyfills.",
      evidence: `${groupsStillNeeded} known engine bugs worked around, checked every week`,
    },
    {
      claim: "Nanosecond precision.",
      evidence: `others stop at ${competitorTimeResolutionLabel().toLowerCase()}`,
    },
    {
      claim: "Beyond parsing, calculations and formatting: into industry.",
      evidence: gmtStats.industryLayers
        .map((l) => industryTag(l.id)!.label)
        .join(" · "),
    },
  ];
}
