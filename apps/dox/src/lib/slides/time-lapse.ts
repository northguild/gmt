/**
 * The deck's time-lapses: on the bug slides the camera holds still and time moves. A lapse scrubs
 * the Earth's sun instant across a window, so the terminator sweeps the planet, and reads each
 * named zone's own local date and time at every instant, so a pin flips its date when that zone's
 * clock passes midnight.
 *
 * Every instant and every local date comes from gmt (`LapseTools`, imported after first paint); this
 * file does no offset arithmetic of its own. A window is the hours round a zone's recorded jump,
 * which gmt finds in that zone's own data, or the hours before a fixed UTC instant. A lapse is
 * never decoration: it exists for the one instant a slide is about.
 */
import { AMBIENT_DEG_PER_MS } from "../globe/controller";
import { play, type Frames } from "./frames";
import type { DeckGmt } from "./gmt-loader";
import { firstTransition } from "./transition-ms";

/** A lapse: the zones whose pins carry dates, and the window. */
export type LapseDef =
  | {
      zones: readonly string[];
      /** A window centred on this zone's transition in these local years. */
      around: { zone: string; years: readonly number[] };
    }
  | {
      zones: readonly string[];
      /** A window of `hours` that stops on this UTC instant. */
      endsAt: { utc: string; hours: number };
    };

/** How long a lapse takes on stage at least; `MAX_SUN_RATE` stretches it further. */
export const LAPSE_MS = 24000;

/**
 * The fastest the sun may go, in sun milliseconds per stage milliseconds: the sun crosses the sky
 * no faster than the home globe turns when idle (`AMBIENT_DEG_PER_MS`, a turn in 3 minutes). The
 * sun goes 360 degrees in a day, so this is a day in 3 minutes, 480 times real time.
 */
export const MAX_SUN_RATE = AMBIENT_DEG_PER_MS / (360 / 86_400_000);

/**
 * How long a window of `spanMs` takes: `LAPSE_MS`, or longer where the curve's top speed (`π/2` of
 * the span per duration, at the middle) would pass `MAX_SUN_RATE`.
 */
const durationFor = (spanMs: number): number =>
  Math.max(LAPSE_MS, (spanMs * Math.PI) / 2 / MAX_SUN_RATE);
/** The hours either side of a recorded jump that a window holds. */
const JUMP_WINDOW_HOURS = 1;

/** What the lapse needs from gmt. */
export interface LapseTools {
  /** `ms` plus whole hours (negative for before), or `null` for a value gmt rejects. */
  addHours(ms: number, hours: number): number | null;
  /** The zone's wall time at `ms` as `YYYY-MM-DDTHH:MM`, or `""` for a zone gmt does not know. */
  stamp(zone: string, ms: number): string;
  /** The epoch milliseconds of a UTC instant (`…Z`), or `null` for one gmt rejects. */
  utcMs(iso: string): number | null;
  /** The epoch milliseconds of the zone's first offset change in any of these local years. */
  jumpMs(zone: string, years: readonly number[]): number | null;
}

export function lapseToolsFrom(gmt: DeckGmt): LapseTools {
  return {
    addHours: (ms, hours) => gmt.unixCalculate.addUnix(ms, { hours }),
    stamp: (zone, ms) =>
      gmt.unixConvert.convertUnixToZoned(ms, zone).slice(0, 16),
    utcMs: (iso) => gmt.utcConvert.convertUtcToUnix(iso),
    jumpMs: (zone, years) =>
      firstTransition(zone, years, {
        getDstTransitions: gmt.zonedGet.getDstTransitions,
        convertZonedToUnix: gmt.zonedConvert.convertZonedToUnix,
      })?.ms ?? null,
  };
}

interface LapsePlan {
  name: string;
  zones: readonly string[];
  fromMs: number;
  toMs: number;
  durationMs: number;
}

/** The window for a lapse, or `null` when gmt cannot give one (a zone with no recorded jump). */
export function planLapse(
  name: string,
  def: LapseDef,
  tools: LapseTools,
): LapsePlan | null {
  const window = (fromMs: number, toMs: number) => ({
    name,
    zones: def.zones,
    fromMs,
    toMs,
    durationMs: durationFor(toMs - fromMs),
  });
  if ("endsAt" in def) {
    const to = tools.utcMs(def.endsAt.utc);
    if (to === null) return null;
    const from = tools.addHours(to, -def.endsAt.hours);
    return from === null ? null : window(from, to);
  }
  const jump = tools.jumpMs(def.around.zone, def.around.years);
  if (jump === null) return null;
  const from = tools.addHours(jump, -JUMP_WINDOW_HOURS);
  const to = tools.addHours(jump, JUMP_WINDOW_HOURS);
  return from === null || to === null ? null : window(from, to);
}

/** Eases in and out, so the sun starts and stops without a jolt. */
export const ease = (t: number): number =>
  0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));

/** The instant at progress `t` (0 to 1) of a plan. */
export const instantAt = (plan: LapsePlan, t: number): number =>
  Math.round(plan.fromMs + (plan.toMs - plan.fromMs) * ease(t));

/** The instant a lapse stops on, or `null` when it has no fixed end (or gmt rejects it). */
export const lapseEndMs = (def: LapseDef, tools: LapseTools): number | null =>
  "endsAt" in def ? tools.utcMs(def.endsAt.utc) : null;

/** What a frame of a lapse says. */
export interface LapseFrame {
  ms: number;
  /** Each lapse zone's wall time as `YYYY-MM-DDTHH:MM`. */
  stamps: Readonly<Record<string, string>>;
  done: boolean;
}

export function frameAt(
  plan: LapsePlan,
  tools: LapseTools,
  t: number,
): LapseFrame {
  const ms = instantAt(plan, t);
  return {
    ms,
    stamps: Object.fromEntries(
      plan.zones.map((zone) => [zone, tools.stamp(zone, ms)]),
    ),
    done: t >= 1,
  };
}

/** The local date of a stamp, `YYYY-MM-DD`, or `""`. */
export const dateOf = (stamp: string): string =>
  /^\d{4}-\d\d-\d\d/.test(stamp) ? stamp.slice(0, 10) : "";

/**
 * Plays a plan, one frame per animation frame, and calls `onFrame` for each. With `reduced` it
 * calls once with the end state. Returns a function that stops it. The browser's frame stamp
 * measures the elapsed time; nothing here reads a clock.
 */
export function runLapse(o: {
  plan: LapsePlan;
  tools: LapseTools;
  win: Frames;
  reduced: boolean;
  onFrame: (frame: LapseFrame) => void;
}): () => void {
  if (o.reduced) {
    o.onFrame(frameAt(o.plan, o.tools, 1));
    return () => {};
  }
  // The first frame shows the start, so a new lapse never opens on the last one's end.
  return play(o.win, o.plan.durationMs, (t) =>
    o.onFrame(frameAt(o.plan, o.tools, t)),
  );
}
