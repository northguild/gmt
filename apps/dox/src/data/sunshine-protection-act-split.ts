/**
 * The Sunshine Protection Act page's split figure, under "If the clocks stop changing": a
 * state-by-state choice splits zones, drawn as two maps: the zones today, and each state cut along
 * its zones. The numbers and the outlines come from the page's own boundary files
 * (`lib/zone-region-coverage.ts`, and the interactive map's projection), not from gmt, which has
 * no function for geometry. The maps' paths are written here, at build time, so the page draws
 * them with no script and prints them. The zones
 * come from the files' time-zone shapes and the states from their state outlines, so the figure
 * names the timezone-boundary-builder and Natural Earth releases, not a tz release.
 *
 * Compute at build time only, never at module import.
 */
import { geoPath, type GeoPath, type GeoStreamWrapper } from "d3-geo";
import stateBoundaries from "../assets/state-boundaries-us.json";
import zoneBoundaries from "../assets/timezone-boundaries-us.json";
import { usCompositeFit } from "../lib/us-composite-fit";
import { geoUsComposite } from "../lib/us-projection";
import stateNames from "../lib/us-state-names.json";
import { coverage, keyOf, type FeatureSet } from "../lib/zone-region-coverage";
import {
  splitRegions,
  type ImplicationFigure,
  type MapArea,
  type MapRegion,
} from "./clock-change-figure";
import { plural } from "~/lib/plural";
import { captionParts } from "./clock-change-implication-text";
import { cite } from "./sunshine-protection-act-sources";

type Frame = readonly [readonly [number, number], readonly [number, number]];

/** A projection fitted to a drawing, the drawing's height, and the frames of its insets. */
interface SplitDrawing {
  projection: GeoStreamWrapper;
  height: number;
  frames: Frame[];
}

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
  /** The drawing both maps share, `width` wide. */
  draw: (width: number) => SplitDrawing;
}

/** The maps' drawing width, in the units their paths are written in: one unit, one digit. */
const MAP_WIDTH = 800;
const MAP_MARGIN = 8;

export const US_SPLIT: SplitConfig = {
  regions: stateBoundaries as FeatureSet,
  regionKey: "postal",
  zones: zoneBoundaries as FeatureSet,
  zoneKey: "tzid",
  names: stateNames,
  minShare: 0.01,
  samplesAcross: 60,
  // The page's own composite (lower 48, Alaska, Hawaii and the territories in a strip of insets),
  // fitted as the interactive map fits it, less the band its credits button sits in.
  draw: (width) => {
    const fit = usCompositeFit(width, MAP_MARGIN);
    const projection = geoUsComposite()
      .scale(fit.scale)
      .translate(fit.translate);
    return {
      projection,
      height: fit.drawn,
      frames: Object.entries(projection.frames())
        .filter(([part]) => part !== "lower48")
        .map(([, frame]) => frame),
    };
  },
};

/**
 * The split, as the drawing of both maps: every zone that covers a state, and every state with the
 * zones that cover it. The counts the figure states (zones today, zones if each state chooses
 * alone, the widest zone, the split states) all follow from the states' zone lists.
 */
export interface SplitFacts {
  minShare: number;
  width: number;
  height: number;
  frames: Frame[];
  zones: MapArea[];
  regions: MapRegion[];
}

const memo = new WeakMap<SplitConfig, SplitFacts>();

/** Where a region's count goes: the middle of its largest part, so not in a lake or the sea. */
function labelAt(path: GeoPath, geometry: unknown): readonly [number, number] {
  const shape = geometry as { type: string; coordinates: unknown[] };
  const parts =
    shape.type === "MultiPolygon"
      ? shape.coordinates.map((coordinates) => ({
          type: "Polygon" as const,
          coordinates,
        }))
      : [shape];
  const largest = parts.reduce((a, b) =>
    path.area(b as never) > path.area(a as never) ? b : a,
  );
  const [x, y] = path.centroid(largest as never);
  return [Math.round(x), Math.round(y)];
}

