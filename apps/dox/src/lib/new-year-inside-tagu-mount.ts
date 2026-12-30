/**
 * New Year Inside Tagu, mountable on its tool page and in the chat rail.
 *
 * The reader picks a Burmese lunar year and moves a cursor along its first two months. The tool
 * draws M01 and M02 as two rows of days, marks the cursor and New Year's Day, and shades the days
 * that still print the old year. Every code, year and date is a library call; the widget computes
 * none (`new-year-inside-tagu-read.ts` reads them, `-view.ts` writes them).
 *
 * `renderNewYearInsideTaguTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. A year's stretch is read once for the life of the mount.
 */
import { onwardLinks } from "./onward-links";
import { BURMESE_RANGE } from "~/data/calendar-ranges";
import {
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import { calendarYearCells } from "~/widgets/families/calendrical/year-cells";
import {
  field,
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
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { numberInput } from "~/widgets/families/timescale/number-input";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { range, type GmtRange } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/new-year-inside-tagu.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  lunarYearBoundsAround,
  lunarYearBoundsAroundTyped,
} from "./lunar-year-bounds";
import { printCalls } from "./calendrical-text";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  CUSTOM_PRESET_ID,
  YEAR_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type NewYearInsideTaguArgs,
  type YearState,
} from "./new-year-inside-tagu";
import {
  MAX_CALL_LINES,
  MAX_STRETCH,
  callsOf,
  readingOf,
  todayState,
  yearReader,
  type Reading,
} from "./new-year-inside-tagu-read";
import {
  BLANK_GHOSTS,
  GRID_UNIT,
  dayPlates,
  dayValueText,
  gridLabel,
  gridRows,
  linksOf,
  oldYearLine,
  plateGhosts,
  sentenceOf,
  stretchGrid,
} from "./new-year-inside-tagu-view";
import type { MountFn } from "./widget-mount";
import { readersDate } from "./year-input";

export type { NewYearInsideTaguArgs } from "./new-year-inside-tagu";

const WIDGET_NAME = "new-year-inside-tagu";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, YEAR_PRESETS);

/** The slider's ends before the library has said which year is today's: around the first preset. */
const FIRST_BOUNDS = lunarYearBoundsAround(
  BURMESE_RANGE,
  YEAR_PRESETS[0]!.year,
);

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates and the grid are drawn with no reading here, without the library;
 * `mount` draws every result.
 */
export function renderNewYearInsideTaguTemplate(
  idPrefix: string,
  args: NewYearInsideTaguArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const day = Math.min(Math.max(1, Number(state.day) || 1), MAX_STRETCH);

  const inputs = section(
    { id: id("input"), heading: "1. A lunar year and a day", level: 3 },
    html`<div class="${styles.controls}">${calendarYearCells({
      id,
      cellClass: styles.wide,
      preset: matchPreset(state),
      options: PRESET_OPTIONS,
      year: state.year,
      label: "Burmese lunar year (ME)",
      bounds: FIRST_BOUNDS,
    })}${field({
      id: id("day"),
      label: "Day from M01 1",
      control: ({ id: cid }) =>
        numberInput({
          id: cid,
          value: state.day,
          min: 1,
          max: MAX_STRETCH,
          step: 1,
        }),
    })}<div class="${styles.wide}">${range({
      id: id("day-slider"),
      label: "Day slider",
      min: 1,
      max: MAX_STRETCH,
      step: 1,
      value: day,
      valueText: `Day ${state.day}`,
      ends: ["1", String(MAX_STRETCH)],
    })}</div></div>`,
  );

  const reading = section(
    {
      id: id("reading"),
      heading: "2. M01 and M02, one cell for each day",
      level: 3,
    },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(dayPlates(null, BLANK_GHOSTS)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<p class="${styles.line}" id="${id("old-year")}">${oldYearLine(null, BLANK_GHOSTS)}</p>${stretchGrid(
        id("grid"),
        null,
      )}<div id="${id("links")}">${linksOf(null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "New Year Inside Tagu", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<YearState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const daySlider = el("day-slider").closest<GmtRange>("gmt-range")!;
  const sliderInput = el<HTMLInputElement>("day-slider");
  const dayInput = el<HTMLInputElement>("day");
  const gridEl = el("grid");

  const readYear = yearReader(lib);
  const ghosts = plateGhosts(lib);
  setHtml(el("plates"), signalPlates(dayPlates(null, ghosts)));

  let state: YearState =
    todayState(lib, readYear, readersDate()) ?? presetState(YEAR_PRESETS[0]!);
  let lastReading: Reading | null = null;

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      draw();
    },
    {
      bounds: lunarYearBoundsAroundTyped(
        BURMESE_RANGE,
        state.year,
        FIRST_BOUNDS.min,
      ),
    },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  // A press on a day of the grid moves the slider to it. The slider is the keyboard path.
  const thin = wireDayGrid(gridEl, signal, (row, column) => {
    if (lastReading?.kind !== "ready") return;
    const position = cellPosition(lastReading, row, column);
    if (position === null) return;
    state.day = String(position);
    draw();
  });

  function draw(): void {
    presetEl.value = matchPreset(state);
    const reading = readingOf(lib, readYear, state);
    if (reading.kind === "ready") {
      const length = reading.facts.stretch.length;
      daySlider.max = length;
      daySlider.ends = ["1", String(length)];
      daySlider.value = reading.cursor.position;
      dayInput.max = String(length);
    }
    if (dayInput.value !== state.day) dayInput.value = state.day;
    daySlider.formatValue = (n) => `Day ${n}`;
    sliderInput.setAttribute(
      "aria-valuetext",
      dayValueText(reading, state.day),
    );
    paintSignalPlates(el("plates"), dayPlates(reading, ghosts));
    setHtml(el("old-year"), oldYearLine(reading, ghosts));
    paintDayGrid(gridEl, {
      label: gridLabel(reading),
      rows: gridRows(reading),
      unit: GRID_UNIT,
    });
    thin();
    lastReading = reading;
    setHtml(el("links"), linksOf(reading));
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(callsOf(reading)), MAX_CALL_LINES),
    );
    setHtml(el("sentence"), srOnly(sentenceOf(reading)));
  }

  function apply(next: YearState): void {
    state = next;
    yearInput.set(state.year);
    dayInput.value = state.day;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === daySlider) {
        state.day = String(daySlider.value);
      } else if (e.target === dayInput) {
        state.day = dayInput.value;
      } else return;
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const chosen = YEAR_PRESETS.find((p) => p.id === presetEl.value);
      if (chosen) apply(presetState(chosen));
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

/** The position in the stretch of `column` (from 0) in grid row `row` (from 0), or `null` past the row's end. */
function cellPosition(
  reading: Extract<Reading, { kind: "ready" }>,
  row: number,
  column: number,
): number | null {
  const code = [...new Set(reading.facts.stretch.map((d) => d.monthCode))][row];
  const index = reading.facts.stretch.findIndex(
    (d) => d.monthCode === code && d.day === column + 1,
  );
  return index < 0 ? null : index + 1;
}

export const mountNewYearInsideTagu: MountFn<NewYearInsideTaguArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCalendricalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
