/**
 * The controller takes every timestamp as an argument, so these run on a plain
 * counter rather than fake timers — no clock to install, and a test can jump
 * three seconds ahead in one line.
 *
 * Two of these cover behaviour the canvas-2D globe did not have: pinch zoom
 * (documented but missing, and two fingers used to make the globe jump) and a
 * wheel that reports when it has hit a zoom limit so the page can scroll.
 */

import { createController, hopDuration } from "./controller";
import { FLIGHT_HALF_TURN_MS, flightMs } from "./flight";

const RADIUS = 300;

function make(overrides: Partial<Parameters<typeof createController>[0]> = {}) {
  return createController({
    initialRotation: [0, 0],
    zoomRange: [1, 5],
    ...overrides,
  });
}

/** Run `ms` of animation as 16ms frames, starting at `from`. */
function animate(
  controller: ReturnType<typeof createController>,
  from: number,
  ms: number,
): number {
  let now = from;
  const end = from + ms;
  while (now < end) {
    now += 16;
    controller.step(now);
  }
  return now;
}

describe("drag", () => {
  it("rotates east as the pointer moves right", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 150, 100, 16, RADIUS);
    // 50px at 90°/radius = 15°.
    expect(c.rotation[0]).toBeCloseTo(15, 6);
    expect(c.rotation[1]).toBeCloseTo(0, 6);
  });

  it("rotates towards the pole as the pointer moves up, and clamps there", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 100, 0, 16, RADIUS);
    expect(c.rotation[1]).toBeCloseTo(30, 6);
    c.pointerMove(1, 100, -2000, 32, RADIUS);
    expect(c.rotation[1]).toBe(90);
  });

  it("scales the gain with the sphere's radius, so drag grips the surface", () => {
    const a = make();
    a.pointerDown(1, 0, 0, 0);
    a.pointerMove(1, 100, 0, 16, 100);
    const b = make();
    b.pointerDown(1, 0, 0, 0);
    b.pointerMove(1, 100, 0, 16, 400);
    expect(a.rotation[0]).toBeCloseTo(90, 6);
    expect(b.rotation[0]).toBeCloseTo(22.5, 6);
  });

  it("reports a tap when the pointer barely moved", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 102, 101, 16, RADIUS);
    expect(c.pointerUp(1, 102, 101, 32)).toMatchObject({ tap: true });
  });

  it("reports no tap after a real drag", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 160, 100, 16, RADIUS);
    expect(c.pointerUp(1, 160, 100, 32).tap).toBe(false);
  });

  it("ignores a move for a pointer that never went down", () => {
    const c = make();
    c.pointerMove(9, 500, 500, 16, RADIUS);
    expect(c.rotation[0]).toBe(0);
  });
});

describe("inertia", () => {
  it("keeps spinning after a fast flick, then settles", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 200, 100, 16, RADIUS);
    c.pointerUp(1, 200, 100, 16);
    expect(c.needsFrame()).toBe(true);
    const afterFlick = c.rotation[0];
    animate(c, 16, 100);
    expect(c.rotation[0]).not.toBeCloseTo(afterFlick, 3);
    // Friction brings it to a stop rather than leaving it spinning for ever.
    animate(c, 116, 4000);
    expect(c.isQuiet()).toBe(false);
  });

  it("does not coast after a slow drag", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    // 2px over a full second is nowhere near the flick threshold.
    c.pointerMove(1, 102, 100, 1000, RADIUS);
    c.pointerUp(1, 102, 100, 1000);
    const settled = c.rotation[0];
    animate(c, 1000, 200);
    expect(c.rotation[0]).toBeCloseTo(settled, 6);
  });

  it("is suppressed under reduced motion", () => {
    const c = make({ reducedMotion: () => true });
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 200, 100, 16, RADIUS);
    c.pointerUp(1, 200, 100, 16);
    const settled = c.rotation[0];
    animate(c, 16, 500);
    expect(c.rotation[0]).toBeCloseTo(settled, 6);
  });
});

describe("pinch", () => {
  /* Absent from the canvas-2D globe despite being documented: a second
     `pointerdown` overwrote the single stored pointer, so moves alternating
     between two fingers made the globe lurch. */
  it("zooms in as two fingers separate", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerDown(2, 200, 100, 0); // 100px apart
    c.pointerMove(2, 300, 100, 16, RADIUS); // now 200px apart
    expect(c.targetZoom).toBeCloseTo(2, 6);
  });

  it("zooms out as two fingers close, clamping at the minimum", () => {
    const c = make();
    c.setZoom(4, 0);
    c.pointerDown(1, 100, 100, 0);
    c.pointerDown(2, 300, 100, 0); // 200px
    c.pointerMove(2, 200, 100, 16, RADIUS); // 100px -> half
    expect(c.targetZoom).toBeCloseTo(2, 6);
    c.pointerMove(2, 110, 100, 32, RADIUS); // 10px -> way past the floor
    expect(c.targetZoom).toBe(1);
  });

  it("rotates by the centroid, so a symmetric pinch does not also spin", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerDown(2, 200, 100, 0);
    // Both fingers move apart equally: the centroid stays put.
    c.pointerMove(1, 50, 100, 16, RADIUS);
    c.pointerMove(2, 250, 100, 16, RADIUS);
    expect(c.rotation[0]).toBeCloseTo(0, 6);
    expect(c.targetZoom).toBeGreaterThan(1.9);
  });

  it("is never a tap, even when neither finger moved far", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerDown(2, 200, 100, 0);
    expect(c.pointerUp(1, 100, 100, 16).tap).toBe(false);
    expect(c.pointerUp(2, 200, 100, 32).tap).toBe(false);
  });

  it("leaves no fling when the fingers lift", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerDown(2, 200, 100, 0);
    c.pointerMove(2, 400, 100, 16, RADIUS);
    c.pointerUp(1, 100, 100, 32);
    c.pointerUp(2, 400, 100, 32);
    const settled = c.rotation[0];
    animate(c, 32, 300);
    expect(c.rotation[0]).toBeCloseTo(settled, 6);
  });

  it("hands the gesture back to one finger without jumping", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerDown(2, 200, 100, 0);
    c.pointerMove(2, 260, 100, 16, RADIUS);
    c.pointerUp(2, 260, 100, 32);
    const before = c.rotation[0];
    // The remaining finger has not moved, so nothing should change.
    c.pointerMove(1, 100, 100, 48, RADIUS);
    expect(c.rotation[0]).toBeCloseTo(before, 6);
  });
});

