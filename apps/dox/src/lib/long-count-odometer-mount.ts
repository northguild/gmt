/**
 * The Long Count Odometer, mountable on its tool page and in the chat rail.
 *
 * The reader gives a Long Count and a correlation. Five drums show the count, one for each place,
 * and each place has a step up and a step down. A step is plain date arithmetic done by the
 * library (build the day, add or subtract the place's days, read the counts back); the drums
 * roll to the new count on the shared frame loop and the places that carried are marked. The
 * widget computes no day and no Maya place of its own (`long-count-odometer.ts` makes every call).
 *
 * `renderLongCountOdometerTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The roll plays under `prefers-reduced-motion: no-preference`
 * only; otherwise a step shows its end state at once. A new step or an edit settles a roll still
 * playing, and an abort stops it.
 */
import { onwardLinks } from "./onward-links";
import { DRUM_GHOSTS, openingNote } from "~/data/long-count-odometer-presets";
import {
  disclosure,
  field,
  findWidget,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  textInput,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  correlationField,
  paintCorrelationError,
} from "~/widgets/families/maya/correlation-field";
import {
  BLANK_GHOSTS,
  mayaGhosts,
  mayaPlates,
  paintMayaPlates,
} from "~/widgets/families/maya/maya-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { preset } from "~/widgets/primitives/preset/preset";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/long-count-odometer.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  CUSTOM_PRESET_ID,
  ODOMETER_PRESETS,
  isSeeded,
  matchPreset,
  odometerFacts,
  permalinkOf,
  presetState,
  readArgs,
  seedState,
  stepFacts,
  type LongCountOdometerArgs,
  type OdometerFacts,
  type OdometerState,
  type StepFacts,
} from "./long-count-odometer";
import {
  callsText,
  correlationError,
  linksOf,
  readingOf,
  markCarries,
  paintDays,
  paintDrums,
  paintVerdictSlot,
  placeCallsText,
  placeDrums,
  reserveDrums,
  setStepsEnabled,
  statusText,
  verdictSlot,
} from "./long-count-odometer-view";
import { loadMayaLib, type MayaLib } from "./maya-lib";
import { prefersReducedMotion } from "./reduced-motion";
import { play, type Frames } from "./slides/frames";
import type { MountFn } from "./widget-mount";

export type { LongCountOdometerArgs } from "./long-count-odometer";

const WIDGET_NAME = "long-count-odometer";
const ROLL_MS = 240;
const MAX_CALL_LINES = 6;
const MAX_PLACE_CALL_LINES = 11;
const STEP_ID = /-(up|down)-(\d)$/;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, ODOMETER_PRESETS);

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The drums and the plates
 * are drawn with no reading here, without the library; `mount` draws every result.
 */
