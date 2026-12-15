/**
 * yearControl: a typed year and the slider over it, for a tool that reads one year at a time.
 * The two are one reading: typing moves the slider, and dragging the slider writes the field.
 *
 * `yearControl` writes both as two children of the caller's field grid, the slider across the
 * whole row. `wireYearControl` is the mount's half: it sets the slider's ends from the reader's
 * year (the template was rendered at build time), keeps field and slider in step and tells the
 * mount when the year changes. The control holds no label text: the tool names its field and
 * its slider.
 */
import {
  field,
  html,
  textInput,
  type FoundWidget,
  type SafeHtml,
} from "../../builders";
import { range, type GmtRange } from "../../primitives/range/range";
import { numberInput } from "../timescale/number-input";
import { readersYear, sliderRange, yearNumber } from "~/lib/year-input";
import styles from "./year-control.module.css";

interface YearControlOptions {
  /** The tool's `idScope`: the field is `year`, the slider `year-slider`. */
  id: (local: string) => string;
  label: string;
  sliderLabel: string;
  /** The year as typed. */
  year: string;
  /** A field the arrow keys step, within these bounds; without it, a typed text field. */
  stepper?: { min: number; max: number };
  /** How far the slider's ends are from the reader's year; the default is `SLIDER_SPAN`. */
  span?: number;
}

export function yearControl(o: YearControlOptions): SafeHtml {
  const bounds = sliderRange(readersYear(), o.span);
  const typed = yearNumber(o.year);
  const value = Math.min(
    bounds.max,
    Math.max(bounds.min, Number.isFinite(typed) ? typed : bounds.min),
  );
  return html`${field({
    id: o.id("year"),
    label: o.label,
    control: ({ id }) =>
      o.stepper === undefined
        ? textInput({
            id,
            value: o.year,
            inputMode: "numeric",
            autocomplete: "off",
            spellcheck: false,
          })
        : numberInput({
            id,
            value: o.year,
            min: o.stepper.min,
            max: o.stepper.max,
            step: 1,
          }),
  })}<div class="${styles.wide}">${range({
    id: o.id("year-slider"),
    label: o.sliderLabel,
    min: bounds.min,
    max: bounds.max,
    step: 1,
    value,
    valueText: String(value),
    ends: [String(bounds.min), String(bounds.max)],
  })}</div>`;
}

interface YearControl {
  /** The slider's ends, from the reader's year. */
  readonly bounds: { min: number; max: number };
  /** Writes a year into the field and moves the slider to it, with no event. */
  set(year: string): void;
}

export function wireYearControl(
  widgetEl: HTMLElement,
  part: FoundWidget["part"],
  signal: AbortSignal,
  onYear: (year: string) => void,
  /** The same `span` the control was drawn with. */
  span?: number,
): YearControl {
  const yearEl = part<HTMLInputElement>("year");
  const sliderEl = part("year-slider").closest<GmtRange>("gmt-range")!;
  const bounds = sliderRange(readersYear(), span);
  sliderEl.max = bounds.max;
  sliderEl.min = bounds.min;
  sliderEl.ends = [String(bounds.min), String(bounds.max)];
  sliderEl.formatValue = String;

  const moveSlider = (): void => {
    const year = yearNumber(yearEl.value);
    if (Number.isInteger(year)) {
      sliderEl.value = Math.min(bounds.max, Math.max(bounds.min, year));
    }
  };

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === yearEl) {
        moveSlider();
        onYear(yearEl.value);
      } else if (e.target === sliderEl) {
        yearEl.value = String(sliderEl.value);
        onYear(yearEl.value);
      }
    },
    { signal },
  );

  return {
    bounds,
    set(year) {
      yearEl.value = year;
      moveSlider();
    },
  };
}
