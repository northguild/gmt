/**
 * The watch-setting sweep (`hand-sweep.ts`) over a fake frame loop: nothing here reads a clock.
 */
import type { Frames } from "./frames";
import {
  DATE_MS,
  HAND_MS,
  ROLL_MS,
  STAGGER_MS,
  SWEEP_MS,
  TYPE_MS,
  rolled,
  sweepHands,
  turnsBetween,
  typedCount,
  type HandAngles,
} from "./hand-sweep";

const at = (hour: number, minute: number, second: number): HandAngles => ({
  hour,
  minute,
  second,
});

/** A frame loop the test steps by hand: `run(ms)` delivers the next frame `ms` after the start. */
function fakeFrames(): { win: Frames; run(ms: number): void } {
  let next: ((stamp: number) => void) | null = null;
  return {
    win: {
      requestAnimationFrame: (cb) => {
        next = cb;
        return 1;
      },
      cancelAnimationFrame: () => {
        next = null;
      },
    },
    run: (ms) => {
      const cb = next;
      next = null;
      cb?.(ms);
    },
  };
}

describe("the short way round", () => {
  it.each([
    ["second 354 to 0", at(0, 0, 354), at(0, 0, 0), at(0, 0, 6)],
    ["minute 0 to 260", at(0, 0, 0), at(0, 260, 0), at(0, -100, 0)],
    ["hour 0 to 280.833", at(0, 0, 0), at(280.833, 0, 0), at(-79.167, 0, 0)],
    ["hour 359.75 to 0.25", at(359.75, 0, 0), at(0.25, 0, 0), at(0.5, 0, 0)],
    ["a half turn from 0", at(0, 0, 0), at(180, 0, 0), at(-180, 0, 0)],
    ["a half turn from 90", at(90, 0, 0), at(270, 0, 0), at(-180, 0, 0)],
    ["181 from 0", at(0, 0, 0), at(181, 0, 0), at(-179, 0, 0)],
  ])("turns %s", (_, from, to, turn) => {
    const got = turnsBetween(from, to);
    expect(got.hour).toBeCloseTo(turn.hour, 3);
    expect(got.minute).toBeCloseTo(turn.minute, 3);
    expect(got.second).toBeCloseTo(turn.second, 3);
  });
});

describe("a sweep", () => {
  const from = at(0, 0, 0);
  const to = at(280.833, 260, 120);

  function start() {
    const f = fakeFrames();
    const drawn: { a: HandAngles; ms: number }[] = [];
    const landed = vi.fn();
    const stop = sweepHands({
      win: f.win,
      from,
      to,
      draw: (a, ms) => drawn.push({ a, ms }),
      landed,
    });
    return { f, drawn, landed, stop };
  }

  it("draws `from` first and moves one hand at a time, hour first", () => {
    const { f, drawn } = start();
    expect(drawn[0]!.a).toEqual(from);
    f.run(0);
    f.run(STAGGER_MS);
    const a = drawn.at(-1)!.a;
    expect(a.hour).not.toBe(0);
    expect(a.minute).toBe(0);
    expect(a.second).toBe(0);
  });

  it("lands every hand exactly on `to`, then says so once", () => {
    const { f, drawn, landed } = start();
    f.run(0);
    f.run(SWEEP_MS);
    expect(drawn.at(-1)!.a).toEqual(to);
    expect(landed).toHaveBeenCalledTimes(1);
  });

  it("eases out: more than half the turn by half the time", () => {
    const { f, drawn } = start();
    f.run(0);
    f.run(HAND_MS / 2);
    // The hour hand turns -79.167 in all.
    expect(drawn.at(-1)!.a.hour).toBeLessThan(-79.167 / 2);
  });

  it("turns each hand one way and never past `to`", () => {
    const { f, drawn } = start();
    for (let ms = 0; ms <= SWEEP_MS; ms += 50) f.run(ms);
    expect(drawn.at(-1)!.a).toEqual(to);
    // Once a hand is home it reads as `to`, the same angle as the dial's own number.
    const hours = drawn.map(({ a }) => (a.hour > 180 ? a.hour - 360 : a.hour));
    expect(hours.every((h, k) => k === 0 || h <= hours[k - 1]!)).toBe(true);
    expect(Math.min(...hours)).toBeCloseTo(-79.167, 3);
    const seconds = drawn.map(({ a }) => a.second);
    expect(seconds.every((s, k) => k === 0 || s >= seconds[k - 1]!)).toBe(true);
    expect(Math.max(...seconds)).toBeLessThanOrEqual(120);
  });

  it("draws nothing more once stopped, and never lands", () => {
    const { f, drawn, landed, stop } = start();
    f.run(0);
    stop();
    const count = drawn.length;
    f.run(SWEEP_MS);
    expect(drawn).toHaveLength(count);
    expect(landed).not.toHaveBeenCalled();
  });
});

describe("the date's roll and the offset's typing", () => {
  it("rolls from 0 to 1, never falls, and is done by ROLL_MS", () => {
    expect(rolled(0)).toBe(0);
    const steps = Array.from({ length: 41 }, (_, k) => rolled(k * 10));
    expect(steps.every((r, k) => k === 0 || r >= steps[k - 1]!)).toBe(true);
    expect(rolled(ROLL_MS)).toBe(1);
    expect(rolled(ROLL_MS + 500)).toBe(1);
  });

  it("types one character each TYPE_MS, capped at the text", () => {
    for (let k = 0; k <= 12; k++)
      expect(typedCount("UTC+02:00", k * TYPE_MS)).toBe(Math.min(k, 9));
  });

  it("finishes both within the date's time", () => {
    expect(ROLL_MS).toBeLessThanOrEqual(DATE_MS);
    expect(typedCount("UTC+02:00", DATE_MS)).toBe(9);
  });
});
