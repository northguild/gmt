/**
 * Javanese Month Starts, mountable on its tool page and in the chat rail.
 *
 * The reader picks a Javanese year and can type the announced start of one Islamic month. The tool
 * draws the twelve months as lanes, one mark for each first day, with a page of dates for each
 * month. The widget computes no date: `javanese-month-starts.ts` reads them, the view writes them.
 *
 * A change reads the year again in slices under a scan controller chained to the mount's signal;
 * the last finished drawing stays until the new one is ready, and only the newest finishes. The
 * date field stands outside every part that is repainted, so typing keeps its focus.
 */
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import {
  JAVANESE_STARTS_PRESETS,
  OPENING_EXAMPLE,
  YEAR_BOUNDS,
} from "~/data/javanese-month-starts-presets";
import {
  findWidget,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import { paintCheckedField } from "~/widgets/families/calendrical/checked-field";
import {
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  paintCriterionFields,
  paintCriterionProblem,
  wireCriterion,
} from "~/widgets/families/crescent/criterion-fields";
import { paintHeldText } from "~/widgets/families/holiday/held-text";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  latestScan,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import { isOwnCriterion } from "./crescent-state";
import { loadCrescentLib } from "./crescent-lib";
import { MAX_CALL_LINES } from "./crescent-tool-view";
import { loadJavaneseLib } from "./javanese-lib";
import {
  javaneseMonthStarts,
  type JavaneseStartsFacts,
  type JavaneseStartsLib,
} from "./javanese-month-starts";
import {
  filled,
  inputOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetNamed,
  presetState,
  readArgs,
  type FilledState,
  type JavaneseMonthStartsArgs,
  type JavaneseStartsState,
} from "./javanese-month-starts-state";
import { RULE_TOGGLE, WIDGET_NAME } from "./javanese-month-starts-template";
import {
  agreementText,
  monthCalls,
  movesText,
} from "./javanese-month-starts-text";
import {
  fieldAnswer,
  fieldMonthText,
  sentenceOf,
  startKey,
  startLanes,
} from "./javanese-month-starts-view";
import type { MountFn } from "./widget-mount";

export type { JavaneseMonthStartsArgs } from "./javanese-month-starts-state";

export { renderJavaneseMonthStartsTemplate } from "./javanese-month-starts-template";

function setupWidget(
  root: HTMLElement,
  lib: JavaneseStartsLib,
  signal: AbortSignal,
): CalendarToolController<JavaneseStartsState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const announcedEl = el<HTMLInputElement>("announced");
  const announcedCell = announcedEl.closest('[data-field="announced"]')!;
  const ruleEl = el("rule");
  const slot = el("lanes-slot");
  const held = (name: string): ParentNode =>
    widgetEl.querySelector(`[aria-label="${name}"]`)!.parentElement!;

  let state: FilledState = filled(
    lib,
    presetState(JAVANESE_STARTS_PRESETS[0]!),
  );
  /** The last finished reading, which stays on the page while a newer one is read. */
  let facts: JavaneseStartsFacts | null = null;

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      if (year === state.year) return;
      state.year = year;
      /* A date typed for one year says nothing about another. */
      state.announced = "";
      announcedEl.value = "";
      void read();
    },
    { bounds: YEAR_BOUNDS },
  );
  const rule = wireDisclosure(
    el(RULE_TOGGLE).closest<HTMLElement>("[data-disclosure]")!,
    { signal },
  );
  wireDisclosure(
    el("calls-toggle").closest<HTMLElement>("[data-disclosure]")!,
    {
      signal,
    },
  );

  const drawCalls = (): void =>
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(monthCalls(facts, state.month)), MAX_CALL_LINES),
    );

  /** What depends on the month shown and on the date field. */
  function drawMonth(): void {
    drawCalls();
    paintHeldText(
      held("The month of the typed date"),
      fieldMonthText(state, facts),
      "ok",
    );
    paintCheckedField(announcedCell, fieldAnswer(state, facts));
    if (facts !== null) {
      setHtml(el("sentence"), srOnly(sentenceOf(state, facts)));
    }
  }

  /** The field holds the typed date only on the month it belongs to. */
  function showTyped(): void {
    const value = state.announcedMonth === state.month ? state.announced : "";
    if (announcedEl.value !== value) announcedEl.value = value;
  }

  wireLanesPager(slot, signal, {
    onRow: (row) => {
      state.month = row;
      if (state.announced === "") state.announcedMonth = row;
      showTyped();
      drawMonth();
    },
  });

  /** Opens a month's page, as a press on its lane does. */
  const openMonth = (): void =>
    slot.querySelector<HTMLElement>(`[data-row="${state.month}"]`)?.click();

  function draw(): void {
    if (facts === null) return;
    paintLanesPager(slot, startLanes(state, facts));
    paintCriterionProblem(ruleEl, facts.problem);
    if (facts.problem !== null) rule.set(true);
    paintHeldText(held("Months that agree"), agreementText(facts), "ok");
    paintHeldText(held("What your start moves"), movesText(facts), "ok");
    drawMonth();
  }

  /** The controls' own words, which need no reading. */
  function drawControls(): void {
    presetEl.value = matchPreset(state);
    setHtml(el("key"), startKey(state.criterion));
  }

  /** Reads the year the state names; the last finished drawing stays meanwhile. */
  const read = latestScan(widgetEl, signal, {
    start: drawControls,
    read: (stop, slicer) =>
      javaneseMonthStarts(lib, inputOf(state), stop, slicer, (counted) => {
        /* A new year's counts are drawn while its rule is still being read. */
        if (facts?.year === counted.year) return;
        facts = counted;
        draw();
      }),
    draw: (next) => {
      facts = next;
      draw();
    },
  });

  /** Writes a whole state into the controls and reads it. */
  function apply(next: JavaneseStartsState): void {
    state = filled(lib, next);
    yearInput.set(state.year);
    showTyped();
    paintCriterionFields(ruleEl, CRESCENT_EXAMPLES, state.criterion);
    openMonth();
    if (isOwnCriterion(state.criterion, OPENING_EXAMPLE)) rule.set(true);
    void read();
  }

  announcedEl.addEventListener(
    "input",
    () => {
      state.announced = announcedEl.value;
      state.announcedMonth = state.month;
      void read();
    },
    { signal },
  );

  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => {
      const named = presetNamed(value);
      return named && presetState(named);
    },
    apply,
    signal,
  );

  wireCriterion(
    ruleEl,
    CRESCENT_EXAMPLES,
    () => state.criterion,
    (criterion) => {
      state.criterion = criterion;
      void read();
    },
    signal,
  );

  apply(state);
  return { readState: () => state, apply };
}

async function loadLibs(): Promise<JavaneseStartsLib> {
  const [javanese, crescent] = await Promise.all([
    loadJavaneseLib(),
    loadCrescentLib(),
  ]);
  return { ...javanese, ...crescent };
}

export const mountJavaneseMonthStarts: MountFn<JavaneseMonthStartsArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadLibs,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
