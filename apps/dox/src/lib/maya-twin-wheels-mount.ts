/**
 * Maya Twin Wheels, mountable on its tool page and in the chat rail.
 *
 * The reader gives an end date and a correlation. The library finds the Calendar Round that ends
 * there, and the page turns the Tzolkʼin and the Haabʼ rings across it, so the pair is seen to
 * come back to its first place on the last day and on no day between. Every date, place and ring
 * size is a library call (`maya-twin-wheels.ts` makes them); the widget computes none.
 *
 * `renderMayaTwinWheelsTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. Dragging the day repaints at once. The two Play buttons turn
 * the rings on the shared frame loop, and a reduced-motion reader gets the end of each turn.
 */
import {
  findWidget,
  paintCodeFrame,
  paintCycleRing,
  setHtml,
  wireDisclosure,
} from "~/widgets/builders";
import { paintHeldText } from "~/widgets/families/holiday/held-text";
import { paintCorrelationError } from "~/widgets/families/maya/correlation-field";
import {
  mayaGhosts,
  mayaPlates,
  paintMayaPlates,
} from "~/widgets/families/maya/maya-plates";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import { loadMayaLib, type MayaLib } from "./maya-lib";
import {
  WHEELS_PRESETS,
  dayFacts,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  wheelsFacts,
  type DayFacts,
  type MayaTwinWheelsArgs,
  type Wheels,
  type WheelsState,
} from "./maya-twin-wheels";
import { BLANK, WIDGET_NAME, finderHref } from "./maya-twin-wheels-template";
import {
  group,
  hubOf,
  placesLine,
  placesOf,
  ringOf,
  statusLine,
  statusOf,
  turnsOf,
} from "./maya-twin-wheels-view";
import { prefersReducedMotion } from "./reduced-motion";
import { play, type Frames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import { setToolLink } from "./widget-ui";
import { readersDate } from "./year-input";

export { renderMayaTwinWheelsTemplate } from "./maya-twin-wheels-template";
export type { MayaTwinWheelsArgs } from "./maya-twin-wheels";

const PLAY_MS = 1200;

/** The ease a turn plays on: slow at both ends, so the pair is seen to stop. */
const ease = (t: number): number => t * t * (3 - 2 * t);

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: MayaLib,
  signal: AbortSignal,
  frames: Frames,
): CalendarToolController<WheelsState> {
  const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const endEl = el<HTMLInputElement>("end");
  const correlationEl = el<HTMLInputElement>("correlation");
  const correlationFieldEl = correlationEl.closest("[data-correlation-field]")!;
  const daySlider = el("day").closest<GmtRange>("gmt-range")!;
  const sliderInput = el<HTMLInputElement>("day");
  const playButtons = {
    tzolkin: el<HTMLButtonElement>("play-tzolkin"),
    haab: el<HTMLButtonElement>("play-haab"),
  };

  const today = readersDate();
  const ghosts = mayaGhosts(lib);
  setHtml(
    el("plates"),
    mayaPlates({
      id: id("plates-row"),
      withDate: true,
      reading: { kind: "blank" },
      ghosts,
    }),
  );

  let state: WheelsState = readArgs({}, today);
  let wheels: Wheels = BLANK;
  let shown: DayFacts | null = null;
  let stopPlay: (() => void) | null = null;
  signal.addEventListener("abort", () => stopPlay?.(), { once: true });

  const stop = (): void => {
    stopPlay?.();
    stopPlay = null;
  };

  /** Paints one whole day: plates, hub, status, places, link, calls. The ring turns to its places. */
  function paintDay(day: number): DayFacts | null {
    const ready = wheels.kind === "ready" ? wheels : null;
    const facts = ready === null ? null : dayFacts(lib, ready, day);
    state.day = day;
    // At the window's end there is nothing left to turn: say so, and keep focus on the button.
    const atEnd = ready !== null && day >= ready.span;
    for (const b of Object.values(playButtons))
      b.setAttribute("aria-disabled", String(atEnd));
    shown = facts;
    const status = statusOf(wheels, facts, day);
    const places = placesOf(wheels, facts);
    paintHeldText(el("status"), status.text, status.state);
    paintHeldText(el("places"), places.text, places.state);
    if (ready !== null && facts !== null) {
      paintMayaPlates(
        el("plates"),
        { ...facts.reading, iso: facts.iso },
        { withDate: true, ghosts },
      );
      paintCycleRing(el("ring"), turnsOf(ready, facts.at), hubOf(wheels, day));
      paintCodeFrame(
        el("calls-slot"),
        printCalls([...ready.calls, ...facts.calls]),
      );
    }
    daySlider.value = day;
    setToolLink(
      el("links").querySelector("a"),
      ready !== null && facts !== null
        ? finderHref(facts, ready.correlation)
        : null,
    );
    return facts;
  }

  /** The window changed: redraw everything the window sets, then the day. */
  function draw(): void {
    stop();
    wheels = wheelsFacts(lib, state);
    presetEl.value = matchPreset({ ...state, day: 0 }, today);
    paintCorrelationError(
      correlationFieldEl,
      wheels.kind === "not-a-number"
        ? "not-a-number"
        : wheels.kind === "correlation-refused"
          ? "refused"
          : "none",
    );
    if (wheels.kind === "end-refused")
      endEl.setAttribute("aria-invalid", "true");
    else endEl.removeAttribute("aria-invalid");
    const ready = wheels.kind === "ready" ? wheels : null;
    const span = ready?.span ?? 0;
    state.day = Math.min(state.day, span);
    daySlider.max = span;
    daySlider.ends = ["0", ready === null ? "–" : group(span)];
    daySlider.formatValue = (n) => `Day ${group(n)}`;
    sliderInput.disabled = ready === null;
    for (const b of Object.values(playButtons)) b.disabled = ready === null;
    // The held lines are rebuilt for this window's widest text; `paintDay` then writes the day.
    setHtml(el("ring"), ringOf(wheels));
    setHtml(el("status"), statusLine(wheels, null, state.day));
    setHtml(el("places"), placesLine(wheels, null));
    if (ready === null) {
      paintMayaPlates(
        el("plates"),
        wheels.kind === "end-refused"
          ? { kind: "refused", field: "date", calls: [] }
          : { kind: "blank" },
        { withDate: true, ghosts },
      );
      paintCodeFrame(
        el("calls-slot"),
        printCalls("calls" in wheels ? wheels.calls : []),
      );
      daySlider.value = 0;
      setToolLink(el("links").querySelector("a"), null);
      return;
    }
    paintDay(state.day);
  }

  /** Turns one ring's worth of places on the frame loop, or jumps to the end under reduced motion. */
  function turn(size: number): void {
    stop();
    if (wheels.kind !== "ready") return;
    const ready = wheels;
    const from = state.day;
    const to = Math.min(from + size, ready.span);
    if (to === from) return;
    if (prefersReducedMotion()) {
      paintDay(to);
      return;
    }
    stopPlay = play(
      frames,
      PLAY_MS,
      (t) => {
        const at = from + (to - from) * ease(t);
        const whole = Math.floor(at);
        // The rings turn through the fraction of a day between two whole days.
        const facts = whole === state.day ? shown : paintDay(whole);
        if (facts === null) return;
        const fraction = at - whole;
        paintCycleRing(
          el("ring"),
          [
            (facts.at.tzolkin + fraction) / ready.sizes.tzolkin,
            (facts.at.haab + fraction) / ready.sizes.haab,
          ],
          hubOf(ready, whole),
        );
      },
      () => {
        stopPlay = null;
        paintDay(to);
      },
    );
  }

  function apply(next: WheelsState): void {
    state = next;
    endEl.value = state.end;
    correlationEl.value = state.correlation;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === endEl) state.end = endEl.value;
      else if (e.target === correlationEl)
        state.correlation = correlationEl.value;
      else if (e.target === daySlider) {
        stop();
        paintDay(Number(daySlider.value));
        return;
      } else return;
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const chosen = WHEELS_PRESETS.find((p) => p.id === presetEl.value);
      if (chosen) apply(presetState(chosen, today));
    },
    { signal },
  );
  widgetEl.addEventListener(
    "click",
    (e) => {
      if (wheels.kind !== "ready") return;
      if (e.target === playButtons.tzolkin) turn(wheels.sizes.tzolkin);
      else if (e.target === playButtons.haab) turn(wheels.sizes.haab);
    },
    { signal },
  );
  // Page Up and Page Down move one whole Tzolkʼin round; the arrows, Home and End are the input's own.
  widgetEl.addEventListener(
    "keydown",
    (e) => {
      if (e.target !== sliderInput || wheels.kind !== "ready") return;
      if (e.key !== "PageUp" && e.key !== "PageDown") return;
      e.preventDefault();
      stop();
      const size = wheels.sizes.tzolkin;
      const next = state.day + (e.key === "PageUp" ? size : -size);
      paintDay(Math.min(wheels.span, Math.max(0, next)));
    },
    { signal },
  );

  apply(state);
  return { readState: () => state, apply };
}

export const mountMayaTwinWheels: MountFn<MayaTwinWheelsArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadMayaLib,
    isSeeded,
    readArgs: (args: MayaTwinWheelsArgs) => readArgs(args, readersDate()),
    permalinkOf: (state: WheelsState) => permalinkOf(state, readersDate()),
    // The window's frame loop, read when the mount runs and never when this module loads.
    setup: (root, lib, signal) => setupWidget(root, lib, signal, window),
  });