describe("wheel", () => {
  it("zooms in on a negative delta and reports the event consumed", () => {
    const c = make();
    expect(c.wheel(-100, 0)).toBe(true);
    expect(c.targetZoom).toBeGreaterThan(1);
  });

  /* The fix for a reader who scrolls the page, reaches the hero globe, and
     finds the page will not move: at a zoom limit the wheel is not consumed. */
  it("declines the event at the zoom floor, so the page can scroll", () => {
    const c = make();
    expect(c.targetZoom).toBe(1);
    expect(c.wheel(120, 0)).toBe(false);
    expect(c.targetZoom).toBe(1);
  });

  it("declines the event at the zoom ceiling", () => {
    const c = make();
    c.setZoom(5, 0);
    expect(c.wheel(-120, 0)).toBe(false);
    expect(c.targetZoom).toBe(5);
  });

  it("still consumes a wheel that only partly fits before the limit", () => {
    const c = make();
    c.setZoom(4.99, 0);
    expect(c.wheel(-1000, 0)).toBe(true);
    expect(c.targetZoom).toBe(5);
  });
});

describe("keyboard", () => {
  it("nudges with the arrow keys and reports the key handled", () => {
    const c = make();
    expect(c.key("ArrowLeft", 0)).toBe(true);
    expect(c.rotation[0]).toBeCloseTo(12, 6);
    expect(c.key("ArrowRight", 0)).toBe(true);
    expect(c.rotation[0]).toBeCloseTo(0, 6);
    expect(c.key("ArrowUp", 0)).toBe(true);
    expect(c.rotation[1]).toBeCloseTo(12, 6);
  });

  it("takes smaller steps the further in the globe is zoomed", () => {
    const c = make();
    c.setZoom(4, 0);
    // Long enough for the ease to close the last 0.001 and snap to 4 exactly.
    const now = animate(c, 0, 1000);
    expect(c.zoom).toBe(4);
    c.key("ArrowLeft", now);
    expect(c.rotation[0]).toBeCloseTo(3, 6);
  });

  it("zooms with + and -", () => {
    const c = make();
    c.key("+", 0);
    expect(c.targetZoom).toBeCloseTo(1.3, 6);
    c.key("-", 0);
    expect(c.targetZoom).toBeCloseTo(1, 6);
  });

  it("leaves keys it does not use alone", () => {
    const c = make();
    expect(c.key("a", 0)).toBe(false);
    expect(c.key("Enter", 0)).toBe(false);
    expect(c.key("Tab", 0)).toBe(false);
    expect(c.rotation[0]).toBe(0);
  });
});

/** Great-circle distance between two `[λ, φ]` points, in degrees. */
function arcDegrees(a: readonly number[], b: readonly number[]): number {
  const r = Math.PI / 180;
  const h =
    Math.sin(((b[1] - a[1]) * r) / 2) ** 2 +
    Math.cos(a[1] * r) *
      Math.cos(b[1] * r) *
      Math.sin(((b[0] - a[0]) * r) / 2) ** 2;
  return (2 * Math.asin(Math.min(1, Math.sqrt(h)))) / r;
}

/** Fly from `c`'s position, stepping every `frameMs`, and return the speed (deg/ms) of each step. */
function flightSpeeds(
  c: ReturnType<typeof createController>,
  from: number,
  frameMs: number,
  steps: number,
): number[] {
  const speeds: number[] = [];
  let previous: [number, number] = [c.rotation[0], c.rotation[1]];
  for (let i = 1; i <= steps; i++) {
    c.step(from + i * frameMs);
    const here: [number, number] = [c.rotation[0], c.rotation[1]];
    speeds.push(arcDegrees(previous, here) / frameMs);
    previous = here;
  }
  return speeds;
}

/** Every flight has landed by now, in ms. */
const LONGEST = FLIGHT_HALF_TURN_MS + 100;

