/**
 * The controls of a tool on one printed month, in the page: the preset, the calendar, the year with
 * its slider, the month select and the day slider. The tool passes its presets and draws its own
 * reading. `printed-month-state.ts` holds the same controls as state.
 */
import { KALACAKRA_RANGE } from "~/data/calendar-ranges";
import {
  field,
  findWidget,
  html,
  select,
  selectOptions,
  setHtml,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import {
  monthCodeOptions,
  presetCell,
  presetChoices,
  calendarField,
} from "~/widgets/families/yearly/calendar-fields";
import {
  wireYearControl,
  yearControl,
} from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { range, type GmtRange } from "~/widgets/primitives/range/range";
import { lunarYearBoundsAroundTyped } from "./lunar-year-bounds";
import { PRINTED_DAY_CHOICES, PRINTED_DAY_IDS } from "./printed-days";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  presetState,
  type PrintedMonthInput,
  type PrintedMonthPresets,
} from "./printed-month-state";
import { yearNumber } from "./year-input";

/** The slider's ends before the library has said anything: around the first preset's year. */
const boundsOf = (presets: PrintedMonthPresets, state: PrintedMonthInput) =>
  lunarYearBoundsAroundTyped(
    KALACAKRA_RANGE[state.calendar],
    state.year,
    yearNumber(presetState(presets[0]!).year),
  );

interface PrintedMonthFields {
  id: (name: string) => string;
  /** The tool's own grid of controls, and the class of a cell that spans it. */
  classes: { controls: string | undefined; wide: string };
  presets: PrintedMonthPresets;
  /** Why the tool opens on its first preset. */
  note: string;
  state: PrintedMonthInput;
  /** The day slider: its label and its end. */
  day: { label: string; max: number };
}

/** The controls' markup, seeded with `state`. */
export function printedMonthFields({
  id,
  classes,
  presets,
  note,
  state,
  day,
}: PrintedMonthFields): SafeHtml {
  const value = Number(state.day) || 1;
  return html`<div class="${classes.controls}">${presetCell({
    id,
    cellClass: classes.wide,
    value: matchPreset(presets, state),
    options: presetChoices(CUSTOM_PRESET_ID, presets),
    note,
  })}${calendarField({
    id: id("calendar"),
    options: PRINTED_DAY_CHOICES,
    value: state.calendar,
  })}${yearControl({
    id,
    label: "Year",
    sliderLabel: "Year slider",
    year: state.year,
    bounds: boundsOf(presets, state),
  })}${field({
    id: id("month"),
    label: "Month code",
    control: ({ id: cid }) =>
      select({
        id: cid,
        options: monthCodeOptions([], state.month),
        value: state.month,
      }),
  })}<div class="${classes.wide}">${range({
    id: id("day"),
    label: day.label,
    min: 1,
    max: day.max,
    step: 1,
    value,
    valueText: String(value),
    ends: ["1", String(day.max)],
    gate: "hold",
  })}</div></div>`;
}

interface PrintedMonthOptions {
  /** The widget's name on its root. */
  widget: string;
  signal: AbortSignal;
  presets: PrintedMonthPresets;
  /** The day slider's end for a state whose month has not been read. */
  dayMax: (state: PrintedMonthInput) => number;
  /** Reads the state and writes the tool's reading. It may correct the state's month. */
  draw: (state: PrintedMonthInput) => void;
}

/**
 * Wires the controls and the widget's disclosures. Nothing is drawn until the caller calls
 * `apply`.
 */
export function wirePrintedMonth(
  root: HTMLElement,
  { widget, signal, presets, dayMax, draw }: PrintedMonthOptions,
) {
  const { el: widgetEl, part: el } = findWidget(root, widget);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const calendarEl = el<HTMLSelectElement>("calendar");
  const yearEl = el<HTMLInputElement>("year");
  const yearSlider = el("year-slider").closest<GmtRange>("gmt-range")!;
  const monthEl = el<HTMLSelectElement>("month");
  const daySlider = el("day").closest<GmtRange>("gmt-range")!;

  let state = presetState(presets[0]!);

  function redraw(): void {
    draw(state);
    presetEl.value = matchPreset(presets, state);
  }

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      redraw();
    },
    { bounds: boundsOf(presets, state) },
  );
  for (const toggle of widgetEl.querySelectorAll<HTMLElement>(
    "[data-disclosure]",
  )) {
    wireDisclosure(toggle, { signal });
  }

  /** The year slider's ends are the calendar's own. */
  function refreshBounds(): void {
    const { min, max } = boundsOf(presets, state);
    yearSlider.max = max;
    yearSlider.min = min;
    yearSlider.ends = [String(min), String(max)];
    yearInput.set(state.year);
  }

  /** Lists `codes` in the month select. A year with no months keeps the list it had. */
  function offerMonths(codes: readonly string[]): void {
    if (codes.length === 0) return;
    setHtml(
      monthEl,
      selectOptions(monthCodeOptions(codes, state.month), state.month),
    );
    monthEl.value = state.month;
  }

  function apply(next: PrintedMonthInput): void {
    state = next;
    calendarEl.value = state.calendar;
    refreshBounds();
    yearEl.value = state.year;
    // The slider's end is set before its value, so the value is not clamped to the last month's.
    daySlider.max = dayMax(state);
    daySlider.value = Number(state.day) || 1;
    redraw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== daySlider) return;
      state.day = String(daySlider.value);
      redraw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = presets.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (e.target === calendarEl) {
        state.calendar =
          PRINTED_DAY_IDS.find((id) => id === calendarEl.value) ??
          state.calendar;
        refreshBounds();
        redraw();
      } else if (e.target === monthEl) {
        state.month = monthEl.value;
        redraw();
      }
    },
    { signal },
  );

  return {
    /** The widget's part finder, for the tool's own reading. */
    el,
    daySlider,
    offerMonths,
    redraw,
    apply,
    state: (): PrintedMonthInput => state,
  };
}
