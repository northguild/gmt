import {
  geoArea,
  geoContains,
  geoDistance,
  type GeoPermissibleObjects,
} from "d3-geo";
import stateBoundaries from "../assets/state-boundaries-us.json";
import zoneBoundaries from "../assets/timezone-boundaries-us.json";
import { coverage, type FeatureSet } from "./zone-region-coverage";
import usZones from "./us-region-zones.json";

/** A box ring in `d3-geo`'s winding: the sides run clockwise as seen on a map. */
const box = (west: number, south: number, east: number, north: number) => ({
  type: "Polygon" as const,
  coordinates: [
    [
      [west, south],
      [west, north],
      [east, north],
      [east, south],
      [west, south],
    ],
  ],
});

const features = (
  key: string,
  ...items: [string | undefined, ReturnType<typeof box>][]
): FeatureSet => ({
  features: items.map(([id, geometry]) => ({
    properties: id === undefined ? { land: "other" } : { [key]: id },
    geometry,
  })),
});

const options = { minShare: 0.01, samplesAcross: 100 };

describe("coverage on synthetic squares", () => {
  const regions = features("r", ["R", box(0, 0, 1, 1)]);

  it("counts a zone that holds half of a region, and one that holds a sliver not at all", () => {
    const zones = features(
      "z",
      ["Half", box(0, 0, 1, 0.5)],
      ["Rest", box(0, 0.5, 1, 0.996)],
      ["Sliver", box(0, 0.996, 1, 1)],
    );
    const { byRegion } = coverage(regions, "r", zones, "z", options);
    expect(byRegion.get("R")).toEqual(["Half", "Rest"]);
  });

  it("lets minShare decide whether a zone covers a region", () => {
    const zones = features(
      "z",
      ["Big", box(0, 0.05, 1, 1)],
      ["Small", box(0, 0, 1, 0.05)],
    );
    const loose = coverage(regions, "r", zones, "z", options);
    const strict = coverage(regions, "r", zones, "z", {
      ...options,
      minShare: 0.1,
    });
    expect(loose.byRegion.get("R")).toEqual(["Big", "Small"]);
    expect(strict.byRegion.get("R")).toEqual(["Big"]);
  });

  it("never counts land no zone covers as a zone", () => {
    const zones = features(
      "z",
      ["Left", box(0, 0, 0.3, 1)],
      [undefined, box(0.3, 0, 1, 1)],
    );
    const { byZone, byRegion } = coverage(regions, "r", zones, "z", options);
    expect([...byZone.keys()]).toEqual(["Left"]);
    expect(byRegion.get("R")).toEqual(["Left"]);
  });

  it("samples both halves of a region that crosses the antimeridian", () => {
    const across = features("r", ["Across", box(170, 0, -170, 1)]);
    const zones = features(
      "z",
      ["East", box(170, 0, 180, 1)],
      ["West", box(-180, 0, -170, 1)],
    );
    const { byRegion } = coverage(across, "r", zones, "z", options);
    expect(byRegion.get("Across")).toEqual(["East", "West"]);
  });

  it("sums (regions covered − 1) over zones, so a region split in two adds nothing alone", () => {
    const two = features("r", ["A", box(0, 0, 1, 1)], ["B", box(2, 0, 3, 1)]);
    const zones = features("z", ["Shared", box(0, 0, 3, 1)]);
    expect(coverage(two, "r", zones, "z", options).mostNewZones).toBe(1);
    const separate = features(
      "z",
      ["Z1", box(0, 0, 1, 1)],
      ["Z2", box(2, 0, 3, 1)],
    );
    expect(coverage(two, "r", separate, "z", options).mostNewZones).toBe(0);
  });
});

/** Every vertex of a polygon or multipolygon. */
const vertices = (geometry: {
  type: string;
  coordinates: unknown;
}): [number, number][] =>
  (geometry.type === "Polygon"
    ? [geometry.coordinates as number[][][]]
    : (geometry.coordinates as number[][][][])
  ).flatMap((polygon) => polygon.flat()) as [number, number][];

/**
 * The states a principal location is in by a direct point test, plus the states whose outline
 * passes within about 60 km: a city on a border or the coast can fall on either side of the
 * simplified outlines. A point near none gets the state whose outline passes nearest.
 */
function statesAt(point: [number, number]): string[] {
  const near = new Set<string>();
  let nearest = { postal: "", distance: Infinity };
  for (const state of stateBoundaries.features) {
    if (geoContains(state.geometry as GeoPermissibleObjects, point))
      near.add(state.properties.postal);
    for (const vertex of vertices(state.geometry)) {
      const distance = geoDistance(point, vertex);
      if (distance < 0.01) near.add(state.properties.postal);
      if (distance < nearest.distance)
        nearest = { postal: state.properties.postal, distance };
    }
  }
  return near.size > 0 ? [...near] : [nearest.postal];
}

describe("coverage on the page's boundary files", () => {
  let memo: ReturnType<typeof coverage> | undefined;
  const real = () =>
    (memo ??= coverage(
      stateBoundaries as FeatureSet,
      "postal",
      zoneBoundaries as FeatureSet,
      "tzid",
      { minShare: 0.01, samplesAcross: 60 },
    ));

  it("holds each zone-region pair once from either side", () => {
    const { byZone, byRegion } = real();
    const sum = (map: Map<string, string[]>) =>
      [...map.values()].reduce((total, list) => total + list.length, 0);
    expect(sum(byZone)).toBe(sum(byRegion));
  });

  it("bounds the new zones by the sum of (states covered − 1)", () => {
    const { byZone, mostNewZones } = real();
    let expected = 0;
    for (const states of byZone.values()) expected += states.length - 1;
    expect(mostNewZones).toBe(expected);
  });

  it("puts every drawn zone's principal location in a state it lists, or in a state it barely touches", () => {
    const { byZone } = real();
    const drawn = usZones.zones.filter(
      (zone) => !usZones.undrawn.includes(zone),
    );
    expect(drawn.length).toBeGreaterThan(0);
    for (const zone of drawn) {
      const point = (
        usZones.coords as unknown as Record<string, [number, number]>
      )[zone];
      expect(point, `${zone} has no principal location`).toBeDefined();
      const inside = statesAt(point!);
      const listed = byZone.get(zone) ?? [];
      if (inside.some((state) => listed.includes(state))) continue;
      // A zone the module does not list under its own principal state must be near or under the
      // threshold there, by the spherical area of the two shapes. The grid cannot resolve a zone
      // within a factor of three of the threshold, so that is the margin.
      const shape = zoneBoundaries.features.find(
        (f) => "tzid" in f.properties && f.properties.tzid === zone,
      );
      const state = stateBoundaries.features.find(
        (f) => f.properties.postal === inside[0],
      );
      const ratio =
        geoArea(shape!.geometry as GeoPermissibleObjects) /
        geoArea(state!.geometry as GeoPermissibleObjects);
      expect(
        ratio,
        `${zone}: its principal location is in ${inside.join(", ")}, but the zone lists ${listed.join(", ")}`,
      ).toBeLessThan(0.03);
    }
  });

  it("lists none of the undrawn zones", () => {
    const { byZone } = real();
    for (const zone of usZones.undrawn)
      expect(byZone.has(zone), zone).toBe(false);
  });
});
