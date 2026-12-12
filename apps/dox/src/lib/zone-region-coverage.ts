/**
 * Which zones cover which regions, measured on a lon/lat grid: the geometry behind a clock-change
 * checker's state-by-state figure. gmt has no function for this, so it reads two feature
 * collections (the regions and the time-zone areas) with `d3-geo`.
 *
 * A zone covers a region only when it holds at least `minShare` of the region's sampled area. The
 * boundary files are simplified, and two simplified sources meeting leave border slivers; the
 * threshold keeps those out. Pure and synchronous; a caller memoises it.
 */
import { geoBounds, geoContains, type GeoPermissibleObjects } from "d3-geo";

/** The part of a GeoJSON FeatureCollection this module reads. */
export interface FeatureSet {
  features: readonly {
    properties?: Record<string, unknown> | null;
    geometry: unknown;
  }[];
}

interface CoverageOptions {
  /** The smallest share of a region's sampled area a zone must hold to count, from 0 to 1. */
  minShare: number;
  /** Grid samples along a region's longer side; a small region still gets some. */
  samplesAcross: number;
}

export interface Coverage {
  /** The zones' regions, each list sorted. */
  byZone: Map<string, string[]>;
  /** The regions' zones, each list sorted. */
  byRegion: Map<string, string[]>;
  /**
   * The most new zones a separate choice in each region could need: the sum over zones of
   * (regions covered − 1), because a region's parts that are already separate zones add nothing.
   */
  mostNewZones: number;
}

/** A feature's key: the string at `key` in its properties, if there is one. */
export const keyOf = (
  feature: { properties?: Record<string, unknown> | null },
  key: string,
): string | undefined => {
  const value = feature.properties?.[key];
  return typeof value === "string" ? value : undefined;
};

/** A longitude within `[west, east]`, where `west > east` means the range crosses 180°. */
const inLongitudes = (lon: number, west: number, east: number): boolean =>
  west <= east ? lon >= west && lon <= east : lon >= west || lon <= east;

const wrap = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;

/** One polygon of a feature, with its bounds: a point test skips the polygons it cannot be in. */
interface Part {
  geometry: GeoPermissibleObjects;
  west: number;
  south: number;
  east: number;
  north: number;
}

/** A feature's polygons, each with its bounds, so a point test touches only the polygons nearby. */
function partsOf(feature: { geometry: unknown }): Part[] {
  const geometry = feature.geometry as {
    type: string;
    coordinates?: unknown[];
  };
  const polygons: GeoPermissibleObjects[] =
    geometry.type === "MultiPolygon"
      ? (geometry.coordinates ?? []).map(
          (coordinates) =>
            ({ type: "Polygon", coordinates }) as GeoPermissibleObjects,
        )
      : [geometry as GeoPermissibleObjects];
  return polygons.map((polygon) => {
    const [[west, south], [east, north]] = geoBounds(polygon);
    return { geometry: polygon, west, south, east, north };
  });
}

const inParts = (parts: readonly Part[], lon: number, lat: number): boolean =>
  parts.some(
    (part) =>
      lat >= part.south &&
      lat <= part.north &&
      inLongitudes(lon, part.west, part.east) &&
      geoContains(part.geometry, [lon, lat]),
  );

/** The grid samples of one region, as `[lon, lat, area weight]`. */
function sampleRegion(
  parts: readonly Part[],
  samplesAcross: number,
): [number, number, number][] {
  const south = Math.min(...parts.map((p) => p.south));
  const north = Math.max(...parts.map((p) => p.north));
  // A region that crosses the antimeridian (Alaska, with the Aleutians) has a part with
  // west > east, so its longitudes run from the westernmost part east through 180°.
  const [west, lonSpan] = lonRange(parts);
  const step = Math.max(lonSpan, north - south) / samplesAcross;
  const samples: [number, number, number][] = [];
  for (let lat = south + step / 2; lat < north; lat += step) {
    const weight = Math.cos((lat * Math.PI) / 180);
    for (let lon = west + step / 2; lon < west + lonSpan; lon += step) {
      const point: [number, number] = [wrap(lon), lat];
      if (inParts(parts, point[0], point[1])) samples.push([...point, weight]);
    }
  }
  return samples;
}

/** The westernmost longitude of a region and how far east its parts reach, across 180° if need be. */
function lonRange(parts: readonly Part[]): [number, number] {
  const crossing = parts.some((p) => p.west > p.east);
  if (!crossing)
    return [
      Math.min(...parts.map((p) => p.west)),
      Math.max(...parts.map((p) => p.east)) -
        Math.min(...parts.map((p) => p.west)),
    ];
  // Measure eastward from the part that starts furthest west of 180°.
  const west = Math.min(
    ...parts.map((p) => (p.west > p.east ? p.west : p.west + 360)),
  );
  const east = Math.max(
    ...parts.map((p) => (p.west > p.east ? p.east + 360 : p.east + 360)),
  );
  return [west > 180 ? west - 360 : west, east - west];
}

/**
 * The zones that cover each region, and the bound on the new zones a separate choice per region
 * could need. A sample in no zone feature, or in a feature without `zoneKey` (the land no zone
 * covers), counts toward the region's area but toward no zone.
 */
export function coverage(
  regions: FeatureSet,
  regionKey: string,
  zones: FeatureSet,
  zoneKey: string,
  options: CoverageOptions,
): Coverage {
  const zoned = zones.features.flatMap((feature) => {
    const id = keyOf(feature, zoneKey);
    return id === undefined ? [] : [{ id, parts: partsOf(feature) }];
  });
  let last = zoned[0];
  // Neighbouring samples usually share a zone, so the last hit is tried first.
  const zoneAt = (lon: number, lat: number): string | undefined => {
    if (last && inParts(last.parts, lon, lat)) return last.id;
    const hit = zoned.find((z) => inParts(z.parts, lon, lat));
    if (hit) last = hit;
    return hit?.id;
  };

  const byZone = new Map<string, string[]>();
  const byRegion = new Map<string, string[]>();
  for (const region of regions.features) {
    const id = keyOf(region, regionKey);
    if (id === undefined) continue;
    const weights = new Map<string, number>();
    let total = 0;
    const regionParts = partsOf(region);
    for (const [lon, lat, weight] of sampleRegion(
      regionParts,
      options.samplesAcross,
    )) {
      total += weight;
      const zone = zoneAt(lon, lat);
      if (zone !== undefined)
        weights.set(zone, (weights.get(zone) ?? 0) + weight);
    }
    const covering = [...weights]
      .filter(([, weight]) => total > 0 && weight / total >= options.minShare)
      .map(([zone]) => zone)
      .sort();
    if (covering.length === 0) continue;
    byRegion.set(id, covering);
    for (const zone of covering)
      byZone.set(zone, [...(byZone.get(zone) ?? []), id].sort());
  }
  let mostNewZones = 0;
  for (const list of byZone.values()) mostNewZones += list.length - 1;
  return { byZone, byRegion, mostNewZones };
}
