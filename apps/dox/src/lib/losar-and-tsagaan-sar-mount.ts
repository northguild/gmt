/**
 * Losar and Tsagaan Sar, mountable on its tool page and in the chat rail.
 *
 * The reader picks the first of the 24 years shown (typed, dragged or set by a preset) and opens
 * one of them. A lane per year marks both New Years; the chosen year has its plates and both
 * calendars' months. Every date is a library call (`losar-and-tsagaan-sar.ts` reads them,
 * `-view.ts` writes them, `-state.ts` holds the controls).
 *
 * The years are read a slice at a time: a new window aborts the scan before it, and unmounting
 * aborts every scan. The chart of years is rebuilt when its years or its chosen year change from
 * outside it (its pager keeps the labels it was wired with); a row chosen in it rebuilds nothing.
 */
import {
  findWidget,
  setHtml,
  srOnly,
  wireDisclosure,
} from "~/widgets/builders";
import {
  paintLanesPager,
  wireLaneLabels,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { paintHeldText } from "~/widgets/families/holiday/held-text";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import { LOSAR_PRESETS, PAIR } from "~/data/losar-and-tsagaan-sar-presets";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  chosenFacts,
  findSplit,
  scanWindow,
  WINDOW,
  windowFacts,
} from "./losar-and-tsagaan-sar";
import {
  isSeeded,
  permalinkOf,
  readArgs,
  withFrom,
  withYear,
  type LosarArgs,
  type LosarState,
} from "./losar-and-tsagaan-sar-state";
import {
  JUMPS,
  MAX_CALL_LINES,
  monthsChart,
  presetOf,
  sliderBounds,
  unread,
  WIDGET_NAME,
  yearsChart,
} from "./losar-and-tsagaan-sar-template";
import {
  countsOf,
  losarPlates,
  sentenceOf,
  yearLanes,
  yearOfRow,
  yearPages,
  yearsAxis,
  type LosarView,
} from "./losar-and-tsagaan-sar-view";
import { sinceNote, type LunarCalendarId } from "./lunar-calendars";
import type { KnownLunarYears } from "./lunar-scan";
import type { MountFn } from "./widget-mount";
import { yearNumber } from "./year-input";
import { createSlicer } from "./yield-to-main";

export { renderLosarAndTsagaanSarTemplate } from "./losar-and-tsagaan-sar-template";
export type { LosarArgs } from "./losar-and-tsagaan-sar-state";

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