describe("fly-to", () => {
  it("eases to the goal and stops there", () => {
    const c = make();
    c.flyTo([-139, -35], 0);
    expect(c.needsFrame()).toBe(true);
    animate(c, 0, LONGEST);
    expect(c.rotation[0]).toBeCloseTo(-139, 6);
    expect(c.rotation[1]).toBeCloseTo(-35, 6);
    expect(c.needsFrame()).toBe(false);
  });

  it("stretches the flight by its pace", () => {
    const c = make();
    c.flyTo([-139, -35], 0, undefined, 2);
    animate(c, 0, LONGEST);
    expect(c.needsFrame()).toBe(true);
    animate(c, LONGEST, LONGEST);
    expect(c.rotation[0]).toBeCloseTo(-139, 6);
    expect(c.needsFrame()).toBe(false);
  });

  it("snaps straight there under reduced motion", () => {
    const c = make({ reducedMotion: () => true });
    c.flyTo([100, 20], 0);
    c.step(16);
    expect(c.rotation[0]).toBeCloseTo(100, 6);
    expect(c.rotation[1]).toBeCloseTo(20, 6);
    expect(c.needsFrame()).toBe(false);
  });

  it("speeds up from rest, peaks once, and slows to a stop at the goal", () => {
    const c = make({ initialRotation: [0, 0] });
    c.flyTo([120, 30], 0);
    const speeds = flightSpeeds(c, 0, 4, LONGEST / 4);
    const peak = Math.max(...speeds);
    const peakAt = speeds.indexOf(peak);
    // The first frame must not lurch: a tiny fraction of the peak speed.
    expect(speeds[0]).toBeLessThan(peak * 0.05);
    for (let i = 1; i <= peakAt; i++) {
      expect(speeds[i]).toBeGreaterThanOrEqual(speeds[i - 1] - 1e-9);
    }
    for (let i = peakAt + 1; i < speeds.length; i++) {
      expect(speeds[i]).toBeLessThanOrEqual(speeds[i - 1] + 1e-9);
    }
    // It lands softly and is finished, at the goal.
    expect(speeds.at(-1)).toBeLessThan(peak * 0.05);
    expect(c.needsFrame()).toBe(false);
    expect(c.rotation[0]).toBeCloseTo(120, 6);
    expect(c.rotation[1]).toBeCloseTo(30, 6);
  });

  it("scales the time with the distance, and never rushes", () => {
    const lands = (degrees: number) => {
      const c = make();
      c.flyTo([degrees, 0], 0);
      const ms = flightMs((degrees * Math.PI) / 180);
      animate(c, 0, ms - 50);
      expect(c.needsFrame()).toBe(true);
      animate(c, ms - 50, 100);
      expect(c.needsFrame()).toBe(false);
      return ms;
    };
    const hop = lands(3);
    const quarter = lands(90);
    const half = lands(179);
    expect(hop).toBeGreaterThanOrEqual(900);
    expect(quarter).toBeGreaterThan(hop);
    expect(half).toBeGreaterThan(quarter);
    expect(half).toBeLessThanOrEqual(FLIGHT_HALF_TURN_MS);
  });

  it("takes longer to land than to get going", () => {
    const c = make({ initialRotation: [0, 0] });
    c.flyTo([120, 30], 0);
    const speeds = flightSpeeds(c, 0, 4, LONGEST / 4);
    const moving = speeds.filter((s) => s > 0);
    const peakAt = moving.indexOf(Math.max(...moving));
    expect(peakAt).toBeLessThan(moving.length * 0.45);
  });

  it("is at the same place at the same moment whatever the frame rate", () => {
    const at = (frameMs: number) => {
      const c = make({ initialRotation: [-20, 10] });
      c.flyTo([150, -35], 0);
      for (let t = frameMs; t <= 960; t += frameMs) c.step(t);
      return [c.rotation[0], c.rotation[1]];
    };
    const slow = at(32); // about 30 fps
    const normal = at(16);
    const fast = at(8);
    expect(normal[0]).toBeCloseTo(slow[0], 6);
    expect(normal[1]).toBeCloseTo(slow[1], 6);
    expect(normal[0]).toBeCloseTo(fast[0], 6);
    expect(normal[1]).toBeCloseTo(fast[1], 6);
    // And it has actually moved.
    expect(Math.abs(normal[0] - -20)).toBeGreaterThan(5);
  });

  it("takes the short way round the seam", () => {
    const c = make({ initialRotation: [170, 0] });
    c.flyTo([-170, 0], 0);
    let farthest = 0;
    for (let t = 8; t <= LONGEST; t += 8) {
      c.step(t);
      // Never wanders back through the far side of the globe.
      farthest = Math.max(farthest, arcDegrees([170, 0], c.rotation));
      expect(Math.abs(c.rotation[0])).toBeGreaterThan(165);
    }
    expect(farthest).toBeLessThanOrEqual(20 + 1e-6);
    expect(c.rotation[0]).toBeCloseTo(-170, 6);
  });

  it("follows the great circle, not a straight line in longitude and latitude", () => {
    // From (0, 60) to (120, 60) the shortest path bulges toward the pole.
    const c = make({ initialRotation: [0, 60] });
    c.flyTo([120, 60], 0);
    let highest = 60;
    for (let t = 8; t <= LONGEST; t += 8) {
      c.step(t);
      highest = Math.max(highest, c.rotation[1]);
    }
    expect(highest).toBeGreaterThan(70);
    expect(highest).toBeLessThanOrEqual(90);
  });

  it("keeps latitude inside the poles all the way", () => {
    const c = make({ initialRotation: [0, 80] });
    c.flyTo([180, 80], 0);
    for (let t = 8; t <= LONGEST; t += 8) {
      c.step(t);
      expect(c.rotation[1]).toBeLessThanOrEqual(90);
      expect(c.rotation[1]).toBeGreaterThanOrEqual(-90);
    }
  });

  it("does not jump or change speed when retargeted, then lands on the new goal", () => {
    const c = make();
    c.flyTo([120, 20], 0);
    const speeds: number[] = [];
    let previous: [number, number] = [0, 0];
    for (let t = 1; t <= 300; t++) {
      c.step(t);
      const here: [number, number] = [c.rotation[0], c.rotation[1]];
      speeds.push(arcDegrees(previous, here));
      previous = here;
    }
    c.flyTo([-100, -40], 300);
    for (let t = 301; t <= 340; t++) {
      c.step(t);
      const here: [number, number] = [c.rotation[0], c.rotation[1]];
      speeds.push(arcDegrees(previous, here));
      previous = here;
    }
    // Per-millisecond travel changes by a hair from one step to the next
    // across the whole run, including the moment of the retarget.
    const worst = Math.max(
      ...speeds.slice(1).map((s, i) => Math.abs(s - speeds[i])),
    );
    expect(worst).toBeLessThan(0.002);
    animate(c, 340, LONGEST);
    expect(c.rotation[0]).toBeCloseTo(-100, 6);
    expect(c.rotation[1]).toBeCloseTo(-40, 6);
    expect(c.needsFrame()).toBe(false);
  });

  it("is abandoned when the reader grabs the globe", () => {
    const c = make();
    c.flyTo([-139, -35], 0);
    c.step(16);
    c.pointerDown(1, 100, 100, 32);
    const grabbed = c.rotation[0];
    c.step(48);
    expect(c.rotation[0]).toBeCloseTo(grabbed, 6);
  });

  it("clamps a goal past the pole", () => {
    const c = make();
    c.flyTo([0, 200], 0);
    animate(c, 0, LONGEST);
    expect(c.rotation[1]).toBe(90);
  });

  it("rests on the place it flew to, then hands back to the ambient spin", () => {
    const c = make();
    c.markInteraction(0);
    c.flyTo([60, 0], 0);
    const landed = animate(c, 0, LONGEST);
    expect(c.needsFrame()).toBe(false);
    expect(c.nextWakeAt()).not.toBeNull();
    // It rests on the place first, however long the flight took.
    c.step(landed + 1000);
    expect(c.rotation[0]).toBeCloseTo(60, 6);
    c.step(landed + 3000);
    expect(c.isAmbientOnly()).toBe(true);
  });

  it("covers the same ground in the same time at 60 and 120 frames a second", () => {
    const at60 = make({ ambient: false });
    const at120 = make({ ambient: false });
    at60.flyTo([-90, 0], 0);
    at120.flyTo([-90, 0], 0);
    at60.setZoom(3, 0);
    at120.setZoom(3, 0);
    for (let now = 16; now <= 160; now += 16) at60.step(now);
    // A controller's first step counts as one 16 ms frame, so both start at 16 and end at 160.
    for (let now = 16; now <= 160; now += 8) at120.step(now);
    expect(at120.rotation[0]).toBeCloseTo(at60.rotation[0], 6);
    expect(at120.zoom).toBeCloseTo(at60.zoom, 6);
  });
});

