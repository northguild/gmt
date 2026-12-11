/**
 * The Sunshine Protection Act page's split figure, under "If the clocks stop changing": a
 * state-by-state choice splits zones. The numbers come from the page's own boundary files
 * (`lib/zone-region-coverage.ts`), not from gmt, which has no function for geometry. The zones
 * come from the files' time-zone shapes and the states from their state outlines, so the figure
 * names the timezone-boundary-builder and Natural Earth releases, not a tz release.
 *
 * Compute at build time only, never at module import.
 */
import stateBoundaries from "../assets/state-boundaries-us.json";
import zoneBoundaries from "../assets/timezone-boundaries-us.json";
import stateNames from "../lib/us-state-names.json";
import { coverage, type FeatureSet } from "../lib/zone-region-coverage";
import type { ImplicationFigure } from "./clock-change-figure";
import { captionParts, plural } from "./clock-change-implication-text";
import { cite } from "./sunshine-protection-act-sources";

export interface SplitConfig {
  regions: FeatureSet;
  regionKey: string;
  zones: FeatureSet;
  zoneKey: string;
  /** A region's name by its key. */
  names: Readonly<Record<string, string>>;
  /** The smallest share of a state's sampled area that makes a zone cover it. */
  minShare: number;
  samplesAcross: number;
}

export const US_SPLIT: SplitConfig = {
  regions: stateBoundaries as FeatureSet,
  regionKey: "postal",
  zones: zoneBoundaries as FeatureSet,
  zoneKey: "tzid",
  names: stateNames,
  minShare: 0.01,
  samplesAcross: 60,
};

export interface SplitFacts {
  minShare: number;
  /** The states that two or more zones cover, most zones first, then by name. */
  multiZone: { state: string; zones: number }[];
  /** The zone that covers the most states. */
  widest: { zone: string; states: number };
  mostNewZones: number;
}

const memo = new WeakMap<SplitConfig, SplitFacts>();

/** The split of one checker's regions, computed once per process. */
export function splitFacts(config: SplitConfig): SplitFacts {
  const seen = memo.get(config);
  if (seen) return seen;
  const { byZone, byRegion, mostNewZones } = coverage(
    config.regions,
    config.regionKey,
    config.zones,
    config.zoneKey,
    config,
  );
  const named = (key: string): string => {
    const name = config.names[key];
    if (name === undefined) throw new Error(`no name for region ${key}`);
    return name;
  };
  const widest = [...byZone]
    .map(([zone, states]) => ({ zone, states: states.length }))
    .sort((a, b) => b.states - a.states || a.zone.localeCompare(b.zone))[0];
  if (!widest) throw new Error("no zone covers any region");
  const facts: SplitFacts = {
    minShare: config.minShare,
    multiZone: [...byRegion]
      .filter(([, zones]) => zones.length > 1)
      .map(([key, zones]) => ({ state: named(key), zones: zones.length }))
      .sort((a, b) => b.zones - a.zones || a.state.localeCompare(b.state)),
    widest,
    mostNewZones,
  };
  memo.set(config, facts);
  return facts;
}

export function splitFigure(split: SplitFacts): ImplicationFigure {
  const percent = `${Math.round(split.minShare * 100)}%`;
  const states = plural(split.multiZone.length, "state");
  return {
    id: "sunshine-impl-split",
    heading: "A state-by-state choice splits zones",
    takeaway: [
      { strong: `${states} span more than one zone.` },
      ` A separate choice in each could need at most ${plural(split.mostNewZones, "new zone")}.`,
    ],
    visuals: [
      {
        kind: "bars",
        label: "States by number of zones",
        unit: "zones",
        rows: split.multiZone.map(({ state, zones }) => ({
          label: state,
          value: zones,
        })),
      },
      {
        kind: "plates",
        label: "The widest zone, and the most new zones",
        plates: [
          {
            caption: "Widest zone",
            value: `${split.widest.states} states`,
            lines: [split.widest.zone],
            series: 1,
          },
          {
            caption: "Most new zones",
            value: String(split.mostNewZones),
            lines: ["if each state chooses alone"],
            series: 1,
          },
        ],
      },
    ],
    details: [
      {
        kind: "p",
        parts: [
          "Two of the other national proposals let each state choose for itself, and on its own date.",
        ],
      },
      {
        kind: "p",
        parts: [
          "tz keeps a separate zone for each area whose clock history since 1970 differs (see ",
          cite("tzTheory"),
          "), so a state’s parts that are already separate zones add nothing. For what these proposals say, see the ",
          cite("lawOther"),
          ".",
        ],
      },
      {
        kind: "p",
        parts: [
          `A zone counts as covering a state only when it holds at least ${percent} of the state’s sampled area. Smaller areas are slivers where two simplified boundary files meet.`,
        ],
      },
    ],
    sources: [
      "Data: ",
      cite("tbb"),
      " for the zones and ",
      cite("naturalEarth"),
      " for the states.",
    ],
    caption: captionParts("Counts come from simplified boundary files.", []),
  };
}
