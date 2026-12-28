/**
 * yearControl: a typed year and the slider over it, for a tool that reads one year at a time.
 * The two are one reading: typing moves the slider, and dragging the slider writes the field.
 *
 * `yearControl` writes both as two children of the caller's field grid, the slider across the
 * whole row. `wireYearControl` is the mount's half: it sets the slider's ends from the reader's
 * year (the template was rendered at build time), keeps field and slider in step and tells the
 * mount when the year changes. The control holds no label text: the tool names its field and
 * its slider. Given `bounds`, the slider and the stepper keep to them; a year typed outside them
 * is the reader's and goes to the tool uncorrected. Given `jumps`, the field sits between the two
 * in a row of its own, in reading order.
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

/** The slider's and stepper's ends: `span` years each side of the reader's year, or `bounds`. */
export type YearRange =
  | { span?: number; bounds?: undefined }
  | { bounds: { min: number; max: number }; span?: undefined };

type YearControlOptions = YearRange & {
  /** The tool's `idScope`: the field is `year`, the slider `year-slider`. */
  id: (local: string) => string;
  label: string;
  sliderLabel: string;
  /** The year as typed. */
  year: string;
  /** A field the arrow keys step, within these bounds (`bounds` wins); without it, a typed text field. */
  stepper?: { min: number; max: number };
  /** The years one slider step or arrow press moves, counted from the slider's low end; 1 when omitted. */
  step?: number;
  /** Two buttons of the tool's own, one either side of the field in a row, to jump by more. */
  jumps?: { previous: SafeHtml; next: SafeHtml };
};

/** The ends a control uses: the given `bounds`, else the span around the reader's year. */
const endsOf = (given: YearRange): { min: number; max: number } =>
  given.bounds ?? sliderRange(readersYear(), given.span);

export function yearControl(o: YearControlOptions): SafeHtml {
  const bounds = endsOf(o);
  const typed = yearNumber(o.year);
  const value = Math.min(
    bounds.max,
    Math.max(bounds.min, Number.isFinite(typed) ? typed : bounds.min),
  );
  const typedField = field({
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
            min: (o.bounds ?? o.stepper).min,
            max: (o.bounds ?? o.stepper).max,
            step: o.step ?? 1,
          }),
  });
  return html`${
    o.jumps === undefined
      ? typedField
      : html`<div class="${styles.jumps}"><div class="${styles.row}">${o.jumps.previous}${typedField}${o.jumps.next}</div></div>`
  }<div class="${styles.wide}">${range({
    id: o.id("year-slider"),
    label: o.sliderLabel,
    min: bounds.min,
    max: bounds.max,
    step: o.step ?? 1,
    value,
    valueText: String(value),
    ends: [String(bounds.min), String(bounds.max)],
  })}</div>`;
}

interface YearControl {
  /** The slider's ends. */
  readonly bounds: { min: number; max: number };
  /** Writes a year into the field and moves the slider to it, with no event. */
  set(year: string): void;
  /** Moves the slider's ends, for a slider that runs round the year shown, with no event. */
  recentre(bounds: { min: number; max: number }): void;
}

export function wireYearControl(
  widgetEl: HTMLElement,
  part: FoundWidget["part"],
  signal: AbortSignal,
  onYear: (year: string, fromSlider: boolean) => void,
  /** The same `span` or `bounds` the control was drawn with. */
  ends: YearRange = {},
): YearControl {
  const yearEl = part<HTMLInputElement>("year");
  const sliderEl = part("year-slider").closest<GmtRange>("gmt-range")!;
  let bounds = endsOf(ends);
  const drawEnds = (): void => {
    sliderEl.max = bounds.max;
    sliderEl.min = bounds.min;
    sliderEl.ends = [String(bounds.min), String(bounds.max)];
  };
  drawEnds();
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
        onYear(yearEl.value, false);
      } else if (e.target === sliderEl) {
        yearEl.value = String(sliderEl.value);
        onYear(yearEl.value, true);
      }
    },
    { signal },
  );

  return {
    get bounds() {
      return bounds;
    },
    set(year) {
      yearEl.value = year;
      moveSlider();
    },
    recentre(next) {
      bounds = next;
      drawEnds();
      moveSlider();
    },
  };
}