describe("hopDuration", () => {
  it("takes 2 s up to 30 degrees and grows to 4 s at 180", () => {
    expect(hopDuration(5)).toBe(2000);
    expect(hopDuration(30)).toBe(2000);
    expect(hopDuration(105)).toBe(3000);
    expect(hopDuration(180)).toBe(4000);
    expect(hopDuration(270)).toBe(4000);
  });
});

describe("zoom easing", () => {
  it("approaches the target over several frames", () => {
    const c = make();
    c.setZoom(3, 0);
    expect(c.zoom).toBe(1);
    c.step(16);
    expect(c.zoom).toBeGreaterThan(1);
    expect(c.zoom).toBeLessThan(3);
    animate(c, 16, 1000);
    expect(c.zoom).toBeCloseTo(3, 6);
  });

  it("snaps under reduced motion", () => {
    const c = make({ reducedMotion: () => true });
    c.setZoom(3, 0);
    c.step(16);
    expect(c.zoom).toBeCloseTo(3, 6);
  });

  it("opens at the initial zoom, already there, so nothing eases up from the range's low end", () => {
    const c = make({ initialZoom: 2.5 });
    expect(c.zoom).toBe(2.5);
    expect(c.targetZoom).toBe(2.5);
    animate(c, 0, 500);
    expect(c.zoom).toBe(2.5);
  });

  it("clamps the initial zoom to the range, and opens at its low end without one", () => {
    expect(make({ initialZoom: 9 }).zoom).toBe(5);
    expect(make({ initialZoom: 0.1 }).zoom).toBe(1);
    expect(make().zoom).toBe(1);
  });

  it("glides over a set time on an ease in and out, and a same goal again runs on", () => {
    const c = make();
    c.setZoom(3, 0, 2000);
    let now = animate(c, 0, 160);
    // A slow start: a tenth of the time covers well under a tenth of the way.
    expect(c.zoom - 1).toBeLessThan(0.02 * 2);
    c.setZoom(3, now, 2000);
    now = animate(c, now, 840);
    expect(c.zoom).toBeCloseTo(2, 1);
    now = animate(c, now, 1000);
    expect(c.zoom).toBe(3);
    expect(c.needsFrame()).toBe(false);
  });

  it("hands a glide to a wheel or a new goal, and snaps it under reduced motion", () => {
    const c = make();
    c.setZoom(3, 0, 2000);
    const now = animate(c, 0, 400);
    c.setZoom(1.5, now);
    animate(c, now, 1000);
    expect(c.zoom).toBeCloseTo(1.5, 6);
    const snap = make({ reducedMotion: () => true });
    snap.setZoom(3, 0, 2000);
    snap.step(16);
    expect(snap.zoom).toBe(3);
  });

  it("clamps to the configured range", () => {
    const c = make({ zoomRange: [1, 2] });
    c.setZoom(99, 0);
    expect(c.targetZoom).toBe(2);
    c.zoomBy(0.001, 0);
    expect(c.targetZoom).toBe(1);
  });
});

describe("zoom steps", () => {
  function heard() {
    const steps: [number, number][] = [];
    const c = make({
      onZoom: (dir, closeness) => steps.push([dir, closeness]),
    });
    return { c, steps };
  }

  it("reports each wheel, key and button step with its direction and closeness on a log scale", () => {
    const { c, steps } = heard();
    c.wheel(-100, 0);
    c.key("+", 0);
    c.zoomBy(1 / 1.4, 0);
    c.setZoom(5, 0);
    c.key("-", 0);
    expect(steps.map(([dir]) => dir)).toEqual([1, 1, -1, 1, -1]);
    // log(z) / log(5): the closest zoom is 1, the widest 0.
    expect(steps[3][1]).toBeCloseTo(1, 9);
    expect(steps[4][1]).toBeCloseTo(Math.log(5 / 1.3) / Math.log(5), 9);
  });

  it("reports nothing for a step at a limit that changes nothing", () => {
    const { c, steps } = heard();
    c.wheel(100, 0);
    c.key("-", 0);
    c.setZoom(1, 0);
    c.zoomBy(0.5, 0);
    c.setZoom(5, 0);
    c.key("+", 0);
    c.wheel(-100, 0);
    expect(steps).toEqual([[1, 1]]);
  });

  it("reports a pinch once per wheel notch of zoom, so still fingers make no steps", () => {
    const { c, steps } = heard();
    c.pointerDown(1, 100, 100, 0);
    c.pointerDown(2, 200, 100, 0); // 100px apart
    c.pointerMove(2, 201, 100, 16, RADIUS); // jitter: 1%
    c.pointerMove(2, 199, 100, 32, RADIUS);
    expect(steps).toEqual([]);
    c.pointerMove(2, 220, 100, 48, RADIUS); // 1.2x, past one notch (exp(0.15) ≈ 1.16)
    c.pointerMove(2, 225, 100, 64, RADIUS); // 1.25x, under a notch since the last step
    expect(steps.map(([dir]) => dir)).toEqual([1]);
    c.pointerMove(2, 200, 100, 80, RADIUS); // back to 1x: a step out
    expect(steps.map(([dir]) => dir)).toEqual([1, -1]);
    expect(steps[1][1]).toBe(0);
  });
});