/** The split of one checker's regions, computed once per process. */
export function splitFacts(config: SplitConfig): SplitFacts {
  const seen = memo.get(config);
  if (seen) return seen;
  const { byRegion } = coverage(
    config.regions,
    config.regionKey,
    config.zones,
    config.zoneKey,
    config,
  );
  const drawing = config.draw(MAP_WIDTH);
  const path = geoPath(drawing.projection).digits(0);
  const covering = new Set([...byRegion.values()].flat());
  const named = (key: string): string => {
    const name = config.names[key];
    if (name === undefined) throw new Error(`no name for region ${key}`);
    return name;
  };
  const facts: SplitFacts = {
    minShare: config.minShare,
    width: MAP_WIDTH,
    height: drawing.height,
    frames: drawing.frames,
    zones: config.zones.features.flatMap((feature) => {
      const key = keyOf(feature, config.zoneKey);
      return key !== undefined && covering.has(key)
        ? [{ key, d: path(feature.geometry as never) ?? "" }]
        : [];
    }),
    regions: config.regions.features.flatMap((feature) => {
      const key = keyOf(feature, config.regionKey);
      if (key === undefined) return [];
      return [
        {
          key,
          name: named(key),
          d: path(feature.geometry as never) ?? "",
          zones: byRegion.get(key) ?? [],
          at: labelAt(path, feature.geometry),
        },
      ];
    }),
  };
  memo.set(config, facts);
  return facts;
}

/** The zone that covers the most states, by name when two tie. */
function widestZone(split: SplitFacts): { zone: string; states: number } {
  const states = new Map<string, number>();
  for (const region of split.regions)
    for (const zone of region.zones)
      states.set(zone, (states.get(zone) ?? 0) + 1);
  const widest = [...states]
    .map(([zone, n]) => ({ zone, states: n }))
    .sort((a, b) => b.states - a.states || a.zone.localeCompare(b.zone))[0];
  if (!widest) throw new Error("no zone covers any region");
  return widest;
}

export function splitFigure(split: SplitFacts): ImplicationFigure {
  const percent = `${Math.round(split.minShare * 100)}%`;
  const today = split.zones.length;
  // Each state's part of a zone becomes a zone of its own, so a zone in n states becomes n; a
  // state's parts that are already separate zones add nothing (see the second paragraph).
  const alone = split.regions.reduce((n, r) => n + r.zones.length, 0);
  const widest = widestZone(split);
  const states = plural(splitRegions(split).length, "state");
  return {
    id: "sunshine-impl-split",
    heading: "A state-by-state choice splits zones",
    takeaway: [
      { strong: `${states} span more than one zone.` },
      ` A separate choice in each could need at most ${plural(alone - today, "new zone")}.`,
    ],
    visuals: [
      {
        kind: "split-map",
        id: "sunshine-split-map",
        label: "The zones today, and if each state chooses alone",
        width: split.width,
        height: split.height,
        frames: split.frames,
        zones: split.zones,
        regions: split.regions,
        today: `Today: ${plural(today, "zone")}`,
        alone: `If each state chooses alone: up to ${plural(alone, "zone")}`,
        regionWord: "State",
      },
      {
        kind: "plates",
        label: "The widest zone, and the most new zones",
        plates: [
          {
            caption: "Widest zone",
            value: `${widest.states} states`,
            lines: [widest.zone],
            series: 1,
          },
          {
            caption: "Most new zones",
            value: String(alone - today),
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
          "Three other national proposals let each state choose whether to change. In two, which share one text, a state may keep daylight time all year while the rest still change their clocks. In the third, every state stays on standard time, and a state may move its clocks an hour ahead, all year or for part of it (see ",
          cite("lawOther"),
          ").",
        ],
      },
      {
        kind: "p",
        parts: [
          "tz keeps a separate zone for each area whose clock history since 1970 differs (see ",
          cite("tzTheory"),
          "), so a state’s parts that are already separate zones add nothing.",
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
