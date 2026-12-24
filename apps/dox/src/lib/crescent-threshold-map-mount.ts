/**
 * Crescent Threshold Map, mountable on its tool page and in the chat rail.
 *
 * The reader picks a month and a place. The tool draws the date the month starts for every pair of
 * values, and reads the date of one pair they drag, slide or type. The widget computes no date:
 * `crescent-threshold-map.ts` reads them and the view module writes them.
 *
 * The map takes some seconds of calls, so it is traced in slices when the month or the place
 * changes, and never when the point moves. The point is one call, at most one a frame.
 */
import { THRESHOLD_PRESETS } from "~/data/crescent-threshold-map-presets";
import {
  findWidget,
  paintPlane,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import { paintCheckedField } from "~/widgets/families/calendrical/checked-field";
import {
  paintCriterionFields,
  paintCriterionProblem,
  wireCriterion,
} from "~/widgets/families/crescent/criterion-fields";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { PlanePoint } from "~/widgets/primitives/plane/plane";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import {
  latestScan,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import type { CrescentLib } from "./crescent-lib";
import { crescentToolMount } from "./crescent-tool-mount";
import {
  mapFacts,
  mapKey,
  pointFacts,
  type MapFacts,
  type PointFacts,
  type ThresholdInput,
} from "./crescent-threshold-map";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  PLACE_EXAMPLES,
  presetState,
  readArgs,
  type CrescentThresholdMapArgs,
} from "./crescent-threshold-map-state";
import {
  AXIS_NAMES,
  axisText,
  degreesText,
  drawnLine,
  keyLine,
  MAX_CALL_LINES,
  PLANE_AXES,
  planeContent,
  sentenceOf,
  startCaption,
  thresholdPlates,
  VALUE_ERRORS,
  WIDGET_NAME,
  YEAR_BOUNDS,
} from "./crescent-threshold-map-view";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";

export type { CrescentThresholdMapArgs } from "./crescent-threshold-map-state";

export { renderCrescentThresholdMapTemplate } from "./crescent-threshold-map-view";

/** The maps kept, so that going back to a month or a place costs nothing. */
const KEPT_MAPS = 8;

function setupWidget(
  root: HTMLElement,
  lib: CrescentLib,
  signal: AbortSignal,
): CalendarToolController<ThresholdInput> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const monthEl = el<HTMLSelectElement>("month");
  const criterionEl = el("criterion");
  const planeEl = el("plane");
  const axes = AXIS_NAMES.map((axis) => {
    const input = el<HTMLInputElement>(axis);
    const slider = el(`slider-${axis}`).closest<GmtRange>("gmt-range")!;
    slider.formatValue = degreesText;
    const holder = input.closest(`[data-axis-${axis}]`)!;
    return { axis, input, slider, holder };
  });

  let state = presetState(THRESHOLD_PRESETS[0]!);
  let facts: PointFacts | null = null;
  /* The map for the controls as they are, and the last one drawn, which stays while the next is. */
  let map: MapFacts | null = null;
  let drawn: MapFacts | null = null;
  let wanted = "";
  let read = "";
  let caption = startCaption(state.month);
  let queued = false;
  const kept = new Map<string, MapFacts>();

  function paintAnswer(): void {
    const plates = thresholdPlates(state.month, facts, map);
    if (plates[0]!.caption === caption) {
      paintSignalPlates(el("plates"), plates);
    } else {
      caption = plates[0]!.caption;
      setHtml(el("plates"), signalPlates(plates));
    }
    paintPlane(planeEl, planeContent(drawn, facts), PLANE_AXES);
  }

  const announce = (): void =>
    setHtml(el("sentence"), srOnly(sentenceOf(state.month, facts!, map)));

  /** Writes the pair into its fields and sliders, which all show one value. */
  function paintPair(): void {
    for (const { axis, input, slider } of axes) {
      const text = axisText(state.criterion, axis);
      if (input.value !== text) input.value = text;
      const value = Number(text);
      if (text.trim() !== "" && Number.isFinite(value)) slider.value = value;
    }
  }

  /** Reads the pair's date, once for each state, and writes it where it shows. */
  function drawPoint(): void {
    const key = JSON.stringify([state.year, state.month, state.criterion]);
    paintPair();
    if (key === read) return;
    read = key;
    facts = pointFacts(lib, state);
    for (const { axis, holder } of axes) {
      paintCheckedField(
        holder,
        facts.problem?.field === axis ? VALUE_ERRORS[0] : null,
      );
    }
    setHtml(el("key"), keyLine(facts));
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(facts.calls), MAX_CALL_LINES),
    );
    paintAnswer();
  }

  const trace = latestScan<MapFacts>(widgetEl, signal, {
    start() {
      planeEl.setAttribute("aria-busy", "true");
      setHtml(el("drawn"), drawnLine(null));
    },
    async read(stop, slicer) {
      const hit = kept.get(wanted);
      const found = hit ?? (await mapFacts(lib, state, stop, slicer));
      return stop.aborted ? null : found;
    },
    draw(found) {
      kept.delete(wanted);
      kept.set(wanted, found);
      if (kept.size > KEPT_MAPS) kept.delete(kept.keys().next().value!);
      map = drawn = found;
      planeEl.removeAttribute("aria-busy");
      /* A field the map found refused is marked where it is typed. */
      paintCriterionProblem(criterionEl, problem());
      setHtml(el("drawn"), drawnLine(map));
      paintAnswer();
      announce();
    },
  });

  const problem = () => facts?.problem ?? map?.lost?.problem ?? null;

  function draw(): void {
    presetEl.value = matchPreset(state);
    const key = mapKey(state);
    const changed = key !== wanted;
    if (changed) {
      wanted = key;
      map = null;
    }
    drawPoint();
    paintCriterionProblem(criterionEl, problem());
    announce();
    if (changed) void trace();
  }

  /** A drag moves the pair many times a frame; only the last is read. */
  function queuePoint(): void {
    if (queued) return;
    queued = true;
    afterFrames(
      window,
      1,
      () => {
        queued = false;
        drawPoint();
      },
      signal,
    );
  }

  function settle(): void {
    presetEl.value = matchPreset(state);
    drawPoint();
    announce();
  }

  const setPair = (
    pair: Partial<Record<(typeof AXIS_NAMES)[number], string>>,
  ) => {
    state.criterion = { ...state.criterion, ...pair };
  };

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      draw();
    },
    { bounds: YEAR_BOUNDS },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  function apply(next: ThresholdInput): void {
    state = { ...next };
    yearInput.set(state.year);
    monthEl.value = state.month;
    paintCriterionFields(criterionEl, PLACE_EXAMPLES, state.criterion);
    draw();
  }

  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => {
      const named = THRESHOLD_PRESETS.find((p) => p.id === value);
      return named && presetState(named);
    },
    apply,
    signal,
  );

  for (const type of ["gmt-plane-input", "gmt-plane-change"] as const) {
    planeEl.addEventListener(
      type,
      (e) => {
        const { x, y } = (e as CustomEvent<PlanePoint>).detail;
        setPair({ elongation: String(x), altitude: String(y) });
        if (type === "gmt-plane-input") queuePoint();
        else settle();
      },
      { signal },
    );
  }

  /* A slider reports while it is dragged and once when let go; a field reports at each key. */
  for (const type of ["input", "change"] as const) {
    widgetEl.addEventListener(
      type,
      (e) => {
        const target = e.target as HTMLElement;
        for (const { axis, input, slider } of axes) {
          if (target === input && type === "input") {
            setPair({ [axis]: input.value });
            settle();
          } else if (target === slider) {
            setPair({ [axis]: String(slider.value) });
            if (type === "input") queuePoint();
            else settle();
          }
        }
        if (target === monthEl && type === "change") {
          state.month = monthEl.value;
          draw();
        }
      },
      { signal },
    );
  }

  wireCriterion(
    criterionEl,
    PLACE_EXAMPLES,
    () => state.criterion,
    (criterion) => {
      state.criterion = criterion;
      draw();
    },
    signal,
  );

  apply(state);
  return { readState: () => state, apply };
}

export const mountCrescentThresholdMap: MountFn<CrescentThresholdMapArgs> =
  crescentToolMount({
    widget: WIDGET_NAME,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