describe("ambient spin", () => {
  it("does not want a frame while idle, but asks to be woken", () => {
    const c = make();
    c.pointerDown(1, 0, 0, 1000);
    c.pointerUp(1, 0, 0, 1000);
    expect(c.needsFrame()).toBe(false);
    expect(c.nextWakeAt()).toBe(1000 + 2500);
  });

  it("starts spinning once the idle period has passed", () => {
    const c = make();
    c.key("ArrowLeft", 0); // arms the countdown, like any other input
    const start = c.rotation[0];
    c.step(2600);
    expect(c.needsFrame()).toBe(true);
    animate(c, 2600, 1000);
    expect(c.rotation[0]).not.toBeCloseTo(start, 3);
  });

  it("stays off while the pointer rests on the globe", () => {
    const c = make();
    c.setHovered(true, 0);
    c.step(5000);
    expect(c.needsFrame()).toBe(false);
    expect(c.nextWakeAt()).toBeNull();
  });

  it("resumes its countdown when the pointer leaves", () => {
    const c = make();
    c.setHovered(true, 0);
    c.setHovered(false, 1000);
    expect(c.nextWakeAt()).toBe(3500);
  });

  it("stays off while the globe is zoomed in", () => {
    const c = make();
    c.setZoom(3, 0);
    animate(c, 0, 1000);
    c.step(5000);
    expect(c.nextWakeAt()).toBeNull();
    // Only the ambient spin is off; the globe is otherwise settled.
    expect(c.needsFrame()).toBe(false);
  });

  it("is armed by the shell on mount, since nothing has been interacted with yet", () => {
    const c = make();
    // Nothing has happened, so there is no countdown to run.
    expect(c.nextWakeAt()).toBeNull();
    c.markInteraction(0);
    expect(c.nextWakeAt()).toBe(2500);
  });

  it("never starts under reduced motion", () => {
    const c = make({ reducedMotion: () => true });
    c.key("ArrowLeft", 0);
    expect(c.nextWakeAt()).toBeNull();
    c.step(99_999);
    expect(c.needsFrame()).toBe(false);
  });

  it("is interrupted by a drag", () => {
    const c = make();
    c.markInteraction(0);
    c.step(3000);
    expect(c.needsFrame()).toBe(true);
    c.pointerDown(1, 0, 0, 3000);
    c.pointerUp(1, 0, 0, 3000);
    expect(c.needsFrame()).toBe(false);
  });

  /** Degrees turned by each 16ms frame over `ms`, from the frame that starts
   *  the spin. */
  function spinFrames(
    controller: ReturnType<typeof createController>,
    from: number,
    ms: number,
  ): number[] {
    const frames: number[] = [];
    for (let now = from; now < from + ms; now += 16) {
      const before = controller.rotation[0];
      controller.step(now);
      frames.push(controller.rotation[0] - before);
    }
    return frames;
  }

  it("eases in from rest instead of starting at full speed", () => {
    const c = make();
    c.markInteraction(0);
    const [first] = spinFrames(c, 2500, 16);
    expect(first).toBeGreaterThan(0);
    // Full speed would turn 16 * 0.002 = 0.032° in the first frame.
    expect(first).toBeLessThan(0.032 / 100);
  });

  it("builds speed without a jolt, then holds the full rate", () => {
    const c = make();
    c.markInteraction(0);
    const frames = spinFrames(c, 2500, 4000);
    for (let i = 1; i < frames.length; i++) {
      const gain = frames[i] - frames[i - 1];
      // Never slows on the way up, and no frame gains more than a sliver of
      // the full 0.032° — a jump in speed is what reads as a jolt.
      expect(gain).toBeGreaterThanOrEqual(-1e-12);
      expect(gain).toBeLessThan(0.032 / 50);
    }
    expect(frames.at(-1)).toBeCloseTo(0.032, 9);
  });

  it("turns the same distance whatever the frame rate", () => {
    const at60 = make();
    at60.markInteraction(0);
    for (let now = 2500; now <= 2500 + 3200; now += 16) at60.step(now);

    const at120 = make();
    at120.markInteraction(0);
    // Same first frame, since a step from idle always counts as 16ms.
    at120.step(2500);
    for (let now = 2508; now <= 2500 + 3200; now += 8) at120.step(now);

    expect(at120.rotation[0]).toBeCloseTo(at60.rotation[0], 9);
  });

  it("stops mid-spin when reduced motion is switched on", () => {
    let reduced = false;
    const c = make({ reducedMotion: () => reduced });
    c.markInteraction(0);
    spinFrames(c, 2500, 1008); // spinning, last frame at 3492
    reduced = true;
    const [turned] = spinFrames(c, 3508, 16);
    expect(turned).toBe(0);
    expect(c.needsFrame()).toBe(false);
    expect(c.nextWakeAt()).toBeNull();
  });

  it("does not start when reduced motion is switched on during the countdown", () => {
    let reduced = false;
    const c = make({ reducedMotion: () => reduced });
    c.markInteraction(0);
    reduced = true;
    const [turned] = spinFrames(c, 2500, 16);
    expect(turned).toBe(0);
    expect(c.needsFrame()).toBe(false);
    expect(c.nextWakeAt()).toBeNull();
  });

  type Interruption = (
    controller: ReturnType<typeof createController>,
    now: number,
  ) => void;

  it.each<[string, Interruption]>([
    [
      "the pointer rested on it",
      (c, now) => {
        c.setHovered(true, now);
        c.setHovered(false, now + 500);
      },
    ],
    [
      "a tap",
      (c, now) => {
        c.pointerDown(1, 0, 0, now);
        c.pointerUp(1, 0, 0, now);
      },
    ],
    [
      "a flick that coasts to a stop",
      (c, now) => {
        c.pointerDown(1, 0, 0, now);
        c.pointerMove(1, 200, 0, now + 16, RADIUS);
        c.pointerUp(1, 200, 0, now + 16);
      },
    ],
    ["a fly-to", (c, now) => c.flyTo([120, 30], now)],
    ["an arrow key", (c, now) => c.key("ArrowLeft", now)],
    [
      "a zoom in and back out",
      (c, now) => {
        c.setZoom(3, now);
        c.setZoom(1, now + 16);
      },
    ],
    ["a wheel that hit the zoom floor", (c, now) => c.wheel(120, now)],
    ["the tab coming back", (c, now) => c.markInteraction(now)],
  ])("eases in again after %s", (_name, interrupt) => {
    const c = make();
    c.markInteraction(0);
    spinFrames(c, 2500, 4000); // up to full speed
    interrupt(c, 6500);
    // Let any coast, fly-to or zoom ease finish, as the shell's frames would.
    let now = 6500;
    while (c.needsFrame()) c.step((now += 16));

    const wakeAt = c.nextWakeAt();
    expect(wakeAt).not.toBeNull();
    const [first] = spinFrames(c, Math.max(wakeAt ?? 0, now + 16), 16);
    expect(first).toBeGreaterThan(0);
    // Full speed would turn 0.064° in the first frame back.
    expect(first).toBeLessThan(0.064 / 100);
  });
});

