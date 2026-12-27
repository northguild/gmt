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
import { findWidget, setHtml, srOnly } from "~/widgets/builders";
import { paintCheckedField } from "~/widgets/families/calendrical/checked-field";
import { lanesDrawer } from "~/widgets/families/calendrical/lanes-redraw";
import {
  paintCriterionFields,
  paintCriterionProblem,
  wireCriterion,
} from "~/widgets/families/crescent/criterion-fields";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { paintChips } from "~/widgets/primitives/chips/chips";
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
import { announcedPlates, stripItems } from "./announced-month-start-plates";
import { dateError } from "./crescent-announced-start";
import {
  announcedLanes,
  chosenRow,
  outcomeText,
  PAGER_LABEL,
  sentenceOf,
  WIDGET_NAME,
} from "./announced-month-start-view";
import type { CalendarToolController } from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import type { CrescentLib } from "./crescent-lib";
import { crescentToolMount, wireMonthFields } from "./crescent-tool-mount";
import { MAX_CALL_LINES } from "./crescent-tool-view";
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
  const lanes = lanesDrawer(slot, signal);

  /**
   * The pager's tabs carry the months' names. A year the library does not read names no month, so
   * its tabs read as its lanes do until a year
   * is read again.
   */
  function drawLanes(reading: AnnouncedFacts): void {
    lanes.draw(
      {
        id: lanesId,
        label: PAGER_LABEL,
        start: chosenRow(reading),
        ...announcedLanes(reading),
      },
      reading.year === null,
    );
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
    showMonth(state.year, state.month);
    announcedEl.value = state.announced;
    beforeOnEl.checked = state.before !== null;
    beforeEl.value = state.before ?? "";
    paintCriterionFields(criterionEl, CRESCENT_EXAMPLES, state.criterion);
    lanes.reset();
    draw();
  }

  const showMonth = wireMonthFields({
    widgetEl,
    el,
    signal,
    presetEl,
    presetNamed,
    apply,
    setYear: (year) => {
      state.year = year;
      draw();
    },
    setMonth: (month) => {
      state.month = month;
      draw();
    },
  });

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
      if (target === beforeOnEl) {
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

  wireCriterion(
    criterionEl,
    CRESCENT_EXAMPLES,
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

export const mountAnnouncedMonthStart: MountFn<AnnouncedMonthStartArgs> =
  crescentToolMount({
    widget: WIDGET_NAME,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
