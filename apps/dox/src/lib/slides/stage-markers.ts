/**
 * What the stage draws on the Earth for the camera's place and its position in the deck: the
 * route's pins and arcs, the clock pins the wall leaves, and the filing pins. A zone's time is
 * not drawn here: the one card (`stage-tag.ts`) reads it, and the pin it reads is ringed. Pure: it reads the route and the state it is given and returns the markers and arcs
 * for the engine.
 */
import type { GlobeArc, GlobeMarker, Rgba } from "~/lib/globe/types";
import type { readTheme } from "~/lib/globe/globe-theme";
import { isGeographic, labelOf, resolvePlace, type Place } from "./places";
import { keyOf, lngLat, reached, type Leg, type Stop } from "./stage-route";
import type { StageAt } from "./stage-state";

const ARC_ALTITUDE = 0.15;

type Theme = ReturnType<typeof readTheme>;

interface RouteDrawing {
  /** The place the camera is bound for. */
  target: Place;
  homeAt: StageAt;
  stops: readonly Stop[];
  legs: readonly Leg[];
  pins: ReadonlyMap<string, Stop["place"]>;
  theme: Theme;
  colours: { cyan: Rgba; teal: Rgba };
  clocks: { on: ReadonlySet<string> };
  /** The zones a lapse dates, and whether one plays. */
  lapse: { zones: readonly string[]; playing: boolean };
  /** The zone the card reads, whose pin is ringed. */
  featured: string | null;
  /** The filings each zone holds so far. */
  filings: ReadonlyMap<string, number>;
}

/**
 * The route's own pins: the current one big and ringed, or every one in the overview. A pin the
 * card reads carries no name of its own.
 */
function routePins(v: RouteDrawing, all: boolean): GlobeMarker[] {
  const current = isGeographic(v.target) ? keyOf(v.target) : undefined;
  const markers: GlobeMarker[] = [];
  for (const [key, p] of v.pins) {
    if (v.clocks.on.has(key)) continue;
    const on = all || key === current;
    const named = on && key !== v.featured;
    markers.push({
      id: `pin-${key}`,
      position: lngLat(p),
      radius: on ? 6 : 3.5,
      color: on ? v.theme.markerPrimary : v.theme.markerOther,
      ...(named ? { label: labelOf(p) } : {}),
      ...(key === current
        ? { ring: { radius: 11, width: 1.5, color: v.theme.markerPrimary } }
        : {}),
    });
  }
  return markers;
}

/** The clock pins: dots, the one the card reads big and ringed; grey beside a playing lapse. */
function clockPins(v: RouteDrawing): GlobeMarker[] {
  const markers: GlobeMarker[] = [];
  for (const zone of new Set([...v.clocks.on, ...v.lapse.zones])) {
    const place = resolvePlace(zone);
    if (!isGeographic(place)) continue;
    const id = `clock-${zone}`;
    const position = lngLat(place);
    if (zone === v.featured) {
      markers.push({
        id,
        position,
        radius: 6,
        color: v.theme.markerPrimary,
        ring: { radius: 11, width: 1.5, color: v.theme.markerPrimary },
      });
    } else {
      // The other clocks hold still as grey dots while a lapse moves time, so the dated pin reads alone.
      const quiet = v.lapse.playing && !v.lapse.zones.includes(zone);
      markers.push({
        id,
        position,
        radius: quiet ? 3.5 : 4.5,
        color: quiet ? v.theme.markerOther : v.theme.markerPrimary,
      });
    }
  }
  return markers;
}

function filingPins(v: RouteDrawing): GlobeMarker[] {
  const markers: GlobeMarker[] = [];
  for (const [zone, count] of v.filings) {
    const place = resolvePlace(zone);
    if (!isGeographic(place)) continue;
    markers.push({
      id: `filing-${zone}`,
      position: lngLat(place),
      radius: 5 + Math.min(count, 4),
      color: v.theme.markerPrimary,
      label: `${labelOf(place)} ${count}`,
    });
  }
  return markers;
}

/** The arcs flown so far, the latest bright; every arc in the overview. */
function routeArcs(v: RouteDrawing, all: boolean): GlobeArc[] {
  const reachedStops = v.stops.filter((s) => reached(s, v.homeAt));
  const flown = v.legs.filter((l) => reachedStops.includes(l.end));
  const arcs: GlobeArc[] = [];
  v.legs.forEach((leg, i) => {
    const isFlown = flown.includes(leg);
    if (!all && !isFlown) return;
    const isCurrent = isFlown && flown[flown.length - 1] === leg;
    arcs.push({
      id: `leg-${i}`,
      from: lngLat(leg.from),
      to: lngLat(leg.to),
      color: all || isCurrent ? v.colours.cyan : v.colours.teal,
      width: 2,
      altitude: ARC_ALTITUDE,
    });
  });
  return arcs;
}

export function drawRoute(v: RouteDrawing): {
  markers: GlobeMarker[];
  arcs: GlobeArc[];
} {
  const all = v.target.kind === "overview";
  return {
    markers: [...routePins(v, all), ...clockPins(v), ...filingPins(v)],
    arcs: routeArcs(v, all),
  };
}
