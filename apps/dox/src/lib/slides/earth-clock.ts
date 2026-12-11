/**
 * The 24-hour clock that stands where the Earth would be, until the slide that reveals the planet:
 * a watch dial seen from straight above the North Pole, as the camera sees the Earth. It ticks a
 * zone's wall time (`loadClock`, read by gmt) and lies on the Earth's disc: the dial's rim, 40 of
 * the face's 100 units, is the Earth's rim, so the clock takes the Earth's size and place on every
 * layout and at every zoom (`fit`, fed by the stage each frame). The ten units round the rim hold
 * only the dial's glow.
 *
 * The phase is published on the space layer as `data-earth-clock` for the stylesheet
 * (`slides.css`): `on` hides the globe behind the clock; `shatter` breaks the dial into shards that
 * fly away (`clock-shatter.ts`) while the Earth, already in its place, comes up from behind them;
 * with no phase the clock is gone. The layer also carries the disc's centre (`--gmt-earth-x`,
 * `--gmt-earth-y`), so the Earth grows from where the clock stood.
 *
 * The dial says whose time it is: the city and its UTC offset under the mark, and a calendar window
 * with the zone's weekday, day and month, all read by gmt from the same zoned string as the hands.
 * The hour hand stops short of the numerals so the hour it points at stays legible. A plain dial
 * (`plain`, `data-plain` on the clock) leaves the mark, the city and the offset off, and keeps the
 * calendar window: the clock of a machine that knows no place, for the slides about `Date`.
 *
 * The face is drawn in `earth-clock-face.ts`. A build can hold the hands at an instant (`hold`), so
 * a slide can stand the clock in the Earth's place at the minute before a zone's clocks skip, then
 * the minute after.
 *
 * The hands stand at 00 from the moment the dial appears, like a watch not yet set; the date window
 * and offset stay blank until gmt has read the time. The first time read sets the hands turning
 * from 00 the short way round, hour, then minute, then second, like a watch being
 * set (`hand-sweep.ts`); as the hour hand lands the date rolls into place like a date wheel and the
 * offset types in. Unlocking and locking the deck sweep the same way, from where the hands stand.
 * A build's instant (`hold`'s `snap`), reduced motion, a clock that is not standing and a layer
 * with no window to play frames on set everything at once: a sweep from 02:59 to 04:00 would pass
 * through the hour that never happens. A zone gmt does not know leaves the hands at 00.
 * Ticking is one timeout chained to just after each second, which sets all three hands at once and
 * draws nothing while a sweep is running.
 */
import { shatter } from "./clock-shatter";
import { prefersReducedMotion } from "~/lib/reduced-motion";
import { BOX, dialDate, handAngles, RIM } from "./earth-clock-face";
import { drawEarthDial } from "./earth-clock-writer";
import { HAND_MS, SWEEP_MS, sweepHands, type HandAngles } from "./hand-sweep";
import { loadClock, type WallTime } from "./title-clock";

type EarthClockPhase = "on" | "shatter" | "off";

export interface EarthClock {
  /** Sets the dial on the Earth's disc: its centre and rim radius in the layer's pixels. */
  fit(disc: { x: number; y: number; radius: number }): void;
  /** Shows the clock, breaks it away from in front of the Earth, or ends it. */
  set(phase: EarthClockPhase): void;
  /**
   * Stops the hands at a UTC instant (`…Z`), the zone's wall time then; `null` ticks the time now
   * again. `snap` marks a build's instant, which the hands jump to and jump from.
   */
  hold(utc: string | null, o?: { snap?: boolean }): void;
  /** Leaves the GMT mark, the city and the offset off the dial, or puts them back. */
  plain(on: boolean): void;
}

