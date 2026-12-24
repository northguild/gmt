/**
 * Ramadan Across Years, mountable on its tool page and in the chat rail.
 *
 * The reader picks a first year and the rule that computes. The tool draws `M09` of eight years as
 * lanes on one axis, with a page for each year. The widget computes no date:
 * `ramadan-across-years.ts` reads them, `ramadan-across-years-view.ts` writes them.
 *
 * A change reads the years again in slices under a scan controller chained to the mount's signal;
 * the last finished drawing stays until the new one is ready, and only the newest finishes.
 */
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import { RAMADAN_PRESETS } from "~/data/ramadan-across-years-presets";
import {
  findWidget,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import { lanesDrawer } from "~/widgets/families/calendrical/lanes-redraw";
import {
  paintCriterionFields,
  paintCriterionProblem,
  wireCriterion,
} from "~/widgets/families/crescent/criterion-fields";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  latestScan,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import type { CrescentLib } from "./crescent-lib";
import { crescentToolMount } from "./crescent-tool-mount";
import {
  MAX_CALL_LINES,
  ramadanYears,
  type RamadanFacts,
} from "./ramadan-across-years";
import {
  filled,
  inputOf,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type FilledState,
  type RamadanAcrossYearsArgs,
  type RamadanState,
} from "./ramadan-across-years-state";
import {
  holdsYear,
  openRow,
  PAGER_LABEL,
  ramadanLanes,
  ramadanPlates,
  sentenceOf,
  twiceNote,
  WIDGET_NAME,
  FIRST_YEAR_BOUNDS,
  yearOfRow,
} from "./ramadan-across-years-view";
import type { MountFn } from "./widget-mount";

export type { RamadanAcrossYearsArgs } from "./ramadan-across-years-state";

export { renderRamadanAcrossYearsTemplate } from "./ramadan-across-years-view";

function setupWidget(
  root: HTMLElement,
  lib: CrescentLib,
  signal: AbortSignal,
): CalendarToolController<RamadanState> {
  const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const criterionEl = el("criterion");

  let state: FilledState = filled(lib, presetState(RAMADAN_PRESETS[0]!));
  /** The last finished reading, which stays on the page while a newer one is read. */
  let facts: RamadanFacts | null = null;

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.firstYear = year;
      void read();
    },
    { bounds: FIRST_YEAR_BOUNDS },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  /** The calls of the open page's year, and of the probe that found a value at fault. */
  function drawCalls(): void {
    if (facts === null) return;
    const row = openRow(state.year, facts);
    const year = facts.years[Number(row.slice(1))];
    setHtml(
      el("calls-slot"),
      callsFrame(
        printCalls([...(year?.calls ?? []), ...facts.problemCalls]),
        MAX_CALL_LINES,
      ),
    );
    setHtml(el("sentence"), srOnly(sentenceOf(facts, state.year)));
  }

  const lanes = lanesDrawer(el("lanes-slot"), signal, {
    onRow: (row) => {
      if (facts?.firstYear == null) return;
      state.year = String(yearOfRow(row, facts.firstYear));
      drawCalls();
    },
  });

  function draw(reading: RamadanFacts): void {
    /* A year the slider has left behind is not the open page. */
    if (reading.years.length > 0 && !holdsYear(state.year, reading)) {
      state.year = "";
    }
    paintSignalPlates(el("plates"), ramadanPlates(reading));
    lanes.draw(
      {
        id: id("lanes"),
        label: PAGER_LABEL,
        start: openRow(state.year, reading),
        ...ramadanLanes(reading),
      },
      reading.years.length === 0,
    );
    paintCriterionProblem(criterionEl, reading.problem);
    setHtml(el("twice"), twiceNote(reading));
    drawCalls();
  }

  /** Reads the eight years the state names; the last finished drawing stays meanwhile. */
  const read = latestScan(widgetEl, signal, {
    start: () => {
      presetEl.value = matchPreset(state);
    },
    read: (stop, slicer) => ramadanYears(lib, inputOf(state), stop, slicer),
    draw: (next) => {
      facts = next;
      draw(next);
    },
  });

  /** Writes a whole state into the controls and reads it. */
  function apply(next: RamadanState): void {
    state = filled(lib, next);
    yearInput.set(state.firstYear);
    paintCriterionFields(criterionEl, CRESCENT_EXAMPLES, state.criterion);
    lanes.reset();
    void read();
  }

  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => {
      const named = RAMADAN_PRESETS.find((p) => p.id === value);
      return named && presetState(named);
    },
    apply,
    signal,
  );

  wireCriterion(
    criterionEl,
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

export const mountRamadanAcrossYears: MountFn<RamadanAcrossYearsArgs> =
  crescentToolMount({
    widget: WIDGET_NAME,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
