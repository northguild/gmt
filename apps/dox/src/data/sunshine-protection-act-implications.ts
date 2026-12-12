/**
 * The Sunshine Protection Act page's "What it changes for software": what the US clock changes
 * mean for code that holds times. The zones, dates and years are this page's literal examples
 * (`US_IMPLICATIONS`); every number, date and name in the cards comes from the facts, which
 * `lib/clock-change-implications.ts` computes from the build's tz data. The wording is dated and
 * tense-free, and it names no law (`sunshine-protection-act-wording.test.ts`).
 *
 * Compute at build time only, because only Node names its tz and ICU versions.
 */
import {
  daylightSavingBetween,
  embeddedRuleShift,
  namesAt,
  transitionsByYear,
  winterSpan,
  zonesChangingWith,
  type DaylightSavingYear,
  type TransitionYear,
  type RuleShift,
  type WinterSpan,
  type ZoneName,
  type ZonesChangingWith,
  updateLag,
} from "../lib/clock-change-implications";
import { runtimeIcuVersion, runtimeTzVersion } from "../lib/runtime-tz";
import {
  US_LAG,
  type LagConfig,
  type LagFacts,
} from "./sunshine-protection-act-lag";
import {
  US_SPLIT,
  splitFacts,
  type SplitConfig,
  type SplitFacts,
} from "./sunshine-protection-act-split";

interface ImplicationConfig {
  /** The zone whose clock-change dates set "the change dates", such as New York. */
  referenceZone: string;
  /** How the card words those dates: "US" in "both US dates". */
  datesLabel: string;
  /** The region whose zones are counted first. */
  homeRegion: string;
  /** Another checker for a region whose rules are changing, linked from the zones card. */
  neighbour: { href: string; text: string };
  /** Two zones that share a region name but not an offset. */
  pair: readonly [string, string];
  pairInstant: string;
  /** The place and date tz models differently from the law, for the names card. */
  modelledChange: { place: string; date: string };
  /** The years of the daylight-saving check: before, and after the change. */
  beforeYear: number;
  afterYear: number;
  transitionYears: readonly number[];
  /** The state outlines, zone shapes and threshold of the state-by-state figure. */
  split: SplitConfig;
  /** The cited decision dates and the checker linked for runtime versions. */
  lag: LagConfig;
  invite: { utc: string; offset: string; zone: string };
}

export const US_IMPLICATIONS: ImplicationConfig = {
  referenceZone: "America/New_York",
  datesLabel: "US",
  homeRegion: "US",
  neighbour: {
    href: "/check/canada-2026-clock-change/",
    text: "Canada 2026 clock-change checker",
  },
  pair: ["America/Vancouver", "America/Los_Angeles"],
  pairInstant: "2027-01-15T20:00:00Z",
  modelledChange: { place: "British Columbia", date: "2026-11-01" },
  beforeYear: 2025,
  afterYear: 2027,
  transitionYears: [2025, 2026, 2027],
  split: US_SPLIT,
  lag: US_LAG,
  invite: {
    utc: "2027-01-15T17:00:00Z",
    offset: "-08:00",
    zone: "America/Vancouver",
  },
};

export interface ImplicationFacts {
  config: ImplicationConfig;
  /** The year of the change dates the zones card counts. */
  year: number;
  tz: string;
  icu: string;
  zones: ZonesChangingWith;
  winter: WinterSpan | null;
  names: ZoneName[];
  dst: DaylightSavingYear[];
  past: TransitionYear[];
  split: SplitFacts;
  lag: LagFacts[];
  invite: RuleShift;
}

const memo = new WeakMap<ImplicationConfig, Map<number, ImplicationFacts>>();

/** The figures of one checker for one year, computed once per process. */
export function implicationFacts(
  config: ImplicationConfig,
  year: number,
): ImplicationFacts {
  const byYear = memo.get(config) ?? new Map<number, ImplicationFacts>();
  memo.set(config, byYear);
  const seen = byYear.get(year);
  if (seen) return seen;
  const facts: ImplicationFacts = {
    config,
    year,
    tz: runtimeTzVersion(),
    icu: runtimeIcuVersion(),
    zones: zonesChangingWith(config.referenceZone, year),
    winter: winterSpan(config.referenceZone, year),
    names: namesAt(config.pair, config.pairInstant),
    dst: daylightSavingBetween(config.pair[0], [
      config.beforeYear,
      config.beforeYear + 1,
      config.afterYear,
    ]),
    past: transitionsByYear(config.pair[0], config.transitionYears),
    split: splitFacts(config.split),
    lag: updateLag(config.lag.rows),
    invite: embeddedRuleShift(
      config.invite.zone,
      config.invite.utc,
      config.invite.offset,
    ),
  };
  byYear.set(year, facts);
  return facts;
}