/** Puts the clock in `layer` (the deck's space layer). Aborting `signal` takes it away. */
export function mountEarthClock(
  layer: HTMLElement,
  o: { signal: AbortSignal; zone: string; city: string },
): EarthClock {
  const el = layer.ownerDocument.createElement("div");
  el.className = "gmt-earth-clock";
  el.setAttribute("data-earth-clock-face", "");
  const dial = drawEarthDial(el, o.city);
  layer.append(el);

  const win = layer.ownerDocument.defaultView;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The instant the hands are held at; `null` while they tick. */
  let held: string | null = null;
  /** Whether the instant shown came from a build, whose changes snap. */
  let pinned = false;
  let phase: EarthClockPhase = "off";
  /** The angles last drawn; `null` until the first read. */
  let drawn: HandAngles | null = null;
  /** Stops the sweep that is running; `null` when none is. */
  let stop: (() => void) | null = null;
  /** Reads, draws and changes the dial; set once gmt has loaded. */
  let api: { change(snap: boolean): void; settle(): void } | null = null;
  const format = import("@northguild/gmt/zoned/format").then(
    (m) => m.formatZonedToParts,
    () => null,
  );
  void Promise.all([loadClock(o.zone), format]).then(([time, parts]) => {
    if (time === null || o.signal.aborted) return;
    /** The zone's wall time for the hands to show, `aheadMs` on when they are to land there. */
    const aim = (aheadMs: number): WallTime | null =>
      held === null ? time.read(aheadMs) : time.at(held);
    const dateOf = (t: WallTime) =>
      parts === null ? null : dialDate(t.zoned, parts);
    const stopSweep = (): void => {
      stop?.();
      stop = null;
    };
    /** Draws a fresh read at once. A zone gmt does not know leaves the dial as it is. */
    const settle = (): void => {
      stopSweep();
      const t = aim(0);
      if (t === null) return;
      drawn = handAngles(t);
      dial.turn(drawn);
      const date = dateOf(t);
      if (date) dial.date(date);
    };
    const sweep = (frames: Window): void => {
      const t = aim(SWEEP_MS);
      if (t === null) return;
      const to = handAngles(t);
      const date = dateOf(t);
      stop = sweepHands({
        win: frames,
        from: drawn ?? { hour: 0, minute: 0, second: 0 },
        to,
        draw: (angles, ms) => {
          drawn = angles;
          dial.turn(angles);
          if (date && ms >= HAND_MS) dial.dateAt(date, ms - HAND_MS);
        },
        landed: () => {
          stop = null;
          if (date) dial.date(date);
        },
      });
    };
    const tick = (): void => {
      clearTimeout(timer);
      if (o.signal.aborted) return;
      if (stop === null) settle();
      // A held time does not move, so only the time now waits for the next second.
      if (held === null) timer = setTimeout(tick, time.untilNextSecond());
    };
    api = {
      settle,
      change(snap) {
        stopSweep();
        if (snap || phase !== "on" || !win || prefersReducedMotion(win))
          settle();
        else sweep(win);
        clearTimeout(timer);
        if (held === null) timer = setTimeout(tick, time.untilNextSecond());
      },
    };
    api.change(pinned);
  });

  /** The shards while the clock breaks; `null` otherwise. */
  let shards: HTMLElement | null = null;
  /** Stops the break's copies going in once it is swept. */
  let breaking: AbortController | null = null;
  const clearShards = (): void => {
    breaking?.abort();
    breaking = null;
    shards?.remove();
    shards = null;
    el.removeAttribute("data-broken");
  };

  let fitted = "";
  const clock: EarthClock = {
    fit({ x, y, radius }) {
      const size = (radius * BOX) / RIM;
      const key = `${size.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
      if (key === fitted) return;
      fitted = key;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`;
      layer.style.setProperty("--gmt-earth-x", `${x}px`);
      layer.style.setProperty("--gmt-earth-y", `${y}px`);
    },
    set(next) {
      if (next !== "shatter") clearShards();
      phase = next;
      if (next === "off") delete layer.dataset["earthClock"];
      else layer.dataset["earthClock"] = next;
      // The shards copy a dial at rest, and a clock that is gone shows no half-turned hands.
      if (next !== "on") api?.settle();
      const face = el.querySelector("svg");
      if (next !== "shatter" || shards || !face) return;
      shards = layer.ownerDocument.createElement("div");
      shards.setAttribute("data-shards", "");
      el.append(shards);
      breaking = new AbortController();
      shatter(face, shards, {
        win: layer.ownerDocument.defaultView ?? window,
        signal: breaking.signal,
        // The copies are all in over the dial: it hides, and they fly.
        broken: () => el.setAttribute("data-broken", ""),
      });
    },
    hold(utc, { snap = false } = {}) {
      // Into, between and out of build instants snap: the old side counts as much as the new.
      const jump = pinned || snap;
      pinned = snap;
      if (utc === held) return;
      held = utc;
      api?.change(jump);
    },
    plain(on) {
      el.toggleAttribute("data-plain", on);
    },
  };
  o.signal.addEventListener(
    "abort",
    () => {
      clearTimeout(timer);
      stop?.();
      stop = null;
      clearShards();
      el.remove();
      delete layer.dataset["earthClock"];
    },
    { once: true },
  );
  return clock;
}
