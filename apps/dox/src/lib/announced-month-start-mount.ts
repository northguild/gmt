/**
 * Announced Month Start, mountable on its tool page and in the chat rail.
 *
 * The reader picks a month and types the day it was announced for. The tool shows whether the
 * library takes it, with a strip of nearby days, and which months then move. The widget computes
 * no date: `announced-month-start.ts` reads them, the view and plates modules write them.
 *
 * A reading is a few dozen calls on starts the library keeps, so each change draws at once.
 */
import { ANNOUNCED_PRESETS } from "~/data/announced-month-start-presets";
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import {
  findWidget,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import { paintCheckedField } from "~/widgets/families/calendrical/checked-field";
import {
  lanesPager,
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  paintCriterionFields,
  paintCriterionProblem,
  wireCriterionFields,
} from "~/widgets/families/crescent/criterion-fields";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import { paintChips } from "~/widgets/primitives/chips/chips";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  announcedFacts,
  type AnnouncedFacts,
  type AnnouncedInput,
} from "./announced-month-start";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type AnnouncedMonthStartArgs,
} from "./announced-month-start-state";
import {
  announcedPlates,
  dateError,
  stripItems,
} from "./announced-month-start-plates";
import {
  announcedLanes,
  chosenRow,
  MAX_CALL_LINES,
  outcomeText,
  PAGER_LABEL,
  sentenceOf,
  WIDGET_NAME,
  YEAR_BOUNDS,
} from "./announced-month-start-view";
import {
  calendarToolMount,
  nextController,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";
import type { MountFn } from "./widget-mount";

export type { AnnouncedMonthStartArgs } from "./announced-month-start-state";

export { renderAnnouncedMonthStartTemplate } from "./announced-month-start-view";

function setupWidget(
  root: HTMLElement,
  lib: CrescentLib,
  signal: AbortSignal,
): CalendarToolController<AnnouncedInput> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const monthEl = el<HTMLSelectElement>("month");
  const announcedEl = el<HTMLInputElement>("announced");
  const beforeOnEl = el<HTMLInputElement>("before-on");
  const beforeEl = el<HTMLInputElement>("before");
  const beforeField = el("before-field");
  const criterionEl = el("criterion");
  const stripEl = el("strip");
  const slot = el("lanes-slot");
  const fieldOf = (input: HTMLElement): Element =>
    input.closest("[data-field]")!;
  const presetNamed = (value: string): AnnouncedInput | undefined => {
    const named = ANNOUNCED_PRESETS.find((p) => p.id === value);
    return named && presetState(named);
  };

  let state = presetState(ANNOUNCED_PRESETS[0]!);
  let facts: AnnouncedFacts | null = null;
  const lanesId = el("lanes").id;
  /** The months the pager's tabs name, and its wiring. */
  let named = "";
  let pager: AbortController | null = null;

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

  /**
   * The pager's tabs carry the months' names, so other months are a new pager, opened on the
   * chosen one; the same months are drawn in place, and the open page stays. A year the library
   * does not read names no month, so the tabs keep the last names and their room.
   */
  function drawLanes(reading: AnnouncedFacts): void {
    const content = announcedLanes(reading);
    const months = content.pages.map((page) => page.label).join();
    if (named !== "" && (reading.year === null || months === named)) {
      paintLanesPager(slot, content);
      return;
    }
    named = months;
    pager = nextController(signal, pager);
    setHtml(
      slot,
      lanesPager({
        id: lanesId,
        label: PAGER_LABEL,
        start: chosenRow(reading),
        ...content,
      }),
    );
    wireLanesPager(slot, pager.signal);
  }

  function draw(): void {
    facts = announcedFacts(lib, state);
    presetEl.value = matchPreset(state);
    beforeField.toggleAttribute("hidden", state.before === null);
    paintSignalPlates(el("plates"), announcedPlates(facts));
    paintCheckedField(fieldOf(announcedEl), dateError(facts.verdict));
    paintCheckedField(fieldOf(beforeEl), dateError(facts.beforeVerdict));
    paintCriterionProblem(criterionEl, facts.problem);
    paintChips(stripEl, stripItems(facts.days), state.announced);
    drawLanes(facts);
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(facts.calls), MAX_CALL_LINES),
    );
    setHtml(el("outcome"), outcomeText(facts));
    setHtml(el("sentence"), srOnly(sentenceOf(facts)));
    widgetEl.dataset["state"] = "ready";
  }

  /** Writes a whole state into the controls and reads it. */
  function apply(next: AnnouncedInput): void {
    state = { ...next };
    yearInput.set(state.year);
    monthEl.value = state.month;
    announcedEl.value = state.announced;
    beforeOnEl.checked = state.before !== null;
    beforeEl.value = state.before ?? "";
    paintCriterionFields(criterionEl, CRESCENT_EXAMPLES, state.criterion);
    named = "";
    draw();
  }

  wirePresetChange(widgetEl, presetEl, presetNamed, apply, signal);

  /* A typed date is read at each key. */
  for (const input of [announcedEl, beforeEl]) {
    input.addEventListener(
      "input",
      () => {
        if (input === announcedEl) state.announced = input.value;
        else state.before = input.value;
        draw();
      },
      { signal },
    );
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      const target = e.target as HTMLElement;
      if (target === monthEl) {
        state.month = monthEl.value;
      } else if (target === beforeOnEl) {
        state.before = beforeOnEl.checked ? beforeEl.value : null;
      } else if (target.closest("gmt-chips") !== null) {
        /* The chips report from their host; an unread day names no date. */
        const chosen = stripEl.querySelector<HTMLInputElement>("input:checked");
        if (chosen === null || facts?.days.length === 0) return;
        state.announced = chosen.value;
        announcedEl.value = chosen.value;
      } else {
        return;
      }
      draw();
    },
    { signal },
  );

  wireCriterionFields(
    criterionEl,
    () => state.criterion,
    (criterion) => {
      state.criterion = criterion;
      paintCriterionFields(criterionEl, CRESCENT_EXAMPLES, criterion);
      draw();
    },
    signal,
  );

  apply(state);
  return { readState: () => state, apply };
}

export const mountAnnouncedMonthStart: MountFn<AnnouncedMonthStartArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCrescentLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
