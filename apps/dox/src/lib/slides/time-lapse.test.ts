/** @vitest-environment jsdom */
import {
  LAPSE_MS,
  MAX_SUN_RATE,
  dateOf,
  ease,
  frameAt,
  instantAt,
  lapseToolsFrom,
  lapseEndMs,
  planLapse,
  runLapse,
  type LapseTools,
} from "./time-lapse";
import { loadDeckGmt } from "./gmt-loader";
import { FIXTURE_LAPSES as LAPSES } from "~/test/deck-stage-fixture";

const HOUR = 3_600_000;
const plan_ = (name: keyof typeof LAPSES, t: LapseTools) =>
  planLapse(name, LAPSES[name], t);
const tools: LapseTools = {
  addHours: (ms, hours) => ms + hours * HOUR,
  stamp: (zone, ms) =>
    `${zone === "Asia/Manila" ? "A" : "B"}${ms}`.padEnd(16, "0"),
  utcMs: (iso) => (iso === "2027-02-06T15:56:00Z" ? 2_000 * HOUR : null),
  jumpMs: (zone) => (zone === "Asia/Manila" ? 5_000 * HOUR : null),
};

describe("planning a lapse", () => {
  it("is never faster than the home globe turns", () => {
    // A day turns the Earth once; the home globe takes 3 minutes a turn.
    expect(MAX_SUN_RATE).toBe(480);
    for (const name of Object.keys(LAPSES) as Array<keyof typeof LAPSES>) {
      const plan = plan_(name, tools)!;
      // The ease's steepest slope is pi/2 times the average, in the middle.
      const peak = ((plan.toMs - plan.fromMs) * Math.PI) / 2 / plan.durationMs;
      expect(peak).toBeLessThanOrEqual(MAX_SUN_RATE * (1 + 1e-9));
    }
  });

  it("centres the window on the zone's own jump, an hour either side", () => {
    const plan = plan_("jump", tools)!;
    expect(plan.fromMs).toBe(5_000 * HOUR - HOUR);
    expect(plan.toMs).toBe(5_000 * HOUR + HOUR);
  });

  it("gives no plan when gmt knows no jump", () => {
    expect(plan_("jump", { ...tools, jumpMs: () => null })).toBeNull();
  });

  it("gives no plan when gmt rejects the arithmetic", () => {
    expect(plan_("jump", { ...tools, addHours: () => null })).toBeNull();
  });
});

describe("the lapse that ends on an instant", () => {
  it("runs the two hours before its end and stops on its instant", () => {
    const plan = plan_("ends", tools)!;
    expect(plan.toMs).toBe(2_000 * HOUR);
    expect(plan.toMs - plan.fromMs).toBe(2 * HOUR);
    // Two hours at the home globe's pace is under LAPSE_MS, so the floor sets the time.
    expect(plan.durationMs).toBe(
      Math.max(LAPSE_MS, (2 * HOUR * Math.PI) / 2 / MAX_SUN_RATE),
    );
    expect(lapseEndMs(LAPSES.ends, tools)).toBe(2_000 * HOUR);
    expect(lapseEndMs(LAPSES.jump, tools)).toBeNull();
  });

  it("gives no plan when gmt rejects the instant", () => {
    expect(plan_("ends", { ...tools, utcMs: () => null })).toBeNull();
  });

  it("reads Shanghai from 21:56 to 23:56 with gmt", async () => {
    const real = lapseToolsFrom(await loadDeckGmt());
    const plan = plan_("ends", real)!;
    expect(real.stamp("Asia/Shanghai", plan.fromMs)).toBe("2027-02-06T21:56");
    expect(frameAt(plan, real, 1).stamps["Asia/Shanghai"]).toBe(
      "2027-02-06T23:56",
    );
  });

  it("shows its end at once under reduced motion", () => {
    const frames: number[] = [];
    runLapse({
      plan: plan_("ends", tools)!,
      tools,
      win: { requestAnimationFrame: () => 0, cancelAnimationFrame: () => {} },
      reduced: true,
      onFrame: (f) => frames.push(f.ms),
    });
    expect(frames).toEqual([2_000 * HOUR]);
  });
});

describe("a lapse's frames", () => {
  const plan = plan_("jump", tools)!;

  it("eases from the start to the end", () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBeCloseTo(0.5);
    expect(instantAt(plan, 0)).toBe(plan.fromMs);
    expect(instantAt(plan, 1)).toBe(plan.toMs);
  });

  it("reads each zone's stamp at the frame's instant", () => {
    const frame = frameAt(plan, tools, 1);
    expect(frame.done).toBe(true);
    expect(Object.keys(frame.stamps)).toEqual(["Asia/Manila"]);
  });

  it("reads the local date of a stamp", () => {
    expect(dateOf("2026-11-19T00:12")).toBe("2026-11-19");
    expect(dateOf("")).toBe("");
  });
});

describe("running a lapse", () => {
  const plan = plan_("jump", tools)!;

  it("shows the end at once under reduced motion", () => {
    const onFrame = vi.fn();
    runLapse({ plan, tools, win: window, reduced: true, onFrame });
    expect(onFrame).toHaveBeenCalledTimes(1);
    expect(onFrame.mock.calls[0]![0].done).toBe(true);
  });

  it("opens on the start, plays on the browser's stamps and stops when told", () => {
    const callbacks: Array<(stamp: number) => void> = [];
    const win = {
      requestAnimationFrame: (cb: (stamp: number) => void) =>
        callbacks.push(cb),
      cancelAnimationFrame: vi.fn(),
    };
    const frames: boolean[] = [];
    const ms: number[] = [];
    const stop = runLapse({
      plan,
      tools,
      win,
      reduced: false,
      onFrame: (f) => {
        frames.push(f.done);
        ms.push(f.ms);
      },
    });
    expect(ms[0]).toBe(plan.fromMs);
    callbacks.shift()!(100);
    callbacks.shift()!(100 + plan.durationMs / 2);
    expect(ms.at(-1)).toBeGreaterThan(plan.fromMs);
    expect(ms.at(-1)).toBeLessThan(plan.toMs);
    callbacks.shift()!(100 + plan.durationMs);
    expect(frames.at(-1)).toBe(true);
    expect(callbacks).toHaveLength(0);
    stop();
  });

  it("plays nothing after it is stopped", () => {
    const callbacks: Array<(stamp: number) => void> = [];
    const win = {
      requestAnimationFrame: (cb: (stamp: number) => void) =>
        callbacks.push(cb),
      cancelAnimationFrame: vi.fn(),
    };
    const onFrame = vi.fn();
    const stop = runLapse({ plan, tools, win, reduced: false, onFrame });
    stop();
    onFrame.mockClear();
    callbacks.shift()!(5);
    expect(onFrame).not.toHaveBeenCalled();
    expect(win.cancelAnimationFrame).toHaveBeenCalled();
  });
});