describe("step", () => {
  it("clamps a long gap, so a backgrounded tab does not lurch on return", () => {
    const fast = make();
    fast.markInteraction(0);
    fast.step(3000); // ambient begins
    animate(fast, 3000, 16);
    const oneFrame = fast.rotation[0];

    const slow = make();
    slow.markInteraction(0);
    slow.step(3000);
    slow.step(3016); // establish a baseline step
    const before = slow.rotation[0];
    slow.step(3016 + 60_000); // a minute in one step
    const jump = slow.rotation[0] - before;
    // At most the 48ms cap, not a minute's worth of spin.
    expect(Math.abs(jump)).toBeLessThanOrEqual(48 * 0.002 + 1e-9);
    expect(oneFrame).toBeGreaterThan(0);
  });

  it("is safe to call when nothing is animating", () => {
    const c = make();
    c.setHovered(true, 0);
    c.step(100);
    c.step(200);
    expect(c.rotation[0]).toBe(0);
    expect(c.rotation[1]).toBe(0);
  });
});

describe("isQuiet", () => {
  it("is true while dragging and while coasting, false during ambient spin", () => {
    const c = make();
    expect(c.isQuiet()).toBe(false);
    c.pointerDown(1, 0, 0, 0);
    expect(c.isQuiet()).toBe(true);
    c.pointerMove(1, 200, 0, 16, RADIUS);
    c.pointerUp(1, 200, 0, 16);
    expect(c.isQuiet()).toBe(true); // inertia
    animate(c, 16, 5000);
    expect(c.isQuiet()).toBe(false); // ambient spin is not "quiet"
  });
});

describe("isAmbientOnly", () => {
  it("is true only while the ambient spin alone moves the globe", () => {
    const c = make();
    c.key("ArrowLeft", 0); // arms the countdown, like any other input
    expect(c.isAmbientOnly()).toBe(false); // before the spin is due
    let now = animate(c, 2600, 3000);
    expect(c.isAmbientOnly()).toBe(true);
    c.zoomBy(1.5, now);
    expect(c.isAmbientOnly()).toBe(false); // a zoom ease is running
    now = animate(c, now, 4000);
    c.flyTo([90, 45], now);
    expect(c.isAmbientOnly()).toBe(false); // a fly-to is running
  });
});

describe("halt", () => {
  it("drops inertia and any fly-to without moving the globe", () => {
    const c = make();
    c.flyTo([90, 45], 0);
    c.step(16);
    const where = [c.rotation[0], c.rotation[1]];
    c.halt();
    c.step(32);
    expect(c.rotation[0]).toBeCloseTo(where[0], 6);
    expect(c.rotation[1]).toBeCloseTo(where[1], 6);
  });
});

describe("pointerCancel", () => {
  it("ends the gesture without a tap or a fling", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 200, 100, 16, RADIUS);
    c.pointerCancel(1);
    const settled = c.rotation[0];
    animate(c, 16, 300);
    expect(c.rotation[0]).toBeCloseTo(settled, 6);
  });
});

describe("gesture commit", () => {
  it("reports a drag once, on the first move past the tap slop", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    expect(c.pointerMove(1, 102, 100, 8, RADIUS)).toBeNull();
    expect(c.pointerMove(1, 120, 100, 16, RADIUS)).toBe("drag");
    expect(c.pointerMove(1, 160, 100, 24, RADIUS)).toBeNull();
  });

  it("reports a pinch once, when the second finger moves", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerDown(2, 200, 100, 0);
    expect(c.pointerMove(2, 250, 100, 16, RADIUS)).toBe("pinch");
    expect(c.pointerMove(2, 300, 100, 32, RADIUS)).toBeNull();
  });

  it("reports again on the next gesture", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 150, 100, 16, RADIUS);
    c.pointerUp(1, 150, 100, 20);
    c.pointerDown(1, 100, 100, 100);
    expect(c.pointerMove(1, 150, 100, 116, RADIUS)).toBe("drag");
  });

  it("reports again after a cancelled gesture", () => {
    const c = make();
    c.pointerDown(1, 100, 100, 0);
    c.pointerMove(1, 150, 100, 16, RADIUS);
    c.pointerCancel(1);
    c.pointerDown(1, 100, 100, 100);
    expect(c.pointerMove(1, 150, 100, 116, RADIUS)).toBe("drag");
  });

  it("returns null for a pointer it never saw", () => {
    expect(make().pointerMove(9, 5, 5, 16, RADIUS)).toBeNull();
  });
});