/** A controller that the mount's `signal` aborts too; the one before it is aborted. */
function nextController(
  signal: AbortSignal,
  before: AbortController | null,
): AbortController {
  before?.abort();
  const next = new AbortController();
  signal.addEventListener("abort", () => next.abort(), {
    once: true,
    signal: next.signal,
  });
  return next;
}

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<LosarState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;

  let state = readArgs({}, PAIR);
  // What has been read, so a window already seen is drawn at once.
  const known: KnownLunarYears = new Map();
  const dayNumbers = new Map<LunarCalendarId, Map<string, number>>();
  let chart: AbortController | null = null;
  let months: AbortController | null = null;
  let scan: AbortController | null = null;
  let jump: AbortController | null = null;

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (from) => {
      jump?.abort();
      state = withFrom(state, from);
      show();
    },
    { bounds: sliderBounds() },
  );
  const bounds = yearInput.bounds;
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  const isRead = (from: number): boolean =>
    Array.from({ length: WINDOW + 2 }, (_, i) => known.get(from - 1 + i)).every(
      (year) => PAIR.every((id) => year?.[id] !== undefined),
    );

  function viewOf(): LosarView {
    const from = yearNumber(state.from);
    if (Number.isNaN(from) || !isRead(from)) return unread(state);
    return {
      pair: PAIR,
      from,
      year: state.year,
      status: "read",
      lib,
      facts: windowFacts(lib, PAIR, from, known),
      chosen: chosenFacts(lib, PAIR, state.year, known, dayNumbers),
    };
  }

  /** Builds the chart of years anew and wires its pager on the chosen row. */
  function buildYears(view: LosarView): void {
    chart = nextController(signal, chart);
    const box = el("chart");
    setHtml(box, yearsChart(el("lanes").id, view));
    wireLanesPager(box, chart.signal, {
      onRow: (row) => {
        const from = yearNumber(state.from);
        if (Number.isNaN(from)) return;
        jump?.abort();
        state = withYear(state, yearOfRow(from, row), PAIR);
        draw(viewOf());
      },
    });
  }

  /** Writes everything about the chosen year, and the counts. */
  function draw(view: LosarView): void {
    presetEl.value = presetOf(state);
    setHtml(el("plates"), signalPlates(losarPlates(view)));
    months = nextController(signal, months);
    setHtml(el("months"), monthsChart(`${el("months").id}-lanes`, view));
    wireLaneLabels(el("months"), months.signal);
    paintHeldText(el("counts"), countsOf(view), "ok");
    paintHeldText(
      el("note"),
      view.from === null ? "" : (sinceNote(PAIR, view.year) ?? ""),
      "note",
    );
    // Written only when it changes, so a screen reader hears each year once.
    const sentence = sentenceOf(view);
    if (el("sentence").textContent !== sentence) {
      setHtml(el("sentence"), srOnly(sentence));
    }
    setHtml(
      el("calls-slot"),
      callsFrame(
        view.status === "read" ? view.chosen.calls.join("\n") : "",
        MAX_CALL_LINES,
      ),
    );
    for (const { name, step } of JUMPS) {
      const last = step < 0 ? bounds.min : bounds.max + WINDOW - 1;
      el(name).setAttribute(
        "aria-disabled",
        String(step * (last - state.year) <= 0),
      );
    }
  }

  /** Draws the state, reading its years first where they have not been read. */
  function show(): void {
    scan?.abort();
    const view = viewOf();
    buildYears(view);
    draw(view);
    if (view.status === "blank") void read(view.from!);
    else widgetEl.dataset["state"] = "ready";
  }

  async function read(from: number): Promise<void> {
    scan = nextController(signal, scan);
    const own = scan.signal;
    widgetEl.dataset["state"] = "scanning";
    await scanWindow(lib, PAIR, from, known, createSlicer(), own);
    if (own.aborted) return;
    const view = viewOf();
    paintLanesPager(el("chart"), {
      lanes: yearLanes(view),
      axis: yearsAxis(view),
      pages: yearPages(view),
    });
    draw(view);
    widgetEl.dataset["state"] = "ready";
  }

  /** Opens the nearest year after or before the chosen one whose New Years differ. */
  async function jumpTo(step: 1 | -1): Promise<void> {
    jump = nextController(signal, jump);
    const own = jump.signal;
    const found = await findSplit(
      lib,
      PAIR,
      state.year,
      step,
      bounds,
      known,
      createSlicer(),
      own,
    );
    if (found === null || own.aborted) return;
    apply(withYear(state, found, PAIR));
  }

  function apply(next: LosarState): void {
    state = next;
    yearInput.set(state.from);
    show();
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const chosen = LOSAR_PRESETS.find((p) => p.id === presetEl.value);
      if (chosen === undefined) return;
      jump?.abort();
      apply(readArgs({ preset: chosen.id }, PAIR));
    },
    { signal },
  );
  for (const { name, step } of JUMPS) {
    el(name).addEventListener(
      "click",
      () => {
        if (el(name).getAttribute("aria-disabled") !== "true") {
          void jumpTo(step);
        }
      },
      { signal },
    );
  }

  show();

  return { readState: () => state, apply };
}

export const mountLosarAndTsagaanSar: MountFn<LosarArgs> = calendarToolMount({
  widget: WIDGET_NAME,
  load: loadCalendricalLib,
  isSeeded,
  readArgs: (args: LosarArgs) => readArgs(args, PAIR),
  permalinkOf: (state: LosarState) => permalinkOf(state, PAIR),
  setup: setupWidget,
});
