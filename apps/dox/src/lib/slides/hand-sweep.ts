/**
 * A watch being set: hands that turn the short way round from one angle to another, hour, then
 * minute, then second, each easing out, on the deck's one frame loop (`play`). It knows no markup
 * and no deck: the caller's `draw` writes the angles wherever its dial is, and reads its own date
 * and offset off the elapsed time the sweep hands it (`rolled`, `typedCount`).
 */
import { shortestAngle } from "~/lib/globe/camera";
import { play, type Frames } from "./frames";

/** Degrees clockwise from 00, one per hand. */
export interface HandAngles {
  hour: number;
  minute: number;
  second: number;
}

/** One hand's turn, milliseconds; each hand starts `STAGGER_MS` after the one before it. */
export const HAND_MS = 900;
export const STAGGER_MS = 250;
/** A date field's roll, and one character of the offset typing in. */
export const ROLL_MS = 400;
export const TYPE_MS = 45;
/** The date's time after the hour hand lands: the roll and the typing both fit inside it. */
export const DATE_MS = 2 * STAGGER_MS;
/** Hour, minute and second together: the second hand lands last. */
export const SWEEP_MS = HAND_MS + 2 * STAGGER_MS;

const HANDS = ["hour", "minute", "second"] as const;

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));
/** Fast at first, slowing to rest: a watch being set, not a glide. */
const easeOut = (p: number): number => 1 - (1 - p) ** 3;

/** Each hand's signed turn from `from` to `to`, the short way round (a tie turns anticlockwise). */
export function turnsBetween(from: HandAngles, to: HandAngles): HandAngles {
  return {
    hour: shortestAngle(from.hour, to.hour),
    minute: shortestAngle(from.minute, to.minute),
    second: shortestAngle(from.second, to.second),
  };
}

/** How far a date field has rolled `ms` into its roll: 0 to 1, eased out. */
export function rolled(ms: number): number {
  return easeOut(clamp01(ms / ROLL_MS));
}

/** How many characters of `text` have typed in `ms` into the typing. */
export function typedCount(text: string, ms: number): number {
  return Math.min(text.length, Math.max(0, Math.floor(ms / TYPE_MS)));
}

/**
 * One sweep on `play`: `draw` gets each frame's angles and the elapsed milliseconds, `landed` runs
 * once every hand is exactly on `to`. Returns the stop, after which nothing more is drawn.
 */
export function sweepHands(o: {
  win: Frames;
  from: HandAngles;
  to: HandAngles;
  draw(angles: HandAngles, ms: number): void;
  landed(): void;
}): () => void {
  const turns = turnsBetween(o.from, o.to);
  return play(
    o.win,
    SWEEP_MS,
    (t) => {
      const ms = t * SWEEP_MS;
      const angles = { ...o.to };
      HANDS.forEach((hand, k) => {
        const p = clamp01((ms - k * STAGGER_MS) / HAND_MS);
        if (p < 1) angles[hand] = o.from[hand] + turns[hand] * easeOut(p);
      });
      o.draw(angles, ms);
    },
    o.landed,
  );
}
