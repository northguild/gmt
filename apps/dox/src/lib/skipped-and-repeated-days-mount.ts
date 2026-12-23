/**
 * Skipped and Repeated Days, mountable on its tool page and in the chat rail.
 *
 * The reader chooses a calendar, a year and a lunar month, and drags through the month's civil
 * days: the plates show the number printed on the day, the drawing joins each number to its dates
 * and the calls are printed. Every date and number is a library call (`printed-days.ts` reads the
 * month, `skipped-and-repeated-days.ts` the day, `-view.ts` writes them).
 *
 * `renderSkippedAndRepeatedDaysTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids.
 */
import {
  KALACAKRA_RANGE,
  type KalacakraCalendarId,
} from "~/data/kalacakra-calendars";
import { paintDayThreads } from "~/widgets/families/calendrical/day-threads";
import {
  disclosure,
  field,
  findWidget,
  html,
  idScope,
  section,
  select,
  selectOptions,
  setHtml,
  srOnly,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { heldText, paintHeldText } from "~/widgets/families/holiday/held-text";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import {
  monthCodeOptions,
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
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { range, type GmtRange } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/skipped-and-repeated-days.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { lunarYearBoundsAround } from "./lunar-year-bounds";
import { calendricalRow } from "./calendrical-calendars";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import { PRINTED_DAY_IDS, type PrintedMonth } from "./printed-days";
import {
  MAX_CALL_LINES,
  dayFacts,
  monthCodesOf,
  type DayInput,
} from "./skipped-and-repeated-days";
import {
  CUSTOM_PRESET_ID,
  SKIP_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type SkippedAndRepeatedDaysArgs,
} from "./skipped-and-repeated-days-state";
import {
  SENTENCE_SIZERS,
  dayPlates,
  monthDrawing,
  monthTable,
  sentenceOf,
  summaryOf,
  valueTextOf,
} from "./skipped-and-repeated-days-view";
import type { MountFn } from "./widget-mount";
import { yearNumber } from "./year-input";

export type { SkippedAndRepeatedDaysArgs } from "./skipped-and-repeated-days-state";

const WIDGET_NAME = "skipped-and-repeated-days";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, SKIP_PRESETS);
const CALENDAR_OPTIONS = PRINTED_DAY_IDS.map((id) => ({
  value: id,
  label: calendricalRow(id).label,
}));

const rangeOf = (calendar: string) =>
  KALACAKRA_RANGE[calendar as KalacakraCalendarId];

const FIRST_STATE = presetState(SKIP_PRESETS[0]!);
/** The slider's ends before the library has said anything: around the first preset's year. */
const boundsOf = (state: DayInput) =>
  lunarYearBoundsAround(
    rangeOf(state.calendar),
    yearNumber(state.year) || yearNumber(FIRST_STATE.year),
  );

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. Nothing is read here: `mount` draws every result.
 */
export function renderSkippedAndRepeatedDaysTemplate(
  idPrefix: string,
  args: SkippedAndRepeatedDaysArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const day = Number(state.day) || 1;

  const inputs = section(
    { id: id("input"), heading: "1. A lunar month", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("calendar"),
      label: "Calendar",
      control: ({ id: cid }) =>
        select({ id: cid, options: CALENDAR_OPTIONS, value: state.calendar }),
    })}${yearControl({
      id,
      label: "Year",
      sliderLabel: "Year slider",
      year: state.year,
      bounds: boundsOf(state),
    })}${field({
      id: id("month"),
      label: "Month code",
      control: ({ id: cid }) =>
        select({
          id: cid,
          options: monthCodeOptions([], state.month),
          value: state.month,
        }),
    })}<div class="${styles.wide}">${range({
      id: id("day"),
      label: "Day of the month, by count",
      min: 1,
      max: rangeOf(state.calendar).longestMonth,
      step: 1,
      value: day,
      valueText: String(day),
      ends: ["1", String(rangeOf(state.calendar).longestMonth)],
      gate: "hold",
    })}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Numbers and dates", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(dayPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("summary")}">${heldText({
        text: "",
        state: "ok",
        sizers: SENTENCE_SIZERS,
        label: "The month's numbers",
        gate: "hold",
      })}</div><div id="${id("drawing")}" data-gate="hold">${monthDrawing(null, 1)}</div>${disclosure(
        {
          id: id("rows-toggle"),
          label: "The month as a table",
          flow: true,
          children: html`<div id="${id("rows")}">${monthTable(null)}</div>`,
        },
      )}`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Skipped and Repeated Days", scope: idPrefix },
    html`${inputs}${reading}${callsSection(id, styles.slot, MAX_CALL_LINES)}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<DayInput> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const calendarEl = el<HTMLSelectElement>("calendar");
  const yearEl = el<HTMLInputElement>("year");
  const yearSlider = el("year-slider").closest<GmtRange>("gmt-range")!;
  const monthEl = el<HTMLSelectElement>("month");
  const daySlider = el("day").closest<GmtRange>("gmt-range")!;

  let state: DayInput = presetState(SKIP_PRESETS[0]!);
  /** The month the drawing and the table show, so a drag only moves the mark. */
  let drawn: string | null = null;

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      draw();
    },
    { bounds: boundsOf(state) },
  );
  for (const toggle of widgetEl.querySelectorAll<HTMLElement>(
    "[data-disclosure]",
  )) {
    wireDisclosure(toggle, { signal });
  }

  /** The year slider's ends are the calendar's own. */
  function refreshBounds(): void {
    const { min, max } = boundsOf(state);
    yearSlider.max = max;
    yearSlider.min = min;
    yearSlider.ends = [String(min), String(max)];
    yearInput.set(state.year);
  }

  function refreshMonths(): void {
    const year = yearNumber(state.year);
    const codes = Number.isInteger(year)
      ? monthCodesOf(lib, state.calendar, year)
      : [];
    // A year with no months keeps the list it had.
    if (codes.length === 0) return;
    setHtml(
      monthEl,
      selectOptions(monthCodeOptions(codes, state.month), state.month),
    );
    monthEl.value = state.month;
  }

  function drawMonth(month: PrintedMonth | null, count: number): void {
    const key =
      month === null ? "" : `${state.calendar} ${month.year} ${month.code}`;
    if (key === drawn) {
      if (month !== null) paintDayThreads(el("drawing"), String(count));
      return;
    }
    drawn = key;
    setHtml(el("drawing"), monthDrawing(month, count));
    setHtml(el("rows"), monthTable(month));
  }

  function draw(): void {
    const asked = state.month;
    const facts = dayFacts(lib, state);
    const ok = facts.kind === "ok" ? facts : null;
    if (ok !== null) state.month = ok.month.code;
    refreshMonths();
    presetEl.value = matchPreset(state);
    if (ok !== null) {
      daySlider.formatValue = () => valueTextOf(ok);
      daySlider.max = ok.month.days;
      daySlider.ends = ["1", String(ok.month.days)];
      daySlider.value = ok.count;
    }
    paintSignalPlates(el("plates"), dayPlates(facts));
    const line = summaryOf(facts, asked);
    paintHeldText(el("summary"), line.text, line.state);
    drawMonth(ok?.month ?? null, ok?.count ?? 1);
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(ok?.calls ?? []), MAX_CALL_LINES),
    );
    setHtml(el("sentence"), srOnly(sentenceOf(facts, asked)));
  }

  function apply(next: DayInput): void {
    state = next;
    calendarEl.value = state.calendar;
    refreshBounds();
    yearEl.value = state.year;
    refreshMonths();
    // The month's length sets the slider's end, so the day is read before the slider is moved.
    daySlider.max = rangeOf(state.calendar).longestMonth;
    daySlider.value = Number(state.day) || 1;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== daySlider) return;
      state.day = String(daySlider.value);
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = SKIP_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (e.target === calendarEl) {
        state.calendar =
          PRINTED_DAY_IDS.find((id) => id === calendarEl.value) ??
          state.calendar;
        refreshBounds();
        draw();
      } else if (e.target === monthEl) {
        state.month = monthEl.value;
        draw();
      }
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

export const mountSkippedAndRepeatedDays: MountFn<SkippedAndRepeatedDaysArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCalendricalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