describe("ambient: false", () => {
  it("never sets a due time, so the globe stays at rest", () => {
    const c = make({ ambient: false });
    c.markInteraction(0);
    expect(c.nextWakeAt()).toBeNull();
    animate(c, 0, 10_000);
    expect(c.rotation[0]).toBe(0);
    expect(c.needsFrame()).toBe(false);
  });

  it("still schedules the spin by default", () => {
    const c = make();
    c.markInteraction(0);
    expect(c.nextWakeAt()).not.toBeNull();
  });
});

describe("requested spin", () => {
  /** Degrees turned by each 16ms frame over `ms`, from `from`. */
  function frames(
    c: ReturnType<typeof createController>,
    from: number,
    ms: number,
  ): number[] {
    const out: number[] = [];
    for (let now = from; now < from + ms; now += 16) {
      const before = c.rotation[0];
      c.step(now);
      let d = c.rotation[0] - before;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      out.push(d);
    }
    return out;
  }

  it("starts at once, with no idle wait, even though ambient is off and the zoom is not at rest", () => {
    const c = make({ ambient: false, initialZoom: 3 });
    c.setSpin(true);
    expect(c.needsFrame()).toBe(true);
    const turned = frames(c, 0, 1000);
    expect(turned.at(-1)).toBeGreaterThan(0);
    expect(c.isSpinning()).toBe(true);
  });

  it("uses the idle spin's own rate and ramp", () => {
    const requested = make({ ambient: false });
    requested.setSpin(true);
    const idle = make();
    idle.markInteraction(0);
    const a = frames(requested, 0, 4000);
    // The idle spin starts at 2500, after the countdown; its first frame is a 16ms step too.
    const b = frames(idle, 2500, 4000);
    expect(a.length).toBe(b.length);
    a.forEach((d, i) => expect(d).toBeCloseTo(b[i]!, 9));
    expect(a.at(-1)).toBeCloseTo(0.032, 9);
  });

  it("does not count as the globe moving to a place", () => {
    const c = make({ ambient: false });
    c.setSpin(true);
    frames(c, 0, 200);
    expect(c.isSpinOnly()).toBe(true);
    c.flyTo([100, 0], 200);
    expect(c.isSpinOnly()).toBe(false);
  });

  it("eases down on the same ramp when released, and never stops short", () => {
    const c = make({ ambient: false });
    c.setSpin(true);
    frames(c, 0, 5000);
    c.setSpin(false);
    // 5008 keeps the frames 16ms apart: the last cruise frame was at 4992.
    const down = frames(c, 5008, 3000);
    for (let i = 1; i < down.length; i++) {
      // The speed only falls, by a sliver a frame: no snap to zero.
      expect(down[i]!).toBeLessThanOrEqual(down[i - 1]! + 1e-12);
      expect(down[i - 1]! - down[i]!).toBeLessThan(0.032 / 50);
    }
    expect(down[0]).toBeCloseTo(0.032, 2);
    expect(c.isSpinning()).toBe(false);
    expect(c.needsFrame()).toBe(false);
    const rest = c.rotation[0];
    frames(c, 8016, 500);
    expect(c.rotation[0]).toBe(rest);
  });

  it("flows into a flight sent as it is released, at its own speed, with no jolt or dip", () => {
    const c = make({ ambient: false, initialZoom: 2 });
    c.setSpin(true);
    const cruise = frames(c, 0, 5000);
    c.setSpin(false);
    // Behind the turn: the flight carries the spin on, then settles back onto the goal.
    const goal = c.rotation[0] - 40;
    c.flyTo([goal, 0], 5008);
    const flight = frames(c, 5024, flightMs((40 * Math.PI) / 180) + 400);
    // From the spin's own last frame on, no frame's turn differs from the one before by as much
    // as the spin's whole speed: it eases through zero and back, never stopping dead.
    const turns = [cruise.at(-1)!, ...flight];
    for (let i = 1; i < turns.length; i++) {
      expect(Math.abs(turns[i]! - turns[i - 1]!)).toBeLessThan(cruise.at(-1)!);
    }
    expect(flight[0]).toBeGreaterThan(0.9 * cruise.at(-1)!);
    expect(c.rotation[0]).toBeCloseTo(goal, 6);
    expect(c.zoom).toBe(2);
    expect(c.isSpinning()).toBe(false);
  });

  it("stays off under reduced motion", () => {
    const c = make({ ambient: false, reducedMotion: () => true });
    c.setSpin(true);
    expect(frames(c, 0, 500).every((d) => d === 0)).toBe(true);
    expect(c.isSpinning()).toBe(false);
    expect(c.needsFrame()).toBe(false);
  });

  it("waits for a flight to land, then starts from rest", () => {
    const c = make({ ambient: false });
    c.flyTo([60, 0], 0);
    c.setSpin(true);
    expect(c.isSpinning()).toBe(false);
    animate(c, 0, flightMs(Math.PI / 3) + 400);
    expect(c.isSpinning()).toBe(true);
  });

  it("keeps turning while the pointer rests on the globe", () => {
    const c = make({ ambient: false });
    c.setSpin(true);
    frames(c, 0, 400);
    c.setHovered(true, 400);
    expect(c.isSpinning()).toBe(true);
  });
});

