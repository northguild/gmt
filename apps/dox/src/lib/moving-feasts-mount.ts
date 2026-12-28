/**
 * The Moving Feasts widget, mountable on its tool page and in the chat rail.
 *
 * Section 1: a year slider (and a typed year) moves the two Easter Sundays,
 * how far apart they fall and the toggled days counted from each, across the
 * months February to June. Section 2: a month, a weekday and an ordinal give
 * `nthWeekdayOfMonth`'s date, and every occurrence of that weekday in the month
 * carries the ordinals it answers to. Everything on screen is a library call
 * (`easterSunday`, `holidayDates`, `nthWeekdayOfMonth`, `diffDate`,
 * `areDatesEqual`); the widget computes no date.
 *
 * `mount` finds its parts by the ids the view writes, reads and writes element `value`
 * properties and delegates every listener on the widget with the mount's `signal`.
 */
import {
  codeFrame,
  findWidget,
  html,
  setHtml,
  srOnly,
} from "~/widgets/builders";
import type { GmtChips } from "~/widgets/primitives/chips/chips";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import {
  calendarToolMount,
  wireCalls,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadFeastsLib, type FeastsLib } from "./feasts-lib";
import { NO_SIGNAL_TEXT } from "./holiday-rule-builder";
import {
  builderHandoff,
  drawableMonths,
  easterCalls,
  easterPlates,
  feastMarks,
  gridMonths,
  nthModel,
  undrawnCount,
} from "./moving-feasts-read";
import {
  FEAST_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  yearOutside,
  yearTaken,
  type ComputusChoice,
  type FeastsState,
  type MovingFeastsArgs,
} from "./moving-feasts-state";
import {
  HINT_SIZERS,
  NOTE_OUTSIDE,
  nthNoteSizers,
  nthSentence,
  yearNote,
  yearNoteSizers,
} from "./moving-feasts-words";
import {
  easterPlatesOf,
  noteOf,
  nthPlateOf,
  safeGrid,
  WIDGET_NAME,
} from "./moving-feasts-view";
import { setToolLink } from "./widget-ui";
import { readersYear, yearNumber } from "./year-input";

export type { MovingFeastsArgs } from "./moving-feasts-state";
export { renderMovingFeastsTemplate } from "./moving-feasts-view";

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

/** What the redraws write into, and what the last one leaves for the next. */
interface Drawing {
  el: ReturnType<typeof findWidget>["part"];
  lib: FeastsLib;
  link: HTMLElement | null;
  drawn: {
    /** The last year the grids could draw, kept for a typed year they cannot. */
    year: number;
    /** The printed calls: each of the two sections writes its own, and both are shown. */
    easterCalls: string[];
    nthCalls: string[];
  };
}

function drawCalls({ el, drawn }: Drawing): void {
  const lines = [...drawn.easterCalls, ...drawn.nthCalls];
  setHtml(
    el("calls-slot"),
    codeFrame({
      label: "Calls made",
      copyLabel: "Copy calls",
      copyText: lines.join("\n"),
      code: html`${lines.join("\n")}`,
      gate: "codeframe",
    }),
  );
}

function drawEaster(drawing: Drawing, state: FeastsState): void {
  const { el, lib, drawn } = drawing;
  const year = yearNumber(state.year);
  const taken = yearTaken(year);
  const outside = yearOutside(year);
  const plates = easterPlates(lib, year);
  setHtml(el("plates"), easterPlatesOf(plates, outside));

  const picked = taken
    ? feastMarks(lib, year, state.offsets, state.computus)
    : { marks: {}, dates: [], calls: [] };
  const months = gridMonths(picked.dates, taken ? year : 0);
  const shown = taken ? drawableMonths(year, months) : null;
  setHtml(
    el("easter-grid"),
    !taken
      ? safeGrid(readersYear(), readersYear(), months, {})
      : shown === null
        ? html``
        : safeGrid(year, drawn.year, shown, picked.marks),
  );
  if (taken && shown !== null) drawn.year = year;

  const words = yearNote({
    year: state.year,
    taken,
    gregorian: plates.gregorian,
    julian: plates.julian,
    outside: months.outside,
    undrawn: undrawnCount(picked.dates, year, shown),
  });
  setHtml(
    el("year-note"),
    noteOf(
      el("year-note-text").id,
      "Year note",
      words,
      !taken && !outside ? "sentinel" : words === "" ? "ok" : "note",
      yearNoteSizers(),
    ),
  );

  setHtml(
    el("year-sentence"),
    srOnly(
      !taken
        ? outside
          ? `${state.year}: ${NOTE_OUTSIDE}`
          : `${state.year}: no Easter placed.`
        : `${state.year}: Gregorian Easter ${plates.gregorian ?? "not placed"}, Julian Easter ${plates.julian ?? "not placed"}, ${plates.apart === null ? "distance not placed" : plates.apart === "same day" ? "the same day" : `${plates.apart} apart`}.`,
    ),
  );

  drawn.easterCalls = taken
    ? [...easterCalls(lib, year), ...picked.calls]
    : [`easterSunday(${state.year}, "gregory"); // ""`];
  drawCalls(drawing);
  drawHandoff(drawing, state, plates.gregorian !== null);
}

