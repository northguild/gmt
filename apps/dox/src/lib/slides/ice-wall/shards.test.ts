import {
  CRACK_FADE_MS,
  CRACK_MS,
  DOT_SCALE,
  FADE_END_MS,
  PIN_FIRST_MS,
  PIN_LAST_MS,
  PIN_START_MS,
  SINK_FIRST_MS,
  SINK_LAST_MS,
  arrivalMs,
  crackPose,
  pinnedPose,
  shardPose,
  sinkLanding,
  sinkPose,
} from "./shards";
import { cells, hashSeed } from "./voronoi";

const SEED = hashSeed("momentjs");
const all = cells(SEED, 24);
const cell = all[3]!;

describe("shardPose", () => {
  it("is the cell at rest at t = 0", () => {
    for (const c of all) {
      const pose = shardPose(c, SEED, 0);
      expect(pose.dx).toBeCloseTo(0, 12);
      expect(pose.dy).toBeCloseTo(0, 12);
      expect(pose.dz).toBeCloseTo(0, 12);
      expect(pose.angle).toBeCloseTo(0, 12);
      expect(pose.opacity).toBe(1);
    }
  });

  it("is clear by 1400 ms and stays clear", () => {
    expect(shardPose(cell, SEED, FADE_END_MS).opacity).toBe(0);
    expect(shardPose(cell, SEED, FADE_END_MS + 5000).opacity).toBe(0);
    expect(shardPose(cell, SEED, 800).opacity).toBeLessThan(1);
  });

  it("flies away from the impact and towards the camera, ever more slowly", () => {
    const impact = [0.5, 0.5] as const;
    const away = (t: number) => {
      const p = shardPose(cell, SEED, t, impact);
      return (
        p.dx * (cell.centroid[0] - impact[0]) +
        p.dy * (cell.centroid[1] - impact[1])
      );
    };
    expect(away(300)).toBeGreaterThan(0);
    expect(shardPose(cell, SEED, 300, impact).dz).toBeGreaterThan(0);
    const step1 = away(300) - away(0);
    const step2 = away(1500) - away(1200);
    expect(step2).toBeLessThan(step1);
  });

  it("is deterministic: the same inputs give the same pose, in any order", () => {
    const a = shardPose(cell, SEED, 420);
    shardPose(cell, SEED, 900);
    expect(shardPose(cell, SEED, 420)).toEqual(a);
    expect(shardPose(cell, SEED + 1, 420)).not.toEqual(a);
  });

  it("returns a unit spin axis", () => {
    const [x, y, z] = shardPose(cell, SEED, 100).axis;
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 12);
  });
});

describe("pinnedPose", () => {
  const from = [100, 80] as const;
  const to = [640, 300] as const;

  it("starts where the shard was and ends on the target point as a dot", () => {
    const start = pinnedPose(from, to, PIN_START_MS, 1200, 0.2);
    expect(start.x).toBeCloseTo(100, 9);
    expect(start.y).toBeCloseTo(80, 9);
    expect(start.scale).toBe(1);
    expect(start.arrived).toBe(false);
    const end = pinnedPose(from, to, 1200, 1200, 0.2);
    expect(end.x).toBeCloseTo(640, 9);
    expect(end.y).toBeCloseTo(300, 9);
    expect(end.scale).toBeCloseTo(DOT_SCALE, 9);
    expect(end.arrived).toBe(true);
    expect(end.opacity).toBe(0);
  });

  it("is deterministic and holds the target after arrival", () => {
    expect(pinnedPose(from, to, 900, 1200, 0.2)).toEqual(
      pinnedPose(from, to, 900, 1200, 0.2),
    );
    expect(pinnedPose(from, to, 5000, 1200, 0.2).x).toBeCloseTo(640, 9);
  });

  it("bows the path to one side", () => {
    const mid = pinnedPose(from, to, 850, 1200, 0.3);
    const straight = pinnedPose(from, to, 850, 1200, 0);
    expect(Math.hypot(mid.x - straight.x, mid.y - straight.y)).toBeGreaterThan(
      1,
    );
  });

  it("gives every shard an arrival inside the window", () => {
    for (const c of all) {
      const at = arrivalMs(c, SEED);
      expect(at).toBeGreaterThanOrEqual(PIN_FIRST_MS);
      expect(at).toBeLessThanOrEqual(PIN_LAST_MS);
    }
  });
});

describe("sinkPose", () => {
  const from = [100, 80] as const;
  const to = [640, 300] as const;
  const distance = (p: { x: number; y: number }) =>
    Math.hypot(p.x - to[0], p.y - to[1]);

  it("starts where the shard flies and lands on the spot as a dot", () => {
    const start = sinkPose(from, to, 0, 1000, 0.8);
    expect(start.x).toBeCloseTo(100, 9);
    expect(start.y).toBeCloseTo(80, 9);
    expect(start.scale).toBe(1);
    expect(start.arrived).toBe(false);
    const end = sinkPose(from, to, 1000, 1000, 0.8);
    expect(end.x).toBeCloseTo(640, 9);
    expect(end.y).toBeCloseTo(300, 9);
    expect(end.scale).toBeCloseTo(DOT_SCALE, 9);
    expect(end.arrived).toBe(true);
  });

  it("is pulled in ever faster, as by gravity", () => {
    const steps = [0, 250, 500, 750, 1000].map((t) =>
      distance(sinkPose(from, to, t, 1000, 0.8)),
    );
    const closed = steps.slice(1).map((d, i) => steps[i]! - d);
    for (let i = 1; i < closed.length; i++)
      expect(closed[i]!).toBeGreaterThan(closed[i - 1]!);
  });

  it("turns clockwise round the spot as it falls", () => {
    const mid = sinkPose(from, to, 600, 1000, 0.8);
    const before = Math.atan2(from[1] - to[1], from[0] - to[0]);
    const after = Math.atan2(mid.y - to[1], mid.x - to[0]);
    expect(after - before).toBeCloseTo(mid.angle, 9);
    expect(mid.angle).toBeGreaterThan(0);
  });

  it("lands every shard near the clock's centre, inside the landing window", () => {
    for (const c of all) {
      const landing = sinkLanding(c, SEED);
      expect(landing.arriveMs).toBeGreaterThanOrEqual(SINK_FIRST_MS);
      expect(landing.arriveMs).toBeLessThanOrEqual(SINK_LAST_MS);
      expect(Math.hypot(...landing.spot)).toBeLessThanOrEqual(0.35);
      expect(landing.swirl).toBeGreaterThan(0);
      expect(landing).toEqual(sinkLanding(c, SEED));
    }
  });
});

describe("crackPose", () => {
  it("cracks, then fades, and is clear after both", () => {
    expect(crackPose(0)).toEqual({ cracks: 0, opacity: 1 });
    expect(crackPose(CRACK_MS)).toEqual({ cracks: 1, opacity: 1 });
    expect(crackPose(CRACK_MS + CRACK_FADE_MS).opacity).toBe(0);
  });
});