describe("hop", () => {
  const HOP = { durationMs: 1000, dipZoom: 0.6 };

  it("reaches its goal at exactly durationMs and then rests", () => {
    const c = make({ zoomRange: [0.5, 5] });
    c.setZoom(1, 0);
    animate(c, 0, 1000);
    c.flyTo([-100, -40], 1000, HOP);
    expect(c.needsFrame()).toBe(true);
    c.step(1500);
    expect(c.rotation[0]).not.toBeCloseTo(-100, 3);
    c.step(2000);
    expect(c.rotation[0]).toBeCloseTo(-100, 9);
    expect(c.rotation[1]).toBeCloseTo(-40, 9);
    expect(c.zoom).toBe(1);
    expect(c.needsFrame()).toBe(false);
  });

  it("lands on the zoom set just before it, which is how the sky view picks its lens zoom", () => {
    const c = make({ zoomRange: [1, 5] });
    c.setZoom(2, 0);
    c.flyTo([-100, 0], 0, { durationMs: 1000, dipZoom: 2 });
    animate(c, 0, 1100);
    expect(c.zoom).toBeCloseTo(2, 9);
    expect(c.rotation[0]).toBeCloseTo(-100, 9);
  });

  it("dips lowest at the midpoint and comes back to the goal zoom", () => {
    const c = make({ zoomRange: [0.5, 5] });
    c.setZoom(1, 0);
    animate(c, 0, 1000);
    c.flyTo([-100, 0], 2000, HOP);
    const zooms: number[] = [];
    for (let t = 2000; t <= 3000; t += 100) {
      c.step(t);
      zooms.push(c.zoom);
    }
    const lowest = Math.min(...zooms);
    expect(zooms.indexOf(lowest)).toBe(5);
    expect(lowest).toBeCloseTo(0.6, 9);
    expect(zooms.at(-1)).toBe(1);
  });

  it("takes the short way round the seam", () => {
    const c = make({ initialRotation: [170, 0] });
    c.flyTo([-170, 0], 0, HOP);
    c.step(400);
    expect(c.rotation[0]).toBeGreaterThan(170);
  });

  it("snaps under reduced motion", () => {
    const c = make({ reducedMotion: () => true });
    c.flyTo([100, 20], 0, HOP);
    c.step(16);
    expect(c.rotation[0]).toBeCloseTo(100, 9);
    expect(c.rotation[1]).toBeCloseTo(20, 9);
    expect(c.zoom).toBe(1);
    expect(c.needsFrame()).toBe(false);
  });

  it("is abandoned when the reader grabs the globe", () => {
    const c = make();
    c.flyTo([-100, 0], 0, HOP);
    c.step(300);
    c.pointerDown(1, 10, 10, 320);
    const grabbed = c.rotation[0];
    c.step(900);
    expect(c.rotation[0]).toBeCloseTo(grabbed, 9);
  });
});

describe("steer", () => {
  it("moves at its rate on the stepped clock and stops on zeros", () => {
    const c = make({ ambient: false });
    c.steer({ lng: 60, lat: 0, zoom: 0 }, 0);
    expect(c.needsFrame()).toBe(true);
    const now = animate(c, 0, 1000);
    // East at 60 deg/s for ~1 s: the view centre moved east, so rotation fell by about 60.
    expect(c.rotation[0]).toBeCloseTo(-60, 0);
    c.steer({ lng: 0, lat: 0, zoom: 0 }, now);
    const stopped = c.rotation[0];
    animate(c, now, 500);
    expect(c.rotation[0]).toBeCloseTo(stopped, 9);
    expect(c.needsFrame()).toBe(false);
  });

  it("clamps latitude and zoom", () => {
    const c = make({ ambient: false });
    c.steer({ lng: 0, lat: 90, zoom: 3 }, 0);
    animate(c, 0, 5000);
    expect(c.rotation[1]).toBe(-90);
    expect(c.targetZoom).toBe(5);
  });

  it("is cancelled by a drag and by a fly-to", () => {
    const c = make({ ambient: false });
    c.steer({ lng: 60, lat: 0, zoom: 0 }, 0);
    c.step(16);
    c.pointerDown(1, 5, 5, 32);
    const grabbed = c.rotation[0];
    c.step(500);
    expect(c.rotation[0]).toBeCloseTo(grabbed, 9);

    const d = make({ ambient: false });
    d.steer({ lng: 60, lat: 0, zoom: 0 }, 0);
    d.flyTo([10, 10], 16, { durationMs: 900, dipZoom: 1 });
    d.step(1000);
    expect(d.rotation[0]).toBeCloseTo(10, 9);
  });

  it("hops are cancelled by steering", () => {
    const c = make({ ambient: false });
    c.flyTo([-100, 0], 0, { durationMs: 1000, dipZoom: 1 });
    c.step(100);
    c.steer({ lng: 0, lat: 30, zoom: 0 }, 100);
    const at = c.rotation[0];
    c.step(400);
    expect(c.rotation[0]).toBeCloseTo(at, 9);
  });
});

describe("holdAmbient", () => {
  it("holds the spin off for twice the idle period", () => {
    const c = make();
    c.holdAmbient(true, 0);
    c.markInteraction(100);
    expect(c.nextWakeAt()).toBeNull();
    animate(c, 100, 2 * 2500);
    expect(c.rotation[0]).toBe(0);
    expect(c.needsFrame()).toBe(false);
  });

  it("schedules the spin an idle period after release", () => {
    const c = make();
    c.holdAmbient(true, 0);
    c.holdAmbient(false, 1000);
    expect(c.nextWakeAt()).toBe(3500);
    c.step(3600);
    animate(c, 3600, 1000);
    expect(c.rotation[0]).not.toBeCloseTo(0, 3);
  });

  it("eases a running spin down to a stop on its ramp", () => {
    const c = make();
    c.markInteraction(0);
    const end = animate(c, 0, 6000);
    expect(c.isAmbientOnly()).toBe(true);
    c.holdAmbient(true, end);
    animate(c, end, 3000);
    expect(c.needsFrame()).toBe(false);
    const at = c.rotation[0];
    animate(c, end + 3000, 1000);
    expect(c.rotation[0]).toBe(at);
  });

  it("never spins with ambient off or reduced motion, released or not", () => {
    for (const options of [{ ambient: false }, { reducedMotion: () => true }]) {
      const c = make(options);
      c.holdAmbient(true, 0);
      c.holdAmbient(false, 0);
      expect(c.nextWakeAt()).toBeNull();
      animate(c, 0, 10_000);
      expect(c.rotation[0]).toBe(0);
    }
  });
});
