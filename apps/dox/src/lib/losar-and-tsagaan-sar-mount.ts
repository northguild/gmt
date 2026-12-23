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
  button,
  findWidget,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { comparedMonthsKey } from "~/widgets/families/calendrical/compared-months";
import {
  laneChart,
  lanesPager,
  paintLanesPager,
  wireLaneLabels,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { heldText, paintHeldText } from "~/widgets/families/holiday/held-text";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import {
  callsFrame,
  callsSection,
} from "~/widgets/families/yearly/calls-frame";
import {
  wireYearControl,
  yearControl,
} from "~/widgets/families/yearly/year-control";
import { LOSAR_PRESETS, PAIR } from "~/data/losar-and-tsagaan-sar-presets";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/losar-and-tsagaan-sar.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  chosenFacts,
  findSplit,
  scanWindow,
  SLIDER_REACH,
  WINDOW,
  windowBounds,
  windowFacts,
} from "./losar-and-tsagaan-sar";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  readArgs,
  withFrom,
  withYear,
  type LosarArgs,
  type LosarState,
} from "./losar-and-tsagaan-sar-state";
import {
  COUNTS_SIZER,
  countsOf,
  losarPlates,
  monthLanes,
  rowOfYear,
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
import { readersYear, slidingBounds, yearNumber } from "./year-input";
import { createSlicer } from "./yield-to-main";

export type { LosarArgs } from "./losar-and-tsagaan-sar-state";

const WIDGET_NAME = "losar-and-tsagaan-sar";
const CUSTOM = "custom";

const PRESET_OPTIONS = presetChoices(CUSTOM, LOSAR_PRESETS);

/** The most call lines one year prints: a few for each New Year and the days between. */
const MAX_CALL_LINES = 14;

const JUMPS = [
  { name: "previous", step: -1, label: "Previous year they differ" },
  { name: "next", step: 1, label: "Next year they differ" },
] as const;

/** Every note the years before a calendar came into force can show. */
const NOTES = sinceNote(PAIR, Number.NEGATIVE_INFINITY) ?? "";

/** The first years the slider offers, round the reader's year. */
const sliderBounds = () =>
  slidingBounds(readersYear(), SLIDER_REACH, windowBounds(PAIR));

const presetOf = (state: LosarState): string =>
  matchPreset(state, PAIR)?.id ?? CUSTOM;

const yearsChart = (id: string, view: LosarView): SafeHtml =>
  lanesPager({
    id,
    label: "Years",
    compact: true,
    axis: yearsAxis(view),
    lanes: yearLanes(view),
    pages: yearPages(view),
  });

const monthsChart = (id: string, view: LosarView): SafeHtml =>
  laneChart({ id, ...monthLanes(view) });

const chosenKey = (): SafeHtml =>
  chartKey([
    { series: 1, pattern: "solid", words: "Losar, a filled disc" },
    { series: 2, pattern: "outline", words: "Tsagaan Sar, an open square" },
    { series: 3, pattern: "solid", words: "The days between them" },
  ]);

/** The view before anything is read: no fact about any year. */
function unread(state: LosarState): LosarView {
  const from = yearNumber(state.from);
  return {
    pair: PAIR,
    year: state.year,
    ...(Number.isNaN(from)
      ? { from: null, status: "refused" }
      : { from, status: "blank" }),
  };
}

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. It is drawn without the
 * library; `mount` draws every result.
 */
export function renderLosarAndTsagaanSarTemplate(
  idPrefix: string,
  args: LosarArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args, PAIR);
  const view = unread(state);

  const inputs = section(
    { id: id("input"), heading: "1. Choose the years", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: presetOf(state),
      options: PRESET_OPTIONS,
    })}${yearControl({
      id,
      label: `First year of the ${WINDOW} shown`,
      sliderLabel: "Year slider",
      year: state.from,
      bounds: sliderBounds(),
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Both New Years", level: 3 },
    holidayFrame(
      html`<div id="${id("chart")}">${yearsChart(id("lanes"), view)}</div>${chosenKey()}<div class="${styles.jumps}">${JUMPS.map(
        (jump) => button({ id: id(jump.name), label: jump.label }),
      )}</div>${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(losarPlates(view)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("months")}">${monthsChart(id("month-lanes"), view)}</div>${comparedMonthsKey()}<div id="${id("counts")}">${heldText({ text: "", state: "ok", sizers: [COUNTS_SIZER], label: "Counts" })}</div><div id="${id("note")}">${heldText({ text: "", state: "note", sizers: [NOTES], label: "Note" })}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = callsSection(id, styles.slot, MAX_CALL_LINES);

  return widget(
    { name: WIDGET_NAME, label: "Losar and Tsagaan Sar", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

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
      ...(view.from === null
        ? {}
        : { start: rowOfYear(view.from, state.year) }),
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