export function renderLongCountOdometerTemplate(
  idPrefix: string,
  args: LongCountOdometerArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const seed = seedState(args);

  const inputs = section(
    { id: id("input"), heading: "1. A Long Count and a correlation", level: 3 },
    html`<div class="${styles.controls}"><div class="${styles.wide}">${preset({
      id: id("preset"),
      label: "Preset",
      value: seed.preset,
      options: PRESET_OPTIONS,
      note: openingNote,
    })}</div>${field({
      id: id("long-count"),
      label: "Long Count",
      control: (ids) =>
        textInput({
          id: ids.id,
          value: seed.state.longCount,
          autocomplete: "off",
          spellcheck: false,
        }),
    })}${correlationField({
      id: id("correlation"),
      label: "Correlation",
      value: seed.state.correlation,
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The five places", level: 3 },
    holidayFrame(
      html`${placeDrums({
        id: id("places"),
        places: null,
        ghosts: DRUM_GHOSTS,
      })}<div role="status" aria-label="Status" id="${id("status")}"></div>${verdictSlot(
        id("verdict"),
        DRUM_GHOSTS.join("."),
      )}<div id="${id("plates")}">${mayaPlates({
        id: id("plates-row"),
        withDate: true,
        reading: { kind: "blank" },
        ghosts: BLANK_GHOSTS,
      })}</div>${disclosure({
        id: id("place-toggle"),
        label: "Where each place's days come from",
        flow: true,
        children: html`<div class="${styles.slot}" id="${id("place-calls")}">${callsFrame("", MAX_PLACE_CALL_LINES)}</div>`,
      })}<div id="${id("links")}">${linksOf(seed.state, { kind: "blank", field: "longCount" })}</div>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Long Count Odometer", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({ id, slotClass: styles.slot!, maxCallLines: MAX_CALL_LINES, links: onwardLinks(WIDGET_NAME) })}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(frames: Frames) {
  return (
    root: HTMLElement,
    lib: MayaLib,
    signal: AbortSignal,
  ): CalendarToolController<OdometerState> => {
    const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
    const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
    const longCountEl = el<HTMLInputElement>("long-count");
    const correlationEl = el<HTMLInputElement>("correlation");
    const correlationFieldEl = correlationEl.closest(
      "[data-correlation-field]",
    )!;
    const placesEl = el("places");
    const ghosts = mayaGhosts(lib);
    reserveDrums(placesEl, ghosts.longCount.split("."));
    setHtml(
      el("plates"),
      mayaPlates({
        id: id("plates-row"),
        withDate: true,
        reading: { kind: "blank" },
        ghosts,
      }),
    );
    wireDisclosure(
      widgetEl.querySelectorAll<HTMLElement>("[data-disclosure]")[0]!,
      { signal },
    );
    wireDisclosure(
      widgetEl.querySelectorAll<HTMLElement>("[data-disclosure]")[1]!,
      { signal },
    );

    let state: OdometerState = readArgs(lib, {});
    // The count the drums show, and the roll still playing.
    let shown: readonly string[] = [];
    let stopRoll: (() => void) | null = null;

    const settle = (): void => {
      stopRoll?.();
      stopRoll = null;
      paintDrums(placesEl, shown, shown, 1);
    };
    signal.addEventListener("abort", () => stopRoll?.(), { once: true });

    function drawDrums(facts: OdometerFacts, step: StepFacts | null): void {
      const to = facts.kind === "read" ? facts.places : [];
      if (step?.kind === "stepped" && !prefersReducedMotion()) {
        const { from, sign } = step;
        shown = to;
        stopRoll = play(
          frames,
          ROLL_MS,
          (t) => paintDrums(placesEl, from.places, to, t, sign),
          () => {
            stopRoll = null;
          },
        );
        return;
      }
      shown = to;
      paintDrums(placesEl, to, to, 1);
    }

    function draw(step: StepFacts | null): void {
      settle();
      const facts = odometerFacts(lib, state);
      presetEl.value = matchPreset(lib, state);
      if (longCountEl.value !== state.longCount) {
        longCountEl.value = state.longCount;
      }
      if (correlationEl.value !== state.correlation) {
        correlationEl.value = state.correlation;
      }
      paintCorrelationError(correlationFieldEl, correlationError(facts));
      if (facts.kind === "long-count-refused") {
        longCountEl.setAttribute("aria-invalid", "true");
      } else longCountEl.removeAttribute("aria-invalid");
      drawDrums(facts, step);
      markCarries(
        placesEl,
        step?.kind === "stepped"
          ? step.changed.filter((i) => i !== step.place)
          : [],
      );
      paintDays(placesEl, facts.kind === "read" ? facts.placeValues : null);
      setStepsEnabled(placesEl, facts.kind === "read");
      paintVerdictSlot(el("verdict"), facts, step);
      setHtml(el("status"), srOnly(statusText(facts, step)));
      paintMayaPlates(el("plates"), readingOf(facts), {
        withDate: true,
        ghosts,
      });
      setHtml(el("links"), linksOf(state, facts));
      paintCallsInto(
        el("place-calls"),
        placeCallsText(facts),
        MAX_PLACE_CALL_LINES,
      );
      paintCallsInto(el("calls-slot"), callsText(facts, step), MAX_CALL_LINES);
    }

    function paintCallsInto(slot: Element, text: string, lines: number): void {
      setHtml(slot, callsFrame(text, lines));
    }

    function apply(next: OdometerState): void {
      state = next;
      draw(null);
    }

    widgetEl.addEventListener(
      "input",
      (e) => {
        if (e.target === longCountEl) state.longCount = longCountEl.value;
        else if (e.target === correlationEl) {
          state.correlation = correlationEl.value;
        } else return;
        draw(null);
      },
      { signal },
    );
    widgetEl.addEventListener(
      "change",
      (e) => {
        if (e.target !== presetEl) return;
        const chosen = ODOMETER_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(lib, chosen));
      },
      { signal },
    );
    // A press on a place's button steps that place by one.
    widgetEl.addEventListener(
      "click",
      (e) => {
        if (!(e.target instanceof Element)) return;
        const found = STEP_ID.exec(e.target.closest("button")?.id ?? "");
        if (found === null) return;
        const sign = found[1] === "up" ? 1 : -1;
        settle();
        const step = stepFacts(lib, state, Number(found[2]), sign);
        if (step.kind === "stepped") state.longCount = step.to.longCount;
        draw(step);
      },
      { signal },
    );

    apply(state);

    return { readState: () => state, apply };
  };
}

/**
 * The mount for a window's own frames; tests pass held ones. The library is loaded once and is
 * the same object for every mount, so the seed and the permalink read it from here.
 */
function odometerMount(frames: Frames): MountFn<LongCountOdometerArgs> {
  let loaded: MayaLib | null = null;
  const lib = (): MayaLib => {
    if (loaded === null) throw new Error("The Maya library is not loaded");
    return loaded;
  };
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: async () => (loaded = await loadMayaLib()),
    isSeeded,
    readArgs: (args: LongCountOdometerArgs) => readArgs(lib(), args),
    permalinkOf: (state: OdometerState) => permalinkOf(lib(), state),
    setup: setupWidget(frames),
  });
}

/** The page's mount. `window` is read when a mount starts, so the module also loads on the server. */
export const mountLongCountOdometer: MountFn<LongCountOdometerArgs> = (
  root,
  args,
  signal,
) => odometerMount(window)(root, args, signal);