function drawNth(drawing: Drawing, state: FeastsState): void {
  const { el, lib, drawn } = drawing;
  const year = yearNumber(state.year);
  const month = Number(state.month);
  const weekday = Number(state.weekday);
  const model = nthModel(lib, year, month, weekday, state.ordinal);
  const placed = model.date !== "";
  const sentence = nthSentence(state.year, month, weekday, state.ordinal);
  const outside = yearOutside(year);
  setHtml(
    el("nth-plate"),
    nthPlateOf(placed ? model.date : null, sentence, outside),
  );

  const shown = yearTaken(year)
    ? drawableMonths(year, { from: month, to: month })
    : null;
  setHtml(
    el("nth-grid"),
    shown === null ? html`` : safeGrid(year, drawn.year, shown, model.marks),
  );

  setHtml(
    el("nth-note"),
    noteOf(
      el("nth-note-text").id,
      "Date note",
      placed
        ? ""
        : outside
          ? NOTE_OUTSIDE
          : `${NO_SIGNAL_TEXT}: ${model.reason}`,
      placed ? "ok" : outside ? "note" : "sentinel",
      nthNoteSizers(),
    ),
  );
  setHtml(
    el("nth-sentence"),
    srOnly(
      placed ? `${sentence}: ${model.date}.` : `${sentence}: ${model.reason}`,
    ),
  );
  drawn.nthCalls = model.calls;
  drawCalls(drawing);
}

function drawHandoff(
  { el, link }: Drawing,
  state: FeastsState,
  yearIsPlaced: boolean,
): void {
  const { href, hint } = builderHandoff(state, yearIsPlaced);
  setToolLink(link, href);
  setHtml(
    el("hint"),
    noteOf(
      el("hint-text").id,
      "Hand-off hint",
      hint,
      hint === "" ? "ok" : "note",
      HINT_SIZERS,
    ),
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: FeastsLib,
  signal: AbortSignal,
): CalendarToolController<FeastsState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  wireCalls(widgetEl, signal);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const monthEl = el<HTMLSelectElement>("month");
  const weekdayEl = el<HTMLSelectElement>("weekday");
  const ordinalEl = el<HTMLSelectElement>("ordinal");
  const chipGroups = [...widgetEl.querySelectorAll<GmtChips>("gmt-chips")];
  const computusEl = chipGroups[0]!;
  const offsetsEl = chipGroups[1]!;
  const link = widgetEl.querySelector<HTMLElement>("a[aria-disabled], a[href]");

  let state: FeastsState = presetState(FEAST_PRESETS[0]!);
  const drawing: Drawing = {
    el,
    lib,
    link,
    drawn: { year: readersYear(), easterCalls: [], nthCalls: [] },
  };

  const yearInput = wireYearControl(widgetEl, el, signal, (year) => {
    state.year = year;
    recompute();
  });

  function syncControls(): void {
    yearInput.set(state.year);
    monthEl.value = state.month;
    weekdayEl.value = state.weekday;
    ordinalEl.value = state.ordinal;
    offsetsEl.value = state.offsets.map(String);
    computusEl.value = state.computus;
  }

  function syncPreset(): void {
    presetEl.value = matchPreset(state);
  }

  function recompute(): void {
    syncPreset();
    drawEaster(drawing, state);
    drawNth(drawing, state);
  }

  function fromControls(): void {
    state.offsets = (offsetsEl.value as string[])
      .map(Number)
      .sort((a, b) => a - b);
    const picked = computusEl.value as ComputusChoice | "";
    if (picked !== "") state.computus = picked;
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      const target = e.target;
      if (target === offsetsEl || target === computusEl) {
        fromControls();
        drawEaster(drawing, state);
      } else if (
        target === monthEl ||
        target === weekdayEl ||
        target === ordinalEl
      ) {
        state.month = monthEl.value;
        state.weekday = weekdayEl.value;
        state.ordinal = ordinalEl.value;
        syncPreset();
        drawNth(drawing, state);
      } else if (target === presetEl) {
        const chosen = FEAST_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen, state));
      }
    },
    { signal },
  );

  function apply(next: FeastsState): void {
    state = next;
    syncControls();
    recompute();
  }

  apply(state);

  return { readState: () => state, apply };
}

export const mountMovingFeasts = calendarToolMount<
  MovingFeastsArgs,
  FeastsState,
  FeastsLib
>({
  widget: WIDGET_NAME,
  load: loadFeastsLib,
  isSeeded,
  readArgs,
  permalinkOf,
  setup: setupWidget,
});
